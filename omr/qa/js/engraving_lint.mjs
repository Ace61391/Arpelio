// Engraving + function lint for the /import page, in real Chrome.
//
// For every fixture x every visible instrument, load the page (dev server must be
// running), let it engrave, and check every page:
//   overlaps   fingering column vs any notation ink (notes, stems, slurs, dynamics,
//              staff lines, bar numbers, titles, headers); column vs column;
//              running header vs music
//   bounds     everything on the sheet; fingerings clear of the bottom margin
//   rules      staff height 7-10 mm; side margins >= 0.5 in; title on page 1;
//              running header + page number on pages 2+
//   function   every note gets a fingering (or is flagged out of range)
//
// usage: node engraving_lint.mjs <report-name> [--only substr] [--inst id,id]
import puppeteer from 'puppeteer-core';
import { copyFileSync, readdirSync, rmSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const TRUTH = join(HERE, '..', 'fixtures', 'truth');
const PUBLIC = join(REPO, 'public');
const REPORTS = join(HERE, '..', 'reports');
const CHROME = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.SITE_URL || 'http://localhost:3000';
const INSTRUMENTS = ['recorder', 'flute', 'bb-trumpet', 'french-horn', 'trombone', 'euphonium', 'bb-tuba'];

const args = process.argv.slice(2);
const name = args[0] || 'engraving';
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
const selftest = args.includes('--selftest');
const insts = args.includes('--inst') ? args[args.indexOf('--inst') + 1].split(',') : INSTRUMENTS;

// Runs inside the page.
function lintPage(plant) {
  const TOL = 0.75; // px: anti-aliasing slack
  const svgs = [...document.querySelectorAll('.score-pages svg')].filter(s => !s.parentElement.closest('svg'));
  const issues = [];
  if (plant) {
    // self-test: drag the first column up onto the middle of its staff; the lint must catch it
    const c = document.querySelector('.arpelio-fingering');
    const t = c.getAttribute('transform').match(/translate\(([-\d.]+),([-\d.]+)\)/);
    const svg = c.ownerSVGElement;
    const line = [...svg.querySelector('.staffline').querySelectorAll('path')].find(p => p.getBBox().width > 100);
    const box = line.getBBox();
    c.setAttribute('transform', `translate(${t[1]},${(box.y - 15).toFixed(1)})`);
  }
  const rectOf = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const hit = (a, b) => a.x + TOL < b.x + b.w && b.x + TOL < a.x + a.w && a.y + TOL < b.y + b.h && b.y + TOL < a.y + a.h;
  const label = e => (e.textContent || e.getAttribute('class') || e.tagName).trim().slice(0, 24);
  let staffMm = null;
  svgs.forEach((svg, pi) => {
    const page = rectOf(svg);
    const pxPerIn = page.w / 8.5;
    const ink = [...svg.querySelectorAll('path, text, rect, line, polygon, ellipse, circle')]
      .filter(e => !e.closest('.arpelio-overlay') && !(e.tagName === 'rect' && e.parentElement === svg)) // page background
      .map(e => ({ e, r: rectOf(e) })).filter(o => o.r.w > 0 || o.r.h > 0);
    const cols = [...svg.querySelectorAll('.arpelio-fingering')].map(e => ({ e, r: rectOf(e) }));
    const headers = [...svg.querySelectorAll('.arpelio-header text')].map(e => ({ e, r: rectOf(e) }));
    // staff height from the first stave's 5 lines
    // staff height = distance between the outer lines of the first 5-line staff
    // (OSMD's .staffline group also holds the notes, so measure its line paths only)
    const stave = svg.querySelector('.staffline');
    if (stave && staffMm === null) {
      const lines = [...stave.querySelectorAll('path')].map(rectOf).filter(r => r.w > 100 && r.h < 3);
      if (lines.length >= 5) {
        // every bar draws its own line segments: de-duplicate the y positions
        const ys = [...new Set(lines.map(r => Math.round(r.y + r.h / 2)))].sort((a, b) => a - b).slice(0, 5);
        staffMm = (ys[4] - ys[0]) / pxPerIn * 25.4;
      }
    }
    for (const c of cols) {
      for (const o of ink) if (hit(c.r, o.r)) issues.push({ page: pi + 1, kind: 'column-vs-ink', what: `${label(c.e.querySelector('text'))} × ${label(o.e)}` });
      if (c.r.y + c.r.h > page.y + page.h - 0.25 * pxPerIn) issues.push({ page: pi + 1, kind: 'column-in-bottom-margin', what: label(c.e.querySelector('text')) });
      if (c.r.x < page.x || c.r.x + c.r.w > page.x + page.w) issues.push({ page: pi + 1, kind: 'column-off-page', what: label(c.e.querySelector('text')) });
    }
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
      if (hit(cols[i].r, cols[j].r)) issues.push({ page: pi + 1, kind: 'column-vs-column', what: `${label(cols[i].e.querySelector('text'))} × ${label(cols[j].e.querySelector('text'))}` });
    }
    for (const h of headers) for (const o of ink) if (hit(h.r, o.r)) issues.push({ page: pi + 1, kind: 'header-vs-ink', what: `${label(h.e)} × ${label(o.e)}` });
    const minX = Math.min(...ink.map(o => o.r.x)) - page.x;
    const maxX = page.x + page.w - Math.max(...ink.map(o => o.r.x + o.r.w));
    if (minX < 0.5 * pxPerIn - 1 || maxX < 0.5 * pxPerIn - 1) issues.push({ page: pi + 1, kind: 'side-margin', what: `${(minX / pxPerIn).toFixed(2)}in / ${(maxX / pxPerIn).toFixed(2)}in` });
    if (pi > 0 && headers.length < 2) issues.push({ page: pi + 1, kind: 'missing-running-header', what: '' });
  });
  if (staffMm !== null && (staffMm < 7 || staffMm > 10)) issues.push({ page: 1, kind: 'staff-size', what: `${staffMm.toFixed(1)} mm` });
  const titleText = svgs[0] ? [...svgs[0].querySelectorAll('text')].some(t => t.getAttribute('font-size') && parseFloat(t.getAttribute('font-size')) >= 20) : false;
  if (!titleText) issues.push({ page: 1, kind: 'missing-title', what: '' });
  const stats = (document.body.innerText.match(/[^\n]*notes matched[^\n]*/) || [''])[0];
  const m = /(\d+)\/(\d+) notes matched/.exec(stats);
  return { pages: svgs.length, staffMm: staffMm && +staffMm.toFixed(2), matched: m ? +m[1] : null, total: m ? +m[2] : null, stats, issues };
}

