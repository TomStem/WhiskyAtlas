'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

let pending: { pathname: string; search: string } | null = null;

export function DetailLink({ slug, search, className, children }: {
  slug: string;
  search?: string;
  className?: string;
  children: ReactNode;
}) {
  const pathname = `/distilleerderij/${slug}`;
  return (
    <Link
      href={pathname}
      className={className}
      onNavigate={() => {
        const previousSearch = window.history.state?.whiskyAtlasSearch;
        pending = { pathname, search: search ?? (typeof previousSearch === 'string' ? previousSearch : '') };
      }}
    >
      {children}
    </Link>
  );
}

/** Terug naar het overzicht, met de filters waar de bezoeker vandaan kwam (indien bekend). */
export function BackLink() {
  const pathname = usePathname();
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (pending?.pathname === pathname) {
      window.history.replaceState({ ...window.history.state, whiskyAtlasSearch: pending.search }, '');
      pending = null;
    }
    const saved = window.history.state?.whiskyAtlasSearch;
    setSearch(typeof saved === 'string' ? saved : '');
  }, [pathname]);
  return <Link href={`/${search}`} className="back">← Terug naar de kaart</Link>;
}
