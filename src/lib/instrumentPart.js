// Turn an imported concert-pitch melody into a correctly engraved part for one
// instrument: written pitch, the right octave for that instrument's range, its
// clef, and a sensible key signature. Pure MusicXML -> MusicXML; no rendering.
//
//   prepareForInstrument(xmlString, instrumentMeta, fingerings, dom?) -> { xml, report, ok, error }
//   cleanScoreText(xmlString, dom?) -> the text to use (stray bytes after </score-partwise> trimmed)
//   scoreProblem(xmlString, dom?) -> null, or { code, message } when the file cannot be engraved
//   Page usage: const text = cleanScoreText(raw); then scoreProblem(text) and render text.
//
// Every function here that takes an uploaded file is total: malformed, truncated,
// empty or non-MusicXML input gives a failure value (documented on each), never a throw.
//
// instrumentMeta is the `instrument` block of src/data/<id>.json
// (concert_pitch_offset, clef, range, ...); fingerings is its `fingerings` list.

const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_SEMI = [0, 2, 4, 5, 7, 9, 11];
// Major-key tonics by number of fifths, -7..7
const TONICS = [
  ['C', -1], ['G', -1], ['D', -1], ['A', -1], ['E', -1], ['B', -1], ['F', 0],
  ['C', 0], ['G', 0], ['D', 0], ['A', 0], ['E', 0], ['B', 0], ['F', 1], ['C', 1],
];
// Usual diatonic size of a transposition given in semitones (0..11)
const DIATONIC_FOR_SEMIS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const ALTER_TO_ACCIDENTAL = { '-2': 'flat-flat', '-1': 'flat', '0': 'natural', '1': 'sharp', '2': 'double-sharp' };

const mod = (a, n) => ((a % n) + n) % n;

export function midiOf(step, alter, octave) {
  return (octave + 1) * 12 + STEP_SEMI[STEPS.indexOf(step)] + alter;
}

export function transposePitch({ step, alter, octave }, dia, chrom) {
  const idx = STEPS.indexOf(step) + dia;
  const newStep = STEPS[mod(idx, 7)];
  const newOct = octave + Math.floor(idx / 7);
  const target = midiOf(step, alter, octave) + chrom;
  return { step: newStep, alter: target - midiOf(newStep, 0, newOct), octave: newOct };
}

function fifthsAfter(fifths, dia, chrom) {
  const tonic = TONICS[fifths + 7]; // undefined for a key signature outside -7..7 (a damaged file)
  if (!tonic) return null;
  const [s, a] = tonic;
  const t = transposePitch({ step: s, alter: a, octave: 4 }, dia, chrom);
  const i = TONICS.findIndex(([ts, ta]) => ts === t.step && ta === t.alter);
  return i < 0 ? null : i - 7;
}

/** Choose how to spell the interval so the new key signature stays readable. */
export function chooseInterval(fifths, chrom) {
  const base = DIATONIC_FOR_SEMIS[mod(chrom, 12)] + 7 * Math.floor(chrom / 12);
  const options = [base, base - 1, base + 1]
    .map(dia => ({ dia, chrom, fifths: fifthsAfter(fifths, dia, chrom) }))
    .filter(o => o.fifths !== null);
  if (!options.length) return { dia: base, chrom, fifths };
  // keep the conventional spelling unless it needs 7 sharps/flats
  if (options[0].dia === base && Math.abs(options[0].fifths) <= 6) return options[0];
  return options.sort((a, b) => Math.abs(a.fifths) - Math.abs(b.fifths))[0];
}

function noteName(midi) {
  const n = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][mod(midi, 12)];
  return `${n}${Math.floor(midi / 12) - 1}`;
}

