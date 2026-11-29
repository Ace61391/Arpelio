// QA-only: engrave MusicXML with Verovio in different music fonts, as PNG pages.
// usage: node render_verovio.mjs <in.musicxml> <out_dir> <font> [dpi]
// Fonts: Leipzig (default Verovio look), Bravura, Gootville, Petaluma (hand-copied look), Leland
import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';
import { Resvg, initWasm } from '@resvg/resvg-wasm';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';

const [, , input, outDir, font = 'Leipzig', dpiArg = '200'] = process.argv;
const dpi = parseInt(dpiArg, 10);
const require = createRequire(import.meta.url);
await initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
const VerovioModule = await createVerovioModule();
const tk = new VerovioToolkit(VerovioModule);
// Letter page, 10ths of mm: 2159 x 2794
tk.setOptions({ font, pageWidth: 2159, pageHeight: 2794, pageMarginLeft: 120, pageMarginRight: 120, pageMarginTop: 120, scale: 40, adjustPageHeight: false, footer: 'none', header: 'auto' });
tk.loadData(readFileSync(input, 'utf8'));
mkdirSync(outDir, { recursive: true });
const stem = basename(input).replace(/\.(musicxml|xml)$/, '');
const pages = tk.getPageCount();
const widthPx = Math.round(8.5 * dpi);
const out = [];
for (let p = 1; p <= pages; p++) {
  const svg = tk.renderToSVG(p);
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: widthPx }, background: 'white' }).render().asPng();
  const f = join(outDir, `${stem}.${font.toLowerCase()}-${p}.png`);
  writeFileSync(f, png);
  out.push(f);
}
console.log(JSON.stringify(out));
