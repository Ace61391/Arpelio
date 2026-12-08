// Sight-reading exercises built only from the notes a class already knows.
//
//   generateSheet(options) -> { xml, exercises, fifths, home, seed }
//
// Everything is deterministic for a given seed, so a sheet can be shared as a
// link and printed again identically.
//
// Musical rules (beginner method-book practice):
//   * melodies move mostly by step; leaps are limited by the "melody" setting and
//     a leap is followed by a step back the other way (gap fill);
//   * 4-bar phrases: inner phrases end on a long note on the 2nd or 5th degree
//     (a half cadence), the last phrase ends on the home note, approached by step;
//   * every note the teacher picked appears, nothing else does;
//   * rhythms only from the chosen level; half notes start on beats 1 or 3 in 4/4,
//     no rest begins or ends an exercise, no two rests in a row;
//   * a key signature only when the notes need one (B-A-G stays in C, so young
//     readers never see a sharp they do not play).

const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
// major keys, simplest first: [fifths, tonic pitch class]
const KEYS = [[0, 0], [1, 7], [-1, 5], [2, 2], [-2, 10], [3, 9], [-3, 3], [4, 4], [-4, 8], [5, 11], [-5, 1]];

export const TIME_SIGNATURES = ['2/4', '3/4', '4/4'];
export const RHYTHM_LEVELS = [
  { level: 1, label: 'Whole, half, dotted half, quarter notes' },
  { level: 2, label: '+ quarter and half rests' },
  { level: 3, label: '+ eighth-note pairs' },
  { level: 4, label: '+ dotted quarter and eighth' },
];

/**
 * Every rhythm value the generator can put on a rhythm-only sheet: the level that
 * introduces it and the time signatures it fits in. tests/rhythmLevels.test.mjs sweeps
 * seeds and checks this table against what generateRhythmSheet actually emits, both
 * ways. (In 2/4 a half rest fills the bar and is engraved as a whole-bar rest.)
 */
export const RHYTHM_VALUES = [
  { id: 'whole', group: 'note', word: 'whole', level: 1, times: ['4/4'] },
  { id: 'dotted-half', group: 'note', word: 'dotted half', level: 1, times: ['3/4', '4/4'] },
  { id: 'half', group: 'note', word: 'half', level: 1, times: ['2/4', '3/4', '4/4'] },
  { id: 'quarter', group: 'note', word: 'quarter', level: 1, times: ['2/4', '3/4', '4/4'] },
  { id: 'quarter-rest', group: 'rest', word: 'quarter', level: 2, times: ['2/4', '3/4', '4/4'] },
  { id: 'half-rest', group: 'rest', word: 'half', level: 2, times: ['3/4', '4/4'] },
  { id: 'bar-rest', group: 'rest', word: 'whole', level: 2, times: ['2/4'] },
  { id: 'eighth-pair', group: 'pair', word: 'eighth-note pairs', level: 3, times: ['2/4', '3/4', '4/4'] },
  { id: 'dotted-quarter-eighth', group: 'pair', word: 'dotted quarter and eighth', level: 4, times: ['2/4', '3/4', '4/4'] },
];

const listWords = ws => (ws.length < 2 ? ws.join('') : `${ws.slice(0, -1).join(', ')} and ${ws[ws.length - 1]}`);

/** Ids of the rhythm values a rhythm-only sheet can contain at a level and time signature. */
export function rhythmValuesFor(level, time) {
  return RHYTHM_VALUES.filter(v => v.level <= level && v.times.includes(time)).map(v => v.id);
}

/**
 * Everything a rhythm-only sheet at this level and time can contain, in words:
 * rhythmLevelDescription(1, '2/4') -> 'Half and quarter notes'
 * rhythmLevelDescription(4, '4/4') -> 'Whole, dotted half, half and quarter notes; quarter and half rests;
 *   eighth-note pairs; dotted quarter and eighth'
 */
export function rhythmLevelDescription(level, time) {
  const vs = RHYTHM_VALUES.filter(v => v.level <= level && v.times.includes(time));
  const words = g => vs.filter(v => v.group === g).map(v => v.word);
  const parts = [];
  if (words('note').length) parts.push(`${listWords(words('note'))} notes`);
  if (words('rest').length) parts.push(`${listWords(words('rest'))} rests`);
  parts.push(...words('pair'));
  const s = parts.join('; ');
  return s[0].toUpperCase() + s.slice(1);
}

