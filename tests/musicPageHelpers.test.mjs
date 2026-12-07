// node --test tests/
// Library versions of the music logic the note and scale pages need:
// key signatures in words, the same concert pitch on other instruments, note and
// key alias redirects, and the generated redirects file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INSTRUMENTS } from '../src/data/instruments.js';
import { keySignatureWords, CONCERT_MAJOR_KEYS, availableScales, scaleKeyAliasRedirects, SCALE_KEY_ALIASES } from '../src/lib/scales.js';
import { sameConcertPitchOn, concertSpellingOf } from '../src/lib/concertChart.js';
import { concertSpelling } from '../src/lib/noteFacts.js';
import { allNoteSlugs, canonicalSlugForAnySpelling, noteAliasRedirects, primaryWritten } from '../src/lib/noteSlug.js';
import { buildRedirects, checkRedirectsFile, redirectsFileText } from '../scripts/generate-redirects.mjs';

const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const all = INSTRUMENTS.map(i => ({ ...i, ...data(i.id) }));
const visible = all.filter(i => !i.hidden);
const inst = id => all.find(i => i.id === id);
const entry = (id, written) => inst(id).fingerings.find(f => f.note.written === written);
const same = (id, written, opts) => sameConcertPitchOn(inst(id).instrument, entry(id, written), all, opts);
const brief = r => r.others.map(o => `${o.id}:${o.written}`);

// ---------------------------------------------------------------- 1 key signature words

test('keySignatureWords: all 15 key signatures', () => {
  const expected = {
    '-7': '7 flats (B♭, E♭, A♭, D♭, G♭, C♭, F♭)',
    '-6': '6 flats (B♭, E♭, A♭, D♭, G♭, C♭)',
    '-5': '5 flats (B♭, E♭, A♭, D♭, G♭)',
    '-4': '4 flats (B♭, E♭, A♭, D♭)',
    '-3': '3 flats (B♭, E♭, A♭)',
    '-2': '2 flats (B♭, E♭)',
    '-1': '1 flat (B♭)',
    0: 'no sharps or flats',
    1: '1 sharp (F♯)',
    2: '2 sharps (F♯, C♯)',
    3: '3 sharps (F♯, C♯, G♯)',
    4: '4 sharps (F♯, C♯, G♯, D♯)',
    5: '5 sharps (F♯, C♯, G♯, D♯, A♯)',
    6: '6 sharps (F♯, C♯, G♯, D♯, A♯, E♯)',
    7: '7 sharps (F♯, C♯, G♯, D♯, A♯, E♯, B♯)',
  };
  for (let f = -7; f <= 7; f++) assert.equal(keySignatureWords(f), expected[f], String(f));
  assert.throws(() => keySignatureWords(8));
});

test('every key and every written scale key carries signatureWords', () => {
  for (const k of CONCERT_MAJOR_KEYS) assert.equal(k.signatureWords, keySignatureWords(k.fifths), k.slug);
  assert.equal(CONCERT_MAJOR_KEYS.find(k => k.slug === 'g-flat-major').alias.signatureWords, '6 sharps (F♯, C♯, G♯, D♯, A♯, E♯)');
  for (const i of visible) {
    for (const s of availableScales(i.instrument, i.fingerings)) {
      assert.equal(s.writtenKey.signatureWords, keySignatureWords(s.writtenKey.fifths), `${i.id} ${s.concertKey.slug}`);
      assert.equal(s.scale.writtenKey.signatureWords, s.writtenKey.signatureWords);
    }
  }
  const tp = availableScales(inst('bb-trumpet').instrument, inst('bb-trumpet').fingerings).find(s => s.concertKey.slug === 'b-flat-major');
  assert.equal(tp.writtenKey.signatureWords, 'no sharps or flats'); // written C major
});

// ---------------------------------------------------------------- 2 same concert pitch

