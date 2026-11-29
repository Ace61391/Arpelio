// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { generateSheet, presetsFor, chooseKey, spell, TIME_SIGNATURES } from '../src/lib/sightReading.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';

const IDS = ['recorder', 'flute', 'clarinet', 'saxophone', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));

function chartOf(id) {
  const d = data(id);
  const chart = d.fingerings.map(f => ({
    midi: parseNoteName(f.note.written),
    concert: parseNoteName(f.note.concert),
    beginner: Boolean(f.pedagogy?.beginner_note),
  }));
  const r = d.instrument.range;
  return { d, chart, range: { low: parseNoteName(r.beginner_low.written), high: parseNoteName(r.beginner_high.written) } };
}

function checkSheet(sheet, o, label) {
  const notes = [...new Set(o.notes)].sort((a, b) => a - b);
  const leap = o.leap;
  sheet.exercises.forEach((ex, xi) => {
    const tag = `${label} ex${xi + 1}`;
    for (const bar of ex.bars) assert.equal(bar.reduce((a, e) => a + e.dur, 0), sheet.barLen, `${tag}: bar length`);
    const evs = ex.bars.flat();
    assert.equal(evs[0].rest, false, `${tag}: starts with a note`);
    const last = evs[evs.length - 1];
    assert.equal(last.rest, false, `${tag}: ends with a note`);
    assert.equal(last.midi, sheet.home, `${tag}: ends on the home note`);
    assert.ok(last.dur >= 4, `${tag}: ends on a long note`);
    for (let i = 1; i < evs.length; i++) assert.ok(!(evs[i].rest && evs[i - 1].rest), `${tag}: two rests in a row`);
    const pitched = evs.filter(e => !e.rest);
    for (const e of pitched) assert.ok(notes.includes(e.midi), `${tag}: only known notes (${e.midi})`);
    for (let i = 1; i < pitched.length; i++) {
      const move = Math.abs(notes.indexOf(pitched[i].midi) - notes.indexOf(pitched[i - 1].midi));
      assert.ok(move <= leap, `${tag}: leap ${move} > ${leap}`);
    }
    if (o.rhythm < 2) assert.ok(evs.every(e => !e.rest), `${tag}: no rests at level 1`);
    if (o.rhythm < 3) assert.ok(evs.every(e => e.dur >= 2), `${tag}: no eighths below level 3`);
    if (o.rhythm < 4) assert.ok(evs.every(e => e.dur !== 3), `${tag}: no dotted quarters below level 4`);
    if (sheet.barLen === 8) {
      for (const e of evs) if (e.dur === 4) assert.ok((e.start % 8) % 4 === 0, `${tag}: half note off beats 1/3`);
    }
    if (pitched.length >= notes.length * 2 && notes.length > 1) {
      assert.equal(new Set(pitched.map(e => e.midi)).size, notes.length, `${tag}: every known note practised`);
    }
  });
  const doc = new DOMParser().parseFromString(sheet.xml, 'application/xml');
  assert.equal(doc.getElementsByTagName('parsererror').length, 0, `${label}: XML parses`);
  assert.equal(doc.getElementsByTagName('measure').length, o.bars * o.exercises, `${label}: measure count`);
}

test('every instrument, preset and setting gives a valid, playable sheet', () => {
  let sheets = 0;
  for (const id of IDS) {
    const { d, chart, range } = chartOf(id);
    const playable = new Set(chart.map(c => c.midi));
    const presets = presetsFor(id, chart, range);
    assert.ok(presets.length >= 2, `${id}: presets`);
    for (const p of presets) {
      for (const p2 of p.notes) assert.ok(playable.has(p2), `${id} ${p.id}: preset note in chart`);
      for (const time of TIME_SIGNATURES) for (const rhythm of [1, 2, 3, 4]) for (const leap of [1, 2, 4]) for (const seed of ['AAAAA', 'K7Q2M']) {
        const o = { notes: p.notes, time, bars: 8, exercises: 2, rhythm, leap, seed, clef: d.instrument.clef };
        checkSheet(generateSheet(o), o, `${id}/${p.id}/${time}/r${rhythm}/l${leap}/${seed}`);
        sheets++;
      }
    }
  }
  assert.ok(sheets > 1000);
});

test('the same code and settings always give the same sheet', () => {
  const o = { notes: [67, 69, 71], time: '4/4', bars: 8, exercises: 3, rhythm: 3, leap: 2, seed: 'Q4ZP8' };
  assert.equal(generateSheet(o).xml, generateSheet(o).xml);
  assert.notEqual(generateSheet(o).xml, generateSheet({ ...o, seed: 'Q4ZP9' }).xml);
});

test('key signature only when the notes need one', () => {
  assert.equal(chooseKey([67, 69, 71], 67), 0);                 // B A G: no sharps to read
  assert.equal(chooseKey([60, 62, 64, 65, 67], 60), 0);         // trumpet first five
  assert.equal(chooseKey([70, 72, 74, 75, 77], 70), -2);        // flute concert B♭ C D E♭ F
  assert.equal(chooseKey([65, 67, 69, 70, 72], 65), -1);        // horn F G A B♭ C
  assert.equal(chooseKey([67, 69, 71, 72, 74, 76, 78, 79], 67), 1); // G scale
  assert.deepEqual(spell(70, -2), { step: 'B', alter: -1, octave: 4 });
  assert.deepEqual(spell(66, 0), { step: 'F', alter: 1, octave: 4 });
});

test('accidentals follow the bar: a natural cancels a sharp in the same bar', () => {
  const o = { notes: [65, 66, 67], time: '4/4', bars: 16, exercises: 1, rhythm: 1, leap: 2, seed: 'ACCID' };
  const sheet = generateSheet(o);
  assert.equal(sheet.fifths, 0);
  for (const m of sheet.xml.match(/<measure[\s\S]*?<\/measure>/g)) {
    const notes = [...m.matchAll(/<step>F<\/step>(<alter>1<\/alter>)?<octave>4<\/octave><\/pitch><duration>\d<\/duration><type>\w+<\/type>(?:<dot\/>)*(<accidental>(\w+)<\/accidental>)?/g)];
    let state = 0;
    for (const n of notes) {
      const alter = n[1] ? 1 : 0;
      const shown = n[3];
      if (alter !== state) assert.equal(shown, alter ? 'sharp' : 'natural');
      else assert.equal(shown, undefined);
      state = alter;
    }
  }
});

test('band presets start on concert B♭ for every transposing instrument', () => {
  for (const id of IDS.filter(i => i !== 'recorder')) {
    const { chart, range } = chartOf(id);
    const first5 = presetsFor(id, chart, range).find(p => p.id === 'first5');
    assert.ok(first5, `${id}: first five`);
    const concert = new Map(chart.map(c => [c.midi, c.concert]));
    assert.deepEqual(first5.notes.map(m => ((concert.get(m) % 12) + 12) % 12), [10, 0, 2, 3, 5], id);
  }
});
