// node --test tests/
// Playback without sound: scheduleSheet is the pure plan; playSheet runs against a fake
// AudioContext (tests/fake-audio.mjs) that logs every node and parameter change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installFakeAudio } from './fake-audio.mjs';
import { playSheet, scheduleSheet } from '../src/lib/playback.js';
import { generateSheet, generateRhythmSheet } from '../src/lib/sightReading.js';

const sha = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
const PITCHED = [
  [{ notes: [60, 62, 64, 65, 67], time: '4/4', bars: 8, exercises: 3, rhythm: 4, seed: 'K7Q2M' }, 4, 96],
  [{ notes: [58, 60, 62, 63, 65], time: '3/4', bars: 6, exercises: 2, rhythm: 3, seed: 'ABCDE' }, 3, 72],
  [{ notes: [67, 69, 71], time: '2/4', bars: 4, exercises: 1, rhythm: 2, seed: 'BAG22' }, 2, 120],
];
// Audio call logs of the pre-Release-3 playback.js (commit 9225286) for these sheets,
// recorded with the same fake: pitched playback must not change.
const BEFORE = ['5f5b1571621e265b', 'aab829a56ce43b83', '8408d258d8d92be9'];

test('pitched playback: exactly the same audio calls as before', () => {
  PITCHED.forEach(([o, beats, tempo], i) => {
    const log = installFakeAudio();
    const stop = playSheet({ exercises: generateSheet(o).exercises, beats, tempo, concertOf: m => m - 2 });
    stop();
    assert.equal(sha(JSON.stringify(log)), BEFORE[i], o.seed);
    assert.ok(!log.some(e => e.includes(900) || e.includes('noise0')), 'no woodblock in pitched playback');
  });
});

test('scheduleSheet: pitched sheets get count-in and tones only, no beat clicks', () => {
  const sheet = generateSheet(PITCHED[0][0]);
  const plan = scheduleSheet({ exercises: sheet.exercises, beats: 4, tempo: 120 });
  const kinds = new Set(plan.events.map(e => e.kind));
  assert.deepEqual([...kinds].sort(), ['count', 'tone']);
  assert.ok(plan.events.every(e => e.kind !== 'tone' || Number.isFinite(e.midi)));
});

test('rhythm sheets: woodblock for every note, beat clicks under it, no NaN', () => {
  const sheet = generateRhythmSheet({ time: '3/4', bars: 4, exercises: 2, rhythm: 4, seed: 'RHY01' });
  const tempo = 90, beat = 60 / tempo;
  const plan = scheduleSheet({ exercises: sheet.exercises, beats: 3, tempo });
  const notes = sheet.exercises.flatMap(ex => ex.bars.flat()).filter(e => !e.rest);
  const wood = plan.events.filter(e => e.kind === 'woodblock');
  assert.equal(wood.length, notes.length);
  assert.ok(!plan.events.some(e => e.kind === 'tone'));
  assert.deepEqual(wood.map(e => e.index), notes.map((_, i) => i), 'onNote indexes in engraving order');
  // count-in: 3 clicks per exercise; then one soft beat click per beat of every bar
  assert.equal(plan.events.filter(e => e.kind === 'count').length, 2 * 3);
  const beats = plan.events.filter(e => e.kind === 'beat');
  assert.equal(beats.length, 2 * 4 * 3);
  // exercise 1 starts after its count-in; beats are evenly spaced
  assert.ok(Math.abs(beats[0].at - 3 * beat) < 1e-9);
  assert.ok(Math.abs(beats[1].at - beats[0].at - beat) < 1e-9);
  assert.ok(Math.abs(wood[0].at - 3 * beat) < 1e-9, 'first note on the first beat');
  // a half note and a quarter + quarter rest now differ: the beat under the rest still clicks
  assert.ok(plan.events.every(e => Number.isFinite(e.at)));
  // beatClick can be turned off; voice 'woodblock' also works for pitched sheets
  assert.equal(scheduleSheet({ exercises: sheet.exercises, beats: 3, tempo, beatClick: false }).events.filter(e => e.kind === 'beat').length, 0);
  const pitched = generateSheet(PITCHED[2][0]);
  const asWood = scheduleSheet({ exercises: pitched.exercises, beats: 2, tempo: 100, voice: 'woodblock' });
  assert.ok(asWood.events.some(e => e.kind === 'woodblock') && !asWood.events.some(e => e.kind === 'tone'));
  // cues: -1 at each count-in, then each note index at its start
  assert.deepEqual(plan.cues.filter(c => c[1] === -1).length, 2);
});

test('playSheet on a rhythm sheet builds the woodblock and beat voices with finite values', () => {
  const sheet = generateRhythmSheet({ time: '4/4', bars: 2, exercises: 1, rhythm: 3, seed: 'RHY02' });
  const log = installFakeAudio();
  playSheet({ exercises: sheet.exercises, beats: 4, tempo: 100 })();
  const numbers = log.flat().filter(v => typeof v === 'number');
  assert.ok(numbers.every(Number.isFinite), 'no NaN frequency or time');
  assert.ok(log.some(e => e[1] === 'frequency' && e[3] === 900), 'woodblock sine at 900 Hz');
  assert.ok(log.some(e => e[0].startsWith('noise') && e[1] === 'start'), 'noise burst');
  assert.ok(log.some(e => e[1] === 'frequency' && e[3] === 2400), 'soft beat tick');
  assert.ok(log.some(e => e[1] === 'type' && e[2] === 'square'), 'count-in click unchanged');
});
