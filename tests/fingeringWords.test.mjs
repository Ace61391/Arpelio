// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fingeringSentence, fingeringLabel, fingeringParts, alternateWords, instrumentNoun, listWords, fluteBflatName, fingeringPageNote } from '../src/lib/fingeringWords.js';
import { spokenTitle, otherOctaves, noteSlug, noteAliasRedirects } from '../src/lib/noteSlug.js';
const otherSpellingRedirects = id => noteAliasRedirects(data(id).fingerings, id);
import { availableScales, scaleFor, scaleSummary } from '../src/lib/scales.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';

const VISIBLE = ['recorder', 'flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const VALVED = ['bb-trumpet', 'french-horn', 'euphonium', 'bb-tuba'];
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const entry = (id, written) => data(id).fingerings.find(f => f.note.midi === parseNoteName(written));
const allFingerings = id => data(id).fingerings.flatMap(f => [
  { note: f.note.written, which: 'primary', fg: f.primary },
  ...f.alternates.map((a, i) => ({ note: f.note.written, which: `alternate ${i + 1}`, fg: a })),
]);
const sameSet = (a, b, msg) => assert.deepEqual([...a].sort(), [...b].sort(), msg);

// ------------------------------------------------ reverse readings, written independently of the library

const numbersIn = s => {
  // '1, 2 and 3' -> [1, 2, 3]; '1 to 5' -> [1..5]
  const m = /^(\d) to (\d)$/.exec(s.trim());
  if (m) return Array.from({ length: Number(m[2]) - Number(m[1]) + 1 }, (_, i) => Number(m[1]) + i);
  return s.split(/,\s*|\s+and\s+/).map(x => Number(x.trim()));
};

function readValves(sentence) {
  if (sentence === 'Open: no valves pressed.') return [];
  const m = /^Press valves? ([\d, and]+)\.$/.exec(sentence);
  assert.ok(m, sentence);
  return numbersIn(m[1]).map(n => `valve-${n}`);
}

function readSlide(sentence) {
  const m = /^Play in (♯?)(\d)(st|nd|rd|th) position(?:: the slide a little further in than (\d)(?:st|nd|rd|th) position)?\.$/.exec(sentence);
  assert.ok(m, sentence);
  const raised = m[1] === '♯';
  assert.equal(Boolean(m[4]), raised, sentence); // the "further in" clause exactly on ♯ positions
  if (raised) assert.equal(m[4], m[2], sentence);
  return { elements: [`pos-${m[2]}`], raised, text: `${m[1]}${m[2]}${m[3]}` };
}

const REC_HOLE = [null, 'L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'R4'];
function readRecorder(sentence) {
  const out = [];
  if (/^Cover the thumb hole\b/.test(sentence)) out.push('thumb');
  if (/^Pinch the thumb hole \(leave a small gap open\)/.test(sentence)) out.push('thumb-half');
  if (!out.length) assert.match(sentence, /; leave the thumb hole open\.$/);
  const list = String.raw`(\d(?: to \d|(?:, \d)*(?: and \d)?))`;
  const full = new RegExp(String.raw`[Cc]over (?:the thumb hole and )?holes? ` + list).exec(sentence);
  if (full) for (const n of numbersIn(full[1])) out.push(REC_HOLE[n]);
  for (const m of sentence.matchAll(/cover only one of the two small holes at hole (\d)/g)) out.push(`${REC_HOLE[Number(m[1])]}-half`);
  if (/close the bottom end of the recorder/.test(sentence)) out.push('bell');
  return out;
}

const FINGER = { index: 1, middle: 2, ring: 3 };
function readFluteHand(text, side) {
  const out = [];
  if (text === 'no keys pressed') return out;
  let t = text;
  if (/thumb on the B♭ thumb key/.test(t)) { out.push('Bb'); t = t.replace('thumb on the B♭ thumb key', ''); }
  else if (/\bthumb\b/.test(t)) out.push('thumb');
  const keys = [
    ['G#', /little finger on the G♯ key/], ['Bb-lever', /the B♭ side lever/], ['D-trill', /the D trill key/],
    ['D#-trill', /the D♯ trill key/], ['Eb', /little finger on the E♭ key/],
    [['C#', 'C', 'B'], /little finger on the low B key/], [['C#', 'C'], /little finger on the low C key/], [['C#'], /little finger on the C♯ key/],
  ];
  for (const [name, re] of keys) {
    if (re.test(t)) { out.push(...[name].flat()); t = t.replace(re, ''); }
  }
  assert.ok(!/little finger on/.test(t), `unread little-finger key in "${text}"`);
  for (const [w, n] of Object.entries(FINGER)) if (new RegExp(`\\b${w}\\b`).test(t)) out.push(`${side}${n}`);
  return out;
}
function readFlute(sentence) {
  const m = /^Left hand: (.*?)\. Right hand: (.*?)\.$/.exec(sentence);
  assert.ok(m, sentence);
  return [...readFluteHand(m[1], 'L'), ...readFluteHand(m[2], 'R')];
}

// ------------------------------------------------ sweeps

test('every element id in the seven visible charts is handled, and a sentence is non-empty', () => {
  for (const id of VISIBLE) {
    for (const { note, which, fg } of allFingerings(id)) {
      const s = fingeringSentence(id, fg);
      assert.ok(typeof s === 'string' && s.length > 8 && s.endsWith('.'), `${id} ${note} ${which}`);
      const l = fingeringLabel(id, fg, note);
      assert.ok(l.length > 10);
      // labels are spoken: words, never ♯ / ♭
      assert.ok(!/[♯♭#]/.test(l), l);
      // wording the Music Specialist ruled out
      assert.ok(!/half open|bell end|raised|Slide in/.test(s + l), s + ' / ' + l);
      // nothing from the data's free text: changing it changes nothing
      const other = { ...fg, description: 'ZZZ', tips: ['ZZZ'], use_case: 'ZZZ' };
      assert.equal(fingeringSentence(id, other), s);
      assert.equal(fingeringLabel(id, other, note), l);
    }
  }
});

test('an unknown element throws instead of being dropped', () => {
  assert.throws(() => fingeringSentence('bb-trumpet', { elements: ['valve-4'] }), /Unknown/);
  assert.throws(() => fingeringSentence('french-horn', { elements: ['thumb'] }), /Unknown/);
  assert.throws(() => fingeringSentence('euphonium', { elements: ['valve-1', 'valve-1'] }));
  assert.throws(() => fingeringSentence('trombone', { elements: ['pos-8'], text_notation: '8th' }), /Unknown/);
  assert.throws(() => fingeringSentence('trombone', { elements: ['pos-2'], text_notation: '3rd' }), /does not match/);
  assert.throws(() => fingeringSentence('trombone', { elements: ['pos-2', 'pos-3'] }));
  assert.throws(() => fingeringSentence('recorder', { elements: ['thumb', 'L5'] }), /Unknown/);
  assert.throws(() => fingeringSentence('recorder', { elements: ['thumb', 'thumb-half'] }));
  assert.throws(() => fingeringSentence('recorder', { elements: ['R3', 'R3-half'] }));
  assert.throws(() => fingeringSentence('flute', { elements: ['thumb', 'R4'] }), /Unknown/);
  assert.throws(() => fingeringSentence('flute', { elements: ['thumb', 'Bb'] }));
  assert.throws(() => fingeringSentence('flute', { elements: ['thumb', 'C'] }), /foot keys/); // C without C♯
  assert.throws(() => fingeringSentence('clarinet', { elements: [] }), /No fingering words/);
});

test('valves: the valve numbers read back out of the sentence are the pressed elements', () => {
  for (const id of VALVED) {
    for (const { note, which, fg } of allFingerings(id)) {
      const s = fingeringSentence(id, fg);
      sameSet(readValves(s), fg.elements, `${id} ${note} ${which}: ${s}`);
      // and the label
      const l = fingeringLabel(id, fg, note);
      const nums = (/valves? ([\d, and]+)$/.exec(l)?.[1]);
      sameSet(nums ? numbersIn(nums).map(n => `valve-${n}`) : [], fg.elements, l);
    }
  }
  assert.equal(fingeringSentence('bb-trumpet', entry('bb-trumpet', 'C#4').primary), 'Press valves 1, 2 and 3.');
  assert.equal(fingeringSentence('bb-trumpet', entry('bb-trumpet', 'C4')), 'Open: no valves pressed.');
  assert.equal(fingeringSentence('french-horn', entry('french-horn', 'F4').primary), 'Press valve 1.');
  assert.equal(fingeringSentence('bb-tuba', entry('bb-tuba', 'F1').primary), 'Press valves 1 and 3.');
  assert.equal(fingeringLabel('bb-trumpet', entry('bb-trumpet', 'C#4').primary, 'C♯4'), 'Trumpet C sharp 4 fingering: valves 1, 2 and 3');
  assert.equal(fingeringLabel('bb-trumpet', entry('bb-trumpet', 'C#4').primary, 'C#4'), 'Trumpet C sharp 4 fingering: valves 1, 2 and 3');
  assert.equal(fingeringLabel('bb-trumpet', entry('bb-trumpet', 'C#4')), 'Trumpet C sharp 4 fingering: valves 1, 2 and 3');
  assert.equal(fingeringLabel('euphonium', entry('euphonium', 'Bb2')), 'Euphonium B flat 2 fingering: open, no valves pressed');
  assert.equal(fingeringLabel('french-horn', entry('french-horn', 'E3').primary, 'E3'), 'French horn E3 fingering: valves 1 and 2');
});

test('trombone: the position read back out of the sentence is the element, ♯ exactly when the text says ♯', () => {
  for (const { note, which, fg } of allFingerings('trombone')) {
    const s = fingeringSentence('trombone', fg);
    const r = readSlide(s);
    sameSet(r.elements, fg.elements, `${note} ${which}`);
    assert.equal(r.raised, fg.text_notation.startsWith('♯'), `${note} ${which}: ${s}`);
    assert.equal(r.text, fg.text_notation);
  }
  assert.equal(fingeringSentence('trombone', entry('trombone', 'G2').primary), 'Play in 4th position.');
  assert.equal(fingeringSentence('trombone', entry('trombone', 'G4').primary), 'Play in ♯2nd position: the slide a little further in than 2nd position.');
  assert.equal(fingeringSentence('trombone', entry('trombone', 'F#4').primary), 'Play in ♯3rd position: the slide a little further in than 3rd position.');
  assert.equal(fingeringLabel('trombone', entry('trombone', 'F3').primary, 'F3'), 'Trombone F3 slide position: 1st');
  assert.equal(fingeringLabel('trombone', entry('trombone', 'G4').primary, 'G4'), 'Trombone G4 slide position: sharp 2nd, slightly in from 2nd');
  assert.equal(fingeringLabel('trombone', entry('trombone', 'F#4')), 'Trombone F sharp 4 slide position: sharp 3rd, slightly in from 3rd');
  assert.equal(fingeringLabel('trombone', entry('trombone', 'F3').alternates[0], 'F3', { alternate: true }), 'Trombone F3 alternate slide position: 6th');
});

test('recorder: the holes read back out of the sentence are the pressed elements', () => {
  for (const { note, which, fg } of allFingerings('recorder')) {
    const s = fingeringSentence('recorder', fg);
    sameSet(readRecorder(s), fg.elements, `${note} ${which}: ${s}`);
  }
});

test('recorder: hand-checked sentences and labels across the range', () => {
  // element ids: thumb = thumb hole (back), L1-L3 = holes 1-3, R1-R4 = holes 4-7,
  // R3-half / R4-half = one of the two small holes at hole 6 / 7, bell = bottom end closed.
  const table = [
    ['C4', 'Cover the thumb hole and holes 1 to 7.'],
    ['C#4', 'Cover the thumb hole and holes 1 to 6, and cover only one of the two small holes at hole 7.'],
    ['D#4', 'Cover the thumb hole and holes 1 to 5, and cover only one of the two small holes at hole 6.'],
    ['F4', 'Cover the thumb hole and holes 1, 2, 3, 4, 6 and 7.'],
    ['G4', 'Cover the thumb hole and holes 1, 2 and 3.'],
    ['G#4', 'Cover the thumb hole and holes 1, 2, 4 and 5, and cover only one of the two small holes at hole 6.'],
    ['B4', 'Cover the thumb hole and hole 1.'],
    ['C#5', 'Cover holes 1 and 2; leave the thumb hole open.'],
    ['D5', 'Cover hole 2; leave the thumb hole open.'],
    ['E5', 'Pinch the thumb hole (leave a small gap open) and cover holes 1 to 5.'],
    ['G5', 'Pinch the thumb hole (leave a small gap open) and cover holes 1, 2 and 3.'],
    ['C#6', 'Pinch the thumb hole (leave a small gap open), cover holes 1, 3, 4 and 6, and close the bottom end of the recorder.'],
  ];
  for (const [n, want] of table) assert.equal(fingeringSentence('recorder', entry('recorder', n).primary), want, n);
  assert.equal(fingeringLabel('recorder', entry('recorder', 'B4').primary, 'B4'), 'Soprano recorder B4 fingering: thumb hole and hole 1 covered');
  assert.equal(fingeringLabel('recorder', entry('recorder', 'D5').primary, 'D5'), 'Soprano recorder D5 fingering: hole 2 covered, thumb hole open');
  assert.equal(fingeringLabel('recorder', entry('recorder', 'E5').primary, 'E5'), 'Soprano recorder E5 fingering: thumb hole pinched, small gap open, holes 1 to 5 covered');
  assert.equal(fingeringLabel('recorder', entry('recorder', 'C#4').primary, 'C♯4'), 'Soprano recorder C sharp 4 fingering: thumb hole and holes 1 to 6 covered, one of the two small holes at hole 7 covered');
  assert.equal(fingeringLabel('recorder', entry('recorder', 'C#6')), 'Soprano recorder C sharp 6 fingering: thumb hole pinched, small gap open, holes 1, 3, 4 and 6 covered, bottom end closed');
  const c6 = entry('recorder', 'C6').alternates[0];
  assert.equal(fingeringSentence('recorder', c6), 'Pinch the thumb hole (leave a small gap open), cover holes 1 to 5 and close the bottom end of the recorder.');
  assert.deepEqual(fingeringParts('recorder', c6), { kind: 'holes', thumb: 'half', holes: [1, 2, 3, 4, 5], halfHoles: [], bell: true });
});

test('flute: the keys read back out of the sentence are the pressed elements', () => {
  for (const { note, which, fg } of allFingerings('flute')) {
    const s = fingeringSentence('flute', fg);
    sameSet(readFlute(s), fg.elements, `${note} ${which}: ${s}`);
  }
});

test('flute: hand-checked sentences across the range', () => {
  const table = [
    ['B3', 'Left hand: thumb, index, middle and ring fingers. Right hand: index, middle and ring fingers, and little finger on the low B key.'],
    ['C4', 'Left hand: thumb, index, middle and ring fingers. Right hand: index, middle and ring fingers, and little finger on the low C key.'],
    ['C#4', 'Left hand: thumb, index, middle and ring fingers. Right hand: index, middle and ring fingers, and little finger on the C♯ key.'],
    ['D4', 'Left hand: thumb, index, middle and ring fingers. Right hand: index, middle and ring fingers.'],
    ['F4', 'Left hand: thumb, index, middle and ring fingers. Right hand: index finger and little finger on the E♭ key.'],
    ['G#4', 'Left hand: thumb, index, middle and ring fingers, and little finger on the G♯ key. Right hand: little finger on the E♭ key.'],
    ['Bb4', 'Left hand: thumb and index finger. Right hand: index finger and little finger on the E♭ key.'],
    ['C5', 'Left hand: index finger. Right hand: little finger on the E♭ key.'],
    ['C#5', 'Left hand: no keys pressed. Right hand: little finger on the E♭ key.'],
    ['D5', 'Left hand: thumb, middle and ring fingers. Right hand: index, middle and ring fingers.'],
    ['A6', 'Left hand: thumb and middle finger. Right hand: index finger and little finger on the E♭ key.'],
    ['Bb6', 'Left hand: thumb. Right hand: index finger and the D trill key.'],
    ['B6', 'Left hand: thumb, index and ring fingers. Right hand: the D♯ trill key.'],
    ['C7', 'Left hand: index, middle and ring fingers, and little finger on the G♯ key. Right hand: index finger.'],
  ];
  for (const [n, want] of table) assert.equal(fingeringSentence('flute', entry('flute', n).primary), want, n);
  const [thumbBb, lever] = entry('flute', 'Bb4').alternates;
  assert.equal(fingeringSentence('flute', thumbBb), 'Left hand: index finger, with the thumb on the B♭ thumb key. Right hand: little finger on the E♭ key.');
  assert.equal(fingeringSentence('flute', lever), 'Left hand: thumb and index finger. Right hand: the B♭ side lever and little finger on the E♭ key.');
  assert.equal(fingeringLabel('flute', entry('flute', 'Bb4').primary, 'B♭4'), 'Flute B flat 4 fingering: left hand thumb and index finger; right hand index finger and little finger on the E flat key');
  assert.equal(fingeringLabel('flute', thumbBb, 'B♭4', { alternate: 1 }), 'Flute B flat 4 alternate fingering 1: left hand index finger, with the thumb on the B flat thumb key; right hand little finger on the E flat key');
  assert.equal(fingeringLabel('flute', entry('flute', 'C#4')), 'Flute C sharp 4 fingering: left hand thumb, index, middle and ring fingers; right hand index, middle and ring fingers, and little finger on the C sharp key');
  // a hand that presses nothing is named in the label too, as in the sentence
  assert.equal(fingeringLabel('flute', entry('flute', 'C#5')), 'Flute C sharp 5 fingering: left hand no keys pressed; right hand little finger on the E flat key');
  assert.equal(fingeringLabel('flute', entry('flute', 'C#6')), 'Flute C sharp 6 fingering: left hand no keys pressed; right hand little finger on the E flat key');
  assert.equal(fingeringLabel('flute', { elements: ['thumb', 'L1'] }, 'C5'), 'Flute C5 fingering: left hand thumb and index finger; right hand no keys pressed');
});

test('flute: every label names both hands, and says "no keys pressed" exactly when the sentence does', () => {
  for (const { note, which, fg } of allFingerings('flute')) {
    const s = fingeringSentence('flute', fg), l = fingeringLabel('flute', fg, note);
    assert.match(l, /: left hand .+; right hand .+$/, `${note} ${which}: ${l}`);
    assert.equal((l.match(/no keys pressed/g) || []).length, (s.match(/no keys pressed/g) || []).length, `${note} ${which}`);
  }
});

test('fluteBflatName: exact element sets, B♭4 and B♭5 only', () => {
  const bb4 = entry('flute', 'Bb4'), bb5 = entry('flute', 'Bb5');
  for (const e of [bb4, bb5]) {
    assert.equal(fluteBflatName(e), 'one-and-one B♭');
    assert.deepEqual(e.alternates.map(a => fluteBflatName(a, e)), ['thumb B♭', 'side-lever B♭']);
  }
  assert.equal(fluteBflatName(bb4.alternates[0], 70), 'thumb B♭');
  assert.equal(fluteBflatName(bb4.alternates[0], 'B♭5'), 'thumb B♭');
  assert.equal(fluteBflatName(bb4.alternates[0], 'A#4'), 'thumb B♭');
  // the same sets on another note, or one key more or fewer, have no name
  assert.equal(fluteBflatName(bb4.primary, entry('flute', 'Bb6')), null);
  assert.equal(fluteBflatName(bb4.primary, 'B4'), null);
  assert.equal(fluteBflatName({ elements: ['thumb', 'L1', 'R1'] }, bb4), null);
  assert.equal(fluteBflatName({ elements: ['thumb', 'L1', 'R1', 'Eb', 'G#'] }, bb4), null);
  // every flute entry: named only on B♭4 / B♭5, and those carry all three names
  const names = [];
  for (const f of data('flute').fingerings) {
    for (const fg of [f.primary, ...f.alternates]) {
      const n = fluteBflatName(fg, f);
      if (n) names.push(`${f.note.written} ${n}`);
    }
  }
  assert.deepEqual(names, ['A#4 one-and-one B♭', 'A#4 thumb B♭', 'A#4 side-lever B♭', 'A#5 one-and-one B♭', 'A#5 thumb B♭', 'A#5 side-lever B♭']);
});

test('fingeringPageNote: one fixed line for horn and recorder, null otherwise', () => {
  assert.equal(fingeringPageNote('french-horn'), 'These are F horn fingerings. On a double horn the thumb valve stays up.');
  assert.equal(fingeringPageNote('recorder'), 'Holes are numbered 1 to 7 from the top. The thumb hole is on the back.');
  for (const id of ['flute', 'bb-trumpet', 'trombone', 'euphonium', 'bb-tuba', 'clarinet']) assert.equal(fingeringPageNote(id), null);
});

test('alternates: labelled from their elements, numbered when there are several; none for recorder', () => {
  // recorder alternates are unverified (some German-system): never returned
  for (const f of data('recorder').fingerings) assert.deepEqual(alternateWords('recorder', f), []);
  assert.ok(data('recorder').fingerings.some(f => f.alternates.length));
  const fl = alternateWords('flute', entry('flute', 'Bb4'));
  assert.deepEqual(fl.map(x => x.label), [
    'Flute B flat 4 alternate fingering 1: left hand index finger, with the thumb on the B flat thumb key; right hand little finger on the E flat key',
    'Flute B flat 4 alternate fingering 2: left hand thumb and index finger; right hand the B flat side lever and little finger on the E flat key',
  ]);
  const t = alternateWords('bb-trumpet', entry('bb-trumpet', 'A4'));
  assert.equal(t.length, 1);
  assert.equal(t[0].sentence, 'Press valve 3.');
  assert.equal(t[0].label, 'Trumpet A4 alternate fingering: valve 3');
  assert.deepEqual(alternateWords('bb-tuba', entry('bb-tuba', 'Bb1')), []);
  for (const id of VISIBLE) for (const f of data(id).fingerings) {
    const scrubbed = { ...f, alternates: f.alternates.map(x => ({ ...x, description: 'ZZZ', use_case: 'ZZZ' })) };
    assert.deepEqual(alternateWords(id, scrubbed).map(w => [w.sentence, w.label]), alternateWords(id, f).map(w => [w.sentence, w.label]));
  }
});

test('small helpers', () => {
  assert.equal(listWords(['a']), 'a');
  assert.equal(listWords(['a', 'b']), 'a and b');
  assert.equal(listWords(['a', 'b', 'c']), 'a, b and c');
  assert.equal(listWords(['a and b', 'c']), 'a and b, and c');
  assert.equal(instrumentNoun('bb-tuba'), 'tuba');
  assert.equal(instrumentNoun('french-horn', { capital: true }), 'French horn');
  assert.equal(instrumentNoun('recorder', { capital: true }), 'Soprano recorder');
});

// ------------------------------------------------ noteSlug additions

test('spokenTitle: ASCII words for the primary spelling', () => {
  const t = spokenTitle(entry('bb-trumpet', 'C#4'), 'bb-trumpet');
  assert.deepEqual(t, { words: 'C Sharp', wordsWithOctave: 'C Sharp 4', symbol: 'C♯', symbolWithOctave: 'C♯4', written: 'C#4', slug: 'c-sharp-4',
    secondaryWritten: 'Db4', secondaryWords: 'D Flat', secondaryWordsWithOctave: 'D Flat 4', secondarySymbol: 'D♭', secondarySymbolWithOctave: 'D♭4' });
  assert.equal(spokenTitle(entry('flute', 'A#4'), 'flute').words, 'B Flat'); // chart spells A#4
  assert.equal(spokenTitle(entry('trombone', 'C#3'), 'trombone').wordsWithOctave, 'D Flat 3');
  assert.equal(spokenTitle(entry('french-horn', 'F4'), 'french-horn').words, 'F');
  assert.equal(spokenTitle(70, 'flute').wordsWithOctave, 'B Flat 4');
  assert.equal(spokenTitle('A#4', 'flute').slug, 'b-flat-4');
  for (const id of VISIBLE) for (const f of data(id).fingerings) {
    const s = spokenTitle(f, id);
    assert.match(s.wordsWithOctave, /^[A-G]( Sharp| Flat)? \d$/, `${id} ${f.note.written}`);
    assert.ok(!/E Sharp|B Sharp|C Flat|F Flat/.test(s.words));
  }
});

test('otherOctaves: same pitch class, ascending, primary spelling, the note itself left out', () => {
  const fl = data('flute').fingerings;
  const bb4 = fl.find(f => f.note.written === 'A#4');
  const o = otherOctaves(fl, bb4, 'flute');
  assert.deepEqual(o.map(x => x.slug), ['b-flat-5', 'b-flat-6']);
  assert.deepEqual(o.map(x => x.title), ['B♭5', 'B♭6']);
  assert.equal(o[0].fingeringText, 'T 1--|1-- Eb');
  assert.equal(o[0].fingering, fl.find(f => f.note.written === 'A#5'));
  const tp = data('bb-trumpet').fingerings;
  assert.deepEqual(otherOctaves(tp, tp.find(f => f.note.written === 'C5'), 'bb-trumpet').map(x => x.slug), ['c-4', 'c-6']);
  for (const id of VISIBLE) {
    const fs = data(id).fingerings;
    for (const f of fs) {
      const list = otherOctaves(fs, f, id);
      const want = fs.filter(g => g !== f && (g.note.midi - f.note.midi) % 12 === 0).map(g => g.note.midi).sort((a, b) => a - b);
      assert.deepEqual(list.map(x => x.fingering.note.midi), want, `${id} ${f.note.written}`);
      assert.ok(list.every(x => x.fingeringText === x.fingering.primary.text_notation));
    }
  }
});

// ------------------------------------------------ scales

test('scaleSummary: all 78 visible scale sheets, distinct, computed from the scale', () => {
  const seen = new Set();
  let n = 0;
  for (const id of VISIBLE) {
    const d = data(id);
    for (const s of availableScales(d.instrument, d.fingerings)) {
      const sc = s.scale;
      const text = scaleSummary(sc, d.instrument);
      n++;
      assert.ok(!seen.has(text), text);
      seen.add(text);
      const asc = sc.ascending;
      assert.ok(text.includes(`runs from ${asc[0].spoken.symbolWithOctave} to ${asc.at(-1).spoken.symbolWithOctave}: ${asc.map(x => x.spoken.symbol).join(', ')}.`), text);
      assert.ok(text.includes(sc.writtenKey.signatureWords), text);
      assert.ok(text.includes(` for ${instrumentNoun(id)}`), text);
      if (id === 'recorder') assert.ok(!/concert/i.test(text), text);
      if (sc.transposes) assert.ok(text.startsWith(`Concert ${sc.concertKey.name} is written ${sc.writtenKey.name} for `), text);
      else assert.ok(text.startsWith(`The ${sc.concertKey.name} scale for `), text);
    }
  }
  assert.equal(n, 78);
  const tu = data('bb-tuba');
  assert.equal(scaleSummary(scaleFor(tu.instrument, tu.fingerings, 'b-flat-major'), tu.instrument),
    'The B♭ major scale for tuba has 2 flats (B♭, E♭). This sheet runs from B♭1 to B♭2: B♭, C, D, E♭, F, G, A, B♭.');
  const tp = data('bb-trumpet');
  assert.equal(scaleSummary(scaleFor(tp.instrument, tp.fingerings, 'b-flat-major'), tp.instrument),
    'Concert B♭ major is written C major for trumpet: no sharps or flats. This sheet runs from C4 to C5: C, D, E, F, G, A, B, C.');
  const hn = data('french-horn');
  assert.equal(scaleSummary(scaleFor(hn.instrument, hn.fingerings, 'e-flat-major'), hn.instrument),
    'Concert E♭ major is written B♭ major for French horn: 2 flats (B♭, E♭). This sheet runs from B♭3 to B♭4: B♭, C, D, E♭, F, G, A, B♭.');
});

// ------------------------------------------------ validator

test('validate-fingerings skips redirects.json by name; an instrument file saved as an array fails', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const tmp = mkdtempSync(path.join(tmpdir(), 'arpelio-validate-'));
  try {
    for (const dir of ['scripts', 'src/data', 'src/components/diagrams']) mkdirSync(path.join(tmp, dir), { recursive: true });
    copyFileSync(path.join(root, 'scripts/validate-fingerings.mjs'), path.join(tmp, 'scripts/validate-fingerings.mjs'));
    copyFileSync(path.join(root, 'src/components/diagrams/keymaps.mjs'), path.join(tmp, 'src/components/diagrams/keymaps.mjs'));
    for (const f of readdirSync(path.join(root, 'src/data'))) {
      if (f.endsWith('.json') || f === 'instruments.js') copyFileSync(path.join(root, 'src/data', f), path.join(tmp, 'src/data', f));
    }
    writeFileSync(path.join(tmp, 'src/data/redirects.json'), JSON.stringify([{ source: '/a', destination: '/b', permanent: true }]));
    const run = () => spawnSync(process.execPath, [path.join(tmp, 'scripts/validate-fingerings.mjs')], { encoding: 'utf8' });
    const ok = run();
    assert.equal(ok.status, 0, ok.stderr);
    writeFileSync(path.join(tmp, 'src/data/trombone.json'), JSON.stringify(data('trombone').fingerings));
    const bad = run();
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /trombone \(file\): trombone\.json is not an instrument chart/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('labels: a natural reads letter then octave (C4), an accidental reads "sharp 4" / "flat 2", on every visible chart note', () => {
  assert.equal(fingeringLabel('bb-trumpet', entry('bb-trumpet', 'C4')), 'Trumpet C4 fingering: open, no valves pressed');
  assert.equal(fingeringLabel('bb-trumpet', entry('bb-trumpet', 'C#4')), 'Trumpet C sharp 4 fingering: valves 1, 2 and 3');
  assert.equal(fingeringLabel('trombone', entry('trombone', 'Bb2')), 'Trombone B flat 2 slide position: 1st');
  for (const id of VISIBLE) {
    for (const f of data(id).fingerings) {
      const t = spokenTitle(f, id);
      const expected = t.words.includes(' ') ? `${t.words.toLowerCase().replace(/^./, c => c.toUpperCase())} ${t.symbolWithOctave.replace(/^\D+/, '')}` : t.symbolWithOctave;
      const l = fingeringLabel(id, f);
      assert.ok(l.startsWith(`${instrumentNoun(id, { capital: true })} ${expected} `), `${id} ${f.note.written}: ${l}`);
      assert.ok(!/ [A-G] -?\d/.test(l), l);
    }
  }
});

test('spokenTitle: secondary spelling (D-006) in words and symbols, null on white keys, every visible note', () => {
  const cs = spokenTitle(entry('bb-trumpet', 'C#4'), 'bb-trumpet');
  assert.equal(cs.secondaryWords, 'D Flat');
  assert.equal(cs.secondaryWordsWithOctave, 'D Flat 4');
  assert.equal(cs.secondarySymbol, 'D♭');
  assert.equal(cs.secondarySymbolWithOctave, 'D♭4');
  const db = spokenTitle(entry('trombone', 'C#3'), 'trombone');
  assert.deepEqual([db.words, db.secondaryWords, db.secondaryWordsWithOctave, db.secondarySymbolWithOctave], ['D Flat', 'C Sharp', 'C Sharp 3', 'C♯3']);
  const bb = spokenTitle(70, 'flute');
  assert.deepEqual([bb.secondaryWords, bb.secondarySymbolWithOctave], ['A Sharp', 'A♯4']);
  const f = spokenTitle(entry('french-horn', 'F4'), 'french-horn');
  assert.deepEqual([f.secondaryWritten, f.secondaryWords, f.secondaryWordsWithOctave, f.secondarySymbol, f.secondarySymbolWithOctave], [null, null, null, null, null]);
  let black = 0;
  for (const id of VISIBLE) {
    for (const e of data(id).fingerings) {
      const t = spokenTitle(e, id);
      const isBlack = [1, 3, 6, 8, 10].includes(((e.note.midi % 12) + 12) % 12);
      if (!isBlack) {
        assert.equal(t.secondaryWords, null, `${id} ${e.note.written}`);
        assert.equal(t.secondarySymbolWithOctave, null);
        continue;
      }
      black++;
      assert.equal(parseNoteName(t.secondaryWritten), e.note.midi, `${id} ${e.note.written}: same pitch`);
      assert.notEqual(t.secondaryWritten[0], t.written[0], 'other letter');
      assert.match(t.secondaryWords, /^[A-G] (Sharp|Flat)$/);
      assert.ok(t.words.endsWith('Sharp') !== t.secondaryWords.endsWith('Sharp'), `${id} ${t.words} / ${t.secondaryWords}`);
      assert.equal(t.secondaryWordsWithOctave, `${t.secondaryWords} ${t.secondaryWritten.replace(/^[A-G][#b]/, '')}`);
      assert.equal(t.secondarySymbolWithOctave, `${t.secondarySymbol}${t.secondaryWritten.replace(/^[A-G][#b]/, '')}`);
      assert.match(t.secondarySymbol, /^[A-G][♯♭]$/);
      // the secondary spelling's slug redirects to this page
      assert.ok(otherSpellingRedirects(id).some(r => r.from === noteSlug(t.secondaryWritten) && r.to === t.slug), `${id} ${t.secondaryWritten}`);
    }
  }
  assert.ok(black > 50, `checked ${black} black-key notes`);
});