test('trumpet written C4 (concert B♭3) on the other band instruments', () => {
  const r = same('bb-trumpet', 'C4');
  assert.equal(r.concert.written, 'Bb3');
  assert.equal(r.concert.spoken.symbolWithOctave, 'B♭3');
  assert.equal(r.concert.midi, 58);
  // flute's chart starts at B3, so it cannot play concert B♭3; recorder is not a band instrument
  assert.deepEqual(brief(r), ['french-horn:F4', 'trombone:Bb3', 'euphonium:Bb3', 'bb-tuba:Bb3']);
  const horn = r.others[0];
  assert.equal(horn.slug, 'f-4');
  assert.equal(horn.fingeringText, '1');
  assert.equal(horn.shortName, 'French Horn');
  assert.equal(horn.title.symbolWithOctave, 'F4');
  assert.equal(horn.fingering, entry('french-horn', 'F4'));
  assert.equal(r.others.find(o => o.id === 'trombone').fingeringText, '1st');
});

test('horn written F4 -> trumpet C4; flute C4 -> trumpet D4, horn G4', () => {
  const r = same('french-horn', 'F4');
  assert.equal(r.concert.written, 'Bb3');
  assert.equal(r.others.find(o => o.id === 'bb-trumpet').written, 'C4');
  assert.ok(!r.others.some(o => o.id === 'french-horn'), 'never the instrument itself');
  assert.deepEqual(brief(same('flute', 'C4')), ['bb-trumpet:D4', 'french-horn:G4', 'trombone:C4', 'euphonium:C4', 'bb-tuba:C4']);
});

test('a low tuba note no other instrument has gives an empty list', () => {
  const r = same('bb-tuba', 'E1');
  assert.equal(r.concert.written, 'E1');
  assert.deepEqual(r.others, []);
});

test('each instrument spells the pitch its own way (trombone D♭, trumpet and flute C♯)', () => {
  const fromTrumpet = same('bb-trumpet', 'D#4'); // written E♭4 sounds concert D♭4
  assert.equal(fromTrumpet.concert.written, 'Db4');
  assert.deepEqual(brief(fromTrumpet), ['flute:C#4', 'french-horn:Ab4', 'trombone:Db4', 'euphonium:Db4', 'bb-tuba:Db4']);
  assert.equal(fromTrumpet.others.find(o => o.id === 'trombone').slug, 'd-flat-4');
  assert.equal(fromTrumpet.others.find(o => o.id === 'flute').slug, 'c-sharp-4');
  const fromTrombone = same('trombone', 'B3'); // concert B3 = trumpet written C♯4
  assert.equal(fromTrombone.others.find(o => o.id === 'bb-trumpet').written, 'C#4');
  assert.equal(fromTrombone.others.find(o => o.id === 'french-horn').written, 'F#4');
});

test('recorder: nothing as the source, only on request as a target', () => {
  assert.deepEqual(same('recorder', 'C4'), { concert: null, others: [] });
  assert.ok(!same('flute', 'C5').others.some(o => o.id === 'recorder'));
  // a soprano recorder sounds an octave above written: written C4 sounds C5
  assert.equal(same('flute', 'C5', { includeNonBand: true }).others.find(o => o.id === 'recorder').written, 'C4');
});

test('hidden instruments are skipped unless asked', () => {
  for (const i of visible) {
    for (const f of i.fingerings) {
      const r = sameConcertPitchOn(i.instrument, f, all);
      for (const o of r.others) {
        assert.ok(!['clarinet', 'saxophone', 'recorder', i.id].includes(o.id), `${i.id} ${f.note.written} -> ${o.id}`);
        // same concert pitch, same octave
        const off = inst(o.id).instrument.concert_pitch_offset || 0;
        assert.equal(o.fingering.note.midi + off, r.concert?.midi, `${i.id} ${f.note.written} -> ${o.id}`);
        assert.equal(o.written, primaryWritten(o.fingering.note.midi, o.id));
      }
    }
  }
});

