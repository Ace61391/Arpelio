import Link from 'next/link';

// The one style for every list of related links: "More for …", "Other charts", "Concert … on other
// instruments", "Scales with …", first-five and builder link lists (DESIGN-PRINCIPLES "Pills, tags and related links").
export const RELATED_LINK = 'inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors';

export default function RelatedLink({ href, children, className = '', ...rest }) {
  return <Link href={href} className={`${RELATED_LINK} ${className}`} {...rest}>{children}</Link>;
}

// A wrapping row of related links.
export function RelatedLinks({ children, className = '' }) {
  return <div className={`flex flex-wrap gap-2 ${className}`}>{children}</div>;
}