// Labels for rhythm-only use (Product Designer's Release 3 proposal), each naming what
// its level adds; rhythmAdds is what the label names (bar-rest counts as a half rest).
// `label` (shown on the pitched page) is the same text (Music Specialist ruling, Release 3).
const RHYTHM_ONLY_LABELS = {
  1: ['Whole, half, dotted half, quarter notes', ['whole', 'half', 'dotted-half', 'quarter']],
  2: ['+ quarter and half rests', ['quarter-rest', 'half-rest']],
  3: ['+ eighth-note pairs', ['eighth-pair']],
  4: ['+ dotted quarter and eighth', ['dotted-quarter-eighth']],
};
for (const l of RHYTHM_LEVELS) {
  l.rhythmLabel = RHYTHM_ONLY_LABELS[l.level][0];
  l.rhythmAdds = RHYTHM_ONLY_LABELS[l.level][1];
  l.rhythmValues = Object.fromEntries(TIME_SIGNATURES.map(t => [t, rhythmValuesFor(l.level, t)]));
  l.rhythmDescription = Object.fromEntries(TIME_SIGNATURES.map(t => [t, rhythmLevelDescription(l.level, t)]));
}

/**
 * Title of a rhythm-only sheet: rhythmSheetTitle({ rhythm: 2, time: '4/4' }) ->
 * 'Rhythm Reading: Level 2, 4/4'; with answerKey: '… (Answer Key)'. Level and time
 * are normalised as generateRhythmSheet does.
 */
export function rhythmSheetTitle({ rhythm, time, answerKey = false } = {}) {
  const level = Math.max(1, Math.min(4, Number(rhythm) || 1));
  const t = TIME_SIGNATURES.includes(time) ? time : '4/4';
  return `Rhythm Reading: Level ${level}, ${t}${answerKey ? ' (Answer Key)' : ''}`;
}
export const MELODY_MOTION = [
  { leap: 1, label: 'Steps only' },
  { leap: 2, label: 'Steps and skips' },
  { leap: 4, label: 'Bigger leaps' },
];

// ---------------------------------------------------------------- random

/** Small, fast, seedable PRNG (mulberry32). */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
/** A short code a teacher can read out or type ("K7Q2M"). */
export function newSeedCode(random = Math.random) {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(random() * CODE_CHARS.length)];
  return s;
}

function pick(random, items, weight = () => 1) {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return undefined;
  let r = random() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r < 0) return items[i]; }
  return items[items.length - 1];
}

// ---------------------------------------------------------------- pitch

const keyAlter = (fifths, step) => {
  if (fifths > 0) return SHARP_ORDER.indexOf(step) < fifths ? 1 : 0;
  if (fifths < 0) return [...SHARP_ORDER].reverse().indexOf(step) < -fifths ? -1 : 0;
  return 0;
};

// Without a key signature, black keys are spelled as beginners meet them: F♯ and C♯, but B♭, E♭ and A♭.
const PLAIN = { 1: ['C', 1], 3: ['E', -1], 6: ['F', 1], 8: ['A', -1], 10: ['B', -1] };

/** Spell a MIDI note in a key: scale notes as the key spells them, others as sharps (sharp keys) or flats. */
export function spell(midi, fifths = 0) {
  const pc = ((midi % 12) + 12) % 12;
  let best = null;
  for (const step of STEPS) {
    const alter = keyAlter(fifths, step);
    if ((STEP_PC[step] + alter + 12) % 12 === pc) { best = { step, alter }; break; }
  }
  if (!best && fifths === 0 && PLAIN[pc]) best = { step: PLAIN[pc][0], alter: PLAIN[pc][1] };
  if (!best) {
    const flat = fifths < 0;
    for (const step of STEPS) {
      const alter = flat ? -1 : 1;
      if ((STEP_PC[step] + alter + 12) % 12 === pc) { best = { step, alter }; break; }
    }
  }
  const octave = Math.round((midi - STEP_PC[best.step] - best.alter) / 12) - 1;
  return { ...best, octave };
}

export const noteName = (midi, fifths = 0) => {
  const { step, alter, octave } = spell(midi, fifths);
  return `${step}${alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)}${octave}`;
};

/** Key signature for a set of notes: none if they are all naturals, otherwise the
 *  simplest major key containing them all (preferring one whose tonic is the home note). */
