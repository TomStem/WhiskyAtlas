import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
// RouterProvider comes from the main entry here so tests share one React Router instance.
import { createMemoryRouter, RouterProvider } from 'react-router';
import { DISTILLERIES } from './data/distilleries';
import { routes } from './router';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('routing', () => {
  it('opens a distillery detail page directly via its URL', () => {
    renderAt('/distilleerderij/laphroaig');
    expect(screen.getByRole('heading', { level: 1, name: 'Laphroaig' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "Whisky's" })).toBeInTheDocument();
    expect(screen.getByText('Laphroaig 10 Year Old')).toBeInTheDocument();
    expect(screen.getByText('Rook: uitgesproken')).toBeInTheDocument();
    expect(document.title).toBe('Laphroaig – Whisky Atlas Schotland');
    // The location map on the detail page is display-only.
    expect(screen.queryByRole('button', { name: /Laphroaig, Islay/ })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Laphroaig, Islay/ })).toBeInTheDocument();
  });

  it('shows a not-found page for an unknown distillery', () => {
    renderAt('/distilleerderij/bestaat-niet');
    expect(screen.getByRole('heading', { level: 1, name: /kennen we niet/ })).toBeInTheDocument();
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
    expect(router.state.location.pathname).toBe('/distilleerderij/ardbeg');
    expect(screen.getByRole('heading', { level: 1, name: 'Ardbeg' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Terug naar de kaart/ }));
    expect(router.state.location.pathname).toBe('/');
    expect(router.state.location.search).toBe('?regio=islay');
    expect(screen.getByRole('radio', { name: 'Islay' })).toBeChecked();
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
    expect(router.state.location.search).toBe('?rook=sterk');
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
