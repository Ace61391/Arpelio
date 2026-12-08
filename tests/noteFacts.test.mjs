// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { noteFacts, staffPosition, concertSpelling } from '../src/lib/noteFacts.js';
import { canonicalNoteSlug, primaryWritten, parseNote } from '../src/lib/noteSlug.js';
import { scaleFor } from '../src/lib/scales.js';
import { parseNoteName } from '../src/lib/instrumentPart.js';
import { staffStep, STAFF_LINES } from '../src/components/staffPosition.mjs';

const IDS = ['recorder', 'flute', 'clarinet', 'saxophone', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];
const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const factsFor = (id, written) => {
  const d = data(id);
  const f = d.fingerings.find(x => x.note.midi === parseNoteName(written));
  return noteFacts(d.instrument, f, d.fingerings);
};
const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

test('transposition sentence: concert spelled by moving letters from the primary spelling', () => {
  // horn charts D#4 (concert G#3): the page is E flat, which sounds A flat
  const hn = factsFor('french-horn', 'Eb4');
  assert.equal(hn.written.plain, 'E flat');
  assert.equal(hn.transposition.sentence, 'Written E♭ on French Horn sounds concert A♭.');
  assert.equal(hn.concert.written, 'Ab3');
  const tp = factsFor('bb-trumpet', 'Eb4');
  assert.equal(tp.transposition.sentence, 'Written E♭ on B♭ Trumpet sounds concert D♭.');
  assert.equal(tp.transposition.sentencePlain, 'Written E flat on B♭ Trumpet sounds concert D flat.');
  assert.equal(factsFor('bb-trumpet', 'C4').transposition.sentencePlain, 'Written C on B♭ Trumpet sounds concert B flat.');
  assert.equal(factsFor('bb-trumpet', 'C4').transposition.interval.phrase, 'a major second lower');
  assert.equal(concertSpelling('F#4', -7), 'B3');
  assert.equal(concertSpelling('C#4', -2), 'B3');
  // every note: concert letter is the written letter moved by the interval's letter count, same sounding pitch
  for (const id of IDS.filter(x => x !== 'recorder')) {
    const d = data(id);
    const off = d.instrument.concert_pitch_offset || 0;
    const letters = { 0: 0, '-2': -1, '-7': -4, '-9': -5 }[off];
    for (const f of d.fingerings) {
      const facts = noteFacts(d.instrument, f, d.fingerings);
      const w = parseNote(facts.written.written), c = parseNote(facts.concert.written);
      assert.equal(c.midi, f.note.midi + off, `${id} ${f.note.written}: sounding pitch`);
      assert.equal(STEPS.indexOf(c.step) + 7 * c.octave - (STEPS.indexOf(w.step) + 7 * w.octave), letters, `${id} ${f.note.written}: letters`);
      if (off) assert.ok(facts.transposition.sentence.includes(`sounds concert ${facts.concert.symbol}.`));
      else assert.equal(facts.transposition, null);
    }
  }
});

test('recorder: no frequency, no sounding statement, names for soprano recorder', () => {
  const d = data('recorder');
  for (const f of d.fingerings) {
    const facts = noteFacts(d.instrument, f, d.fingerings);
    assert.equal(facts.frequency, null);
    assert.equal(facts.concert, null);
    assert.equal(facts.transposition, null);
    assert.equal(facts.isRecorder, true);
    assert.equal(facts.noteNamesFor, 'soprano recorder');
    assert.equal(facts.firstFive, null);
    assert.doesNotMatch(JSON.stringify(facts), /sounds/);
  }
  assert.equal(factsFor('flute', 'C4').noteNamesFor, null);
});

test('no register description, no beginner-note claim, nothing forbidden', () => {
  for (const id of IDS) {
    const d = data(id);
    for (const f of d.fingerings) {
      const facts = noteFacts(d.instrument, f, d.fingerings);
      assert.deepEqual(Object.keys(facts.register).sort(), ['name', 'range']);
      assert.equal('beginnerNote' in facts, false);
      assert.equal(facts.rawBeginnerNoteFlag, Boolean(f.pedagogy?.beginner_note));
      const json = JSON.stringify(facts);
      // harmonic partial numbers, intonation, embouchure, pedagogy text, easy/hard claims
      // ("partially covered" in a recorder fingering description is fine)
      for (const re of [/partials?s*d|partial number/i, /intonation/i, /embouchure/i, /practice_tips|common_errors/, /easy|hard|easier|harder/i]) assert.doesNotMatch(json, re, `${id} ${f.note.written}`);
      for (const r of d.instrument.registers || []) assert.ok(!json.includes(r.description), `${id}: register description leaked`);
      if (id !== 'recorder') {
        const hz = 440 * 2 ** ((f.note.midi + (d.instrument.concert_pitch_offset || 0) - 69) / 12);
        assert.ok(Math.abs(facts.frequency - hz) < 0.6, `${id} ${f.note.written} frequency`);
      }
    }
  }
});