test('concert spelling agrees with noteFacts.concertSpelling on every chart note', () => {
  for (const i of visible.filter(x => x.id !== 'recorder')) {
    const off = i.instrument.concert_pitch_offset || 0;
    for (const f of i.fingerings) {
      const w = primaryWritten(f.note.midi, i.id);
      assert.equal(concertSpellingOf(w, off), concertSpelling(w, off), `${i.id} ${w}`);
      assert.equal(sameConcertPitchOn(i.instrument, f, all).concert.written, concertSpelling(w, off));
    }
  }
});

// ---------------------------------------------------------------- 3 aliases

test('canonicalSlugForAnySpelling: every spelling of a charted pitch', () => {
  const fl = inst('flute').fingerings;
  assert.equal(canonicalSlugForAnySpelling('a-sharp-4', fl, 'flute'), 'b-flat-4');
  assert.equal(canonicalSlugForAnySpelling('b-flat-4', fl, 'flute'), 'b-flat-4');
  assert.equal(canonicalSlugForAnySpelling('c-flat-5', fl, 'flute'), 'b-4');
  assert.equal(canonicalSlugForAnySpelling('e-sharp-4', fl, 'flute'), 'f-4');
  assert.equal(canonicalSlugForAnySpelling('f-flat-4', fl, 'flute'), 'e-4');
  assert.equal(canonicalSlugForAnySpelling('b-sharp-3', fl, 'flute'), 'c-4');
  assert.equal(canonicalSlugForAnySpelling('B-FLAT-4', fl, 'flute'), 'b-flat-4');
  assert.equal(canonicalSlugForAnySpelling('c-double-flat-5', fl, 'flute'), 'b-flat-4');
  assert.equal(canonicalSlugForAnySpelling('a-sharp-3', fl, 'flute'), null); // not on the flute chart
  assert.equal(canonicalSlugForAnySpelling('quiz', fl, 'flute'), null);
  const tb = inst('trombone').fingerings;
  assert.equal(canonicalSlugForAnySpelling('c-sharp-3', tb, 'trombone'), 'd-flat-3');
  assert.equal(canonicalSlugForAnySpelling('d-flat-4', inst('bb-trumpet').fingerings, 'bb-trumpet'), 'c-sharp-4');
});

test('noteAliasRedirects: black-key secondaries and B♯ C♭ E♯ F♭', () => {
  const r = noteAliasRedirects(inst('flute').fingerings, 'flute');
  const has = (from, to) => assert.ok(r.some(x => x.from === from && x.to === to), `${from} -> ${to}`);
  has('a-sharp-4', 'b-flat-4');
  has('d-sharp-4', 'e-flat-4');
  has('d-flat-4', 'c-sharp-4');
  has('c-flat-5', 'b-4');
  has('b-sharp-3', 'c-4');
  has('e-sharp-4', 'f-4');
  has('f-flat-4', 'e-4');
  const tb = noteAliasRedirects(inst('trombone').fingerings, 'trombone');
  assert.ok(tb.some(x => x.from === 'c-sharp-3' && x.to === 'd-flat-3'));
  assert.ok(!tb.some(x => x.from === 'd-flat-3'));
});

test('alias redirects never loop, never point at an alias, every target is a page', () => {
  for (const i of all) {
    const pages = new Set(allNoteSlugs(i.fingerings, i.id));
    const r = noteAliasRedirects(i.fingerings, i.id);
    const froms = new Set(r.map(x => x.from));
    assert.equal(froms.size, r.length, `${i.id}: duplicate from`);
    for (const { from, to } of r) {
      assert.notEqual(from, to, `${i.id} ${from}`);
      assert.ok(pages.has(to), `${i.id} ${from} -> ${to} is not a page`);
      assert.ok(!pages.has(from), `${i.id} ${from} is a page`);
      assert.ok(!froms.has(to), `${i.id} ${to} is itself an alias`);
      assert.equal(canonicalSlugForAnySpelling(from, i.fingerings, i.id), to);
    }
    const offered = new Set(availableScales(i.instrument, i.fingerings).map(s => s.concertKey.slug));
    const kr = scaleKeyAliasRedirects(i.instrument, i.fingerings);
    const kfroms = new Set(kr.map(x => x.from));
    for (const { from, to } of kr) {
      assert.notEqual(from, to);
      assert.ok(offered.has(to), `${i.id} ${from} -> ${to} not offered`);
      assert.ok(!offered.has(from) && !kfroms.has(to), `${i.id} ${from} -> ${to}`);
    }
  }
});

