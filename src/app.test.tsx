import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore, type ReactNode } from 'react';
import { DISTILLERIES } from './data/distilleries';
import { Layout } from './components/Layout';
import { DistilleryPage } from './views/DistilleryPage';
import { HomePage } from './views/HomePage';
import { NotFoundPage } from './views/NotFoundPage';

// Minimal in-memory stand-in for the Next.js App Router (path and search; basePath is added by Next itself).
const nav = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const s = { path: '/', search: '', version: 0 };
  const go = (href: string) => {
    const [path, search = ''] = href.split('?');
    s.path = path;
    s.search = search ? `?${search}` : '';
    history.replaceState(null, '', href);
    s.version++;
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
  return { s, go, subscribe };
});

vi.mock('next/navigation', () => {
  const use = () => useSyncExternalStore(nav.subscribe, () => nav.s.version);
  return {
    usePathname: () => (use(), nav.s.path),
    useSearchParams: () => (use(), new URLSearchParams(nav.s.search)),
    useRouter: () => ({ push: nav.go, replace: nav.go }),
  };
});

vi.mock('next/link', () => ({
  default: ({ href, onClick, onNavigate, children, ...rest }: {
    href: string; onClick?: () => void; onNavigate?: () => void; children: ReactNode;
  }) => (
    <a
      href={href}
      {...rest}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
        onNavigate?.();
        nav.go(href);
      }}
    >
      {children}
    </a>
  ),
}));

// Mirrors the App Router: static routes, a [slug] route that 404s for unknown slugs, and a catch-all not-found.
function Routes() {
  const path = useSyncExternalStore(nav.subscribe, () => nav.s.path);
  const m = path.match(/^\/distilleerderij\/([^/]+)$/);
  if (path === '/') return <HomePage />;
  if (m && DISTILLERIES.some((d) => d.slug === m[1])) return <DistilleryPage slug={m[1]} />;
  return <NotFoundPage />;
}

function renderAt(path: string) {
  history.replaceState(null, '', path);
  nav.go(path);
  render(<Layout><Routes /></Layout>);
  return { location: nav.s };
}

describe('routing', () => {
  it('opens a distillery detail page directly via its URL', () => {
    renderAt('/distilleerderij/laphroaig');
    expect(screen.getByRole('heading', { level: 1, name: 'Laphroaig' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "Whisky's" })).toBeInTheDocument();
    expect(screen.getByText('Laphroaig 10 Year Old')).toBeInTheDocument();
    expect(screen.getByText('Rook: uitgesproken')).toBeInTheDocument();
    // The location map on the detail page is display-only.
    expect(screen.queryByRole('button', { name: /Laphroaig, Islay/ })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Laphroaig, Islay/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Terug naar de kaart/ })).toHaveAttribute('href', '/');
  });

  it('links back to the portfolio project page from every page', () => {
    renderAt('/distilleerderij/bestaat-niet');
    // Plain anchor: next/link would prepend the /whiskyatlas basePath.
    expect(screen.getByRole('link', { name: '← Portfolio' })).toHaveAttribute('href', '/projecten/whiskyatlas');
  });

  it('shows a not-found page for an unknown distillery', () => {
    renderAt('/distilleerderij/bestaat-niet');
    expect(screen.getByRole('heading', { level: 1, name: 'Deze pagina bestaat niet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terug naar de kaart' })).toHaveAttribute('href', '/');
  });

  it('shows a not-found page for an unknown route', () => {
    renderAt('/iets/anders');
    expect(screen.getByRole('heading', { level: 1, name: 'Deze pagina bestaat niet' })).toBeInTheDocument();
  });

  it('navigates from the overview to a detail page and back, keeping filters', async () => {
    const user = userEvent.setup();
    const router = renderAt('/?regio=islay');
    await user.click(screen.getByRole('link', { name: 'Ardbeg' }));
    expect(router.location.path).toBe('/distilleerderij/ardbeg');
    expect(screen.getByRole('heading', { level: 1, name: 'Ardbeg' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Terug naar de kaart/ }));
    expect(router.location.path).toBe('/');
    expect(router.location.search).toBe('?regio=islay');
    expect(screen.getByRole('radio', { name: 'Islay' })).toBeChecked();
  });

  it('keeps filters when navigating between distilleries', async () => {
    const user = userEvent.setup();
    renderAt('/?regio=islay');
    await user.click(screen.getByRole('link', { name: 'Ardbeg' }));
    await user.click(screen.getByRole('link', { name: 'Laphroaig' }));
    expect(screen.getByRole('link', { name: /Terug naar de kaart/ })).toHaveAttribute('href', '/?regio=islay');
  });
});

