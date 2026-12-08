// Major scales as an instrument reads them, with the fingering for every note.
//
//   CONCERT_MAJOR_KEYS                                       band order, Bb first
//   resolveConcertKey('f-sharp-major')                       -> { key, canonicalSlug: 'g-flat-major', isCanonical: false }
//   findConcertKey('Bb' | 'b-flat-major' | 'A#')             -> the key, or null
//   scaleFor(instrumentMeta, fingerings, 'b-flat-major')     -> written scale or null
//   scaleMusicXML(scale, { title })                          -> MusicXML string
//   availableScales(instrumentMeta, fingerings)              -> keys offered for this instrument
//   keySignatureWords(-2)                                    -> '2 flats (B♭, E♭)' (also on every key as .signatureWords)
//   scaleKeyAliasRedirects(instrumentMeta, fingerings)       -> [{ from: 'f-sharp-major', to: 'g-flat-major' }, ...]
//
// instrumentMeta is the `instrument` block of src/data/<id>.json (its `id` picks
// the octave floor and the note-page spelling), fingerings its list.
// Concert -> written uses the same interval choice as imported parts
// (instrumentPart.chooseInterval), so a key never needs 7 sharps or flats.

import { chooseInterval, transposePitch, midiOf, parseNoteName } from './instrumentPart.js';
import { spokenNote, formatNote, parsePitchName, canonicalNoteSlug, primaryWritten } from './noteSlug.js';

const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const SYMBOL = { '-1': '♭', 0: '', 1: '♯' };
const WORD = { '-1': ' flat', 0: '', 1: ' sharp' };
const SLUGACC = { '-1': '-flat', 0: '', 1: '-sharp' };
const ACC_SYMBOL = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };
const mod = (a, n) => ((a % n) + n) % n;

// Standard order of sharps and flats in a key signature.
export const ORDER_OF_SHARPS = ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯', 'B♯'];
export const ORDER_OF_FLATS = ['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭', 'F♭'];

/**
 * A key signature in words, from its fifths (-7..7):
 *   0 -> 'no sharps or flats', 1 -> '1 sharp (F♯)', -2 -> '2 flats (B♭, E♭)'.
 */
export function keySignatureWords(fifths) {
  const f = Number(fifths) || 0;
  if (!Number.isInteger(f) || f < -7 || f > 7) throw new RangeError(`Not a key signature (fifths -7..7): ${fifths}`);
  if (!f) return 'no sharps or flats';
  const n = Math.abs(f);
  const list = (f > 0 ? ORDER_OF_SHARPS : ORDER_OF_FLATS).slice(0, n).join(', ');
  return `${n} ${f > 0 ? 'sharp' : 'flat'}${n === 1 ? '' : 's'} (${list})`;
}

const keyInfo = (step, alter, fifths, extra = {}) => ({
  tonic: formatNote(step, alter),
  name: `${step}${SYMBOL[alter]} major`,
  plain: `${step}${WORD[alter]} major`,
  slug: `${step.toLowerCase()}${SLUGACC[alter]}-major`,
  fifths,
  signatureWords: keySignatureWords(fifths),
  ...extra,
});

/** Concert major keys in the usual band order. Gb major is also known as F# major. */
export const CONCERT_MAJOR_KEYS = [
  keyInfo('B', -1, -2), keyInfo('E', -1, -3), keyInfo('F', 0, -1), keyInfo('A', -1, -4),
  keyInfo('C', 0, 0), keyInfo('G', 0, 1), keyInfo('D', -1, -5), keyInfo('D', 0, 2),
  keyInfo('A', 0, 3), keyInfo('E', 0, 4), keyInfo('B', 0, 5),
  keyInfo('G', -1, -6, { alias: { tonic: 'F#', name: 'F♯ major', plain: 'F sharp major', slug: 'f-sharp-major', fifths: 6, signatureWords: keySignatureWords(6) } }),
];

/**
 * A concert key from a slug or tonic in any spelling or case: 'b-flat-major',
 * 'Bb', 'bb', 'B♭', 'A#', 'a-sharp-major', 'C#' (-> D♭ major), 'F#' (-> G♭ major).
 * { key, canonicalSlug, isCanonical }: a page reached by anything but the key's
 * own slug (f-sharp-major, a-sharp-major, B-FLAT-MAJOR) should redirect to
 * canonicalSlug. null when it is not a pitch name.
 */
export function resolveConcertKey(input) {
  const p = parsePitchName(input);
  if (!p) return null;
  const key = CONCERT_MAJOR_KEYS.find(k => parsePitchName(k.tonic).pc === p.pc);
  return { key, canonicalSlug: key.slug, isCanonical: String(input) === key.slug };
}

