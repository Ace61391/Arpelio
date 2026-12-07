'use client';
import { useState } from 'react';
import Link from 'next/link';
import { VISIBLE_INSTRUMENTS } from '@/data/instruments';
import InstrumentTile from '@/components/InstrumentTile';

const FAMILIES = [
  { id: 'all', label: 'All Instruments' },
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
      <div className="flex gap-2 mb-8">
        {FAMILIES.map(f => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all border ${
              filter === f.id
                ? 'border-accent bg-accent-light text-accent'
                : 'border-[#e5e8ed] bg-white text-[#4a5060] hover:border-[#d0d4dc]'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Instrument grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map(inst => (
          <Link key={inst.id} href={`/instruments/${inst.id}`}
            className="bg-white border border-[#e5e8ed] rounded-card p-6 hover:border-accent hover:-translate-y-1 hover:shadow-lg transition-all duration-200 group">
            <InstrumentTile inst={inst} />
            <p className="text-sm text-[#4a5060] leading-relaxed mt-3 mb-3">{inst.description}</p>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#f8f9fb] text-[#4a5060]">{inst.audience}</span>
              {inst.transposition !== 'C' && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#f8f9fb] text-[#4a5060]">
                  {inst.transposition} transposition
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
