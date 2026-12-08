// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { prepareForInstrument, transposePitch, chooseInterval, parseNoteName } from '../src/lib/instrumentPart.js';

const dom = { DOMParser, XMLSerializer };
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const IDS = ['recorder', 'flute', 'clarinet', 'saxophone', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];

function score({ fifths = 0, clef = ['G', 2], notes, transpose = '' }) {
  const n = notes.map(([s, a, o]) => `<note><pitch><step>${s}</step>${a ? `<alter>${a}</alter>` : ''}<octave>${o}</octave></pitch><duration>1</duration><type>quarter</type>${a ? `<accidental>${a > 0 ? 'sharp' : 'flat'}</accidental>` : ''}</note>`).join('');
  return `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>${fifths}</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${clef[0]}</sign><line>${clef[1]}</line></clef>${transpose}</attributes>${n}</measure></part></score-partwise>`;
}

const pitchesOf = xml => [...xml.matchAll(/<pitch><step>([A-G])<\/step>(?:<alter>(-?\d+)<\/alter>)?<octave>(-?\d+)<\/octave><\/pitch>/g)].map(m => `${m[1]}${m[2] === '1' ? '#' : m[2] === '-1' ? 'b' : m[2] === '2' ? '##' : m[2] === '-2' ? 'bb' : ''}${m[3]}`);
const fifthsOf = xml => parseInt(/<fifths>(-?\d+)<\/fifths>/.exec(xml)[1], 10);

test('transposePitch spells intervals diatonically', () => {
  assert.deepEqual(transposePitch({ step: 'B', alter: -1, octave: 4 }, 1, 2), { step: 'C', alter: 0, octave: 5 });
  assert.deepEqual(transposePitch({ step: 'F', alter: 1, octave: 4 }, 4, 7), { step: 'C', alter: 1, octave: 5 });
  assert.deepEqual(transposePitch({ step: 'E', alter: 0, octave: 4 }, -14, -24), { step: 'E', alter: 0, octave: 2 });
});

test('key signatures never need 7 sharps/flats', () => {
  // concert B major (5#) up a M2 would be C# major (7#) -> Db major (5b)
  assert.equal(chooseInterval(5, 2).fifths, -5);
  // concert F major for Bb trumpet -> G major
  assert.equal(chooseInterval(-1, 2).fifths, 1);
  // concert Bb major for horn in F -> F major
  assert.equal(chooseInterval(-2, 7).fifths, -1);
});

test('concert Bb scale for every instrument lands on its chart, in its clef', () => {
  // concert Bb major scale, Bb3..Bb4: the first thing every band learns
  const xml = score({ fifths: -2, notes: [['B', -1, 3], ['C', 0, 4], ['D', 0, 4], ['E', -1, 4], ['F', 0, 4], ['G', 0, 4], ['A', 0, 4], ['B', -1, 4]] });
  const expect = {
    'flute': { first: 'Bb4', fifths: -2, clef: 'G' },
    'recorder': { first: 'Bb4', fifths: -2, clef: 'G' }, // C4..D6: Bb3 is below, so the octave goes up
    'clarinet': { first: 'C4', fifths: 0, clef: 'G' },
    'bb-trumpet': { first: 'C4', fifths: 0, clef: 'G' },
    'saxophone': { first: 'G4', fifths: 1, clef: 'G' },
    'french-horn': { first: 'F4', fifths: -1, clef: 'G' },
    'trombone': { first: 'Bb2', fifths: -2, clef: 'F' },
    'euphonium': { first: 'Bb3', fifths: -2, clef: 'F' }, // written octave is comfortable on euphonium: kept
    'bb-tuba': { first: 'Bb1', fifths: -2, clef: 'F' },
  };
  for (const id of IDS) {
    const d = data(id);
    const { xml: out, report } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
    const ps = pitchesOf(out);
    assert.equal(report.onChart, 8, `${id}: all 8 notes should have fingerings, off chart: ${report.offChart}`);
    assert.equal(ps[0], expect[id].first, `${id} first note`);
    assert.equal(fifthsOf(out), expect[id].fifths, `${id} key`);
    assert.match(out, new RegExp(`<sign>${expect[id].clef}</sign>`), `${id} clef`);
  }
});

