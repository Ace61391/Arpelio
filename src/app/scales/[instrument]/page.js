import Link from 'next/link';
import { notFound } from 'next/navigation';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import { chartNameOf } from '@/data/instruments';
import { SITE_URL } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import {
  PAGE_INSTRUMENTS, pageInstrument, scalePages, titleName, sentenceName, startName, isTransposing, isBand, keyTonic,
} from '@/data/musicPages';
import { availableScales } from '@/lib/scales';
import { transpositionInterval, spokenNote } from '@/lib/noteSlug';

// /scales/{instrument}: one card per scale sheet the library offers (spec §4).
export const dynamicParams = false;

export function generateStaticParams() {
  return PAGE_INSTRUMENTS.map(inst => ({ instrument: inst.id }));
}

function load(params) {
  const p = pageInstrument(params.instrument);
  if (!p) return null;
  return { ...p, scales: availableScales(p.meta, p.fingerings) };
}

function heading(d) {
  const { inst, meta, scales } = d;
  if (inst.id === 'recorder') return `Recorder scales: ${scales.length} major scales with fingerings`;
  return isTransposing(meta)
    ? `${startName(inst)} scales: all ${scales.length} concert major scales with fingerings`
    : `${startName(inst)} scales: all ${scales.length} major scales with fingerings`;
}

export function generateMetadata({ params }) {
  const d = load(params);
  if (!d) return { title: 'Scales Not Found' };
  const { inst, meta, scales } = d;
  const title = inst.id === 'recorder'
    ? `Recorder Scales – ${scales.length} Major Scales with Fingerings, Printable`
    : `${titleName(inst)} Scales – All ${scales.length} ${isTransposing(meta) ? 'Concert ' : ''}Major Scales with Fingerings`;
  const description = inst.id === 'recorder'
    ? `${scales.length} soprano recorder major scales (${scales.map(s => keyTonic(s.concertKey)).join(', ')}), one octave up and down with a fingering under every note. Each sheet prints on one page.`
    : `All ${scales.length} ${isTransposing(meta) ? 'concert ' : ''}major scales for ${sentenceName(inst)} in band order, one octave up and down with a fingering under every note. Each sheet prints on one page.`;
  const url = `${SITE_URL}/scales/${inst.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | Arpelio`, description, url, type: 'website',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${title} — Arpelio` }],
    },
    twitter: { card: 'summary_large_image', title: `${title} | Arpelio`, description, images: ['/og-image.png'] },
  };
}

const pill = 'inline-block rounded-full text-xs font-semibold px-4 py-1.5 border border-[#e5e8ed] text-[#4a5060] hover:border-[#d0d4dc] transition-colors';
const secondaryBtn = 'inline-block border border-accent text-accent rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-accent-light transition-colors';
const h2Cls = 'text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3';

export default function InstrumentScalesPage({ params }) {
  const d = load(params);
  if (!d) notFound();
  const { inst, meta, scales } = d;
  const id = inst.id;
  const recorder = id === 'recorder';
  const transposing = isTransposing(meta);

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Scales', href: '/scales' },
    { name: `${startName(inst)} scales`, href: `/scales/${id}` },
  ];

  // "Trumpet sounds a major second lower than written, so concert B♭ major is written C major."
  let transpositionLine = null;
  if (transposing) {
    const iv = transpositionInterval(meta.concert_pitch_offset);
    const bb = scales.find(s => s.concertKey.slug === 'b-flat-major') || scales[0];
    transpositionLine = `${startName(inst)} sounds ${iv.phrase} than written, so concert ${bb.concertKey.name} is written ${bb.writtenKey.name}.`;
  }
  const symbol = n => spokenNote(n).symbolWithOctave;

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main className="px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto">
        <Breadcrumb items={crumbs} />
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-3">{heading(d)}</h1>
        <div className="text-sm text-[#4a5060] max-w-prose mb-6 space-y-2">
          <p>Each scale is one octave up and down, with the note on the staff and the fingering under it. Each sheet prints on one page.</p>
          {transpositionLine && <p>{transpositionLine}</p>}
          {recorder && <p>Fingerings for soprano recorder. Alto recorder uses the same fingerings with different note names.</p>}
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {scales.map(s => {
            const sheetWarnings = s.warnings.filter(x => x.type !== 'white-key-enharmonic');
            const sig = s.writtenKey.signatureWords;
            return (
              <li key={s.concertKey.slug}>
                <Link href={`/scales/${id}/${s.concertKey.slug}`}
                  className="block h-full bg-white border border-[#e5e8ed] rounded-card p-5 hover:-translate-y-0.5 hover:border-[#d0d4dc] transition-all">
                  <span className="block text-lg font-bold text-[#1a1d23]">{transposing ? `Concert ${s.concertKey.name}` : s.concertKey.name}</span>
                  <span className="block text-sm text-[#4a5060]">{transposing ? `Written ${s.writtenKey.name} · ${sig}` : sig}</span>
                  <span className="block text-xs text-[#7a8294] mt-2">{symbol(s.range.low)} to {symbol(s.range.high)}</span>
                  {sheetWarnings.map(x => <span key={x.type} className="block text-xs text-[#8a6413] mt-1">{x.text}</span>)}
                </Link>
              </li>
            );
          })}
        </ol>

        <section className="mt-10 md:mt-12 print:hidden">
          <h2 className={h2Cls}>Scales for other instruments</h2>
          <ul className="flex flex-wrap gap-2">
            {scalePages().filter(x => x.inst.id !== id).map(x => (
              <li key={x.inst.id}><Link href={`/scales/${x.inst.id}`} className={pill}>{startName(x.inst)} scales</Link></li>
            ))}
          </ul>
        </section>

        <section className="mt-10 md:mt-12 print:hidden">
          <h2 className={h2Cls}>More for {sentenceName(inst)}</h2>
          <ul className="flex flex-wrap gap-2">
            <li><Link href={`/instruments/${id}`} className={secondaryBtn}>{chartNameOf(inst)}</Link></li>
            {isBand(id) && <li><Link href={`/first-five-notes#${id}`} className={secondaryBtn}>Beginning band first five notes</Link></li>}
            <li><Link href={`/sight-reading?inst=${id}`} className={secondaryBtn}>Sight-reading exercises for {sentenceName(inst)}</Link></li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
