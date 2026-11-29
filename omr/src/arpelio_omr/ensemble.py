"""Clean up and combine engine outputs.

cleanup(xml)            single-engine fixes, always applied
fix_octave_shifts(xml)  Audiveris: apply 8va/8vb/15ma spans to pitches
refine(primary, other)  borrow what the other engine reads better

The primary result (usually homr, which reads pitch and rhythm best) is
corrected with the secondary (usually Audiveris) where QA showed the
secondary is more reliable:
  * ties across barlines: homr often drops them, especially under low ledger lines
  * 8va / 8vb lines: homr ignores them; Audiveris detects them
  * phantom rest bars that only one engine sees

Everything edits the MusicXML tree directly (ElementTree) so the primary
engine's layout, beams, articulations etc. survive untouched.
"""
from __future__ import annotations

import difflib
import xml.etree.ElementTree as ET
from dataclasses import dataclass

from .ottava import read_lines

OCTAVE_WARNING = "This score has an 8va/8vb line. Check that the notes under it are in the right octave."
STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


@dataclass
class N:
    el: ET.Element
    measure: ET.Element
    m_idx: int
    midi: int | None  # None = rest
    tie_start: bool
    tie_stop: bool

    @property
    def tok(self):
        # octave-insensitive so notes still align when one engine applied an 8va and the other did not
        return "R" if self.midi is None else self.midi % 12


def _is_main_note(el: ET.Element) -> bool:
    if el.find("chord") is not None or el.find("grace") is not None:
        return False
    return el.findtext("voice") in (None, "1")


def _midi(el: ET.Element) -> int | None:
    p = el.find("pitch")
    if p is None:
        return None
    return (int(p.findtext("octave")) + 1) * 12 + STEP[p.findtext("step")] + int(float(p.findtext("alter") or 0))


def _notes(root: ET.Element) -> list[N]:
    part = root.find("part")
    out = []
    if part is None:
        return out
    for mi, m in enumerate(part.findall("measure")):
        for el in m.findall("note"):
            if not _is_main_note(el):
                continue
            ties = {t.get("type") for t in el.findall("tie")}
            out.append(N(el, m, mi, _midi(el), "start" in ties, "stop" in ties))
    return out


def _shift_octave(el: ET.Element, octaves: int):
    o = el.find("pitch/octave")
    if o is not None:
        o.text = str(int(o.text) + octaves)


def _add_tie(el: ET.Element, kind: str):
    if any(t.get("type") == kind for t in el.findall("tie")):
        return
    tie = ET.Element("tie", {"type": kind})
    children = list(el)
    pos = next((i + 1 for i, c in enumerate(children) if c.tag == "duration"), len(children))
    el.insert(pos, tie)
    nots = el.find("notations")
    if nots is None:
        nots = ET.SubElement(el, "notations")
    nots.insert(0, ET.Element("tied", {"type": kind}))


def _is_rest_bar(m: ET.Element) -> bool:
    notes = m.findall("note")
    return bool(notes) and all(n.find("rest") is not None for n in notes)


def _parse(xml: str) -> ET.Element | None:
    try:
        return ET.fromstring(xml.encode("utf-8"))
    except ET.ParseError:
        return None


def _dump(root: ET.Element) -> str:
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode")


def _renumber(part: ET.Element):
    for k, m in enumerate(part.findall("measure"), 1):
        m.set("number", str(k))


# ---------------------------------------------------------------- octave shifts

def octave_spans(root: ET.Element) -> tuple[dict[int, int], int]:
    """Map note index (as in _notes order) -> semitones to add, from <octave-shift> directions.

    MusicXML <pitch> is the sounding pitch, so notes under an 8va line should
    already be an octave up; Audiveris writes them at the written position.
    Only spans with an explicit 'stop' are applied. Audiveris often loses the
    stop (e.g. when the line continues onto the next system), and guessing the
    end shifted the wrong notes in QA, so those spans are only counted and
    reported back as a warning.
    Returns (spans, number of unterminated octave lines).
    """
    part = root.find("part")
    out: dict[int, int] = {}
    if part is None:
        return out, 0
    idx = -1
    active = 0
    unterminated = 0
    pending: list[tuple[int, int]] = []
    for m in part.findall("measure"):
        for ch in m:
            if ch.tag == "direction":
                for os_ in ch.iter("octave-shift"):
                    t, size = os_.get("type"), int(os_.get("size") or 8)
                    octs = 1 if size == 8 else 2 if size == 15 else 0
                    if t == "stop":
                        if active:
                            out.update(pending)
                        pending, active = [], 0
                    elif t in ("down", "up") and octs:
                        if active:
                            unterminated += 1
                        pending = []
                        active = 12 * octs * (1 if t == "down" else -1)
            elif ch.tag == "note" and _is_main_note(ch):
                idx += 1
                if active and _midi(ch) is not None:
                    pending.append((idx, active))
    if active:
        unterminated += 1
    return out, unterminated