test('treble-clef flute melody is moved down for low brass', () => {
  const xml = score({ notes: [['C', 0, 5], ['E', 0, 5], ['G', 0, 5], ['C', 0, 6]] });
  const d = data('bb-tuba');
  const { xml: out, report } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
  assert.equal(report.onChart, 4);
  assert.ok(report.octaves <= -2);
  assert.match(out, /<sign>F<\/sign><line>4<\/line>/);
});

test('a part already written for Bb trumpet is not transposed twice', () => {
  // written D5 for trumpet (sounds C5) with <transpose> saying so
  const xml = score({ fifths: 2, notes: [['D', 0, 5], ['F', 1, 5]], transpose: '<transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose>' });
  const d = data('bb-trumpet');
  const { xml: out, report } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
  assert.deepEqual(pitchesOf(out), ['D5', 'F#5']);
  assert.equal(fifthsOf(out), 2);
  assert.ok(report.undidFileTransposition);
  assert.doesNotMatch(out, /<transpose>/);
});

test('accidentals follow the transposition', () => {
  // concert F major, B natural (raised vs key) -> trumpet G major, C#
  const xml = score({ fifths: -1, notes: [['B', 0, 4]] }).replace('</octave></pitch><duration>1</duration><type>quarter</type>', '</octave></pitch><duration>1</duration><type>quarter</type><accidental>natural</accidental>');
  const d = data('bb-trumpet');
  const { xml: out } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
  assert.deepEqual(pitchesOf(out), ['C#5']);
  assert.match(out, /<accidental>sharp<\/accidental>/);
});

test('every QA fixture gets fingerings on every instrument', () => {
  const dir = new URL('../omr/qa/fixtures/truth/', import.meta.url);
  let files = [];
  try { files = readdirSync(dir).filter(f => f.endsWith('.musicxml')); } catch { return; }
  for (const f of files) {
    const xml = readFileSync(new URL(f, dir), 'utf8');
    for (const id of IDS) {
      const d = data(id);
      const { report } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
      const share = report.onChart / report.total;
      // a single-line tune may be wider than a beginner instrument (recorder covers C4-D6),
      // but the octave choice must keep nearly everything playable
      assert.ok(share >= 0.85, `${f} on ${id}: only ${report.onChart}/${report.total} on chart; off: ${report.offChart.slice(0, 8)}`);
    }
  }
});

test('a Bb part whose <transpose> has no <diatonic> is undone with the right letter names', () => {
  // written D5 for trumpet, sounds C5; MusicXML allows omitting <diatonic>
  const xml = score({ fifths: 2, notes: [['D', 0, 5], ['E', 0, 5]], transpose: '<transpose><chromatic>-2</chromatic></transpose>' });
  const d = data('flute');
  const { xml: out } = prepareForInstrument(xml, d.instrument, d.fingerings, dom);
  assert.deepEqual(pitchesOf(out), ['C5', 'D5']); // not B#4 / C##5
  assert.equal(fifthsOf(out), 0);
});

test('unusual spellings resolve to the same chart note by MIDI number', () => {
  assert.equal(parseNoteName('E#4'), parseNoteName('F4'));
  assert.equal(parseNoteName('Cb5'), parseNoteName('B4'));
  assert.equal(parseNoteName('B#3'), parseNoteName('C4'));
  assert.equal(parseNoteName('F##4'), parseNoteName('G4'));
  assert.equal(parseNoteName('Abb4'), parseNoteName('G4'));
});

test('downloaded transposing parts declare their transposition and round-trip', async () => {
  const { withTransposeDeclaration } = await import('../src/lib/instrumentPart.js');
  const concert = score({ fifths: -2, notes: [['B', -1, 4], ['C', 0, 5], ['D', 0, 5]] });
  for (const id of ['bb-trumpet', 'french-horn', 'saxophone', 'clarinet']) {
    const d = data(id);
    const part = prepareForInstrument(concert, d.instrument, d.fingerings, dom).xml;
    const file = withTransposeDeclaration(part, d.instrument, dom);
    assert.ok(file.includes(`<chromatic>${d.instrument.concert_pitch_offset}</chromatic></transpose>`) && file.includes('<transpose><diatonic>'), id);
    // schema order: <transpose> after <clef>
    assert.ok(file.indexOf('<transpose>') > file.indexOf('</clef>'), `${id}: transpose after clef`);
    // importing the downloaded part again for the same instrument gives the same written notes
    const again = prepareForInstrument(file, d.instrument, d.fingerings, dom).xml;
    assert.deepEqual(pitchesOf(again), pitchesOf(part), `${id} round trip`);
    assert.equal(fifthsOf(again), fifthsOf(part), `${id} key round trip`);
  }
  // concert-pitch instruments get no declaration
  const f = data('flute');
  const fl = prepareForInstrument(concert, f.instrument, f.fingerings, dom).xml;
  assert.equal(withTransposeDeclaration(fl, f.instrument, dom), fl);
});

