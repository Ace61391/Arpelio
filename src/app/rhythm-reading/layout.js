import { SITE_URL, OG_BASE } from '@/data/site';
import { asJsonLd, RHYTHM_READING_APP } from '@/data/structuredData';

const TITLE = 'Rhythm Worksheet Generator with Answer Key';
const DESCRIPTION =
  'Print fresh rhythm reading exercises in 2/4, 3/4 or 4/4, whole notes to eighths, with rests and dotted rhythms and an answer key that shows the counts.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: 'Rhythm Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    url: `${SITE_URL}/rhythm-reading`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rhythm Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/rhythm-reading`,
  },
};

const structuredData = asJsonLd(RHYTHM_READING_APP);

export default function RhythmReadingLayout({ children }) {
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
