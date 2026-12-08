import InstrumentArt from './InstrumentArt';
import { labelOf } from '@/data/instruments';

// The picture + name block shared by every instrument card (builder, charts index, homepage).
export default function InstrumentTile({ inst, selected = false, compact = false, subtitle = null }) {
  const tint = inst.family === 'brass' ? 'bg-[#fdf3e3] text-[#b5701a]' : 'bg-[#e8f6f0] text-[#1f7d5d]';
  return (
    <>
      <div className={`rounded-xl ${tint} flex items-center justify-center ${compact ? 'h-20 mb-3' : 'h-28 mb-4'} ${selected ? 'ring-2 ring-accent' : ''}`}>
        <InstrumentArt instrumentId={inst.id} className={compact ? 'h-14 w-auto' : 'h-20 w-auto'} />
      </div>
      <div className={`font-bold text-ink leading-tight ${compact ? 'text-sm' : 'text-xl'}`}>{labelOf(inst)}</div>
      <div className={`text-xs mt-1 ${selected ? 'text-body' : 'text-muted'}`}>{subtitle || `${inst.notes} notes · ${inst.clef} clef`}</div>
    </>
  );
}
