// Writes src/data/redirects.json: permanent redirects from the other spellings of
// a note or a key to its page, for the visible instruments (hidden ones get none).
//
//   node scripts/generate-redirects.mjs           write the file
//   node scripts/generate-redirects.mjs --check   exit 1 if the file on disk is stale
//
// The spelling rules live in src/lib (noteSlug.noteAliasRedirects,
// scales.scaleKeyAliasRedirects). next.config.js reads the generated JSON, so the
// site config never imports ES-module source at load time.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INSTRUMENTS } from '../src/data/instruments.js';
import { noteAliasRedirects } from '../src/lib/noteSlug.js';
import { scaleKeyAliasRedirects } from '../src/lib/scales.js';

export const REDIRECTS_FILE = fileURLToPath(new URL('../src/data/redirects.json', import.meta.url));

const dataOf = id => JSON.parse(readFileSync(new URL(`../src/data/${id}.json`, import.meta.url), 'utf8'));

/** [{ source, destination, permanent: true }] sorted by source. */
export function buildRedirects(instruments = INSTRUMENTS, loadData = dataOf) {
  const out = [];
  for (const inst of instruments.filter(i => !i.hidden)) {
    const { instrument, fingerings } = loadData(inst.id);
    for (const { from, to } of noteAliasRedirects(fingerings, inst.id)) {
      out.push({ source: `/instruments/${inst.id}/${from}`, destination: `/instruments/${inst.id}/${to}`, permanent: true });
    }
    for (const { from, to } of scaleKeyAliasRedirects(instrument, fingerings)) {
      out.push({ source: `/scales/${inst.id}/${from}`, destination: `/scales/${inst.id}/${to}`, permanent: true });
    }
  }
  return out.sort((a, b) => (a.source < b.source ? -1 : a.source > b.source ? 1 : 0));
}

/** The exact file contents (2-space JSON, trailing newline). */
export const redirectsFileText = (redirects = buildRedirects()) => `${JSON.stringify(redirects, null, 2)}\n`;

/** { ok, expected, actual }: ok when the file on disk matches what would be generated. */
export function checkRedirectsFile(file = REDIRECTS_FILE) {
  const expected = redirectsFileText();
  const actual = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
  return { ok: actual === expected, expected, actual };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const { ok } = checkRedirectsFile();
    if (!ok) {
      console.error('src/data/redirects.json is out of date: run node scripts/generate-redirects.mjs');
      process.exit(1);
    }
    console.log('src/data/redirects.json is up to date.');
  } else {
    const list = buildRedirects();
    writeFileSync(REDIRECTS_FILE, redirectsFileText(list));
    console.log(`Wrote ${list.length} redirects to src/data/redirects.json`);
  }
}
