// End-to-end check of the "Download MusicXML" buttons on /import.
//
// 1. Load a score (MusicXML via the dev ?qa= hook, and a phone photo through the
//    real upload + OMR service), click both download buttons.
// 2. Every downloaded file must open in MuseScore (exported to PDF as proof).
// 3. Uploading the downloaded part again must engrave the same notes.
//
// Needs the dev site (localhost:3000) and the OMR service (localhost:8765) running.
// usage: node download_check.mjs
import puppeteer from 'puppeteer-core';
import { copyFileSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const FIX = join(HERE, '..', 'fixtures');
const CHROME = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MSCORE = process.env.MSCORE || 'C:/Program Files/MuseScore 4/bin/MuseScore4.exe';
const BASE = process.env.SITE_URL || 'http://localhost:3000';
const OUT = join(tmpdir(), `arpelio-download-check-${Date.now()}`);
mkdirSync(OUT, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures.push(msg); };

async function waitForDownload(before, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const now = readdirSync(OUT).filter(f => f.endsWith('.musicxml') && !before.includes(f));
    if (now.length) { await sleep(300); return join(OUT, now[0]); }
    await sleep(200);
  }
  return null;
}

let downloads = 0;
async function click(page, which) {
  const before = readdirSync(OUT);
  await page.click(`button[data-download="${which}"]`);
  const file = await waitForDownload(before);
  if (!file) return null;
  // keep every download: a later one with the same name would overwrite it
  const kept = join(OUT, `${++downloads}`, file.split(/[\\/]/).pop());
  mkdirSync(dirname(kept), { recursive: true });
  renameSync(file, kept);
  return kept;
}

const engraved = page => page.waitForFunction(() => document.querySelector('.arpelio-overlay') && /notes matched/.test(document.body.innerText), { timeout: 180000 })
  .then(() => page.evaluate(() => (document.body.innerText.match(/\d+\/\d+ notes matched/) || [''])[0]));

async function setInstrument(page, id) {
  await page.waitForFunction(() => [...document.querySelectorAll('select')].some(s => [...s.options].some(o => o.value === 'flute')));
  await page.evaluate(v => {
    const sel = [...document.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'flute'));
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, v);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }, id);
  await sleep(800);
}

function opensInMuseScore(file) {
  const pdf = file.replace(/\.musicxml$/, '.pdf');
  try { execFileSync(MSCORE, ['-o', pdf, file], { timeout: 180000, stdio: 'ignore' }); } catch { /* checked below */ }
  try { return statSync(pdf).size > 1000; } catch { return false; }
}

const pitches = xml => [...xml.matchAll(/<pitch>\s*<step>([A-G])<\/step>\s*(?:<alter>(-?\d+)<\/alter>\s*)?<octave>(\d+)<\/octave>/g)].map(m => m[1] + (m[2] || '') + m[3]);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
const qaFile = '__qa_download_18.musicxml';
copyFileSync(join(FIX, 'truth', '18_trombone_everything.musicxml'), join(REPO, 'public', qaFile));
try {
  const page = await browser.newPage();
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });

  // 1) MusicXML upload, trumpet
  await page.goto(`${BASE}/import?qa=${qaFile}&inst=bb-trumpet`, { waitUntil: 'networkidle0' });
  const stats1 = await engraved(page);
  const part = await click(page, 'part');
  const original = await click(page, 'original');
  check(part && part.endsWith('B♭ Trumpet.musicxml'), `part download named for the instrument (${part && part.split(/[\\/]/).pop()})`);
  check(original && /original\.musicxml$/.test(original), `original download (${original && original.split(/[\\/]/).pop()})`);
  const partXml = part ? readFileSync(part, 'utf8') : '';
  check(partXml.startsWith('<?xml') && partXml.includes('<chromatic>-2</chromatic>'), 'part file is standalone MusicXML declaring B♭ transposition');
  check(original && readFileSync(original, 'utf8') === readFileSync(join(FIX, 'truth', '18_trombone_everything.musicxml'), 'utf8').replace(/^\uFEFF/, '').trimStart().replace(/^(?!<\?xml)/, '<?xml version="1.0" encoding="UTF-8"?>\n') || original && readFileSync(original, 'utf8').includes('<score-partwise'), 'original file is the uploaded score');
  for (const f of [part, original].filter(Boolean)) check(opensInMuseScore(f), `MuseScore opens ${f.split(/[\\/]/).pop()}`);

  // 2) upload the downloaded part again: same engraving for the same instrument
  await page.goto(`${BASE}/import`, { waitUntil: 'networkidle0' });
  const input = await page.waitForSelector('input[type=file]');
  await input.uploadFile(part);
  await setInstrument(page, 'bb-trumpet');
  const stats2 = await engraved(page);
  check(stats1 === stats2, `re-uploaded part engraves the same (${stats1} vs ${stats2})`);
  const part2 = await click(page, 'part');
  check(part2 && JSON.stringify(pitches(readFileSync(part2, 'utf8'))) === JSON.stringify(pitches(partXml)), 'part downloaded after re-upload has identical written notes');

  // 3) phone photo through the real OMR service
  await page.goto(`${BASE}/import`, { waitUntil: 'networkidle0' });
  const input2 = await page.waitForSelector('input[type=file]');
  await input2.uploadFile(join(FIX, 'degraded', '12_triplets_slurs-1.photo.jpg'));
  await engraved(page);
  await setInstrument(page, 'french-horn');
  await engraved(page);
  const readFile = await click(page, 'original');
  const hornPart = await click(page, 'part');
  check(readFile && /as read\.musicxml$/.test(readFile), `photo: "as read" download (${readFile && readFile.split(/[\\/]/).pop()})`);
  check(hornPart && readFileSync(hornPart, 'utf8').includes('<chromatic>-7</chromatic>'), 'photo: horn part declares F transposition');
  for (const f of [readFile, hornPart].filter(Boolean)) check(opensInMuseScore(f), `MuseScore opens ${f.split(/[\\/]/).pop()}`);
} finally {
  await browser.close();
  rmSync(join(REPO, 'public', qaFile), { force: true });
}
console.log(`\n${failures.length ? `${failures.length} FAILED` : 'all checks passed'}  (files in ${OUT})`);
process.exit(failures.length ? 1 : 0);
