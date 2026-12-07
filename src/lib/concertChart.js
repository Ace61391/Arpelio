// "Every instrument" chart: for a concert pitch, the note each instrument reads and
// its fingering, in the octave a beginning band plays it.
//
//   concertNoteRow('Bb', instruments)          -> { concert, cells: [{ id, written: 'C4', fingering, ... }] }
//   concertChart(FIRST_FIVE_CONCERT, instruments) -> { notes, instruments, rows, byInstrument }
//   sameConcertPitchOn(meta, fingering, instruments) -> { concert, others: [{ id, written: 'F4', slug, ... }] }
//
// instruments: [{ id, name, shortName, hidden, instrument, fingerings }], i.e. each
// INSTRUMENTS entry (src/data/instruments.js) spread together with
// getInstrumentData(id) ({ instrument, fingerings }).
//
// Octave: band methods start on concert B-flat and climb to F (the first five
// notes). Each instrument's "home" B-flat is the first note of its concert B-flat
// scale (scales.scaleFor, which uses the Music Specialist's octave floors), so the
// chart and the scale page always agree. A requested concert note is taken from
// the octave Bb..A above that home B-flat; if that is not charted, the lowest
// charted one inside the beginner range; else the lowest charted one.
//
// Left out unless asked: hidden instruments (clarinet, saxophone) and, by Music
// Specialist ruling, recorder (not a band instrument).

import { chooseInterval, transposePitch, parseNoteName } from './instrumentPart.js';
import { spokenNote, formatNote, spellOnLetter, parsePitchName, canonicalNoteSlug, noteTitle, parseNote, primaryWritten } from './noteSlug.js';
import { scaleFor, SCALE_FLOORS } from './scales.js';

export const FIRST_FIVE_CONCERT = ['Bb', 'C', 'D', 'Eb', 'F'];

const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mod = (a, n) => ((a % n) + n) % n;

/** 'Bb', 'B♭', 'bb', 'A#', 'b-flat', 'B flat' -> { step, alter, pc, name }; a number is a pitch class (spelled as band music does). */
export function parseConcertName(input) {
  if (typeof input === 'number') {
    const pc = mod(input, 12);
    return parsePitchName(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][pc]);
  }
  return parsePitchName(input);
}

const writtenMidis = fingerings => (fingerings || []).map(f => f.note.midi);

function beginnerRange(meta) {
  const lo = parseNoteName(meta?.range?.beginner_low?.written || '');
  const hi = parseNoteName(meta?.range?.beginner_high?.written || '');
  return lo != null && hi != null ? { lo, hi } : null;
}

/** Written MIDI of the instrument's home concert B-flat (see header), or null. */
export function homeConcertBb(meta, fingerings) {
  const scale = meta ? scaleFor(meta, fingerings, 'b-flat-major') : null;
  if (scale) return scale.ascending[0].midi;
  const offset = meta?.concert_pitch_offset || 0;
  const have = new Set(writtenMidis(fingerings));
  const floor = parseNoteName(SCALE_FLOORS[meta?.id] || '');
  if (floor != null) {
    const m = floor + mod(mod(10 - offset, 12) - floor, 12);
    if (have.has(m)) return m;
  }
  // no floor (unknown instrument): the B-flat whose first five sit best in the beginner range
  const range = beginnerRange(meta);
  const inRange = m => have.has(m) && (!range || (m >= range.lo && m <= range.hi));
  const bbs = [...have].filter(m => mod(m + offset, 12) === 10).sort((a, b) => a - b);
  let best = null;
  for (const m of bbs) {
    const score = [0, 2, 4, 5, 7].filter(d => inRange(m + d)).length;
    if (!best || score > best.score) best = { m, score };
  }
  return best ? best.m : null;
}

/** The cell for one instrument: written note, fingering entry and page slug; written null when not charted. */
export function concertNoteCell(concert, inst) {
  const c = typeof concert === 'object' && concert?.pc != null ? concert : parseConcertName(concert);
  const meta = inst.instrument || {};
  const fingerings = inst.fingerings || [];
  const offset = meta.concert_pitch_offset || 0;
  const base = { id: inst.id, name: inst.name || meta.name, shortName: inst.shortName || inst.name || meta.name };
  const id = inst.id || meta.id;
  if (!c) return { ...base, written: null, fingering: null };
  const byMidi = new Map(fingerings.map(f => [f.note.midi, f]));
  const writtenPc = mod(c.pc - offset, 12);
  const home = homeConcertBb(meta, fingerings);
  const range = beginnerRange(meta);
  let midi = null, rule = null;
  if (home != null) {
    const m = home + mod(writtenPc - mod(home, 12), 12);
    if (byMidi.has(m)) { midi = m; rule = 'home-octave'; }
  }
  const candidates = [...byMidi.keys()].filter(m => mod(m, 12) === writtenPc).sort((a, b) => a - b);
  if (midi == null && range) {
    const m = candidates.find(x => x >= range.lo && x <= range.hi);
    if (m != null) { midi = m; rule = 'beginner-range'; }
  }
  if (midi == null && candidates.length) { midi = candidates[0]; rule = 'lowest'; }
  if (midi == null) return { ...base, written: null, fingering: null };

  // spell the written note by transposing the concert spelling (concert Bb -> trumpet C, horn F)
  const iv = chooseInterval(0, -offset);
  const t = transposePitch({ step: c.step, alter: c.alter, octave: 4 }, iv.dia, iv.chrom);
  const sp = spellOnLetter(midi, t.step);
  const written = formatNote(sp.step, sp.alter, sp.octave);
  const f = byMidi.get(midi);
  return {
    ...base,
    written,
    spoken: spokenNote(written),
    chartWritten: f.note.written, // the chart's spelling, which may be enharmonic (flute charts A#4)
    // the requested concert spelling with its octave; none for recorder (a soprano sounds an octave higher)
    concertWithOctave: id === 'recorder' ? null : (() => { const cs = spellOnLetter(midi + offset, c.step); return formatNote(cs.step, cs.alter, cs.octave); })(),
    slug: canonicalNoteSlug(midi, id), // the note page (primary spelling)
    title: noteTitle(midi, id),
    fingering: f,
    inBeginnerRange: range ? midi >= range.lo && midi <= range.hi : null,
    octaveRule: rule,
  };
}

