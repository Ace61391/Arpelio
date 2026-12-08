// node --test tests/
// Rhythm-only labels and descriptions must say exactly what each level produces;
// split moves rhythm-sheet line breaks the way it does for pitched sheets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';
import {
  generateRhythmSheet, RHYTHM_LEVELS, RHYTHM_VALUES, TIME_SIGNATURES,
  rhythmValuesFor, rhythmLevelDescription, rhythmSheetTitle, phraseOf,
} from '../src/lib/sightReading.js';

/** The rhythm-value ids of one bar (see RHYTHM_VALUES). */
function valuesOfBar(bar) {
  const out = [];
  for (let i = 0; i < bar.length; i++) {
    const e = bar[i];
    if (e.rest) out.push(e.fullBar ? 'bar-rest' : { 2: 'quarter-rest', 4: 'half-rest' }[e.dur] || `rest-${e.dur}`);
    else if (e.dur === 3 && bar[i + 1]?.dur === 1 && !bar[i + 1].rest) { out.push('dotted-quarter-eighth'); i++; }
    else if (e.dur === 1 && bar[i + 1]?.dur === 1 && e.beamStart) { out.push('eighth-pair'); i++; }
    else out.push({ 2: 'quarter', 4: 'half', 6: 'dotted-half', 8: 'whole' }[e.dur] || `note-${e.dur}`);
  }
  return out;
}

const emitted = new Map(); // `${level}|${time}` -> Set of value ids
for (const time of TIME_SIGNATURES) {
  for (let level = 1; level <= 4; level++) {
    const seen = new Set();
    for (let s = 0; s < 300; s++) {
      const sheet = generateRhythmSheet({ time, rhythm: level, bars: 8, exercises: 4, seed: `L${s}` });
      for (const ex of sheet.exercises) for (const bar of ex.bars) valuesOfBar(bar).forEach(v => seen.add(v));
    }
    emitted.set(`${level}|${time}`, seen);
  }
}

test('every emitted rhythm is described, and everything described is emitted (per level and time)', () => {
  for (const time of TIME_SIGNATURES) {
    for (const l of RHYTHM_LEVELS) {
      const got = [...emitted.get(`${l.level}|${time}`)].sort();
      assert.deepEqual(got, [...l.rhythmValues[time]].sort(), `level ${l.level} ${time}`);
      assert.deepEqual(l.rhythmValues[time], rhythmValuesFor(l.level, time));
      assert.equal(l.rhythmDescription[time], rhythmLevelDescription(l.level, time));
    }
  }
});

test('rhythmLabel names exactly what its level adds (over all time signatures)', () => {
  for (const l of RHYTHM_LEVELS) {
    const added = new Set();
    for (const time of TIME_SIGNATURES) {
      const before = l.level > 1 ? new Set(rhythmValuesFor(l.level - 1, time)) : new Set();
      for (const v of rhythmValuesFor(l.level, time)) if (!before.has(v)) added.add(v === 'bar-rest' ? 'half-rest' : v);
    }
    assert.deepEqual([...added].sort(), [...l.rhythmAdds].sort(), `level ${l.level}`);
  }
  assert.deepEqual(RHYTHM_LEVELS.map(l => l.rhythmLabel), [
    'Whole, half, dotted half, quarter notes', '+ quarter and half rests', '+ eighth-note pairs', '+ dotted quarter and eighth',
  ]);
  // Music Specialist ruling (Release 3): the pitched page's labels are the same text
  assert.deepEqual(RHYTHM_LEVELS.map(l => l.label), RHYTHM_LEVELS.map(l => l.rhythmLabel));
  assert.ok(RHYTHM_VALUES.every(v => v.times.every(t => TIME_SIGNATURES.includes(t))));
});

test('descriptions read naturally', () => {
  assert.equal(rhythmLevelDescription(1, '2/4'), 'Half and quarter notes');
  assert.equal(rhythmLevelDescription(1, '3/4'), 'Dotted half, half and quarter notes');
  assert.equal(rhythmLevelDescription(1, '4/4'), 'Whole, dotted half, half and quarter notes');
  assert.equal(rhythmLevelDescription(2, '2/4'), 'Half and quarter notes; quarter and whole rests');
  assert.equal(rhythmLevelDescription(4, '4/4'), 'Whole, dotted half, half and quarter notes; quarter and half rests; eighth-note pairs; dotted quarter and eighth');
  // vocabulary: no "whole-bar", no "+" inside a description
  for (const l of RHYTHM_LEVELS) for (const t of TIME_SIGNATURES) assert.ok(!/whole-bar|[+]/.test(l.rhythmDescription[t]), l.rhythmDescription[t]);
});

test('rhythmSheetTitle', () => {
  assert.equal(rhythmSheetTitle({ rhythm: 2, time: '4/4' }), 'Rhythm Reading: Level 2, 4/4');
  assert.equal(rhythmSheetTitle({ rhythm: 2, time: '4/4', answerKey: true }), 'Rhythm Reading: Level 2, 4/4 (Answer Key)');
  assert.equal(rhythmSheetTitle({ rhythm: 9, time: '5/4' }), 'Rhythm Reading: Level 4, 4/4');
  assert.equal(rhythmSheetTitle({ rhythm: '3', time: '3/4' }), 'Rhythm Reading: Level 3, 3/4');
  assert.equal(rhythmSheetTitle(), 'Rhythm Reading: Level 1, 4/4');
});

/** Measure numbers that start a new line. */
function systemStarts(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(doc.getElementsByTagName('measure'))
    .filter(m => m.getElementsByTagName('print')[0]?.getAttribute('new-system') === 'yes')
    .map(m => Number(m.getAttribute('number')));
}

test('generateRhythmSheet: split sets a phrase as 2 + 2 bars, nothing else changes', () => {
  const o = { time: '4/4', rhythm: 3, bars: 8, exercises: 2, seed: 'SPLIT', showCounts: true };
  const plain = generateRhythmSheet(o);
  assert.deepEqual(systemStarts(plain.xml), [5, 9, 13]);
  assert.equal(generateRhythmSheet({ ...o, split: [] }).xml, plain.xml);
  // phrase 1 of exercise 1 (bars 5-8) and phrase 0 of exercise 2 (bars 9-12)
  assert.equal(phraseOf(5, 8), '0:1');
  const split = generateRhythmSheet({ ...o, split: ['0:1', '1:0'] });
  assert.deepEqual(systemStarts(split.xml), [5, 7, 9, 11, 13]);
  // only <print> elements differ: same bars, counts and notes
  const strip = x => x.replace(/<print new-system="yes"\/>/g, '');
  assert.equal(strip(split.xml), strip(plain.xml));
  assert.deepEqual(split.exercises, plain.exercises);
});
