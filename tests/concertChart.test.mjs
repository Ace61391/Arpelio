// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIRST_FIVE_CONCERT, concertNoteRow, concertChart, parseConcertName } from '../src/lib/concertChart.js';
import { INSTRUMENTS } from '../src/data/instruments.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';
import { scaleFor } from '../src/lib/scales.js';
import { canonicalNoteSlug } from '../src/lib/noteSlug.js';

const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const instruments = INSTRUMENTS.map(i => ({ ...i, ...data(i.id) }));
const cellOf = (row, id) => row.cells.find(c => c.id === id);

test('parseConcertName accepts the usual spellings', () => {
  for (const s of ['Bb', 'bb', 'B♭', 'b-flat', 'B flat', 10]) assert.equal(parseConcertName(s).name, 'Bb', String(s));
  assert.equal(parseConcertName('A#').pc, 10);
  assert.equal(parseConcertName('A#').name, 'A#');
  assert.equal(parseConcertName('Eb').pc, 3);
  assert.equal(parseConcertName('H'), null);
  assert.throws(() => concertNoteRow('H', instruments));
});

test('first five: default notes', () => {
  assert.deepEqual(FIRST_FIVE_CONCERT, ['Bb', 'C', 'D', 'Eb', 'F']);
});

test('concert B flat: trumpet written C, horn written F, flute/trombone B flat', () => {
  const row = concertNoteRow('Bb', instruments, { includeNonBand: true });
  assert.equal(cellOf(row, 'bb-trumpet').written, 'C4');
  assert.equal(cellOf(row, 'bb-trumpet').fingering.primary.text_notation, 'Open');
  assert.equal(cellOf(row, 'french-horn').written, 'F4');
  assert.equal(cellOf(row, 'flute').written, 'Bb4'); // spelled Bb even though the chart says A#4
  assert.equal(cellOf(row, 'flute').chartWritten, 'A#4');
  assert.equal(cellOf(row, 'flute').slug, 'b-flat-4'); // primary spelling, not the chart's a-sharp-4
  assert.equal(cellOf(row, 'flute').concertWithOctave, 'Bb4');
  assert.equal(cellOf(row, 'recorder').concertWithOctave, null); // no sounding statement for recorder
  assert.equal(cellOf(row, 'bb-trumpet').concertWithOctave, 'Bb3');
  assert.equal(cellOf(row, 'trombone').written, 'Bb2');
  assert.equal(cellOf(row, 'trombone').fingering.primary.text_notation, '1st');
  assert.equal(cellOf(row, 'euphonium').written, 'Bb2');
  assert.equal(cellOf(row, 'bb-tuba').written, 'Bb1');
  assert.equal(row.concert.spoken.plain, 'B flat');
});

test('hidden instruments and recorder are skipped unless asked', () => {
  const ids = concertNoteRow('Bb', instruments).cells.map(c => c.id);
  assert.deepEqual(ids, ['flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba']);
  assert.deepEqual(concertChart(undefined, instruments).instruments.map(i => i.id), ids);
  assert.equal(concertChart(undefined, instruments, { includeNonBand: true }).instruments[0].id, 'recorder');
  const all = concertNoteRow('Bb', instruments, { includeHidden: true });
  assert.equal(cellOf(all, 'recorder'), undefined);
  assert.equal(cellOf(all, 'clarinet').written, 'C4');
  assert.equal(cellOf(all, 'saxophone').written, 'G4'); // alto sax in Eb
});

test('first-five chart: written notes spelled from the concert spelling, each sounding the right concert note', () => {
  const chart = concertChart(FIRST_FIVE_CONCERT, instruments);
  assert.equal(chart.rows.length, 5);
  assert.equal(chart.byInstrument.length, 6);
  const fl = chart.byInstrument.find(r => r.id === 'flute').cells.map(c => c.written);
  assert.deepEqual(fl, ['Bb4', 'C5', 'D5', 'Eb5', 'F5']);
  const eu = chart.byInstrument.find(r => r.id === 'euphonium').cells.map(c => c.written);
  assert.deepEqual(eu, ['Bb2', 'C3', 'D3', 'Eb3', 'F3']);
  const tu = chart.byInstrument.find(r => r.id === 'bb-tuba').cells.map(c => c.written);
  assert.deepEqual(tu, ['Bb1', 'C2', 'D2', 'Eb2', 'F2']);
  assert.equal(chart.byInstrument.find(r => r.id === 'trombone').cells[3].slug, 'e-flat-3');
  const tp = chart.byInstrument.find(r => r.id === 'bb-trumpet').cells.map(c => c.written);
  assert.deepEqual(tp, ['C4', 'D4', 'E4', 'F4', 'G4']);
  const hn = chart.byInstrument.find(r => r.id === 'french-horn').cells.map(c => c.written);
  assert.deepEqual(hn, ['F4', 'G4', 'A4', 'Bb4', 'C5']);
  const tb = chart.byInstrument.find(r => r.id === 'trombone').cells.map(c => c.written);
  assert.deepEqual(tb, ['Bb2', 'C3', 'D3', 'Eb3', 'F3']); // chart spells Eb3 as D#3
  for (const inst of chart.byInstrument) {
    const d = instruments.find(i => i.id === inst.id);
    const off = d.instrument.concert_pitch_offset || 0;
    const midis = inst.cells.map(c => parseNoteName(c.written));
    inst.cells.forEach((c, i) => {
      assert.ok(c.fingering, `${inst.id} ${FIRST_FIVE_CONCERT[i]}`);
      assert.equal(c.fingering.note.midi, midis[i], `${inst.id}: written spelling matches the chart pitch`);
      assert.equal((((midis[i] + off) % 12) + 12) % 12, parseConcertName(FIRST_FIVE_CONCERT[i]).pc, `${inst.id}: sounds concert ${FIRST_FIVE_CONCERT[i]}`);
      assert.equal(c.slug, canonicalNoteSlug(c.fingering.note.midi, inst.id), inst.id);
    });
    // the five notes climb, as in the method books (Bb up to F, within a fifth)
    for (let i = 1; i < midis.length; i++) assert.ok(midis[i] > midis[i - 1], `${inst.id}: ascending`);
    assert.equal(midis[4] - midis[0], 7, `${inst.id}: Bb to F is a fifth`);
  }
});

test('a note not on a chart gives null written and fingering', () => {
  const fake = [{ id: 'tiny', name: 'Tiny', instrument: { concert_pitch_offset: 0, range: {} }, fingerings: data('recorder').fingerings.slice(0, 3) }];
  const row = concertNoteRow('G', fake);
  assert.equal(row.cells[0].written, null);
  assert.equal(row.cells[0].fingering, null);
  // C is charted (C4) even without a B flat to anchor on
  assert.equal(concertNoteRow('C', fake).cells[0].written, 'C4');
});

test('first-five chart and the concert B flat scale start on the same written note', () => {
  for (const inst of instruments) {
    const cell = concertNoteRow('Bb', [inst], { includeHidden: true, includeNonBand: true }).cells[0];
    const scale = scaleFor(inst.instrument, inst.fingerings, 'b-flat-major');
    assert.ok(scale, inst.id);
    assert.equal(cell.written, scale.ascending[0].written, inst.id);
  }
});
