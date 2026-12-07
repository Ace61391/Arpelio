import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import InstrumentTile from '@/components/InstrumentTile';
import { SITE_URL } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import { scalePages, isBand, sentenceName } from '@/data/musicPages';
import { CONCERT_MAJOR_KEYS } from '@/lib/scales';
import { prettyInstrumentName } from '@/lib/noteSlug';

// /scales: the hub (spec §5). Every link here points at a sheet that availableScales() offers.
const TITLE = 'Concert Major Scales for Band – Printable Scale Sheets with Fingerings';
const DESCRIPTION = 'All 12 concert major scales for flute, trumpet, French horn, trombone, euphonium and tuba, plus 6 recorder scales: one octave with a fingering under every note, one printed page each.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/scales` },
  openGraph: {
    title: `${TITLE} | Arpelio`, description: DESCRIPTION, url: `${SITE_URL}/scales`, type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio scale sheets' }],
  },
  twitter: { card: 'summary_large_image', title: `${TITLE} | Arpelio`, description: DESCRIPTION, images: ['/og-image.png'] },
};

const crumbs = [{ name: 'Home', href: '/' }, { name: 'Scales', href: '/scales' }];
const h2Cls = 'text-xl font-extrabold text-[#1a1d23] tracking-tight mb-3';
const linkCls = 'font-semibold text-accent hover:underline';

const columnName = (inst, meta) => {
  const name = inst.id === 'french-horn' ? 'Horn' : inst.shortName;
  return meta.concert_pitch_offset ? `${name} (${prettyInstrumentName(meta.transposition)})` : name;
};

export default function ScalesHub() {
  const pages = scalePages();
  const band = pages.filter(p => isBand(p.inst.id));
  const recorder = pages.find(p => p.inst.id === 'recorder');
  // Recorder keys from fewest accidentals: C, G, F, D, B♭, A
  const recorderKeys = recorder
    ? [...recorder.scales].sort((a, b) => Math.abs(a.writtenKey.fifths) - Math.abs(b.writtenKey.fifths) || b.writtenKey.fifths - a.writtenKey.fifths)
    : [];
  const bandNames = band.map(p => sentenceName(p.inst));
  const bandList = `${bandNames.slice(0, -1).join(', ')} and ${bandNames[bandNames.length - 1]}`;

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main className="px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto">
        <Breadcrumb items={crumbs} />
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1a1d23] tracking-tight mb-3">Concert major scales for band, with fingerings</h1>
        <div className="text-sm text-[#4a5060] max-w-prose mb-8 space-y-2">
          <p>All 12 major scales for {bandList}, in band order from concert B♭. Each one prints on a single page with a name line.</p>
          <p>Clarinet and saxophone charts are not available yet.</p>
        </div>

        <section className="print:hidden">
          <h2 className={h2Cls}>Pick an instrument</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {pages.map(p => (
              <li key={p.inst.id}>
                <Link href={`/scales/${p.inst.id}`}
                  className="block h-full bg-white border border-[#e5e8ed] rounded-card p-4 hover:-translate-y-0.5 hover:border-[#d0d4dc] transition-all">
                  <InstrumentTile inst={p.inst} compact subtitle={`${p.scales.length} major scales`} />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 md:mt-12">
          <h2 className={h2Cls}>Concert key to written key for every band instrument</h2>
          <div className="overflow-x-auto border border-[#e5e8ed] rounded-card bg-white">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f8f9fb] text-xs uppercase tracking-wide text-[#7a8294]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold sticky left-0 bg-[#f8f9fb]">Concert key</th>
                  {band.map(p => <th key={p.inst.id} scope="col" className="px-4 py-3 font-bold whitespace-nowrap">{columnName(p.inst, p.meta)}</th>)}
                </tr>
              </thead>
              <tbody>
                {CONCERT_MAJOR_KEYS.map(k => (
                  <tr key={k.slug} className="border-t border-[#e5e8ed]">
                    <th scope="row" className="px-4 py-3 font-bold text-[#1a1d23] whitespace-nowrap sticky left-0 bg-white">{k.name}</th>
                    {band.map(p => {
                      const s = p.scales.find(x => x.concertKey.slug === k.slug);
                      return (
                        <td key={p.inst.id} className="px-4 py-3 whitespace-nowrap">
                          {s ? <Link href={`/scales/${p.inst.id}/${k.slug}`} className={linkCls}>{s.writtenKey.name}</Link> : <span className="text-[#b0b5c0]">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {recorderKeys.length > 0 && (
            <p className="text-sm text-[#4a5060] mt-4">
              Recorder scales (soprano recorder):{' '}
              {recorderKeys.map((s, i) => (
                <span key={s.concertKey.slug}>
                  {i > 0 && ', '}
                  <Link href={`/scales/recorder/${s.concertKey.slug}`} className={linkCls}>{s.concertKey.name}</Link>
                </span>
              ))}
            </p>
          )}
          <p className="text-sm mt-4">
            <Link href="/first-five-notes" className={linkCls}>Beginning band first five notes</Link>
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