// --sight: lint the sight-reading builder instead (/sight-reading), four sheets per instrument
// covering presets, rhythm levels, time signatures, fingering modes and note names.
async function sightCases() {
  const ROOT = join(HERE, '..', '..', '..');
  const { presetsFor, noteName } = await import(pathToFileURL(join(ROOT, 'src', 'lib', 'sightReading.js')).href);
  const { parseNoteName } = await import(pathToFileURL(join(ROOT, 'src', 'lib', 'instrumentPart.js')).href);
  const cases = [];
  for (const inst of insts.length === INSTRUMENTS.length ? [...INSTRUMENTS, 'clarinet', 'saxophone'] : insts) {
    const d = JSON.parse(readFileSync(join(ROOT, 'src', 'data', `${inst}.json`), 'utf8'));
    const chart = d.fingerings.map(f => ({ midi: parseNoteName(f.note.written), concert: parseNoteName(f.note.concert), beginner: Boolean(f.pedagogy?.beginner_note) }));
    const r = d.instrument.range;
    const presets = presetsFor(inst, chart, { low: parseNoteName(r.beginner_low.written), high: parseNoteName(r.beginner_high.written) });
    const notes = id => (presets.find(x => x.id === id) || presets[0]).notes.map(m => noteName(m)).join(',');
    const big = presets.find(x => ['scale', 'cscale'].includes(x.id))?.id;
    for (const [tag, q] of [
      ['a-start', { notes: notes(inst === 'recorder' ? 'bag' : 'first5'), rhythm: 1, time: '4/4', bars: 8, ex: 4, hints: 'all', names: 0, leap: 2 }],
      ['b-scale-eighths', { notes: notes(big), rhythm: 3, time: '3/4', bars: 8, ex: 4, hints: 'all', names: 1, leap: 2 }],
      ['c-beginner-dotted', { notes: notes('beginner'), rhythm: 4, time: '4/4', bars: 16, ex: 2, hints: 'first', names: 1, leap: 4 }],
      ['d-short-none', { notes: notes('first5'), rhythm: 2, time: '2/4', bars: 4, ex: 8, hints: 'none', names: 0, leap: 1 }],
    ]) cases.push({ label: tag, inst, url: `${BASE}/sight-reading?${new URLSearchParams({ inst, ...q, code: 'QA' + tag.length + inst.length })}` });
  }
  return cases;
}

