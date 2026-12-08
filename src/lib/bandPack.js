// Whole-band pack: one concert-pitch score in, a part for every band instrument out.
// Uses the same functions as the single-instrument import page
// (instrumentPart.prepareForInstrument, withTransposeDeclaration,
// download.musicXmlFileName / musicXmlFileText); nothing here transposes.
//
//   const pack = prepareBandPack(xml, instruments, dom?, { title, includeNonBand, partId })
//   bandPackSummary(pack)  -> totals for the results table
//   bandPackZip(pack)      -> Uint8Array, a ZIP (STORE, no compression) of every part + README.txt
//   packZipFileName(title) -> 'Title - band parts.zip' (same cleaning as the part file names)
//
// instruments: [{ id, name, shortName, hidden, instrument, fingerings }], i.e. each
// INSTRUMENTS entry spread with getInstrumentData(id) (the shape concertChart uses).
// Hidden instruments are skipped; recorder only with includeNonBand.
// dom: { DOMParser, XMLSerializer }; omit in the browser.

import { prepareForInstrument, withTransposeDeclaration, parseNoteName } from './instrumentPart.js';
import { primaryWritten } from './noteSlug.js';
import { musicXmlFileName, musicXmlFileText } from './download.js';
import { NON_BAND_INSTRUMENTS } from './concertChart.js';

function getDom(dom) {
  return dom || { DOMParser: globalThis.DOMParser, XMLSerializer: globalThis.XMLSerializer };
}

const elementKids = (el, tag) => Array.from(el.childNodes).filter(n => n.nodeType === 1 && n.nodeName === tag);

const NOT_MUSICXML = 'This file is not a readable MusicXML score (score-partwise).';

/**
 * Parse without throwing: @xmldom 0.9 (Node) throws on malformed XML, the browser
 * DOMParser returns a <parsererror> document. Either way: null when unreadable.
 */
function parseScore(xml, dom) {
  const { DOMParser } = getDom(dom);
  let doc;
  try {
    // onError (xmldom only; the browser ignores it) keeps a bad upload from logging to the console
    doc = new DOMParser({ onError() {} }).parseFromString(String(xml ?? ''), 'application/xml');
  } catch {
    return null;
  }
  if (!doc || doc.getElementsByTagName('parsererror').length || doc.documentElement?.nodeName !== 'score-partwise') return null;
  return doc;
}

/**
 * What the score contains that a one-line part cannot show faithfully. With several
 * parts, staves/voices/chords and warnings describe the part the pack would use
 * (opts.partId, default the first), returned as sourcePart; the "several parts"
 * warning is added by prepareBandPack.
 * Never throws: for anything that is not a readable score-partwise file (empty,
 * truncated, not XML, other XML) -> { valid: false, parts: [], sourcePart: null,
 * warnings: [message] }.
 */
export function inspectScore(xml, dom, opts = {}) {
  const invalid = () => ({ valid: false, parts: [], sourcePart: null, warnings: [NOT_MUSICXML] });
  const doc = parseScore(xml, dom);
  if (!doc) return invalid();
  try {
    return inspectDoc(doc, opts);
  } catch {
    return invalid();
  }
}

function inspectDoc(doc, opts) {
  const names = new Map(Array.from(doc.getElementsByTagName('score-part')).map(sp => [sp.getAttribute('id'), (sp.getElementsByTagName('part-name')[0]?.textContent || '').trim()]));
  const partEls = elementKids(doc.documentElement, 'part');
  const parts = partEls.map(p => ({ id: p.getAttribute('id'), name: names.get(p.getAttribute('id')) || '' }));
  const i = Math.max(0, parts.findIndex(p => p.id === opts.partId));
  const sourcePart = parts[i] || null;
  const el = partEls[i];
  const all = tag => (el ? Array.from(el.getElementsByTagName(tag)) : []);
  const staves = Math.max(1, ...all('staves').map(s => parseInt(s.textContent, 10) || 1));
  // voices counted per staff: a piano part with voice 1 on top and voice 5 below is two staves, not two voices
  const voicesByStaff = new Map();
  for (const n of all('note')) {
    const v = n.getElementsByTagName('voice')[0]?.textContent.trim();
    if (!v) continue;
    const staff = n.getElementsByTagName('staff')[0]?.textContent.trim() || '1';
    if (!voicesByStaff.has(staff)) voicesByStaff.set(staff, new Set());
    voicesByStaff.get(staff).add(v);
  }
  const voices = Math.max(0, ...[...voicesByStaff.values()].map(s => s.size));
  const chords = all('chord').length;
  // notes with a <pitch>; an all-<unpitched> rhythm sheet has none, so there is nothing to make parts from
  const pitched = all('note').filter(n => elementKids(n, 'pitch').length).length;
  const unpitched = all('note').filter(n => elementKids(n, 'unpitched').length).length;
  const warnings = [];
  const where = parts.length > 1 ? 'That part has' : 'The score has';
  if (staves > 1) warnings.push(`${where} ${staves} staves (piano-style). Every staff is rewritten in the instrument's clef; the pack works best with a single melody line.`);
  if (voices > 1) warnings.push(`${where} more than one voice on a staff. Every voice is transposed, but each instrument can play only one line.`);
  if (chords) warnings.push(`${where} ${chords} chord note${chords > 1 ? 's' : ''}. Chords are kept as written; wind instruments play one note at a time.`);
  return { valid: true, parts, sourcePart, staves, voices, chords, pitched, unpitched, warnings };
}

