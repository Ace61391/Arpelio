// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DOMParser } from '@xmldom/xmldom';
import { generateSheet, generateRhythmSheet, countBar, TIME_SIGNATURES, RHYTHM_LEVELS } from '../src/lib/sightReading.js';

const sha = s => createHash('sha256').update(s).digest('hex');

test('pitched sheets are byte-identical to before rhythm-only mode existed', () => {
  // hashes taken from the committed sightReading.js before this change
  const pinned = [
    [{ notes: [67, 69, 71], seed: 'K7Q2M' }, 'e4668498d0d16851d81afa8b2bed84380ba831e16615f8c8eecac92f60939df3'],
    [{ notes: [60, 62, 64, 65, 67], seed: 'ABCDE', time: '3/4', rhythm: 4, leap: 2, bars: 8, exercises: 3 }, 'a919961860788821f3bd9821e9d17da5630d4742c3d569b8ebdfb891f4abb6c9'],
    [{ notes: [46, 48, 50, 51, 53], seed: 'TUBA2', time: '2/4', rhythm: 3, clef: 'bass', exercises: 2, tempo: 90 }, '4a1f860b30d2a5f01d75ccdbe96b756932b3b0575e19904da90116d9b6631943'],
    [{ notes: [60, 62, 64, 66, 67, 69, 71, 72], seed: 'ZZZZZ', rhythm: 2, leap: 4, bars: 16, title: 'T', composer: 'C', instrumentName: 'Flute' }, '513b7bcbf02b7f6d62b041dd8fc3384673610a4610b5984d68c526eec0dc3af1'],
  ];
  for (const [o, hash] of pinned) assert.equal(sha(generateSheet(o).xml), hash, JSON.stringify(o));
});

test('countBar: American counting', () => {
  const c = countBar([{ dur: 2 }, { dur: 1 }, { dur: 1 }, { dur: 2, rest: true }, { dur: 2 }]);
  assert.deepEqual(c.map(x => x.text), ['1', '2', '+', '(3)', '4']);
  assert.deepEqual(c.map(x => x.onset), ['1', '2', '+', '3', '4']);
  const h = countBar([{ dur: 4 }, { dur: 3 }, { dur: 1 }]);
  assert.deepEqual(h[0].covers, ['1', '+', '2', '+']);
  assert.deepEqual(h[0].beats, ['1', '2']);
  assert.deepEqual(h[1].covers, ['3', '+', '4']);
  assert.deepEqual(h[2].text, '+');
  assert.equal(h[2].beat, 4);
  assert.deepEqual(countBar([{ dur: 6 }])[0].beats, ['1', '2', '3']);
});

test('counting rules (Music Specialist ruling): exact strings', () => {
  const t = bar => countBar(bar).map(c => c.text);
  // 1. held notes: onset, then each further beat in parentheses
  assert.deepEqual(t([{ dur: 4 }, { dur: 4 }]), ['1 (2)', '3 (4)']);
  assert.deepEqual(t([{ dur: 6 }]), ['1 (2) (3)']);
  assert.deepEqual(t([{ dur: 8 }]), ['1 (2) (3) (4)']);
  // 2. dotted quarter + eighth, no "+" inside the held part
  assert.deepEqual(t([{ dur: 3 }, { dur: 1 }, { dur: 4 }]), ['1 (2)', '+', '3 (4)']);
  assert.deepEqual(t([{ dur: 2 }, { dur: 3 }, { dur: 1 }]), ['1', '2 (3)', '+']); // beat 2 of 3/4
  // 3. rests: every beat covered, each in parentheses
  assert.deepEqual(t([{ dur: 4 }, { dur: 2, rest: true }, { dur: 2 }]), ['1 (2)', '(3)', '4']);
  assert.deepEqual(t([{ dur: 4 }, { dur: 4, rest: true }]), ['1 (2)', '(3) (4)']);
  assert.deepEqual(t([{ dur: 6, rest: true }]), ['(1) (2) (3)']);
  assert.deepEqual(t([{ dur: 4, rest: true }]), ['(1) (2)']); // full 2/4 bar
  // 4. "+" only where a note starts
  assert.deepEqual(t([{ dur: 1 }, { dur: 1 }, { dur: 2 }]), ['1', '+', '2']);
  for (const c of countBar([{ dur: 8 }])) assert.doesNotMatch(c.text, /\+|-/);
});

