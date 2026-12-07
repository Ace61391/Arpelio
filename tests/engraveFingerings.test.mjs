// node --test tests/
// engraveFingerings without a browser: a fake OSMD sheet and fake SVG DOM
// (tests/fake-osmd.mjs) record what the engraver draws. getBBox and OSMD layout are
// faked, so this pins drawing decisions, spacing rules and returned note positions;
// how a real page looks is checked by QA's engraving lint, not here.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engrave from '../src/lib/engraveFingerings.js';
import { run, fingerprint } from './fake-osmd.mjs';

const { resolveDisplay, footnoteSVG } = engrave;

// What the engraver produced BEFORE marks/footnote existed (commit 9225286), recorded by
// running that file against the same fake. Default behaviour must not move.
const BEFORE = {
  default: [undefined, { drawn: '6db6d0bf63f0be8f', notes: 'd5d92258206b2b9d', rules: 'ce3601f595da1416' }],
  first: [{ hints: 'first', names: true }, { drawn: '8aba3d0be3966f0f', notes: 'd5d92258206b2b9d', rules: 'ce3601f595da1416' }],
  noNames: [{ hints: 'all', names: false }, { drawn: '40f1a2906c0e79cd', notes: '8aea347bbd4e36bc', rules: '809c5605856adb5d' }],
  none: [{ hints: 'none', names: true }, { drawn: '4bbf532097abefc7', notes: '38d9c971cba4473d', rules: 'bf1b2310b99d734a' }],
  bare: [{ hints: 'none', names: false }, { drawn: 'd8714a7757886861', notes: 'e53365d286da1bf4', rules: 'c075eebf930e4adc' }],
};

test('existing display settings draw exactly what they drew before', () => {
  for (const [name, [display, want]] of Object.entries(BEFORE)) {
    const got = fingerprint(engrave, { display });
    assert.deepEqual({ drawn: got.drawn, notes: got.notes, rules: got.rules }, want, name);
    assert.deepEqual([got.total, got.matched, got.pages], [12, 11, 2], name);
  }
  // and the default run really draws columns and one red n/a (C8 is off the flute chart)
  const r = run(engrave);
  assert.equal((r.drawn.match(/class="arpelio-fingering"/g) || []).length, 12);
  assert.equal((r.drawn.match(/>n\/a</g) || []).length, 1);
  assert.ok(!r.drawn.includes('arpelio-footnote'));
});

test('marks: false draws no per-note marks but keeps headers and note positions', () => {
  assert.deepEqual(resolveDisplay({ marks: false }), { hints: 'none', names: false, marks: false });
  assert.deepEqual(resolveDisplay(undefined), { hints: 'all', names: true });
  const plain = run(engrave, { display: { marks: false } });
  assert.ok(!plain.drawn.includes('arpelio-fingering'), 'no column, no name, no n/a');
  assert.ok(!plain.drawn.includes('n/a'));
  assert.ok(plain.drawn.includes('arpelio-header'), 'running header on page 2');
  assert.equal(plain.res.total, 12);
  assert.equal(plain.res.notes.length, 12);
  // same positions and spacing rules as the bare layout (hints none, names off)
  const bare = run(engrave, { display: { hints: 'none', names: false } });
  assert.deepEqual(plain.notes, bare.notes);
  assert.deepEqual(plain.rules, bare.rules);
  // fingeringFor may be left out
  const noLookup = run(engrave, { display: { marks: false }, fingeringFor: undefined });
  assert.equal(noLookup.res.matched, 0);
  assert.deepEqual(noLookup.notes, plain.notes);
});

test('footnote: on every page, centred near the foot, escaped', () => {
  const text = 'Numbers in parentheses are counted silently. Say “and” for +.';
  const r = run(engrave, { display: { marks: false }, footnote: text });
  assert.equal(r.res.pages, 2);
  for (const svg of r.osmd.svgs) {
    const html = svg.outer;
    assert.equal((html.match(/class="arpelio-footnote"/g) || []).length, 1);
    assert.ok(html.includes(text));
  }
  const svg = footnoteSVG('A < B & C', { width: 960, height: 1242, upi: 96 / 8.5 });
  assert.match(svg, /x="480\.0"/);
  assert.match(svg, /text-anchor="middle"/);
  assert.match(svg, /fill="#4a5060"/);
  assert.match(svg, /Georgia/);
  assert.ok(svg.includes('A &lt; B &amp; C'));
  // 0.3 in above the bottom edge: 1242 - 0.3 * (96 / 8.5) * 10
  const y = Number(/ y="([\d.]+)"/.exec(svg)[1]);
  assert.ok(Math.abs(y - (1242 - 0.3 * (96 / 8.5) * 10)) < 0.1, String(y));
  // inside the 0.5 in bottom margin
  assert.ok(1242 - y < 0.5 * (96 / 8.5) * 10);
});
