import Link from 'next/link';

// Visible breadcrumb: items [{ name, href }], Home first; the last item is the current page.
// Pair it with breadcrumbJsonLd (src/data/structuredData.js) built from the same items.
// Phones (below sm): a single back link to the parent page ("← Flute fingering chart"), because a full trail
// truncated its parents to stubs (v45 gate; DESIGN-PRINCIPLES 11). From sm: the full trail on one line, the
// crumbs after Home truncating with an ellipsis instead of wrapping, so it has the same height in the
// fallback font and in the web font and the page does not shift when the font loads (v45 QA Q2).
export default function Breadcrumb({ items, className = 'mb-3 text-sm md:mb-6' }) {
  const parent = items.length > 1 ? items[items.length - 2] : null;
  return (
    <nav aria-label="Breadcrumb" className={`print:hidden ${className}`}>
      {parent && (
        <Link href={parent.href} className="sm:hidden inline-flex items-center gap-1 min-h-11 text-sm text-muted hover:text-accent">
          <span aria-hidden="true">←</span> {parent.name}
        </Link>
      )}
      <ol className="max-sm:hidden flex flex-nowrap items-center gap-x-2 text-muted min-w-0 whitespace-nowrap">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.href} className={`flex items-center gap-2 min-w-0 ${i === 0 ? 'shrink-0' : last ? 'shrink-0 max-w-[60%]' : ''}`}>
              {i > 0 && <span aria-hidden="true" className="shrink-0">/</span>}
              {last
                ? <span aria-current="page" className="min-w-0 truncate text-ink font-medium">{item.name}</span>
                : (
                  <Link href={item.href} className="inline-flex items-center min-w-0 min-h-6 hover:text-accent transition-colors">
                    <span className="truncate">{item.name}</span>
                  </Link>
                )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
