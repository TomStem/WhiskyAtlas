import { MAP_HEIGHT, MAP_WIDTH } from './data/scotland-map';

export interface Box { x: number; y: number; w: number; h: number }
export const ASPECT = MAP_WIDTH / MAP_HEIGHT;
export const FULL: Box = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
/**
 * Default overview: the full map minus the mostly empty north (Shetland above ~y 254). Orkney, the northernmost
 * distilleries (y ~403), and all other distilleries (x 151-697, y up to 1228) stay in view; the rest of the map,
 * including Shetland, remains reachable by panning and zooming out. Height is the limiting dimension on tall
 * screens, so cutting 254 of 1304 units scales the map ~1.24x there.
 */
const OVERVIEW_H = 1050;
export const OVERVIEW: Box = { x: 70, y: MAP_HEIGHT - OVERVIEW_H, w: OVERVIEW_H * ASPECT, h: OVERVIEW_H };
/** Closest view (map units, ~0.55 km each) a user can zoom to. */
export const MIN_WIDTH = 24;

/** Keeps the box inside the map (always the FULL constant when it covers everything) and within the zoom bounds. */
export function clampBox(b: Box): Box {
  const w = Math.min(Math.max(b.w, MIN_WIDTH), MAP_WIDTH);
  if (w >= MAP_WIDTH) return FULL;
  const h = w / ASPECT;
  return {
    x: Math.min(Math.max(b.x, 0), MAP_WIDTH - w),
    y: Math.min(Math.max(b.y, 0), MAP_HEIGHT - h),
    w,
    h,
  };
}

/** Scales the view by `factor` (<1 zooms in) while keeping map point (px, py) under the same screen position. */
export function zoomBox(b: Box, factor: number, px: number, py: number): Box {
  const w = Math.min(Math.max(b.w * factor, MIN_WIDTH), MAP_WIDTH);
  const k = w / b.w;
  return clampBox({ x: px - (px - b.x) * k, y: py - (py - b.y) * k, w, h: b.h * k });
}

export function panBox(b: Box, dx: number, dy: number): Box {
  return clampBox({ ...b, x: b.x + dx, y: b.y + dy });
}
