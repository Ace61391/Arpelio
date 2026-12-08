# Design principles

The Product Designer keeps this file. Every principle is researched from primary sources on current practice, not written from memory. Each one names its source and says what it means for Arpelio. The principles serve the purpose in `docs/team/STRATEGY.md`: a person finds the fingering fast and trusts it. The list and the rules below are reviewed every release, against the rendered site at 375, 768 and 1280 px and in print. Additions come back from the Product Designer in a review report; the orchestrator commits them.

## Principles

1. **Put the answer first, in the first screen.** People scan in an F or layer-cake pattern and read only the start of headings.
   - Source: https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/
   - For Arpelio: on every note, chart and scale page, the diagram and the fingering in words are seen before any other content. Headings start with the note or instrument name.
2. **Say what the site is and show real examples on the home page.** Use a tagline that names what the site does, show actual content rather than category links, and make one task most prominent.
   - Source: https://www.nngroup.com/articles/homepage-design-principles/
   - For Arpelio: the h1 and sub-line say "fingerings for every band instrument". The hero shows real diagrams and a way to reach a note in two taps. There is one primary button.
3. **Keep body lines to 50–75 characters (80 at most).**
   - Sources: https://baymard.com/blog/line-length-readability and WCAG 1.4.8
   - For Arpelio: prose gets `max-w-prose` (65ch). The intro lines on /instruments and on chart pages ran to about 130 characters at 1280 in v43.
4. **Use one small type scale that steps down on phones.** GOV.UK uses 7 sizes and reserves the largest for exceptional cases.
   - Source: https://design-system.service.gov.uk/styles/type-scale/
   - For Arpelio: 7 HTML sizes (12/14/16/20/24/30–36/48). v43 used 16.
5. **Use one spacing scale with responsive steps, and no hard-coded gaps.**
   - Source: https://design-system.service.gov.uk/styles/spacing/
   - For Arpelio: a 4 px grid, with section rhythm 48 px on mobile and 64 px on desktop.
6. **Contrast: text at least 4.5:1 (large text 3:1); control borders and focus indicators at least 3:1.**
   - Sources: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html and WCAG 1.4.11
   - For Arpelio: the accent colour and the muted grey both failed in v43. School projectors and laptop screens wash colour out, so this matters more here.
7. **Touch targets: 24 px is the AA minimum and 44 px is the target for primary controls.** People touch most accurately in the centre of the screen and least accurately in the corners.
   - Sources: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (SC 2.5.8 AA = 24 px; 2.5.5 = 44 px), https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php (Hoober)
   - For Arpelio: every mobile control is at least 44 px tall, and the whole card or row is the target.
8. **Focus must be visible and strong.** Aim for a 2 px outline at 3:1 contrast against the unfocused state.
   - Source: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html (2.4.13; 2.4.7 is the AA floor)
   - For Arpelio: one global `:focus-visible` ring and a skip link. Teachers on school laptops often use the keyboard.
9. **Reflow at 320 px.** Diagrams are exempt, but tables and text must reflow.
   - Source: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
   - For Arpelio: the "All N fingerings" table becomes stacked rows on phones instead of a hidden side-scroll.
10. **Keep layout shift at 0.1 or below.** Reserve space for content that loads late, and match fallback font metrics.
    - Sources: https://web.dev/articles/cls, https://web.dev/articles/font-best-practices
    - For Arpelio: generated sheets (sight-reading, import) need a minimum height reserved. `next/font` already handles font metrics.
11. **Breadcrumbs show hierarchy, not history.** The current page is not a link. On mobile, avoid wrapping and show only the parent.
    - Source: https://www.nngroup.com/articles/breadcrumbs/
    - For Arpelio: on phones, show "← Flute fingering chart" instead of a 2-line trail with 16 px tall links.
12. **Local navigation and a visible way to find things on content-rich sites.**
    - Sources: https://www.nngroup.com/articles/local-navigation/, https://www.nngroup.com/articles/search-visible-and-simple/
    - For Arpelio: the domain is finite (7 instruments × about 35 notes). A two-step picker (instrument, then note) on the home page, on /fingerings and in the nav does the job of a search box better than free text.
13. **Progressive disclosure, at most two levels.**
    - Source: https://www.nngroup.com/articles/progressive-disclosure/
    - For Arpelio: sight-reading shows instrument, notes and print first, with the rhythm, moves, bars and end-note options under "More options". Import shows file, then instrument, then print.
