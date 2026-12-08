import Link from 'next/link';
import { RELATED_LINK } from '@/components/RelatedLink';
import { BTN_SECONDARY } from '@/components/buttons';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NoteCell from '@/components/NoteCell';
import PrintSheet, { SheetHeader, NameLine, SheetControls, SheetFooter } from '@/components/PrintSheet';
import { chartNameOf, labelOf, fullNameOf } from '@/data/instruments';
import { SITE_URL, OG_BASE } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import {
  pageInstrument, scalePages, titleName, sentenceName, startName, isTransposing, isBand,
  keyTonic, scaleLabel, notesParam,
} from '@/data/musicPages';
import { availableScales, resolveConcertKey, scaleFor, scaleSummary, CONCERT_MAJOR_KEYS } from '@/lib/scales';
import { fingeringLabel } from '@/lib/fingeringWords';

// /scales/{instrument}/{key}: a one-octave major scale, up and down, with a fingering under every note, on one
// portrait page (spec §3). Pages exist only for availableScales(); other spellings of a key (F♯ major,
// A♯ major, ...) redirect to its page in next.config.js (src/data/redirects.json).
export const dynamicParams = false;

export function generateStaticParams() {
  const out = [];
  for (const { inst, scales } of scalePages()) {
    for (const s of scales) {
      out.push({ instrument: inst.id, key: s.concertKey.slug });
    }
  }
  return out;
}

function load(params) {
  const p = pageInstrument(params.instrument);
  if (!p) return null;
  const r = resolveConcertKey(params.key);
  if (!r?.key) return null;
  const scale = scaleFor(p.meta, p.fingerings, r.key.slug);
  if (!scale) return null;
  return { ...p, resolved: r, scale };
}

function words(d) {
  const { inst, meta, scale } = d;
  const K = keyTonic(scale.concertKey);
  const W = keyTonic(scale.writtenKey);
  const transposing = isTransposing(meta);
  return {
    K, W, transposing,
    title: transposing
      ? `${titleName(inst)} Concert ${K} Major Scale (Written ${W})`
      : `${K} Major Scale for ${titleName(inst)} – Fingerings`,
    h1: transposing
      ? `Concert ${K} major scale for ${sentenceName(inst)} (written ${W} major)`
      : `${K} major scale for ${sentenceName(inst)} with fingerings`,
    crumb: transposing ? `Concert ${K} major` : `${K} major`,
  };
}

