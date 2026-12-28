import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MapView } from './components/MapView';
import { DISTILLERIES, type Distillery } from './data/distilleries';
import { MAP_HEIGHT, MAP_WIDTH, project } from './data/scotland-map';
import { FULL, MIN_WIDTH, OVERVIEW, clampBox, panBox, zoomBox } from './mapViewport';

const base = DISTILLERIES[0];
const make = (slug: string, region: Distillery['region'], lon: number, lat: number): Distillery =>
  ({ ...base, slug, name: slug, region, lon, lat, place: 'Plaats' });
// Two Speyside + one Islay at (almost) the same spot form one mixed cluster; one lone Lowland marker stands apart.
const MIXED = [
  make('a', 'speyside', -3.2, 57.4), make('b', 'speyside', -3.2, 57.41), make('c', 'islay', -3.19, 57.4),
];
const LONE = make('z', 'lowland', -4.3, 55.9);

const box = (el: Element) => (el.getAttribute('viewBox') ?? '').split(' ').map(Number);
const mapEl = () => screen.getByRole('group', { name: /Kaart van Schotland/ });
const ptr = (id: number, type = 'mouse') => ({ pointerId: id, pointerType: type, button: 0 });

function setup(onSelect = vi.fn()) {
  const all = [...MIXED, LONE];
  render(<MapView all={all} active={all} onSelect={onSelect} />);
  return { onSelect, map: mapEl() };
}
const wheel = (map: Element, deltaY: number) => fireEvent.wheel(map, { deltaY, clientX: 0, clientY: 0 });

describe('viewport math', () => {
  it('keeps zoom and pan within the map', () => {
    expect(clampBox({ x: -50, y: -50, w: 9999, h: 9999 })).toBe(FULL);
    expect(clampBox({ x: 0, y: 0, w: 1, h: 1 }).w).toBe(MIN_WIDTH);
    const z = zoomBox(FULL, 0.5, 100, 100);
    const far = panBox(z, 1e6, 1e6);
    expect(far.x + far.w).toBeCloseTo(MAP_WIDTH);
    expect(panBox(z, -1e6, -1e6)).toMatchObject({ x: 0, y: 0 });
  });
});

describe('default overview', () => {
  it('shows every distillery, larger than the full map, without the empty north', () => {
    expect(DISTILLERIES).toHaveLength(150);
    for (const d of DISTILLERIES) {
      const p = project(d.lon, d.lat);
      expect(p.x).toBeGreaterThan(OVERVIEW.x + 40);
      expect(p.x).toBeLessThan(OVERVIEW.x + OVERVIEW.w - 40);
      expect(p.y).toBeGreaterThan(OVERVIEW.y + 100); // room for Orkney's labels
      expect(p.y).toBeLessThan(OVERVIEW.y + OVERVIEW.h - 40);
    }
    // Same aspect, inside the map, ~20-25% larger scale where the height limits the view.
    expect(OVERVIEW.w / OVERVIEW.h).toBeCloseTo(FULL.w / FULL.h);
    expect(OVERVIEW.x).toBeGreaterThanOrEqual(0);
    expect(OVERVIEW.x + OVERVIEW.w).toBeLessThanOrEqual(MAP_WIDTH);
    expect(OVERVIEW.y + OVERVIEW.h).toBe(MAP_HEIGHT);
    const gain = FULL.h / OVERVIEW.h;
    expect(gain).toBeGreaterThanOrEqual(1.2);
    expect(gain).toBeLessThanOrEqual(1.25);
  });

  it('renders the overview, pans north to Shetland, and resets to the overview', async () => {
    const user = userEvent.setup();
    render(<MapView all={DISTILLERIES} active={DISTILLERIES} onSelect={() => {}} />);
    const map = mapEl();
    const def = box(map);
    expect(def).toEqual([OVERVIEW.x, OVERVIEW.y, OVERVIEW.w, OVERVIEW.h]);
    map.focus();
    for (let i = 0; i < 10; i++) await user.keyboard('{ArrowUp}');
    expect(box(map)[1]).toBe(0); // Shetland (north of the default view) is reachable
    expect(box(map)[2]).toBe(OVERVIEW.w);
    await user.click(screen.getByRole('button', { name: 'Herstel kaart' }));
    expect(box(map)).toEqual(def);
  });

  it('keeps clusters on the overview, including after panning', () => {
    const { map } = setup();
    expect(screen.getByRole('button', { name: /^Groep van 3/ })).toBeInTheDocument();
    fireEvent.pointerDown(map, { ...ptr(1), clientX: 100, clientY: 100 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 100, clientY: 300 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 100, clientY: 300 });
    expect(box(map)[2]).toBe(OVERVIEW.w);
    expect(screen.getByRole('button', { name: /^Groep van 3/ })).toBeInTheDocument();
  });

  it('does not expand clusters for a selection while at the overview', () => {
    const all = [...MIXED, LONE];
    render(<MapView all={all} active={all} selected="z" onSelect={() => {}} fitTo={[]} />);
    expect(screen.getByRole('button', { name: /^Groep van 3/ })).toBeInTheDocument();
  });

  it('zooms to a selected distillery and the filtered region instead of the overview', () => {
    render(<MapView all={[...MIXED, LONE]} active={[LONE]} selected="z" onSelect={() => {}} fitTo={[LONE]} minWidth={85} />);
    expect(box(mapEl())[2]).toBeLessThan(OVERVIEW.w);
    expect(screen.getByRole('button', { name: /^z, Lowland/ })).toBeInTheDocument();
  });
});

