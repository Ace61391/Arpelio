import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { VISIBLE_INSTRUMENTS, chartNameOf } from '@/data/instruments';
import { SITE_URL, OG_BASE } from '@/data/site';
import Link from 'next/link';
import InstrumentRow from '@/components/InstrumentRow';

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
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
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

// A server component with no JS: the JSON-LD and every instrument link are in the HTML. On phones each
// instrument is one compact row (art, name, notes); from sm a card with its description and tags (Release 5
// spec, section 4; InstrumentRow). /fingerings answers "which note"; this page answers "which chart".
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
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 pt-6 md:pt-8 pb-16 max-w-[1160px] mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Band instrument fingering charts
        </h1>
        <p className="mt-4 text-base leading-relaxed text-body max-w-prose">
          Pick an instrument to see every note with its fingering, and alternates where the chart has them. Then turn any selection into a printable chart or quiz worksheet.
        </p>
        <p className="mt-2 text-sm text-body">
          Looking for one note?{' '}
          <Link href="/fingerings" className="text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent">Find a note</Link>
        </p>

        <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {VISIBLE_INSTRUMENTS.map(inst => <li key={inst.id}><InstrumentRow inst={inst} card /></li>)}
        </ul>
      </main>
      <Footer />
    </>
  );
}