test('slugs everywhere in the facts are canonical (primary spelling)', () => {
  const fl = factsFor('flute', 'A#4');
  assert.equal(fl.slug, 'b-flat-4');
  assert.equal(fl.title.symbol, 'B♭ (A♯)');
  assert.equal(fl.chartWritten, 'A#4');
  const b = factsFor('flute', 'B4');
  assert.equal(b.previous.slug, 'b-flat-4');
  assert.equal(b.semitoneNeighbours[0].slug, 'b-flat-4');
  const d4 = factsFor('trombone', 'D3');
  assert.equal(d4.next.slug, 'e-flat-3');
  assert.equal(d4.semitoneNeighbours.map(n => n.slug).join(), 'd-flat-3,e-flat-3');
  for (const id of IDS) {
    const d = data(id);
    for (const f of d.fingerings) {
      const facts = noteFacts(d.instrument, f, d.fingerings);
      assert.equal(facts.slug, canonicalNoteSlug(f.note.midi, id));
      for (const r of [facts.previous, facts.next, ...facts.semitoneNeighbours].filter(Boolean)) assert.equal(r.slug, canonicalNoteSlug(parseNoteName(r.chartWritten), id));
    }
  }
});

test('staff position in words', () => {
  assert.equal(staffPosition('C4', 'treble').words, '1st ledger line below the staff');
  assert.equal(staffPosition('E4', 'treble').words, '1st line of the staff');
  assert.equal(staffPosition('F4', 'treble').words, '1st space of the staff');
  assert.equal(staffPosition('Bb4', 'treble').words, '3rd line of the staff'); // a flat sits on its own letter
  assert.equal(staffPosition('D4', 'treble').words, 'just below the staff');
  assert.equal(staffPosition('G5', 'treble').words, 'just above the staff');
  assert.equal(staffPosition('A5', 'treble').words, '1st ledger line above the staff');
  assert.equal(staffPosition('B3', 'treble').words, 'under the 1st ledger line below the staff');
  assert.equal(staffPosition('A3', 'treble').ledgerLines, 2);
  assert.equal(staffPosition('G2', 'bass').words, '1st line of the staff');
  assert.equal(staffPosition('Bb2', 'bass').words, '2nd line of the staff');
  assert.equal(staffPosition('F3', 'bass').words, '4th line of the staff');
  assert.equal(staffPosition('C4', 'bass').words, '1st ledger line above the staff');
  assert.equal(staffPosition('Bb1', 'bass').words, 'under the 2nd ledger line below the staff');
  assert.equal(factsFor('trombone', 'Bb2').staffPosition.words, '2nd line of the staff');
  assert.equal(factsFor('trombone', 'Bb2').clef, 'bass');
  // agrees with the site's staff drawing code for every charted note
  for (const id of IDS) {
    const d = data(id);
    const clef = d.instrument.clef === 'bass' ? 'bass' : 'treble';
    for (const f of d.fingerings) {
      const p = noteFacts(d.instrument, f, d.fingerings).staffPosition;
      const step = staffStep(primaryWritten(f.note.midi, id), clef);
      assert.equal(p.step, step);
      const r = step - STAFF_LINES[clef][0];
      if (p.kind === 'line') assert.equal(STAFF_LINES[clef][p.number - 1], step);
      if (p.kind === 'space') assert.equal(STAFF_LINES[clef][p.number - 1] + 1, step);
      if (p.direction === 'below') assert.ok(r < 0);
      if (p.direction === 'above') assert.ok(r > 8);
    }
  }
});

test('semitone neighbours carry their fingering text', () => {
  const c = factsFor('bb-trumpet', 'C4');
  assert.deepEqual(c.semitoneNeighbours.map(n => [n.direction, n.written, n.fingeringText]), [['below', 'B3', '2'], ['above', 'C#4', '1-2-3']]);
});

