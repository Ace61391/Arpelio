import { INSTRUMENTS } from '@/data/instruments';
import { SITE_URL } from '@/data/site';

// No lastModified: the values used to be hard-coded and went stale. Leaving them out is more honest
// than a date that does not track real edits. Hidden instruments never appear here.
export default function sitemap() {
  const instrumentPages = INSTRUMENTS.filter(i => !i.hidden).map(inst => ({
    url: `${SITE_URL}/instruments/${inst.id}`,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/instruments`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/import`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/builder`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/sight-reading`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    ...instrumentPages,
  ];
}
