import NavLink from './NavLink';
import NavShell from './NavShell';
import { VISIBLE_INSTRUMENTS, labelOf } from '@/data/instruments';

// Site header (Release 5 spec, section 3). APG disclosure navigation: buttons with aria-expanded show lists
// of links; never role="menu". This file builds the menu markup on the server; NavShell (client) holds the
// open/close behaviour. Every panel is always rendered (closed = `hidden`), so all menu links are in the
// server HTML. With JavaScript off the buttons do nothing, and the same pages are reachable from the footer,
// /instruments, /fingerings and /builder.

const WORKSHEETS = [
  { href: '/builder?mode=reference', title: 'Reference chart', desc: 'Pick notes, print a study guide' },
  { href: '/builder?mode=identify', title: 'Quiz: identify the note', desc: 'Diagram shown, students name the note' },
  { href: '/builder?mode=fill', title: 'Quiz: fill the chart', desc: 'Note shown, students fill a blank diagram' },
  { href: '/first-five-notes', title: 'First five notes', desc: 'Concert B♭ to F for brass and flute' },
  '-',
  { href: '/import', title: 'Score import', desc: 'Fingerings under every note of your MusicXML music' },
  { href: '/sight-reading', title: 'Sight-reading builder', beta: true, desc: 'Fresh exercises from the notes students know' },
  { href: '/rhythm-reading', title: 'Rhythm reading', beta: true, desc: 'Rhythm-only sheets with a counting answer key' },
];

const TAG = 'rounded-md bg-[#f3f4f7] px-2 py-0.5 text-xs text-body whitespace-nowrap';
const TINT = inst => (inst.family === 'brass' ? 'bg-[#fdf3e3]' : 'bg-[#e8f6f0]');
// Every page carries these menus twice (HTML and the RSC payload), so the row styles are short component
// classes in globals.css (nav-row, nav-row-phone, nav-ws, nav-ws-phone) with the spec's utilities, and the
// phone menu's instrument pictures are static files (public/nav/*.svg, the InstrumentArt drawings in the
// InstrumentTile tint) instead of inline SVG.
const DESK_ROW = 'nav-row';
const PHONE_ROW = 'nav-row-phone';
const PHONE_H = 'text-sm font-semibold text-muted';
const PHONE_GROUP = 'mt-6 border-t border-line pt-4';

function WorksheetRow({ w, phone }) {
  return (
    <NavLink href={w.href} className={phone ? 'nav-ws-phone' : 'nav-ws'}>
      <span className="nav-ws-title">{w.title}{w.beta && <span className={TAG}>Beta</span>}</span>
      <span className="nav-ws-desc">{w.desc}</span>
    </NavLink>
  );
}

export default function Nav() {
  const charts = (
    <>
      <ul>
        {VISIBLE_INSTRUMENTS.map(inst => (
          <li key={inst.id}>
            <NavLink href={`/instruments/${inst.id}`} section className={DESK_ROW}>
              {labelOf(inst)}<span className="ml-auto text-xs font-normal text-muted">{inst.notes} notes</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <ul className="my-1.5 border-t border-[#eef0f4] pt-1.5">
        <li><NavLink href="/instruments" className={DESK_ROW}>All charts</NavLink></li>
        <li><NavLink href="/fingerings" className={DESK_ROW}>Find a note</NavLink></li>
      </ul>
    </>
  );

  const worksheets = (
    <ul>
      {WORKSHEETS.map((w, i) => (w === '-'
        ? <li key={`d${i}`} aria-hidden="true" className="my-1.5 border-t border-[#eef0f4]" />
        : <li key={w.href}><WorksheetRow w={w} /></li>))}
    </ul>
  );

  const mobile = (
    <>
      <h2 className={PHONE_H}>Fingering charts</h2>
      <ul className="mt-2">
        {VISIBLE_INSTRUMENTS.map(inst => (
          <li key={inst.id}>
            <NavLink href={`/instruments/${inst.id}`} section className={PHONE_ROW}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${TINT(inst)}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/nav/${inst.id}.svg`} alt="" width={33} height={20} loading="lazy" className="h-5 w-auto" />
              </span>
              {labelOf(inst)}
            </NavLink>
          </li>
        ))}
        {/* Same leading space as the instrument pictures, so the names line up (design review v46 L2). */}
        <li><NavLink href="/instruments" className={PHONE_ROW}><span aria-hidden="true" className="size-8 shrink-0" />All charts</NavLink></li>
        <li><NavLink href="/fingerings" className={PHONE_ROW}><span aria-hidden="true" className="size-8 shrink-0" />Find a note</NavLink></li>
      </ul>
      <div className={PHONE_GROUP}>
        <h2 className={PHONE_H}>Scales</h2>
        <ul className="mt-2">
          <li><NavLink href="/scales" section className={PHONE_ROW}>Scale sheets</NavLink></li>
        </ul>
      </div>
      <div className={PHONE_GROUP}>
        <h2 className={PHONE_H}>Print and practice</h2>
        <ul className="mt-2">
          {WORKSHEETS.filter(w => w !== '-').map(w => <li key={w.href}><WorksheetRow w={w} phone /></li>)}
        </ul>
      </div>
      <div className={PHONE_GROUP}>
        <h2 className={PHONE_H}>Help</h2>
        <ul className="mt-2">
          <li><NavLink href="/faq" className={PHONE_ROW}>FAQ</NavLink></li>
          <li><NavLink href="/contact" className={PHONE_ROW}>Contact</NavLink></li>
        </ul>
      </div>
    </>
  );

  // The empty div is the first element of every page. After a client-side navigation Next.js scrolls to the
  // top only when the page's first (non-sticky) element is above the viewport; with <main> first, a page left
  // scrolled less than the header's height opened that far down (QA v46 Q3). This div sits at y=0, so any
  // scroll counts, and every in-site navigation opens at the top, as a full page load does.
  return (
    <>
      <div aria-hidden="true" className="h-0" />
      <NavShell charts={charts} worksheets={worksheets} mobile={mobile} />
    </>
  );
}
