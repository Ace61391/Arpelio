"""PDF / image -> MusicXML.

    convert(input_path) -> ConvertResult

Steps: rasterize (PDF) -> run available engines in parallel -> score each
candidate for plausibility -> pick the best -> normalize to uncompressed
MusicXML text that Arpelio's /import page (OSMD) can load.
"""
from __future__ import annotations

import re
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

from . import engines
from . import musicxml_stats as ms
from .ensemble import OCTAVE_WARNING, cleanup, fix_octave_shifts, refine

IMAGE_EXT = {".png", ".jpg", ".jpeg"}
MAX_PAGES = 10  # a part, not a full score; also bounds the work per request


class TooManyPages(ValueError):
    pass


@dataclass
class Candidate:
    engine: str
    xml: str | None
    plausibility: float
    seconds: float
    error: str | None = None
    measures: int = 0
    notes: int = 0
    fixes: list[str] = field(default_factory=list)
    shifted: dict = field(default_factory=dict)  # octave-line corrections, by note index


@dataclass
class ConvertResult:
    xml: str | None
    engine: str | None
    confidence: float
    candidates: list[Candidate] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    refinements: list[str] = field(default_factory=list)


# QA (qa/reports cycles 1-4) shows homr is the stronger reader everywhere: about
# 1% symbol errors vs about 26% for Audiveris, which also drops short final systems and
# misreads handwritten-style clefs. Prefer homr unless it is clearly worse.
ENGINE_PRIOR = {"homr": 0.15, "audiveris": 0.0}


def choose(cands: list[Candidate]) -> Candidate:
    max_meas = max(c.measures for c in cands) or 1

    def key(c):
        completeness = c.measures / max_meas
        return c.plausibility + ENGINE_PRIOR.get(c.engine, 0) + 0.2 * completeness

    return max(cands, key=key)


def _title(xml: str) -> str:
    m = re.search(r"<work-title>([^<]+)</work-title>|<movement-title>([^<]+)</movement-title>", xml)
    return (m.group(1) or m.group(2)).strip() if m else ""


def borrow_title(xml: str, others: list[str]) -> str:
    """If the chosen reading has no title but another engine read one, use it."""
    if _title(xml):
        return xml
    for o in others:
        t = _title(o)  # already XML-escaped text, copied verbatim
        if t:
            work = f"<work><work-title>{t}</work-title></work>"
            if re.search(r"<work>\s*<work-title\s*/>\s*</work>", xml):
                return re.sub(r"<work>\s*<work-title\s*/>\s*</work>", lambda m: work, xml, count=1)
            return re.sub(r"<score-partwise[^>]*>", lambda m: m.group(0) + work, xml, count=1)
    return xml


def refine_all(best: Candidate, others: list[Candidate]) -> tuple[str, list[str]]:
    """Correct the chosen transcription using the other engine's reading."""
    xml, changes = best.xml, list(best.fixes)
    for o in others:
        xml, ch = refine(xml, o.xml, o.shifted if o.engine == "audiveris" else None)
        changes += ch
    return xml, changes


def prepare_image(src: Path, out_dir: Path, max_side: int = 4000) -> Path:
    """Upright, RGB, sanely sized PNG.

    Phones store portrait photos as landscape pixels plus an EXIF orientation
    flag; neither engine reads EXIF, so apply it here. Very large photos are
    scaled down (engines gain nothing above ~4000 px and slow down a lot).
    """
    from PIL import Image, ImageOps

    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode not in ("RGB", "L"):
            im = im.convert("RGB")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.LANCZOS)
        out = out_dir / "input.png"
        im.save(out)
    return out


def rasterize_pdf(pdf: Path, out_dir: Path, dpi: int = 300) -> list[Path]:
    import pypdfium2 as pdfium

    doc = pdfium.PdfDocument(str(pdf))
    try:
        if len(doc) > MAX_PAGES:
            raise TooManyPages(len(doc))
        pages = []
        for i in range(len(doc)):
            img = doc[i].render(scale=dpi / 72, grayscale=True).to_pil()
            p = out_dir / f"page{i + 1:03d}.png"
            img.save(p)
            pages.append(p)
        return pages
    finally:
        doc.close()  # Windows: an open handle blocks temp-dir cleanup


