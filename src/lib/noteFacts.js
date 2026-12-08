// The facts a "How to play <note> on <instrument>" page prints. Everything is
// derived from the chart data or computed; nothing is invented. Rulings that
// shape this file (Music Specialist, round 2):
//   * names use the primary written spelling (noteSlug.primarySpelling);
//   * the concert note is derived from that spelling by moving letters
//     (trumpet down a major second, horn down a perfect fifth), never read from
//     the data's note.concert string;
//   * recorder: no frequency and no "sounds" statement (a soprano sounds an octave
//     above written; alto differs); note names are for "soprano recorder";
//   * no register description text (several are wrong), no pedagogy.beginner_note
//     claim (passed through raw only), no partials, intonation, embouchure or
//     easy/hard claims, no fingerings that are not in the data.
//
//   noteFacts(instrumentMeta, fingering, fingerings) -> facts
//   staffPosition('C4', 'treble') -> { words: '1st ledger line below the staff', ... }

import { chooseInterval, transposePitch } from './instrumentPart.js';
import { spokenNote, parseNote, formatNote, primaryWritten, secondaryWritten, canonicalNoteSlug, noteTitle, transpositionInterval, prettyInstrumentName } from './noteSlug.js';
import { availableScales } from './scales.js';
import { FIRST_FIVE_CONCERT, concertNoteCell } from './concertChart.js';
import { staffStep, STAFF_LINES } from '../components/staffPosition.mjs';

const ORD = n => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

/**
 * Where a written note sits on the staff, in words. Lines and spaces are counted
 * from the bottom (line 1 = bottom line). Uses staffStep from
 * src/components/staffPosition.mjs, the same positions the site's staff drawings use.
 * -> { clef, step, kind: 'line'|'space'|'ledger-line'|'below-ledger'|'above-ledger'|'space-below'|'space-above',
 *      number, ledgerLines, direction: 'on'|'below'|'above', words }
 */
