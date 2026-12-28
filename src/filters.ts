import {
  FLAVOURS, REGIONS, SMOKE_LEVELS,
  type Distillery, type FlavourId, type RegionId, type SmokeLevel,
} from './data/distilleries';

export interface Filters {
  region: RegionId | null;
  smoke: SmokeLevel | null;
  /** A distillery matches when it has at least one of the selected flavours. */
  flavours: FlavourId[];
}

export const EMPTY_FILTERS: Filters = { region: null, smoke: null, flavours: [] };

export function parseFilters(params: URLSearchParams): Filters {
  const region = REGIONS.find((r) => r.id === params.get('regio'))?.id ?? null;
  const smoke = SMOKE_LEVELS.find((s) => s.id === params.get('rook'))?.id ?? null;
  const flavours = (params.get('smaak') ?? '')
    .split(',')
    .map((id) => FLAVOURS.find((f) => f.id === id)?.id)
    .filter((id): id is FlavourId => !!id);
  return { region, smoke, flavours: [...new Set(flavours)] };
}

export function filtersToParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.region) params.set('regio', filters.region);
  if (filters.smoke) params.set('rook', filters.smoke);
  if (filters.flavours.length) params.set('smaak', filters.flavours.join(','));
  return params;
}

export const hasActiveFilters = (f: Filters) => !!f.region || !!f.smoke || f.flavours.length > 0;

export function filterDistilleries(list: Distillery[], f: Filters): Distillery[] {
  return list.filter(
    (d) =>
      (!f.region || d.region === f.region) &&
      (!f.smoke || d.smoke === f.smoke) &&
      (f.flavours.length === 0 || f.flavours.some((id) => d.flavours.includes(id))),
  );
}