def normalize_xml(text: str) -> str:
    # drop engine-internal comments (homr writes <!-- imgpos: ... --> per note)
    text = re.sub(r"<!--\s*imgpos:[^>]*-->", "", text)
    # MusicXML schema order inside <pitch> is step, alter, octave; homr writes
    # alter last, which strict readers (Finale, Sibelius, validators) reject.
    text = re.sub(
        r"<pitch>\s*<step>([A-G])</step>\s*<octave>(-?\d+)</octave>\s*<alter>(-?[\d.]+)</alter>\s*</pitch>",
        r"<pitch><step>\g<1></step><alter>\g<3></alter><octave>\g<2></octave></pitch>",
        text,
    )
    if "<software>homr</software>" in text:
        # homr labels every part as a sung "Voice"; use a neutral name and sound
        text = text.replace("<part-name>Voice</part-name>", "<part-name>Part 1</part-name>")
        text = text.replace("<instrument-name>Voice</instrument-name>", "<instrument-name>Part 1</instrument-name>")
        text = text.replace("<instrument-sound>voice</instrument-sound>", "")
        text = text.replace("<midi-program>54</midi-program>", "<midi-program>1</midi-program>")
    return text


def postprocess(text: str, omr_path: Path | None = None) -> tuple[str, list[str], dict[int, int]]:
    """Text normalization + single-engine structural fixes.
    Returns (xml, changes, {note index: semitones} applied from octave lines)."""
    text = normalize_xml(text)
    text, c1, shifted = fix_octave_shifts(text, omr_path)
    text2, c2 = cleanup(text)
    if c2:
        shifted = {}  # bar removal renumbers notes; only cleanup-free outputs lend octave info
    return text2, c1 + c2, shifted


def _evaluate(engine: str, res: engines.EngineResult) -> Candidate:
    if res.xml_path is None:
        return Candidate(engine, None, 0.0, res.seconds, res.error or "no output")
    try:
        omr = next(iter(sorted(res.xml_path.parent.glob("*.omr"))), None) if engine == "audiveris" else None
        text, fixes, shifted = postprocess(ms.read_xml_text(res.xml_path), omr)
        si = ms.info(ms.parse(text))
        return Candidate(engine, text, ms.plausibility(si), res.seconds, None, si.measures,
                         sum(1 for e in si.events if e.kind == "N"), fixes, shifted)
    except Exception as e:  # unreadable engine output
        return Candidate(engine, None, 0.0, res.seconds, f"parse error: {e}")


def convert(src: Path, engines_wanted=("audiveris", "homr"), work_dir: Path | None = None) -> ConvertResult:
    src = Path(src)
    ext = src.suffix.lower()
    if ext != ".pdf" and ext not in IMAGE_EXT:
        raise ValueError(f"unsupported file type: {ext}")
    tmp = None
    if work_dir is None:
        tmp = tempfile.TemporaryDirectory(prefix="arpelio-omr-")
        work_dir = Path(tmp.name)
    work_dir.mkdir(parents=True, exist_ok=True)
    try:
        if ext == ".pdf":
            images = rasterize_pdf(src, work_dir)
            engine_input = src
        else:
            images = [prepare_image(src, work_dir)]
            engine_input = images[0]
        jobs = {}
        with ThreadPoolExecutor(max_workers=2) as ex:
            if "audiveris" in engines_wanted and engines.audiveris_available():
                jobs["audiveris"] = ex.submit(engines.run_audiveris, [engine_input], work_dir)
            if "homr" in engines_wanted and engines.homr_available():
                jobs["homr"] = ex.submit(engines.run_homr, images, work_dir)
            cands = []
            for name, f in jobs.items():
                try:
                    cands.append(_evaluate(name, f.result()))
                except Exception as e:  # one engine crashing must not lose the other's reading
                    cands.append(Candidate(name, None, 0.0, 0.0, f"engine error: {e}"))
        result = ConvertResult(None, None, 0.0, cands)
        good = [c for c in cands if c.xml]
        if not good:
            result.warnings.append("No engine produced a readable score.")
            return result
        best = choose(good)
        result.xml, result.engine, result.confidence = best.xml, best.engine, round(best.plausibility, 3)
        result.xml, result.refinements = refine_all(best, [c for c in good if c is not best])
        result.xml = borrow_title(result.xml, [c.xml for c in good if c is not best])
        if OCTAVE_WARNING in result.refinements or any(OCTAVE_WARNING in c.fixes for c in good):
            result.refinements = [r for r in result.refinements if r != OCTAVE_WARNING]
            result.warnings.append(OCTAVE_WARNING)
        if best.plausibility < 0.6:
            result.warnings.append("Low confidence: many measures do not add up to the time signature. Check the result carefully.")
        return result
    finally:
        if tmp is not None:
            tmp.cleanup()
