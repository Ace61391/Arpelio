// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { CONCERT_MAJOR_KEYS, SCALE_FLOORS, scaleFor, scaleMusicXML, availableScales, findConcertKey, resolveConcertKey, xmlText, scaleTonic } from '../src/lib/scales.js';
import { parseConcertName } from '../src/lib/concertChart.js';
import { canonicalNoteSlug } from '../src/lib/noteSlug.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';

const IDS = ['recorder', 'flute', 'clarinet', 'saxophone', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const scale = (id, key, o) => { const d = data(id); return scaleFor(d.instrument, d.fingerings, key, o); };
const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const keyAlter = (fifths, step) => (fifths > 0 ? (SHARPS.indexOf(step) < fifths ? 1 : 0) : fifths < 0 ? ([...SHARPS].reverse().indexOf(step) < -fifths ? -1 : 0) : 0);
const ALTER_TEXT = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };

test('concert keys in band order', () => {
  assert.deepEqual(CONCERT_MAJOR_KEYS.map(k => k.tonic), ['Bb', 'Eb', 'F', 'Ab', 'C', 'G', 'Db', 'D', 'A', 'E', 'B', 'Gb']);
  assert.equal(CONCERT_MAJOR_KEYS[0].slug, 'b-flat-major');
  assert.equal(CONCERT_MAJOR_KEYS[0].fifths, -2);
  assert.equal(new Set(CONCERT_MAJOR_KEYS.map(k => k.slug)).size, 12);
});

test('resolveConcertKey: any spelling or case, with the canonical slug for redirects', () => {
  assert.deepEqual(resolveConcertKey('b-flat-major'), { key: CONCERT_MAJOR_KEYS[0], canonicalSlug: 'b-flat-major', isCanonical: true });
  const fs = resolveConcertKey('f-sharp-major');
  assert.equal(fs.key.tonic, 'Gb');
  assert.equal(fs.canonicalSlug, 'g-flat-major');
  assert.equal(fs.isCanonical, false);
  for (const s of ['Bb', 'bb', 'B♭', 'A#', 'a#', 'a-sharp-major', 'B-FLAT-MAJOR']) {
    const r = resolveConcertKey(s);
    assert.equal(r.key.slug, 'b-flat-major', s);
    assert.equal(r.isCanonical, false, s);
  }
  assert.equal(findConcertKey('C#').slug, 'd-flat-major');
  assert.equal(findConcertKey('F#').slug, 'g-flat-major');
  assert.equal(findConcertKey('h-major'), null);
  assert.equal(resolveConcertKey('nonsense'), null);
  // the same names parse to the same pitch class in the concert chart
  for (const s of ['Bb', 'bb', 'A#', 'C#', 'Db', 'f-sharp', 'E flat']) assert.equal(parseConcertName(s).pc, parseConcertName(findConcertKey(s).tonic).pc, s);
});

// Music Specialist ruling, round 2: starting written note per concert key, order Bb Eb F Ab C G Db D A E B Gb.
const EXPECTED = {
  recorder: 'Bb4 Eb4 F4 Ab4 C4 G4 Db4 D4 A4 E4 B4 Gb4',
  flute: 'Bb4 Eb4 F4 Ab4 C5 G4 Db5 D4 A4 E4 B4 Gb4',
  'bb-trumpet': 'C4 F4 G4 Bb3 D4 A3 Eb4 E4 B3 F#4 Db4 Ab4',
  'french-horn': 'F4 Bb3 C4 Eb4 G3 D4 Ab3 A3 E4 B3 F#4 Db4',
  trombone: 'Bb2 Eb3 F2 Ab2 C3 G2 Db3 D3 A2 E3 B2 Gb2',
  euphonium: 'Bb2 Eb3 F2 Ab2 C3 G2 Db3 D3 A2 E3 B2 Gb2',
  'bb-tuba': 'Bb1 Eb2 F2 Ab2 C2 G2 Db2 D2 A2 E2 B1 Gb2',
};

test('scale octave floors: all 84 starting notes', () => {
  let n = 0;
  for (const [id, line] of Object.entries(EXPECTED)) {
    const d = data(id);
    const want = line.split(' ');
    CONCERT_MAJOR_KEYS.forEach((k, i) => {
      const t = scaleTonic(d.instrument, d.fingerings, k.slug);
      assert.equal(t.written, want[i], `${id} concert ${k.tonic}`);
      assert.ok(t.midi >= parseNoteName(SCALE_FLOORS[id]) && t.midi < parseNoteName(SCALE_FLOORS[id]) + 12, `${id} ${k.slug}: lowest tonic at or above the floor`);
      // and the offered scale starts there (recorder offers only some keys)
      const s = scaleFor(d.instrument, d.fingerings, k.slug);
      if (id !== 'recorder') assert.ok(s, `${id} ${k.slug} offered`);
      if (s) assert.equal(s.ascending[0].written, want[i], `${id} concert ${k.tonic}`);
      n++;
    });
  }
  assert.equal(n, 84);
});

