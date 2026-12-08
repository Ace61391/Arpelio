// Note names for per-note pages: URL slugs and spoken names for titles and body
// text. Pure functions; the page facts themselves are in noteFacts.js.
//
//   noteSlug('Bb4')                                   -> 'b-flat-4' (any spelling, as given)
//   primarySpelling(10, 'flute')                      -> { primary: 'Bb', secondary: 'A#' }
//   canonicalNoteSlug(70, 'flute')                    -> 'b-flat-4' (the page URL for a pitch)
//   noteFromSlug(fingerings, 'a-sharp-4', 'flute')    -> { fingering, canonicalSlug: 'b-flat-4', isCanonical: false }
//   allNoteSlugs(fingerings, 'flute')                 -> canonical slugs, chart order, no duplicates
//   canonicalSlugForAnySpelling('c-flat-5', fingerings, 'flute') -> 'b-4' (null if not charted)
//   noteAliasRedirects(fingerings, 'flute')           -> [{ from: 'a-sharp-4', to: 'b-flat-4' }, { from: 'c-flat-5', to: 'b-4' }, ...]
//   noteTitle(70, 'flute')                            -> { symbol: 'B♭ (A♯)', symbolWithOctave: 'B♭4 (A♯4)', plain: 'B flat' }
//   spokenNote('Bb4')                                 -> { plain: 'B flat', symbol: 'B♭', ... }
//
// Note pages use the PRIMARY spelling of the written pitch (Music Specialist
// ruling, round 2), whatever spelling the chart data uses: flute's chart entry
// A#4 has its page at b-flat-4. Written note names: a letter, '#', '##', 'b' or
// 'bb', an octave (scientific pitch notation, C4 = middle C = MIDI 60).
// note.midi in the data is the WRITTEN pitch.

import { parseNoteName, midiOf } from './instrumentPart.js';

const NOTE_RE = /^([A-G])(#{1,2}|b{1,2})?(-?\d+)$/;
const ACC_WORD = { '': '', '#': 'sharp', '##': 'double sharp', b: 'flat', bb: 'double flat' };
const ACC_SLUG = { '': '', '#': 'sharp', '##': 'double-sharp', b: 'flat', bb: 'double-flat' };
const SLUG_ACC = { sharp: '#', 'double-sharp': '##', flat: 'b', 'double-flat': 'bb', natural: '' };
// Same glyphs as prettyNoteName in engraveFingerings.js (which cannot be imported
// under plain node because of its '@/' import).
const ACC_SYMBOL = { '': '', '#': '♯', '##': '𝄪', b: '♭', bb: '𝄫' };
const ALTER_TEXT = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };
const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_SEMI = [0, 2, 4, 5, 7, 9, 11];
const mod = (a, n) => ((a % n) + n) % n;

/** { step, accidental ('', '#', 'b', ...), alter, octave, midi } of a written note name, or null. */
export function parseNote(name) {
  const m = NOTE_RE.exec(String(name || '').trim());
  if (!m) return null;
  const accidental = m[2] || '';
  const alter = !accidental ? 0 : accidental[0] === '#' ? accidental.length : -accidental.length;
  const octave = parseInt(m[3], 10);
  return { step: m[1], accidental, alter, octave, midi: midiOf(m[1], alter, octave) };
}

/** 'Bb' + 4 style name from parts. */
export function formatNote(step, alter, octave) {
  return `${step}${ALTER_TEXT[alter] ?? ''}${octave ?? ''}`;
}

/** Spell a pitch on a given letter: { step, alter, octave } (alter may be outside -2..2 if the letter is far off). */
export function spellOnLetter(midi, step) {
  const s = STEP_SEMI[STEPS.indexOf(step)];
  // octave whose letter sits nearest the pitch
  const octave = Math.round((midi - s) / 12) - 1;
  return { step, alter: midi - midiOf(step, 0, octave), octave };
}

/** URL slug for a written note: 'Bb4' -> 'b-flat-4', 'F#5' -> 'f-sharp-5', 'C4' -> 'c-4'. */
export function noteSlug(written) {
  const p = parseNote(written);
  if (!p) throw new Error(`Not a note name: ${written}`);
  const oct = p.octave < 0 ? `minus-${-p.octave}` : String(p.octave);
  return [p.step.toLowerCase(), ACC_SLUG[p.accidental], oct].filter(Boolean).join('-');
}

