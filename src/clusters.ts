export interface Point<T> { item: T; x: number; y: number }
export interface Cluster<T> { x: number; y: number; items: T[] }

/**
 * Greedy, order-stable grouping: a point joins the first group whose centre is within `radius`
 * (same unit as x/y), otherwise it starts a new one. Co-located points always end up together.
 */
export function clusterPoints<T>(points: Point<T>[], radius: number): Cluster<T>[] {
  const clusters: Cluster<T>[] = [];
  for (const p of points) {
    const hit = clusters.find((c) => Math.hypot(c.x - p.x, c.y - p.y) <= radius);
    if (hit) {
      const n = hit.items.length;
      hit.x = (hit.x * n + p.x) / (n + 1);
      hit.y = (hit.y * n + p.y) / (n + 1);
      hit.items.push(p.item);
    } else {
      clusters.push({ x: p.x, y: p.y, items: [p.item] });
    }
  }
  return clusters;
}

/** Spreads the members of a group on a small circle around its centre so overlapping markers are all reachable. */
export function fanOut<T>(cluster: Cluster<T>, radius: number): Point<T>[] {
  const n = cluster.items.length;
  if (n === 1) return [{ item: cluster.items[0], x: cluster.x, y: cluster.y }];
  return cluster.items.map((item, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { item, x: cluster.x + radius * Math.cos(angle), y: cluster.y + radius * Math.sin(angle) };
  });
}
