import { INSTRUMENTS, getInstrument, chartNameOf, chartTitleOf } from '@/data/instruments';
import { SITE_URL } from '@/data/site';

// Pre-render a route for each public instrument so these pages ship as static
// HTML with their own title — they are the pages teachers arrive on from search.
// Only the instruments listed below exist as pages. Hidden ones (not yet verified) return 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return INSTRUMENTS.filter(i => !i.hidden).map(inst => ({ id: inst.id }));
}

export function generateMetadata({ params }) {
  const inst = getInstrument(params.id);
  if (!inst) return { title: 'Instrument Not Found' };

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

export default function InstrumentLayout({ children, params }) {
  const inst = getInstrument(params.id);
  if (!inst) return children;

  const url = `${SITE_URL}/instruments/${inst.id}`;
  // The visible breadcrumb in page.js shows the same three steps: Home › Fingering charts › this chart.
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {children}
    </>
  );
}
