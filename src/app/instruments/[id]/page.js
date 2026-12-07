import { notFound } from 'next/navigation';
import { getInstrument, chartNameOf, chartTitleOf } from '@/data/instruments';
import { SITE_URL } from '@/data/site';
import { pageInstrument, isBand, startName } from '@/data/musicPages';
import { canonicalNoteSlug, noteTitle } from '@/lib/noteSlug';
import InstrumentChart from './InstrumentChart';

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
      title: `${title} | Arpelio`,
      description,
      url,
      type: 'article',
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
        description: `Complete ${inst.shortName.toLowerCase()} ${inst.id === 'trombone' ? 'slide position' : 'fingering'} chart: all ${inst.notes} notes with primary fingerings, alternates where they exist, and teaching notes.`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        isAccessibleForFree: true,
      },
    ],
  };

  // Row headers in the "All N fingerings" table link to the note pages (library primary spelling).
  const noteLinks = {};
  for (const f of fingerings) {
    noteLinks[f.note.written] = {
      href: `/instruments/${inst.id}/${canonicalNoteSlug(f.note.midi, inst.id)}`,
      label: noteTitle(f.note.midi, inst.id).symbolWithOctave,
    };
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
      />
    </>
  );
}
