import Link from 'next/link';
import InstrumentArt from './InstrumentArt';
import { labelOf } from '@/data/instruments';

// One instrument as a link to its chart. On phones a compact row (art, name, notes); with `card`, from sm a
// card with the description and tags (/instruments, Release 5 spec section 4). Home uses the row alone on
// phones and in print (design review v46 M4). Server component, no JS.
const ROW = 'flex items-center gap-4 rounded-card border border-line bg-white p-3 min-h-[72px] hover:border-[#c9ced8] hover:shadow-sm transition-colors print:min-h-0 print:p-2 print:border-gray-400';
const CARD = 'sm:block sm:p-5';
const TAG = 'rounded-md bg-[#f3f4f7] px-2 py-0.5 text-xs text-body whitespace-nowrap';
const tint = inst => (inst.family === 'brass' ? 'bg-[#fdf3e3] text-[#b5701a]' : 'bg-[#e8f6f0] text-[#1f7d5d]');

export default function InstrumentRow({ inst, card = false }) {
  return (
    <Link href={`/instruments/${inst.id}`} className={`${ROW} ${card ? CARD : ''} h-full`}>
      <span aria-hidden="true" className={`flex size-16 shrink-0 items-center justify-center rounded-xl ${tint(inst)} print:size-10 ${card ? 'sm:h-28 sm:w-full sm:mb-4' : ''}`}>
        <InstrumentArt instrumentId={inst.id} className={`h-10 w-auto print:h-6 ${card ? 'sm:h-20' : ''}`} />
      </span>
      <span className="block min-w-0">
        <span className={`block text-base font-bold text-ink leading-tight ${card ? 'sm:text-xl' : ''}`}>{labelOf(inst)}</span>
        <span className="mt-1 block text-sm text-muted">{inst.notes} notes · {inst.clef} clef</span>
        {card && (
          <>
            {/* lg: room for five lines of description and two rows of tags. The recorder description and the French horn
                tags each take one line more in the web font than in the fallback, which moved the second row of cards
                down when the font arrived (CLS 0.019). */}
            <span className="hidden sm:block mt-3 text-sm text-body lg:min-h-[100px]">{inst.description}</span>
            <span className="hidden sm:flex mt-3 flex-wrap content-start gap-2 lg:min-h-12">
              <span className={TAG}>{inst.audience}</span>
              {inst.transposition !== 'C' && <span className={TAG}>{inst.transposition.replace('b', '♭')} transposition</span>}
            </span>
          </>
        )}
      </span>
    </Link>
  );
}