14. **Empty states give status, a learning cue and a direct way to start.**
    - Source: https://www.nngroup.com/articles/empty-state-interface-design/
    - For Arpelio: the /import empty state gets a "Try a sample score" button.
15. **Print is a separate design.** Hide controls, keep cards and headings with their content (`break-inside: avoid`, `break-after: avoid`), set colours explicitly and repeat table headers.
    - Sources: https://flaviocopes.com/css-printing/, https://developer.mozilla.org/en/CSS/page-break-inside, https://www.smashingmagazine.com/2013/03/tips-and-tricks-for-print-style-sheets/
    - For Arpelio: the US Letter page is the product. A default worksheet fits one page, and a chart page printed with Ctrl+P is a usable handout.
16. **Learn from comparable answer pages.**
    - **Yamaha** (https://www.yamaha.com/en/musical_instrument_guide/trumpet/play/play002.html). Good: one diagram with the staff right under it, and clicking a note cycles through alternates. Bad: heavy corporate navigation, no address per note, the answer sits below a large header.
    - **Tomplay** (https://tomplay.com/fingering-charts/trumpet). Good: the h1 is the search term and there is a PDF link. Bad: a promo bar, a cookie bar and a 3D hero push the answer below the fold on mobile.
    - **flutetunes** (https://www.flutetunes.com/fingerings/basic-fingerings.php) **and the Woodwind Fingering Guide** (https://www.wfg.woodwind.org/flute/fl_fing.html). Good: deep coverage of alternates. Bad: a consent wall, dated visuals, not built for mobile.
    - **MDN** (https://developer.mozilla.org/en-US/docs/Web/CSS/break-inside). Good: breadcrumbs, a filterable local-nav sidebar, an "In this article" list, and the answer in the first sentence. MDN is the model for chart → note navigation.
    - For Arpelio: note pages already beat all of these on clarity; keep them that way.

## Design system rules

### Colour tokens
Set in `tailwind.config.js`. Ratios are measured against white unless stated.

- `accent.DEFAULT` → **#3d5be3** (5.52:1 on white; 4.9:1 on accent-light #eef1fe)
- `accent.hover` → **#2f4bc9** (7.07:1)
- `ink`: #1a1d23 (headings, note names)
- `body`: #4a5060 (8.05:1)
- `muted`: #6b7385 (4.76:1 on white; 4.51:1 on #f8f9fb). This replaces #7a8294 (3.85:1) and #9aa1b1 (2.59:1) everywhere text is shown.
- `line`: #e5e8ed, for card borders only (1.23:1, which is decorative and not allowed for control borders)
- `control`: #858c9c, for input, select and checkbox borders (3.37:1)
- #b0b5c0 (2.06:1) is only for decoration and disabled states, never for information.
- Footer links: #b5bbc8 on #1a1d23 (8.77:1). This replaces #7a8294 (4.38:1).

### Type scale
These are the only sizes allowed.

- Display: `text-4xl sm:text-5xl` (home only)
- H1: `text-3xl sm:text-4xl font-extrabold tracking-tight`
- H2: `text-xl sm:text-2xl font-bold tracking-tight`
- H3: `text-base font-bold`
- Body: `text-base leading-relaxed text-body`, prose `max-w-prose`
- Small: `text-sm`
- Caption: `text-xs text-muted` (the minimum on screen)
- Fingering text: `font-mono` at `text-sm`, or `text-2xl` on note pages

Sentence case for every heading and label. No 10, 11, 13, 15, 18, 22, 28 or 40 px.

### Spacing scale
- Page: `px-4 sm:px-6 md:px-8`, `pt-6 md:pt-8`
- Breadcrumb to h1: `mt-4`
- h1 to content: `mt-6`
- Between sections: `mt-12 md:mt-16`
- Section heading to content: `mt-4`
- Grids: `gap-3 sm:gap-4`
- Card padding: `p-4 sm:p-5`

### Buttons
- Base: `inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-lg text-sm sm:text-base font-bold whitespace-nowrap`
- Primary: `bg-accent text-white hover:bg-accent-hover`. One per view.
- Secondary: `border border-accent text-accent bg-white hover:bg-accent-light`
- Link: `text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent`
- Not allowed:
  - `text-xs px-4 py-2` buttons
  - grey-bordered secondary buttons
  - button labels that wrap
  - outline boxes of uneven height in one group

### Cards
- Base: `bg-white border border-line rounded-card p-4 sm:p-5`
- Interactive: add `hover:border-[#c9ced8] hover:shadow-sm` (no `-translate-y-0.5`)
- Selected: `border-accent ring-1 ring-accent`
- Dashed borders only on drop zones

### Pills, tags and related links
Three distinct jobs, three looks.

- **Filter or toggle pill:** `rounded-full border border-line min-h-10 sm:min-h-9 px-4 text-sm font-semibold`. Active: `border-accent bg-accent-light text-accent`, with `aria-pressed`.
- **Tag** (not clickable): `rounded-md bg-[#f3f4f7] px-2 py-0.5 text-xs text-body whitespace-nowrap`
- **Related link:** `inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-accent hover:text-accent`. This is the only style for every "More for…", "Other charts", "Concert … on other instruments", "Scales with…", first-five and builder link list.

### Tables
- `w-full text-sm`
- th: `text-xs font-semibold uppercase tracking-wide text-muted bg-[#f8f9fb] px-4 py-2`
- td: `px-4 py-3 border-t border-[#eef0f4]`
- Below sm: each row becomes `grid grid-cols-[auto_1fr] gap-x-3 py-3 border-t`, with note and fingering on line 1 and the notes as `text-sm text-body` on line 2. There is no sideways scroll.
- Print: `thead { display: table-header-group }`

### Form controls
- Label: `block text-sm font-semibold text-ink mb-1.5`
- Input or select: `min-h-11 w-full rounded-lg border border-control px-3 text-base focus-visible:ring-2 focus-visible:ring-accent`. `text-base` avoids iOS zoom. Selects must not truncate their option text; give them `min-w-[12rem]` or a full row.
- Checkbox: `size-5 accent-[#3d5be3]`, wrapped in its label so the clickable area is at least 24 px
- Help text: `mt-1 text-sm text-muted`

### Callouts
- Info: `rounded-card bg-[#f8f9fb] border border-line p-4 text-sm text-body`
- Caution: `bg-warm-light border-warm`
- Explanatory text is never `text-xs` grey paragraphs.

### Focus and page frame
- `globals.css`: `:focus-visible { outline: 2px solid #3d5be3; outline-offset: 2px; }`
- First element in `body`: `<a href="#main" class="sr-only focus:not-sr-only …">Skip to content</a>`
- `body`: `min-h-screen flex flex-col`; `main`: `flex-1`, so the footer always reaches the bottom
- Sticky header: anchor targets get `scroll-mt-20`
- Generated sheets: reserve `min-h-[70vh]` on `.score-pages` until rendered (layout shift 0.1 or below)

### Print
- `print:hidden` on nav, footer and every control (buttons, filter pills, counts)
- Cards: `print:break-inside-avoid`; headings: `break-after: avoid`
- Default worksheets of 16 notes or fewer fit one Letter page (`print:grid-cols-4 print:gap-3`, cards `print:py-2`)
- A chart page printed with Ctrl+P: `print:grid-cols-4 print:gap-2`, cards `print:p-2`, and a print-only line naming the filter shown ("Showing: Beginner notes (13)")
- Explicit black ink for fingerings, staff and clefs at #555 or darker
- `@page` Letter, 0.5 in margins (landscape only where the layout needs it, as on first-five)

### Navigation structure
- Header: Logo | **Fingering charts ▾** (7 instruments plus "All instruments") | Scales | Worksheets ▾ | [Print a worksheet, secondary style]
- Mobile: logo plus a 44×44 menu button only. The menu panel is `fixed inset-x-0 top-[64px] bottom-0 bg-white overflow-y-auto px-6 py-4`, with these groups:
  1. Fingering charts: the 7 instruments as 44 px rows with icons
  2. Scales
  3. Worksheets
  4. FAQ and Contact
- Home and the future `/fingerings` hub: a two-step picker. Instrument chips (`min-h-11`, `aria-pressed`), then note chips (`min-h-11 min-w-11`, links to note pages). Any note is two taps away.
- Chart page: the note grid is the local navigation.
- Note page: breadcrumb (on phones, the parent only) plus half-step and "Notes around".
- No free-text search at the current size; revisit when clarinet, saxophone or strings arrive.
- Note names: band spelling first everywhere (`B♭4`, with A♯4 as the small secondary name), always with the octave number on chart cards.

## Measured baseline, v43 (2026-12-08)
Measured on production with headless Chrome at 375, 768 and 1280 px.

- **Contrast on white:**
  - Muted #7a8294 (about 2,700 text uses): 3.85:1, fail
  - #b0b5c0: 2.06:1, fail
  - #9aa1b1 (81 uses): 2.59:1, fail
  - Accent #4f6df5 as text: 4.34:1, fail; white on accent (every primary button): 4.34:1, fail
  - Accent on accent-light (active pills): 3.85:1, fail
  - #6b7385: 4.76:1, pass; #4a5060: 8.05:1, pass; #3d5be3: 5.52:1, pass
- **Contrast elsewhere:**
  - Footer links #7a8294 on #1a1d23: 4.38:1, fail
  - Input borders #e5e8ed on white: 1.23:1, fail (control borders need 3:1)
- **Horizontal page overflow:** 0 px on every page at every width.
- **Font sizes:** 16 distinct HTML sizes (10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 30, 36, 40, 48 px), plus SVG text.
- **Line length:** about 130 characters on the /instruments and chart-page intros at 1280; FAQ and privacy about 95.
- **Touch targets at 375:**
  - Header "Worksheets" control 94×20; breadcrumb links 16–18 px tall
  - Checkboxes 16×16; "Show full range" 16 px tall
  - Most pass the 24 px AA spacing exception; primary mobile controls miss 44 px.
- **Focus:** no skip link. Header, pills and buttons show only the browser's default 1 px auto outline; note cards have a custom ring.
- **Layout shift:** 0.000 on home, chart, note and builder pages; 0.075 on /sight-reading (the sheet and footer move).
- **Chart cards on mobile:** 264 px tall each (flute at 375), with 1 note per card row.
- **Home position of the instruments section:** y = 1865 of 3392 at 1280; y = 3488 of 7083 at 375.
- **Print:**
  - Chart page (flute) prints on 6 pages with controls visible
  - The default 13-note builder worksheet prints on 2 pages in all 3 modes
  - Note pages, scale sheets, first-five (landscape), the import part and the sight-reading sheet print cleanly

## Added from the Release 3 pre-ship review (2026-12-08)

17. **The primary button produces what the visitor came for.** For import and the band pack that is the printed part with fingerings; file exports are secondary. Source: https://www.nngroup.com/articles/progressive-disclosure/
18. **One segmented-control style; the selected state has a non-colour cue at 3:1 or better (a ring or border).** Arrow keys move the selection. Sources: https://www.nngroup.com/articles/toggle-switch-guidelines/ , WCAG 1.4.11, https://www.w3.org/WAI/ARIA/apg/patterns/radio/
19. **At most one callout per card; warnings sit in the content, in neutral amber, with no alarm words.** Each status is said once, next to the thing it describes. Sources: https://design-system.service.gov.uk/components/notification-banner/ , https://www.nngroup.com/articles/indicators-validations-notifications/
20. **Every row action says which row it acts on to screen readers.** Source: https://design-system.service.gov.uk/components/summary-list/
21. **A printed answer key names itself in the page title and in every running header, once.** Source: Carnegie Hall Music Educators Toolbox student and teacher worksheets.

## Added from the Release 4 reviews (2026-12-08)

22. **The visible sentence is the diagram's text alternative.** Where a fingering is stated in words next to its diagram, the diagram is hidden from screen readers; where no sentence is visible, the link carries the words. Source: https://www.w3.org/WAI/tutorials/images/complex/
23. **On phones, rows people compare keep name, staff and diagram in fixed positions and at one width.**
24. **Every printed page except the last is at least two-thirds full.**
25. **Fingering shorthand is set without ligatures.** `-|` must print as two characters.
26. **Never use dense grid packing on ordered reference grids.** Visual order equals pitch order equals DOM order (WCAG 1.3.2, 2.4.3). An opened card spans its row instead.
27. **Finders are progressive enhancement over real links.** Every destination is a link in the server HTML.
28. **Site navigation uses the disclosure pattern, never `role="menu"`.** Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
29. **Cards in a row share one height; actions align along the bottom.**
