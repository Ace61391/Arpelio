"""Recover the true extent of 8va / 8vb / 15ma lines from an Audiveris project.

Audiveris detects the "8va" sign reliably and exports an <octave-shift> start
at the right note, but (QA cycle 2) it (a) keeps the notes at their written
pitch and (b) usually under-measures the dashed line, so the exported 'stop'
is missing or early. We re-trace the dashed line on Audiveris's own binarized
page image, count the chords underneath it, and return per-line note counts
that pipeline code applies from each exported start.

Reads only Audiveris's output files (.omr is a zip of XML + PNG); no Audiveris
code is used.
"""
from __future__ import annotations

import io
import re
import zipfile
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path

MIN_GRADE = 0.5  # Audiveris produced a false 15ma at grade 0.28 in QA


@dataclass
class OctaveLine:
    sheet: int
    staff: int
    x0: int
    x1: int  # traced end of the dashed line
    y: int
    semitones: int
    chords: int  # head-chords under the line


def _trace_end(img, x_start: int, y: int, interline: int) -> int:
    """Follow a dashed horizontal line to the right; return the last dark x."""
    w, h = img.size
    px = img.load()
    band = range(max(0, y - 2), min(h, y + 3))
    max_gap = int(2.5 * interline)
    last_dark, gap, x = x_start, 0, x_start
    while x < w and gap <= max_gap:
        dark = any(px[x, yy] < 128 for yy in band)
        if dark:
            last_dark, gap = x, 0
        else:
            gap += 1
        x += 1
    return last_dark


def _find_dash_row(img, gx: int, gy: int, gw: int, gh: int, interline: int) -> int | None:
    """The dashes start just right of the '8' glyph, level with its top or middle.
    Return the image row with the most dark pixels in that strip."""
    w, h = img.size
    px = img.load()
    xs = range(min(w - 1, gx + gw + 2), min(w, gx + gw + 4 * interline))
    best, best_y = 0, None
    for y in range(max(0, gy - 3), min(h, gy + gh)):
        n = sum(1 for x in xs if px[x, y] < 128)
        if n > best:
            best, best_y = n, y
    # a dashed line covers roughly half the strip; staff lines / beams would cover nearly all
    if best_y is None or best < len(xs) * 0.2:
        return None
    return best_y


def read_lines(omr_path: Path) -> list[OctaveLine]:
    try:
        z = zipfile.ZipFile(omr_path)
    except (zipfile.BadZipFile, FileNotFoundError):
        return out
    with z:
        return _read_lines(z)


def _read_lines(z: zipfile.ZipFile) -> list[OctaveLine]:
    from PIL import Image

    out: list[OctaveLine] = []
    sheets = sorted((n for n in z.namelist() if re.fullmatch(r"sheet#\d+/sheet#\d+\.xml", n)),
                    key=lambda n: int(re.search(r"#(\d+)", n).group(1)))
    for name in sheets:
        num = int(re.search(r"#(\d+)", name).group(1))
        root = ET.fromstring(z.read(name))
        il = root.find(".//scale/interline")
        interline = int(il.get("main", 20)) if il is not None else 20
        shifts = [e for e in root.iter("octave-shift") if e.get("shape")]
        if not shifts:
            continue
        try:
            img = Image.open(io.BytesIO(z.read(f"sheet#{num}/BINARY.png"))).convert("L")
        except KeyError:
            continue
        chords = []
        for hc in root.iter("head-chord"):
            b = hc.find("bounds")
            if b is not None:
                st = int(hc.get("staff")) if hc.get("staff") else None
                chords.append((st, int(b.get("x")) + int(b.get("w")) / 2, int(b.get("y")), int(b.get("y")) + int(b.get("h"))))
        for e in shifts:
            if float(e.get("grade", 0)) < MIN_GRADE:
                continue
            shape, kind = e.get("shape"), e.get("kind")
            octs = {"OTTAVA": 1, "QUINDICESIMA": 2}.get(shape, 0)
            if not octs or kind not in ("ALTA", "BASSA"):
                continue
            p1, p2, b = e.find("line/p1"), e.find("line/p2"), e.find("bounds")
            if p1 is None or p2 is None or b is None:
                continue
            x0, gy, gw, gh = int(b.get("x")), int(b.get("y")), int(b.get("w")), int(b.get("h"))
            y = _find_dash_row(img, x0, gy, gw, gh, interline)
            x1 = int(p2.get("x"))
            if y is not None:
                x1 = max(x1, _trace_end(img, x0 + gw + 2, y, interline))
            else:
                y = int(p1.get("y"))
            staff = int(e.get("staff", 0))
            above = kind == "ALTA"

            def under(c):
                st, cx, top, bottom = c
                if not (x0 - interline <= cx <= x1 + interline // 2):
                    return False
                if st is not None:
                    return st == staff
                # staff unknown: chord must hang just below (8va) / above (8vb) the line
                return (0 < top - y < 10 * interline) if above else (0 < y - bottom < 10 * interline)

            n = sum(1 for c in chords if under(c))
            out.append(OctaveLine(num, staff, x0, x1, y, 12 * octs * (1 if kind == "ALTA" else -1), n))
    out.sort(key=lambda l: (l.sheet, l.staff, l.x0))
    return out
