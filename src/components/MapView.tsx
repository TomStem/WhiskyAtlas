'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { clusterPoints, fanOut } from '../clusters';
import { MAP_HEIGHT, MAP_WIDTH, SCOTLAND_PATH, project } from '../data/scotland-map';
import { REGIONS, regionLabel, type Distillery, type RegionId } from '../data/distilleries';
import { ASPECT, FULL, MIN_WIDTH, OVERVIEW, panBox, zoomBox, type Box } from '../mapViewport';

interface Props {
  /** Every distillery; those not in `active` are drawn as small, inactive dots. */
  all: Distillery[];
  /** Distilleries matching the filters: interactive markers. */
  active: Distillery[];
  selected?: string | null;
  /** Omit for a display-only map (markers are then not interactive). */
  onSelect?: (slug: string) => void;
  /** Distilleries the view should zoom to; the whole of Scotland when empty. */
  fitTo?: Distillery[];
  /** Minimum width (in map units, ~0.55 km each) of the zoomed view. */
  minWidth?: number;
  onClearTarget?: () => void;
}

/** A view chosen by activating a cluster or by the user (`manual`: pan/zoom); `expanded` shows every marker individually. */
type Zoom = { key: string; box: Box; expanded: boolean; manual: boolean };
/** Pointer travel (px) before a press becomes a drag, so a slightly shaky click still activates a marker. */
const DRAG_PX = 6;
/** Zoom step of the buttons and keys, and the share of the view a key press pans. */
const STEP = 1.6;
const PAN_STEP = 0.15;

/** Annular sector (angles in radians, clockwise from 12 o'clock) used for a cluster's regional segments. */
function segmentPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const pt = (r: number, a: number) => `${cx + r * Math.sin(a)} ${cy - r * Math.cos(a)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${pt(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 ${large} 0 ${pt(r0, a0)}Z`;
}

/** Distillery counts per region, in the fixed region order of the legend. */
function regionCounts(items: Distillery[]) {
  return REGIONS.map((r) => ({ id: r.id as RegionId, label: r.label, n: items.filter((d) => d.region === r.id).length })).filter((r) => r.n > 0);
}
/** Screen distance (px) under which markers are grouped into a count cluster. */
const CLUSTER_PX = 34;
/** Screen distance (px) under which markers are fanned out so co-located ones stay reachable. */
const FAN_PX = 24;

/** Orientation only: well-known cities (WGS84). */
const CITIES = [
  { name: 'Inverness', lon: -4.2247, lat: 57.4778 },
  { name: 'Aberdeen', lon: -2.0943, lat: 57.1497 },
  { name: 'Edinburgh', lon: -3.1883, lat: 55.9533 },
  { name: 'Glasgow', lon: -4.2518, lat: 55.8642 },
];

export function fitBox(points: Distillery[], minWidth = 110) {
  if (points.length === 0) return OVERVIEW;
  const pts = points.map((d) => project(d.lon, d.lat));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const pad = 30;
  let w = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * pad, minWidth);
  let h = Math.max(Math.max(...ys) - Math.min(...ys) + 2 * pad, minWidth / ASPECT);
  if (w / h > ASPECT) h = w / ASPECT; else w = h * ASPECT;
  if (w >= MAP_WIDTH || h >= MAP_HEIGHT) return FULL;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Graticule: every full degree, purely decorative orientation. */
const MERIDIANS = [-8, -6, -4, -2, 0];
const PARALLELS = [55, 56, 57, 58, 59, 60];