const sight = args.includes('--sight');
const fixtures = sight ? [] : readdirSync(TRUTH).filter(f => f.endsWith('.musicxml') && f.includes(only)).sort();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
const results = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1000 });
  for (const c of sight ? await sightCases() : []) {
    await page.goto(c.url, { waitUntil: 'networkidle0', timeout: 120000 });
    let res;
    try {
      await page.waitForFunction(() => document.querySelector('[data-stats]') && document.querySelector('.score-pages svg'), { timeout: 60000 });
      res = await page.evaluate(lintPage, selftest);
    } catch (e) {
      res = { pages: 0, issues: [{ kind: 'render-failed', what: String(e.message || e).slice(0, 120) }] };
    }
    results.push({ fixture: c.label, inst: c.inst, url: c.url, ...res });
    console.log(`${c.label.padEnd(20)} ${c.inst.padEnd(12)} pages=${res.pages} staff=${res.staffMm}mm issues=${res.issues.length} ${[...new Set(res.issues.map(i => i.kind))].join(',')}`);
  }
  for (const f of fixtures) {
    const pub = `__qa_${f}`;
    copyFileSync(join(TRUTH, f), join(PUBLIC, pub));
    for (const inst of insts) {
      await page.goto(`${BASE}/import?qa=${encodeURIComponent(pub)}&inst=${inst}`, { waitUntil: 'networkidle0', timeout: 120000 });
      let res;
      try {
        await page.waitForFunction(() => document.querySelector('.arpelio-overlay') && /notes matched/.test(document.body.innerText), { timeout: 60000 });
        res = await page.evaluate(lintPage, selftest);
      } catch (e) {
        res = { pages: 0, issues: [{ kind: 'render-failed', what: String(e.message || e).slice(0, 120) }] };
      }
      if (res.total != null && res.matched !== res.total) res.issues.push({ kind: 'notes-without-fingering', what: `${res.total - res.matched} of ${res.total}` });
      results.push({ fixture: f.replace('.musicxml', ''), inst, ...res });
      const kinds = [...new Set(res.issues.map(i => i.kind))];
      console.log(`${f.padEnd(34)} ${inst.padEnd(12)} pages=${res.pages} staff=${res.staffMm}mm notes=${res.matched}/${res.total} issues=${res.issues.length} ${kinds.join(',')}`);
    }
    rmSync(join(PUBLIC, pub), { force: true });
  }
} finally {
  await browser.close();
  for (const f of readdirSync(PUBLIC)) if (f.startsWith('__qa_') && f.endsWith('.musicxml') && fixtures.includes(f.slice(5))) rmSync(join(PUBLIC, f), { force: true });
}

mkdirSync(REPORTS, { recursive: true });
writeFileSync(join(REPORTS, `${name}.json`), JSON.stringify(results, null, 2));
const byKind = {};
for (const r of results) for (const i of r.issues) byKind[i.kind] = (byKind[i.kind] || 0) + 1;
const clean = results.filter(r => !r.issues.length).length;
const lines = [`# Engraving lint: ${name}`, '', `${clean}/${results.length} renders with zero issues.`, '', '| issue | count |', '|---|---|',
  ...Object.entries(byKind).map(([k, n]) => `| ${k} | ${n} |`), '', '| fixture | instrument | pages | staff mm | notes | issues |', '|---|---|---|---|---|---|',
  ...results.map(r => `| ${r.fixture} | ${r.inst} | ${r.pages} | ${r.staffMm} | ${r.matched}/${r.total} | ${r.issues.slice(0, 4).map(i => `${i.kind}${i.what ? ` (${i.what})` : ''}`).join('; ')}${r.issues.length > 4 ? ` +${r.issues.length - 4}` : ''} |`)];
writeFileSync(join(REPORTS, `${name}.md`), lines.join('\n'));
console.log(`\n${clean}/${results.length} clean`, byKind);
