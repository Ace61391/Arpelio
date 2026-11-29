"""Print token-level differences between truth and a prediction.
usage: python qa/diff.py truth.musicxml pred.musicxml
"""
import difflib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from arpelio_omr import musicxml_stats as ms  # noqa: E402
from music21 import pitch  # noqa: E402


def fmt(e):
    if e.kind == "R":
        return f"m{e.measure}:R{e.dur}"
    return f"m{e.measure}:{pitch.Pitch(midi=e.midi).nameWithOctave}/{e.dur}"


def main(t, p):
    T = ms.info(ms.parse(Path(t))).events
    P = ms.info(ms.parse(Path(p))).events
    sm = difflib.SequenceMatcher(a=[e.token() for e in T], b=[e.token() for e in P], autojunk=False)
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op != "equal":
            print(op, [fmt(e) for e in T[a0:a1]], "->", [fmt(e) for e in P[b0:b1]])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
