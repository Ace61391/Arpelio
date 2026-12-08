import { SITE_URL, OG_BASE } from '@/data/site';
import { asJsonLd, SIGHT_READING_APP } from '@/data/structuredData';

const TITLE = 'Sight-Reading Exercise Builder (Beta) – Free';
const DESCRIPTION =
  'Beta: pick the notes your students know and get fresh, printable sight-reading exercises with fingering diagrams. Recorder, flute, brass. Free, no account.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: 'Sight-Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    url: `${SITE_URL}/sight-reading`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sight-Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/sight-reading`,
  },
};

const structuredData = asJsonLd(SIGHT_READING_APP);

export default function SightReadingLayout({ children }) {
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
