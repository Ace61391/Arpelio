"""Generate ground-truth MusicXML fixtures for OMR QA.

Every melody here is generated algorithmically from a fixed seed, so the
corpus is our own work (no third-party copyright) and is reproducible.
The fixtures mimic what Arpelio users upload: single-line band/woodwind
parts in treble or bass clef, common keys and meters, beginner-to-
intermediate rhythms.
"""
import random
import sys
from pathlib import Path

from music21 import clef, key, meter, metadata, note, pitch, stream, layout

SPECS = [
    # name, clef, key sharps, meter, measures, low midi, high midi, rhythm level, seed
    ("01_c_major_quarters", "treble", 0, "4/4", 8, 60, 77, 0, 1),
    ("02_g_major_eighths", "treble", 1, "4/4", 12, 62, 79, 1, 2),
    ("03_f_major_waltz", "treble", -1, "3/4", 16, 60, 77, 1, 3),
    ("04_bb_major_bass", "bass", -2, "4/4", 12, 41, 60, 1, 4),
    ("05_d_major_dotted", "treble", 2, "4/4", 16, 62, 81, 2, 5),
    ("06_eb_major_bass_rests", "bass", -3, "3/4", 16, 40, 58, 2, 6),
    ("07_a_minor_accidentals", "treble", 0, "4/4", 16, 64, 84, 2, 7),
    ("08_long_two_page", "treble", -1, "4/4", 48, 60, 79, 2, 8),
    ("09_six_eight", "treble", 1, "6/8", 16, 62, 79, 1, 9),
    ("10_ab_major_bass_long", "bass", -4, "4/4", 32, 40, 60, 2, 10),
]

# rhythm cells as quarterLength lists per beat-group; level adds complexity
CELLS_44 = {
    0: [[1.0], [2.0], [1.0]],
    1: [[1.0], [0.5, 0.5], [2.0], [1.0], [0.5, 0.5]],
    2: [[1.0], [0.5, 0.5], [1.5, 0.5], [2.0], [0.25, 0.25, 0.5], [3.0, 1.0], [0.5, 0.5]],
}
CELLS_68 = {
    1: [[1.5], [1.0, 0.5], [0.5, 0.5, 0.5]],
    2: [[1.5], [1.0, 0.5], [0.5, 0.5, 0.5], [0.75, 0.25, 0.5], [3.0]],
}


def key_pool(sharps, lo, hi):
    k = key.KeySignature(sharps).asKey("major")
    pitches = k.getScale().getPitches(pitch.Pitch(midi=lo - 2), pitch.Pitch(midi=hi + 2))
    pool = [p for p in pitches if lo <= p.midi <= hi]
    return k, pool


def fill_measure(rng, bar_len, level, cells_by_level):
    cells = cells_by_level.get(level, cells_by_level[max(cells_by_level)])
    out, remaining = [], bar_len
    while remaining > 1e-6:
        fitting = [c for c in cells if sum(c) <= remaining + 1e-6]
        if not fitting:
            out.append(remaining)
            break
        c = rng.choice(fitting)
        out.extend(c)
        remaining -= sum(c)
    return out


def make(spec):
    name, clf, sharps, ts, n_meas, lo, hi, level, seed = spec
    rng = random.Random(seed)
    k, pool = key_pool(sharps, lo, hi)
    tonic_pc = k.tonic.pitchClass
    bar_len = meter.TimeSignature(ts).barDuration.quarterLength
    cells = CELLS_68 if ts == "6/8" else CELLS_44

    s = stream.Score()
    s.metadata = metadata.Metadata()
    s.metadata.title = name.split("_", 1)[1].replace("_", " ").title()
    s.metadata.composer = "Arpelio QA"
    p = stream.Part()
    p.partName = "Flute" if clf == "treble" else "Trombone"
    idx = len(pool) // 2
    for m_i in range(n_meas):
        m = stream.Measure(number=m_i + 1)
        if m_i == 0:
            m.append(clef.TrebleClef() if clf == "treble" else clef.BassClef())
            m.append(key.KeySignature(sharps))
            m.append(meter.TimeSignature(ts))
        elif m_i % 4 == 0 and n_meas > 16:
            m.append(layout.SystemLayout(isNew=False))
        durs = fill_measure(rng, bar_len, level, cells)
        last = m_i == n_meas - 1
        if last:
            durs = [bar_len]
        for d in durs:
            if level >= 2 and not last and rng.random() < 0.12:
                m.append(note.Rest(quarterLength=d))
                continue
            step = rng.choice([-2, -1, -1, 0, 1, 1, 2, rng.choice([-4, 3, 4])])
            idx = max(0, min(len(pool) - 1, idx + step))
            pt = pool[idx]
            if last:
                # end on the tonic nearest the current pitch
                cands = [x for x in pool if x.pitchClass == tonic_pc]
                pt = min(cands, key=lambda x: abs(x.midi - pt.midi))
            pt = pitch.Pitch(pt.nameWithOctave)
            if level >= 2 and "accidentals" in name and rng.random() < 0.15 and not last:
                # chromatic alteration: raise with a sharp / lower with a flat
                pt = pt.transpose("A1" if rng.random() < 0.5 else "-A1")
            m.append(note.Note(pt, quarterLength=d))
        p.append(m)
    p.makeBeams(inPlace=True)
    for n in p.recurse().notes:
        if n.pitch.accidental is not None and n.pitch.accidental.alter == 0:
            n.pitch.accidental = None
    p.makeAccidentals(inPlace=True, overrideStatus=True, cautionaryPitchClass=False)
    s.append(p)
    return s


def main(out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for spec in SPECS:
        s = make(spec)
        path = out / f"{spec[0]}.musicxml"
        s.write("musicxml", fp=str(path))
        print("wrote", path)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "qa/fixtures/truth")
