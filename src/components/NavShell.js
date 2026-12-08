'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useEffect, useCallback } from 'react';
import { BTN_SECONDARY } from './buttons';
import NavLink from './NavLink';

// The header's behaviour (Release 5 spec, section 3); the menu contents come from Nav.js (server) as
// charts / worksheets / mobile. Desktop: two disclosure buttons, one panel open at a time; Escape (focus back
// to the button), a click outside, focus leaving the item, a click on a link or a route change closes it. No
// hover-open. Phones: one Menu button; while open the page behind is inert and does not scroll; Escape, the
// button, a link, a route change or a resize to 768 px or wider closes it.

const CHART_PATHS = ['/instruments', '/fingerings'];
const WORKSHEET_PATHS = ['/builder', '/import', '/sight-reading', '/rhythm-reading', '/first-five-notes'];
// Not made inert: no focusable content, and Next's route announcer must keep announcing.
const SKIP_INERT = new Set(['SCRIPT', 'STYLE', 'NEXT-ROUTE-ANNOUNCER', 'TEMPLATE']);
const inGroup = (pathname, paths) => paths.some(p => pathname === p || pathname.startsWith(`${p}/`));

function Chevron({ open }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon({ open }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5">
      {open
        ? <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        : <path d="M3 5.5h14M3 10h14M3 14.5h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
  );
}

function Disclosure({ id, label, active, open, onToggle, onClose, panelCls, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = e => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, onClose]);
  return (
    <li className="relative" ref={ref}
      onKeyDown={e => {
        if (e.key === 'Escape' && open) { e.stopPropagation(); onClose(); ref.current?.querySelector('button')?.focus(); }
      }}
      // Focus moving to another control outside closes the panel. relatedTarget is null when focus leaves for
      // no element (a click on the page, the window losing focus): the outside-mousedown handler covers clicks.
      onBlur={e => { if (open && e.relatedTarget && !ref.current?.contains(e.relatedTarget)) onClose(); }}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}
        className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:text-accent aria-expanded:text-accent ${active ? 'text-accent' : 'text-body'}`}>
        {label}
        <Chevron open={open} />
      </button>
      {/* A link to the page already shown (another ?mode= of /builder) changes no pathname: close on click. */}
      <div id={id} hidden={!open} onClick={e => { if (e.target.closest('a')) onClose(); }}
        className={`absolute top-full mt-1 rounded-card border border-line bg-white p-1.5 shadow-lg ${panelCls}`}>
        {children}
      </div>
    </li>
  );
}

export default function NavShell({ charts, worksheets, mobile }) {
  const pathname = usePathname() || '';
  const [openPanel, setOpenPanel] = useState(null); // 'charts' | 'worksheets' | null
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const panelRef = useRef(null);
  const closePanel = useCallback(() => setOpenPanel(null), []);

  useEffect(() => { setOpenPanel(null); setMobileOpen(false); }, [pathname]);

  const closeMobile = useCallback((focusButton = true) => {
    setMobileOpen(false);
    if (focusButton) menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    // Everything but the Menu button and the panel is inert while the menu is open: the page behind, the skip
    // link, and the logo and "Fingerings" link in the header (QA v46: Tab reached them). Only elements made
    // inert here are restored.
    const button = menuButtonRef.current;
    const panel = panelRef.current;
    const keep = el => el === button || el === panel || el.contains(button) || el.contains(panel);
    const behind = [];
    const walk = el => {
      for (const child of el.children) {
        if (keep(child)) { if (child !== button && child !== panel) walk(child); }
        else if (!child.inert && !SKIP_INERT.has(child.tagName)) behind.push(child);
      }
    };
    walk(document.body);
    document.documentElement.classList.add('overflow-hidden');
    behind.forEach(el => { el.inert = true; });
    // Tab and Shift+Tab cycle through the Menu button and the panel's links, never past them.
    const focusables = () => [button, ...panel.querySelectorAll('a[href], button:not([disabled])')].filter(Boolean);
    const onKey = e => {
      if (e.key === 'Escape') { closeMobile(true); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || !list.includes(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !list.includes(at))) { e.preventDefault(); first.focus(); }
    };
    const mq = window.matchMedia('(min-width: 768px)');
    const onMq = e => { if (e.matches) closeMobile(false); };
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      behind.forEach(el => { el.inert = false; });
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [mobileOpen, closeMobile]);

  const toggle = key => () => setOpenPanel(p => (p === key ? null : key));

  // Solid white, no backdrop blur: a backdrop-filter would make the header the containing block of the
  // fixed phone menu, which must cover the window below the header.
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white print:hidden">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6 md:px-8">
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
          <span className="text-xl font-extrabold tracking-tight text-ink">Arpelio</span>
        </Link>

        <nav aria-label="Main" className="flex items-center">
          <ul className="hidden md:flex items-center gap-5 lg:gap-7">
            <Disclosure id="nav-charts" label="Fingering charts" active={inGroup(pathname, CHART_PATHS)}
              open={openPanel === 'charts'} onToggle={toggle('charts')} onClose={closePanel} panelCls="left-0 w-72">
              {charts}
            </Disclosure>
            <li>
              <NavLink href="/scales" section
                className="inline-flex min-h-11 items-center text-sm font-semibold text-body hover:text-accent [&[aria-current]]:text-accent">
                Scales
              </NavLink>
            </li>
            <Disclosure id="nav-worksheets" label="Print and practice" active={inGroup(pathname, WORKSHEET_PATHS)}
              open={openPanel === 'worksheets'} onToggle={toggle('worksheets')} onClose={closePanel} panelCls="right-0 w-80">
              {worksheets}
            </Disclosure>
            <li className="hidden lg:block">
              {/* On /builder itself it is the current page, shown as such (QA v46 10). */}
              <Link href="/builder" aria-current={pathname === '/builder' ? 'page' : undefined}
                className={`${BTN_SECONDARY} aria-[current=page]:bg-accent-light`}>Print a worksheet</Link>
            </li>
          </ul>

          {/* Phones: one link where it fits (orchestrator decision 2; from 360 px, it does not fit at 320) */}
          <NavLink href="/fingerings"
            className="mr-3 hidden min-h-11 items-center text-sm font-semibold text-body hover:text-accent min-[360px]:inline-flex md:!hidden [&[aria-current]]:text-accent">
            Fingerings
          </NavLink>
          <button type="button" ref={menuButtonRef} aria-expanded={mobileOpen} aria-controls="nav-mobile"
            onClick={() => (mobileOpen ? closeMobile(true) : setMobileOpen(true))}
            className="md:hidden inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-control px-3 text-sm font-semibold text-ink">
            <MenuIcon open={mobileOpen} />
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
          <div id="nav-mobile" ref={panelRef} hidden={!mobileOpen} onClick={e => { if (e.target.closest('a')) closeMobile(false); }}
            className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto overscroll-contain border-t border-line bg-white px-4 pb-8 pt-4 md:hidden">
            {mobile}
          </div>
        </nav>
      </div>
    </header>
  );
}
