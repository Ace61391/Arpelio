// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { prepareBandPack, bandPackSummary, bandPackZip, crc32, zipStore, asciiFileName, inspectScore } from '../src/lib/bandPack.js';
import { INSTRUMENTS } from '../src/data/instruments.js';

const dom = { DOMParser, XMLSerializer };
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const instruments = INSTRUMENTS.map(i => ({ ...i, ...data(i.id) }));
const fixture = f => readFileSync(new URL(`../omr/qa/fixtures/truth/${f}`, import.meta.url), 'utf8');
const BAND = ['flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** [{ letterIndex, midi }] of every pitched note, in order. */
function pitches(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(doc.getElementsByTagName('pitch')).map(p => {
    const t = tag => p.getElementsByTagName(tag)[0]?.textContent;
    const step = t('step'), alter = Math.round(parseFloat(t('alter') || '0')), octave = parseInt(t('octave'), 10);
    return { letter: STEPS.indexOf(step) + 7 * octave, midi: 12 * (octave + 1) + SEMI[step] + alter };
  });
}
const firstText = (xml, tag) => new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagName(tag)[0]?.textContent;

// fixtures: F major (flat key), Bb major in bass clef (flat key), A minor with accidentals
const FIXTURES = ['03_f_major_waltz.musicxml', '04_bb_major_bass.musicxml', '07_a_minor_accidentals.musicxml'];
// written - concert: semitones, letters, fifths
const SHIFT = { flute: [0, 0, 0], 'bb-trumpet': [2, 1, 2], 'french-horn': [7, 4, 1], trombone: [0, 0, 0], euphonium: [0, 0, 0], 'bb-tuba': [0, 0, 0] };

test('every visible band instrument gets a correctly transposed part', () => {
  for (const f of FIXTURES) {
    const xml = fixture(f);
    const concert = pitches(xml);
    const concertFifths = parseInt(firstText(xml, 'fifths'), 10);
    const pack = prepareBandPack(xml, instruments, dom, { title: 'Test Tune' });
    assert.deepEqual(pack.parts.map(p => p.id), BAND, f);
    for (const p of pack.parts) {
      const tag = `${f} ${p.id}`;
      assert.equal(p.ok, true, `${tag}: ${p.detail}`);
      const [semis, letters, fifths] = SHIFT[p.id];
      const written = pitches(p.xml);
      assert.equal(written.length, concert.length, tag);
      written.forEach((w, i) => {
        assert.equal(w.midi - concert[i].midi, semis + 12 * p.octaveShift, `${tag} note ${i}: interval`);
        assert.equal(w.letter - concert[i].letter, letters + 7 * p.octaveShift, `${tag} note ${i}: letter names`);
      });
      const key = parseInt(firstText(p.xml, 'fifths'), 10);
      const expectKey = concertFifths + fifths;
      // a key that would need 7 sharps is respelled; none of these fixtures needs it
      assert.equal(key, expectKey, `${tag}: key`);
      assert.equal(firstText(p.xml, 'sign'), ['trombone', 'euphonium', 'bb-tuba'].includes(p.id) ? 'F' : 'G', `${tag}: clef`);
      assert.equal(firstText(p.xml, 'part-name'), p.name, tag);
      assert.equal(firstText(p.xml, 'movement-title'), 'Test Tune', tag);
      assert.equal(p.total, written.length, tag);
      assert.ok(p.matched <= p.total);
      assert.equal(p.unmatchedCount, p.total - p.matched);
      // download: declared transposition for transposing instruments only
      assert.ok(p.downloadXml.startsWith('<?xml'), tag);
      if (semis) assert.match(p.downloadXml, new RegExp(`<transpose><diatonic>-${letters}</diatonic><chromatic>-${semis}</chromatic></transpose>`), tag);
      else assert.doesNotMatch(p.downloadXml, /<transpose>/, tag);
      assert.match(p.filename, /^[A-Za-z0-9 ._()-]+\.musicxml$/, tag);
      assert.ok(p.message.length > 0 && p.message.length < 140, tag);
    }
  }
});

test('known answers: F major waltz', () => {
  const pack = prepareBandPack(fixture('03_f_major_waltz.musicxml'), instruments, dom, { title: 'Waltz' });
  const by = Object.fromEntries(pack.parts.map(p => [p.id, p]));
  assert.equal(parseInt(firstText(by['bb-trumpet'].xml, 'fifths'), 10), 1); // G major
  assert.equal(parseInt(firstText(by['french-horn'].xml, 'fifths'), 10), 0); // C major
  assert.equal(parseInt(firstText(by.trombone.xml, 'fifths'), 10), -1); // concert pitch
  assert.equal(by.trombone.message, 'Moved down 1 octave to fit the trombone. All 55 notes have a fingering.');
  assert.equal(by['bb-tuba'].message, 'Moved down 2 octaves to fit the tuba. All 55 notes have a fingering.');
  assert.equal(by.flute.message, 'All 55 notes have a fingering.');
  assert.equal(by['bb-trumpet'].filename, 'Waltz - Bb Trumpet.musicxml');
});

test('hidden instruments skipped; recorder only when asked', () => {
  const xml = fixture('01_c_major_quarters.musicxml');
  assert.ok(!prepareBandPack(xml, instruments, dom).parts.some(p => ['clarinet', 'saxophone', 'recorder'].includes(p.id)));
  assert.equal(prepareBandPack(xml, instruments, dom, { includeNonBand: true }).parts[0].id, 'recorder');
});

test('an out-of-range score reports unmatched notes instead of throwing', () => {
  // C2 to C7: wider than any one instrument
  const notes = [36, 48, 60, 72, 84, 96].map(m => `<note><pitch><step>C</step><octave>${m / 12 - 1}</octave></pitch><duration>1</duration><type>quarter</type></note>`).join('');
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>6</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${notes}</measure></part></score-partwise>`;
  const pack = prepareBandPack(xml, instruments, dom);
  for (const p of pack.parts) {
    assert.equal(p.ok, true, p.id);
    assert.ok(p.unmatchedCount > 0, p.id);
    assert.equal(p.unmatched.length, new Set(p.unmatched).size);
    // written C transposed for the instrument (trumpet D, horn G), low to high
    const want = { flute: 'C', 'bb-trumpet': 'D', 'french-horn': 'G' }[p.id] || 'C';
    assert.ok(p.unmatched.every(n => n.replace(/-?\d+$/, '') === want), `${p.id}: ${p.unmatched}`);
    assert.equal(p.complete, false);
    assert.match(p.message, new RegExp(`${p.unmatchedCount} of 6 notes (is|are) outside the ${instrumentInSentence(p.shortName)} chart\\.`), p.id);
  }
  const s = bandPackSummary(pack);
  assert.equal(s.parts, 6);
  assert.equal(s.withUnmatched, 6);
  assert.equal(s.notes, 36);
  assert.equal(s.matched + s.unmatched, 36);
});

test('one failing instrument does not fail the pack; a non-MusicXML file fails every part politely', () => {
  const broken = [...instruments, { id: 'kazoo', name: 'Kazoo', shortName: 'Kazoo', hidden: false }];
  const pack = prepareBandPack(fixture('01_c_major_quarters.musicxml'), broken, dom);
  const kazoo = pack.parts.find(p => p.id === 'kazoo');
  assert.equal(kazoo.ok, false);
  assert.equal(kazoo.message, 'Could not make the kazoo part from this file.');
  assert.ok(pack.parts.filter(p => p.id !== 'kazoo').every(p => p.ok));
  assert.equal(bandPackSummary(pack).failed, 1);
  const bad = prepareBandPack('<html>not music</html>', instruments, dom);
  assert.ok(bad.parts.every(p => !p.ok));
  assert.ok(bad.warnings.length > 0);
});

test('multi-part scores: one part is used, and the pack says so', () => {
  const one = fixture('01_c_major_quarters.musicxml');
  const two = one
    .replace(/(<score-part id="([^"]+)">[\s\S]*?<\/score-part>)/, (m, sp, id) => `${sp}${sp.replace(`id="${id}"`, 'id="P2"').replace(/<part-name>[^<]*<\/part-name>/, '<part-name>Second</part-name>')}`)
    .replace(/(<part id="[^"]+">[\s\S]*<\/part>)/, (m, part) => `${part}${part.replace(/<part id="[^"]+">/, '<part id="P2">')}`);
  assert.equal(inspectScore(two, dom).parts.length, 2);
  const pack = prepareBandPack(two, instruments, dom, { partId: 'P2' });
  assert.equal(pack.sourcePart.id, 'P2');
  assert.match(pack.warnings[0], /2 parts; the pack was made from "Second" only/);
  for (const p of pack.parts) assert.equal(new DOMParser().parseFromString(p.xml, 'application/xml').getElementsByTagName('part').length, 1);
});

test('asciiFileName', () => {
  assert.equal(asciiFileName('BB♭ Tuba'), 'BBb Tuba');
  assert.equal(asciiFileName('F♯ Étude: "x"'), 'F sharp Etude x');
  assert.equal(asciiFileName('♪♪'), 'Part');
});

test('crc32 known values', () => {
  const enc = new TextEncoder();
  assert.equal(crc32(enc.encode('123456789')), 0xCBF43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
  assert.equal(crc32(enc.encode('The quick brown fox jumps over the lazy dog')), 0x414FA339);
});

/** Read a STORE zip through its central directory (no unzip tool needed). */
function readZip(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dec = new TextDecoder();
  const eocd = bytes.length - 22;
  assert.equal(dv.getUint32(eocd, true), 0x06054b50, 'end of central directory');
  const count = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  let o = dv.getUint32(eocd + 16, true);
  assert.equal(o + cdSize, eocd, 'central directory ends where the EOCD starts');
  const out = [];
  for (let i = 0; i < count; i++) {
    assert.equal(dv.getUint32(o, true), 0x02014b50, 'central header');
    const method = dv.getUint16(o + 10, true);
    const crc = dv.getUint32(o + 16, true);
    const csize = dv.getUint32(o + 20, true), usize = dv.getUint32(o + 24, true);
    const nlen = dv.getUint16(o + 28, true), elen = dv.getUint16(o + 30, true), clen = dv.getUint16(o + 32, true);
    const local = dv.getUint32(o + 42, true);
    const name = dec.decode(bytes.subarray(o + 46, o + 46 + nlen));
    assert.equal(dv.getUint32(local, true), 0x04034b50, `${name}: local header`);
    assert.equal(dv.getUint32(local + 14, true), crc, `${name}: local crc`);
    assert.equal(dec.decode(bytes.subarray(local + 30, local + 30 + dv.getUint16(local + 26, true))), name);
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + csize);
    out.push({ name, method, crc, csize, usize, data });
    o += 46 + nlen + elen + clen;
  }
  return out;
}

test('bandPackZip: a valid STORE zip with one file per part and a README', () => {
  const pack = prepareBandPack(fixture('04_bb_major_bass.musicxml'), instruments, dom, { title: 'Bass Tune' });
  const zip = bandPackZip(pack);
  assert.ok(zip instanceof Uint8Array);
  const entries = readZip(zip);
  assert.deepEqual(entries.map(e => e.name), [...pack.parts.map(p => p.filename), 'README.txt']);
  const enc = new TextEncoder(), dec = new TextDecoder();
  for (const e of entries) {
    assert.equal(e.method, 0, `${e.name}: STORE`);
    assert.equal(e.csize, e.usize);
    assert.equal(e.crc, crc32(e.data), `${e.name}: crc`);
    assert.match(e.name, /^[\x20-\x7e]+$/);
    const part = pack.parts.find(p => p.filename === e.name);
    if (part) {
      assert.equal(e.usize, enc.encode(part.downloadXml).length, e.name);
      assert.equal(dec.decode(e.data), part.downloadXml);
      assert.equal(new DOMParser().parseFromString(dec.decode(e.data), 'application/xml').getElementsByTagName('parsererror').length, 0);
    }
  }
  const readme = dec.decode(entries.at(-1).data);
  for (const p of pack.parts) assert.ok(readme.includes(p.filename), p.filename);
  // deterministic
  assert.deepEqual(bandPackZip(pack), zip);
  assert.throws(() => zipStore([{ name: 'B♭.txt', data: 'x' }]), /ASCII/);
});

// ---------------------------------------------------------------- Reviewer findings (round 2)

import { packFileName, PACK_FILENAME_MAX, instrumentInSentence } from '../src/lib/bandPack.js';
import { musicXmlFileName } from '../src/lib/download.js';

const visibleBand = instruments.filter(i => !i.hidden && i.id !== 'recorder');

test('pack file names: ordinary titles unchanged from the import page naming', () => {
  for (const title of ['Waltz', 'Test Tune', 'Ode to Joy', 'A/B: "Waltz"?', '', 'Étude in F♯']) {
    for (const i of visibleBand) {
      assert.equal(packFileName(title, i.name), `${asciiFileName(musicXmlFileName(title, i.name).replace(/\.musicxml$/, ''))}.musicxml`, `${title} / ${i.name}`);
    }
  }
  // the import page's own name is unchanged too
  assert.equal(musicXmlFileName('Waltz', 'B♭ Trumpet'), 'Waltz - B♭ Trumpet.musicxml');
});

test('pack file names: a long title never loses the instrument, names stay unique without stacked suffixes', () => {
  for (const len of [100, 117, 118, 119, 120, 121, 200, 1000]) {
    const title = 'A'.repeat(len);
    const pack = prepareBandPack(fixture('01_c_major_quarters.musicxml'), instruments, dom, { title });
    const names = pack.parts.map(p => p.filename);
    assert.equal(new Set(names.map(n => n.toLowerCase())).size, names.length, `${len}: unique`);
    for (const p of pack.parts) {
      assert.ok(p.filename.length <= PACK_FILENAME_MAX, `${len}: ${p.filename.length}`);
      assert.match(p.filename, /^[A-Za-z0-9 ._()-]+\.musicxml$/);
      assert.ok(p.filename.endsWith(` - ${asciiFileName(p.name)}.musicxml`), `${len}: ${p.filename}`);
      assert.doesNotMatch(p.filename, / \d+ \d+\.musicxml$/, 'no stacked suffix');
    }
  }
  // long title with words: cut at a word break
  const words = Array.from({ length: 40 }, (_, i) => `Word${i}`).join(' ');
  const f = packFileName(words, 'French Horn');
  assert.ok(f.length <= PACK_FILENAME_MAX);
  assert.match(f, /Word\d+ - French Horn\.musicxml$/);
  // clashes get one suffix on the base name
  const used = new Set();
  assert.equal(packFileName('Tune', 'Flute', used), 'Tune - Flute.musicxml');
  assert.equal(packFileName('Tune', 'Flute', used), 'Tune - Flute 2.musicxml');
  assert.equal(packFileName('Tune', 'Flute', used), 'Tune - Flute 3.musicxml');
  assert.equal(packFileName('', '♪'), 'Score - Part.musicxml');
});

test('malformed XML gives failed parts and a pack warning, not an exception', () => {
  for (const bad of ['<not xml', '<score-partwise><part id="P1"><measure>', '', '\u0000', null]) {
    let pack;
    assert.doesNotThrow(() => { pack = prepareBandPack(bad, instruments, dom); }, String(bad));
    assert.ok(pack.parts.length > 0 && pack.parts.every(p => !p.ok), String(bad));
    assert.deepEqual(pack.warnings, ['This file is not a readable MusicXML score (score-partwise).']);
    assert.equal(inspectScore(bad, dom).valid, false);
  }
});

const PIANO_FLUTE = `<?xml version="1.0"?><score-partwise version="4.0"><part-list>
<score-part id="P1"><part-name>Flute</part-name></score-part><score-part id="P2"><part-name>Piano</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note></measure></part>
<part id="P2"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>
<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type><staff>1</staff></note>
<note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type><staff>1</staff></note>
<backup><duration>4</duration></backup>
<note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><voice>5</voice><type>whole</type><staff>2</staff></note></measure></part></score-partwise>`;

test('warnings describe the part used, plus one "several parts" warning', () => {
  const flute = prepareBandPack(PIANO_FLUTE, instruments, dom);
  assert.equal(flute.sourcePart.id, 'P1');
  assert.deepEqual(flute.warnings, ['The score has 2 parts; the pack was made from "Flute" only.']);
  assert.ok(flute.parts.every(p => p.ok));
  const piano = prepareBandPack(PIANO_FLUTE, instruments, dom, { partId: 'P2' });
  assert.equal(piano.warnings[0], 'The score has 2 parts; the pack was made from "Piano" only.');
  assert.ok(piano.warnings.some(w => /^That part has 2 staves/.test(w)));
  assert.ok(piano.warnings.some(w => /^That part has 1 chord note\./.test(w)));
  // voice 1 on the top staff and voice 5 on the bottom one is not "more than one voice on a staff"
  assert.ok(!piano.warnings.some(w => /voice/.test(w)), piano.warnings.join(' | '));
  assert.equal(piano.warnings.filter(w => /parts; the pack/.test(w)).length, 1);
  const info = inspectScore(PIANO_FLUTE, dom, { partId: 'P2' });
  assert.equal(info.staves, 2);
  assert.equal(info.sourcePart.name, 'Piano');
});

test('movement-title goes after work and movement-number (score-header order)', () => {
  const xml = fixture('01_c_major_quarters.musicxml')
    .replace(/<movement-title>[\s\S]*?<\/movement-title>/, '')
    .replace(/<work>[\s\S]*?<\/work>/, '')
    .replace(/(<score-partwise[^>]*>)/, '$1<work><work-title>Suite</work-title></work><movement-number>2</movement-number>');
  const pack = prepareBandPack(xml, instruments, dom, { title: 'March' });
  const ORDER = ['work', 'movement-number', 'movement-title', 'identification', 'defaults', 'credit', 'part-list', 'part'];
  for (const p of pack.parts) {
    const root = new DOMParser().parseFromString(p.xml, 'application/xml').documentElement;
    const kids = Array.from(root.childNodes).filter(n => n.nodeType === 1).map(n => n.nodeName);
    const idx = kids.map(k => ORDER.indexOf(k));
    assert.ok(idx.every(i => i >= 0), kids.join());
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b), `${p.id}: ${kids.join()}`);
    assert.equal(kids.indexOf('movement-title'), kids.indexOf('movement-number') + 1, kids.join());
    assert.equal(firstText(p.xml, 'movement-title'), 'March');
  }
});

