import { INSTRUMENTS } from '@/data/instruments';

// Pre-render a route for each public instrument so these pages ship as static
// HTML with their own title — they are the pages teachers arrive on from search.
// Only the instruments listed below exist as pages. Hidden ones (not yet verified) return 404.
// Metadata and JSON-LD live in page.js (the chart) and [note]/page.js (note pages), so a child route
// never inherits the chart's canonical or structured data.
export const dynamicParams = false;

export function generateStaticParams() {
  return INSTRUMENTS.filter(i => !i.hidden).map(inst => ({ id: inst.id }));
}

export default function InstrumentLayout({ children }) {
  return children;
}
