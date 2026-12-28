import { clusterPoints, fanOut } from './clusters';

const pt = (item: string, x: number, y: number) => ({ item, x, y });

describe('clusterPoints', () => {
  it('groups points within the radius and keeps far points single', () => {
    const groups = clusterPoints([pt('a', 0, 0), pt('b', 10, 0), pt('c', 200, 200)], 20);
    expect(groups.map((g) => g.items)).toEqual([['a', 'b'], ['c']]);
    expect(groups[0].x).toBe(5);
  });

  it('splits the same points once the radius shrinks (zoomed in)', () => {
    expect(clusterPoints([pt('a', 0, 0), pt('b', 10, 0)], 5)).toHaveLength(2);
  });

  it('always groups co-located points, and fanOut makes each reachable', () => {
    const [g] = clusterPoints([pt('a', 5, 5), pt('b', 5, 5), pt('c', 5, 5)], 0);
    expect(g.items).toEqual(['a', 'b', 'c']);
    const spots = fanOut(g, 10);
    expect(new Set(spots.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`)).size).toBe(3);
    expect(spots.every((s) => Math.hypot(s.x - 5, s.y - 5) > 9)).toBe(true);
  });

  it('leaves a single point untouched', () => {
    expect(fanOut({ x: 1, y: 2, items: ['a'] }, 10)).toEqual([{ item: 'a', x: 1, y: 2 }]);
  });
});
