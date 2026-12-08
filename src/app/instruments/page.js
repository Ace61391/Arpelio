import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { VISIBLE_INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { SITE_URL, OG_BASE } from '@/data/site';
import InstrumentGrid from './InstrumentGrid';

const TITLE = 'Band Instrument Fingering Charts – Printable';
const DESCRIPTION =
  'Free fingering charts for recorder, flute, trumpet, French horn, trombone, euphonium and tuba: every note with a diagram. Print a chart or a quiz.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    url: `${SITE_URL}/instruments`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — Fingering Charts for Every Band Instrument' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/instruments`,
  },
};

// This page is a server component so the JSON-LD and
// every instrument link are in the HTML; the family filter is the client part (InstrumentGrid).
export default function InstrumentsPage() {
  const url = `${SITE_URL}/instruments`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Fingering charts', item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${url}#list`,
        name: 'Band instrument fingering charts',
        numberOfItems: VISIBLE_INSTRUMENTS.length,
        itemListElement: VISIBLE_INSTRUMENTS.map((inst, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: chartNameOf(inst),
          url: `${SITE_URL}/instruments/${inst.id}`,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-10 max-w-[1160px] mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mb-2 tracking-tight">
          Band Instrument Fingering Charts
        </h1>
        <p className="text-base leading-relaxed text-body mb-8 max-w-prose">
          Pick an instrument to see every note, its fingering, and common alternates — then turn any selection into a printable chart or quiz worksheet.
        </p>

        <InstrumentGrid />
      </main>
      <Footer />
    </>
  );
}