describe('overview filters', () => {
  it('lists all distilleries and map markers initially', () => {
    renderAt('/');
    expect(screen.getByRole('status')).toHaveTextContent(`${DISTILLERIES.length} van ${DISTILLERIES.length}`);
    expect(screen.getAllByRole('button', { name: /, .+, .+/ })).toHaveLength(DISTILLERIES.length);
  });

  it('filters list and map together and can be reset', async () => {
    const user = userEvent.setup();
    const router = renderAt('/');
    await user.click(screen.getByRole('radio', { name: 'Uitgesproken' }));
    expect(router.location.search).toBe('?rook=sterk');
    expect(screen.getByRole('status')).toHaveTextContent('2 van');
    expect(screen.getAllByRole('link', { name: /^(Laphroaig|Ardbeg)$/ })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Glenfiddich' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /, Islay, / })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Filters wissen' }));
    expect(screen.getByRole('status')).toHaveTextContent(`${DISTILLERIES.length} van`);
  });

  it('shows an empty state with a reset action', async () => {
    const user = userEvent.setup();
    renderAt('/?regio=lowland&rook=sterk');
    expect(screen.getByRole('status')).toHaveTextContent('Geen distilleerderijen gevonden');
    const empty = screen.getByText(/Geen enkele distilleerderij/).parentElement!;
    await user.click(within(empty).getByRole('button', { name: 'Alle filters wissen' }));
    expect(screen.getByRole('status')).toHaveTextContent(`${DISTILLERIES.length} van`);
  });

  it('selects a distillery from a map marker and links to its detail page', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const marker = screen.getByRole('button', { name: /^Talisker, /, pressed: false });
    marker.focus();
    await user.keyboard('{Enter}');
    const preview = screen.getByRole('article', { name: 'Geselecteerd: Talisker' });
    expect(within(preview).getByRole('link', { name: 'Bekijk Talisker' })).toHaveAttribute('href', '/distilleerderij/talisker');
  });
});

describe('panels', () => {
  it('toggles the filter and list panels with the keyboard (wide layout)', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const filtersToggle = screen.getByRole('button', { name: 'Filters' });
    expect(filtersToggle).toHaveAttribute('aria-expanded', 'true');
    filtersToggle.focus();
    await user.keyboard('{Enter}');
    expect(filtersToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('radio', { name: 'Islay' })).not.toBeInTheDocument();
    await user.keyboard(' ');
    expect(screen.getByRole('radio', { name: 'Islay' })).toBeInTheDocument();
  });

  it('starts with the map only on a narrow screen and shows one sheet at a time', async () => {
    globalThis.narrowViewport = true;
    const user = userEvent.setup();
    renderAt('/?rook=sterk');
    expect(screen.queryByRole('radio', { name: 'Islay' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filters 1 actief' })).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: 'Filters 1 actief' }));
    expect(screen.getByRole('radio', { name: 'Islay' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Lijst/ }));
    expect(screen.queryByRole('radio', { name: 'Islay' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ardbeg' })).toBeInTheDocument();

    // Choosing "Toon op kaart" closes the sheet and selects the marker.
    await user.click(screen.getByRole('button', { name: 'Toon Ardbeg op de kaart' }));
    expect(screen.queryByRole('link', { name: 'Ardbeg' })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Geselecteerd: Ardbeg' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Selectie Ardbeg sluiten' }));
    expect(screen.getByRole('button', { name: /^Lijst/ })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Filters 1 actief' }));
    await user.click(screen.getByRole('button', { name: 'Filters sluiten' }));
    expect(screen.getByRole('button', { name: 'Filters 1 actief' })).toHaveFocus();
  });

  it('closes a selection with its close button and with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: /^Talisker, /, pressed: false }));
    await user.click(screen.getByRole('button', { name: 'Selectie Talisker sluiten' }));
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Talisker, /, pressed: false }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('keeps focus on a map marker when selecting it by keyboard', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const marker = screen.getByRole('button', { name: /^Talisker, / });
    marker.focus();
    await user.keyboard('{Enter}');
    expect(marker).toHaveFocus();
  });
});
