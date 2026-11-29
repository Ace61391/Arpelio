"""End-to-end QA: truth MusicXML -> MuseScore render -> (degrade) -> importer -> compare.

usage: uv run python qa/run_qa.py <cycle-name> [--only substr] [--jobs N]
Writes qa/reports/<cycle>.json and .md
"""
import argparse
import json
import os
import shutil
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "src"))

from arpelio_omr import musicxml_stats as ms  # noqa: E402
from arpelio_omr.pipeline import convert  # noqa: E402
import degrade  # noqa: E402
import render  # noqa: E402
import cv2  # noqa: E402

FIX = HERE / "fixtures"


FONTS = ["Leipzig", "Bravura", "Gootville", "Petaluma"]
NODE = os.environ.get("NODE_BIN", "C:/Program Files/nodejs/node.exe")


def verovio_pdf(truth, font):
    """Engrave with Verovio in another music font -> image PDF (different engraver than MuseScore)."""
    import subprocess
    from PIL import Image

    out = FIX / "verovio" / f"{truth.stem}.{font.lower()}.pdf"
    if out.exists():
        return out
    r = subprocess.run([NODE, str(HERE / "js" / "render_verovio.mjs"), str(truth), str(FIX / "verovio"), font, "200"],
                       capture_output=True, text=True, cwd=HERE / "js")
    pages = [Path(x) if Path(x).is_absolute() else (HERE / "js" / x).resolve() for x in json.loads(r.stdout.strip().splitlines()[-1])]
    ims = [Image.open(pg).convert("RGB") for pg in pages]
    ims[0].save(out, save_all=True, append_images=ims[1:], resolution=200)
    return out


def build_inputs():
    cases = []
    for truth in sorted((FIX / "truth").glob("*.musicxml")):
        stem = truth.stem
        rdir = FIX / "rendered"
        pdf = rdir / f"{stem}.pdf"
        if not pdf.exists():
            render.render(truth, rdir, "pdf")
        pngs = sorted(rdir.glob(f"{stem}-*.png"))
        if not pngs:
            pngs = render.render(truth, rdir, "png")
        cases.append({"id": f"{stem}/pdf", "truth": truth, "input": pdf})
        # scanned PDF: pages are images, not vectors (how most teachers scan)
        spdf = FIX / "degraded" / f"{stem}.scanpdf.pdf"
        if not spdf.exists():
            spdf.parent.mkdir(parents=True, exist_ok=True)
            from PIL import Image
            seed = int(stem[:2])
            pages = [Image.fromarray(cv2.cvtColor(degrade.scan(cv2.imread(str(pg)), seed + i), cv2.COLOR_BGR2RGB)) for i, pg in enumerate(pngs)]
            pages[0].save(spdf, save_all=True, append_images=pages[1:], resolution=200)
        cases.append({"id": f"{stem}/scanpdf", "truth": truth, "input": spdf})
        for font in FONTS:
            cases.append({"id": f"{stem}/font-{font.lower()}", "truth": truth, "input": None, "font": font})
        if len(pngs) == 1:  # image variants only for single-page scores
            ddir = FIX / "degraded"
            seed = int(stem[:2])
            scan_p, photo_p = ddir / f"{stem}-1.scan.png", ddir / f"{stem}-1.photo.jpg"
            harsh_p = ddir / f"{stem}-1.harsh.jpg"
            if not harsh_p.exists():
                degrade.main(pngs[0], ddir, seed)
            cases.append({"id": f"{stem}/png", "truth": truth, "input": pngs[0]})
            cases.append({"id": f"{stem}/scan", "truth": truth, "input": scan_p})
            cases.append({"id": f"{stem}/photo", "truth": truth, "input": photo_p})
            cases.append({"id": f"{stem}/harsh", "truth": truth, "input": harsh_p})
            # phone portrait photo stored as rotated pixels + EXIF orientation 6
            exif_p = ddir / f"{stem}-1.exif.jpg"
            if not exif_p.exists():
                from PIL import Image
                im = Image.open(photo_p).rotate(90, expand=True)  # pixels sideways
                exif = Image.Exif()
                exif[0x0112] = 6  # display: rotate 90 CW
                im.save(exif_p, quality=88, exif=exif)
            cases.append({"id": f"{stem}/exif", "truth": truth, "input": exif_p})
    return cases