test('trombone and euphonium concert E start on E3, not E2 (7th position, lowest note)', () => {
  assert.equal(scale('trombone', 'e-major').range.low, 'E3');
  assert.equal(scale('euphonium', 'e-major').range.low, 'E3');
});

test('a scale whose floor octave is not on the chart is not offered', () => {
  const d = data('bb-tuba');
  const short = d.fingerings.filter(f => f.note.midi < parseNoteName('A2'));
  assert.equal(scaleFor(d.instrument, short, 'b-flat-major'), null); // Bb1..Bb2 needs Bb2
  assert.equal(scale('recorder', 'c-major', { octaves: 3 }), null);
  assert.equal(scale('bb-trumpet', 'h-major'), null);
});

test('recorder: C G F D Bb A offered, those above D5 (G F Bb A) with a pinched-thumb warning, others not offered', () => {
  const d = data('recorder');
  const av = availableScales(d.instrument, d.fingerings);
  assert.deepEqual(av.map(a => a.concertKey.slug).sort(), ['a-major', 'b-flat-major', 'c-major', 'd-major', 'f-major', 'g-major']);
  for (const a of av) {
    const warned = a.warnings.some(w => w.type === 'recorder-pinch');
    assert.equal(warned, ['g-major', 'f-major', 'b-flat-major', 'a-major'].includes(a.concertKey.slug), a.concertKey.slug);
  }
  assert.match(av.find(a => a.concertKey.slug === 'b-flat-major').warnings[0].text, /D5.*pinched thumb/);
  for (const k of ['e-flat-major', 'a-flat-major', 'd-flat-major', 'e-major', 'b-major', 'g-flat-major']) assert.equal(scaleFor(d.instrument, d.fingerings, k), null, k);
});

test('white-key enharmonic captions: E# fingered like F, Cb like B', () => {
  const s = scale('bb-trumpet', 'e-major'); // written F# major
  const w = s.warnings.find(x => x.type === 'white-key-enharmonic');
  assert.equal(w.text, 'E♯ is fingered like F');
  assert.equal(w.slug, 'f-5');
  const g = scale('flute', 'g-flat-major'); // written Gb major
  const cb = g.warnings.find(x => x.type === 'white-key-enharmonic');
  assert.equal(cb.text, 'C♭ is fingered like B');
  assert.equal(cb.slug, canonicalNoteSlug(parseNoteName('B4'), 'flute'));
  assert.deepEqual(scale('bb-trumpet', 'b-flat-major').warnings, []);
});

test('concert B flat major: known written keys', () => {
  const tp = scale('bb-trumpet', 'b-flat-major');
  assert.equal(tp.writtenKey.name, 'C major');
  assert.equal(tp.writtenKey.fifths, 0);
  assert.ok(tp.ascending.every(n => n.alter === 0));
  assert.equal(tp.instrument.clef, 'treble');
  const hn = scale('french-horn', 'b-flat-major');
  assert.equal(hn.writtenKey.name, 'F major');
  assert.equal(hn.writtenKey.fifths, -1);
  const fl = scale('flute', 'b-flat-major');
  assert.equal(fl.writtenKey.name, 'B♭ major');
  assert.equal(fl.ascending[0].written, 'Bb4');
  assert.equal(fl.ascending[0].chartWritten, 'A#4');
  assert.equal(fl.ascending[0].slug, 'b-flat-4'); // primary spelling, not the chart's a-sharp-4
  const tb = scale('trombone', 'b-flat-major');
  assert.equal(tb.writtenKey.fifths, -2);
  assert.equal(tb.instrument.clef, 'bass');
  assert.equal(tb.transposes, false);
  assert.equal(tb.ascending[3].slug, 'e-flat-3'); // chart says D#3
});

test('written D major has F# and C#, never Gb or Db (concert C on trumpet)', () => {
  const s = scale('bb-trumpet', 'c-major');
  assert.equal(s.writtenKey.name, 'D major');
  assert.deepEqual(s.ascending.map(n => n.written.replace(/\d/, '')), ['D', 'E', 'F#', 'G', 'A', 'B', 'C#', 'D']);
});

