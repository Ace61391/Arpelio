"""Re-run selection + refinement on stored engine outputs of a previous QA run.

Fast iteration on post-processing without re-running the OMR engines.
usage: python qa/replay.py <run-name>
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "src"))
from arpelio_omr import musicxml_stats as ms  # noqa: E402
from arpelio_omr.pipeline import Candidate, choose, postprocess, refine_all  # noqa: E402

run = HERE / "runs" / sys.argv[1]
rows = []
for case in sorted(p for p in run.iterdir() if p.is_dir() and "__" in p.name):
    stem, kind = case.name.split("__")
    truth = ms.info(ms.parse(HERE / "fixtures" / "truth" / f"{stem}.musicxml"))
    cands = []
    # start from the engines' raw files (out_<engine>.musicxml is already post-processed)
    raw = {
        "audiveris": next(iter(sorted((case / "audiveris").glob("*.mxl"))), None),
        "homr": next(iter(sorted(p for p in (case / "homr").glob("*.musicxml") if p.name.startswith(("merged_", "page001")))), None)
        if (case / "homr").exists() else None,
    }
    for eng in ("audiveris", "homr"):
        f = raw[eng]
        if f is not None and f.exists():
            omr = next(iter(sorted((case / "audiveris").glob("*.omr"))), None) if eng == "audiveris" else None
            xml, fixes, shifted = postprocess(ms.read_xml_text(f), omr)
            si = ms.info(ms.parse(xml))
            cands.append(Candidate(eng, xml, ms.plausibility(si), 0, None, si.measures, sum(e.kind == "N" for e in si.events), fixes, shifted))
    if not cands:
        continue
    best = choose(cands)
    xml, changes = refine_all(best, [c for c in cands if c is not best])
    m = ms.compare(truth, ms.info(ms.parse(xml)))
    per = {c.engine: ms.compare(truth, ms.info(ms.parse(c.xml)))["full_ser"] for c in cands}
    rows.append((f"{stem}/{kind}", best.engine, m["full_ser"], min(per.values()), m["measures_truth"], m["measures_pred"], changes))

tot = sum(r[2] for r in rows) / len(rows)
oracle = sum(r[3] for r in rows) / len(rows)
print(f"cases={len(rows)} mean full SER={tot:.4f}  (best single engine per case={oracle:.4f})")
for r in rows:
    if r[2] > 0 or r[6]:
        print(f"  {r[0]:36s} {r[1]:9s} ser={r[2]:.4f} best1={r[3]:.4f} meas={r[4]}/{r[5]} {r[6]}")