def run_case(case, out_root):
    if case.get("font"):
        case["input"] = verovio_pdf(case["truth"], case["font"])
    work = out_root / case["id"].replace("/", "__")
    if work.exists():
        shutil.rmtree(work)
    t0 = time.time()
    res = convert(case["input"], work_dir=work)
    truth = ms.info(ms.parse(case["truth"]))
    row = {"id": case["id"], "chosen": res.engine, "confidence": res.confidence,
           "seconds": round(time.time() - t0, 1), "warnings": res.warnings, "engines": {}}
    for c in res.candidates:
        if c.xml:
            (work / f"out_{c.engine}.musicxml").write_text(c.xml, encoding="utf-8")
            m = ms.compare(truth, ms.info(ms.parse(c.xml)))
            m["plausibility"] = round(c.plausibility, 3)
        else:
            m = {"error": c.error, "full_ser": 1.0, "pitch_ser": 1.0, "rhythm_ser": 1.0}
        row["engines"][c.engine] = m
    # score the actual delivered XML (after cleanup + cross-engine refinement)
    if res.xml:
        (work / "final.musicxml").write_text(res.xml, encoding="utf-8")
        row["final"] = ms.compare(truth, ms.info(ms.parse(res.xml)))
    else:
        row["final"] = {"full_ser": 1.0, "pitch_ser": 1.0, "rhythm_ser": 1.0}
    row["refinements"] = res.refinements
    import re as _re
    tm = _re.search(r"<work-title>([^<]+)</work-title>|<movement-title>([^<]+)</movement-title>", res.xml or "")
    got = ((tm.group(1) or tm.group(2)) if tm else "").strip().lower()
    want = case["truth"].stem.split("_", 1)[1].replace("_", " ").lower()
    row["final"]["title_ok"] = got == want
    print(f"{case['id']:40s} chosen={res.engine} full_ser={row['final'].get('full_ser')} ({row['seconds']}s)", flush=True)
    return row


def summarize(rows):
    def agg(rows, key, eng=None):
        vals = []
        for r in rows:
            m = r["final"] if eng is None else r["engines"].get(eng)
            if m is not None:
                vals.append(m.get(key, 1.0))
        return round(sum(vals) / len(vals), 3) if vals else None

    kinds = sorted({r["id"].split("/")[1] for r in rows})
    out = {}
    for k in kinds + ["ALL"]:
        sub = [r for r in rows if k == "ALL" or r["id"].endswith("/" + k)]
        out[k] = {
            "n": len(sub),
            "final_full_ser": agg(sub, "full_ser"),
            "final_pitch_ser": agg(sub, "pitch_ser"),
            "final_rhythm_ser": agg(sub, "rhythm_ser"),
            "audiveris_full_ser": agg(sub, "full_ser", "audiveris"),
            "homr_full_ser": agg(sub, "full_ser", "homr"),
            "picked_best": sum(1 for r in sub if r["final"].get("full_ser", 1) <= min(m.get("full_ser", 1) for m in r["engines"].values()) + 1e-9),
        }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cycle")
    ap.add_argument("--only", default="")
    ap.add_argument("--jobs", type=int, default=3)
    ap.add_argument("--kinds", default="pdf,scanpdf,png,scan,photo,harsh,exif,font-leipzig,font-bravura,font-gootville,font-petaluma")
    a = ap.parse_args()
    kinds = set(a.kinds.split(","))
    cases = [c for c in build_inputs() if a.only in c["id"] and c["id"].split("/")[1] in kinds]
    out_root = HERE / "runs" / a.cycle
    out_root.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(a.jobs) as ex:
        rows = list(ex.map(lambda c: run_case(c, out_root), cases))
    summary = summarize(rows)
    rep = HERE / "reports"
    rep.mkdir(exist_ok=True)
    (rep / f"{a.cycle}.json").write_text(json.dumps({"summary": summary, "rows": rows}, indent=2, default=str))
    lines = [f"# QA {a.cycle}", "", "SER = symbol error rate (edit distance / truth length; lower is better).", "",
             "| input | n | final full SER | pitch SER | rhythm SER | audiveris | homr | picked best |", "|---|---|---|---|---|---|---|---|"]
    for k, v in summary.items():
        lines.append(f"| {k} | {v['n']} | {v['final_full_ser']} | {v['final_pitch_ser']} | {v['final_rhythm_ser']} | {v['audiveris_full_ser']} | {v['homr_full_ser']} | {v['picked_best']}/{v['n']} |")
    n_title = sum(1 for r in rows if r["final"].get("title_ok"))
    lines += ["", f"Titles read correctly: {n_title}/{len(rows)}"]
    lines += ["", "| case | chosen | full SER | pitch | rhythm | key | time | measures t/p | audiveris SER | homr SER |", "|---|---|---|---|---|---|---|---|---|---|"]
    for r in rows:
        f = r["final"]
        lines.append(f"| {r['id']} | {r['chosen']} | {f.get('full_ser')} | {f.get('pitch_ser')} | {f.get('rhythm_ser')} | {f.get('key_ok')} | {f.get('time_ok')} | {f.get('measures_truth')}/{f.get('measures_pred')} | {r['engines'].get('audiveris', {}).get('full_ser')} | {r['engines'].get('homr', {}).get('full_ser')} |")
    (rep / f"{a.cycle}.md").write_text("\n".join(lines))
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