/** Only one <part> (and its <score-part>) kept. */
function keepPart(xml, partId, dom) {
  const { DOMParser, XMLSerializer } = getDom(dom);
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  for (const p of elementKids(doc.documentElement, 'part')) if (p.getAttribute('id') !== partId) doc.documentElement.removeChild(p);
  const list = doc.getElementsByTagName('part-list')[0];
  if (list) {
    for (const sp of elementKids(list, 'score-part')) if (sp.getAttribute('id') !== partId) list.removeChild(sp);
    for (const g of elementKids(list, 'part-group')) list.removeChild(g);
  }
  return new XMLSerializer().serializeToString(doc);
}

/** Title and instrument name engraved on the part (as the import page's labelPart does). */
function labelPart(xml, title, instrumentName, dom) {
  const { DOMParser, XMLSerializer } = getDom(dom);
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (title) {
    for (const w of elementKids(root, 'work')) root.removeChild(w);
    let mt = elementKids(root, 'movement-title')[0];
    if (!mt) {
      // score-header order: work, movement-number, movement-title, identification, ...
      mt = doc.createElement('movement-title');
      const kids = Array.from(root.childNodes).filter(n => n.nodeType === 1);
      const before = kids.filter(n => n.nodeName === 'work' || n.nodeName === 'movement-number').pop();
      root.insertBefore(mt, before ? before.nextSibling : kids[0] || null);
    }
    mt.textContent = title;
  }
  if (instrumentName) {
    const pn = doc.getElementsByTagName('score-part')[0]?.getElementsByTagName('part-name')[0];
    if (pn) pn.textContent = instrumentName;
  }
  return new XMLSerializer().serializeToString(doc);
}

/**
 * File names that survive every OS and every unzip tool: ASCII letters, digits, space, . _ ( ) -
 * '#' after a note letter is "sharp" (F# -> F sharp, C#m -> C sharp m); before a
 * number it is "No" (Ode # 1 -> Ode No 1); anywhere else it is dropped.
 */
