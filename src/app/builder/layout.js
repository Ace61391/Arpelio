import { SITE_URL, OG_BASE } from '@/data/site';

export const metadata = {
  title: 'Fingering Chart & Quiz Worksheet Builder – Free',
  description: 'Build free printable fingering charts and quiz worksheets for band instruments. Pick your notes, add a title, print. Answer key included, no account.',
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: 'Fingering Chart & Quiz Worksheet Builder | Arpelio',
    description: 'Build free printable fingering charts and quiz worksheets for band instruments. Answer key included.',
    url: `${SITE_URL}/builder`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fingering Chart & Quiz Worksheet Builder | Arpelio',
    description: 'Build free printable fingering charts and quiz worksheets. No account needed.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/builder`,
  },
};

export default function BuilderLayout({ children }) {
  return children;
}
