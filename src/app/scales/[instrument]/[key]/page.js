import Link from 'next/link';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NoteCell from '@/components/NoteCell';
import PrintSheet, { SheetHeader, NameLine, SheetControls, SheetFooter } from '@/components/PrintSheet';
import { chartNameOf } from '@/data/instruments';
import { SITE_URL } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import {
  pageInstrument, scalePages, titleName, sentenceName, startName, isTransposing, isBand,
  keyTonic, scaleLabel, notesParam,
} from '@/data/musicPages';
import { availableScales, resolveConcertKey, scaleFor, CONCERT_MAJOR_KEYS } from '@/lib/scales';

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
      ? `Concert ${K} Major Scale for ${titleName(inst)} (Written ${W} Major) – Fingerings`
      : `${K} Major Scale for ${titleName(inst)} – Fingerings, Printable`,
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
  const description = w.transposing
    ? `Concert ${d.scale.concertKey.plain} scale for ${who}, written ${d.scale.writtenKey.plain}: one octave up and down with the note on the staff and the fingering under every note. Prints on one page.`
    : `${d.scale.concertKey.plain[0].toUpperCase()}${d.scale.concertKey.plain.slice(1)} scale for ${who}: one octave up and down with the note on the staff and the fingering under every note. Prints on one page.`;
  return {
    title: w.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${w.title} | Arpelio`, description, url, type: 'article',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${w.title} — Arpelio` }],
    },
    twitter: { card: 'summary_large_image', title: `${w.title} | Arpelio`, description, images: ['/og-image.png'] },
  };
}

