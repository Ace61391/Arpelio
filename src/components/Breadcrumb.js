import Link from 'next/link';

// Visible breadcrumb: items [{ name, href }], Home first; the last item is the current page.
// Pair it with breadcrumbJsonLd (src/data/structuredData.js) built from the same items.
export default function Breadcrumb({ items, className = 'mb-3 text-xs md:mb-6 md:text-sm' }) {
  return (
    <nav aria-label="Breadcrumb" className={`print:hidden ${className}`}>
      <ol className="flex items-center gap-2 text-[#7a8294] flex-wrap">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {last
                ? <span aria-current="page" className="text-[#1a1d23] font-medium">{item.name}</span>
                : <Link href={item.href} className="hover:text-accent transition-colors">{item.name}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