export function staffPosition(written, clef = 'treble') {
  const c = clef === 'bass' ? 'bass' : 'treble';
  const step = staffStep(written.replace(/(#{1,2}|b{1,2})(?=-?\d)/, ''), c);
  if (step == null) return null;
  const r = step - STAFF_LINES[c][0]; // 0 = bottom line, 8 = top line
  const out = { clef: c, step };
  if (r >= 0 && r <= 8) {
    const n = r % 2 === 0 ? r / 2 + 1 : (r + 1) / 2;
    return { ...out, kind: r % 2 === 0 ? 'line' : 'space', number: n, ledgerLines: 0, direction: 'on', words: `${ORD(n)} ${r % 2 === 0 ? 'line' : 'space'} of the staff` };
  }
  if (r === -1) return { ...out, kind: 'space-below', number: null, ledgerLines: 0, direction: 'below', words: 'just below the staff' };
  if (r === 9) return { ...out, kind: 'space-above', number: null, ledgerLines: 0, direction: 'above', words: 'just above the staff' };
  const below = r < 0;
  const d = below ? -r : r - 8; // steps beyond the outer line
  const where = below ? 'below' : 'above';
  if (d % 2 === 0) {
    const n = d / 2;
    return { ...out, kind: 'ledger-line', number: n, ledgerLines: n, direction: where, words: `${ORD(n)} ledger line ${where} the staff` };
  }
  const n = (d - 1) / 2;
  return { ...out, kind: `${where}-ledger`, number: n, ledgerLines: n, direction: where, words: `${below ? 'under' : 'over'} the ${ORD(n)} ledger line ${where} the staff` };
}

/** Concert spelling of a written note, by moving letters (never from the data's concert string). */
export function concertSpelling(written, concertPitchOffset) {
  const off = concertPitchOffset || 0;
  const p = parseNote(written);
  if (!off) return written;
  const { dia } = chooseInterval(0, off);
  const t = transposePitch({ step: p.step, alter: p.alter, octave: p.octave }, dia, off);
  return formatNote(t.step, t.alter, t.octave);
}

// True statements the Music Specialist approved, as flags (pages write the prose).
const INSTRUMENT_FLAGS = {
  'bb-trumpet': { sharesFingeringsWith: ['cornet', 'flugelhorn', 'treble-clef baritone'] },
  euphonium: { bbTubaSameValvesOctaveLower: true },
};

const sameElements = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

export function noteFacts(instrumentMeta, fingering, fingerings = []) {
  const meta = instrumentMeta || {};
  const id = meta.id;
  const isRecorder = id === 'recorder';
  const n = fingering.note;
  const offset = meta.concert_pitch_offset || 0;
  const instrumentName = prettyInstrumentName(meta.name);

  const ref = f => (f ? {
    written: primaryWritten(f.note.midi, id),
    chartWritten: f.note.written,
    slug: canonicalNoteSlug(f.note.midi, id),
    title: noteTitle(f.note.midi, id),
    spoken: spokenNote(primaryWritten(f.note.midi, id)),
    fingeringText: f.primary.text_notation,
  } : null);

  const primary = primaryWritten(n.midi, id);
  const secondary = secondaryWritten(n.midi, id);
  const written = spokenNote(primary);
  const concert = isRecorder ? null : spokenNote(concertSpelling(primary, offset));
  const transposition = offset && !isRecorder ? {
    key: meta.transposition, // 'Bb', 'F', 'Eb'
    interval: transpositionInterval(offset),
    writtenPlain: written.plain,
    writtenSymbol: written.symbol,
    concertPlain: concert.plain,
    concertSymbol: concert.symbol,
    // "Written E♭ on French Horn sounds concert A♭."
    sentence: `Written ${written.symbol} on ${instrumentName} sounds concert ${concert.symbol}.`,
    sentencePlain: `Written ${written.plain} on ${instrumentName} sounds concert ${concert.plain}.`,
  } : null;

  const i = fingerings.indexOf(fingering);
  const idx = i >= 0 ? i : fingerings.findIndex(f => f.note.midi === n.midi);
  const byMidi = new Map(fingerings.map(f => [f.note.midi, f]));
  const range = meta.range || {};
  const bLo = range.beginner_low?.written ? parseNote(range.beginner_low.written).midi : null;
  const bHi = range.beginner_high?.written ? parseNote(range.beginner_high.written).midi : null;
  const register = (meta.registers || []).find(r => r.name === fingering.register) || null;

  // concert major scales offered on the site that contain this written pitch
  const scalesContaining = availableScales(meta, fingerings)
    .map(s => ({ s, note: s.scale.ascending.find(x => x.midi === n.midi) }))
    .filter(x => x.note)
    .map(({ s, note }) => ({ concertKey: { name: s.concertKey.name, plain: s.concertKey.plain, slug: s.concertKey.slug }, writtenKey: { name: s.writtenKey.name, fifths: s.writtenKey.fifths }, degree: note.degree, spelledAs: note.written }));

  // one of the first five band notes (concert Bb C D Eb F) in the band chart's octave; not for recorder
  let firstFive = null;
  if (!isRecorder) {
    const inst = { id, instrument: meta, fingerings };
    const hit = FIRST_FIVE_CONCERT.find(c => concertNoteCell(c, inst).fingering === byMidi.get(n.midi));
    firstFive = { isFirstFive: Boolean(hit), concert: hit || null };
  }

  const facts = {
    instrument: { id, name: instrumentName, clef: meta.clef, mechanism: meta.mechanism },
    isRecorder,
    noteNamesFor: isRecorder ? 'soprano recorder' : null, // "B♭ on soprano recorder"
    slug: canonicalNoteSlug(n.midi, id),
    title: noteTitle(n.midi, id),
    written,
    secondary: secondary ? spokenNote(secondary) : null,
    chartWritten: n.written,
    midi: n.midi,
    transposes: offset !== 0,
    concert,
    transposition,
    frequency: isRecorder ? null : n.frequency, // Hz of the sounding (concert) pitch, A4 = 440
    clef: meta.clef === 'bass' ? 'bass' : 'treble',
    staffPosition: staffPosition(primary, meta.clef),
    register: { name: fingering.register, range: register?.range || null },
    octaveLabel: fingering.octave || null,
    inBeginnerRange: bLo != null && bHi != null ? n.midi >= bLo && n.midi <= bHi : null,
    beginnerRange: bLo != null && bHi != null ? { low: range.beginner_low.written, high: range.beginner_high.written } : null,
    // raw data flag, under correction: do not print as a claim
    rawBeginnerNoteFlag: Boolean(fingering.pedagogy?.beginner_note),
    chartIndex: idx,
    chartLength: fingerings.length,
    previous: ref(idx > 0 ? fingerings[idx - 1] : null),
    next: ref(idx >= 0 && idx < fingerings.length - 1 ? fingerings[idx + 1] : null),
    // chart notes a semitone below and above (by pitch), with their fingering text
    semitoneNeighbours: [
      { direction: 'below', ...ref(byMidi.get(n.midi - 1)) },
      { direction: 'above', ...ref(byMidi.get(n.midi + 1)) },
    ].filter(x => x.written),
    fingering: {
      elements: fingering.primary.elements,
      description: fingering.primary.description,
      text: fingering.primary.text_notation,
    },
    alternatesCount: (fingering.alternates || []).length,
    scalesContaining,
    firstFive,
    flags: INSTRUMENT_FLAGS[id] || {},
  };

  const others = elements => fingerings.filter(f => f !== fingering && sameElements(f.primary.elements, elements)).map(ref);
  if (meta.mechanism === 'valves') {
    const els = fingering.primary.elements;
    facts.valves = {
      combination: fingering.primary.valve_notation ?? null, // '13', '0' = open
      text: fingering.primary.text_notation,
      open: els.length === 0,
      valvesDown: els.filter(e => /^valve-\d+$/.test(e)).map(e => Number(e.slice(6))),
      sameFingeringNotes: others(els),
    };
  } else if (meta.mechanism === 'slide') {
    const pos = fingering.primary.elements.map(e => /^pos-(\d+)$/.exec(e)).filter(Boolean).map(m => Number(m[1]));
    facts.slide = {
      position: pos.length === 1 ? pos[0] : null,
      text: fingering.primary.text_notation,
      // Grouped by the exact position text: the data draws a raised position (♯2nd,
      // ♯3rd) with the same element as the plain one, but they are different positions.
      samePositionNotes: fingerings
        .filter(f => f !== fingering && sameElements(f.primary.elements, fingering.primary.elements)
          && f.primary.text_notation === fingering.primary.text_notation)
        .map(ref),
    };
  }
  return facts;
}

