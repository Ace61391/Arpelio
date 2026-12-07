// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { printableTips, tipTopics, tipSentences, NOT_PRINTED } from '../src/lib/tips.js';
import { INSTRUMENTS } from '../src/data/instruments.js';

const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const entry = (id, written) => data(id).fingerings.find(f => f.note.written === written);

test('one forbidden example of each topic is dropped', () => {
  const examples = {
    'harmonic-partial': ['Fourth partial of open series.', 'Bb2 is the fundamental of 1st position (partial 2).', 'Fingering follows the harmonic series.'],
    intonation: ['Very sharp without 3rd valve slide extension', 'Tuning note A=440Hz.', 'Good for checking intonation.', '5th position is the in-tune alternate.',
      '7th partial is flat, so 3rd position is played short.', 'Students often forget to extend slide', 'Alt fingering (3) is slightly sharper but useful in fast passages.'],
    'embouchure-air': ['Requires firm embouchure and fast air.', 'Same fingering as E4, overblown.', 'Take a deep breath.', 'Keep the lips relaxed.'],
    'difficulty-level': ['Common beginner note.', 'This is easier on English recorders than German F#.', 'Difficult to produce.', 'Very high register — advanced players only.',
      'Often taught as the very first note.', 'Typical upper limit for grade 8 players.', 'Part of first five notes: C, D, E, F, G.'],
  };
  assert.deepEqual(Object.keys(examples).sort(), NOT_PRINTED.map(t => t.id).sort(), 'one example list per topic');
  for (const [topic, list] of Object.entries(examples)) {
    for (const s of list) {
      assert.ok(tipTopics(s).includes(topic), `${topic}: ${s}`);
      const r = printableTips({ pedagogy: { practice_tips: [s], common_errors: [s] } });
      assert.deepEqual(r.tips, [], s);
      assert.deepEqual(r.errors, [], s);
      assert.equal(r.dropped.length, 2);
    }
  }
});

test('recorder "partially uncover" is fingering, not a harmonic partial', () => {
  const f = entry('recorder', 'C#4');
  const r = printableTips(f);
  assert.deepEqual(tipTopics('On single-hole models, partially uncover hole 7.'), []);
  assert.deepEqual(tipTopics('Keep the hole partially covered.'), []);
  assert.ok(r.tips.join(' ').includes('partially uncover hole 7'));
  assert.ok(!r.dropped.some(d => d.topics.includes('harmonic-partial')));
  // 'Air leaks from poorly covered holes' is about covering holes, not air advice
  assert.deepEqual(printableTips(entry('recorder', 'C4')).errors, ['Air leaks from poorly covered holes']);
});

test('harmless tips survive unchanged; mixed tips keep their other sentences verbatim', () => {
  const harmless = 'Thumb stays down on the B natural key — it comes off the Bb lever, not off the flute. The thumb only lifts entirely for C and C#.';
  assert.deepEqual(printableTips({ pedagogy: { practice_tips: [harmless] } }).tips, [harmless]);
  // note names with sharp/flat are not intonation
  assert.deepEqual(tipTopics('Same as F sharp but with the B flat key.'), []);
  const r = printableTips(entry('flute', 'D4')); // 'One of the first notes many students learn. Keep D# key up.'
  assert.deepEqual(r.tips, ['Keep D# key up.']);
  assert.deepEqual(r.errors, ['D# key should NOT be held for this note']);
  assert.deepEqual(r.dropped, [{ field: 'practice_tips', index: 0, sentence: 'One of the first notes many students learn.', topics: ['difficulty-level'] }]);
  // a pedagogy block works as well as a chart entry; missing data gives empty lists
  assert.deepEqual(printableTips(entry('flute', 'D4').pedagogy), r);
  assert.deepEqual(printableTips(undefined), { tips: [], errors: [], dropped: [] });
});

test('sentences are split, never rewritten', () => {
  assert.deepEqual(tipSentences('A=440. Often the second note taught after G or B.'), ['A=440.', 'Often the second note taught after G or B.']);
  assert.deepEqual(tipSentences("'High C' — eighth partial."), ["'High C' — eighth partial."]);
  for (const inst of INSTRUMENTS.filter(i => !i.hidden)) {
    for (const f of data(inst.id).fingerings) {
      const r = printableTips(f);
      const source = [...(f.pedagogy?.practice_tips || []), ...(f.pedagogy?.common_errors || [])].join(' ');
      for (const kept of [...r.tips, ...r.errors]) for (const s of tipSentences(kept)) assert.ok(source.includes(s), `${inst.id}: ${s}`);
      for (const kept of [...r.tips, ...r.errors]) assert.deepEqual(tipTopics(kept), [], `${inst.id}: ${kept}`);
    }
  }
});
