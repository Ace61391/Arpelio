import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import JsonLd from '@/components/JsonLd';
import NotePicker from '@/components/NotePicker';
import NoteGrid from '@/components/NoteGrid';
import { SITE_URL, OG_BASE } from '@/data/site';
import { breadcrumbList } from '@/data/structuredData';
import { noteIndex } from '@/data/noteIndex';

// /fingerings: "which instrument, which note" (Release 5 spec, section 2). The plain page behind the note
// picker and the nav: every note of every instrument is a link here, picker or not. /instruments answers
// "which chart"; the two pages link to each other.
const groups = noteIndex();
const noteCount = groups.reduce((n, g) => n + g.notes.length, 0);

// Under 60 characters with the layout's " | Arpelio".
const TITLE = 'Fingerings for Every Note – Recorder, Flute, Brass';
const DESCRIPTION = `Find the fingering for any note on recorder, flute, trumpet, French horn, trombone, euphonium or tuba. Pick the instrument, then the note: ${noteCount} notes.`;
const URL = `${SITE_URL}/fingerings`;

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    url: URL,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — find the fingering for any note' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} | Arpelio`,
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
};

const crumbs = [
  { name: 'Home', href: '/' },
  { name: 'Find a note', href: '/fingerings' },
];

export default function FingeringsPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbList(crumbs),
      {
        '@type': 'CollectionPage',
        '@id': URL,
        url: URL,
        name: 'Find the fingering for any note',
        description: DESCRIPTION,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: groups.length,
          itemListElement: groups.map((g, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: g.chartName,
            url: `${SITE_URL}${g.chartHref}`,
          })),
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 pt-6 md:pt-8 pb-16 max-w-[1160px] mx-auto">
        <Breadcrumb items={crumbs} />
        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">Find the fingering for any note</h1>
        <p className="mt-4 text-base text-body max-w-prose print:hidden">
          Pick an instrument, then a note. Each note has its own page with the diagram, the fingering in words and alternates where the chart has them.
        </p>

        <NotePicker className="mt-6 max-w-3xl" />

        <p className="mt-4 text-sm text-body print:hidden">
          Want the whole range on one page?{' '}
          <Link href="/instruments" className="text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent">See all fingering charts</Link>
        </p>

        {/* No jump-link row here: it repeated the picker's chips (design review v46 M2). Each list keeps its id,
            so links into /fingerings#flute still work. */}
        <h2 className="mt-12 text-xl sm:text-2xl font-bold tracking-tight text-ink">Every note, by instrument</h2>
        {groups.map(g => (
          <section key={g.id} id={g.id} className="mt-6" aria-labelledby={`all-${g.id}`}>
            <h3 id={`all-${g.id}`} className="text-base font-bold">
              <Link href={g.chartHref} className="inline-flex min-h-11 items-center text-ink hover:text-accent underline-offset-4 hover:underline">{g.chartName}</Link>
              {' '}<span className="text-sm font-normal text-muted">· {g.notes.length} notes</span>
            </h3>
            {g.caption && <p className="mt-1 text-sm text-muted">{g.caption}</p>}
            <NoteGrid group={g} className="mt-3" />
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
