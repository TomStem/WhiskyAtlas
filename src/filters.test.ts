import { DISTILLERIES, REGIONS } from './data/distilleries';
import { MAP_HEIGHT, MAP_WIDTH, project } from './data/scotland-map';
import { EMPTY_FILTERS, filterDistilleries, filtersToParams, parseFilters } from './filters';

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
    expect(result.every((d) => d.flavours.includes('bloemig') || d.flavours.includes('maritiem'))).toBe(true);
    expect(slugs({ ...EMPTY_FILTERS, flavours: ['bloemig'] })).not.toContain('laphroaig');
  });

  it('combines filters with AND between groups', () => {
    expect(slugs({ region: 'islay', smoke: 'licht', flavours: [] })).toEqual(['bunnahabhain']);
    expect(slugs({ region: 'lowland', smoke: 'sterk', flavours: [] })).toEqual([]);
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
    expect(new Set(DISTILLERIES.map((d) => d.smoke)).size).toBe(3);
    expect(DISTILLERIES.every((d) => d.whiskies.length > 0 && d.flavours.length > 0)).toBe(true);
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
