// The one button system (docs/team/DESIGN-PRINCIPLES.md, "Buttons"). Class strings only, so server and
// client components can both use them. One primary per view; labels never wrap.
export const BTN_BASE = 'inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-lg text-sm sm:text-base font-bold whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const BTN_PRIMARY = `${BTN_BASE} bg-accent text-white hover:bg-accent-hover`;
export const BTN_SECONDARY = `${BTN_BASE} border border-accent text-accent bg-white hover:bg-accent-light`;
export const BTN_LINK = 'inline-flex items-center min-h-11 text-accent font-semibold underline underline-offset-4 decoration-accent/40 hover:decoration-accent';
// Smaller rows of actions (toolbars, row buttons): same shape, text-sm at every width.
export const BTN_SECONDARY_SM = 'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg text-sm font-bold whitespace-nowrap transition-colors border border-accent text-accent bg-white hover:bg-accent-light disabled:opacity-50 disabled:cursor-not-allowed';

// Form controls (DESIGN-PRINCIPLES "Form controls"): control borders at 3.37:1, text-base so iOS does not zoom.
export const LABEL = 'block text-sm font-semibold text-ink mb-1.5';
export const INPUT = 'min-h-11 w-full rounded-lg border border-control bg-white px-3 text-base text-ink focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';
export const CHECKBOX = 'size-5 shrink-0 accent-[#3d5be3]';
export const HELP = 'mt-1 text-sm text-muted';