/** Measures how many SVG units one screen pixel covers, so markers keep a constant, touch-friendly size. */
function useUnitsPerPx(vb: { w: number; h: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [px, setPx] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (w > 0 && h > 0) setPx({ w, h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Before measuring (SSR, first render): assume the full map is ~0.6 px/unit and scale with the zoom.
  const pxPerUnit = px ? Math.min(px.w / vb.w, px.h / vb.h) : (0.6 * MAP_WIDTH) / vb.w;
  return { ref, u: 1 / pxPerUnit };
}

export function MapView({ all, active, selected, onSelect, fitTo = [], minWidth, onClearTarget }: Props) {
  const baseVb = fitBox(fitTo, minWidth);
  const viewKey = `${fitTo.map((d) => d.slug)}|${minWidth}|${active.map((d) => d.slug)}`;
  const [zoomState, setZoomState] = useState<Zoom | null>(null);
  // A cluster zoom only holds for the markers/view it was made for; new filters or a new target reset it.
  if (zoomState && zoomState.key !== viewKey) setZoomState(null);
  const zoom = zoomState && zoomState.key === viewKey ? zoomState : null;
  const vb = zoom?.box ?? baseVb;
  const { ref, u } = useUnitsPerPx(vb);
  const activeSlugs = new Set(active.map((d) => d.slug));
  const atFull = vb.w >= MAP_WIDTH;
  const atOverview = vb.w >= OVERVIEW.w;
  const interactive = !!onSelect;
  const [announcement, setAnnouncement] = useState('');

  // Clusters only exist on the overview. A selected marker or a cluster zoom shows every marker (fanned out when overlapping).
  const expanded = !atFull && (!!zoom?.expanded || (!!selected && !atOverview));
  const groups = clusterPoints(
    active.map((d) => ({ item: d, ...project(d.lon, d.lat) })),
    (!interactive ? 0 : expanded ? FAN_PX : CLUSTER_PX) * u,
  );

  const live = useRef({ vb, u, zoom, viewKey, expanded: false, interactive });
  live.current = { vb, u, zoom, viewKey, expanded: !!zoom?.expanded, interactive };
  const setBox = (box: Box, patch?: Partial<Zoom>) => {
    const l = live.current;
    l.vb = box;
    setZoomState({ key: l.viewKey, box, expanded: l.zoom?.expanded ?? false, manual: true, ...patch });
  };
  /** Screen position -> map units, for the (centred, padded) SVG content box. */
  const toUnits = (clientX: number, clientY: number) => {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const cx = r.left + parseFloat(cs.paddingLeft || '0') + (r.width - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0')) / 2;
    const cy = r.top + parseFloat(cs.paddingTop || '0') + (r.height - parseFloat(cs.paddingTop || '0') - parseFloat(cs.paddingBottom || '0')) / 2;
    const { vb: v, u: uu } = live.current;
    return { x: v.x + v.w / 2 + (clientX - cx) * uu, y: v.y + v.h / 2 + (clientY - cy) * uu };
  };
  const zoomBy = (factor: number, at?: { x: number; y: number }) => {
    const v = live.current.vb;
    const next = zoomBox(v, factor, at?.x ?? v.x + v.w / 2, at?.y ?? v.y + v.h / 2);
    if (next.w === v.w && next.x === v.x && next.y === v.y) return false;
    setBox(next);
    return true;
  };

  const zoomIntoCluster = (members: Distillery[]) => {
    ref.current?.focus();
    setZoomState({ key: viewKey, box: fitBox(members, 60), expanded: true, manual: false });
    setAnnouncement(`Ingezoomd op ${members.length} distilleerderijen`);
  };
  const zoomIn = () => {
    if (zoomBy(1 / STEP)) setAnnouncement('Ingezoomd');
  };
  const zoomOut = () => {
    if (atFull) return;
    if (selected && onClearTarget) {
      setZoomState(null);
      onClearTarget();
      setAnnouncement('Uitgezoomd');
      return;
    }
    if (zoom?.manual) {
      zoomBy(STEP);
      setAnnouncement('Uitgezoomd');
      return;
    }
    // One step: from a cluster zoom back to the view the page asked for, otherwise to all of Scotland.
    const toBase = zoom !== null;
    setZoomState(toBase ? null : { key: viewKey, box: FULL, expanded: false, manual: false });
    setAnnouncement(toBase && baseVb !== FULL ? 'Uitgezoomd' : 'Hele kaart van Schotland in beeld');
  };
  const reset = () => {
    if (!zoom) return;
    setZoomState(null);
    setAnnouncement('Kaartweergave hersteld');
  };

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const el = ref.current;
    if (!el || !interactive) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomByRef.current(Math.exp(dy * 0.0015), toUnitsRef.current(e.clientX, e.clientY));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [interactive, ref]);
  const zoomByRef = useRef(zoomBy), toUnitsRef = useRef(toUnits);
  zoomByRef.current = zoomBy;
  toUnitsRef.current = toUnits;

  // Pointer gestures: one pointer drags, two pinch. A press that travelled counts as a gesture, never as a click.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, sx: 0, sy: 0, suppressClick: false });
  const pinchMetrics = () => {
    const [a, b] = [...pointers.current.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!interactive || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const g = gesture.current;
    if (pointers.current.size === 0) { g.moved = false; g.suppressClick = false; g.sx = e.clientX; g.sy = e.clientY; }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size > 1) { g.moved = true; g.suppressClick = true; }
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const g = gesture.current;
    const before = pointers.current.size === 2 ? pinchMetrics() : null;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) {
      const now = pinchMetrics();
      const at = toUnits(before.x, before.y);
      const zoomed = zoomBox(live.current.vb, before.dist / now.dist, at.x, at.y);
      const u1 = live.current.u * (zoomed.w / live.current.vb.w);
      setBox(panBox(zoomed, (before.x - now.x) * u1, (before.y - now.y) * u1));
      return;
    }
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < DRAG_PX) return;
      g.moved = true;
      g.suppressClick = true;
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* pointer already gone */ }
    }
    const { u: uu, vb: v } = live.current;
    setBox(panBox(v, (prev.x - e.clientX) * uu, (prev.y - e.clientY) * uu));
  };
  const onPointerEnd = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onClickCapture = (e: MouseEvent) => {
    if (!gesture.current.suppressClick) return;
    gesture.current.suppressClick = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const onMapKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!interactive || e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
    const v = live.current.vb;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[e.key]) {
      e.preventDefault();
      const [dx, dy] = arrows[e.key];
      setBox(panBox(v, dx * v.w * PAN_STEP, dy * v.h * PAN_STEP));
    } else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomIn(); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomOut(); }
    else if (e.key === '0' || e.key === 'Home') { e.preventDefault(); reset(); }
  };

  const onKey = (e: KeyboardEvent, slug: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(slug);
    }
  };

  return (
    <div className={`map-wrap${interactive ? '' : ' is-static'}`}>
      <svg
        ref={ref}
        tabIndex={interactive ? 0 : undefined}
        className="map"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onKeyDown={onMapKey}
        aria-describedby={interactive ? 'map-help' : undefined}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        role="group"
        aria-label={
          interactive
            ? `Kaart van Schotland met ${active.length} ${active.length === 1 ? 'distilleerderij' : 'distilleerderijen'}. Dezelfde distilleerderijen staan ook in de lijst.`
            : `Locatie van ${active.map((d) => d.name).join(', ')} op de kaart van Schotland`
        }
      >
        <g className="map-grid" aria-hidden="true">
          {MERIDIANS.map((lon) => (
            <line key={`m${lon}`} x1={project(lon, 61).x} y1={project(lon, 61).y} x2={project(lon, 54).x} y2={project(lon, 54).y} />
          ))}
          {PARALLELS.map((lat) => (
            <line key={`p${lat}`} x1={project(-9, lat).x} y1={project(-9, lat).y} x2={project(0, lat).x} y2={project(0, lat).y} />
          ))}
        </g>
        <path className="map-land" d={SCOTLAND_PATH} />
        {atOverview && (
          <g className="map-sea-labels" aria-hidden="true" fontSize={13 * u}>
            <text x={project(-8.6, 59.6).x} y={project(-8.6, 59.6).y}>Atlantische Oceaan</text>
            <text x={project(-0.7, 58.45).x} y={project(-0.7, 58.45).y} textAnchor="end">Noordzee</text>
          </g>
        )}
        <g className="map-cities" aria-hidden="true" fontSize={11 * u}>
          {CITIES.map((c) => {
            const p = project(c.lon, c.lat);
            return (
              <g key={c.name}>
                <rect x={p.x - 2.5 * u} y={p.y - 2.5 * u} width={5 * u} height={5 * u} />
                <text x={p.x + 7 * u} y={p.y + 4 * u}>{c.name}</text>
              </g>
            );
          })}
        </g>
        {all.filter((d) => !activeSlugs.has(d.slug)).map((d) => {
          const p = project(d.lon, d.lat);
          return <circle key={d.slug} className="marker-off" cx={p.x} cy={p.y} r={3.5 * u} aria-hidden="true" />;
        })}
        {groups.flatMap((g) => {
          if (g.items.length > 1 && !expanded) {
            const parts = regionCounts(g.items);
            const summary = parts.map((r) => `${r.n} ${r.label}`).join(', ');
            const label = `Groep van ${g.items.length} distilleerderijen (${summary}). Zoom in om ze afzonderlijk te zien.`;
            const activate = () => zoomIntoCluster(g.items);
            const R = 17 * u, r0 = 10.5 * u;
            let angle = 0;
            return [
              <g
                key={`cluster-${g.items[0].slug}`}
                className="marker cluster"
                role="button"
                tabIndex={0}
                aria-label={label}
                onClick={activate}
                onKeyDown={(e: KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate();
                  }
                }}
              >
                <circle className="marker-hit" cx={g.x} cy={g.y} r={21 * u} />
                {/* Regional segments, sized by share of members and coloured by the existing region colours. */}
                {parts.length === 1 ? (
                  <circle className={`cluster-seg region-${parts[0].id}`} cx={g.x} cy={g.y} r={(R + r0) / 2} strokeWidth={R - r0} />
                ) : (
                  parts.map((r) => {
                    const a0 = angle;
                    angle += (2 * Math.PI * r.n) / g.items.length;
                    return <path key={r.id} className={`cluster-seg region-${r.id}`} d={segmentPath(g.x, g.y, r0, R, a0, angle)} strokeWidth={1.5 * u} />;
                  })
                )}
                <circle className="cluster-core" cx={g.x} cy={g.y} r={r0} strokeWidth={parts.length === 1 ? 2 * u : 0} />
                <text className="cluster-count" x={g.x} y={g.y + 5 * u} fontSize={14 * u} textAnchor="middle" aria-hidden="true">
                  {g.items.length}
                </text>
              </g>,
            ];
          }
          return fanOut(g, FAN_PX * u * 0.8).map(({ item: d, x, y }) => {
            const p = { x, y };
            const isSel = selected === d.slug;
            const label = `${d.name}, ${regionLabel(d.region)}, ${d.place}`;
            return (
              <g
                key={d.slug}
                className={`marker region-${d.region}${isSel ? ' is-selected' : ''}${interactive ? '' : ' is-static'}`}
                {...(interactive
                  ? {
                      role: 'button',
                      tabIndex: 0,
                      'aria-pressed': isSel,
                      'aria-label': label,
                      onClick: (e: MouseEvent<SVGGElement>) => {
                        e.currentTarget.focus();
                        onSelect(d.slug);
                      },
                      onKeyDown: (e: KeyboardEvent) => onKey(e, d.slug),
                    }
                  : { role: 'img', 'aria-label': label })}
              >
                <circle className="marker-hit" cx={p.x} cy={p.y} r={19 * u} />
                <circle className="marker-ring" cx={p.x} cy={p.y} r={(isSel ? 15 : 11) * u} strokeWidth={1.5 * u} />
                <circle className="marker-dot" cx={p.x} cy={p.y} r={(isSel ? 6.5 : 5) * u} strokeWidth={2 * u} />
                <text className="marker-label" x={p.x} y={p.y - 20 * u} fontSize={14 * u} textAnchor="middle" strokeWidth={4 * u} aria-hidden="true">
                  {d.name}
                </text>
              </g>
            );
          });
        })}
      </svg>
      {interactive && (
        <>
          <div className="map-controls" role="group" aria-label="Kaartbediening">
            <button type="button" className="map-btn" onClick={zoomIn} aria-disabled={vb.w <= MIN_WIDTH} aria-label="Zoom in" title="Zoom in">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <button type="button" className="map-btn map-zoom-out" onClick={zoomOut} aria-disabled={atFull} aria-label="Zoom uit" title="Zoom uit">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14" /></svg>
            </button>
            <button type="button" className="map-btn" onClick={reset} aria-disabled={!zoom} aria-label="Herstel kaart" title="Herstel kaart">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5" /></svg>
            </button>
          </div>
          <p id="map-help" className="sr-only">
            Sleep om de kaart te verschuiven, gebruik het scrollwiel of twee vingers om te zoomen. Met de kaart gefocust: pijltjestoetsen verschuiven, plus en min zoomen, nul herstelt.
          </p>
          <div className="sr-only" aria-live="polite">{announcement}</div>
        </>
      )}
    </div>
  );
}
