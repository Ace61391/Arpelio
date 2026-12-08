import Link from 'next/link';

// Visible breadcrumb: items [{ name, href }], Home first; the last item is the current page.
// Pair it with breadcrumbJsonLd (src/data/structuredData.js) built from the same items.
// Always one line (v45 QA Q2): the crumbs after Home truncate with an ellipsis instead of wrapping (the parents
// first; the current page keeps its full width up to 60% of the line), so the trail
// has the same height in the fallback font and in the web font and the page does not shift when the font loads.
export default function Breadcrumb({ items, className = 'mb-3 text-sm md:mb-6' }) {
  return (
    <nav aria-label="Breadcrumb" className={`print:hidden ${className}`}>
      <ol className="flex flex-nowrap items-center gap-x-2 text-muted min-w-0 whitespace-nowrap">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.href} className={`flex items-center gap-2 min-w-0 ${i === 0 ? 'shrink-0' : last ? 'shrink-0 max-w-[60%]' : ''}`}>
              {i > 0 && <span aria-hidden="true" className="shrink-0">/</span>}
              {last
                ? <span aria-current="page" className="min-w-0 truncate text-ink font-medium">{item.name}</span>
                : (
                  <Link href={item.href} className="inline-flex items-center min-w-0 min-h-11 sm:min-h-6 hover:text-accent transition-colors">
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