test('asciiFileName: # is "sharp" only after a note letter', () => {
  assert.equal(asciiFileName('Ode # 1'), 'Ode No 1');
  assert.equal(asciiFileName('Ode #1'), 'Ode No 1');
  assert.equal(asciiFileName('March No. #3'), 'March No 3');
  assert.equal(asciiFileName('Sonata in C# minor'), 'Sonata in C sharp minor');
  assert.equal(asciiFileName('F# Etude'), 'F sharp Etude');
  assert.equal(asciiFileName('C#m blues'), 'C sharp m blues');
  assert.equal(asciiFileName('We are #winning'), 'We are winning');
  assert.equal(asciiFileName('B♭ and F♯'), 'Bb and F sharp');
});

test('messages keep proper names capitalised (French horn, B♭ trumpet)', () => {
  assert.equal(instrumentInSentence('French Horn'), 'French horn');
  assert.equal(instrumentInSentence('B♭ Trumpet'), 'B♭ trumpet');
  assert.equal(instrumentInSentence('BB♭ Tuba'), 'BB♭ tuba');
  assert.equal(instrumentInSentence('A Clarinet'), 'A clarinet');
  for (const n of ['Flute', 'Trumpet', 'Trombone', 'Euphonium', 'Tuba', 'Recorder']) assert.equal(instrumentInSentence(n), n.toLowerCase());
  // every visible instrument's wording, in a pack that moves octaves and misses notes
  const notes = [36, 48, 60, 72, 84, 96].map(m => `<note><pitch><step>C</step><octave>${m / 12 - 1}</octave></pitch><duration>1</duration><type>quarter</type></note>`).join('');
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>6</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${notes}</measure></part></score-partwise>`;
  const pack = prepareBandPack(xml, instruments, dom, { includeNonBand: true });
  const words = { recorder: 'recorder', flute: 'flute', 'bb-trumpet': 'trumpet', 'french-horn': 'French horn', trombone: 'trombone', euphonium: 'euphonium', 'bb-tuba': 'tuba' };
  assert.deepEqual(pack.parts.map(p => p.id), Object.keys(words));
  for (const p of pack.parts) {
    assert.ok(p.message.endsWith(`outside the ${words[p.id]} chart.`), p.message);
    if (p.octaveShift) assert.ok(p.message.includes(`to fit the ${words[p.id]}.`), p.message);
    assert.doesNotMatch(p.message, /french horn/);
  }
  const fail = prepareBandPack('<not xml', instruments, dom).parts.find(p => p.id === 'french-horn');
  assert.equal(fail.message, 'Could not make the French horn part from this file.');
});

// ---------------------------------------------------------------- Release 3 fix round

import { bandPackReadme, packZipFileName } from '../src/lib/bandPack.js';
import { generateRhythmSheet } from '../src/lib/sightReading.js';

test('README: notes are "on the chart" (the files have no diagrams), and says where to get diagrams', () => {
  const pack = prepareBandPack(fixture('04_bb_major_bass.musicxml'), instruments, dom, { title: 'Bass Tune' });
  const readme = bandPackReadme(pack);
  const lines = readme.split('\r\n');
  const open = lines.findIndex(l => l.startsWith('Open them in'));
  assert.equal(lines[open + 1], 'These files do not contain fingering diagrams. Print each part from arpelio.com/import to get them.');
  assert.doesNotMatch(readme, /have a fingering|has a fingering/);
  for (const p of pack.parts) {
    const line = lines.find(l => l.startsWith(`- ${p.filename}: `));
    assert.ok(line, p.filename);
    if (p.complete) assert.ok(line.endsWith(`All ${p.total} notes are on the ${instrumentInSentence(p.shortName).replace(/♭/g, 'b')} fingering chart.`), line);
  }
  // the on-screen message is unchanged
  assert.ok(pack.parts.filter(p => p.complete).every(p => p.message.endsWith(`All ${p.total} notes have a fingering.`)));
  // partial wording, from the six-octave score used above
  const notes = [36, 48, 60, 72, 84, 96].map(m => `<note><pitch><step>C</step><octave>${m / 12 - 1}</octave></pitch><duration>1</duration><type>quarter</type></note>`).join('');
  const wide = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>6</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${notes}</measure></part></score-partwise>`;
  const wp = prepareBandPack(wide, instruments, dom, { title: 'Wide' });
  const r2 = bandPackReadme(wp);
  for (const p of wp.parts) {
    assert.ok(p.unmatchedCount > 0);
    const inst = instrumentInSentence(p.shortName).replace(/♭/g, 'b');
    assert.ok(r2.includes(`${p.filename}: ${p.octaveShift ? `Moved ${p.octaveShift > 0 ? 'up' : 'down'} ` : ''}`), p.id);
    assert.ok(r2.includes(`${p.matched} of ${p.total} notes are on the ${inst} fingering chart; not on the chart: ${p.unmatched.join(', ')}.`), `${p.id}\n${r2}`);
  }
});

