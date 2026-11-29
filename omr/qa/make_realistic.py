"""Harder, band-part-like fixtures (11-20): ties, triplets, slurs, articulations,
dynamics, hairpins, repeats/endings, pickups, multi-measure rests, key changes,
8va lines, tempo text. Generated from fixed seeds -> our own work, no copyright.
"""
import random
import re
import sys
from pathlib import Path

from music21 import (articulations, bar, tie, clef, duration, dynamics, expressions, key,
                     meter, metadata, note, pitch, spanner, stream, tempo)

SPECS = [
    # name, clef, sharps, meter, measures, lo, hi, seed, features
    ("11_band_march_ties", "treble", -1, "2/4", 24, 62, 79, 11, {"ties", "dyn", "artic", "repeat", "pickup"}),
    ("12_triplets_slurs", "treble", 0, "4/4", 16, 60, 81, 12, {"triplets", "slurs", "dyn"}),
    ("13_band_part_mmrest", "treble", -2, "4/4", 32, 60, 79, 13, {"mmrest", "dyn", "artic", "rehearsal", "tempo"}),
    ("14_tuba_low_ledgers", "bass", -3, "4/4", 16, 28, 50, 14, {"dyn", "artic", "ties"}),
    ("15_flute_high_ledgers", "treble", 1, "3/4", 16, 74, 96, 15, {"slurs", "dyn"}),
    ("16_key_change", "treble", -1, "4/4", 24, 60, 79, 16, {"keychange", "dyn"}),
    ("17_endings", "treble", 2, "4/4", 16, 62, 81, 17, {"endings", "artic", "slurs"}),
    ("18_trombone_everything", "bass", -2, "4/4", 32, 40, 62, 18, {"ties", "triplets", "slurs", "dyn", "artic", "mmrest", "pickup"}),
    ("19_cut_time", "treble", -3, "2/2", 24, 62, 79, 19, {"dyn", "artic", "ties"}),
    ("20_ottava", "treble", 0, "4/4", 12, 79, 96, 20, {"ottava"}),
]

CELLS = [[1.0], [0.5, 0.5], [1.5, 0.5], [2.0], [0.25, 0.25, 0.5], [1.0], [0.5, 0.25, 0.25]]


def key_pool(sharps, lo, hi):
    k = key.KeySignature(sharps).asKey("major")
    ps = k.getScale().getPitches(pitch.Pitch(midi=lo - 2), pitch.Pitch(midi=hi + 2))
    return k, [p for p in ps if lo <= p.midi <= hi]


def rhythm(rng, bar_len, feats):
    out, rem = [], bar_len
    while rem > 1e-6:
        if "triplets" in feats and rem >= 1 - 1e-6 and rng.random() < 0.25:
            out.append(("trip", 1.0))
            rem -= 1.0
            continue
        fit = [c for c in CELLS if sum(c) <= rem + 1e-6]
        if not fit:
            out.append(("n", rem))
            break
        c = rng.choice(fit)
        out += [("n", d) for d in c]
        rem -= sum(c)
    return out


