// Functional QA for the sight-reading builder (/sight-reading), in real Chrome.
//
// Presets and note buttons, fingering/name modes, new sheets, links that
// reproduce a sheet exactly, MusicXML download (opened in MuseScore), playback
// with its highlight, instrument switching, the empty state, phone width, and
// no console errors. Needs the dev site on localhost:3000.
// usage: node sight_check.mjs
import puppeteer from 'puppeteer-core';
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const CHROME = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MSCORE = process.env.MSCORE || 'C:/Program Files/MuseScore 4/bin/MuseScore4.exe';
const BASE = process.env.SITE_URL || 'http://localhost:3000';
const OUT = join(tmpdir(), `arpelio-sight-check-${Date.now()}`);
mkdirSync(OUT, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures.push(msg); };

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const settle = async page => {
  await page.waitForFunction(() => document.querySelector('[data-stats]') && document.querySelector('.score-pages svg .arpelio-overlay, .score-pages svg'), { timeout: 90000 });
  await sleep(600); // a phrase may be redrawn once (3 + 1 bars -> 2 + 2)
  await page.waitForFunction(() => document.querySelector('[data-stats]'), { timeout: 90000 });
};
const sheetNotes = page => page.evaluate(() => [...document.querySelectorAll('.score-pages .vf-stavenote')].length);
const pressed = page => page.evaluate(() => [...document.querySelectorAll('[data-note][aria-pressed="true"]')].map(b => b.dataset.note));
const query = page => page.evaluate(() => Object.fromEntries(new URLSearchParams(location.search)));

