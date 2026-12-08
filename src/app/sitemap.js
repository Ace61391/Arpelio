import { INSTRUMENTS } from '@/data/instruments';
import { SITE_URL, LASTMOD } from '@/data/site';
import { PAGE_INSTRUMENTS, pageInstrument, scalePages } from '@/data/musicPages';
import { allNoteSlugs } from '@/lib/noteSlug';

// lastModified per page type comes from LASTMOD in src/data/site.js: dates set by hand when that type's
// content changes (never the build date). Hidden instruments never appear here.
// Note pages and scale sheets: canonical (primary-spelling) URLs only, never the redirecting aliases.
export default function sitemap() {
  const instrumentPages = INSTRUMENTS.filter(i => !i.hidden).map(inst => ({
    url: `${SITE_URL}/instruments/${inst.id}`,
    lastModified: LASTMOD.charts,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  const notePages = PAGE_INSTRUMENTS.flatMap(inst => {
    const p = pageInstrument(inst.id);
    return allNoteSlugs(p.fingerings, inst.id).map(slug => ({
      url: `${SITE_URL}/instruments/${inst.id}/${slug}`,
      lastModified: LASTMOD.notes,
      changeFrequency: 'monthly',
      priority: 0.6,
    }));
  });

  const scales = scalePages();
  const scaleIndexes = scales.map(({ inst }) => ({ url: `${SITE_URL}/scales/${inst.id}`, lastModified: LASTMOD.indexes, changeFrequency: 'monthly', priority: 0.7 }));
  const scaleSheets = scales.flatMap(({ inst, scales: list }) => list.map(s => ({
    url: `${SITE_URL}/scales/${inst.id}/${s.concertKey.slug}`,
    lastModified: LASTMOD.scales,
    changeFrequency: 'monthly',
    priority: 0.6,
  })));

  return [
    { url: SITE_URL, lastModified: LASTMOD.home, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${SITE_URL}/instruments`, lastModified: LASTMOD.indexes, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/fingerings`, lastModified: LASTMOD.indexes, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/import`, lastModified: LASTMOD.tools, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/builder`, lastModified: LASTMOD.tools, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/sight-reading`, lastModified: LASTMOD.tools, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/rhythm-reading`, lastModified: LASTMOD.tools, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/scales`, lastModified: LASTMOD.indexes, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/first-five-notes`, lastModified: LASTMOD.firstFive, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/faq`, lastModified: LASTMOD.faq, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: LASTMOD.legal, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/privacy`, lastModified: LASTMOD.legal, changeFrequency: 'yearly', priority: 0.3 },
    ...instrumentPages,
    ...notePages,
    ...scaleIndexes,
    ...scaleSheets,
  ];
}