test('packZipFileName: same cleaning as the part names, ASCII, at most 120 characters', () => {
  assert.equal(packZipFileName('Waltz'), 'Waltz - band parts.zip');
  assert.equal(packZipFileName(''), 'Score - band parts.zip');
  assert.equal(packZipFileName(undefined), 'Score - band parts.zip');
  assert.equal(packZipFileName('♪♪'), 'Score - band parts.zip');
  for (const title of ['Waltz', 'A/B: "Waltz"?', 'x * y | z < w > v', 'Étude in F♯', 'Ode / To Joy: Part #2 / & / Q * test', 'March # 3 & more', '']) {
    const zip = packZipFileName(title);
    const part = packFileName(title, 'Flute');
    assert.equal(zip.replace(/ - band parts\.zip$/, ''), part.replace(/ - Flute\.musicxml$/, ''), title);
    assert.match(zip, /^[A-Za-z0-9 ._()-]+\.zip$/);
  }
  const words = Array.from({ length: 40 }, (_, i) => `Word${i}`).join(' ');
  const z = packZipFileName(words);
  assert.ok(z.length <= PACK_FILENAME_MAX, z);
  assert.match(z, /^Word0 .* Word\d+ - band parts\.zip$/);
  assert.ok(packZipFileName('A'.repeat(500)).length <= PACK_FILENAME_MAX);
});