export function chooseKey(midis, homeMidi) {
  const pcs = new Set(midis.map(m => ((m % 12) + 12) % 12));
  if ([...pcs].every(pc => MAJOR.includes(pc))) return 0;
  const fits = KEYS.filter(([, tonic]) => [...pcs].every(pc => MAJOR.includes((pc - tonic + 12) % 12)));
  if (!fits.length) return 0; // chromatic set: accidentals as needed
  const homePc = ((homeMidi % 12) + 12) % 12;
  const score = ([fifths, tonic]) => Math.abs(fifths) + (tonic === homePc ? 0 : 0.5);
  return fits.sort((a, b) => score(a) - score(b))[0][0];
}

// ---------------------------------------------------------------- rhythm

// Durations in eighth notes (MusicXML divisions = 2 per quarter).
const TYPE = { 1: ['eighth', 0], 2: ['quarter', 0], 3: ['quarter', 1], 4: ['half', 0], 6: ['half', 1], 8: ['whole', 0] };

// Rhythm cells: each starts on a beat. ev: [duration, isRest]
const CELLS = [
  { ev: [[2, false]], level: 1, weight: 5 },
  { ev: [[4, false]], level: 1, weight: 2.4, on: 'strong' },
  { ev: [[6, false]], level: 1, weight: 0.8, on: 'downbeat' },
  { ev: [[8, false]], level: 1, weight: 0.5, on: 'downbeat' },
  { ev: [[2, true]], level: 2, weight: 1.1 },
  { ev: [[4, true]], level: 2, weight: 0.3, on: 'strong' },
  { ev: [[1, false], [1, false]], level: 3, weight: 2.6, beam: true },
  { ev: [[3, false], [1, false]], level: 4, weight: 1.4, dotted: true },
];

const cellLength = c => c.ev.reduce((a, [d]) => a + d, 0);

// strict (rhythm-only sheets): in 4/4 a dotted quarter + eighth starts only on beat 1 or 3,
// so it never hides beat 3. Off for pitched sheets, whose shared codes must not change.
function allowedAt(cell, pos, barLen, strict = false) {
  const len = cellLength(cell);
  if (pos + len > barLen) return false;
  if (strict && cell.dotted && barLen === 8 && pos % 4 !== 0) return false;
  if (cell.on === 'downbeat') return pos === 0;
  // half notes on beat 1 or 3 of 4/4 and beat 1 or 2 of 3/4; half rests only where they cannot hide a beat
  if (cell.on === 'strong') return barLen === 8 ? pos % 4 === 0 : barLen === 6 && !cell.ev[0][1] ? pos <= 2 : pos === 0;
  return true;
}

// A bar that ends a phrase: shorter notes, then a long note to finish on.
function cadenceBar(random, barLen, level) {
  const options = {
    4: [[[4, false]]],
    6: [[[6, false]], [[2, false], [4, false]]],
    8: [[[8, false]], [[4, false], [4, false]], [[2, false], [2, false], [4, false]]],
  }[barLen].slice();
  if (level >= 3 && barLen >= 6) options.push([[1, false], [1, false], ...(barLen === 8 ? [[2, false]] : []), [4, false]]);
  if (level >= 4 && barLen === 8) options.push([[3, false], [1, false], [4, false]]);
  const chosen = pick(random, options, o => (o.length === 1 ? 0.6 : 1));
  const bar = chosen.map(([dur, rest]) => ({ dur, rest, beamStart: false, beamEnd: false }));
  // eighth notes come in beamed pairs
  for (let i = 0; i + 1 < bar.length; i++) {
    if (bar[i].dur === 1 && bar[i + 1].dur === 1) { bar[i].beamStart = true; bar[i + 1].beamEnd = true; i++; }
  }
  bar[bar.length - 1].cadence = true; // the long note the phrase ends on
  return bar;
}

function rhythmBar(random, barLen, level, strict = false) {
  const out = [];
  let pos = 0;
  while (pos < barLen) {
    const cells = CELLS.filter(c => c.level <= level && allowedAt(c, pos, barLen, strict));
    const cell = pick(random, cells, c => c.weight);
    cell.ev.forEach(([dur, rest], i) => out.push({
      dur, rest,
      beamStart: Boolean(cell.beam && i === 0),
      beamEnd: Boolean(cell.beam && i === cell.ev.length - 1),
    }));
    pos += cellLength(cell);
  }
  return out;
}

