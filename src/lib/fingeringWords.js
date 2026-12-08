// A fingering in plain words, computed from which elements are pressed: a sentence
// for the page text and a short accessible name for the diagram. Nothing comes from
// the chart data's free text (description, tips): only `elements`, plus a trombone
// fingering's `text_notation` for the sharp positions (♯2nd, ♯3rd), which the data
// draws with the same element as the plain position. No technique, tuning, register,
// harmonic or difficulty statement is ever made. Wording: Music Specialist, round 2.
//
//   fingeringSentence('bb-trumpet', f.primary)        -> 'Press valves 1 and 2.'
//   fingeringSentence('trombone', f.primary)          -> 'Play in 4th position.' / 'Play in ♯2nd position: the slide a little further in than 2nd position.'
//   fingeringSentence('recorder', f.primary)          -> 'Cover the thumb hole and holes 1, 2 and 3.'
//   fingeringSentence('flute', f.primary)             -> 'Left hand: thumb and index finger. Right hand: index finger and little finger on the E♭ key.'
//   fingeringLabel('bb-trumpet', f.primary, 'C♯4')    -> 'Trumpet C sharp 4 fingering: valves 1, 2 and 3'   (labels use words, not ♯/♭)
//   fingeringLabel('trombone', alt, 'F3', { alternate: true }) -> 'Trombone F3 alternate slide position: 6th'
//   alternateWords('flute', entry)                    -> [{ index, fingering, text, sentence, label }] (none for recorder)
//   fluteBflatName(alt, entry)                        -> 'thumb B♭' | 'one-and-one B♭' | 'side-lever B♭' | null
//   fingeringPageNote('french-horn')                  -> one fixed line for the note page, or null
//   fingeringParts('recorder', f.primary)             -> the structured reading the words are built from
//   instrumentNoun('bb-tuba')                         -> 'tuba' ({ capital: true } -> 'Tuba')
//
// `fingering` is a primary or alternate fingering object ({ elements, text_notation })
// or a whole chart entry ({ note, primary, ... }, whose primary is used and whose
// note gives the default title). An element id the instrument does not have throws.

import { primaryWritten, spokenNote } from './noteSlug.js';
import { parseNoteName } from './instrumentPart.js';

const NOUN = {
  recorder: 'soprano recorder', flute: 'flute', 'bb-trumpet': 'trumpet', 'french-horn': 'French horn',
  trombone: 'trombone', euphonium: 'euphonium', 'bb-tuba': 'tuba',
};
const VALVED = new Set(['bb-trumpet', 'french-horn', 'euphonium', 'bb-tuba']);

/** The instrument as a noun in running text: 'trumpet', 'French horn', 'soprano recorder', 'tuba'. */
export function instrumentNoun(instrumentId, { capital = false } = {}) {
  const n = NOUN[instrumentId];
  if (!n) throw new Error(`No fingering words for instrument "${instrumentId}"`);
  return capital ? n[0].toUpperCase() + n.slice(1) : n;
}

/** 'a', 'a and b', 'a, b and c'; with an Oxford comma when an item itself contains ' and '. */
export function listWords(items) {
  const a = items.filter(Boolean);
  if (a.length <= 1) return a[0] || '';
  const head = a.slice(0, -1).join(', ');
  const comma = a.slice(0, -1).some(x => x.includes(' and ')) ? ',' : '';
  return `${head}${comma} and ${a[a.length - 1]}`;
}

const ORD = n => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const unknown = (instrumentId, id) => new Error(`Unknown ${instrumentId} fingering element "${id}"`);
const fingeringOf = f => (f && f.primary && !Array.isArray(f.elements) ? f.primary : f);

/** Symbols to words for accessible names: 'the E♭ key' -> 'the E flat key', '♯2nd' -> 'sharp 2nd'. */
const symbolsToWords = s => String(s)
  .replace(/([A-G])♯/g, '$1 sharp').replace(/([A-G])♭/g, '$1 flat')
  .replace(/♯/g, 'sharp ').replace(/♭/g, 'flat ');

