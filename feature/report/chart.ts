/** Helper kalkulasi murni untuk chart SVG Rekap. */

import type { RecapGranularity } from '../../core/data/api';

export interface ChartPoint {
  x: number;
  y: number;
}

export function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * base;
}

export function compactRupiah(value: number): string {
  const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
  if (value >= 1_000_000_000) return `${trim(value / 1_000_000_000)}M`;
  if (value >= 1_000_000) return `${trim(value / 1_000_000)}jt`;
  if (value >= 1_000) return `${trim(value / 1_000)}rb`;
  return String(Math.round(value));
}

export function smoothPath(coords: ChartPoint[], top: number, baseline: number): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  }
  const clampY = (value: number) => Math.max(top, Math.min(baseline, value));
  let path = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[i - 1] ?? coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = clampY(p2.y - (p3.y - p1.y) / 6);
    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

export function xLabelIndices(
  points: ReadonlyArray<{ key: string }>,
  granularity: RecapGranularity,
): Set<number> {
  const count = points.length;
  const indices = new Set<number>();
  if (count === 0) return indices;
  if (count <= 8) {
    for (let i = 0; i < count; i += 1) indices.add(i);
    return indices;
  }
  if (granularity === 'day' && count >= 28) {
    const wanted = new Set([1, 5, 10, 15, 20, 25, 30]);
    points.forEach((point, index) => {
      const day = Number(point.key.slice(8, 10));
      if (wanted.has(day)) indices.add(index);
    });
    if (indices.size >= 4) return indices;
    indices.clear();
  }
  const step = Math.ceil(count / 6);
  for (let i = 0; i < count; i += step) indices.add(i);
  indices.add(count - 1);
  return indices;
}

export function yFor(value: number, yMax: number, baseline: number, plotHeight: number): number {
  return baseline - (value / yMax) * plotHeight;
}

export function bandX(
  index: number,
  xPositions: number[],
  left: number,
  plotWidth: number,
): number {
  const count = xPositions.length;
  if (count <= 1) return left;
  const step = plotWidth / (count - 1);
  return Math.max(left, xPositions[index] - step / 2);
}