/** The concert key for a slug or tonic in any spelling (see resolveConcertKey), or null. */
export function findConcertKey(input) {
  return resolveConcertKey(input)?.key || null;
}

// ---------------------------------------------------------------- octave floors

/**
 * Lowest written tonic for each instrument's scales (Music Specialist ruling,
 * round 2): a scale starts on the lowest tonic at or above the floor; if that
 * octave is not fully on the chart, the scale is not offered.
 * Clarinet and saxophone are hidden (unpublished): their floors are the lowest
 * charted note, which reproduces the earlier rule for every key.
 */
export const SCALE_FLOORS = {
  recorder: 'C4', flute: 'D4', 'bb-trumpet': 'A3', 'french-horn': 'G3',
  trombone: 'F2', euphonium: 'F2', 'bb-tuba': 'Bb1',
  clarinet: 'E3', saxophone: 'Bb3',
};

// Recorder offers only these keys (Music Specialist ruling, round 2). Every key that
// goes above D5 (G, F, Bb, A) carries a warning.
const RECORDER_PINCH = 'Goes above D5: the high notes need the pinched thumb hole.';
export const RECORDER_KEYS = {
  'c-major': null, 'g-major': RECORDER_PINCH, 'f-major': RECORDER_PINCH, 'd-major': null,
  'b-flat-major': RECORDER_PINCH, 'a-major': RECORDER_PINCH,
};

/** Written pitches of a major scale on a tonic, spelled letter by letter (D major: F#, C#). */
function scaleDegrees(tonic, octaves) {
  const i0 = STEPS.indexOf(tonic.step);
  const tonicMidi = midiOf(tonic.step, tonic.alter, tonic.octave);
  const out = [];
  for (let d = 0; d <= 7 * octaves; d++) {
    const idx = i0 + d;
    const step = STEPS[idx % 7];
    const octave = tonic.octave + Math.floor(idx / 7);
    const midi = tonicMidi + 12 * Math.floor(d / 7) + MAJOR[d % 7];
    out.push({ step, alter: midi - midiOf(step, 0, octave), octave, midi, degree: (d % 7) + 1 });
  }
  return out;
}

const symbolOf = (step, alter) => step + (ACC_SYMBOL[alter] ?? '');

/**
 * The written tonic a scale starts on by the floor rule alone (lowest tonic at or
 * above SCALE_FLOORS[id]; without a floor, the lowest charted note), whether or not
 * the scale is offered. -> { step, alter, octave, midi, written, interval } or null.
 */
export function scaleTonic(instrumentMeta, fingerings, concertKeySlug) {
  const key = findConcertKey(concertKeySlug);
  const midis = (fingerings || []).map(f => f.note.midi);
  if (!key || !instrumentMeta || !midis.length) return null;
  const chrom = -(instrumentMeta.concert_pitch_offset || 0); // concert -> written
  const interval = chooseInterval(key.fifths, chrom);
  const t = transposePitch({ step: key.tonic[0], alter: key.tonic.length > 1 ? -1 : 0, octave: 4 }, interval.dia, interval.chrom);
  const floor = parseNoteName(SCALE_FLOORS[instrumentMeta.id] || '') ?? Math.min(...midis);
  const midi = floor + mod(mod(midiOf(t.step, t.alter, 4), 12) - floor, 12);
  const octave = Math.round((midi - midiOf(t.step, t.alter, 0)) / 12);
  return { step: t.step, alter: t.alter, octave, midi, written: formatNote(t.step, t.alter, octave), interval };
}

/**
 * The written major scale (up and back down) for a concert key, or null when it is
 * not offered: unknown key, the floor octave is not fully on the chart, or (recorder)
 * a key outside RECORDER_KEYS. Each note's `slug` is its note page (primary spelling).
 * warnings[]: { type, text, ... } captions for the page (recorder pinched thumb;
 * "E♯ is fingered like F" for white-key enharmonics, with that natural's page slug).
 */
