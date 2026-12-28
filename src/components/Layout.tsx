'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  // After a page change, reset scroll and move focus to the content so keyboard and
  // screen reader users start at the top of the new page (not on filter changes).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#inhoud">Direct naar de inhoud</a>
      <header className="site-header">
        <Link href="/" className="brand" aria-label="Whisky Atlas Schotland, naar de kaart">
          <svg aria-hidden="true" viewBox="0 0 40 40" width="34" height="34">
            <circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M20 4v6M20 30v6M4 20h6M30 20h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 9l3.200 8.800L32 21l-8.800 3.200L20 33l-3.200-8.800L8 21l8.800-3.200z" fill="currentColor" />
          </svg>
          <span className="brand-text">
            <span className="brand-name">Whisky Atlas</span>
            <span className="brand-sub">Schotland</span>
          </span>
        </Link>
        <div className="header-links">
          <a className="header-link" href="/projecten/whiskyatlas">← Portfolio</a>
          <a className="header-link" href="#bronnen">Bronnen</a>
        </div>
      </header>
      <main id="inhoud" ref={mainRef} tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer" id="bronnen">
        <p>
          <strong>Kaartgegevens:</strong> Natural Earth (publiek domein), 1:10m Admin 1, vereenvoudigd. De kaart wordt
          volledig lokaal getekend: er worden geen kaarttegels, externe API's of trackers geladen.
        </p>
        <p>
          <strong>Gegevens:</strong> handmatig samengestelde eerste versie. Regio, rokerigheid en smaak zijn indicatieve
          beschrijvingen van de gangbare standaardreeks van elke distilleerderij, geen beoordelingen. Locaties zijn
          op ongeveer 1 km nauwkeurig. Controleer details bij de distilleerderij zelf.
        </p>
      </footer>
    </>
  );
}
