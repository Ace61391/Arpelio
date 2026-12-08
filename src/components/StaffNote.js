'use client';
import { staffStep, parseNote, STAFF_LINES } from './staffPosition.mjs';

// Always aria-hidden: pages that show a staff say where the note sits in words (Release 4 spec).
// Note positions are computed in staffPosition.mjs (no lookup tables).
//
// span={{ low: 'Bb3', high: 'D5' }} (optional): the drawing's vertical extent also covers every note from low to high, and
// the 50–100 height clamp is dropped. Give every cell in a row or sheet the same span so their staff lines
// line up and every note draws at the same scale; size the SVG with CSS (h-[…] w-auto).

const SP = 5;
const BASE_Y = 60;
const STEM_LEN = 28;

// The y values a note at this staff step reaches: head, stem end and its ledger lines.
function noteExtent(step, clef) {
  const lines = clef === 'bass' ? STAFF_LINES.bass : STAFF_LINES.treble;
  const midLine = clef === 'bass' ? 8 : 5;
  const noteY = BASE_Y - step * SP;
  const stemUp = step < midLine;
  const ledgers = [];
  if (step <= lines[0] - 2) for (let s = lines[0] - 2; s >= step; s -= 2) ledgers.push(BASE_Y - s * SP);
  if (step >= lines[4] + 2) for (let s = lines[4] + 2; s <= step; s += 2) ledgers.push(BASE_Y - s * SP);
  return { noteY, stemUp, ledgers, ys: [noteY - 8, noteY + 8, stemUp ? noteY - STEM_LEN : noteY + STEM_LEN, ...ledgers.map(y => y - 2), ...ledgers.map(y => y + 2)] };
}

export default function StaffNote({ note, clef = 'treble', width = 56, className = '', span = null }) {
  const step = staffStep(note, clef);
  // A name we cannot read gets no staff at all: a note in the wrong place is worse than none.
  if (step === null) return null;
  const accidental = parseNote(note).accidental;
  const hasSharp = accidental === '#';
  const hasFlat = accidental === 'b';

  const staffLineSteps = clef === 'bass' ? STAFF_LINES.bass : STAFF_LINES.treble;
  const nr = 5;

  const noteX = (hasSharp || hasFlat) ? 40 : 34;
  const { noteY, stemUp, ledgers, ys } = noteExtent(step, clef);
  const clefY = BASE_Y - staffLineSteps[1] * SP;
  // Middle C needs no special case: it is one ledger line below the treble staff and one above the bass
  // staff, and the loops in noteExtent draw exactly that.

  const allY = [...staffLineSteps.map(s => BASE_Y - s * SP), ...ys];
  if (span) {
    // Every staff step from span.low to span.high, not only the two ends: a note in between can reach
    // further (its stem turns the other way), and then this cell's viewBox would differ from its neighbours'.
    // The union depends on the span alone, so every cell given the same span gets the same viewBox.
    const ends = [span.low, span.high].map(n => (n ? staffStep(n, clef) : null)).filter(s => s !== null);
    if (ends.length) {
      for (let s = Math.min(...ends); s <= Math.max(...ends); s++) allY.push(...noteExtent(s, clef).ys);
    }
  }
  const minY = Math.min(...allY) - 10;
  const maxY = Math.max(...allY) + 10;
  const h = maxY - minY;
  const height = span ? h : Math.max(50, Math.min(100, h));

  return (
    <svg width={width} height={height} viewBox={`0 ${minY} ${width} ${h}`} className={className} aria-hidden="true" focusable="false">
      {/* Staff lines */}
      {staffLineSteps.map(s => (
        <line key={s} x1={2} y1={BASE_Y - s * SP} x2={width - 2} y2={BASE_Y - s * SP} stroke="#b0b5c0" strokeWidth={0.6} />
      ))}
      {/* Clef */}
      <text x={3} y={clefY + (clef === 'bass' ? 8 : 13)} fontSize={clef === 'bass' ? 22 : 28} fill="#6b7385" fontFamily="serif">
        {clef === 'bass' ? '𝄢' : '𝄞'}
      </text>
      {/* Ledger lines */}
      {ledgers.map((y, i) => (
        <line key={`l${i}`} x1={noteX - 10} y1={y} x2={noteX + 10} y2={y} stroke="#b0b5c0" strokeWidth={0.6} />
      ))}
      {/* Note head */}
      <ellipse cx={noteX} cy={noteY} rx={nr} ry={nr * 0.7} fill="#1a1d23" transform={`rotate(-12,${noteX},${noteY})`} />
      {/* Stem */}
      {stemUp ? (
        <line x1={noteX + nr} y1={noteY} x2={noteX + nr} y2={noteY - STEM_LEN} stroke="#1a1d23" strokeWidth={1} />
      ) : (
        <line x1={noteX - nr} y1={noteY} x2={noteX - nr} y2={noteY + STEM_LEN} stroke="#1a1d23" strokeWidth={1} />
      )}
      {/* Accidentals */}
      {hasSharp && <text x={noteX - 12} y={noteY + 4} fontSize={11} fill="#1a1d23" fontWeight="500">♯</text>}
      {hasFlat && <text x={noteX - 12} y={noteY + 4} fontSize={11} fill="#1a1d23" fontWeight="500">♭</text>}
    </svg>
  );
}
