'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// On the 404 page: for a URL under /instruments/{id}/ (a note not on that chart), a line linking back to the
// chart and every note of that chart as a link: the grid the visitor wanted. not-found receives no params,
// so the id comes from the URL; charts holds the visible instruments only ({ id, chartName, notes: [{ href, label }] },
// built on the server in not-found.js). Hidden or unknown instruments get nothing.
export default function ChartLinkFromPath({ charts = [] }) {
  // Read after mount: the 404 HTML is prerendered once for every missing URL, so the server cannot know it.
  const [id, setId] = useState(null);
  useEffect(() => {
    const parts = window.location.pathname.split('/');
    if (parts[1] === 'instruments') setId(parts[2]);
  }, []);
  const chart = charts.find(c => c.id === id);
  if (!chart) return null;
  return (
    <section aria-labelledby="chart-notes" className="mb-10 text-left">
      <p className="text-base text-body mb-4 text-center">
        That note is not on this chart. See the{' '}
        <Link href={`/instruments/${chart.id}`} className="text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent">{chart.chartName}</Link>.
      </p>
      <h2 id="chart-notes" className="text-base font-bold text-ink mb-3 text-center">Every note on the {chart.chartName.replace(/^./, c => c.toLowerCase())}</h2>
      <ul className="flex flex-wrap justify-center gap-2">
        {chart.notes.map(n => (
          <li key={n.href}>
            <Link href={n.href} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-white px-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors">
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
