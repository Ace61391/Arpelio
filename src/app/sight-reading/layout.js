const DESCRIPTION =
  'Beta: pick the notes your students know and get fresh, printable sight-reading exercises with fingering diagrams. Recorder, flute, brass. Free, no account.';

export const metadata = {
  title: 'Sight-Reading Builder (Beta) — Exercises From the Notes Students Know',
  description: DESCRIPTION,
  openGraph: {
    title: 'Sight-Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    url: 'https://arpelio.com/sight-reading',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — Fingering Charts for Every Band Instrument' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sight-Reading Builder (Beta) | Arpelio',
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://arpelio.com/sight-reading',
  },
};

export default function SightReadingLayout({ children }) {
  return children;
}
