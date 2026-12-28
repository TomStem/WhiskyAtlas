'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MAP_HEIGHT, MAP_WIDTH, SCOTLAND_PATH, project } from '../data/scotland-map';
import { regionLabel, type Distillery } from '../data/distilleries';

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
}

const ASPECT = MAP_WIDTH / MAP_HEIGHT;
const FULL = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };

/** Orientation only: well-known cities (WGS84). */
const CITIES = [
  { name: 'Inverness', lon: -4.2247, lat: 57.4778 },
  { name: 'Aberdeen', lon: -2.0943, lat: 57.1497 },
  { name: 'Edinburgh', lon: -3.1883, lat: 55.9533 },
  { name: 'Glasgow', lon: -4.2518, lat: 55.8642 },
];

export function fitBox(points: Distillery[], minWidth = 110) {
  if (points.length === 0) return FULL;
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
  const pxPerUnit = px ? Math.min(px.w / vb.w, px.h / vb.h) : 0.6;
  return { ref, u: 1 / pxPerUnit };
}

export function MapView({ all, active, selected, onSelect, fitTo = [], minWidth }: Props) {
  const vb = fitBox(fitTo, minWidth);
  const { ref, u } = useUnitsPerPx(vb);
  const activeSlugs = new Set(active.map((d) => d.slug));
  const zoomedOut = vb === FULL;
  const interactive = !!onSelect;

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
        className="map"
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
        {zoomedOut && (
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
        {active.map((d) => {
          const p = project(d.lon, d.lat);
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
                    onClick: () => onSelect(d.slug),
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
        })}
      </svg>
    </div>
  );
}