test('scales containing the note link only to offered scale pages that contain it', () => {
  const c = factsFor('bb-trumpet', 'C4');
  assert.ok(c.scalesContaining.some(s => s.concertKey.slug === 'b-flat-major'));
  for (const id of IDS) {
    const d = data(id);
    for (const f of d.fingerings) {
      for (const s of noteFacts(d.instrument, f, d.fingerings).scalesContaining) {
        const sc = scaleFor(d.instrument, d.fingerings, s.concertKey.slug);
        assert.ok(sc && sc.ascending.some(n => n.midi === f.note.midi), `${id} ${f.note.written} ${s.concertKey.slug}`);
      }
    }
  }
  // recorder: only offered keys
  const r = factsFor('recorder', 'Bb4');
  assert.ok(r.scalesContaining.every(s => ['c-major', 'g-major', 'f-major', 'd-major', 'b-flat-major', 'a-major'].includes(s.concertKey.slug)));
});

test('first five concert notes', () => {
  assert.deepEqual(factsFor('bb-trumpet', 'C4').firstFive, { isFirstFive: true, concert: 'Bb' });
  assert.deepEqual(factsFor('bb-trumpet', 'G4').firstFive, { isFirstFive: true, concert: 'F' });
  assert.deepEqual(factsFor('bb-trumpet', 'C5').firstFive, { isFirstFive: false, concert: null });
  assert.deepEqual(factsFor('french-horn', 'F4').firstFive, { isFirstFive: true, concert: 'Bb' });
  assert.deepEqual(factsFor('trombone', 'Eb3').firstFive, { isFirstFive: true, concert: 'Eb' });
  assert.deepEqual(factsFor('flute', 'Bb4').firstFive, { isFirstFive: true, concert: 'Bb' });
});

test('brass: same valves / same position lists, approved instrument flags', () => {
  const c = factsFor('bb-trumpet', 'C4');
  assert.equal(c.valves.open, true);
  assert.ok(c.valves.sameFingeringNotes.map(n => n.written).includes('G4'));
  assert.deepEqual(c.flags, { sharesFingeringsWith: ['cornet', 'flugelhorn', 'treble-clef baritone'] });
  const tb = factsFor('trombone', 'Bb2');
  assert.equal(tb.slide.position, 1);
  assert.ok(tb.slide.samePositionNotes.map(n => n.written).includes('F3'));
  assert.equal(tb.valves, undefined);
  assert.deepEqual(factsFor('euphonium', 'Bb2').flags, { bbTubaSameValvesOctaveLower: true });
  // horn: no "same as trumpet"
  assert.deepEqual(factsFor('french-horn', 'C4').flags, {});
  // the euphonium flag is true of the data: tuba an octave lower, same valves
  const eu = data('euphonium').fingerings, tu = new Map(data('bb-tuba').fingerings.map(f => [f.note.midi, f]));
  let compared = 0;
  for (const f of eu) {
    const t = tu.get(f.note.midi - 12);
    if (!t) continue;
    assert.deepEqual([...t.primary.elements].sort(), [...f.primary.elements].sort(), `euphonium ${f.note.written}`);
    compared++;
  }
  assert.ok(compared >= 25);
});

test('trombone: samePositionNotes groups by the exact position text (♯2nd is not 2nd)', () => {
  const g4 = factsFor('trombone', 'G4'); // ♯2nd
  assert.equal(g4.slide.text, '♯2nd');
  assert.deepEqual(g4.slide.samePositionNotes, []);
  const fs4 = factsFor('trombone', 'F#4'); // ♯3rd
  assert.deepEqual(fs4.slide.samePositionNotes, []);
  const a2 = factsFor('trombone', 'A2'); // 2nd: the other plain 2nds, never G4
  const names = a2.slide.samePositionNotes.map(n => n.written);
  assert.ok(!names.includes('G4'), names.join(' '));
  assert.deepEqual(names, ['E3', 'A3', 'Db4', 'E4', 'A4']);
  assert.ok(!factsFor('trombone', 'Ab2').slide.samePositionNotes.map(n => n.written).includes('F#4'));
  // every trombone note: the list carries only its own position text, so the page-side
  // filter (n.fingeringText === text) keeps every entry
  const d = data('trombone');
  for (const f of d.fingerings) {
    const s = noteFacts(d.instrument, f, d.fingerings).slide;
    assert.ok(s.samePositionNotes.every(n => n.fingeringText === s.text), f.note.written);
    assert.deepEqual(s.samePositionNotes.filter(n => n.fingeringText === s.text), s.samePositionNotes);
  }
});