/** Bars of rhythm for one exercise, with phrase-end bars marked. */
function rhythm(random, { bars, barLen, level, strict = false }) {
  const out = [];
  for (let b = 0; b < bars; b++) {
    const phraseEnd = (b + 1) % 4 === 0 || b === bars - 1;
    let bar;
    for (let tries = 0; tries < 20; tries++) {
      bar = phraseEnd ? cadenceBar(random, barLen, level) : rhythmBar(random, barLen, level, strict);
      // whole-bar notes everywhere make a dull exercise; keep at most one per phrase
      const wholeBar = bar.length === 1 && !bar[0].rest;
      const prevWhole = out.length && out[out.length - 1].length === 1;
      if (!(wholeBar && prevWhole) && !(b === 0 && bar[0].rest)) break;
    }
    bar.forEach(e => { e.phraseEnd = phraseEnd && e.cadence; e.final = b === bars - 1 && e.cadence; });
    out.push(bar);
  }
  // no two rests in a row (across bars too); a rest never directly before a phrase-end note
  const flat = out.flat();
  for (let i = 1; i < flat.length; i++) {
    if (flat[i].rest && (flat[i - 1].rest || flat[i + 1]?.phraseEnd)) flat[i].rest = false;
  }
  return out;
}

// ---------------------------------------------------------------- melody

function melody(random, { notes, events, homeIdx, leap }) {
  const n = notes.length;
  const pitched = events.filter(e => !e.rest);
  const homeMidi = notes[homeIdx];
  const degree = j => ((notes[j] - homeMidi) % 12 + 12) % 12;
  const all = notes.map((m, j) => j);
  const halfCadence = all.filter(j => [2, 7].includes(degree(j)));
  const triad = all.filter(j => [0, 3, 4, 7].includes(degree(j)));
  const ends = pitched.map((e, i) => (e.phraseEnd || e.final ? i : -1)).filter(i => i >= 0);
  const last = pitched.length - 1;
  const reach = (from, to, moves) => Math.abs(from - to) <= leap * moves;

  // Phrase targets are chosen as each phrase starts, among the notes still
  // reachable by the allowed moves, keeping the final home note reachable too:
  // inner phrases end on a 2nd or 5th degree (half cadence), the last on home.
  const targetFor = new Map([[last, homeIdx]]);
  const targetAt = (t, i, prev) => {
    if (!targetFor.has(t)) {
      const ok = j => (prev == null || reach(prev, j, t - i + 1)) && reach(j, homeIdx, last - t);
      const choices = [halfCadence.filter(ok), all.filter(j => j !== homeIdx && ok(j)), all.filter(ok)].find(c => c.length);
      targetFor.set(t, choices ? pick(random, choices, j => (degree(j) === 7 ? 2 : 1)) : homeIdx); // the 5th more often than the 2nd
    }
    return targetFor.get(t);
  };

  const used = new Set();
  const out = [];
  let prevMove = 0;
  for (let i = 0; i < pitched.length; i++) {
    const prev = i ? out[i - 1] : null;
    const t = ends.find(x => x >= i);
    const tIdx = targetAt(t, i, prev);
    const left = t - i; // notes until the target (0 = this is it)
    let idx;
    if (left === 0) idx = tIdx;
    else {
      const candidates = all.filter(j => reach(j, tIdx, left) && reach(j, homeIdx, last - i) && (prev == null || reach(prev, j, 1)));
      const weight = j => {
        if (prev == null) return triad.includes(j) ? 3 : 0.4; // start on a note of the home chord
        if (n === 1) return 1;
        const d = j - prev, ad = Math.abs(d);
        let w = [0.7, 3, 1.1, 0.5, 0.35][Math.min(ad, 4)];
        if (ad === 0 && out.length >= 2 && out[out.length - 2] === prev) w *= 0.05; // no third repeat
        if (Math.abs(prevMove) >= 2 && ad > 0) w *= Math.sign(d) === Math.sign(prevMove) ? 0.15 : 2.2; // gap fill
        if (out.length >= 3 && out[out.length - 2] === j && out[out.length - 3] === prev) w *= 0.3; // no see-saw
        if (!used.has(j)) w *= 2.4; // practise every known note
        // arch contour: rise through the first half of a phrase, settle in the second
        const start = ends.filter(x => x < i).pop() ?? -1;
        const phase = (i - start) / (t - start);
        if (d !== 0) w *= phase < 0.5 ? (d > 0 ? 1.6 : 0.7) : (d < 0 ? 1.3 : 0.85);
        if (left === 1) { // the note before a phrase end: step into it
          if (Math.abs(j - tIdx) === 1) w *= 3;
          else if (j === tIdx) w *= 0.25;
        }
        return w;
      };
      idx = pick(random, candidates, weight) ?? candidates[0] ?? tIdx;
    }
    prevMove = i ? idx - out[i - 1] : 0;
    out.push(idx);
    used.add(idx);
  }
  return out;
}

