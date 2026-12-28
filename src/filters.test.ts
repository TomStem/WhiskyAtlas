import { DISTILLERIES, REGIONS } from './data/distilleries';
import { MAP_HEIGHT, MAP_WIDTH, project } from './data/scotland-map';
import { EMPTY_FILTERS, filterDistilleries, filtersToParams, hasActiveFilters, hasSearch, parseFilters, sortByName } from './filters';

const slugs = (f: Parameters<typeof filterDistilleries>[1]) => filterDistilleries(DISTILLERIES, f).map((d) => d.slug);

describe('filterDistilleries', () => {
  it('returns everything without filters', () => {
    expect(slugs(EMPTY_FILTERS)).toHaveLength(DISTILLERIES.length);
  });

  it('filters on region', () => {
    const result = filterDistilleries(DISTILLERIES, { ...EMPTY_FILTERS, region: 'islay' });
    expect(result.length).toBeGreaterThan(1);
    expect(result.every((d) => d.region === 'islay')).toBe(true);
  });

  it('filters on smokiness', () => {
    expect(slugs({ ...EMPTY_FILTERS, smoke: 'sterk' })).toEqual(['laphroaig', 'ardbeg']);
  });

  it('matches distilleries with at least one selected flavour', () => {
    const result = filterDistilleries(DISTILLERIES, { ...EMPTY_FILTERS, flavours: ['bloemig', 'maritiem'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((d) => d.flavours?.includes('bloemig') || d.flavours?.includes('maritiem'))).toBe(true);
    expect(slugs({ ...EMPTY_FILTERS, flavours: ['bloemig'] })).not.toContain('laphroaig');
  });

  it('combines filters with AND between groups', () => {
    expect(slugs({ region: 'islay', smoke: 'licht', flavours: [] })).toEqual(['bunnahabhain']);
    expect(slugs({ region: 'lowland', smoke: 'sterk', flavours: [] })).toEqual([]);
  });
});

describe('name search and sorting', () => {
  it('matches the name case-insensitively and combines with the other filters', () => {
    const glen = slugs({ ...EMPTY_FILTERS, query: ' GLEN ' });
    expect(glen).toContain('glenfiddich');
    expect(glen).not.toContain('laphroaig');
    expect(slugs({ ...EMPTY_FILTERS, query: 'ardb', region: 'islay' })).toEqual(['ardbeg']);
    expect(slugs({ ...EMPTY_FILTERS, query: 'ard', region: 'lowland', smoke: 'sterk' })).toEqual([]);
    expect(slugs({ ...EMPTY_FILTERS, query: 'zzzz' })).toEqual([]);
  });

  it('does not count the search as a filter, and round-trips it in the URL', () => {
    const f = { ...EMPTY_FILTERS, query: 'glen' };
    expect(hasActiveFilters(f)).toBe(false);
    expect(hasSearch(f)).toBe(true);
    expect(hasSearch({ ...EMPTY_FILTERS, query: '  ' })).toBe(false);
    expect(parseFilters(filtersToParams(f)).query).toBe('glen');
    expect(filtersToParams({ ...EMPTY_FILTERS, query: ' ' }).toString()).toBe('');
  });

  it('sorts alphabetically by name without mutating the input', () => {
    const input = DISTILLERIES.slice(0, 40);
    const before = input.map((d) => d.slug);
    const names = sortByName(input).map((d) => d.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' })));
    expect(input.map((d) => d.slug)).toEqual(before);
  });
});

describe('URL parameters', () => {
  it('round-trips filters', () => {
    const f = { region: 'speyside', smoke: 'licht', flavours: ['rijk', 'zoet'] } as const;
    expect(parseFilters(filtersToParams({ ...f, flavours: [...f.flavours] }))).toEqual(f);
  });

  it('ignores unknown values', () => {
    expect(parseFilters(new URLSearchParams('regio=mars&rook=veel&smaak=pizza,fruitig,fruitig'))).toEqual({
      region: null, smoke: null, flavours: ['fruitig'],
    });
  });
});

describe('dataset', () => {
  it('has unique slugs and covers every region with different profiles', () => {
    expect(new Set(DISTILLERIES.map((d) => d.slug)).size).toBe(DISTILLERIES.length);
    for (const r of REGIONS) expect(DISTILLERIES.some((d) => d.region === r.id)).toBe(true);
    const profiled = DISTILLERIES.filter((d) => d.smoke && d.flavours && d.whiskies);
    expect(profiled).toHaveLength(21);
    expect(new Set(profiled.map((d) => d.smoke)).size).toBe(3);
    expect(profiled.every((d) => (d.whiskies?.length ?? 0) > 0 && (d.flavours?.length ?? 0) > 0)).toBe(true);
    expect(DISTILLERIES).toHaveLength(150);
    expect(DISTILLERIES.map((d) => d.slug)).toContain('ailsa-bay');
    expect(DISTILLERIES.map((d) => d.slug)).toContain('loch-lomond');
    expect(DISTILLERIES.map((d) => d.slug)).not.toContain('cameronbridge');
    expect(DISTILLERIES.map((d) => d.slug)).not.toContain('reivers');
  });

  it('places every distillery inside the Scottish map bounds', () => {
    for (const d of DISTILLERIES) {
      expect(d.lat).toBeGreaterThan(54.6);
      expect(d.lat).toBeLessThan(60.9);
      expect(d.lon).toBeGreaterThan(-7.6);
      expect(d.lon).toBeLessThan(-1.7);
      const p = project(d.lon, d.lat);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(MAP_WIDTH);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(MAP_HEIGHT);
    }
  });
});
