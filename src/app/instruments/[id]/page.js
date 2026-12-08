import { notFound } from 'next/navigation';
import { getInstrument, chartNameOf, chartTitleOf } from '@/data/instruments';
import { SITE_URL, OG_BASE } from '@/data/site';
import { pageInstrument, isBand, startName } from '@/data/musicPages';
import { canonicalNoteSlug, noteTitle, spokenTitle } from '@/lib/noteSlug';
import { fingeringSentence, alternateWords, fluteBflatName } from '@/lib/fingeringWords';
import InstrumentChart from './InstrumentChart';
import AllNotesTable from './AllNotesTable';
import { showAlternatesOn } from './chartProse';

// Server wrapper for the chart: metadata and JSON-LD (moved here from layout.js so note pages below do not
// inherit them); the interactive chart is the client component InstrumentChart.

export function generateMetadata({ params }) {
  const inst = getInstrument(params.id);
  if (!inst || inst.hidden) return { title: 'Instrument Not Found' };

  // The root layout's template adds " | Arpelio".
  const title = inst.seoTitle || `${chartTitleOf(inst)} – All Notes & Octaves`;
  const description = inst.seoDescription || `Free ${inst.shortName.toLowerCase()} fingering chart covering all ${inst.notes} notes. ${inst.description}`;
  const url = `${SITE_URL}/instruments/${inst.id}`;

  return {
    title,
    description,
    openGraph: {
      ...OG_BASE,
      title: `${title} | Arpelio`,
      description,
      url,
      type: 'website',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${chartTitleOf(inst)} — Arpelio` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Arpelio`,
      description,
      images: ['/og-image.png'],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default function InstrumentPage({ params }) {
  const p = pageInstrument(params.id);
  if (!p) notFound();
  const { inst, fingerings } = p;

  const url = `${SITE_URL}/instruments/${inst.id}`;
  // The visible breadcrumb in InstrumentChart shows the same three steps: Home › Fingering charts › this chart.
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Fingering charts', item: `${SITE_URL}/instruments` },
          { '@type': 'ListItem', position: 3, name: chartNameOf(inst), item: url },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: chartTitleOf(inst),
        description: `Complete ${inst.shortName.toLowerCase()} ${inst.id === 'trombone' ? 'slide position' : 'fingering'} chart: all ${inst.notes} notes with each fingering in words${showAlternatesOn(inst.id) ? ' and alternates where they exist' : ''}.`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        isAccessibleForFree: true,
      },
    ],
  };

  // Per chart entry: the note page link and names in the library's primary spelling, and every word about the
  // fingering, computed here on the server from src/lib/fingeringWords.js (never the data's prose) so the
  // client bundle does not grow. alternates is left out on recorder: alternateWords gives none there, and the
  // chart keeps its alternates as diagram and text fingering only (orchestrator decision 3).
  const instWord = inst.id === 'french-horn' ? 'French horn' : inst.shortName.toLowerCase();
  const capFirst = s => (s ? s[0].toUpperCase() + s.slice(1) : null);
  const noteLinks = {};
  for (const f of fingerings) {
    const st = spokenTitle(f, inst.id);
    const entry = {
      href: `/instruments/${inst.id}/${canonicalNoteSlug(f.note.midi, inst.id)}`,
      label: noteTitle(f.note.midi, inst.id).symbolWithOctave,
      primary: st.symbolWithOctave,
      secondary: st.secondarySymbolWithOctave || null,
      written: st.written,
      sentence: fingeringSentence(inst.id, f),
    };
    if (inst.id !== 'recorder') {
      entry.alternates = alternateWords(inst.id, f).map(a => ({
        text: a.text, sentence: a.sentence, label: a.label, name: capFirst(fluteBflatName(a.fingering, f)),
      }));
    }
    noteLinks[f.note.written] = entry;
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <InstrumentChart
        id={inst.id}
        noteLinks={noteLinks}
        scalesHref={`/scales/${inst.id}`}
        scalesLabel={`${startName(inst)} scales`}
        firstFiveHref={isBand(inst.id) ? `/first-five-notes#${inst.id}` : null}
        allNotesTable={<AllNotesTable id={inst.id} fingerings={fingerings} noteLinks={noteLinks} instWord={instWord} />}
      />
    </>
  );
}
