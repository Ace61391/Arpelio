'use client';
import { useState } from 'react';
import Link from 'next/link';
import { VISIBLE_INSTRUMENTS } from '@/data/instruments';
import InstrumentTile from '@/components/InstrumentTile';

const FAMILIES = [
  { id: 'all', label: 'All instruments' },
  { id: 'woodwind', label: 'Woodwinds' },
  { id: 'brass', label: 'Brass' },
];

// The family filter and instrument cards. Server-rendered with every visible instrument (filter 'all').
export default function InstrumentGrid() {
  const [filter, setFilter] = useState('all');
  const filtered = filter === 'all' ? VISIBLE_INSTRUMENTS : VISIBLE_INSTRUMENTS.filter(i => i.family === filter);

  return (
    <>
      {/* Family filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        {FAMILIES.map(f => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
            className={`inline-flex items-center rounded-full border min-h-10 sm:min-h-9 px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === f.id
                ? 'border-accent bg-accent-light text-accent'
                : 'border-line bg-white text-body hover:border-[#c9ced8]'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Instrument grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map(inst => (
          <Link key={inst.id} href={`/instruments/${inst.id}`}
            className="bg-white border border-line rounded-card p-6 hover:border-[#c9ced8] hover:shadow-sm transition-colors group">
            <InstrumentTile inst={inst} />
            <p className="text-sm text-body leading-relaxed mt-3 mb-3">{inst.description}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#f3f4f7] px-2 py-0.5 text-xs text-body whitespace-nowrap">{inst.audience}</span>
              {inst.transposition !== 'C' && (
                <span className="rounded-md bg-[#f3f4f7] px-2 py-0.5 text-xs text-body whitespace-nowrap">
                  {inst.transposition.replace('b', '♭')} transposition
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
