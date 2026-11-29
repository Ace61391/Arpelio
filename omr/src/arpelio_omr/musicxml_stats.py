"""Read MusicXML into a flat event list, and score a transcription.

Used in two places:
  * QA: compare OMR output against ground truth (edit-distance metrics).
  * Runtime: score candidate transcriptions for plausibility when no
    ground truth exists, so the pipeline can choose between engines.
"""
from __future__ import annotations

import io
import re
import zipfile
from dataclasses import dataclass, field
from fractions import Fraction
from pathlib import Path

from music21 import chord, converter, note, stream


@dataclass
class Event:
    kind: str  # "N" note, "R" rest
    midi: int | None
    dur: Fraction
    measure: int

    def token(self):
        return (self.kind, self.midi, self.dur)


@dataclass
class ScoreInfo:
    events: list[Event] = field(default_factory=list)
    keys: list[int] = field(default_factory=list)
    times: list[str] = field(default_factory=list)
    clefs: list[str] = field(default_factory=list)
    measures: int = 0
    bar_ok: float = 0.0  # fraction of inner measures whose length matches the time signature
    parts: int = 0
    octave_clefs: int = 0  # clefs with an octave change (treble 8vb etc.)


def read_xml_text(path: Path) -> str:
    """Return MusicXML text for .xml/.musicxml or compressed .mxl."""
    data = Path(path).read_bytes()
    if data[:2] == b"PK":
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            root = None
            if "META-INF/container.xml" in z.namelist():
                m = re.search(rb'full-path="([^"]+)"', z.read("META-INF/container.xml"))
                if m:
                    root = m.group(1).decode()
            if root is None:
                root = next(n for n in z.namelist() if n.endswith((".xml", ".musicxml")) and not n.startswith("META-INF"))
            return z.read(root).decode("utf-8", errors="replace")
    return data.decode("utf-8", errors="replace")


def parse(path_or_text) -> stream.Score:
    if isinstance(path_or_text, Path):
        text = read_xml_text(path_or_text)
    else:
        text = path_or_text
    s = converter.parseData(text, format="musicxml")
    if not isinstance(s, stream.Score):
        sc = stream.Score()
        sc.insert(0, s)
        s = sc
    return s


def info(score: stream.Score) -> ScoreInfo:
    si = ScoreInfo()
    parts = list(score.parts)
    si.parts = len(parts)
    if not parts:
        return si
    # Single-line parts: the importer's target is one melodic line. If the
    # engine split it across several parts (e.g. per page), concatenate.
    m_index = 0
    ok = total = 0
    for part in parts:
        measures = list(part.getElementsByClass(stream.Measure))
        for mi, m in enumerate(measures):
            m_index += 1
            for el in m.recurse().getElementsByClass(("KeySignature",)):
                si.keys.append(el.sharps)
            for el in m.recurse().getElementsByClass(("TimeSignature",)):
                si.times.append(el.ratioString)
            for el in m.recurse().getElementsByClass(("Clef",)):
                si.clefs.append(el.sign)
                if getattr(el, "octaveChange", 0):
                    si.octave_clefs += 1
            voices = list(m.voices)
            src = voices[0] if voices else m
            for el in src.notesAndRests:
                if el.duration.isGrace:
                    continue
                d = Fraction(el.duration.quarterLength).limit_denominator(64)
                if isinstance(el, note.Rest):
                    si.events.append(Event("R", None, d, m_index))
                elif isinstance(el, chord.Chord):
                    si.events.append(Event("N", max(p.midi for p in el.pitches), d, m_index))
                elif isinstance(el, note.Note):
                    if el.tie is not None and el.tie.type in ("stop", "continue") and si.events and si.events[-1].kind == "N" and si.events[-1].midi == el.pitch.midi:
                        si.events[-1].dur += d
                        continue
                    si.events.append(Event("N", el.pitch.midi, d, m_index))
            ts = m.getContextByClass("TimeSignature")
            if 0 < mi < len(measures) - 1 and ts is not None:
                total += 1
                if abs(src.duration.quarterLength - ts.barDuration.quarterLength) < 1e-3:
                    ok += 1
        si.measures += len(measures)
    si.bar_ok = ok / total if total else 1.0
    return si


def edit_distance(a, b) -> int:
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, y in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y))
        prev = cur
    return prev[-1]


def ser(truth, pred) -> float:
    if not truth:
        return 0.0 if not pred else 1.0
    return min(1.0, edit_distance(truth, pred) / len(truth))


def compare(truth: ScoreInfo, pred: ScoreInfo) -> dict:
    t_notes = [e.midi for e in truth.events if e.kind == "N"]
    p_notes = [e.midi for e in pred.events if e.kind == "N"]
    t_pc = [m % 12 for m in t_notes]
    p_pc = [m % 12 for m in p_notes]
    t_rh = [(e.kind, e.dur) for e in truth.events]
    p_rh = [(e.kind, e.dur) for e in pred.events]
    t_all = [e.token() for e in truth.events]
    p_all = [e.token() for e in pred.events]
    return {
        "pitch_ser": round(ser(t_notes, p_notes), 4),
        "pitch_class_ser": round(ser(t_pc, p_pc), 4),
        "rhythm_ser": round(ser(t_rh, p_rh), 4),
        "full_ser": round(ser(t_all, p_all), 4),
        "key_ok": bool(pred.keys) and truth.keys[:1] == pred.keys[:1],
        "time_ok": bool(pred.times) and truth.times[:1] == pred.times[:1],
        "clef_ok": bool(pred.clefs) and truth.clefs[:1] == pred.clefs[:1],
        "measures_truth": truth.measures,
        "measures_pred": pred.measures,
        "notes_truth": len(t_notes),
        "notes_pred": len(p_notes),
        "bar_ok": round(pred.bar_ok, 3),
    }


def plausibility(si: ScoreInfo) -> float:
    """0..1 score for a transcription with no ground truth available."""
    n_notes = sum(1 for e in si.events if e.kind == "N")
    if n_notes == 0 or si.measures == 0:
        return 0.0
    midis = [e.midi for e in si.events if e.kind == "N"]
    midis.sort()
    # Single-line parts rarely span more than ~2.5 octaves; outliers hint at
    # misread ledger lines or clefs.
    lo, hi = midis[len(midis) // 20], midis[-1 - len(midis) // 20]
    span_pen = max(0, (hi - lo) - 30) / 30
    density = n_notes / si.measures
    dens_pen = 0.3 if density < 0.5 else 0.0
    # Octave-transposing clefs (treble 8vb...) almost never appear in band and
    # woodwind parts; in QA they came from Audiveris misreading a handwritten-style
    # treble clef, which puts every note an octave off.
    clef_pen = 0.35 if si.octave_clefs else 0.0
    # A single-line part rarely changes clef midway; a misread clef on a later
    # system shifts every note on it (QA: Audiveris on handwritten-style bass clef).
    clef_changes = sum(1 for a, b in zip(si.clefs, si.clefs[1:]) if a != b)
    change_pen = min(0.4, 0.2 * clef_changes)
    return max(0.0, 0.7 * si.bar_ok + 0.3 * (1 - min(1, span_pen)) - dens_pen - clef_pen - change_pen)
