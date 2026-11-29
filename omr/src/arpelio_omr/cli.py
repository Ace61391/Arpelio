import argparse
import json
import sys
from pathlib import Path

from .pipeline import convert


def main(argv=None):
    ap = argparse.ArgumentParser(prog="arpelio-omr", description="PDF / image -> MusicXML")
    ap.add_argument("input", type=Path)
    ap.add_argument("-o", "--output", type=Path, help="output .musicxml (default: next to input)")
    ap.add_argument("--engines", default="audiveris,homr")
    ap.add_argument("--work-dir", type=Path)
    args = ap.parse_args(argv)
    res = convert(args.input, tuple(args.engines.split(",")), args.work_dir)
    report = {
        "engine": res.engine,
        "confidence": res.confidence,
        "warnings": res.warnings,
        "candidates": [{k: v for k, v in c.__dict__.items() if k != "xml"} for c in res.candidates],
    }
    if res.xml:
        out = args.output or args.input.with_suffix(".musicxml")
        out.write_text(res.xml, encoding="utf-8")
        report["output"] = str(out)
    print(json.dumps(report, indent=2))
    return 0 if res.xml else 1


if __name__ == "__main__":
    sys.exit(main())