test('rhythm-only: bars fill the time signature, counts align with onsets, XML is a one-line percussion part', () => {
  let sheets = 0, fullBarRests = 0;
  for (const time of TIME_SIGNATURES) {
    for (const { level } of RHYTHM_LEVELS) {
      for (let s = 0; s < 25; s++) {
        const seed = `S${s}${level}${time.replace('/', '')}`;
        const sheet = generateSheet({ rhythmOnly: true, seed, time, rhythm: level, bars: 8, exercises: 2, showCounts: s % 2 === 0 });
        const tag = `${time} level ${level} ${seed}`;
        assert.equal(sheet.rhythmOnly, true);
        const barLen = Number(time.split('/')[0]) * 2;
        assert.equal(sheet.barLen, barLen);
        sheet.exercises.forEach((ex, xi) => {
          ex.bars.forEach((bar, bi) => {
            assert.equal(bar.reduce((a, e) => a + e.dur, 0), barLen, `${tag}: bar length`);
            const counts = sheet.counts[xi][bi];
            assert.equal(counts.length, bar.length, tag);
            let pos = 0;
            if (bar.length === 1 && bar[0].rest) assert.equal(bar[0].fullBar, true, `${tag}: full-bar rest marked`);
            bar.forEach((e, i) => {
              const c = counts[i];
              // no dotted quarter on beat 2 or 4 of 4/4
              if (time === '4/4' && e.dur === 3) assert.equal(c.start % 4, 0, `${tag}: dotted quarter on beat ${c.beat}`);
              const said = e.rest ? `(${c.onset})` : c.onset;
              assert.equal(c.text, [said, ...c.beats.slice(1).map(b => `(${b})`)].join(' '), tag);
              assert.equal(c.start, pos, tag);
              assert.equal(c.onset, pos % 2 ? '+' : String(pos / 2 + 1), `${tag}: onset count`);
              assert.equal(c.rest, Boolean(e.rest));
              assert.equal(c.covers.length, e.dur);
              pos += e.dur;
            });
          });
          const evs = ex.bars.flat();
          assert.equal(evs[0].rest, false, `${tag}: starts with a note`);
          assert.equal(evs.at(-1).rest, false, `${tag}: ends with a note`);
          if (level < 2) assert.ok(evs.every(e => !e.rest), tag);
          if (level < 3) assert.ok(evs.every(e => e.dur >= 2), tag);
          if (level < 4) assert.ok(evs.every(e => e.dur !== 3), tag);
        });
        const doc = new DOMParser().parseFromString(sheet.xml, 'application/xml');
        assert.equal(doc.getElementsByTagName('parsererror').length, 0, tag);
        assert.equal(doc.getElementsByTagName('pitch').length, 0, `${tag}: no pitches`);
        assert.equal(doc.getElementsByTagName('sign')[0].textContent, 'percussion');
        assert.equal(doc.getElementsByTagName('staff-lines')[0].textContent, '1');
        // a full-bar rest is a whole measure rest, never a half rest filling 2/4
        for (const m of Array.from(doc.getElementsByTagName('measure'))) {
          const ns = Array.from(m.getElementsByTagName('note'));
          if (ns.length === 1 && ns[0].getElementsByTagName('rest').length) {
            fullBarRests++;
            assert.equal(ns[0].getElementsByTagName('rest')[0].getAttribute('measure'), 'yes', tag);
            assert.equal(ns[0].getElementsByTagName('type')[0].textContent, 'whole', tag);
            assert.equal(ns[0].getElementsByTagName('duration')[0].textContent, String(barLen), tag);
          }
        }
        const notes = Array.from(doc.getElementsByTagName('note'));
        const flat = sheet.exercises.flatMap(ex => ex.bars.flat());
        assert.equal(notes.length, flat.length, tag);
        notes.forEach((n, i) => {
          if (flat[i].rest) assert.equal(n.getElementsByTagName('rest').length, 1);
          else {
            const u = n.getElementsByTagName('unpitched')[0];
            assert.equal(u.getElementsByTagName('display-step')[0].textContent, 'B');
            assert.equal(u.getElementsByTagName('display-octave')[0].textContent, '4');
          }
        });
        const lyrics = Array.from(doc.getElementsByTagName('lyric')).map(l => l.getElementsByTagName('text')[0].textContent);
        if (s % 2 === 0) assert.deepEqual(lyrics, sheet.counts.flat(2).map(c => c.text), `${tag}: counts as lyrics`);
        else assert.equal(lyrics.length, 0);
        sheets++;
      }
    }
  }
  assert.equal(sheets, 300);
  assert.ok(fullBarRests > 0, 'the sweep exercised full-bar rests');
});

test('rhythm-only: seeded, and different from the pitched sheet with the same code', () => {
  const o = { rhythmOnly: true, seed: 'K7Q2M', rhythm: 3, bars: 8 };
  assert.equal(generateSheet(o).xml, generateSheet(o).xml);
  assert.equal(generateRhythmSheet(o).xml, generateSheet(o).xml);
  assert.notEqual(generateSheet({ ...o, seed: 'OTHER' }).xml, generateSheet(o).xml);
  // no notes needed
  assert.doesNotThrow(() => generateSheet({ rhythmOnly: true, seed: 'X' }));
  assert.throws(() => generateSheet({ seed: 'X', notes: [] }), /Pick at least one note/);
});