/** A written note for a label: 'C4' -> 'C4' (letter then octave), 'C#4' -> 'C sharp 4', 'Bb2' -> 'B flat 2'. */
function labelNote(written) {
  const s = spokenNote(written);
  return s.accidentalWord ? s.plainWithOctave : `${s.letter}${s.octave}`;
}

/** A note title in words: 'C♯4' / 'C#4' -> 'C sharp 4', 'B♭4' -> 'B flat 4', 'C4' -> 'C4'; anything else symbol-free. */
function titleWords(title) {
  const ascii = String(title).trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  if (/^[A-G](#{1,2}|b{1,2})?-?\d+$/.test(ascii)) return labelNote(ascii);
  return symbolsToWords(title);
}

// ---------------------------------------------------------------- parts

function valveParts(instrumentId, elements) {
  const valves = elements.map(e => {
    const m = /^valve-([123])$/.exec(e);
    if (!m) throw unknown(instrumentId, e);
    return Number(m[1]);
  });
  if (new Set(valves).size !== valves.length) throw new Error(`${instrumentId}: a valve is listed twice`);
  return { kind: 'valves', valves: valves.sort((a, b) => a - b), open: valves.length === 0 };
}

function slideParts(instrumentId, elements, text) {
  if (elements.length !== 1) throw new Error(`trombone: a slide fingering has exactly one position, got [${elements.join(', ')}]`);
  const m = /^pos-([1-7])$/.exec(elements[0]);
  if (!m) throw unknown(instrumentId, elements[0]);
  const position = Number(m[1]);
  const t = text == null ? '' : String(text).trim();
  let raised = false;
  if (t) {
    const tm = /^(♯?)([1-7])(st|nd|rd|th)$/.exec(t);
    if (!tm || Number(tm[2]) !== position) throw new Error(`trombone: position text "${t}" does not match ${elements[0]}`);
    raised = tm[1] === '♯';
  }
  return { kind: 'slide', position, raised, positionText: t || ORD(position) };
}

// Recorder: thumb hole on the back, holes 1-3 left hand (L1-L3), 4-7 right hand
// (R1-R4); holes 6 and 7 are double holes, R3-half / R4-half cover one of the pair.
const RECORDER_HOLE = { L1: 1, L2: 2, L3: 3, R1: 4, R2: 5, R3: 6, R4: 7 };
const RECORDER_HALF = { 'R3-half': 6, 'R4-half': 7 };

function recorderParts(elements) {
  let thumb = 'open';
  const holes = [], halfHoles = [];
  let bell = false;
  for (const e of elements) {
    if (e === 'thumb' || e === 'thumb-half') {
      if (thumb !== 'open') throw new Error('recorder: the thumb hole is listed twice');
      thumb = e === 'thumb' ? 'covered' : 'half';
    } else if (e in RECORDER_HOLE) holes.push(RECORDER_HOLE[e]);
    else if (e in RECORDER_HALF) halfHoles.push(RECORDER_HALF[e]);
    else if (e === 'bell') bell = true;
    else throw unknown('recorder', e);
  }
  const all = [...holes, ...halfHoles];
  if (new Set(all).size !== all.length) throw new Error('recorder: a hole is both covered and half-covered, or listed twice');
  return { kind: 'holes', thumb, holes: holes.sort((a, b) => a - b), halfHoles: halfHoles.sort((a, b) => a - b), bell };
}

// Flute: element -> [hand, kind, words]. 'thumb' / 'finger' are the player's own
// fingers on the main keys; 'pinky' keys are named with the little finger; 'key' is
// a named key with no finger (side lever, trill keys); 'foot' keys combine (see footKey).
const FLUTE = {
  thumb: ['left', 'thumb', 'thumb'],
  Bb: ['left', 'thumb', 'B♭ thumb key'],
  L1: ['left', 'finger', 'index'], L2: ['left', 'finger', 'middle'], L3: ['left', 'finger', 'ring'],
  'G#': ['left', 'pinky', 'the G♯ key'],
  R1: ['right', 'finger', 'index'], R2: ['right', 'finger', 'middle'], R3: ['right', 'finger', 'ring'],
  'Bb-lever': ['right', 'key', 'the B♭ side lever'],
  'D-trill': ['right', 'key', 'the D trill key'],
  'D#-trill': ['right', 'key', 'the D♯ trill key'],
  Eb: ['right', 'pinky', 'the E♭ key'],
  'C#': ['right', 'foot', 'C♯'], C: ['right', 'foot', 'C'], B: ['right', 'foot', 'B'],
};
const FLUTE_ORDER = ['thumb', 'Bb', 'L1', 'L2', 'L3', 'G#', 'R1', 'R2', 'R3', 'Bb-lever', 'D-trill', 'D#-trill', 'Eb', 'C#', 'C', 'B'];

// The foot keys go down together: C♯ alone, C♯ + C (low C), C♯ + C + B (low B).
function footKey(foot) {
  const k = foot.join(' ');
  if (!k) return null;
  if (k === 'C♯') return 'the C♯ key';
  if (k === 'C♯ C') return 'the low C key';
  if (k === 'C♯ C B') return 'the low B key';
  throw new Error(`flute: unexpected foot keys [${foot.join(', ')}]`);
}

function fluteParts(elements) {
  for (const e of elements) if (!(e in FLUTE)) throw unknown('flute', e);
  if (new Set(elements).size !== elements.length) throw new Error('flute: a key is listed twice');
  if (elements.includes('thumb') && elements.includes('Bb')) throw new Error('flute: both thumb keys are listed');
  const s = new Set(elements);
  const hand = h => {
    const ids = FLUTE_ORDER.filter(e => s.has(e) && FLUTE[e][0] === h);
    const of = kind => ids.filter(e => FLUTE[e][1] === kind).map(e => FLUTE[e][2]);
    const foot = footKey(of('foot'));
    return { elements: ids, thumb: of('thumb')[0] || null, fingers: of('finger'), keys: of('key'), littleFinger: [...of('pinky'), foot].filter(Boolean) };
  };
  return { kind: 'keys', left: hand('left'), right: hand('right') };
}

/**
 * The structured reading of a fingering, from its elements only:
 *   valves  { kind: 'valves', valves: [1, 2], open }
 *   slide   { kind: 'slide', position: 2, raised: true, positionText: '♯2nd' }
 *   holes   { kind: 'holes', thumb: 'covered'|'half'|'open', holes: [1, 2, 3], halfHoles: [6], bell }
 *   keys    { kind: 'keys', left: { thumb, fingers, keys, littleFinger, elements }, right: {...} }
 * Throws on an element the instrument does not have.
 */
export function fingeringParts(instrumentId, fingering) {
  const fg = fingeringOf(fingering);
  if (!fg || !Array.isArray(fg.elements)) throw new TypeError('A fingering with an elements array is required');
  const els = fg.elements;
  if (VALVED.has(instrumentId)) return valveParts(instrumentId, els);
  if (instrumentId === 'trombone') return slideParts(instrumentId, els, fg.text_notation);
  if (instrumentId === 'recorder') return recorderParts(els);
  if (instrumentId === 'flute') return fluteParts(els);
  throw new Error(`No fingering words for instrument "${instrumentId}"`);
}

// ---------------------------------------------------------------- words

const numberList = ns => listWords(ns.map(String));
/** 'hole 1', 'holes 1 and 2', 'holes 1, 2 and 3', 'holes 1 to 5' (a run of four or more). */
function holesWords(ns) {
  if (ns.length === 1) return `hole ${ns[0]}`;
  const run = ns.every((n, i) => i === 0 || n === ns[i - 1] + 1);
  return run && ns.length >= 4 ? `holes ${ns[0]} to ${ns[ns.length - 1]}` : `holes ${numberList(ns)}`;
}
const doubleHoleWords = ns => ns.map(n => `only one of the two small holes at hole ${n}`);

function fluteHandWords(h) {
  const fingerWords = h.fingers.length ? `${listWords(h.fingers)} finger${h.fingers.length > 1 ? 's' : ''}` : null;
  const plainThumb = h.thumb === 'thumb';
  // a plain thumb joins the finger list: 'thumb and index finger', 'thumb, index and middle fingers'
  const items = plainThumb && h.fingers.length
    ? [`${listWords(['thumb', ...h.fingers])} finger${h.fingers.length > 1 ? 's' : ''}`]
    : [plainThumb ? 'thumb' : null, fingerWords];
  items.push(...h.keys);
  if (h.littleFinger.length) items.push(`little finger on ${listWords(h.littleFinger)}`);
  let out = listWords(items.filter(Boolean));
  // the B♭ thumb key goes last, set apart, so it cannot be heard as one more finger
  if (h.thumb && !plainThumb) out = out ? `${out}, with the thumb on the ${h.thumb}` : `the thumb on the ${h.thumb}`;
  return out || null;
}

function sentenceFromParts(p) {
  switch (p.kind) {
    case 'valves':
      return p.open ? 'Open: no valves pressed.' : `Press valve${p.valves.length > 1 ? 's' : ''} ${numberList(p.valves)}.`;
    case 'slide':
      return p.raised
        ? `Play in ${p.positionText} position: the slide a little further in than ${ORD(p.position)} position.`
        : `Play in ${ORD(p.position)} position.`;
    case 'holes': {
      const covered = p.holes.length ? holesWords(p.holes) : null;
      const clauses = [];
      if (p.thumb === 'covered') clauses.push(covered ? `cover the thumb hole and ${covered}` : 'cover the thumb hole');
      else {
        if (p.thumb === 'half') clauses.push('pinch the thumb hole (leave a small gap open)');
        if (covered) clauses.push(`cover ${covered}`);
      }
      clauses.push(...doubleHoleWords(p.halfHoles).map(w => `cover ${w}`));
      if (p.bell) clauses.push('close the bottom end of the recorder');
      if (!clauses.length) return 'Leave every hole open.';
      const out = listWords(clauses);
      return `${out[0].toUpperCase()}${out.slice(1)}${p.thumb === 'open' ? '; leave the thumb hole open' : ''}.`;
    }
    case 'keys': {
      const l = fluteHandWords(p.left), r = fluteHandWords(p.right);
      if (!l && !r) return 'No keys pressed.';
      return `Left hand: ${l || 'no keys pressed'}. Right hand: ${r || 'no keys pressed'}.`;
    }
    default:
      throw new Error(`Unknown fingering kind ${p.kind}`);
  }
}

/**
 * A plain-English sentence stating the fingering (which valves, slide position,
 * holes or keys), computed from its elements. Keeps ♯/♭ symbols. See the examples at the top.
 */
export function fingeringSentence(instrumentId, fingering) {
  return sentenceFromParts(fingeringParts(instrumentId, fingering));
}

function labelDetail(p) {
  switch (p.kind) {
    case 'valves':
      return p.open ? 'open, no valves pressed' : `valve${p.valves.length > 1 ? 's' : ''} ${numberList(p.valves)}`;
    case 'slide':
      return p.raised ? `sharp ${ORD(p.position)}, slightly in from ${ORD(p.position)}` : ORD(p.position);
    case 'holes': {
      const parts = [];
      const thumbCovered = p.thumb === 'covered';
      if (thumbCovered && p.holes.length) parts.push(`thumb hole and ${holesWords(p.holes)} covered`);
      else if (thumbCovered) parts.push('thumb hole covered');
      else {
        if (p.thumb === 'half') parts.push('thumb hole pinched, small gap open');
        if (p.holes.length) parts.push(`${holesWords(p.holes)} covered`);
      }
      parts.push(...p.halfHoles.map(n => `one of the two small holes at hole ${n} covered`));
      if (p.bell) parts.push('bottom end closed');
      if (p.thumb === 'open') parts.push('thumb hole open');
      return parts.join(', ');
    }
    case 'keys': {
      const l = fluteHandWords(p.left), r = fluteHandWords(p.right);
      // a hand that presses nothing is said, as in the sentence: 'left hand no keys pressed; right hand ...'
      if (!l && !r) return 'no keys pressed';
      return symbolsToWords(`left hand ${l || 'no keys pressed'}; right hand ${r || 'no keys pressed'}`);
    }
    default:
      throw new Error(`Unknown fingering kind ${p.kind}`);
  }
}

/**
 * A short accessible name for a fingering diagram, in words (no ♯/♭ symbols):
 *   'Trumpet C sharp 4 fingering: valves 1, 2 and 3'
 *   'Trombone F3 slide position: 1st', 'Trombone B flat 2 slide position: 1st'
 *   'Soprano recorder B4 fingering: thumb hole and hole 1 covered'
 * noteTitle is the note ('C♯4', 'C#4'), turned into words; when omitted and a chart
 * entry is passed, its primary spelling is used. { alternate: true } ->
 * '... alternate fingering: ...', { alternate: 2 } -> '... alternate fingering 2: ...'.
 */
export function fingeringLabel(instrumentId, fingering, noteTitle, { alternate = false } = {}) {
  const p = fingeringParts(instrumentId, fingering);
  let title = noteTitle == null ? null : titleWords(noteTitle);
  if (title == null && fingering?.note?.midi != null) title = labelNote(primaryWritten(fingering.note.midi, instrumentId));
  const what = p.kind === 'slide' ? 'slide position' : 'fingering';
  const alt = alternate === true || typeof alternate === 'number' ? 'alternate ' : '';
  const num = typeof alternate === 'number' ? ` ${alternate}` : '';
  const head = [instrumentNoun(instrumentId, { capital: true }), title].filter(Boolean).join(' ');
  return `${head} ${alt}${what}${num}: ${labelDetail(p)}`;
}

// Recorder alternates are not shown: unverified, and some are German-system fingerings.
const NO_ALTERNATES = new Set(['recorder']);

/**
 * Sentence and label for every alternate of a chart entry, in data order, without
 * the alternates' description text: [{ index: 1, fingering, text, sentence, label }].
 * Always [] for recorder.
 */
export function alternateWords(instrumentId, entry, noteTitle) {
  if (NO_ALTERNATES.has(instrumentId)) return [];
  const alts = entry?.alternates || [];
  let title = noteTitle;
  if (title == null && entry?.note?.midi != null) title = primaryWritten(entry.note.midi, instrumentId);
  return alts.map((a, i) => ({
    index: i + 1,
    fingering: a,
    text: a.text_notation ?? null,
    sentence: fingeringSentence(instrumentId, a),
    label: fingeringLabel(instrumentId, a, title, { alternate: alts.length > 1 ? i + 1 : true }),
  }));
}

// ---------------------------------------------------------------- named flute B♭ fingerings

const BFLAT_NAMES = [
  ['thumb B♭', ['Bb', 'L1', 'Eb']],
  ['one-and-one B♭', ['thumb', 'L1', 'R1', 'Eb']],
  ['side-lever B♭', ['thumb', 'L1', 'Bb-lever', 'Eb']],
];
const BFLAT_MIDIS = new Set([70, 82]); // written B♭4, B♭5

/**
 * The usual name of a flute B♭ fingering, matching the whole element set exactly:
 * 'thumb B♭' {Bb, L1, Eb}, 'one-and-one B♭' {thumb, L1, R1, Eb}, 'side-lever B♭'
 * {thumb, L1, Bb-lever, Eb}; null for any other set. Only for B♭4 and B♭5: `note` is
 * the chart entry, a written MIDI number or a note name, and any other note gives null.
 * fluteBflatName(entry) uses the entry's primary; fluteBflatName(alt, entry) an alternate.
 */
export function fluteBflatName(fingering, note = fingering) {
  const midi = typeof note === 'number' ? note
    : typeof note === 'string' ? parseNoteName(note.replace(/♭/g, 'b').replace(/♯/g, '#'))
      : note?.note?.midi;
  if (!BFLAT_MIDIS.has(midi)) return null;
  const els = fingeringOf(fingering)?.elements;
  if (!Array.isArray(els)) return null;
  const key = [...els].sort().join(' ');
  const hit = BFLAT_NAMES.find(([, set]) => [...set].sort().join(' ') === key);
  return hit ? hit[0] : null;
}

// ---------------------------------------------------------------- per-instrument page note

const PAGE_NOTE = {
  'french-horn': 'These are F horn fingerings. On a double horn the thumb valve stays up.',
  recorder: 'Holes are numbered 1 to 7 from the top. The thumb hole is on the back.',
};

/** One fixed line for an instrument's note pages, or null. */
export function fingeringPageNote(instrumentId) {
  return PAGE_NOTE[instrumentId] ?? null;
}