const groupLabel = 'text-[11px] font-bold uppercase tracking-wide text-[#7a8294] mb-2 mt-4 print:text-[8pt] print:text-black print:mb-[0.04in] print:mt-[0.1in]';
const otherCls = 'block text-sm font-semibold text-[#4a5060] px-4 py-3 rounded-lg border border-[#e5e8ed] bg-white hover:border-accent hover:text-accent transition-colors';
const h2Cls = 'text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3';
const secondaryBtn = 'border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors';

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
  const footerLine = `${recorder ? 'Soprano recorder' : inst.name} · ${sheetScaleWord} · Fingerings from Arpelio · arpelio.com`;

  const cell = (n, degree) => {
    const how = id === 'trombone' ? 'position' : 'fingering';
    const common = {
      instrumentId: id, clef: scale.instrument.clef, label: n.spoken.symbol, written: n.written,
      elements: n.fingering.primary.elements, text: n.fingering.primary.text_notation, span: sheetSpan,
      degree, caption: captionFor(n), href: `/instruments/${id}/${n.slug}`, ariaLabel: `${n.spoken.symbolWithOctave} ${how}: ${n.fingering.primary.text_notation}`,
    };
    if (rows) {
      return (
        <NoteCell {...common} layout="row" staffWidth={56}
          staffClass="h-[72px] w-auto shrink-0 print:h-[0.72in]"
          diagramClass="flex-1 min-w-0 print:flex-none print:w-[1.95in]"
          className="flex items-center gap-3 rounded-xl border border-[#e5e8ed] bg-white px-3 py-1.5 hover:border-accent transition-colors print:rounded-md print:border-gray-400 print:px-[0.06in] print:py-[0.03in] print:gap-[0.08in] print:break-inside-avoid" />
      );
    }
    return (
      <NoteCell {...common} layout="column" staffWidth={52}
        staffClass="h-[80px] w-auto print:h-[0.8in]"
        diagramClass={recorder ? 'w-[44px] md:w-[56px] print:w-[0.62in]' : 'w-full max-w-[84px] print:w-[0.8in]'}
        className="h-full flex flex-col items-center gap-1 rounded-xl border border-[#e5e8ed] bg-white px-1 py-2 hover:border-accent transition-colors print:rounded-md print:border-gray-400 print:py-[0.05in] print:break-inside-avoid" />
    );
  };

  const ascending = scale.ascending.map(n => ({ n, degree: n.degree === 1 && n !== scale.ascending[0] ? 8 : n.degree }));
  // The library repeats the tonic only at the top: ascending is degrees 1–8, descending 7 down to 1.
  const descendingDegrees = scale.descending.map(n => n.degree);

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main className="px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <Breadcrumb items={crumbs} />

        <PrintSheet>
          <SheetHeader>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight print:text-[18pt] print:leading-tight">{w.h1}</h1>
            <p className="mt-2 text-sm text-[#4a5060] print:text-[10pt] print:text-black print:mt-[0.06in]">{keyLine}</p>
            <p className="mt-1 text-xs text-[#6b7385] print:text-[9pt]">Accidentals are shown on every note.</p>
            <NameLine />
          </SheetHeader>

          <SheetControls>
            <span className="text-xs font-semibold text-[#7a8294] ml-2">Same scale for:</span>
            <ul className="flex flex-wrap gap-2">
              {withKey.map(x => (
                <li key={x.inst.id}>
                  <Link href={`/scales/${x.inst.id}/${keySlug}`} aria-current={x.inst.id === id ? 'page' : undefined}
                    className={`inline-block rounded-full text-xs font-semibold px-4 py-1.5 border transition-colors ${x.inst.id === id ? 'border-accent bg-accent-light text-accent' : 'border-[#e5e8ed] text-[#4a5060] hover:border-[#d0d4dc]'}`}>
                    {x.inst.shortName} ({x.s.writtenKey.name})
                  </Link>
                </li>
              ))}
            </ul>
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mt-1">
              <div className="flex flex-wrap gap-2 text-sm">
                {prev && <Link href={`/scales/${id}/${prev.concertKey.slug}`} className="font-semibold text-accent hover:underline">← {pagerText(prev)}</Link>}
                {prev && next && <span aria-hidden="true" className="text-[#d0d4dc]">|</span>}
                {next && <Link href={`/scales/${id}/${next.concertKey.slug}`} className="font-semibold text-accent hover:underline">{pagerText(next)} →</Link>}
              </div>
              <span className="text-xs text-[#7a8294]">Prints on one portrait page.</span>
            </div>
          </SheetControls>

          {sheetWarnings.length > 0 && (
            <div className="rounded-lg border border-warm bg-warm-light px-4 py-3 text-sm text-[#1a1d23] mb-4 print:border-gray-400 print:bg-white print:text-[9pt] print:px-[0.08in] print:py-[0.04in]">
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
              <ol className="grid grid-cols-4 md:grid-cols-8 gap-2 print:grid-cols-8 print:gap-[0.06in]">
                {ascending.map(({ n, degree }) => <li key={`a${n.midi}`}>{cell(n, degree)}</li>)}
              </ol>
              <h2 className={groupLabel}>Descending</h2>
              <ol className="grid grid-cols-4 md:grid-cols-8 gap-2 print:grid-cols-8 print:gap-[0.06in]">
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
              <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {withKey.filter(x => x.inst.id !== id).map(x => (
                  <li key={x.inst.id}>
                    <Link href={`/scales/${x.inst.id}/${keySlug}`} className={otherCls}>
                      {x.inst.shortName} ({x.s.writtenKey.name})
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
                    <span aria-current="page" className="block text-sm font-semibold px-4 py-3 rounded-lg border border-accent bg-accent-light text-accent">{scaleLabel(meta, s)}</span>
                  ) : (
                    <Link href={`/scales/${id}/${s.concertKey.slug}`} className={otherCls}>{scaleLabel(meta, s)}</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>Practice this scale</h2>
            <div className="flex flex-wrap gap-3">
              <Link href={`/builder?instrument=${id}&mode=fill&notes=${notesParam(scale.ascending.map(n => n.chartWritten))}`}
                className="bg-accent hover:bg-accent-hover text-white rounded-lg px-5 py-2.5 font-bold text-sm transition-colors">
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
