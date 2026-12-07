import Link from 'next/link';
import StaffNote from './StaffNote';
import FingeringDiagram from './FingeringDiagram';

// One note with its staff position and fingering. Server-safe (no hooks): used by the scale sheets, the
// first-five table, the note page strip and the note page alternates.
//
// label: display name in the library's primary spelling (or the scale's own spelling on a scale sheet).
// written: the note drawn on the staff. layout: 'column' | 'row' | 'inline'.
// diagramClass: width classes for the diagram wrapper; the diagram is drawn at size "md" and CSS makes it
// fill the wrapper (that also overrides the recorder's fixed width attribute). Geometry is never touched.
// href makes the cell a link; current renders it as the current item (aria-current).

const DEFAULTS = {
  column: {
    degree: 'text-[10px] font-mono text-[#7a8294] print:text-[7pt]',
    name: 'text-base font-bold text-[#1a1d23] leading-none print:text-[11pt]',
    text: 'font-mono text-xs font-semibold text-[#1a1d23] text-center leading-tight print:text-[9pt]',
    caption: 'text-[10px] text-[#6b7385] text-center leading-tight print:text-[7pt]',
  },
  row: {
    degree: 'block text-[10px] font-mono text-[#7a8294] print:text-[7pt]',
    name: 'block text-lg font-bold text-[#1a1d23] leading-tight print:text-[12pt]',
    text: 'block font-mono text-[10px] text-[#1a1d23] leading-tight print:text-[8pt]',
    caption: 'block text-[10px] text-[#6b7385] leading-tight print:text-[7pt]',
  },
  inline: {
    name: 'text-base font-bold text-[#1a1d23] print:text-[11pt]',
    text: 'font-mono text-[11px] text-[#4a5060] print:text-[8pt]',
  },
};

export default function NoteCell({
  instrumentId, clef = 'treble', label, written, elements = [], text, span = null,
  layout = 'column', diagramClass = '', href, current = false, degree, caption,
  className = '', ariaLabel, staffWidth = 52, staffClass = 'h-[80px] w-auto', classes = {},
}) {
  const c = { ...DEFAULTS[layout], ...classes };
  const staff = <StaffNote note={written} clef={clef} width={staffWidth} span={span} className={staffClass} />;
  const diagram = (
    <div className={`${diagramClass} [&_svg]:w-full [&_svg]:h-auto`}>
      <FingeringDiagram instrumentId={instrumentId} elements={elements} size="md" />
    </div>
  );

  let body;
  if (layout === 'row') {
    body = (
      <>
        <div className="w-[84px] shrink-0 print:w-[0.85in]">
          {degree != null && <span className={c.degree}>{degree}</span>}
          <span className={c.name}>{label}</span>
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
          <span className={c.name}>{label}</span>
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
        <span className={c.name}>{label}</span>
        {staff}
        {diagram}
        <span className={c.text}>{text}</span>
        {caption && <span className={c.caption}>{caption}</span>}
      </>
    );
  }

  if (current) return <div aria-current="true" className={className}>{body}</div>;
  if (href) return <Link href={href} aria-label={ariaLabel} className={className}>{body}</Link>;
  return <div className={className}>{body}</div>;
}