def _octave_starts(root: ET.Element) -> list[tuple[ET.Element, ET.Element, int]]:
    """(measure, direction, index of the next main note) for each exported octave-shift start."""
    part = root.find("part")
    out = []
    idx = 0
    for m in part.findall("measure"):
        for ch in m:
            if ch.tag == "direction" and any(o.get("type") in ("down", "up") for o in ch.iter("octave-shift")):
                out.append((m, ch, idx))
            elif ch.tag == "note" and _is_main_note(ch):
                idx += 1
    return out


def fix_octave_shifts(xml: str, omr_path=None) -> tuple[str, list[str], dict[int, int]]:
    """Audiveris-only: move notes under 8va/8vb lines to their sounding octave.

    With the Audiveris project file, each line's extent is re-measured from the
    page image (ottava.read_lines) and applied from the exported start marker.
    Without it, only spans with an explicit stop are applied, and a warning is
    raised for the rest.
    Returns (xml, changes, {note index: semitones applied}).
    """
    root = _parse(xml)
    if root is None or root.find("part") is None or "audiveris" not in (root.findtext("identification/encoding/software") or "").lower():
        return xml, [], {}
    starts = _octave_starts(root)
    if not starts:
        return xml, [], {}
    notes = _notes(root)
    shifted: dict[int, int] = {}
    lines = []
    if omr_path is not None:
        lines = read_lines(omr_path)
    if lines and len(lines) == len(starts):
        # drop Audiveris's own (mis-measured) stops; correct ones are added below
        for m in root.find("part").findall("measure"):
            for d in list(m.findall("direction")):
                os_ = d.find("direction-type/octave-shift")
                if os_ is not None and os_.get("type") == "stop":
                    m.remove(d)
        for (m, d, idx), line in zip(starts, lines):
            k, i = 0, idx
            last = None
            while i < len(notes) and k < line.chords:
                if notes[i].midi is not None:
                    shifted[i] = line.semitones
                    last = notes[i]
                    k += 1
                i += 1
            if last is not None:
                # put a correct 'stop' after the last note under the line
                size = "15" if abs(line.semitones) == 24 else "8"
                stop = ET.fromstring(f'<direction><direction-type><octave-shift type="stop" size="{size}"/></direction-type></direction>')
                kids = list(last.measure)
                last.measure.insert(kids.index(last.el) + 1, stop)
        changes = []
    else:
        shifted, open_lines = octave_spans(root)
        changes = [OCTAVE_WARNING] if open_lines else []
    if not shifted:
        return xml, changes, {}
    for i, amt in shifted.items():
        _shift_octave(notes[i].el, amt // 12)
    return _dump(root), changes + [f"applied octave line to {len(shifted)} notes"], shifted


# ---------------------------------------------------------------- single-engine cleanup

def cleanup(xml: str) -> tuple[str, list[str]]:
    """Drop completely empty bars (no notes, no rests). homr emits these at volta brackets."""
    root = _parse(xml)
    if root is None or root.find("part") is None:
        return xml, []
    part = root.find("part")
    changes = []
    prev = None
    for m in part.findall("measure"):
        if prev is not None and m.find("note") is None and m.find("attributes") is None:
            for bl in m.findall("barline"):
                prev.append(bl)
            part.remove(m)
            changes.append("removed an empty bar the reader invented")
        else:
            prev = m
    # Isolated rest-only bars that do not fill the time signature: homr invents
    # these from smudges and page curl. Real rest bars are full-bar rests.
    measures = part.findall("measure")
    divisions, beats, beat_type = 1, 4, 4
    drop = []
    for k, m in enumerate(measures):
        a = m.find("attributes")
        if a is not None:
            divisions = int(a.findtext("divisions") or divisions)
            beats = int(a.findtext("time/beats") or beats)
            beat_type = int(a.findtext("time/beat-type") or beat_type)
        if k == 0 or k == len(measures) - 1 or a is not None or not _is_rest_bar(m):
            continue
        notes = m.findall("note")
        if any(n.find("rest").get("measure") == "yes" for n in notes):
            continue
        total = sum(int(n.findtext("duration") or 0) for n in notes if n.find("chord") is None)
        bar = divisions * beats * 4 // beat_type
        neighbours_rest = _is_rest_bar(measures[k - 1]) or _is_rest_bar(measures[k + 1])
        if total and total != bar and not neighbours_rest:
            drop.append(m)
    for m in drop:
        k = part.findall("measure").index(m)
        prev = part.findall("measure")[k - 1]
        for bl in m.findall("barline"):
            prev.append(bl)
        part.remove(m)
        changes.append("removed an incomplete empty bar the reader invented")
    if not changes:
        return xml, []
    _renumber(part)
    return _dump(root), changes


# ---------------------------------------------------------------- two-engine refinement

def refine(primary_xml: str, secondary_xml: str, secondary_shifted: dict[int, int] | None = None) -> tuple[str, list[str]]:
    """Return (refined primary xml, list of human-readable changes)."""
    changes: list[str] = []
    P, S = _parse(primary_xml), _parse(secondary_xml)
    if P is None or S is None or P.find("part") is None:
        return primary_xml, changes
    pn, sn = _notes(P), _notes(S)
    if not pn or not sn:
        return primary_xml, changes
    sm = difflib.SequenceMatcher(a=[n.tok for n in pn], b=[n.tok for n in sn], autojunk=False)
    if sm.ratio() < 0.6:  # the engines disagree too much to borrow anything safely
        return primary_xml, changes
    mapping = {}
    for a0, b0, size in sm.get_matching_blocks():
        for k in range(size):
            mapping[a0 + k] = b0 + k

    # 1) ties across barlines
    for i in range(len(pn) - 1):
        a, b = pn[i], pn[i + 1]
        if a.midi is None or a.midi != b.midi or a.tie_start or a.m_idx == b.m_idx:
            continue  # inside a bar Audiveris sometimes reads repeated notes as tied
        j = mapping.get(i)
        if j is None or mapping.get(i + 1) != j + 1:
            continue
        if sn[j].tie_start and sn[j + 1].tie_stop and sn[j].midi % 12 == a.midi % 12:
            _add_tie(a.el, "start")
            _add_tie(b.el, "stop")
            changes.append(f"tie added in bar {a.m_idx + 1}")

    # 2) octave lines the secondary saw (secondary already has them applied)
    if secondary_shifted is not None:
        spans = secondary_shifted
    else:
        spans, open_lines = octave_spans(S)
        if open_lines:
            changes.append(OCTAVE_WARNING)
    moved = 0
    for i, j in mapping.items():
        amt = spans.get(j)
        if amt and pn[i].midi is not None and sn[j].midi - pn[i].midi == amt:
            _shift_octave(pn[i].el, amt // 12)
            moved += 1
    if moved:
        changes.append(f"applied octave line to {moved} notes")

    # 3) isolated full-bar rests that the secondary does not have
    part = P.find("part")
    measures = part.findall("measure")
    unmatched = {i for i in range(len(pn)) if i not in mapping}
    to_drop = []
    for mi, m in enumerate(measures):
        if mi == 0 or not _is_rest_bar(m) or m.find("attributes") is not None:
            continue
        if _is_rest_bar(measures[mi - 1]) or (mi + 1 < len(measures) and _is_rest_bar(measures[mi + 1])):
            continue  # runs of rest bars are real (multi-bar rests)
        idxs = [i for i, n in enumerate(pn) if n.measure is m]
        if idxs and all(i in unmatched for i in idxs):
            to_drop.append(m)
    for m in to_drop:
        prev = measures[measures.index(m) - 1]
        for bl in m.findall("barline"):
            prev.append(bl)
        part.remove(m)
        changes.append("removed a rest bar only one reader saw")
    if to_drop:
        _renumber(part)
    if not changes:
        return primary_xml, changes
    return _dump(P), changes