try {
  const page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  // failed requests are checked by URL (Vercel Analytics only exists on Vercel, so it 404s locally)
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Download the React DevTools|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('/_vercel/insights/')) errors.push(`${r.status()} ${r.url()}`); });
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
  await page.setViewport({ width: 1280, height: 1000 });

  // 1) defaults
  await page.goto(`${BASE}/sight-reading`, { waitUntil: 'networkidle0' });
  await settle(page);
  check(JSON.stringify(await pressed(page)) === JSON.stringify(['G4', 'A4', 'B4']), 'recorder opens on B A G');
  check(await page.evaluate(() => /Sight-Reading: G A B/.test(document.querySelector('.score-pages').textContent)), 'sheet title names the notes');
  // once drawn, the sheet must stay still (no redraw loop)
  const redraws = await page.evaluate(() => new Promise(resolve => {
    let n = 0;
    const mo = new MutationObserver(() => n++);
    mo.observe(document.querySelector('.score-pages'), { childList: true, subtree: true });
    setTimeout(() => { mo.disconnect(); resolve(n); }, 2500);
  }));
  check(redraws === 0, `sheet is stable once drawn (${redraws} changes in 2.5 s)`);
  const cols = await page.evaluate(() => document.querySelectorAll('.arpelio-fingering svg').length);
  check(cols > 20, `fingering diagram under every note (${cols})`);

  // 2) presets and note buttons
  await page.click('[data-preset="bagcd"]');
  await settle(page);
  check(JSON.stringify(await pressed(page)) === JSON.stringify(['G4', 'A4', 'B4', 'C5', 'D5']), 'preset "B A G C D" selects five notes');
  await page.click('[data-note="E4"]');
  await settle(page);
  check((await query(page)).notes.split(',').includes('E4'), 'adding a note updates the link');
  const used = await page.evaluate(() => [...document.querySelectorAll('.arpelio-fingering svg')].map(s => s.getAttribute('aria-label')));
  check(used.length > 0, 'sheet redrawn with the new note set');

  // 3) fading support
  await page.click('[data-hints="first"]');
  await settle(page);
  const firstOnly = await page.evaluate(() => document.querySelectorAll('.arpelio-fingering svg').length);
  check(firstOnly > 0 && firstOnly <= 6, `"first time only" draws one diagram per note (${firstOnly})`);
  await page.click('[data-hints="none"]');
  await settle(page);
  check(await page.evaluate(() => document.querySelectorAll('.arpelio-fingering svg').length) === 0, '"none" draws no diagrams');
  await page.click('label:has(input[type=checkbox])');
  await settle(page);
  check(await page.evaluate(() => document.querySelectorAll('.arpelio-fingering text').length) > 10, 'note names can be shown on their own');

  // 4) new sheet, and a link that reproduces it
  const before = await query(page);
  const notesBefore = await page.evaluate(() => [...document.querySelectorAll('.arpelio-fingering text')].map(t => t.textContent).join(''));
  await page.click('[data-action="new"]');
  await settle(page);
  const after = await query(page);
  const notesAfter = await page.evaluate(() => [...document.querySelectorAll('.arpelio-fingering text')].map(t => t.textContent).join(''));
  check(before.code !== after.code && notesBefore !== notesAfter, `"New exercises" gives a new sheet (${before.code} -> ${after.code})`);
  const link = page.url();
  await page.goto('about:blank');
  await page.goto(link, { waitUntil: 'networkidle0' });
  await settle(page);
  const again = await page.evaluate(() => [...document.querySelectorAll('.arpelio-fingering text')].map(t => t.textContent).join(''));
  check(again === notesAfter, 'opening the link draws the identical sheet');

  // 5) download
  const n0 = readdirSync(OUT).length;
  await page.click('[data-download="sheet"]');
  for (let i = 0; i < 50 && readdirSync(OUT).filter(f => f.endsWith('.musicxml')).length <= n0; i++) await sleep(200);
  const file = readdirSync(OUT).find(f => f.endsWith('.musicxml'));
  check(Boolean(file), `MusicXML downloaded (${file})`);
  if (file) {
    const xml = readFileSync(join(OUT, file), 'utf8');
    check(xml.startsWith('<?xml') && xml.includes('<score-partwise'), 'download is standalone MusicXML');
    const pdf = join(OUT, 'recorder.pdf');
    try { execFileSync(MSCORE, ['-o', pdf, join(OUT, file)], { timeout: 180000, stdio: 'ignore' }); } catch { /* checked below */ }
    check((() => { try { return statSync(pdf).size > 1000; } catch { return false; } })(), 'MuseScore opens the download');
  }

  // 6) playback with a highlight that follows the notes
  await page.click('[data-action="play"]');
  await page.waitForSelector('.arpelio-playhead', { timeout: 8000 }).catch(() => {});
  const xs = [];
  for (let i = 0; i < 40; i++) { xs.push(await page.evaluate(() => document.querySelector('.arpelio-playhead')?.getAttribute('x'))); await sleep(150); }
  const seen = new Set(xs.filter(Boolean));
  check(seen.size >= 3 && xs.every(Boolean), `playback highlight follows the notes without flicker (${seen.size} notes in 6 s)`);
  await page.click('[data-action="play"]');
  await sleep(300);
  check(await page.evaluate(() => !document.querySelector('.arpelio-playhead') && /Play/.test(document.querySelector('[data-action="play"]').textContent)), 'Stop ends playback and clears the highlight');

  // 7) another instrument: band presets in written pitch, transposition declared in the download
  await page.select('select[name="instrument"]', 'bb-trumpet');
  await settle(page);
  check(JSON.stringify(await pressed(page)) === JSON.stringify(['C4', 'D4', 'E4', 'F4', 'G4']), 'trumpet opens on its first five notes (written C D E F G)');
  const n1 = readdirSync(OUT).filter(f => f.endsWith('.musicxml')).length;
  await page.click('[data-download="sheet"]');
  for (let i = 0; i < 50 && readdirSync(OUT).filter(f => f.endsWith('.musicxml')).length <= n1; i++) await sleep(200);
  const tpt = readdirSync(OUT).filter(f => f.endsWith('.musicxml')).map(f => join(OUT, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  check(tpt && readFileSync(tpt, 'utf8').includes('<chromatic>-2</chromatic>'), 'trumpet download declares B♭ transposition');
  await page.select('select[name="instrument"]', 'trombone');
  await settle(page);
  check(await page.evaluate(() => /2 flats/.test(document.querySelector('[data-stats]').textContent)), 'trombone first five get a 2-flat key signature');

  // 8) empty selection
  for (const n of await pressed(page)) await page.click(`[data-note="${n}"]`);
  await sleep(500);
  check(await page.evaluate(() => /Pick at least one note/.test(document.body.innerText) && !document.querySelector('.score-pages')), 'no notes: a clear prompt, no sheet');

  // 9) phone width
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${BASE}/sight-reading`, { waitUntil: 'networkidle0' });
  await settle(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, `no sideways scrolling on a phone (${overflow}px)`);

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
} finally {
  await browser.close();
}
console.log(`\n${failures.length ? `${failures.length} FAILED` : 'all checks passed'}  (files in ${OUT})`);
process.exit(failures.length ? 1 : 0);
