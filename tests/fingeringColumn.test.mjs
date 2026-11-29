// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawableKeys, fingeringColumnSVG } from '../src/lib/fingeringColumn.js';
import { KEYS_BY_INSTRUMENT } from '../src/components/diagrams/keymaps.mjs';

const data = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url)));
const fingeringsOf = f => [f.primary, ...(f.alternates || [])].filter(Boolean);

test('every key in the diagram key maps can be drawn in the score column', () => {
  for (const [id, keys] of Object.entries(KEYS_BY_INSTRUMENT)) {
    const drawable = drawableKeys(id);
    assert.deepEqual(keys.filter(k => !drawable.has(k)), [], id);
  }
});

test('every fingering in every chart (primary and alternates) is fully drawable', () => {
  for (const id of Object.keys(KEYS_BY_INSTRUMENT)) {
    const drawable = drawableKeys(id);
    for (const f of data(id).fingerings) {
      for (const fing of fingeringsOf(f)) {
        assert.deepEqual((fing.elements || []).filter(e => !drawable.has(e)), [], `${id} ${f.note.written}`);
      }
    }
  }
});

test('different primary fingerings never draw the same column', () => {
  for (const id of Object.keys(KEYS_BY_INSTRUMENT)) {
    const seen = new Map();
    for (const f of data(id).fingerings) {
      const key = [...f.primary.elements].sort().join(' ');
      const svg = fingeringColumnSVG(id, f.primary.elements).svg.replace(/aria-label="[^"]*"/, '');
      if (seen.has(svg) && seen.get(svg) !== key) assert.fail(`${id}: ${f.note.written} draws like a different fingering`);
      seen.set(svg, key);
    }
  }
});
