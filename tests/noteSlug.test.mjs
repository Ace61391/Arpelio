// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  noteSlug, noteFromSlug, noteNameFromSlug, allNoteSlugs, spokenNote, enharmonicOf, transpositionInterval,
  primarySpelling, primaryWritten, canonicalNoteSlug, noteTitle, parsePitchName,
} from '../src/lib/noteSlug.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';

const IDS = ['recorder', 'flute', 'clarinet', 'saxophone', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const BASS = ['trombone', 'euphonium', 'bb-tuba'];
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const pc = m => ((m % 12) + 12) % 12;

test('noteSlug: stable lowercase slugs of a given spelling', () => {
  assert.equal(noteSlug('Bb4'), 'b-flat-4');
  assert.equal(noteSlug('F#5'), 'f-sharp-5');
  assert.equal(noteSlug('C4'), 'c-4');
  assert.equal(noteSlug('Ebb3'), 'e-double-flat-3');
  assert.equal(noteSlug('F##2'), 'f-double-sharp-2');
  assert.equal(noteNameFromSlug('b-flat-4'), 'Bb4');
  assert.equal(noteNameFromSlug('c-4'), 'C4');
  assert.equal(noteNameFromSlug('h-4'), null);
  assert.equal(noteNameFromSlug('b-flat'), null);
  assert.throws(() => noteSlug('H4'));
});

test('primarySpelling: the ruling, per written pitch class and instrument', () => {
  for (const id of IDS) {
    assert.deepEqual(primarySpelling(10, id), { primary: 'Bb', secondary: 'A#' }, id);
    assert.deepEqual(primarySpelling(3, id), { primary: 'Eb', secondary: 'D#' }, id);
    assert.deepEqual(primarySpelling(8, id), { primary: 'Ab', secondary: 'G#' }, id);
    assert.deepEqual(primarySpelling(6, id), { primary: 'F#', secondary: 'Gb' }, id);
    assert.deepEqual(primarySpelling(1, id), BASS.includes(id) ? { primary: 'Db', secondary: 'C#' } : { primary: 'C#', secondary: 'Db' }, id);
    // white keys are never Cb, B#, E#, Fb
    for (const [p, name] of [[0, 'C'], [2, 'D'], [4, 'E'], [5, 'F'], [7, 'G'], [9, 'A'], [11, 'B']]) assert.deepEqual(primarySpelling(p, id), { primary: name, secondary: null });
  }
  assert.throws(() => primarySpelling(10), /instrument id/);
});

test('canonical slugs use the primary spelling whatever the chart says', () => {
  const flute = data('flute').fingerings;
  assert.ok(flute.some(f => f.note.written === 'A#4'), 'flute charts A#4 (the case this ruling is for)');
  assert.equal(canonicalNoteSlug(70, 'flute'), 'b-flat-4');
  assert.equal(primaryWritten('A#4', 'flute'), 'Bb4');
  const r = noteFromSlug(flute, 'b-flat-4', 'flute');
  assert.equal(r.fingering.note.written, 'A#4');
  assert.equal(r.isCanonical, true);
  assert.equal(r.written, 'Bb4');
  const a = noteFromSlug(flute, 'a-sharp-4', 'flute');
  assert.equal(a.fingering, r.fingering);
  assert.equal(a.canonicalSlug, 'b-flat-4');
  assert.equal(a.isCanonical, false);
  assert.ok(allNoteSlugs(flute, 'flute').includes('b-flat-4'));
  assert.ok(!allNoteSlugs(flute, 'flute').includes('a-sharp-4'));
  // brass E flat: charts say D#, pages are e-flat
  assert.equal(noteFromSlug(data('trombone').fingerings, 'd-sharp-3', 'trombone').canonicalSlug, 'e-flat-3');
  // C#/Db split
  assert.equal(canonicalNoteSlug(61, 'bb-trumpet'), 'c-sharp-4');
  assert.equal(canonicalNoteSlug(49, 'trombone'), 'd-flat-3');
  assert.equal(noteFromSlug(data('trombone').fingerings, 'c-sharp-3', 'trombone').canonicalSlug, 'd-flat-3');
  assert.throws(() => allNoteSlugs(flute), /instrument id/);
  assert.throws(() => noteFromSlug(flute, 'b-flat-4'), /instrument id/);
});

test('data: note.midi is the written pitch, unique per chart', () => {
  for (const id of IDS) {
    const d = data(id);
    const midis = d.fingerings.map(f => f.note.midi);
    for (const f of d.fingerings) assert.equal(parseNoteName(f.note.written), f.note.midi, `${id} ${f.note.written}`);
    assert.equal(new Set(midis).size, midis.length, `${id}: two entries share a pitch`);
  }
});

test('every note of every instrument: canonical slug round-trips, every spelling resolves, no collisions', () => {
  for (const id of IDS) {
    const { fingerings } = data(id);
    const slugs = allNoteSlugs(fingerings, id);
    assert.equal(slugs.length, fingerings.length, `${id}: slug collision`);
    assert.equal(new Set(slugs).size, slugs.length, `${id}: duplicate slugs`);
    fingerings.forEach((f, i) => {
      const slug = canonicalNoteSlug(f.note.midi, id);
      assert.equal(slugs[i], slug, `${id}: chart order`);
      assert.match(slug, /^[a-g](-(sharp|flat))?-\d$/);
      // the primary spelling is natural, or Bb Eb Ab F# and C#/Db
      const name = primaryWritten(f.note.midi, id).replace(/\d+$/, '');
      assert.ok(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Bb', 'Eb', 'Ab', 'F#', BASS.includes(id) ? 'Db' : 'C#'].includes(name), `${id} ${name}`);
      const hit = noteFromSlug(fingerings, slug, id);
      assert.equal(hit.fingering, f, `${id} ${slug}`);
      assert.equal(hit.canonicalSlug, slug);
      assert.equal(hit.isCanonical, true);
      // the chart's own spelling and the enharmonic both resolve to the same entry
      for (const other of [f.note.written, enharmonicOf(f.note.written), enharmonicOf(primaryWritten(f.note.midi, id))].filter(Boolean)) {
        const e = noteFromSlug(fingerings, noteSlug(other), id);
        assert.equal(e.fingering, f, `${id} ${other}`);
        assert.equal(e.canonicalSlug, slug);
        assert.equal(e.isCanonical, noteSlug(other) === slug, `${id} ${other}`);
      }
    });
    assert.equal(noteFromSlug(fingerings, 'c-9', id), null);
  }
});

test('noteTitle: symbols with the other name in brackets, plain primary', () => {
  assert.deepEqual(noteTitle(70, 'flute'), { primary: 'Bb4', secondary: 'A#4', symbol: 'B♭ (A♯)', symbolWithOctave: 'B♭4 (A♯4)', plain: 'B flat', plainWithOctave: 'B flat 4' });
  assert.equal(noteTitle(60, 'flute').symbol, 'C');
  assert.equal(noteTitle(61, 'trombone').symbolWithOctave, 'D♭4 (C♯4)');
  assert.equal(noteTitle(66, 'bb-trumpet').symbol, 'F♯ (G♭)');
});

test('parsePitchName accepts any case and spelling', () => {
  for (const s of ['Bb', 'bb', 'B♭', 'b-flat', 'B flat', 'b-flat-major']) assert.equal(parsePitchName(s).name, 'Bb', s);
  assert.equal(parsePitchName('a#').name, 'A#');
  assert.equal(parsePitchName('A#').pc, 10);
  assert.equal(parsePitchName('H'), null);
});

test('spokenNote and enharmonics', () => {
  const b = spokenNote('Bb4');
  assert.equal(b.letter, 'B');
  assert.equal(b.accidentalWord, 'flat');
  assert.equal(b.octave, 4);
  assert.equal(b.plain, 'B flat');
  assert.equal(b.symbol, 'B♭');
  assert.equal(b.enharmonic.plain, 'A sharp');
  assert.equal(spokenNote('C4').enharmonic, null);
  assert.equal(spokenNote('Eb').octave, null);
  assert.equal(enharmonicOf('B#3'), 'C4');
  assert.equal(enharmonicOf('Cb5'), 'B4');
  assert.equal(enharmonicOf('E##4'), 'F#4');
  assert.equal(enharmonicOf('Db4'), 'C#4');
  for (const p of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) assert.equal(pc(parseNoteName(primaryWritten(60 + p, 'flute'))), p);
});

test('transposition intervals', () => {
  assert.equal(transpositionInterval(0), null);
  assert.equal(transpositionInterval(-2).phrase, 'a major second lower');
  assert.equal(transpositionInterval(-7).phrase, 'a perfect fifth lower');
  assert.equal(transpositionInterval(-9).phrase, 'a major sixth lower');
});
