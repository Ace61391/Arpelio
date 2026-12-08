import Link from 'next/link';
import { RELATED_LINK } from '@/components/RelatedLink';
import { BTN_SECONDARY_SM } from '@/components/buttons';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NoteCell from '@/components/NoteCell';
import PrintSheet, { SheetHeader, SheetControls, SheetFooter } from '@/components/PrintSheet';
import { INSTRUMENTS, labelOf } from '@/data/instruments';
import { getInstrumentData } from '@/data/loader';
import { SITE_URL, OG_BASE } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import { scalePages, startName, sentenceName, notesParam, isTransposing } from '@/data/musicPages';
import { concertChart, FIRST_FIVE_CONCERT } from '@/lib/concertChart';
import { spokenNote, prettyInstrumentName } from '@/lib/noteSlug';
import { fingeringLabel } from '@/lib/fingeringWords';

// /first-five-notes: concert B♭ C D E♭ F for the six band instruments on one landscape page (spec §6).
// concertChart() leaves out hidden instruments and recorder.
const TITLE = 'First Five Notes for Band – Fingering Chart';
const DESCRIPTION = 'Concert B♭, C, D, E♭ and F for flute, trumpet, French horn, trombone, euphonium and tuba: the note each player reads and its fingering, on one page.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/first-five-notes` },
  openGraph: {
    ...OG_BASE, title: `${TITLE} | Arpelio`, description: DESCRIPTION, url: `${SITE_URL}/first-five-notes`, type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'First five notes for beginning band — Arpelio' }],
  },
  twitter: { card: 'summary_large_image', title: `${TITLE} | Arpelio`, description: DESCRIPTION, images: ['/og-image.png'] },
};

const crumbs = [{ name: 'Home', href: '/' }, { name: 'First five notes', href: '/first-five-notes' }];
const h2Cls = 'text-xl sm:text-2xl font-bold text-ink tracking-tight mb-3';

// "Horn players read F, G, A, B♭, C."
const playerName = inst => (inst.id === 'french-horn' ? 'Horn' : startName(inst));

function subLine(meta) {
  const clef = `${meta.clef === 'bass' ? 'bass' : 'treble'} clef`;
  if (meta.id === 'bb-tuba') return `BB♭ tuba · concert pitch · ${clef}`; // the fingerings depend on the tuba's key
  if (!isTransposing(meta)) return `Concert pitch · ${clef}`;
  const t = prettyInstrumentName(meta.transposition);
  return meta.id === 'french-horn' ? `Horn in ${t} · ${clef}` : `Reads in ${t} · ${clef}`;
}