function goodMelody(idxs, notes) {
  if (notes.length > 1) {
    // never more than three of the same note in a row
    for (let i = 3; i < idxs.length; i++) if (idxs[i] === idxs[i - 1] && idxs[i] === idxs[i - 2] && idxs[i] === idxs[i - 3]) return false;
    // every known note is practised (when there are enough notes to go round)
    if (idxs.length >= notes.length * 2 && new Set(idxs).size < notes.length) return false;
  }
  return true;
}

// ---------------------------------------------------------------- MusicXML

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ACC = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };

function noteXml(e, fifths, barState) {
  const [type, dots] = TYPE[e.dur];
  const parts = ['<note>'];
  let accidental = '';
  if (e.rest) parts.push('<rest/>');
  else {
    const { step, alter, octave } = spell(e.midi, fifths);
    const key = step + octave;
    const current = barState.has(key) ? barState.get(key) : keyAlter(fifths, step);
    if (current !== alter) accidental = `<accidental>${ACC[alter]}</accidental>`;
    barState.set(key, alter);
    parts.push(`<pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${octave}</octave></pitch>`);
  }
  parts.push(`<duration>${e.dur}</duration><type>${type}</type>${'<dot/>'.repeat(dots)}${accidental}`);
  if (e.beamStart) parts.push('<beam number="1">begin</beam>');
  else if (e.beamEnd) parts.push('<beam number="1">end</beam>');
  parts.push('</note>');
  return parts.join('');
}