test('every scale on every instrument: fingered, spelled, canonical slugs, up then down', () => {
  for (const id of IDS) {
    const d = data(id);
    const offset = d.instrument.concert_pitch_offset || 0;
    for (const k of CONCERT_MAJOR_KEYS) {
      for (const octaves of [1, 2]) {
        const s = scaleFor(d.instrument, d.fingerings, k.slug, { octaves });
        if (!s) continue;
        const tag = `${id} ${k.slug} x${octaves}`;
        const n = 7 * octaves + 1;
        assert.equal(s.ascending.length, n, tag);
        assert.equal(s.notes.length, 2 * n - 1, tag);
        assert.deepEqual(s.descending.map(x => x.midi), s.ascending.slice(0, -1).map(x => x.midi).reverse(), tag);
        assert.ok(Math.abs(s.writtenKey.fifths) <= 6, tag);
        assert.equal(new Set(s.ascending.slice(0, 7).map(x => x.step)).size, 7, `${tag}: 7 letters`);
        s.ascending.forEach((x, i) => {
          assert.equal(x.fingering.note.midi, x.midi, tag);
          assert.equal(x.slug, canonicalNoteSlug(x.midi, id), tag);
          assert.equal(parseNoteName(x.written), x.midi, `${tag}: spelling ${x.written}`);
          assert.equal(x.alter, keyAlter(s.writtenKey.fifths, x.step), `${tag}: ${x.written} is in the written key`);
          if (i) assert.equal(x.midi - s.ascending[i - 1].midi, [2, 2, 1, 2, 2, 2, 1][(i - 1) % 7], `${tag}: major steps`);
        });
        const concertTonicPc = ((parseNoteName(`${k.tonic}4`) % 12) + 12) % 12;
        assert.equal((((s.ascending[0].midi + offset) % 12) + 12) % 12, concertTonicPc, `${tag}: concert tonic`);
      }
    }
  }
});

test('availableScales: every band instrument offers all 12 keys; page generation only from this list', () => {
  for (const id of IDS.filter(x => x !== 'recorder')) {
    const d = data(id);
    const av = availableScales(d.instrument, d.fingerings);
    assert.equal(av.length, 12, id);
    for (const a of av) assert.ok(scaleFor(d.instrument, d.fingerings, a.concertKey.slug));
  }
});

test('xmlText strips characters XML 1.0 forbids', () => {
  assert.equal(xmlText('a\u0001b\u0008c\u000Bd￾e & <f>'), 'abcde &amp; &lt;f&gt;');
  assert.equal(xmlText('tab\there\nnew'), 'tab\there\nnew');
  const s = scale('bb-trumpet', 'b-flat-major');
  const xml = scaleMusicXML(s, { title: 'Bad\u0001title', instrumentName: 'B♭ Trumpet\u0002' });
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  assert.equal(doc.getElementsByTagName('movement-title')[0].textContent, 'Badtitle');
});

test('scaleMusicXML parses, with the right key, clef and note count', () => {
  for (const [id, key, fifths, sign, octaves] of [
    ['bb-trumpet', 'b-flat-major', 0, 'G', 1], ['french-horn', 'b-flat-major', -1, 'G', 1], ['trombone', 'b-flat-major', -2, 'F', 1],
    ['flute', 'b-flat-major', -2, 'G', 1], ['euphonium', 'b-flat-major', -2, 'F', 2], ['bb-trumpet', 'e-major', 6, 'G', 1], ['flute', 'g-flat-major', -6, 'G', 1],
  ]) {
    const s = scale(id, key, { octaves });
    const tag = `${id} ${key}`;
    const xml = scaleMusicXML(s, { title: 'Concert B♭ scale & more' });
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    assert.equal(doc.getElementsByTagName('parsererror').length, 0, tag);
    assert.equal(doc.documentElement.nodeName, 'score-partwise');
    assert.equal(doc.getElementsByTagName('fifths')[0].textContent, String(fifths), tag);
    assert.equal(doc.getElementsByTagName('sign')[0].textContent, sign, tag);
    const notes = Array.from(doc.getElementsByTagName('note'));
    assert.equal(notes.length, octaves === 1 ? 15 : 29, tag);
    // every note of a major scale is in its key signature: no accidentals are written
    assert.equal(doc.getElementsByTagName('accidental').length, 0, tag);
    const types = notes.map(n => n.getElementsByTagName('type')[0].textContent);
    assert.ok(types.slice(0, -1).every(t => t === 'quarter'), tag);
    assert.ok(['half', 'whole'].includes(types[types.length - 1]), `${tag}: final note longer`);
    for (const m of Array.from(doc.getElementsByTagName('measure'))) {
      const total = Array.from(m.getElementsByTagName('duration')).reduce((a, e) => a + Number(e.textContent), 0);
      assert.equal(total, 4, `${tag} bar ${m.getAttribute('number')}`);
    }
    const pitches = notes.map(n => {
      const p = n.getElementsByTagName('pitch')[0];
      const alter = p.getElementsByTagName('alter')[0];
      const text = alter ? ALTER_TEXT[alter.textContent] : '';
      assert.notEqual(text, undefined, `${tag}: alter ${alter?.textContent}`);
      return parseNoteName(p.getElementsByTagName('step')[0].textContent + text + p.getElementsByTagName('octave')[0].textContent);
    });
    assert.deepEqual(pitches, s.notes.map(n => n.midi), tag);
  }
});