/** The written note name a slug stands for ('b-flat-4' -> 'Bb4'), or null if it is not a note slug. */
export function noteNameFromSlug(slug) {
  const m = /^([a-g])(?:-(sharp|flat|double-sharp|double-flat|natural))?-(minus-)?(\d+)$/.exec(String(slug || '').trim().toLowerCase());
  if (!m) return null;
  return `${m[1].toUpperCase()}${SLUG_ACC[m[2] || 'natural']}${m[3] ? '-' : ''}${m[4]}`;
}

// ---------------------------------------------------------------- primary spelling

// Written C#/Db: bass-clef concert-pitch brass read Db, treble instruments C#.
const DB_INSTRUMENTS = new Set(['trombone', 'euphonium', 'bb-tuba']);
const PRIMARY = { 1: null, 3: ['Eb', 'D#'], 6: ['F#', 'Gb'], 8: ['Ab', 'G#'], 10: ['Bb', 'A#'] };
const NATURAL = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };

const idOf = instrument => {
  const id = typeof instrument === 'string' ? instrument : instrument?.id;
  if (!id) throw new TypeError('An instrument id is required for note spelling (e.g. "flute")');
  return id;
};

/**
 * Primary and secondary spelling (no octave) of a WRITTEN pitch class on an
 * instrument. White keys are always natural (Cb, B#, E#, Fb are never primary).
 * primarySpelling(10, 'flute') -> { primary: 'Bb', secondary: 'A#' }
 * primarySpelling(1, 'trombone') -> { primary: 'Db', secondary: 'C#' }
 */
export function primarySpelling(pitchClass, instrument) {
  const pc = mod(pitchClass, 12);
  const id = idOf(instrument);
  if (NATURAL[pc]) return { primary: NATURAL[pc], secondary: null };
  const [primary, secondary] = pc === 1 ? (DB_INSTRUMENTS.has(id) ? ['Db', 'C#'] : ['C#', 'Db']) : PRIMARY[pc];
  return { primary, secondary };
}

const spellName = (midi, name) => {
  const sp = spellOnLetter(midi, name[0]);
  return formatNote(sp.step, sp.alter, sp.octave);
};

/** Primary written spelling with octave of a written MIDI pitch (or any spelling of it): 70 on flute -> 'Bb4'. */
export function primaryWritten(midiOrName, instrument) {
  const midi = typeof midiOrName === 'number' ? midiOrName : parseNoteName(midiOrName);
  if (midi == null) throw new Error(`Not a note: ${midiOrName}`);
  return spellName(midi, primarySpelling(midi, instrument).primary);
}

/** Secondary written spelling with octave, or null for a white key: 70 -> 'A#4'. */
export function secondaryWritten(midiOrName, instrument) {
  const midi = typeof midiOrName === 'number' ? midiOrName : parseNoteName(midiOrName);
  const s = primarySpelling(midi, instrument).secondary;
  return s ? spellName(midi, s) : null;
}

/** The page slug for a written pitch: always the primary spelling. */
export function canonicalNoteSlug(midiOrName, instrument) {
  return noteSlug(primaryWritten(midiOrName, instrument));
}

/**
 * Title pieces: symbols with the other name in brackets, octave on both when shown.
 * noteTitle(70, 'flute') -> { symbol: 'B♭ (A♯)', symbolWithOctave: 'B♭4 (A♯4)',
 *   plain: 'B flat', plainWithOctave: 'B flat 4', primary: 'Bb4', secondary: 'A#4' }
 */
export function noteTitle(midiOrName, instrument) {
  const primary = primaryWritten(midiOrName, instrument);
  const secondary = secondaryWritten(midiOrName, instrument);
  const p = spokenNote(primary);
  const s = secondary ? spokenNote(secondary) : null;
  return {
    primary, secondary,
    symbol: s ? `${p.symbol} (${s.symbol})` : p.symbol,
    symbolWithOctave: s ? `${p.symbolWithOctave} (${s.symbolWithOctave})` : p.symbolWithOctave,
    plain: p.plain,
    plainWithOctave: p.plainWithOctave,
  };
}