describe('MapView pan and zoom', () => {
  it('zooms with the wheel, within bounds, and zooms out to the full map', () => {
    const { map } = setup();
    const full = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
    wheel(map, -300);
    expect(box(map)[2]).toBeLessThan(OVERVIEW.w);
    for (let i = 0; i < 40; i++) wheel(map, -500);
    expect(box(map)[2]).toBeCloseTo(MIN_WIDTH);
    for (let i = 0; i < 60; i++) wheel(map, 500);
    expect(map.getAttribute('viewBox')).toBe(full);
  });

  it('drags with the mouse, stays inside the map and does not activate a marker or cluster', () => {
    const { map, onSelect } = setup();
    // At the full view there is nothing to pan to.
    for (let i = 0; i < 60; i++) wheel(map, 500);
    const full = map.getAttribute('viewBox');
    fireEvent.pointerDown(map, { ...ptr(1), clientX: 100, clientY: 100 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 160, clientY: 140 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 160, clientY: 140 });
    expect(map.getAttribute('viewBox')).toBe(full);

    wheel(map, -400);
    const zoomed = box(map);
    const cluster = screen.getAllByRole('button', { name: /^Groep van/ })[0];
    fireEvent.pointerDown(cluster, { ...ptr(1), clientX: 100, clientY: 100 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 160, clientY: 130 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 160, clientY: 130 });
    fireEvent.click(cluster);
    const panned = box(map);
    expect(panned[0]).toBeLessThan(zoomed[0]); // dragging right moves the view left
    expect(panned[2]).toBe(zoomed[2]);
    expect(map).not.toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button', { name: /^Groep van/ }).length + screen.queryAllByRole('button', { name: /, .+, / }).length).toBeGreaterThan(0);

    // Dragging far never leaves the map.
    fireEvent.pointerDown(map, { ...ptr(1), clientX: 0, clientY: 0 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 1e5, clientY: 1e5 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 1e5, clientY: 1e5 });
    expect(box(map)[0]).toBe(0);
    expect(box(map)[1]).toBe(0);
  });

  it('still activates a marker on a click or a click with tiny jitter', () => {
    const { map, onSelect } = setup();
    const lone = screen.getByRole('button', { name: /^z, Lowland/ });
    fireEvent.pointerDown(lone, { ...ptr(1), clientX: 10, clientY: 10 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 12, clientY: 11 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 12, clientY: 11 });
    fireEvent.click(lone);
    expect(onSelect).toHaveBeenCalledWith('z');
  });

  it('a drag does not suppress the next genuine click', () => {
    const { map, onSelect } = setup();
    const lone = screen.getByRole('button', { name: /^z, Lowland/ });
    wheel(map, -300);
    fireEvent.pointerDown(lone, { ...ptr(1), clientX: 0, clientY: 0 });
    fireEvent.pointerMove(map, { ...ptr(1), clientX: 50, clientY: 0 });
    fireEvent.pointerUp(map, { ...ptr(1), clientX: 50, clientY: 0 });
    fireEvent.click(lone);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.pointerDown(lone, { ...ptr(2), clientX: 5, clientY: 5 });
    fireEvent.pointerUp(map, { ...ptr(2), clientX: 5, clientY: 5 });
    fireEvent.click(lone);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('pinch-zooms with two touches and never selects afterwards', () => {
    const { map, onSelect } = setup();
    const w0 = box(map)[2];
    const lone = screen.getByRole('button', { name: /^z, Lowland/ });
    fireEvent.pointerDown(lone, { ...ptr(1, 'touch'), clientX: 100, clientY: 100 });
    fireEvent.pointerDown(map, { ...ptr(2, 'touch'), clientX: 140, clientY: 100 });
    fireEvent.pointerMove(map, { ...ptr(2, 'touch'), clientX: 240, clientY: 100 }); // fingers spread: zoom in
    const w1 = box(map)[2];
    expect(w1).toBeLessThan(w0);
    fireEvent.pointerMove(map, { ...ptr(2, 'touch'), clientX: 110, clientY: 100 }); // pinch in: zoom out
    expect(box(map)[2]).toBeGreaterThan(w1);
    fireEvent.pointerUp(map, { ...ptr(2, 'touch') });
    fireEvent.pointerUp(map, { ...ptr(1, 'touch') });
    fireEvent.click(lone);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('has keyboard-operable zoom, reset and pan controls with disabled states', async () => {
    const user = userEvent.setup();
    const { map } = setup();
    const zin = screen.getByRole('button', { name: 'Zoom in' });
    const zout = screen.getByRole('button', { name: 'Zoom uit' });
    const reset = screen.getByRole('button', { name: 'Herstel kaart' });
    const def = map.getAttribute('viewBox');
    for (const b of [zin, zout, reset]) {
      expect(b).toHaveAttribute('title', b.getAttribute('aria-label'));
      expect(b.textContent).toBe(''); // icon-only
      expect(b.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
    expect(zout).toHaveAttribute('aria-disabled', 'false');
    expect(reset).toHaveAttribute('aria-disabled', 'true');

    zin.focus();
    await user.keyboard('{Enter}');
    expect(box(map)[2]).toBeLessThan(OVERVIEW.w);
    expect(reset).toHaveAttribute('aria-disabled', 'false');
    await user.click(zout);
    expect(box(map)[2]).toBeCloseTo(OVERVIEW.w); // one step out from a manual zoom is clamped at the full map
    await user.click(zout);
    await user.click(zout);
    expect(map.getAttribute('viewBox')).toBe(`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`);
    expect(zout).toHaveAttribute('aria-disabled', 'true');
    await user.click(reset);
    expect(map.getAttribute('viewBox')).toBe(def);

    for (let i = 0; i < 30; i++) await user.click(zin);
    expect(box(map)[2]).toBeCloseTo(MIN_WIDTH);
    expect(zin).toHaveAttribute('aria-disabled', 'true');

    map.focus();
    const x0 = box(map)[0];
    await user.keyboard('{ArrowLeft}');
    expect(box(map)[0]).toBeLessThanOrEqual(x0);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(box(map)[0]).toBeGreaterThan(x0 - 1e-9);
    await user.keyboard('0');
    expect(map.getAttribute('viewBox')).toBe(def);
    await user.keyboard('+');
    expect(box(map)[2]).toBeLessThan(OVERVIEW.w);
    await user.keyboard('0');
    await user.keyboard('-');
    expect(box(map)[2]).toBeGreaterThan(OVERVIEW.w);
  });

  it('groups markers again when manually zooming out from an expanded cluster', () => {
    const { map } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Groep van 3/ }));
    expect(screen.queryByRole('button', { name: /^Groep van 3/ })).not.toBeInTheDocument();
    for (let i = 0; i < 60; i++) wheel(map, 500);
    expect(screen.getByRole('button', { name: /^Groep van 3/ })).toBeInTheDocument();
  });

  it('shows a mixed-region cluster in the existing region colours with correct counts and text', () => {
    const { map } = setup();
    const cluster = screen.getByRole('button', { name: /^Groep van 3 distilleerderijen/ });
    expect(cluster).toHaveAccessibleName(/2 Speyside, 1 Islay/);
    expect(cluster).toHaveTextContent('3');
    const segs = cluster.querySelectorAll('.cluster-seg');
    expect([...segs].map((s) => s.getAttribute('class'))).toEqual(['cluster-seg region-speyside', 'cluster-seg region-islay']);
    expect(map).toBeInTheDocument();
  });

  it('colours a single-region cluster with that region only', () => {
    const all = [MIXED[0], MIXED[1]];
    render(<MapView all={all} active={all} onSelect={() => {}} />);
    const cluster = screen.getByRole('button', { name: /^Groep van 2 distilleerderijen \(2 Speyside\)/ });
    expect(cluster.querySelectorAll('.cluster-seg')).toHaveLength(1);
  });

  it('is display-only without a select handler: no controls, not focusable', () => {
    render(<MapView all={[LONE]} active={[LONE]} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('group')).not.toHaveAttribute('tabindex');
  });
});
