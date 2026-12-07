'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { INSTRUMENTS, chartNameOf } from '@/data/instruments';

// On the 404 page: for a URL under /instruments/{id}/ (a note not on that chart), a line linking back to the
// chart, anchor "{chartName}". not-found receives no params, so the id comes from the URL. Hidden or unknown
// instruments get nothing.
export default function ChartLinkFromPath() {
  // Read after mount: the 404 HTML is prerendered once for every missing URL, so the server cannot know it.
  const [id, setId] = useState(null);
  useEffect(() => {
    const parts = window.location.pathname.split('/');
    if (parts[1] === 'instruments') setId(parts[2]);
  }, []);
  const inst = INSTRUMENTS.find(i => i.id === id && !i.hidden);
  if (!inst) return null;
  return (
    <p className="text-base text-[#4a5060] mb-8">
      That note is not on this chart. See the{' '}
      <Link href={`/instruments/${inst.id}`} className="text-accent font-semibold hover:underline">{chartNameOf(inst)}</Link>.
    </p>
  );
}