function toMusicXml({ title, composer, instrumentName, clef, fifths, time, tempo, exercises, split = [] }) {
  const [beats, beatType] = time.split('/');
  const clefXml = clef === 'bass' ? '<clef><sign>F</sign><line>4</line></clef>' : '<clef><sign>G</sign><line>2</line></clef>';
  const measures = [];
  let number = 0;
  exercises.forEach((ex, xi) => {
    ex.bars.forEach((bar, bi) => {
      number++;
      const m = [`<measure number="${number}">`];
      // each exercise, and each 4-bar phrase, starts a new line: one phrase per line reads best
      // (a phrase too wide for one line is set as 2 + 2 bars rather than 3 + 1: see phraseOf)
      const halves = split.includes(`${xi}:${Math.floor(bi / 4)}`);
      if ((bi === 0 && xi > 0) || (bi > 0 && (bi % 4 === 0 || (halves && bi % 2 === 0)))) m.push('<print new-system="yes"/>');
      if (number === 1) {
        m.push(`<attributes><divisions>2</divisions><key><fifths>${fifths}</fifths></key><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time>${clefXml}</attributes>`);
      }
      if (bi === 0 && exercises.length > 1) {
        m.push(`<direction placement="above"><direction-type><words font-weight="bold" font-size="12">${xi + 1}.</words></direction-type></direction>`);
      }
      if (number === 1 && tempo) {
        m.push(`<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempo}</per-minute></metronome></direction-type><sound tempo="${tempo}"/></direction>`);
      }
      const barState = new Map();
      for (const e of bar) m.push(noteXml(e, fifths, barState));
      if (bi === ex.bars.length - 1) m.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>');
      m.push('</measure>');
      measures.push(m.join(''));
    });
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<score-partwise version="4.0">'
    + `<movement-title>${esc(title)}</movement-title>`
    + `<identification><creator type="composer">${esc(composer)}</creator><encoding><software>Arpelio sight-reading builder</software></encoding></identification>`
    + `<part-list><score-part id="P1"><part-name>${esc(instrumentName)}</part-name></score-part></part-list>`
    + `<part id="P1">${measures.join('')}</part></score-partwise>\n`;
}

// ---------------------------------------------------------------- public

/**
 * @param {object} o
 * @param {number[]} o.notes       written MIDI notes the class knows
 * @param {number}  [o.home]       note to end on (default: the lowest)
 * @param {string}  [o.time]       '2/4' | '3/4' | '4/4'
 * @param {number}  [o.bars]       bars per exercise
 * @param {number}  [o.exercises]  exercises on the sheet
 * @param {number}  [o.rhythm]     1-4, see RHYTHM_LEVELS
 * @param {number}  [o.leap]       largest move, in steps of the note set (1 = steps only)
 * @param {string}  [o.seed]       sheet code
 * @param {string}  [o.clef]       'treble' | 'bass'
 */
export function generateSheet(o) {
  if (o.rhythmOnly) return generateRhythmSheet(o);
  const notes = [...new Set(o.notes)].sort((a, b) => a - b);
  if (!notes.length) throw new Error('Pick at least one note');
  const time = TIME_SIGNATURES.includes(o.time) ? o.time : '4/4';
  const barLen = Number(time.split('/')[0]) * 2;
  const bars = Math.max(1, Math.min(32, o.bars || 8));
  const count = Math.max(1, Math.min(12, o.exercises || 1));
  const level = Math.max(1, Math.min(4, o.rhythm || 1));
  const leap = Math.max(1, o.leap || 2);
  const seed = o.seed || newSeedCode();
  const homeIdx = Math.max(0, notes.indexOf(o.home ?? notes[0]));
  const fifths = chooseKey(notes, notes[homeIdx]);
  // seed + settings: the same code with different settings gives a different (but repeatable) sheet
  const random = prng(hashString([seed, notes.join(','), time, bars, count, level, leap, homeIdx].join('|')));

  const exercises = [];
  for (let x = 0; x < count; x++) {
    let bar = null, idxs = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      bar = rhythm(random, { bars, barLen, level });
      const events = bar.flat();
      idxs = melody(random, { notes, events, homeIdx, leap });
      if (goodMelody(idxs, notes)) break;
    }
    let k = 0, start = 0;
    for (const e of bar.flat()) {
      e.start = start; start += e.dur;
      if (!e.rest) e.midi = notes[idxs[k++]];
    }
    exercises.push({ bars: bar });
  }

  const xml = toMusicXml({
    title: o.title || 'Sight-Reading',
    composer: o.composer || `Sheet ${seed}`,
    instrumentName: o.instrumentName || '',
    clef: o.clef || 'treble',
    fifths, time,
    tempo: o.tempo,
    exercises,
    split: o.split || [],
  });
  return { xml, exercises, fifths, home: notes[homeIdx], seed, barLen };
}

/** Which exercise and phrase a measure number (1-based, as written in the MusicXML) belongs to: "x:p". */
export function phraseOf(measureNumber, barsPerExercise) {
  const i = measureNumber - 1;
  return `${Math.floor(i / barsPerExercise)}:${Math.floor((i % barsPerExercise) / 4)}`;
}

/** "B A G"-style label for a note set, spelled in its key; a range when there are many notes. */
export function notesLabel(midis, pretty = n => n) {
  const notes = [...new Set(midis)].sort((a, b) => a - b);
  if (!notes.length) return '';
  const fifths = chooseKey(notes, notes[0]);
  const letters = n => n.replace(/-?\d+$/, '');
  if (notes.length <= 8) return notes.map(m => pretty(letters(noteName(m, fifths)))).join(' ');
  const end = m => { const n = noteName(m, fifths); return pretty(letters(n)) + n.match(/-?\d+$/)[0]; };
  return `${end(notes[0])} to ${end(notes[notes.length - 1])}, ${notes.length} notes`;
}

// ---------------------------------------------------------------- presets

const inRange = (m, lo, hi) => (lo == null || m >= lo) && (hi == null || m <= hi);

/**
 * Starting note sets for an instrument, as written MIDI notes.
 * @param {string} instrumentId
 * @param {{midi:number, concert:number, beginner:boolean}[]} chart  written/concert MIDI of every charted note
 * @param {{low:number, high:number}} beginnerRange                   written MIDI
 */
export function presetsFor(instrumentId, chart, beginnerRange) {
  const have = new Set(chart.map(c => c.midi));
  const ok = ms => ms.every(m => have.has(m));
  const out = [];
  if (instrumentId === 'recorder') {
    for (const [id, label, ms] of [
      ['bag', 'B A G', [67, 69, 71]],
      ['bagcd', 'B A G C D', [67, 69, 71, 72, 74]],
      ['lowde', 'Low D E to high D', [62, 64, 67, 69, 71, 72, 74]],
      ['cscale', 'C scale (C to C)', [60, 62, 64, 65, 67, 69, 71, 72]],
    ]) if (ok(ms)) out.push({ id, label, notes: ms });
  } else {
    // band methods start on the concert B♭ scale: written pitches differ per instrument
    const concertOf = new Map(chart.map(c => [c.midi, c.concert]));
    const bbStarts = chart.map(c => c.midi).filter(m => ((concertOf.get(m) % 12) + 12) % 12 === 10).sort((a, b) => a - b);
    const shape = (pattern) => {
      const fits = bbStarts.map(s => pattern.map(p => s + p)).filter(ok);
      return fits.find(ms => ms.every(m => inRange(m, beginnerRange.low, beginnerRange.high))) || fits[0];
    };
    for (const [id, label, pattern] of [
      ['first3', 'First 3 notes', [0, 2, 4]],
      ['first5', 'First 5 notes', [0, 2, 4, 5, 7]],
      ['scale', 'Concert B♭ scale', [0, 2, 4, 5, 7, 9, 11, 12]],
    ]) {
      const ms = shape(pattern);
      if (ms) out.push({ id, label, notes: ms });
    }
  }
  const beginner = chart.filter(c => c.beginner).map(c => c.midi);
  if (beginner.length) out.push({ id: 'beginner', label: 'All beginner notes', notes: beginner });
  return out;
}

// ---------------------------------------------------------------- rhythm only

/**
 * The count for each event of a bar, in the common American system: beats are
 * "1 2 3 4", the eighth after a beat is "+". (No level uses sixteenths, so "e"
 * and "a" never occur.) Event positions are in eighth notes from the bar start.
 *   onset:  the syllable the note or rest starts on ('1', '+')
 *   beat:   the beat number it starts in
 *   covers: every eighth-note syllable the event lasts through, onset first
 *           (a half note on 1 covers ['1', '+', '2', '+'])
 *   beats:  the beats it starts or sustains through, onset beat first (half on 1: ['1', '2'])
 *   text:   what the student counts (Music Specialist ruling): the onset said aloud,
 *           every further beat silent in parentheses; a rest's beats all in
 *           parentheses; "+" only where a note starts.
 *           half on 1 '1 (2)', dotted quarter '1 (2)' then '+', half rest on 3 '(3) (4)'
 */
export function countBar(bar) {
  const out = [];
  let pos = 0;
  for (const e of bar) {
    const syl = p => (p % 2 === 0 ? String(p / 2 + 1) : '+');
    const covers = [];
    for (let p = pos; p < pos + e.dur; p++) covers.push(syl(p));
    const beats = [];
    for (let p = pos; p < pos + e.dur; p++) if (p % 2 === 0 || p === pos) { const b = String(Math.floor(p / 2) + 1); if (!beats.includes(b)) beats.push(b); }
    const onset = syl(pos);
    out.push({ start: pos, dur: e.dur, rest: Boolean(e.rest), onset, beat: Math.floor(pos / 2) + 1, covers, beats, text: [e.rest ? `(${onset})` : onset, ...beats.slice(1).map(b => `(${b})`)].join(' ') });
    pos += e.dur;
  }
  return out;
}

function rhythmNoteXml(e, count, showCounts) {
  // a rest filling the bar is a whole (measure) rest in every time signature
  const [type, dots] = e.fullBar ? ['whole', 0] : TYPE[e.dur];
  const parts = ['<note>'];
  if (e.rest) parts.push(e.fullBar ? '<rest measure="yes"/>' : '<rest/>');
  else parts.push('<unpitched><display-step>B</display-step><display-octave>4</display-octave></unpitched>');
  parts.push(`<duration>${e.dur}</duration>`);
  if (!e.rest) parts.push('<instrument id="P1-I1"/>');
  parts.push(`<type>${type}</type>${'<dot/>'.repeat(dots)}`);
  if (!e.rest) parts.push('<stem>up</stem>');
  if (e.beamStart) parts.push('<beam number="1">begin</beam>');
  else if (e.beamEnd) parts.push('<beam number="1">end</beam>');
  if (showCounts) parts.push(`<lyric number="1"><syllabic>single</syllabic><text>${esc(count.text)}</text></lyric>`);
  parts.push('</note>');
  return parts.join('');
}

function toRhythmXml({ title, composer, time, tempo, exercises, showCounts, counts, split = [] }) {
  const [beats, beatType] = time.split('/');
  const measures = [];
  let number = 0;
  exercises.forEach((ex, xi) => {
    ex.bars.forEach((bar, bi) => {
      number++;
      const m = [`<measure number="${number}">`];
      // as toMusicXml: a phrase listed in split ("x:p", see phraseOf) is set as 2 + 2 bars
      const halves = split.includes(`${xi}:${Math.floor(bi / 4)}`);
      if ((bi === 0 && xi > 0) || (bi > 0 && (bi % 4 === 0 || (halves && bi % 2 === 0)))) m.push('<print new-system="yes"/>');
      if (number === 1) {
        m.push(`<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time><clef><sign>percussion</sign></clef><staff-details><staff-lines>1</staff-lines></staff-details></attributes>`);
      }
      if (bi === 0 && exercises.length > 1) {
        m.push(`<direction placement="above"><direction-type><words font-weight="bold" font-size="12">${xi + 1}.</words></direction-type></direction>`);
      }
      if (number === 1 && tempo) {
        m.push(`<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempo}</per-minute></metronome></direction-type><sound tempo="${tempo}"/></direction>`);
      }
      bar.forEach((e, i) => m.push(rhythmNoteXml(e, counts[xi][bi][i], showCounts)));
      if (bi === ex.bars.length - 1) m.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>');
      m.push('</measure>');
      measures.push(m.join(''));
    });
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<score-partwise version="4.0">'
    + `<movement-title>${esc(title)}</movement-title>`
    + `<identification><creator type="composer">${esc(composer)}</creator><encoding><software>Arpelio sight-reading builder</software></encoding></identification>`
    + '<part-list><score-part id="P1"><part-name>Rhythm</part-name><score-instrument id="P1-I1"><instrument-name>Rhythm</instrument-name></score-instrument>'
    + '<midi-instrument id="P1-I1"><midi-channel>10</midi-channel><midi-unpitched>77</midi-unpitched></midi-instrument></score-part></part-list>'
    + `<part id="P1">${measures.join('')}</part></score-partwise>\n`;
}

/**
 * Rhythm-only sheet: the same seeded rhythm engine as generateSheet, on a one-line
 * percussion staff (unpitched notes), with the counts as data.
 * Same options as generateSheet minus notes/home/leap/clef (split included: phrases to set
 * as 2 + 2 bars, which only moves line breaks); plus showCounts (counts as <lyric>s).
 * -> { xml, exercises, counts, seed, barLen, rhythmOnly: true }
 *    counts[exercise][bar][event] = countBar(...) entries.
 */
export function generateRhythmSheet(o) {
  const time = TIME_SIGNATURES.includes(o.time) ? o.time : '4/4';
  const barLen = Number(time.split('/')[0]) * 2;
  const bars = Math.max(1, Math.min(32, o.bars || 8));
  const count = Math.max(1, Math.min(12, o.exercises || 1));
  const level = Math.max(1, Math.min(4, o.rhythm || 1));
  const seed = o.seed || newSeedCode();
  // 'rhythm' in the hash: a code gives a different (but repeatable) sheet in this mode
  const random = prng(hashString(['rhythm', seed, time, bars, count, level].join('|')));
  const exercises = [];
  for (let x = 0; x < count; x++) {
    const bar = rhythm(random, { bars, barLen, level, strict: true });
    let start = 0;
    for (const e of bar.flat()) { e.start = start; start += e.dur; }
    for (const b of bar) if (b.length === 1 && b[0].rest) b[0].fullBar = true;
    exercises.push({ bars: bar });
  }
  const counts = exercises.map(ex => ex.bars.map(countBar));
  const xml = toRhythmXml({
    title: o.title || 'Rhythm Reading',
    composer: o.composer || `Sheet ${seed}`,
    time, tempo: o.tempo, exercises, counts,
    showCounts: Boolean(o.showCounts),
    split: o.split || [],
  });
  return { xml, exercises, counts, seed, barLen, rhythmOnly: true };
}