export function scaleFor(instrumentMeta, fingerings, concertKeySlug, { octaves = 1 } = {}) {
  const key = findConcertKey(concertKeySlug);
  if (!key || !instrumentMeta) return null;
  const meta = instrumentMeta;
  const id = meta.id;
  if (id === 'recorder' && !(key.slug in RECORDER_KEYS)) return null;
  const chrom = -(meta.concert_pitch_offset || 0);
  const tonic = scaleTonic(meta, fingerings, key.slug);
  if (!tonic) return null;
  const { interval } = tonic;
  const t = tonic;
  const byMidi = new Map((fingerings || []).map(f => [f.note.midi, f]));
  const notes = scaleDegrees(tonic, octaves);
  if (!notes.every(n => byMidi.has(n.midi))) return null;

  const decorate = n => {
    const f = byMidi.get(n.midi);
    const written = formatNote(n.step, n.alter, n.octave);
    return {
      written, step: n.step, alter: n.alter, octave: n.octave, midi: n.midi, degree: n.degree,
      spoken: spokenNote(written),
      chartWritten: f.note.written, // the chart's own spelling (may be enharmonic)
      slug: canonicalNoteSlug(n.midi, id), // the note page for this pitch
      fingering: f,
    };
  };
  const ascending = notes.map(decorate);
  const descending = ascending.slice(0, -1).reverse();

  const warnings = [];
  if (id === 'recorder' && RECORDER_KEYS[key.slug]) warnings.push({ type: 'recorder-pinch', text: RECORDER_KEYS[key.slug] });
  const seen = new Set();
  for (const n of ascending) {
    // E#, B#, Cb, Fb (and doubles): name the natural that shares the fingering
    const white = [0, 2, 4, 5, 7, 9, 11].includes(mod(n.midi, 12));
    if (n.alter === 0 || !white) continue;
    const label = symbolOf(n.step, n.alter);
    const natural = primaryWritten(n.midi, id);
    const item = seen.has(label) ? warnings.find(w => w.type === 'white-key-enharmonic' && w.written === label) : null;
    if (item) { item.slugs.push(canonicalNoteSlug(n.midi, id)); continue; }
    seen.add(label);
    const natName = natural.replace(/-?\d+$/, '');
    warnings.push({
      type: 'white-key-enharmonic',
      text: `${label} is fingered like ${symbolOf(natName[0], 0)}`,
      written: label,
      natural: natName,
      slug: canonicalNoteSlug(n.midi, id),
      slugs: [canonicalNoteSlug(n.midi, id)],
    });
  }

  return {
    instrument: { id, clef: meta.clef === 'bass' ? 'bass' : 'treble', transposition: meta.transposition },
    concertKey: key,
    writtenKey: keyInfo(t.step, t.alter, interval.fifths),
    transposes: chrom !== 0,
    octaves,
    ascending,
    descending,
    notes: [...ascending, ...descending],
    range: { low: ascending[0].written, high: ascending[ascending.length - 1].written },
    warnings,
  };
}

/**
 * Concert keys offered for this instrument (the ones scaleFor returns a scale for),
 * each with its written key, range and warnings. Generate scale pages from this.
 */
export function availableScales(instrumentMeta, fingerings, { octaves = 1 } = {}) {
  return CONCERT_MAJOR_KEYS.map(k => {
    const s = scaleFor(instrumentMeta, fingerings, k.slug, { octaves });
    return s ? { concertKey: k, writtenKey: s.writtenKey, range: s.range, warnings: s.warnings, scale: s } : null;
  }).filter(Boolean);
}

// ---------------------------------------------------------------- MusicXML

