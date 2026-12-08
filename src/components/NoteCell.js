import Link from 'next/link';
import StaffNote from './StaffNote';
import FingeringDiagram from './FingeringDiagram';
import { STRETCH } from './stretch';

// One note with its staff position and fingering. Server-safe (no hooks): used by the scale sheets, the
// first-five table, the note page strip and the note page alternates.
//
// label: display name in the library's primary spelling (or the scale's own spelling on a scale sheet).
// written: the note drawn on the staff. layout: 'column' | 'row' | 'inline'.
// diagramClass: width classes for the diagram wrapper; the diagram is drawn at size "md" and CSS makes it
// fill the wrapper (that also overrides the recorder's fixed width attribute). Geometry is never touched.
// href makes the note name a link that covers the whole cell (STRETCH): only the name is inside the <a>, so
// no SVG text (clef, accidentals, valve numbers) and no fingering code gets into the link text. srLabel is
// read after the name by screen readers (visually hidden): the fingering in words, from fingeringLabel().
// current renders the cell as the current item (aria-current).

// STRETCH lives in its own module so a page can use it without importing this file (and with it the client
// components StaffNote and FingeringDiagram into that page's bundle).
export { STRETCH };

const DEFAULTS = {
  column: {
    degree: 'text-xs font-mono text-muted print:text-[7pt]',
    name: 'text-base font-bold text-ink leading-none print:text-[11pt]',
    text: 'font-mono text-xs font-semibold text-ink text-center leading-tight print:text-[9pt]',
    caption: 'text-xs text-muted text-center leading-tight print:text-[7pt]',
  },
  row: {
    degree: 'block text-xs font-mono text-muted print:text-[7pt]',
    name: 'block text-xl font-bold text-ink leading-tight print:text-[12pt]',
    text: 'block font-mono text-xs text-ink leading-tight whitespace-nowrap print:text-[8pt]',
    caption: 'block text-xs text-muted leading-tight print:text-[7pt]',
  },
  inline: {
    name: 'text-base font-bold text-ink print:text-[11pt]',
    text: 'font-mono text-xs text-body print:text-[8pt]',
  },
};

export default function NoteCell({
  instrumentId, clef = 'treble', label, written, elements = [], text, span = null,
  layout = 'column', diagramClass = '', href, current = false, degree, caption,
  className = '', srLabel, staffWidth = 52, staffClass = 'h-[80px] w-auto', classes = {}, textWidth = null,
}) {
  const c = { ...DEFAULTS[layout], ...classes };
  const staff = <StaffNote note={written} clef={clef} width={staffWidth} span={span} className={staffClass} />;
  const diagram = (
    <div className={`${diagramClass} [&_svg]:w-full [&_svg]:h-auto`}>
      <FingeringDiagram instrumentId={instrumentId} elements={elements} size="md" />
    </div>
  );

  const name = href && !current
    ? <Link href={href} className={`${c.name} ${STRETCH}`}>{label}{srLabel && <span className="sr-only">{`, ${srLabel}`}</span>}</Link>
    : <span className={c.name}>{label}</span>;

  let body;
  if (layout === 'row') {
    body = (
      <>
        {/* textWidth { screen: px, print: in }: the column fits the longest shorthand on the sheet on one line,
            so every row's diagram starts at the same x (v45 gate: "T 12-|--- Eb" wrapped at 84px). */}
        <div className="w-[var(--nc-w,84px)] shrink-0 print:w-[var(--nc-pw,0.85in)]"
          style={textWidth ? { '--nc-w': `${textWidth.screen}px`, '--nc-pw': `${textWidth.print}in` } : undefined}>
          {degree != null && <span className={c.degree}>{degree}</span>}
          {name}
          <span className={c.text}>{text}</span>
          {caption && <span className={c.caption}>{caption}</span>}
        </div>
        {staff}
        {diagram}
      </>
    );
  } else if (layout === 'inline') {
    body = (
      <>
        <div className="flex items-baseline justify-between gap-2">
          {name}
          <span className={c.text}>{text}</span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          {staff}
          {diagram}
        </div>
      </>
    );
  } else {
    body = (
      <>
        {degree != null && <span className={c.degree}>{degree}</span>}
        {name}
        {staff}
        {diagram}
        <span className={c.text}>{text}</span>
        {caption && <span className={c.caption}>{caption}</span>}
      </>
    );
  }

  if (current) return <div aria-current="true" className={className}>{body}</div>;
  if (href) return <div className={`relative ${className} focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2`}>{body}</div>;
  return <div className={className}>{body}</div>;
}
