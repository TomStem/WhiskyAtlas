import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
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
  const use = () => useSyncExternalStore(nav.subscribe, () => nav.s.version, () => nav.s.version);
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

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ query: { pages: {} } }),
  }));
});
afterEach(() => vi.unstubAllGlobals());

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

// At the overview, nearby markers are grouped in clusters; "Toon op kaart" shows one marker individually.
async function revealMarker(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: `Toon ${name} op de kaart` }));
  return screen.getByRole('button', { name: new RegExp(`^${name}, `), pressed: true });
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
  it('renders on the server without accessing window', () => {
    vi.stubGlobal('window', undefined);
    expect(() => renderToString(<HomePage />)).not.toThrow();
  });

  it('lists all distilleries and map markers initially', () => {
    renderAt('/');
    expect(screen.getByRole('status')).toHaveTextContent(`${DISTILLERIES.length} van ${DISTILLERIES.length}`);
    const clusters = screen.getAllByRole('button', { name: /^Groep van \d+ distilleerderijen/ });
    const singles = screen.getAllByRole('button', { name: /, .+, .+/ });
    const grouped = clusters.reduce((n, c) => n + Number(/Groep van (\d+)/.exec(c.getAttribute('aria-label')!)![1]), 0);
    expect(clusters.length).toBeGreaterThan(0);
    expect(singles.length + grouped).toBe(DISTILLERIES.length);
  });

  it('filters list and map together and can be reset', async () => {
    const user = userEvent.setup();
    const router = renderAt('/');
    await user.click(screen.getByRole('radio', { name: 'Uitgesproken' }));
    expect(router.location.search).toBe('?rook=sterk');
    expect(screen.getByRole('status')).toHaveTextContent('2 van');
    expect(screen.getAllByRole('link', { name: /^(Laphroaig|Ardbeg)$/ })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Glenfiddich' })).not.toBeInTheDocument();
    // Both Islay markers are near each other and form one cluster of 2.
    expect(screen.getByRole('button', { name: /^Groep van 2 distilleerderijen/ })).toBeInTheDocument();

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
    const marker = await revealMarker(user, 'Talisker');
    marker.focus();
    await user.keyboard('{Enter}');
    const dialog = screen.getByRole('dialog', { name: 'Talisker' });
    expect(within(dialog).getByRole('link', { name: 'Bekijk Talisker' })).toHaveAttribute('href', '/distilleerderij/talisker');
  });

  it('zooms the map to a distillery selected from the list', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const map = screen.getByRole('group', { name: /Kaart van Schotland/ });
    const fullView = map.getAttribute('viewBox');
    await user.click(screen.getByRole('button', { name: 'Toon Ardbeg op de kaart' }));
    expect(map.getAttribute('viewBox')).not.toBe(fullView);
    expect(screen.getByRole('button', { name: /^Ardbeg, /, pressed: true })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zoom uit' }));
    expect(map.getAttribute('viewBox')).toBe(fullView);
    expect(screen.getAllByRole('button', { name: /^Groep van/ }).length).toBeGreaterThan(0);
  });

  it('updates the search and results when navigating browser history', () => {
    renderAt('/?zoek=ardbeg');
    expect(screen.getByRole('searchbox', { name: 'Zoek op naam' })).toHaveValue('ardbeg');
    act(() => {
      nav.go('/?zoek=talisker');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('searchbox', { name: 'Zoek op naam' })).toHaveValue('talisker');
    expect(screen.getByRole('link', { name: 'Talisker' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ardbeg' })).not.toBeInTheDocument();
  });

  it('zooms into a cluster with mouse and keyboard so its markers become reachable, and zooms back out', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const map = screen.getByRole('group', { name: /Kaart van Schotland/ });
    const fullView = map.getAttribute('viewBox');
    const zoomOut = screen.getByRole('button', { name: 'Zoom uit' });
    expect(zoomOut).toHaveAttribute('aria-disabled', 'false'); // the default view is cropped: the full map is one step out
    const before = screen.getAllByRole('button', { name: /^Groep van/ }).length;

    const cluster = screen.getAllByRole('button', { name: /^Groep van 2 distilleerderijen/ })[0];
    cluster.focus();
    await user.keyboard('{Enter}');
    expect(map.getAttribute('viewBox')).not.toBe(fullView);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(map).toHaveFocus();
    expect(screen.getAllByRole('button', { name: /, .+, .+/ }).length).toBeGreaterThanOrEqual(2);
    expect(zoomOut).toHaveAttribute('aria-disabled', 'false');

    await user.click(zoomOut);
    expect(map.getAttribute('viewBox')).toBe(fullView);
    expect(screen.getAllByRole('button', { name: /^Groep van/ })).toHaveLength(before);
    expect(zoomOut).toHaveAttribute('aria-disabled', 'false');

    // Space and click work too.
    screen.getAllByRole('button', { name: /^Groep van/ })[0].focus();
    await user.keyboard(' ');
    expect(map.getAttribute('viewBox')).not.toBe(fullView);
  });

  it('opens the modal from a marker but only zooms from "Toon op kaart"', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: 'Toon Talisker op de kaart' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Talisker, /, pressed: true }));
    expect(screen.getByRole('dialog', { name: 'Talisker' })).toBeInTheDocument();
  });

  it('lists distilleries alphabetically', () => {
    renderAt('/');
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent!);
    expect(names).toHaveLength(DISTILLERIES.length);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' })));
  });

  it('searches by name in list and map, together with the other filters', async () => {
    const user = userEvent.setup();
    const router = renderAt('/');
    const search = screen.getByRole('searchbox', { name: 'Zoek op naam' });
    await user.type(search, 'ard');
    expect(router.location.search).toBe('?zoek=ard');
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('passen bij je zoekopdracht');
    expect(status).not.toHaveTextContent('filters');
    const cards = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent!);
    expect(cards).toContain('Ardbeg');
    expect(cards.every((n) => n.toLowerCase().includes('ard'))).toBe(true);
    // The map shows only matching markers: single ones or clusters, never non-matching names.
    const mapGroups = screen.getAllByRole('button', { name: /, .+, .+|^Groep van/ });
    const count = mapGroups.reduce((n, b) => n + Number(/^Groep van (\d+)/.exec(b.getAttribute('aria-label')!)?.[1] ?? 1), 0);
    expect(count).toBe(cards.length);

    await user.click(screen.getByRole('radio', { name: 'Islay' }));
    expect(router.location.search).toBe('?regio=islay&zoek=ard');
    expect(status).toHaveTextContent('2 van');
    expect(status).toHaveTextContent('zoekopdracht en filters');
    expect(screen.getAllByRole('button', { name: /, Islay, / })).toHaveLength(2);
    await user.type(search, 'b');
    expect(status).toHaveTextContent('1 van');
    expect(screen.getByRole('button', { name: /^Ardbeg, / })).toBeInTheDocument();

    // "Filters wissen" clears only the filters and keeps the search.
    await user.click(screen.getByRole('button', { name: 'Filters wissen' }));
    expect(search).toHaveValue('ardb');
    expect(router.location.search).toBe('?zoek=ardb');
  });

  it('explains an empty search without offering a filter reset', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.type(screen.getByRole('searchbox', { name: 'Zoek op naam' }), 'zzzz');
    expect(screen.getByRole('status')).toHaveTextContent('Geen distilleerderijen gevonden');
    expect(screen.getByText('Geen resultaten bij deze zoekopdracht.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Alle filters wissen' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filters wissen' })).toHaveAttribute('disabled');
    await user.click(screen.getByRole('button', { name: 'Zoekopdracht wissen' }));
    expect(screen.getByRole('status')).toHaveTextContent(`${DISTILLERIES.length} van`);
    expect(screen.getByRole('searchbox', { name: 'Zoek op naam' })).toHaveValue('');
  });

  it('offers both resets when search and filters together find nothing', async () => {
    const user = userEvent.setup();
    renderAt('/?regio=lowland&zoek=laphroaig');
    expect(screen.getByRole('searchbox', { name: 'Zoek op naam' })).toHaveValue('laphroaig');
    expect(screen.getByText(/past bij je filters/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Alle filters wissen' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 van');
    expect(screen.getByRole('searchbox', { name: 'Zoek op naam' })).toHaveValue('laphroaig');
  });

  it('shows a Commons photo with visible photographer, license, and source attribution', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        query: {
          pages: {
            1: {
              title: 'File:Talisker Distillery.jpg',
              imageinfo: [{
                thumburl: 'https://upload.wikimedia.org/talisker.jpg',
                descriptionurl: 'https://commons.wikimedia.org/wiki/File:Talisker.jpg',
                extmetadata: {
                  Artist: { value: '<a>Jane Photographer</a>' },
                  LicenseShortName: { value: 'CC BY-SA 4.0' },
                },
              }],
            },
          },
        },
      }),
    }));
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await revealMarker(user, 'Talisker'));
    const photo = await screen.findByRole('img', { name: 'Talisker distilleerderij' });
    expect(photo).toHaveAttribute('data-nimg', '1');
    expect(photo.getAttribute('src')).toContain('/_next/image?url=');
    expect(screen.getByText(/Jane Photographer · CC BY-SA 4.0/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'bron' })).toHaveAttribute(
      'href',
      'https://commons.wikimedia.org/wiki/File:Talisker.jpg',
    );
  });

  it('links the list to the SWA map', () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Bron: SWA' })).toHaveAttribute(
      'href',
      'https://www.scotch-whisky.org.uk/discover-scotch/distillery-map/',
    );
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

    // Choosing "Toon op kaart" closes the sheet and zooms to the marker, without the dialog.
    await user.click(screen.getByRole('button', { name: 'Toon Ardbeg op de kaart' }));
    expect(screen.queryByRole('link', { name: 'Ardbeg' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Ardbeg, /, pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Lijst/ })).toHaveFocus();
    // A marker still opens the dialog.
    await user.click(screen.getByRole('button', { name: /^Ardbeg, /, pressed: true }));
    await user.click(screen.getByRole('button', { name: 'Ardbeg sluiten' }));
    expect(screen.getByRole('button', { name: /^Ardbeg, / })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Filters 1 actief' }));
    await user.click(screen.getByRole('button', { name: 'Filters sluiten' }));
    expect(screen.getByRole('button', { name: 'Filters 1 actief' })).toHaveFocus();
  });

  it('closes a selection with its close button and with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await revealMarker(user, 'Talisker'));
    await user.click(screen.getByRole('button', { name: 'Talisker sluiten' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Talisker, / }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves focus into the dialog and restores it to the marker when closed', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const marker = await revealMarker(user, 'Talisker');
    marker.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Talisker sluiten' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(marker).toHaveFocus();
  });

  it('traps keyboard focus inside the dialog', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await revealMarker(user, 'Talisker'));
    const dialog = screen.getByRole('dialog', { name: 'Talisker' });
    const link = within(dialog).getByRole('link', { name: 'Bekijk Talisker' });
    link.focus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Talisker sluiten' })).toHaveFocus();
  });
});