/**
 * The chart entry a slug points to, matched by written pitch, so every spelling
 * (a-sharp-4, b-flat-4, even c-double-flat-5) finds the same entry. canonicalSlug
 * is the primary spelling's slug: when isCanonical is false, redirect to it (or set
 * it as the canonical URL). Returns null when the slug is not a note or the pitch
 * is not on this chart.
 */
export function noteFromSlug(fingerings, slug, instrument) {
  const id = idOf(instrument);
  const name = noteNameFromSlug(slug);
  if (!name) return null;
  const midi = parseNoteName(name);
  const fingering = (fingerings || []).find(f => f.note.midi === midi);
  if (!fingering) return null;
  const canonicalSlug = canonicalNoteSlug(midi, id);
  return { fingering, canonicalSlug, isCanonical: canonicalSlug === slug, requested: name, written: primaryWritten(midi, id) };
}

/** Canonical (primary-spelling) slugs of every chart note, in chart order, each once. */
export function allNoteSlugs(fingerings, instrument) {
  const id = idOf(instrument);
  const seen = new Set();
  const out = [];
  for (const f of fingerings || []) {
    const s = canonicalNoteSlug(f.note.midi, id);
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

/**
 * The canonical page slug for any spelling of a charted pitch: 'a-sharp-4',
 * 'c-flat-5', 'e-sharp-4', 'b-sharp-3', 'B-FLAT-4' -> the primary spelling's slug.
 * null when the slug is not a note or the pitch is not on this chart.
 */
export function canonicalSlugForAnySpelling(slug, fingerings, instrument) {
  return noteFromSlug(fingerings, String(slug ?? '').trim().toLowerCase(), instrument)?.canonicalSlug ?? null;
}

// White keys that have a single-accidental spelling on another letter:
// B = C flat (octave above), C = B sharp (octave below), E = F flat, F = E sharp.
const WHITE_ENHARMONIC_LETTER = { 11: 'C', 0: 'B', 4: 'F', 5: 'E' };

/**
 * Every other spelling worth redirecting to a chart note's page, for one instrument:
 * the secondary spelling of each black key (a-sharp-4 -> b-flat-4 on flute) and the
 * B♯ / C♭ / E♯ / F♭ spellings of charted naturals (c-flat-5 -> b-4, e-sharp-4 -> f-4).
 * -> [{ from, to }] slugs, in chart order; never from === to, never a duplicate
 * from, and every to is in allNoteSlugs (so no redirect points at an alias).
 */
export function noteAliasRedirects(fingerings, instrument) {
  const id = idOf(instrument);
  const canonical = new Set(allNoteSlugs(fingerings, id));
  const seen = new Set();
  const out = [];
  const add = (from, to) => {
    if (from === to || seen.has(from) || canonical.has(from)) return;
    seen.add(from);
    out.push({ from, to });
  };
  for (const f of fingerings || []) {
    const midi = f.note.midi;
    const to = canonicalNoteSlug(midi, id);
    const sec = secondaryWritten(midi, id);
    if (sec) add(noteSlug(sec), to);
    const letter = WHITE_ENHARMONIC_LETTER[mod(midi, 12)];
    if (letter) {
      const sp = spellOnLetter(midi, letter);
      add(noteSlug(formatNote(sp.step, sp.alter, sp.octave)), to);
    }
  }
  return out;
}

/**
 * A pitch name without octave in any common form: 'Bb', 'bb', 'B♭', 'b-flat',
 * 'B flat', 'A#', 'a-sharp' -> { step, alter, pc, name: 'Bb' }, or null.
 * A trailing '-major' / ' major' is ignored. Shared by scales and concertChart.
 */
export function parsePitchName(input) {
  const s = String(input ?? '').trim()
    .replace(/♭/g, 'b').replace(/♯/g, '#').replace(/𝄫/g, 'bb').replace(/𝄪/g, '##')
    .replace(/[-\s]+major$/i, '')
    .replace(/[-\s]+double[-\s]?sharp$/i, '##').replace(/[-\s]+double[-\s]?flat$/i, 'bb')
    .replace(/[-\s]+sharp$/i, '#').replace(/[-\s]+flat$/i, 'b').replace(/[-\s]+natural$/i, '');
  const m = /^([A-Ga-g])(#{1,2}|b{1,2})?$/.exec(s);
  if (!m) return null;
  const step = m[1].toUpperCase();
  const alter = !m[2] ? 0 : m[2][0] === '#' ? m[2].length : -m[2].length;
  return { step, alter, pc: mod(STEP_SEMI[STEPS.indexOf(step)] + alter, 12), name: formatNote(step, alter) };
}

/** The usual other spelling of a note: A#<->Bb, E#->F, Cb->B, F##->G; null for a natural. */
export function enharmonicOf(written) {
  const p = parseNote(written);
  if (!p || p.alter === 0) return null;
  const pc = mod(p.midi, 12);
  const white = STEP_SEMI.indexOf(pc);
  let step;
  if (white >= 0) step = STEPS[white];
  else {
    // black key: the sharp spelling (letter below) or the flat one (letter above)
    const sharpStep = STEPS[STEP_SEMI.indexOf(pc - 1)];
    const flatStep = STEPS[STEP_SEMI.indexOf(mod(pc + 1, 12))];
    if (p.step === sharpStep) step = flatStep;
    else if (p.step === flatStep) step = sharpStep;
    else step = p.alter > 0 ? sharpStep : flatStep; // E## -> F#, Gbb... (double accidentals)
  }
  const sp = spellOnLetter(p.midi, step);
  return formatNote(sp.step, sp.alter, sp.octave);
}

function spokenParts(p) {
  const word = ACC_WORD[p.accidental];
  const plain = word ? `${p.step} ${word}` : p.step;
  const symbol = p.step + ACC_SYMBOL[p.accidental];
  return {
    letter: p.step,
    accidental: p.accidental,
    accidentalWord: word,
    octave: p.octave,
    plain,
    symbol,
    plainWithOctave: `${plain} ${p.octave}`,
    symbolWithOctave: `${symbol}${p.octave}`,
  };
}

/**
 * Names for titles and body text. 'Bb4' -> { letter: 'B', accidentalWord: 'flat',
 * octave: 4, plain: 'B flat', symbol: 'B♭', plainWithOctave: 'B flat 4',
 * symbolWithOctave: 'B♭4', written: 'Bb4', slug: 'b-flat-4', enharmonic: {...same for A#4} }.
 * Accepts a name without an octave too ('Bb' -> octave null).
 */
export function spokenNote(written) {
  let p = parseNote(written);
  let noOctave = false;
  if (!p) { p = parseNote(`${written}4`); noOctave = true; }
  if (!p) throw new Error(`Not a note name: ${written}`);
  const base = spokenParts(p);
  const enh = enharmonicOf(formatNote(p.step, p.alter, p.octave));
  const strip = o => (noOctave ? { ...o, octave: null, plainWithOctave: o.plain, symbolWithOctave: o.symbol } : o);
  const out = strip({ ...base, written: noOctave ? formatNote(p.step, p.alter) : written, slug: noOctave ? null : noteSlug(written) });
  if (enh) {
    const e = parseNote(enh);
    out.enharmonic = strip({ ...spokenParts(e), written: noOctave ? formatNote(e.step, e.alter) : enh, slug: noOctave ? null : noteSlug(enh) });
  } else out.enharmonic = null;
  return out;
}

// ---------------------------------------------------------------- facts

const INTERVAL_NAMES = ['unison', 'minor second', 'major second', 'minor third', 'major third', 'perfect fourth',
  'tritone', 'perfect fifth', 'minor sixth', 'major sixth', 'minor seventh', 'major seventh'];

/** 'a major second lower', 'an octave and a perfect fifth lower', null for a non-transposing instrument. */
export function transpositionInterval(concertPitchOffset) {
  const off = concertPitchOffset || 0;
  if (!off) return null;
  const n = Math.abs(off), octaves = Math.floor(n / 12), rest = n % 12;
  const art = s => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
  let name;
  if (!rest) name = octaves === 1 ? 'an octave' : `${octaves} octaves`;
  else name = octaves ? `${octaves === 1 ? 'an octave' : `${octaves} octaves`} and ${art(INTERVAL_NAMES[rest])}` : art(INTERVAL_NAMES[rest]);
  return { semitones: off, name, direction: off < 0 ? 'lower' : 'higher', phrase: `${name} ${off < 0 ? 'lower' : 'higher'}` };
}

/** 'Bb Trumpet' -> 'B♭ Trumpet' (instrument names in the data use b for flat). */
export function prettyInstrumentName(name) {
  return String(name || '').replace(/([A-G])b(?=\s|$)/g, '$1♭');
}

// ---------------------------------------------------------------- titles in words

const TITLE_ACC = { '': '', '#': 'Sharp', '##': 'Double Sharp', b: 'Flat', bb: 'Double Flat' };

/**
 * ASCII title words for a chart note's PRIMARY spelling (what people type in a search):
 * spokenTitle(fingering, 'bb-trumpet') for C#4 -> { words: 'C Sharp', wordsWithOctave: 'C Sharp 4',
 *   symbol: 'C♯', symbolWithOctave: 'C♯4', written: 'C#4', slug: 'c-sharp-4',
 *   secondaryWritten: 'Db4', secondaryWords: 'D Flat', secondaryWordsWithOctave: 'D Flat 4',
 *   secondarySymbol: 'D♭', secondarySymbolWithOctave: 'D♭4' }
 * (the secondary* fields are null for white-key notes) so a page can say "Trumpet C Sharp Fingering (C♯4)". Accepts a chart entry, a
 * written MIDI number or a note name in any spelling.
 */
export function spokenTitle(fingering, instrument) {
  const id = idOf(instrument);
  const src = typeof fingering === 'object' && fingering ? fingering.note?.midi : fingering;
  if (src == null) throw new TypeError('spokenTitle needs a chart entry with note.midi, a MIDI number or a note name');
  const written = primaryWritten(src, id);
  const p = parseNote(written);
  const words = TITLE_ACC[p.accidental] ? `${p.step} ${TITLE_ACC[p.accidental]}` : p.step;
  const s = spokenNote(written);
  // The other spelling (D-006): B flat's A sharp, trombone D flat's C sharp; null on white keys.
  const secWritten = secondaryWritten(written, id);
  const sp = secWritten ? parseNote(secWritten) : null;
  const ss = secWritten ? spokenNote(secWritten) : null;
  const secondaryWords = sp ? `${sp.step} ${TITLE_ACC[sp.accidental]}` : null;
  return {
    words, wordsWithOctave: `${words} ${p.octave}`, symbol: s.symbol, symbolWithOctave: s.symbolWithOctave, written, slug: noteSlug(written),
    secondaryWritten: secWritten,
    secondaryWords,
    secondaryWordsWithOctave: sp ? `${secondaryWords} ${sp.octave}` : null,
    secondarySymbol: ss ? ss.symbol : null,
    secondarySymbolWithOctave: ss ? ss.symbolWithOctave : null,
  };
}

/**
 * The chart's other notes with the same written pitch class (primary spelling), ascending:
 * otherOctaves(fingerings, c4, 'bb-trumpet') -> [{ slug: 'c-5', title: 'C5', titleWords: 'C 5',
 *   fingeringText: 'Open', fingering }, ...]. The note itself is left out.
 */
export function otherOctaves(fingerings, fingering, instrument) {
  const id = idOf(instrument);
  const midi = fingering?.note?.midi;
  if (midi == null) throw new TypeError('otherOctaves needs a chart entry with note.midi');
  const seen = new Set([midi]);
  return (fingerings || [])
    .filter(f => mod(f.note.midi - midi, 12) === 0 && !seen.has(f.note.midi) && seen.add(f.note.midi))
    .sort((a, b) => a.note.midi - b.note.midi)
    .map(f => {
      const t = spokenTitle(f, id);
      return { slug: t.slug, title: t.symbolWithOctave, titleWords: t.wordsWithOctave, fingeringText: f.primary.text_notation, fingering: f };
    });
}