export function parseNoteName(name) {
  const m = /^([A-G])(#{1,2}|b{1,2})?(-?\d+)$/.exec(name);
  if (!m) return null;
  const alter = !m[2] ? 0 : m[2][0] === '#' ? m[2].length : -m[2].length;
  return midiOf(m[1], alter, parseInt(m[3], 10));
}

/** Octave shift (in octaves) that puts the most notes on the instrument's chart. */
export function chooseOctave(midis, chartMidis, beginnerLow, beginnerHigh) {
  if (!midis.length || !chartMidis.size) return 0;
  const lo = Math.min(...chartMidis), hi = Math.max(...chartMidis);
  const sorted = [...midis].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  // aim for where students actually play (the beginner range), not the extreme top
  const centre = beginnerLow != null && beginnerHigh != null ? (beginnerLow + beginnerHigh) / 2 : (lo + hi) / 2;
  const onChart = k => midis.reduce((n, m) => n + (chartMidis.has(m + 12 * k) ? 1 : 0), 0);
  const ks = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const best = Math.max(...ks.map(onChart));
  const candidates = ks.filter(k => onChart(k) === best);
  // 1) keep the written octave when it is fully as playable and sits where players of
  //    this instrument normally read (beginner range, give or take a fourth)
  const comfyLo = (beginnerLow ?? lo) - 5, comfyHi = (beginnerHigh ?? hi) + 5;
  if (candidates.includes(0) && median >= comfyLo && median <= comfyHi) return 0;
  // 2) otherwise put the tune around the middle of the comfortable range
  candidates.sort((a, b) => Math.abs(median + 12 * a - centre) - Math.abs(median + 12 * b - centre) || Math.abs(a) - Math.abs(b));
  return candidates[0];
}

function getDom(dom) {
  if (dom) return dom;
  return { DOMParser: globalThis.DOMParser, XMLSerializer: globalThis.XMLSerializer };
}

/**
 * Parse without throwing: @xmldom (Node) throws on malformed XML, a browser DOMParser
 * returns a document holding a <parsererror> (Chrome puts it inside whatever root was
 * read so far, Firefox makes it the root). Either way: null when unreadable.
 */
function parseXml(xml, dom) {
  const { DOMParser } = getDom(dom);
  let doc;
  try {
    // onError (xmldom only; the browser ignores it) keeps a bad upload from logging to the console
    doc = new DOMParser({ onError() {} }).parseFromString(String(xml ?? ''), 'application/xml');
  } catch {
    return null;
  }
  if (!doc || !doc.documentElement || doc.getElementsByTagName('parsererror').length) return null;
  return doc;
}

const toInt = (s, fallback = 0) => { const n = parseInt(s ?? '', 10); return Number.isFinite(n) ? n : fallback; };

const kids = (el, tag) => Array.from(el.childNodes).filter(n => n.nodeType === 1 && n.nodeName === tag);
const kid = (el, tag) => kids(el, tag)[0] || null;
const all = (el, tag) => Array.from(el.getElementsByTagName(tag));
const text = (el, tag) => { const k = el && kid(el, tag); return k ? k.textContent.trim() : null; };

function setChild(doc, parent, tag, value, beforeTag) {
  let el = kid(parent, tag);
  if (value === null) { if (el) parent.removeChild(el); return; }
  if (!el) {
    el = doc.createElement(tag);
    const before = beforeTag ? kid(parent, beforeTag) : null;
    parent.insertBefore(el, before);
  }
  el.textContent = String(value);
}

function writePitch(doc, pitchEl, p) {
  setChild(doc, pitchEl, 'step', p.step);
  setChild(doc, pitchEl, 'alter', p.alter === 0 ? null : p.alter, 'octave');
  setChild(doc, pitchEl, 'octave', p.octave);
  // schema order: step, alter, octave
  const step = kid(pitchEl, 'step'), alter = kid(pitchEl, 'alter'), octave = kid(pitchEl, 'octave');
  [step, alter, octave].filter(Boolean).forEach(e => pitchEl.appendChild(e));
}

/**
 * The part for one instrument. -> { xml, report, ok, error }.
 * ok: true and error: null when the part was made. Otherwise ok: false, xml is the
 * input unchanged, report is all zeros, and error is one of
 *   'no-instrument'  no instrument meta given
 *   'unreadable'     not XML, or cut short / damaged (a parse error)
 *   'not-partwise'   XML, but its root is not <score-partwise>
 *   'failed'         anything else that went wrong while rewriting
 * Never throws. Notes whose <pitch> has no readable step or octave are left as they
 * are and counted in report.unreadablePitches (not in total).
 */
export function prepareForInstrument(xml, meta, fingerings, dom) {
  const freshReport = () => ({ semitones: 0, octaves: 0, clef: meta?.clef || null, onChart: 0, total: 0, offChart: [], keyFifths: null, undidFileTransposition: false, unreadablePitches: 0 });
  const fail = error => ({ xml, report: freshReport(), ok: false, error });
  if (!meta) return fail('no-instrument');
  const doc = parseXml(xml, dom);
  if (!doc) return fail('unreadable');
  if (doc.documentElement.nodeName !== 'score-partwise') return fail('not-partwise');
  try {
    return { ...rewritePart(doc, meta, fingerings, dom, freshReport()), ok: true, error: null };
  } catch {
    return fail('failed');
  }
}

function rewritePart(doc, meta, fingerings, dom, report) {
  const { XMLSerializer } = getDom(dom);

  // 1) undo any written-pitch transposition already in the file -> concert pitch
  let fileDia = 0, fileChrom = 0;
  for (const t of all(doc, 'transpose')) {
    fileChrom = toInt(text(t, 'chromatic')) + 12 * toInt(text(t, 'octave-change'));
    const chromOnly = toInt(text(t, 'chromatic'));
    // no <diatonic>: use the conventional letter distance, with the right sign for downward intervals
    const dia = text(t, 'diatonic') != null ? toInt(text(t, 'diatonic')) : DIATONIC_FOR_SEMIS[mod(chromOnly, 12)] + 7 * Math.floor(chromOnly / 12);
    fileDia = dia + 7 * toInt(text(t, 'octave-change'));
    t.parentNode.removeChild(t);
    report.undidFileTransposition = true;
  }

  const read = p => ({ step: text(p, 'step'), alter: Math.round(parseFloat(text(p, 'alter') || '0')) || 0, octave: parseInt(text(p, 'octave'), 10) });
  // a <pitch> without a step A-G or a whole-number octave cannot be moved or fingered: left as it is
  const readable = p => { const r = read(p); return STEPS.includes(r.step) && Number.isFinite(r.octave); };
  const notePitches = all(doc, 'pitch').filter(p => p.parentNode && p.parentNode.nodeName === 'note');
  const pitches = notePitches.filter(readable);
  report.unreadablePitches = notePitches.length - pitches.length;

  // 2) concert -> written for this instrument
  const instChrom = -(meta.concert_pitch_offset || 0);
  const chrom0 = fileChrom + instChrom;

  // 3) octave that fits the instrument's fingering chart
  const chartMidis = new Set((fingerings || []).map(f => parseNoteName(f.note.written)).filter(m => m != null));
  const beginnerLow = parseNoteName(meta.range?.beginner_low?.written || '');
  const beginnerHigh = parseNoteName(meta.range?.beginner_high?.written || '');
  const midis = pitches.map(p => { const r = read(p); return midiOf(r.step, r.alter, r.octave) + chrom0; });
  const k = chooseOctave(midis, chartMidis, beginnerLow, beginnerHigh);
  const chrom = chrom0 + 12 * k;

  // key signature decides the enharmonic spelling of the whole transposition
  const firstKey = all(doc, 'key')[0];
  const fifths0 = firstKey ? toInt(text(firstKey, 'fifths')) : 0;
  const fileUndo = fileChrom !== 0 ? { dia: fileDia, chrom: fileChrom } : null;
  // file transposition uses its own stated spelling; instrument part is chosen for readability
  let concertFifths = fifths0;
  if (fileUndo) concertFifths = fifthsAfter(fifths0, fileUndo.dia, fileUndo.chrom) ?? fifths0;
  const inst = chooseInterval(concertFifths, instChrom + 12 * k);
  const dia = (fileUndo ? fileUndo.dia : 0) + inst.dia;
  report.semitones = chrom;
  report.octaves = k;

  if (chrom !== 0) {
    for (const keyEl of all(doc, 'key')) {
      const f = toInt(text(keyEl, 'fifths'));
      const concertF = fileUndo ? (fifthsAfter(f, fileUndo.dia, fileUndo.chrom) ?? f) : f;
      const nf = fifthsAfter(concertF, inst.dia, inst.chrom);
      if (nf !== null) setChild(doc, keyEl, 'fifths', nf);
    }
    for (const p of pitches) {
      const np = transposePitch(read(p), dia, chrom);
      writePitch(doc, p, np);
      const note = p.parentNode;
      const acc = kid(note, 'accidental');
      if (acc && ALTER_TO_ACCIDENTAL[np.alter] !== undefined) acc.textContent = ALTER_TO_ACCIDENTAL[np.alter];
    }
    // chord symbols
    for (const h of all(doc, 'harmony')) {
      for (const [stepTag, alterTag, parentTag] of [['root-step', 'root-alter', 'root'], ['bass-step', 'bass-alter', 'bass']]) {
        const parent = kid(h, parentTag);
        if (!parent || !text(parent, stepTag)) continue;
        if (!STEPS.includes(text(parent, stepTag))) continue;
        const np = transposePitch({ step: text(parent, stepTag), alter: toInt(text(parent, alterTag)), octave: 4 }, dia, chrom);
        setChild(doc, parent, stepTag, np.step);
        setChild(doc, parent, alterTag, np.alter === 0 ? null : np.alter);
      }
    }
  }
  report.keyFifths = toInt(text(all(doc, 'key')[0], 'fifths'));

  // 3b) a part moved by whole octaves must not also show the source's 8va/8vb lines:
  //     drop <octave-shift> (start and stop), and any <direction-type> / <direction>
  //     left empty. With no octave move the directions stay exactly as they were.
  //     A <sound> in the same direction (a tempo, a dynamics value) is kept: when no
  //     direction-type remains it moves to the measure, at the direction's place
  //     (MusicXML allows <sound> directly in a measure), taking the direction's
  //     <offset> along if it has none of its own.
  report.removedOctaveShifts = 0;
  if (k !== 0) {
    for (const os of all(doc, 'octave-shift')) {
      const dt = os.parentNode;
      dt.removeChild(os);
      report.removedOctaveShifts++;
      if (dt.nodeName !== 'direction-type' || Array.from(dt.childNodes).some(n => n.nodeType === 1)) continue;
      const dir = dt.parentNode;
      dir.removeChild(dt);
      if (dir.nodeName !== 'direction' || kids(dir, 'direction-type').length) continue;
      const parent = dir.parentNode;
      const offset = kid(dir, 'offset');
      for (const sound of kids(dir, 'sound')) {
        if (offset && !kid(sound, 'offset')) sound.appendChild(offset.cloneNode(true));
        parent.insertBefore(sound, dir);
      }
      parent.removeChild(dir);
    }
  }

  // 4) the instrument's clef everywhere (single-line parts)
  const clef = meta.clef === 'bass' ? ['F', '4'] : ['G', '2'];
  for (const c of all(doc, 'clef')) {
    setChild(doc, c, 'sign', clef[0]);
    setChild(doc, c, 'line', clef[1]);
    const oc = kid(c, 'clef-octave-change');
    if (oc) c.removeChild(oc);
  }

  // 5) report what is (not) playable. Only <pitch> notes count: <unpitched> notes (a
  //    rhythm sheet) are never matched to a fingering and are reported separately.
  report.unpitched = all(doc, 'unpitched').filter(u => u.parentNode && u.parentNode.nodeName === 'note').length;
  for (const p of pitches) {
    const r = read(p);
    const m = midiOf(r.step, r.alter, r.octave);
    report.total++;
    if (chartMidis.has(m)) report.onChart++;
    else report.offChart.push(noteName(m));
  }
  return { xml: new XMLSerializer().serializeToString(doc), report };
}

/**
 * Notes in a MusicXML string by kind: { pitched, unpitched, rests } (grace and cue
 * notes included, chord notes counted one by one). null when it does not parse.
 * A rhythm sheet re-opened on the import page is all unpitched: nothing to finger.
 */
export function noteCounts(xml, dom) {
  const doc = parseXml(xml, dom);
  if (!doc) return null;
  const out = { pitched: 0, unpitched: 0, rests: 0 };
  for (const n of all(doc, 'note')) {
    if (kid(n, 'pitch')) out.pitched++;
    else if (kid(n, 'unpitched')) out.unpitched++;
    else if (kid(n, 'rest')) out.rests++;
  }
  return out;
}

// Children of <attributes> that come before <transpose> in the MusicXML schema.
const BEFORE_TRANSPOSE = ['footnote', 'level', 'divisions', 'key', 'time', 'staves', 'part-symbol', 'instruments', 'clef', 'staff-details'];

/**
 * Declare a written-pitch part as a transposing instrument (e.g. B♭ trumpet:
 * diatonic -1, chromatic -2), as MusicXML requires. Notation programs then play it
 * and show concert pitch correctly, and importing it here again does not transpose
 * it twice. Non-transposing instruments, and XML that does not parse, are returned unchanged.
 */
export function withTransposeDeclaration(xml, meta, dom) {
  const chrom = meta?.concert_pitch_offset || 0; // written -> sounding, in semitones
  if (!chrom) return xml;
  const { XMLSerializer } = getDom(dom);
  const doc = parseXml(xml, dom); // unreadable: returned unchanged, never a throw
  if (!doc) return xml;
  const dia = DIATONIC_FOR_SEMIS[mod(chrom, 12)] + 7 * Math.floor(chrom / 12);
  for (const part of all(doc, 'part')) {
    const measure = kid(part, 'measure');
    if (!measure) continue;
    let attrs = kid(measure, 'attributes');
    if (!attrs) {
      attrs = doc.createElement('attributes');
      measure.insertBefore(attrs, measure.firstChild);
    }
    for (const old of kids(attrs, 'transpose')) attrs.removeChild(old);
    const t = doc.createElement('transpose');
    for (const [tag, v] of [['diatonic', dia], ['chromatic', chrom]]) {
      const e = doc.createElement(tag);
      e.textContent = String(v);
      t.appendChild(e);
    }
    const after = Array.from(attrs.childNodes).filter(n => n.nodeType === 1 && BEFORE_TRANSPOSE.includes(n.nodeName)).pop();
    attrs.insertBefore(t, after ? after.nextSibling : attrs.firstChild);
  }
  return new XMLSerializer().serializeToString(doc);
}

const CLOSE_TAG = '</score-partwise>';

/**
 * The text to engrave from an uploaded file. A complete score can carry stray bytes
 * after </score-partwise> (NUL padding, a 0x1A DOS end-of-file byte, one stray
 * character) that make the whole file unreadable XML in a browser. When anything other
 * than whitespace, comments or processing instructions follows the last </score-partwise>
 * and the text up to it parses, that trimmed text is returned; otherwise the input is
 * returned unchanged (a non-string gives ''). Never throws.
 * The page should clean first and use the cleaned text everywhere:
 *   const text = cleanScoreText(raw); const p = scoreProblem(text); ... render(text)
 */
export function cleanScoreText(xml, dom) {
  const src = typeof xml === 'string' ? xml : '';
  const end = src.lastIndexOf(CLOSE_TAG);
  if (end < 0) return src;
  // only whitespace, comments or processing instructions after the score: already valid.
  // Anything else is trimmed even when this parser tolerates it (@xmldom accepts trailing
  // NULs, a browser does not, and the page renders with the browser's parser).
  if (/^(?:\s+|<!--(?:(?!-->)[\s\S])*-->|<\?(?:(?!\?>)[\s\S])*\?>)*$/.test(src.slice(end + CLOSE_TAG.length))) return src;
  const trimmed = src.slice(0, end + CLOSE_TAG.length);
  return parseXml(trimmed, dom) ? trimmed : src;
}

/**
 * Why an uploaded file cannot be engraved, or null when it can. Run it before giving
 * the file to OSMD: OSMD's load() throws synchronously (not a rejected promise) on a
 * file cut short mid-score or a note without <duration>, and silently draws only the
 * first part of a file cut short early. -> null | { code, message }, codes:
 *   'empty'          nothing in the file
 *   'truncated'      MusicXML that stops part-way (no closing </score-partwise>)
 *   'unreadable'     not XML, or damaged XML
 *   'not-partwise'   XML, but not a <score-partwise> score (e.g. score-timewise, HTML)
 *   'no-parts'       a score with no <part>
 *   'no-measures'    parts with no <measure>
 *   'no-duration'    a note (not a grace note) without a <duration>
 *   'bad-pitch'      a <pitch> without a step A-G or an octave
 * message is a sentence the page can show as it is. Never throws.
 */
export function scoreProblem(xml, dom) {
  const problem = (code, message) => ({ code, message });
  const raw = typeof xml === 'string' ? xml : '';
  if (!raw.trim()) return problem('empty', 'This file is empty.');
  // stray bytes after a complete score are not a problem (the page renders cleanScoreText(raw))
  const src = cleanScoreText(raw, dom);
  const doc = parseXml(src, dom);
  if (!doc) {
    // no closing tag, or stray bytes after it that trimming could not rescue
    if (/<score-partwise[\s>]/.test(src) && !/<\/score-partwise>\s*$/.test(src)) {
      return problem('truncated', 'This MusicXML file stops part-way through, so it may not have finished downloading or saving. Export it again from your notation program and open the new file.');
    }
    return problem('unreadable', 'This file is not readable MusicXML. Export the score again as uncompressed MusicXML (.musicxml or .xml).');
  }
  try {
    const root = doc.documentElement;
    if (root.nodeName !== 'score-partwise') {
      return problem('not-partwise', root.nodeName === 'score-timewise'
        ? 'This is a "timewise" MusicXML file, which this page cannot read. Export it again as standard (partwise) MusicXML.'
        : 'This file is XML but not a MusicXML score. Export the score again as uncompressed MusicXML (.musicxml or .xml).');
    }
    const parts = kids(root, 'part');
    if (!parts.length) return problem('no-parts', 'This MusicXML file has no parts, so there is nothing to show.');
    if (!parts.some(p => kids(p, 'measure').length)) return problem('no-measures', 'This MusicXML file has no measures, so there is nothing to show.');
    for (const n of all(doc, 'note')) {
      if (!kid(n, 'grace') && !kid(n, 'duration')) return problem('no-duration', 'This file has a note with no length, so it cannot be drawn. Export it again from your notation program as MusicXML.');
      const p = kid(n, 'pitch');
      if (p && (!STEPS.includes(text(p, 'step')) || !Number.isFinite(parseInt(text(p, 'octave'), 10)))) {
        return problem('bad-pitch', 'This MusicXML file has a note with an incomplete pitch, so it cannot be read correctly. Export it again from your notation program.');
      }
    }
    return null;
  } catch {
    return problem('unreadable', 'This file is not readable MusicXML. Export the score again as uncompressed MusicXML (.musicxml or .xml).');
  }
}