export function asciiFileName(name) {
  const base = String(name || '')
    .replace(/♭/g, 'b').replace(/♯/g, '#')
    .replace(/\b([A-G])#(?=[A-Za-z0-9])/g, '$1 sharp ').replace(/\b([A-G])#/g, '$1 sharp')
    .replace(/\b(?:No|Nr|Number)\.?\s*#\s*(?=\d)/gi, 'No ').replace(/#\s*(?=\d)/g, ' No ').replace(/#/g, ' ')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ._()-]+/g, ' ')
    .replace(/\s+/g, ' ').replace(/^[\s.-]+|[\s.-]+$/g, '');
  return base || 'Part';
}

/** Longest pack file name, extension included. */
export const PACK_FILENAME_MAX = 120;
const EXT = '.musicxml';
const trimName = s => s.replace(/[\s.-]+$/g, '');
// Stripped punctuation can leave separator runs ("A - & - B" -> "A - - B"): one separator per run.
const collapseSeparators = s => s.replace(/ -(?: -)+(?= |$)/g, ' -');

/** The title part of a pack file name: ASCII-safe, separators collapsed, 'Score' when empty. */
function packTitle(title) {
  const strip = s => musicXmlFileName(s, '').slice(0, -EXT.length); // same cleaning as the import page
  let t = collapseSeparators(asciiFileName(strip(title || '')));
  if (t === 'Part') t = 'Score'; // asciiFileName's fallback; strip already gives 'Score' for no title
  return t;
}

/** Shorten a title to at most room characters, at a word break when one is near. */
function fitTitle(t, room) {
  if (t.length <= room) return t;
  const cut = t.slice(0, room);
  const space = cut.lastIndexOf(' ');
  return trimName(space > room * 0.6 ? cut.slice(0, space) : cut) || 'Score';
}

/** An instrument name as it appears in a pack file name: ASCII-safe, at most 40 characters, 'Part' when empty. */
function packInstrument(instrumentName) {
  const strip = s => musicXmlFileName(s, '').slice(0, -EXT.length); // same cleaning as the import page
  return collapseSeparators(asciiFileName(strip(instrumentName || ''))).slice(0, 40).replace(/[\s.-]+$/g, '') || 'Part';
}

/**
 * "Title - Instrument.musicxml" for a pack part: ASCII-safe, at most
 * PACK_FILENAME_MAX characters, and the instrument name is always whole (a long
 * title is shortened, at a word break when one is near). used: a Set of lower-case
 * names already taken in this pack (updated); a clash gets " 2", " 3"... on the
 * instrument, never stacked. For ordinary titles this equals
 * asciiFileName(musicXmlFileName(title, instrument)) (tests pin it).
 * opts.instrumentNames: every instrument name in the pack. The title is then cut
 * at one length for the whole pack (the room left by the longest name), so every
 * part shows the same title: packFileName(title, 'Flute', used, { instrumentNames }).
 * Without it the room is computed from this instrument alone.
 */
export function packFileName(title, instrumentName, used = new Set(), opts = {}) {
  const inst = packInstrument(instrumentName);
  const longest = Math.max(inst.length, ...(opts.instrumentNames || []).map(n => packInstrument(n).length));
  const room = PACK_FILENAME_MAX - EXT.length - ' - '.length - longest - ' 99'.length;
  const t = fitTitle(packTitle(title), room);
  const base = `${t} - ${inst}`;
  let name = base;
  for (let k = 2; used.has(name.toLowerCase()); k++) name = `${base} ${k}`;
  used.add(name.toLowerCase());
  return name + EXT;
}

const ZIP_SUFFIX = ' - band parts.zip';

/**
 * The ZIP's own file name: "Title - band parts.zip", cleaned exactly as packFileName
 * cleans the title (so the ZIP and its parts agree), ASCII, at most PACK_FILENAME_MAX
 * characters (title shortened at a word break), "Score - band parts.zip" for no title.
 */
export function packZipFileName(title) {
  return fitTitle(packTitle(title), PACK_FILENAME_MAX - ZIP_SUFFIX.length) + ZIP_SUFFIX;
}

const lower = s => String(s || '').toLowerCase();

// Words that keep their capital inside a sentence: nationalities and key names (B♭, BB♭, F).
const KEEP_CASE = /^(French|English|German|Vienna|Viennese|[A-G]{1,2}(♭|♯|b|#)?)$/;

/**
 * An instrument name as it reads inside a sentence: 'French Horn' -> 'French horn',
 * 'B♭ Trumpet' -> 'B♭ trumpet', 'BB♭ Tuba' -> 'BB♭ tuba', 'Flute' -> 'flute'.
 */
export function instrumentInSentence(name) {
  return String(name || '').split(/(\s+)/).map(w => (KEEP_CASE.test(w) ? w : w.toLowerCase())).join('');
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function messageFor(p, shortName) {
  if (!p.ok) return p.error;
  const inst = instrumentInSentence(shortName);
  const out = [];
  if (p.octaveShift) out.push(`Moved ${p.octaveShift > 0 ? 'up' : 'down'} ${plural(Math.abs(p.octaveShift), 'octave')} to fit the ${inst}.`);
  if (!p.total) out.push('No notes found to fit.');
  else if (p.unmatchedCount) out.push(`${p.unmatchedCount} of ${p.total} notes ${p.unmatchedCount === 1 ? 'is' : 'are'} outside the ${inst} chart.`);
  else out.push(`All ${p.total} notes have a fingering.`);
  return out.join(' ');
}

/**
 * One part per band instrument. Never throws, for any input: a failure is reported
 * on each part (ok: false, error: a sentence); for a file that is not a readable
 * score every part fails and warnings[0] says why. Returns
 * { title, sourcePart, warnings[], empty, parts: [{ id, name, shortName, xml, downloadXml, filename,
 *   octaveShift, matched, total, unmatchedCount, unmatched[], complete, ok, message, error }] }
 *   xml          the part as the import page engraves it (written pitch, clef, key, title, part name)
 *   downloadXml  the file to save: declared as a transposing part, with the XML declaration
 *   unmatched    distinct written notes without a chart fingering, low to high ('C#3', ...)
 * opts: title (for titles and file names), includeNonBand (recorder), partId (which
 * part of a multi-part score; default the first).
 */
export function prepareBandPack(xml, instruments, dom, opts = {}) {
  const { includeNonBand = false, partId } = opts;
  const info = inspectScore(xml, dom, { partId });
  const title = opts.title || '';
  const warnings = [...info.warnings];
  let source = xml;
  const sourcePart = info.sourcePart;
  if (info.valid && info.parts.length > 1) {
    warnings.unshift(`The score has ${info.parts.length} parts; the pack was made from "${sourcePart.name || sourcePart.id}" only.`);
    try { source = keepPart(xml, sourcePart.id, dom); } catch { /* the whole score: each part reports its own result */ }
  }

  const list = (instruments || []).filter(i => !i.hidden && (includeNonBand || !NON_BAND_INSTRUMENTS.includes(i.id)));
  const used = new Set();
  const nameOf = inst => inst.name || inst.instrument?.name || inst.id;
  const instrumentNames = list.map(nameOf); // one title length for every file in the pack
  const parts = list.map(inst => {
    const name = nameOf(inst);
    const shortName = inst.shortName || name;
    const filename = packFileName(title, name, used, { instrumentNames });
    const part = { id: inst.id, name, shortName, filename, xml: null, downloadXml: null, octaveShift: 0, matched: 0, total: 0, unmatchedCount: 0, unmatched: [], complete: false, ok: false, error: null };
    try {
      if (!info.valid) throw new Error('not MusicXML');
      if (!inst.instrument || !Array.isArray(inst.fingerings)) throw new Error('no instrument data');
      const { xml: prepared, report } = prepareForInstrument(source, inst.instrument, inst.fingerings, dom);
      const labelled = labelPart(prepared, title, name, dom);
      part.xml = labelled;
      part.downloadXml = musicXmlFileText(withTransposeDeclaration(labelled, inst.instrument, dom));
      part.octaveShift = report.octaves;
      part.total = report.total;
      part.matched = report.onChart;
      part.unmatchedCount = report.total - report.onChart;
      // distinct, low to high, in the note pages' primary spelling (trombone Db, not C#)
      const midis = [...new Set(report.offChart.map(parseNoteName))].sort((a, b) => a - b);
      part.unmatched = midis.map(m => primaryWritten(m, inst.id));
      part.complete = part.total > 0 && part.unmatchedCount === 0;
      part.ok = true;
    } catch (e) {
      part.error = `Could not make the ${instrumentInSentence(shortName)} part from this file.`;
      part.detail = String(e?.message || e);
    }
    part.message = messageFor(part, shortName);
    return part;
  });
  // empty: the chosen part has no pitched notes at all (e.g. an all-<unpitched> rhythm
  // sheet), so the page can hide the ZIP button. false for a file that is not MusicXML.
  return { title, sourcePart, warnings, parts, empty: info.valid && info.pitched === 0 };
}

/** Totals for a results table. */
export function bandPackSummary(pack) {
  const parts = pack?.parts || [];
  const ok = parts.filter(p => p.ok);
  return {
    parts: parts.length,
    ok: ok.length,
    failed: parts.length - ok.length,
    complete: ok.filter(p => p.complete).length,
    withUnmatched: ok.filter(p => p.unmatchedCount > 0).length,
    moved: ok.filter(p => p.octaveShift !== 0).length,
    notes: ok.reduce((a, p) => a + p.total, 0),
    matched: ok.reduce((a, p) => a + p.matched, 0),
    unmatched: ok.reduce((a, p) => a + p.unmatchedCount, 0),
    warnings: pack?.warnings || [],
  };
}

// ---------------------------------------------------------------- ZIP (STORE)

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC-32 (ISO-HDLC, as ZIP uses) of a byte array. */
export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/**
 * A ZIP archive of uncompressed (STORE) entries. files: [{ name (ASCII), data (string | Uint8Array) }].
 * Fixed timestamp (1980-01-01 00:00) so the same pack gives the same bytes.
 */
export function zipStore(files) {
  const enc = new TextEncoder();
  const entries = files.map(f => {
    const name = enc.encode(f.name);
    if (/[^\x20-\x7e]/.test(f.name)) throw new Error(`ZIP entry names must be ASCII: ${f.name}`);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    return { name, data, crc: crc32(data) };
  });
  const DOS_TIME = 0, DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01
  const localSize = entries.reduce((a, e) => a + 30 + e.name.length + e.data.length, 0);
  const centralSize = entries.reduce((a, e) => a + 46 + e.name.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const dv = new DataView(out.buffer);
  let o = 0;
  const u16 = v => { dv.setUint16(o, v, true); o += 2; };
  const u32 = v => { dv.setUint32(o, v >>> 0, true); o += 4; };
  const bytes = b => { out.set(b, o); o += b.length; };
  const offsets = [];
  for (const e of entries) {
    offsets.push(o);
    u32(0x04034b50); u16(20); u16(0); u16(0); u16(DOS_TIME); u16(DOS_DATE);
    u32(e.crc); u32(e.data.length); u32(e.data.length); u16(e.name.length); u16(0);
    bytes(e.name); bytes(e.data);
  }
  const cdStart = o;
  entries.forEach((e, i) => {
    u32(0x02014b50); u16(20); u16(20); u16(0); u16(0); u16(DOS_TIME); u16(DOS_DATE);
    u32(e.crc); u32(e.data.length); u32(e.data.length); u16(e.name.length); u16(0); u16(0);
    u16(0); u16(0); u32(0); u32(offsets[i]);
    bytes(e.name);
  });
  const cdSize = o - cdStart;
  u32(0x06054b50); u16(0); u16(0); u16(entries.length); u16(entries.length); u32(cdSize); u32(cdStart); u16(0);
  return out;
}

/**
 * A part's line in README.txt. The files carry no fingering diagrams, so it says
 * whether the notes are on the instrument's chart, not that they "have a fingering".
 */
function readmeLine(p) {
  const inst = instrumentInSentence(p.shortName || p.name);
  const out = [];
  if (p.octaveShift) out.push(`Moved ${p.octaveShift > 0 ? 'up' : 'down'} ${plural(Math.abs(p.octaveShift), 'octave')} to fit the ${inst}.`);
  if (!p.total) out.push('No notes found to fit.');
  else if (p.unmatchedCount) out.push(`${p.matched} of ${p.total} notes are on the ${inst} fingering chart; not on the chart: ${p.unmatched.join(', ')}.`);
  else out.push(`All ${p.total} notes are on the ${inst} fingering chart.`);
  return out.join(' ');
}

/** README.txt text listing the parts. */
export function bandPackReadme(pack) {
  const lines = [
    `${pack.title || 'Band parts'} - band parts from Arpelio (arpelio.com)`,
    '',
    'Each file is one instrument\'s part in MusicXML, at written pitch, in its clef.',
    'Open them in MuseScore, Finale, Sibelius, Dorico or any notation program.',
    'These files do not contain fingering diagrams. Print each part from arpelio.com/import to get them.',
    '',
  ];
  for (const w of pack.warnings || []) lines.push(`Note: ${w}`);
  if ((pack.warnings || []).length) lines.push('');
  lines.push('Parts:');
  for (const p of pack.parts) {
    if (!p.ok) { lines.push(`- ${asciiFileName(p.name)}: not included. ${p.message}`); continue; }
    lines.push(`- ${p.filename}: ${readmeLine(p).replace(/♭/g, 'b').replace(/♯/g, '#')}`);
  }
  return lines.join('\r\n') + '\r\n';
}

/** The pack as a ZIP: one .musicxml per prepared part plus README.txt. */
export function bandPackZip(pack) {
  const files = pack.parts.filter(p => p.ok).map(p => ({ name: p.filename, data: p.downloadXml }));
  files.push({ name: 'README.txt', data: bandPackReadme(pack) });
  return zipStore(files);
}