def make(spec):
    name, clf, sharps, ts, n_meas, lo, hi, seed, feats = spec
    rng = random.Random(seed)
    k, pool = key_pool(sharps, lo, hi)
    tsobj = meter.TimeSignature(ts)
    bar_len = tsobj.barDuration.quarterLength
    s = stream.Score()
    s.metadata = metadata.Metadata(title=name.split("_", 1)[1].replace("_", " ").title(), composer="Arpelio QA")
    p = stream.Part()
    p.partName = {"treble": "Flute", "bass": "Trombone"}[clf]
    idx = len(pool) // 2
    all_notes = []
    mm_start = n_meas // 3 if "mmrest" in feats else None
    kc_at = n_meas // 2 if "keychange" in feats else None
    mnum = 0
    total = n_meas + (1 if "pickup" in feats else 0)
    for m_i in range(total):
        pickup = "pickup" in feats and m_i == 0
        m = stream.Measure(number=mnum)
        if not pickup or m_i > 0:
            pass
        if m_i == 0:
            m.append(clef.TrebleClef() if clf == "treble" else clef.BassClef())
            m.append(key.KeySignature(sharps))
            m.append(tsobj)
            if "tempo" in feats:
                m.insert(0, tempo.MetronomeMark(text="Allegro", number=120))
        if kc_at is not None and m_i == kc_at:
            k, pool = key_pool(sharps + 2, lo, hi)
            m.append(key.KeySignature(sharps + 2))
            idx = min(idx, len(pool) - 1)
        if "rehearsal" in feats and m_i in (8, 20):
            m.insert(0, expressions.RehearsalMark("A" if m_i == 8 else "B"))
        last = m_i == total - 1
        if mm_start is not None and mm_start <= m_i < mm_start + 6:
            r = note.Rest(quarterLength=bar_len)
            r.fullMeasure = True
            m.append(r)
            p.append(m)
            mnum += 1
            continue
        if pickup:
            m.paddingLeft = bar_len - 1.0
            cells = [("n", 0.5), ("n", 0.5)]
        elif last:
            cells = [("n", bar_len)]
        else:
            cells = rhythm(rng, bar_len, feats)
        for kind, d in cells:
            def nextp():
                nonlocal idx
                idx = max(0, min(len(pool) - 1, idx + rng.choice([-2, -1, -1, 1, 1, 2, rng.choice([-3, 3])])))
                return pitch.Pitch(pool[idx].nameWithOctave)
            if kind == "trip":
                for _ in range(3):
                    n = note.Note(nextp())
                    n.duration = duration.Duration(1 / 3)
                    m.append(n)
                    all_notes.append(n)
                continue
            if not last and not pickup and rng.random() < 0.08:
                m.append(note.Rest(quarterLength=d))
                continue
            pt = nextp()
            if last:
                cands = [x for x in pool if x.pitchClass == k.tonic.pitchClass] or pool
                pt = pitch.Pitch(min(cands, key=lambda x: abs(x.midi - pt.midi)).nameWithOctave)
            n = note.Note(pt, quarterLength=d)
            if "artic" in feats and rng.random() < 0.25:
                n.articulations.append(rng.choice([articulations.Staccato(), articulations.Accent(), articulations.Tenuto()]))
            m.append(n)
            all_notes.append(n)
        if "dyn" in feats and (m_i % 6 == 0 or m_i == 1):
            m.insert(0, dynamics.Dynamic(rng.choice(["p", "mp", "mf", "f"])))
        p.append(m)
        mnum += 1
    # ties: join some equal-pitch neighbours across barlines by forcing same pitch
    if "ties" in feats:
        measures = list(p.getElementsByClass(stream.Measure))
        for a, b in zip(measures, measures[1:]):
            an = [x for x in a.notesAndRests]
            bn = [x for x in b.notesAndRests]
            if an and bn and isinstance(an[-1], note.Note) and isinstance(bn[0], note.Note) and rng.random() < 0.35:
                bn[0].pitch = pitch.Pitch(an[-1].pitch.nameWithOctave)
                an[-1].tie = tie.Tie("start")
                bn[0].tie = tie.Tie("stop")
    if "slurs" in feats:
        i = 0
        while i < len(all_notes) - 3:
            if rng.random() < 0.15:
                ln = rng.randint(2, 4)
                p.insert(0, spanner.Slur(all_notes[i:i + ln]))
                i += ln
            i += 1
    if "dyn" in feats and len(all_notes) > 20:
        a = rng.randint(4, len(all_notes) - 10)
        p.insert(0, dynamics.Crescendo(all_notes[a], all_notes[a + 4]))
    if "ottava" in feats:
        hi_notes = [n for n in all_notes if n.pitch.midi >= 91]
        if hi_notes:
            first = all_notes.index(hi_notes[0])
            seg = all_notes[first:first + 6]
            o = spanner.Ottava(seg, type="8va")
            o.placement = "above"
            p.insert(0, o)
    measures = list(p.getElementsByClass(stream.Measure))
    if "repeat" in feats:
        measures[1].leftBarline = bar.Repeat(direction="start")
        measures[8].rightBarline = bar.Repeat(direction="end")
    if "endings" in feats:
        e1 = spanner.RepeatBracket(measures[6], number=1)
        measures[6].rightBarline = bar.Repeat(direction="end")
        e2 = spanner.RepeatBracket(measures[7], number=2)
        p.insert(0, e1)
        p.insert(0, e2)
    measures[-1].rightBarline = bar.Barline("final")
    p.makeBeams(inPlace=True)
    for n in p.recurse().notes:
        if n.pitch.accidental is not None and n.pitch.accidental.alter == 0:
            n.pitch.accidental = None
    p.makeAccidentals(inPlace=True, overrideStatus=True, cautionaryPitchClass=False)
    s.append(p)
    return s, mm_start


def add_multirest(xml_text, mm_start, count=6):
    """Mark the run of full-bar rests as a multi-measure rest (as real band parts print it)."""
    if mm_start is None:
        return xml_text
    # music21 numbers measures from 0 or 1 depending on pickup; find the mm_start-th <measure>
    parts = re.split(r"(<measure\b[^>]*>)", xml_text)
    # parts alternates text, tag, text, tag ...
    m_seen = -1
    for i in range(1, len(parts), 2):
        m_seen += 1
        if m_seen == mm_start:
            body = parts[i + 1]
            ms = f"<measure-style><multiple-rest>{count}</multiple-rest></measure-style>"
            if "<attributes>" in body:
                body = body.replace("</attributes>", ms + "</attributes>", 1)
            else:
                body = f"<attributes>{ms}</attributes>" + body
            parts[i + 1] = body
            break
    return "".join(parts)


def main(out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for spec in SPECS:
        s, mm = make(spec)
        path = out / f"{spec[0]}.musicxml"
        s.write("musicxml", fp=str(path))
        path.write_text(add_multirest(path.read_text(encoding="utf-8"), mm), encoding="utf-8")
        print("wrote", path)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "qa/fixtures/truth")