test('file names: stripped punctuation never leaves " - - " runs', () => {
  assert.equal(packFileName('Ode / To Joy: Part #2 / & / Q * test', 'Flute'), 'Ode - To Joy - Part No 2 - Q - test - Flute.musicxml');
  assert.equal(packFileName('x & - & y', 'B♭ Trumpet'), 'x - y - Bb Trumpet.musicxml');
  for (const t of ['a - & - b', 'a / & / b', 'a: & : b', '& - &', 'a - - b']) {
    for (const i of visibleBand) assert.doesNotMatch(packFileName(t, i.name), / - - |^- | -\.musicxml$/, `${t} / ${i.name}`);
    assert.doesNotMatch(packZipFileName(t), / - - /, t);
  }
});

test('empty: a part with no pitched notes (an Arpelio rhythm sheet re-opened) has nothing to pack', () => {
  const rhythm = generateRhythmSheet({ time: '4/4', rhythm: 2, bars: 4, exercises: 1, seed: 'R' }).xml;
  assert.ok(/<unpitched>/.test(rhythm) && !/<pitch>/.test(rhythm));
  const pack = prepareBandPack(rhythm, instruments, dom);
  assert.equal(pack.empty, true);
  assert.equal(inspectScore(rhythm, dom).pitched, 0);
  assert.ok(inspectScore(rhythm, dom).unpitched > 0);
  for (const p of pack.parts) {
    assert.equal(p.total, 0, p.id);
    assert.equal(p.matched, 0, p.id);
    assert.equal(p.complete, false, p.id);
  }
  assert.equal(bandPackSummary(pack).notes, 0);
  assert.equal(prepareBandPack(fixture('01_c_major_quarters.musicxml'), instruments, dom).empty, false);
  assert.equal(prepareBandPack('<not xml', instruments, dom).empty, false);
});

