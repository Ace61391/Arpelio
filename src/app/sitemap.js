import { INSTRUMENTS } from '@/data/instruments';
import { SITE_URL } from '@/data/site';
import { PAGE_INSTRUMENTS, pageInstrument, scalePages } from '@/data/musicPages';
import { allNoteSlugs } from '@/lib/noteSlug';

// No lastModified: the values used to be hard-coded and went stale. Leaving them out is more honest
// than a date that does not track real edits. Hidden instruments never appear here.
// Note pages and scale sheets: canonical (primary-spelling) URLs only, never the redirecting aliases.
export default function sitemap() {
  const instrumentPages = INSTRUMENTS.filter(i => !i.hidden).map(inst => ({
    url: `${SITE_URL}/instruments/${inst.id}`,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  const notePages = PAGE_INSTRUMENTS.flatMap(inst => {
    const p = pageInstrument(inst.id);
    return allNoteSlugs(p.fingerings, inst.id).map(slug => ({
      url: `${SITE_URL}/instruments/${inst.id}/${slug}`,
      changeFrequency: 'monthly',
      priority: 0.6,
    }));
  });

  const scales = scalePages();
  const scaleIndexes = scales.map(({ inst }) => ({ url: `${SITE_URL}/scales/${inst.id}`, changeFrequency: 'monthly', priority: 0.7 }));
  const scaleSheets = scales.flatMap(({ inst, scales: list }) => list.map(s => ({
    url: `${SITE_URL}/scales/${inst.id}/${s.concertKey.slug}`,
    changeFrequency: 'monthly',
    priority: 0.6,
  })));

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/instruments`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/import`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/builder`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/sight-reading`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/rhythm-reading`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/scales`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/first-five-notes`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    ...instrumentPages,
    ...notePages,
    ...scaleIndexes,
    ...scaleSheets,
  ];
}
