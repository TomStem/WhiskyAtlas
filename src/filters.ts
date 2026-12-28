import {
  FLAVOURS, REGIONS, SMOKE_LEVELS,
  type Distillery, type FlavourId, type RegionId, type SmokeLevel,
} from './data/distilleries';

export interface Filters {
  region: RegionId | null;
  smoke: SmokeLevel | null;
  /** A distillery matches when it has at least one of the selected flavours. */
  flavours: FlavourId[];
  /** Free-text search on the name. Narrows list and map like a filter, but is not part of "Filters wissen". */
  query?: string;
}

export const EMPTY_FILTERS: Filters = { region: null, smoke: null, flavours: [] };

/** Case- and accent-insensitive, so "Glen" finds "glenfiddich" and "Càol" finds "Caol". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export function parseFilters(params: URLSearchParams): Filters {
  const region = REGIONS.find((r) => r.id === params.get('regio'))?.id ?? null;
  const smoke = SMOKE_LEVELS.find((s) => s.id === params.get('rook'))?.id ?? null;
  const flavours = (params.get('smaak') ?? '')
    .split(',')
    .map((id) => FLAVOURS.find((f) => f.id === id)?.id)
    .filter((id): id is FlavourId => !!id);
  const query = (params.get('zoek') ?? '').slice(0, 60);
  return { region, smoke, flavours: [...new Set(flavours)], ...(query ? { query } : {}) };
}

export function filtersToParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.region) params.set('regio', filters.region);
  if (filters.smoke) params.set('rook', filters.smoke);
  if (filters.flavours.length) params.set('smaak', filters.flavours.join(','));
  if (filters.query?.trim()) params.set('zoek', filters.query);
  return params;
}

/** Region, smoke and flavour only; the search query is reported by `hasSearch`. */
export const hasActiveFilters = (f: Filters) => !!f.region || !!f.smoke || f.flavours.length > 0;
export const hasSearch = (f: Filters) => fold(f.query ?? '') !== '';

export const sortByName = (list: Distillery[]) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }));

export function filterDistilleries(list: Distillery[], f: Filters): Distillery[] {
  const q = fold(f.query ?? '');
  return list.filter(
    (d) =>
      (!q || fold(d.name).includes(q)) &&
      (!f.region || d.region === f.region) &&
      (!f.smoke || d.smoke === f.smoke) &&
      (f.flavours.length === 0 || f.flavours.some((id) => d.flavours?.includes(id))),
  );
}