export function generateMetadata({ params }) {
  const d = load(params);
  if (!d) return { title: 'Scale Not Found' };
  const w = words(d);
  const url = `${SITE_URL}/scales/${d.inst.id}/${d.scale.concertKey.slug}`;
  const who = d.inst.id === 'recorder' ? 'soprano recorder' : sentenceName(d.inst);
  const { scale } = d;
  // "2 flats (B♭, E♭)" -> "2 flats"
  const sig = scale.writtenKey.signatureWords.replace(/\s*\(.*\)$/, '');
  const lo = scale.ascending[0].spoken.symbolWithOctave;
  const hi = scale.ascending[7].spoken.symbolWithOctave;
  const description = w.transposing
    ? `Concert ${w.K} major scale for ${who}, written ${w.W} major (${sig}). ${lo} to ${hi}, up and down, with a fingering under every note. Prints on one page.`
    : `${w.K} major scale for ${who} (${sig}): ${lo} to ${hi}, up and down, with a fingering under every note. Prints on one page.`;
  return {
    title: w.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...OG_BASE, title: `${w.title} | Arpelio`, description, url, type: 'article',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${w.title} — Arpelio` }],
    },
    twitter: { card: 'summary_large_image', title: `${w.title} | Arpelio`, description, images: ['/og-image.png'] },
  };
}

const groupLabel = 'text-xs font-bold uppercase tracking-wide text-muted mb-2 mt-4 print:text-[8pt] print:text-black print:mb-[0.04in] print:mt-[0.1in]';
const h2Cls = 'text-xl sm:text-2xl font-bold text-ink tracking-tight mb-3';
const secondaryBtn = BTN_SECONDARY;

export default function ScaleSheetPage({ params }) {
  const d = load(params);
  if (!d) notFound();
  const { inst, meta, fingerings, scale } = d;

  const id = inst.id;
  const recorder = id === 'recorder';
  const w = words(d);
  const keySlug = scale.concertKey.slug;
  const rows = id === 'flute' || id === 'trombone';

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Scales', href: '/scales' },
    { name: `${startName(inst)} scales`, href: `/scales/${id}` },
    { name: w.crumb, href: `/scales/${id}/${keySlug}` },
  ];

  const sig = scale.writtenKey.signatureWords;
  const keyLine = w.transposing
    ? `Written key: ${w.W} major, ${sig} · Sounds concert ${w.K} major · One octave, up and down`
    : `Key signature: ${sig} · One octave, up and down`;

  // Library warnings: white-key enharmonics are captions on their cells; anything else is sheet level.
  const noteWarnings = scale.warnings.filter(x => x.type === 'white-key-enharmonic');
  const sheetWarnings = scale.warnings.filter(x => x.type !== 'white-key-enharmonic');
  const captionFor = n => noteWarnings.find(x => x.written === n.spoken.symbol)?.text;

  // Every other instrument offering this key, and this instrument's own keys for the pager and list
  const all = scalePages();
  const withKey = all.map(x => ({ ...x, s: x.scales.find(s => s.concertKey.slug === keySlug) })).filter(x => x.s);
  const mine = availableScales(meta, fingerings);
  const idx = mine.findIndex(s => s.concertKey.slug === keySlug);
  const prev = idx > 0 ? mine[idx - 1] : null;
  const next = idx < mine.length - 1 ? mine[idx + 1] : null;
  const pagerText = s => (w.transposing ? `Concert ${s.concertKey.name} (written ${s.writtenKey.name})` : s.concertKey.name);

  const sheetSpan = { low: scale.ascending[0].written, high: scale.ascending[7].written };
  const sheetScaleWord = recorder ? `${w.K} major scale` : `Concert ${w.K} major scale`;
  const footerLine = `${recorder ? 'Soprano recorder' : fullNameOf(inst)} · ${sheetScaleWord} · Fingerings from Arpelio · arpelio.com`;

  // Row sheets (flute, trombone): the name column is as wide as the longest shorthand on this sheet in
  // JetBrains Mono (0.6 em per character: 12 px on screen, 8 pt in print), and never narrower than before.
  const longest = Math.max(...[...scale.ascending, ...scale.descending].map(n => n.fingering.primary.text_notation.length));
  const textWidth = { screen: Math.max(84, Math.ceil(longest * 7.2) + 4), print: Math.max(0.85, Math.ceil((longest * 6.4 + 4) / 96 * 100) / 100) };

  const cell = (n, degree) => {
    const common = {
      instrumentId: id, clef: scale.instrument.clef, label: n.spoken.symbol, written: n.written,
      elements: n.fingering.primary.elements, text: n.fingering.primary.text_notation, span: sheetSpan,
      degree, caption: captionFor(n), href: `/instruments/${id}/${n.slug}`,
      srLabel: fingeringLabel(id, n.fingering.primary, n.spoken.symbolWithOctave),
    };
    if (rows) {
      // Below sm the diagram takes its own line under name, shorthand and staff (up to 300 px wide; v46 review
      // M3: beside a 15-character shorthand it shrank to under 120 px). From sm, and in print, one line: the
      // diagram takes what the name column and staff leave (basis 0, so it never wraps) and shrinks rather than
      // run past the card when the name column is wide (v46 gate R1); 1.95 in at most in print, as before.
      // Screen-width variants (sm:) come after print: in the CSS and a print page is 7.5 in wide, so the print
      // maximum needs !important.
      return (
        <NoteCell {...common} layout="row" staffWidth={56} textWidth={textWidth}
          staffClass="h-[72px] w-auto shrink-0 print:h-[0.72in]"
          diagramClass="basis-full w-full max-w-[300px] mx-auto mt-1 sm:mt-0 sm:mx-0 sm:max-w-none sm:basis-0 sm:flex-1 sm:min-w-0 print:mt-0 print:mx-0 print:basis-0 print:flex-1 print:min-w-0 print:!max-w-[1.95in]"
          className="flex flex-wrap items-center gap-x-3 rounded-xl border border-line bg-white px-3 py-1.5 hover:border-accent transition-colors sm:flex-nowrap print:flex-nowrap print:rounded-md print:border-gray-400 print:px-[0.06in] print:py-[0.03in] print:gap-[0.08in] print:break-inside-avoid" />
      );
    }
    // Recorder shorthand is 10 characters ("T 123|4567", 72 px in text-xs mono) and stays on one line
    // (QA v46 4): the recorder grid is 3 across below 420 px and 4 across up to lg (see columnGrid).
    return (
      <NoteCell {...common} layout="column" staffWidth={52}
        staffClass="h-[80px] w-auto print:h-[0.8in]"
        diagramClass={recorder ? 'w-[44px] md:w-[56px] print:w-[0.62in]' : 'w-full max-w-[84px] print:max-w-[0.76in]'}
        classes={{ text: 'font-mono text-xs font-semibold text-ink text-center leading-tight whitespace-nowrap print:text-[9pt]' }}
        className={`h-full flex flex-col items-center gap-1 rounded-xl border border-line bg-white ${recorder ? 'px-0.5' : 'px-1'} py-2 hover:border-accent transition-colors print:rounded-md print:border-gray-400 print:px-[0.04in] print:py-[0.05in] print:break-inside-avoid`} />
    );
  };

  const columnGrid = `grid ${recorder ? 'grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-8' : 'grid-cols-4 md:grid-cols-8'} gap-2 print:!grid-cols-8 print:gap-[0.06in]`;
  const ascending = scale.ascending.map(n => ({ n, degree: n.degree === 1 && n !== scale.ascending[0] ? 8 : n.degree }));
  // The library repeats the tonic only at the top: ascending is degrees 1–8, descending 7 down to 1.
  const descendingDegrees = scale.descending.map(n => n.degree);

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <Breadcrumb items={crumbs} />

        <PrintSheet>
          <SheetHeader>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight print:text-[18pt] print:leading-tight">{w.h1}</h1>
            <p className="mt-2 text-sm text-body print:text-[10pt] print:text-black print:mt-[0.06in]">{keyLine}</p>
            <p className="mt-2 mx-auto max-w-[640px] text-sm text-ink leading-snug print:max-w-none print:text-[9pt] print:text-black print:mt-[0.04in]">{scaleSummary(scale, meta)}</p>
            <p className="mt-1 text-xs text-muted print:text-[9pt]">Accidentals are shown on every note.</p>
            <NameLine />
          </SheetHeader>

          <SheetControls>
            <span className="text-sm font-semibold text-muted ml-2">Same scale for:</span>
            <ul className="flex flex-wrap gap-2">
              {withKey.map(x => (
                <li key={x.inst.id}>
                  <Link href={`/scales/${x.inst.id}/${keySlug}`} aria-current={x.inst.id === id ? 'page' : undefined}
                    className={`inline-flex items-center rounded-full min-h-10 sm:min-h-9 px-4 text-sm font-semibold border whitespace-nowrap transition-colors ${x.inst.id === id ? 'border-accent bg-accent-light text-accent' : 'border-line bg-white text-body hover:border-[#c9ced8]'}`}>
                    {labelOf(x.inst)} ({x.s.writtenKey.name})
                  </Link>
                </li>
              ))}
            </ul>
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mt-1">
              <div className="flex flex-wrap gap-2 text-sm">
                {prev && <Link href={`/scales/${id}/${prev.concertKey.slug}`} className="inline-flex items-center min-h-11 font-semibold text-accent hover:underline">← {pagerText(prev)}</Link>}
                {prev && next && <span aria-hidden="true" className="h-4 w-px self-center bg-[#d0d4dc]" />}
                {next && <Link href={`/scales/${id}/${next.concertKey.slug}`} className="inline-flex items-center min-h-11 font-semibold text-accent hover:underline">{pagerText(next)} →</Link>}
              </div>
              <span className="text-xs text-muted">Prints on one portrait page.</span>
            </div>
          </SheetControls>

          {sheetWarnings.length > 0 && (
            <div className="rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-ink mb-4 print:border-gray-400 print:bg-white print:text-[9pt] print:px-[0.08in] print:py-[0.04in]">
              {sheetWarnings.map(x => <p key={x.type}>{x.text}</p>)}
            </div>
          )}

          {rows ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:gap-[0.2in]">
              <div>
                <h2 className={groupLabel}>Ascending</h2>
                <ol className="flex flex-col gap-1.5 print:gap-[0.04in]">
                  {ascending.map(({ n, degree }) => <li key={`a${n.midi}`}>{cell(n, degree)}</li>)}
                </ol>
              </div>
              <div>
                <h2 className={groupLabel}>Descending</h2>
                <ol className="flex flex-col gap-1.5 print:gap-[0.04in]">
                  {scale.descending.map((n, k) => <li key={`d${n.midi}`}>{cell(n, descendingDegrees[k])}</li>)}
                </ol>
              </div>
            </div>
          ) : (
            <>
              <h2 className={groupLabel}>Ascending</h2>
              <ol className={columnGrid}>
                {ascending.map(({ n, degree }) => <li key={`a${n.midi}`}>{cell(n, degree)}</li>)}
              </ol>
              <h2 className={groupLabel}>Descending</h2>
              <ol className={columnGrid}>
                {scale.descending.map((n, k) => <li key={`d${n.midi}`}>{cell(n, descendingDegrees[k])}</li>)}
              </ol>
            </>
          )}

          <SheetFooter>
            {sheetWarnings.map(x => <p key={x.type}>{x.text}</p>)}
            <p>{footerLine}</p>
          </SheetFooter>
        </PrintSheet>

        <div className="print:hidden">
          {withKey.length > 1 && (
            <section className="mt-10 md:mt-12">
              <h2 className={h2Cls}>{recorder ? `${w.K} major` : `Concert ${w.K} major`} for other instruments</h2>
              <ul className="flex flex-wrap gap-2">
                {withKey.filter(x => x.inst.id !== id).map(x => (
                  <li key={x.inst.id}>
                    <Link href={`/scales/${x.inst.id}/${keySlug}`} className={RELATED_LINK}>
                      {labelOf(x.inst)} ({x.s.writtenKey.name})
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>More {sentenceName(inst)} scales</h2>
            <ul className="flex flex-wrap gap-2">
              {mine.map(s => (
                <li key={s.concertKey.slug}>
                  {s.concertKey.slug === keySlug ? (
                    <span aria-current="page" className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-light px-4 text-sm font-semibold text-accent">{scaleLabel(meta, s)}</span>
                  ) : (
                    <Link href={`/scales/${id}/${s.concertKey.slug}`} className={RELATED_LINK}>{scaleLabel(meta, s)}</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>Practice this scale</h2>
            <div className="flex flex-wrap gap-3">
              <Link href={`/builder?instrument=${id}&mode=fill&notes=${notesParam(scale.ascending.map(n => n.chartWritten))}`}
                className={secondaryBtn}>
                Make a fingering quiz from this scale
              </Link>
              <Link href={`/sight-reading?inst=${id}&notes=${notesParam(scale.ascending.map(n => n.written))}`} className={secondaryBtn}>
                Sight-read in {w.W} major
              </Link>
              <Link href={`/scales/${id}`} className={secondaryBtn}>All {mine.length} {sentenceName(inst)} scales</Link>
              <Link href={`/instruments/${id}`} className={secondaryBtn}>{chartNameOf(inst)}</Link>
              {isBand(id) && keySlug === CONCERT_MAJOR_KEYS[0].slug && (
                <Link href="/first-five-notes" className={secondaryBtn}>Beginning band first five notes</Link>
              )}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