/** Instruments left off the band chart unless includeNonBand is set (Music Specialist ruling). */
export const NON_BAND_INSTRUMENTS = ['recorder'];

const visible = (instruments, { includeHidden = false, includeNonBand = false } = {}) => (instruments || [])
  .filter(i => (includeHidden || !i.hidden) && (includeNonBand || !NON_BAND_INSTRUMENTS.includes(i.id)));

/** One concert note across every band instrument (opts: includeHidden, includeNonBand). */
export function concertNoteRow(concertPitchClassOrName, instruments, opts = {}) {
  const c = parseConcertName(concertPitchClassOrName);
  if (!c) throw new Error(`Not a concert note name: ${concertPitchClassOrName}`);
  return {
    concert: { ...c, spoken: spokenNote(c.name) },
    cells: visible(instruments, opts).map(inst => concertNoteCell(c, inst)),
  };
}

/** Several concert notes: rows (one per note) and the same table by instrument. */
export function concertChart(names = FIRST_FIVE_CONCERT, instruments, opts = {}) {
  const rows = names.map(n => concertNoteRow(n, instruments, opts));
  const list = visible(instruments, opts);
  return {
    notes: rows.map(r => r.concert),
    instruments: list.map(i => ({ id: i.id, name: i.name, shortName: i.shortName })),
    rows,
    byInstrument: list.map((inst, i) => ({ id: inst.id, name: inst.name, shortName: inst.shortName, cells: rows.map(r => r.cells[i]) })),
  };
}

// ---------------------------------------------------------------- same concert pitch

/**
 * Concert spelling of a written note by moving letters (trumpet down a major
 * second, horn down a perfect fifth). Same rule as noteFacts.concertSpelling
 * (tests/concertChart.test.mjs checks they agree on every chart note); kept here
 * so this file does not import noteFacts, which imports this file.
 */
export function concertSpellingOf(written, concertPitchOffset) {
  const off = concertPitchOffset || 0;
  if (!off) return written;
  const p = parseNote(written);
  const { dia } = chooseInterval(0, off);
  const t = transposePitch({ step: p.step, alter: p.alter, octave: p.octave }, dia, off);
  return formatNote(t.step, t.alter, t.octave);
}

// A soprano recorder sounds an octave above written (Music Specialist ruling,
// round 2). Used only when a caller asks for recorder with includeNonBand.
const RECORDER_SOUNDING_OFFSET = 12;

/**
 * "Concert B♭3 on other band instruments": for a chart note on one instrument, the
 * chart entry on every OTHER instrument that sounds exactly the same concert pitch
 * (same octave). Hidden instruments are skipped; recorder is skipped unless
 * opts.includeNonBand (then matched at soprano sounding pitch); instruments that
 * cannot play the pitch are left out. instruments: as for concertNoteRow.
 * -> { concert: { midi, written: 'Bb3', spoken } | null,
 *      others: [{ id, name, shortName, written (that instrument's primary spelling),
 *                 slug (canonical), title, fingeringText, fingering }] }
 * Recorder as the source gives { concert: null, others: [] } (no sounding statement).
 */
export function sameConcertPitchOn(instrumentMeta, fingering, instruments, opts = {}) {
  const meta = instrumentMeta || {};
  const id = meta.id;
  if (!fingering || id === 'recorder') return { concert: null, others: [] };
  const offset = meta.concert_pitch_offset || 0;
  const midi = fingering.note.midi + offset;
  const written = concertSpellingOf(primaryWritten(fingering.note.midi, id), offset);
  const others = visible(instruments, opts).filter(inst => inst.id !== id).map(inst => {
    const m = inst.instrument || {};
    const oid = inst.id || m.id;
    const off = oid === 'recorder' ? RECORDER_SOUNDING_OFFSET : (m.concert_pitch_offset || 0);
    const f = (inst.fingerings || []).find(x => x.note.midi + off === midi);
    if (!f) return null;
    return {
      id: oid,
      name: inst.name || m.name,
      shortName: inst.shortName || inst.name || m.name,
      written: primaryWritten(f.note.midi, oid),
      slug: canonicalNoteSlug(f.note.midi, oid),
      title: noteTitle(f.note.midi, oid),
      fingeringText: f.primary?.text_notation ?? null,
      fingering: f,
    };
  }).filter(Boolean);
  return { concert: { midi, written, spoken: spokenNote(written) }, others };
}