// XML 1.0 forbids most C0 controls, lone surrogates and U+FFFE/U+FFFF: drop them, then escape.
// eslint-disable-next-line no-control-regex
const ILLEGAL_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
export const xmlText = s => String(s ?? '').replace(ILLEGAL_XML, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TYPE = { 1: ['quarter', 0], 2: ['half', 0], 3: ['half', 1], 4: ['whole', 0] };

/**
 * A MusicXML score-partwise of the scale in 4/4: quarter notes, the last note held
 * to the end of its bar. Same shape as the sight-reading builder's output
 * (key/time/clef in bar 1, final light-heavy barline). Every note of a major scale
 * is in its key signature, so no <accidental> is ever needed.
 */
export function scaleMusicXML(scale, { title, composer = '', instrumentName = '' } = {}) {
  const fifths = scale.writtenKey.fifths;
  const clefXml = scale.instrument.clef === 'bass' ? '<clef><sign>F</sign><line>4</line></clef>' : '<clef><sign>G</sign><line>2</line></clef>';
  const events = scale.notes.map(n => ({ n, dur: 1 }));
  events[events.length - 1].dur = 4 - ((events.length - 1) % 4);
  const measures = [];
  let bar = [], filled = 0;
  for (const e of events) {
    bar.push(e); filled += e.dur;
    if (filled === 4) { measures.push(bar); bar = []; filled = 0; }
  }
  if (bar.length) measures.push(bar);
  const xml = measures.map((m, mi) => {
    const parts = [`<measure number="${mi + 1}">`];
    if (mi === 0) parts.push(`<attributes><divisions>1</divisions><key><fifths>${fifths}</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time>${clefXml}</attributes>`);
    for (const { n, dur } of m) {
      const [type, dots] = TYPE[dur];
      parts.push(`<note><pitch><step>${n.step}</step>${n.alter ? `<alter>${n.alter}</alter>` : ''}<octave>${n.octave}</octave></pitch><duration>${dur}</duration><type>${type}</type>${'<dot/>'.repeat(dots)}</note>`);
    }
    if (mi === measures.length - 1) parts.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>');
    parts.push('</measure>');
    return parts.join('');
  }).join('');
  const t = title || `Concert ${scale.concertKey.name} scale`;
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<score-partwise version="4.0">'
    + `<movement-title>${xmlText(t)}</movement-title>`
    + `<identification>${composer ? `<creator type="composer">${xmlText(composer)}</creator>` : ''}<encoding><software>Arpelio scales</software></encoding></identification>`
    + `<part-list><score-part id="P1"><part-name>${xmlText(instrumentName)}</part-name></score-part></part-list>`
    + `<part id="P1">${xml}</part></score-partwise>\n`;
}

// ---------------------------------------------------------------- key aliases

/**
 * Other spellings a teacher might type for a concert key, alias slug -> key slug.
 * F♯ major is a real alternative (same notes as G♭ major); the others are the
 * sharp names of the flat keys (A♯ major and friends are theoretical keys, but
 * they are what someone types who thinks of B♭ as A♯).
 */
export const SCALE_KEY_ALIASES = {
  'f-sharp-major': 'g-flat-major',
  'a-sharp-major': 'b-flat-major',
  'd-sharp-major': 'e-flat-major',
  'g-sharp-major': 'a-flat-major',
  'c-sharp-major': 'd-flat-major',
};

/**
 * Redirects for key slug aliases, only for keys this instrument offers
 * (availableScales): [{ from: 'f-sharp-major', to: 'g-flat-major' }, ...], in
 * CONCERT_MAJOR_KEYS order. Prefix with /scales/<instrument>/ for a URL.
 */
export function scaleKeyAliasRedirects(instrumentMeta, fingerings) {
  const offered = new Set(availableScales(instrumentMeta, fingerings).map(s => s.concertKey.slug));
  const out = [];
  for (const k of CONCERT_MAJOR_KEYS) {
    if (!offered.has(k.slug)) continue;
    for (const [from, to] of Object.entries(SCALE_KEY_ALIASES)) if (to === k.slug && from !== to) out.push({ from, to });
  }
  return out;
}

// ---------------------------------------------------------------- summary sentence

const SUMMARY_NOUN = {
  recorder: 'soprano recorder', flute: 'flute', 'bb-trumpet': 'trumpet', 'french-horn': 'French horn',
  trombone: 'trombone', euphonium: 'euphonium', 'bb-tuba': 'tuba', clarinet: 'clarinet', saxophone: 'alto saxophone',
};

/**
 * One sentence about a scale sheet, built from the computed scale (scaleFor):
 *   concert-pitch instrument: 'The B♭ major scale for tuba has 2 flats (B♭, E♭). This sheet runs
 *     from B♭1 to B♭2: B♭, C, D, E♭, F, G, A, B♭.'
 *   transposing instrument: 'Concert B♭ major is written C major for trumpet: no sharps or flats.
 *     This sheet runs from C4 to C5: C, D, E, F, G, A, B, C.'
 *   recorder never says "concert".
 */
export function scaleSummary(scale, instrumentMeta) {
  if (!scale) throw new TypeError('scaleSummary needs a scale from scaleFor');
  const id = instrumentMeta?.id ?? scale.instrument?.id;
  const noun = SUMMARY_NOUN[id] || String(instrumentMeta?.name || id || 'this instrument').toLowerCase();
  const asc = scale.ascending;
  const notes = asc.map(n => n.spoken.symbol).join(', ');
  const runs = `This sheet runs from ${asc[0].spoken.symbolWithOctave} to ${asc[asc.length - 1].spoken.symbolWithOctave}: ${notes}.`;
  const sig = scale.writtenKey.signatureWords;
  if (scale.transposes && id !== 'recorder') {
    return `Concert ${scale.concertKey.name} is written ${scale.writtenKey.name} for ${noun}: ${sig}. ${runs}`;
  }
  return `The ${scale.writtenKey.name} scale for ${noun} has ${sig}. ${runs}`;
}