// ---------------------------------------------------------------- 8va lines and unpitched notes (Release 3 fix round)

import { createHash } from 'node:crypto';
import { noteCounts } from '../src/lib/instrumentPart.js';

const truth = name => readFileSync(new URL(`../omr/qa/fixtures/truth/${name}`, import.meta.url), 'utf8');
const sha = s => createHash('sha256').update(s).digest('hex');
const VISIBLE7 = ['recorder', 'flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const prep = (xml, id) => { const d = data(id); return prepareForInstrument(xml, d.instrument, d.fingerings, dom); };
const lowered = drop => truth('20_ottava.musicxml').replace(/<octave>(\d)<\/octave>/g, (m, o) => `<octave>${Number(o) - drop}</octave>`);

test('octave-shift lines are dropped from a part moved by whole octaves; pitches unchanged', () => {
  const src = truth('20_ottava.musicxml');
  assert.equal((src.match(/<octave-shift/g) || []).length, 2);
  // the same file without its 8va directions: the notes must come out the same
  const noShift = src.replace(/<direction placement="above">\s*<direction-type>\s*<octave-shift[^>]*\/>\s*<\/direction-type>\s*<\/direction>/g, '');
  assert.equal((noShift.match(/<octave-shift/g) || []).length, 0);
  for (const id of VISIBLE7) {
    const { xml, report } = prep(src, id);
    assert.notEqual(report.octaves, 0, id);
    assert.equal(report.removedOctaveShifts, 2, id);
    assert.doesNotMatch(xml, /octave-shift/, id);
    assert.doesNotMatch(xml, /<direction-type\s*\/>|<direction-type>\s*<\/direction-type>|<direction[^>]*\/>|<direction[^>]*>\s*<\/direction>/, id);
    const ref = prep(noShift, id);
    assert.deepEqual(pitchesOf(xml), pitchesOf(ref.xml), id);
    assert.deepEqual({ ...report, removedOctaveShifts: 0 }, ref.report, id);
  }
  assert.equal(prep(src, 'bb-trumpet').report.octaves, -2);
  assert.equal(prep(src, 'bb-tuba').report.octaves, -4);
});

test('octave-shift lines stay exactly as they were when the part is not moved by octaves', () => {
  let zero = 0;
  for (const drop of [1, 2, 3]) {
    const xml = lowered(drop);
    for (const id of VISIBLE7) {
      const { xml: out, report } = prep(xml, id);
      if (report.octaves !== 0) continue;
      zero++;
      assert.equal(report.removedOctaveShifts, 0);
      assert.deepEqual(out.match(/<octave-shift[^>]*\/>/g), ['<octave-shift number="1" size="8" type="down"/>', '<octave-shift number="1" size="8" type="stop"/>'], `${drop} ${id}`);
    }
  }
  assert.ok(zero >= 5, `zero-shift cases: ${zero}`);
  // byte-identical to the output before this change (hashes taken from the committed instrumentPart.js)
  assert.equal(sha(prep(lowered(1), 'flute').xml), 'a357e8fc8adb92450e1263965f1fa2633d815c010d03ae803a2d157985c871d0');
  assert.equal(sha(prep(lowered(2), 'bb-trumpet').xml), '6f3976569fa91063411d79de2beccbf05c9d21d72c9055a045d010e288103fc5');
});

test('octave-shift removal keeps a <sound> (tempo) from the same direction', () => {
  const src = truth('20_ottava.musicxml');
  const first = /<direction placement="above">\s*<direction-type>\s*<octave-shift number="1" size="8" type="down" \/>\s*<\/direction-type>\s*<\/direction>/;
  assert.match(src, first);
  // the brief's case: octave-shift and a tempo in one direction
  const withTempo = src.replace(first, '<direction><direction-type><octave-shift type="down" size="8"/></direction-type><sound tempo="96"/></direction>');
  // a direction that also has words, in its own direction-type, plus an offset
  const withWords = src.replace(first, '<direction><direction-type><words>Allegro</words></direction-type><direction-type><octave-shift type="down" size="8"/></direction-type><offset>2</offset><sound tempo="96"/></direction>');
  // offset carried to the moved sound
  const withOffset = src.replace(first, '<direction><direction-type><octave-shift type="down" size="8"/></direction-type><offset>2</offset><sound tempo="96"/></direction>');
  const noShift = src.replace(/<direction placement="above">\s*<direction-type>\s*<octave-shift[^>]*\/>\s*<\/direction-type>\s*<\/direction>/g, '');
  const parse = x => new DOMParser().parseFromString(x, 'text/xml');
  for (const id of VISIBLE7) {
    const ref = prep(noShift, id);
    const a = prep(withTempo, id);
    assert.notEqual(a.report.octaves, 0, id);
    assert.equal(a.report.removedOctaveShifts, 2, id);
    assert.doesNotMatch(a.xml, /octave-shift/, id);
    assert.doesNotMatch(a.xml, /<direction-type\s*\/>|<direction-type>\s*<\/direction-type>|<direction[^>]*\/>|<direction[^>]*>\s*<\/direction>/, id);
    const sounds = Array.from(parse(a.xml).getElementsByTagName('sound'));
    assert.equal(sounds.length, 1, id);
    assert.equal(sounds[0].getAttribute('tempo'), '96');
    assert.equal(sounds[0].parentNode.nodeName, 'measure', `${id}: sound moved to the measure`);
    // at the direction's place: right before the note that followed it
    let next = sounds[0].nextSibling;
    while (next && next.nodeType !== 1) next = next.nextSibling;
    assert.equal(next.nodeName, 'note', id);
    assert.deepEqual(pitchesOf(a.xml), pitchesOf(ref.xml), id);

    const b = prep(withWords, id);
    assert.doesNotMatch(b.xml, /octave-shift/, id);
    const dirs = Array.from(parse(b.xml).getElementsByTagName('direction'));
    assert.equal(dirs.length, 1, id);
    assert.deepEqual(Array.from(dirs[0].childNodes).filter(n => n.nodeType === 1).map(n => n.nodeName), ['direction-type', 'offset', 'sound'], id);
    assert.match(b.xml, /<words>Allegro<\/words>/);

    const c = prep(withOffset, id);
    const cs = parse(c.xml).getElementsByTagName('sound')[0];
    assert.equal(cs.parentNode.nodeName, 'measure', id);
    assert.equal(cs.getElementsByTagName('offset')[0]?.textContent, '2', id);
    assert.equal(parse(c.xml).getElementsByTagName('direction').length, 0, id);
  }
});

const RHYTHM_ONLY = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Rhythm</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef><staff-details><staff-lines>1</staff-lines></staff-details></attributes>`
  + '<note><unpitched><display-step>B</display-step><display-octave>4</display-octave></unpitched><duration>1</duration><type>quarter</type></note>'.repeat(3)
  + '<note><rest/><duration>1</duration><type>quarter</type></note></measure></part></score-partwise>';

test('unpitched notes are never matched to a fingering, nor counted', () => {
  for (const id of VISIBLE7) {
    const { report } = prep(RHYTHM_ONLY, id);
    assert.equal(report.total, 0, id);
    assert.equal(report.onChart, 0, id);
    assert.equal(report.unpitched, 3, id);
    assert.deepEqual(report.offChart, []);
  }
  // mixed: only the pitched note counts
  const mixed = RHYTHM_ONLY.replace('<note><rest/>', '<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>quarter</type></note><note><rest/>');
  const r = prep(mixed, 'flute').report;
  assert.equal(r.total, 1);
  assert.equal(r.unpitched, 3);
  assert.deepEqual(noteCounts(RHYTHM_ONLY, dom), { pitched: 0, unpitched: 3, rests: 1 });
  assert.deepEqual(noteCounts(mixed, dom), { pitched: 1, unpitched: 3, rests: 1 });
  assert.equal(noteCounts('<not xml', dom), null);
});