export default function FirstFiveNotesPage() {
  const instruments = INSTRUMENTS.map(i => ({ ...i, ...getInstrumentData(i.id) }));
  const chart = concertChart(FIRST_FIVE_CONCERT, instruments);
  const byId = Object.fromEntries(instruments.map(i => [i.id, i]));
  const scaleIds = new Set(scalePages().filter(p => p.scales.some(s => s.concertKey.slug === 'b-flat-major')).map(p => p.inst.id));

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbList(crumbs) }} />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-6 md:py-8 max-w-[1160px] mx-auto print:p-0 print:max-w-none">
        <Breadcrumb items={crumbs} />

        <PrintSheet className="sheet-landscape">
          <SheetHeader>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight print:text-[18pt] print:leading-tight">
              Beginning band first five notes: concert B♭, C, D, E♭, F
            </h1>
            <p className="mt-2 text-sm text-body print:text-[10pt] print:text-black print:mt-[0.04in]">
              Fingerings for flute, trumpet, French horn, trombone, euphonium and tuba
            </p>
            <p className="mt-1 text-xs text-muted print:text-[8pt]">
              {'Clarinet and saxophone are not on Arpelio yet. Recorder is not a band instrument: see the '}
              <Link href="/instruments/recorder" className="text-accent hover:underline print:text-muted print:no-underline">recorder fingering chart</Link>
            </p>
          </SheetHeader>

          <SheetControls>
            <span className="text-sm text-muted">Prints landscape. If your print dialog shows Portrait, choose Landscape.</span>
          </SheetControls>

          <div className="overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 print:overflow-visible">
            <table className="w-full min-w-[900px] table-fixed border-collapse print:min-w-0">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-white w-[150px] px-2 py-2 text-left print:static print:w-[1.2in] print:py-[0.03in]">
                    <span className="sr-only">Instrument</span>
                  </th>
                  {chart.notes.map(n => (
                    <th key={n.name} scope="col" className="text-left px-2 py-2 print:py-[0.03in]">
                      <span className="block text-xs uppercase tracking-wide text-muted print:inline print:mr-[0.06in] print:text-[7pt]">Concert</span>
                      <span className="text-xl font-extrabold text-ink print:text-[12pt]">{n.spoken.symbol}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chart.byInstrument.map(row => {
                  const inst = byId[row.id];
                  const meta = inst.instrument;
                  const wide = row.id === 'flute' || row.id === 'trombone';
                  const present = row.cells.filter(c => c.written);
                  const rowSpan = present.length ? { low: present[0].written, high: present[present.length - 1].written } : null;
                  return (
                    <tr key={row.id}>
                      <th scope="row" id={row.id}
                        className="sticky left-0 z-10 bg-white w-[150px] px-2 py-2 text-left align-middle border-t border-line print:static print:w-[1.2in] print:px-[0.05in] print:py-[0.03in] print:border-gray-400">
                        <Link href={`/instruments/${row.id}`} className="inline-flex items-center min-h-6 font-bold text-ink hover:text-accent print:min-h-0 print:text-[10pt] print:leading-tight">{labelOf(inst)}</Link>
                        <span className="block text-xs text-muted font-normal print:text-[7pt] print:leading-tight">{subLine(meta)}</span>
                      </th>
                      {row.cells.map((c, k) => (
                        <td key={k} className="p-1 print:p-[0.02in] border-t border-l border-line align-top print:border-gray-400">
                          {c.written ? (
                            <NoteCell
                              instrumentId={row.id} clef={meta.clef === 'bass' ? 'bass' : 'treble'} label={c.spoken.symbol}
                              written={c.written} elements={c.fingering.primary.elements} text={c.fingering.primary.text_notation}
                              span={rowSpan} layout="inline" staffWidth={48} staffClass="h-[68px] w-auto print:h-[0.5in] shrink-0"
                              diagramClass={wide ? 'flex-1 min-w-0' : 'flex-1 min-w-0 max-w-[96px] print:max-w-[0.9in]'}
                              href={`/instruments/${row.id}/${c.slug}`} srLabel={fingeringLabel(row.id, c.fingering.primary, c.spoken.symbolWithOctave)}
                              className="block rounded-lg p-1.5 hover:bg-[#f8f9fb] transition-colors print:p-[0.03in] print:break-inside-avoid"
                            />
                          ) : (
                            <div className="p-1.5">
                              <span className="block text-2xl text-muted">—</span>
                              <span className="block text-xs text-muted">Not on the {sentenceName(inst)} chart</span>
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <SheetFooter>
            <p>Each box shows the note the player reads (written pitch). Every row plays the same five concert pitches, in the octave that suits the instrument. · arpelio.com</p>
          </SheetFooter>
        </PrintSheet>

        <div className="print:hidden">
          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>What each instrument reads for concert B♭ to F</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-body max-w-prose">
              {chart.byInstrument.map(row => (
                <li key={row.id}>
                  {`${playerName(byId[row.id])} players read ${row.cells.filter(c => c.written).map(c => spokenNote(c.written).symbol).join(', ')}.`}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>Print a first-five worksheet for one section</h2>
            {/* One row per instrument: name, then two equal buttons; the columns line up at every width. Below sm
                the name takes its own line and the two buttons share the next, so nothing overflows at 320. */}
            <ul className="max-w-2xl border-b border-line">
              {chart.byInstrument.map(row => {
                const cells = row.cells.filter(c => c.written);
                return (
                  <li key={row.id} className="grid grid-cols-2 sm:grid-cols-[1fr_auto_auto] items-center gap-2 sm:gap-3 py-3 border-t border-line">
                    <span className="col-span-2 sm:col-span-1 min-w-0 text-base font-bold text-ink">{labelOf(byId[row.id])}</span>
                    <Link href={`/builder?instrument=${row.id}&mode=reference&notes=${notesParam(cells.map(c => c.chartWritten))}`} className={BTN_SECONDARY_SM}>
                      <span className="sr-only">{labelOf(byId[row.id])} </span>Worksheet
                    </Link>
                    <Link href={`/sight-reading?inst=${row.id}&notes=${notesParam(cells.map(c => c.written))}`} className={BTN_SECONDARY_SM}>
                      <span className="sr-only">{labelOf(byId[row.id])} </span>Sight-reading
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-10 md:mt-12">
            <h2 className={h2Cls}>Concert B♭ major scale for every instrument</h2>
            <ul className="flex flex-wrap gap-2">
              {chart.byInstrument.filter(row => scaleIds.has(row.id)).map(row => (
                <li key={row.id}>
                  <Link href={`/scales/${row.id}/b-flat-major`} className={RELATED_LINK}>
                    {`${labelOf(byId[row.id])}: concert B♭ major`}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
