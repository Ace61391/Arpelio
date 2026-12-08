'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// A header link that marks itself as current (Release 5 spec, section 3): aria-current="page" on an exact
// match; with section, aria-current="true" on the pages under it (an instrument on its note pages).
export default function NavLink({ href, section = false, ...rest }) {
  const pathname = usePathname() || '';
  const current = pathname === href ? 'page' : section && pathname.startsWith(`${href}/`) ? 'true' : undefined;
  return <Link href={href} aria-current={current} {...rest} />;
}