test('pack file names: one title length for the whole pack, cut for the longest instrument name', () => {
  const title = 'The Exceptionally Long Title Of A Concert March For Young Band Arranged From The Exceptionally Long Folk Song Collection';
  for (const includeNonBand of [false, true]) {
    const pack = prepareBandPack(fixture(FIXTURES[0]), instruments, dom, { title, includeNonBand });
    const titles = pack.parts.map(p => p.filename.slice(0, -` - ${asciiFileName(p.name)}.musicxml`.length));
    assert.equal(new Set(titles).size, 1, titles.join(' | '));
    for (const p of pack.parts) assert.ok(p.filename.length <= PACK_FILENAME_MAX, p.filename);
    // the longest name sets the room: its file is the longest one, and the title is cut at a word break
    assert.ok(titles[0].length < title.length);
    assert.ok(title.startsWith(titles[0]) && title[titles[0].length] === ' ', titles[0]);
  }
  // used directly: the same title for short and long names
  const names = ['Flute', 'B♭ Trumpet', 'A Very Long Instrument Name For Testing'];
  const files = names.map(n => packFileName(title, n, new Set(), { instrumentNames: names }));
  assert.equal(new Set(files.map((f, i) => f.slice(0, -` - ${asciiFileName(names[i])}.musicxml`.length))).size, 1, files.join(' | '));
  // without instrumentNames: unchanged behaviour
  assert.equal(packFileName('Tune', 'Flute', new Set(), {}), 'Tune - Flute.musicxml');
  assert.equal(packFileName(title, 'Flute'), packFileName(title, 'Flute', new Set(), { instrumentNames: ['Flute'] }));
});