test('scaleKeyAliasRedirects: the five sharp spellings, only for offered keys', () => {
  assert.deepEqual(SCALE_KEY_ALIASES, {
    'f-sharp-major': 'g-flat-major', 'a-sharp-major': 'b-flat-major', 'd-sharp-major': 'e-flat-major',
    'g-sharp-major': 'a-flat-major', 'c-sharp-major': 'd-flat-major',
  });
  const tp = scaleKeyAliasRedirects(inst('bb-trumpet').instrument, inst('bb-trumpet').fingerings);
  assert.deepEqual(tp.map(x => `${x.from}>${x.to}`).sort(), [
    'a-sharp-major>b-flat-major', 'c-sharp-major>d-flat-major', 'd-sharp-major>e-flat-major',
    'f-sharp-major>g-flat-major', 'g-sharp-major>a-flat-major',
  ]);
  // recorder offers C G F D B♭ A: only a-sharp-major has a target
  assert.deepEqual(scaleKeyAliasRedirects(inst('recorder').instrument, inst('recorder').fingerings), [{ from: 'a-sharp-major', to: 'b-flat-major' }]);
});

// ---------------------------------------------------------------- 4 redirects file

test('src/data/redirects.json is up to date (run node scripts/generate-redirects.mjs)', () => {
  const { ok } = checkRedirectsFile();
  assert.ok(ok, 'src/data/redirects.json is stale: run node scripts/generate-redirects.mjs');
});

test('generated redirects: shape, order, visible instruments only', () => {
  const list = buildRedirects();
  assert.ok(redirectsFileText(list).endsWith(']\n'));
  const sources = list.map(r => r.source);
  assert.deepEqual(sources, [...sources].sort(), 'sorted by source');
  assert.equal(new Set(sources).size, sources.length, 'no duplicate source');
  const dests = new Set(list.map(r => r.destination));
  for (const r of list) {
    assert.deepEqual(Object.keys(r), ['source', 'destination', 'permanent']);
    assert.equal(r.permanent, true);
    assert.notEqual(r.source, r.destination);
    assert.ok(!dests.has(r.source), `${r.source} is also a destination`);
    assert.ok(!/clarinet|saxophone/.test(r.source), r.source);
  }
  assert.ok(sources.includes('/instruments/flute/a-sharp-4'));
  assert.ok(list.some(r => r.source === '/instruments/flute/a-sharp-4' && r.destination === '/instruments/flute/b-flat-4'));
  assert.ok(list.some(r => r.source === '/scales/bb-trumpet/f-sharp-major' && r.destination === '/scales/bb-trumpet/g-flat-major'));
  // a stale or missing file is caught; a CRLF checkout of the right file is not
  const dir = mkdtempSync(join(tmpdir(), 'arpelio-redirects-'));
  try {
    const stale = join(dir, 'stale.json');
    writeFileSync(stale, redirectsFileText(list.slice(1)));
    assert.equal(checkRedirectsFile(stale).ok, false);
    assert.equal(checkRedirectsFile(join(dir, 'missing.json')).ok, false);
    const crlf = join(dir, 'crlf.json');
    writeFileSync(crlf, redirectsFileText(list).replace(/\n/g, '\r\n'));
    assert.equal(checkRedirectsFile(crlf).ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
