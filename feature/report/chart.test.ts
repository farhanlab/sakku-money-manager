import { describe, expect, it } from 'vitest';
import {
  bandX,
  compactRupiah,
  niceCeil,
  smoothPath,
  xLabelIndices,
  yFor,
} from './chart';

describe('helper chart Rekap', () => {
  it('niceCeil membulatkan nilai sumbu Y ke angka rapi', () => {
    expect(niceCeil(0)).toBe(1);
    expect(niceCeil(-10)).toBe(1);
    expect(niceCeil(Number.NaN)).toBe(1);
    expect(niceCeil(1)).toBe(1);
    expect(niceCeil(350_000)).toBe(500_000);
    expect(niceCeil(2_500)).toBe(2_500);
    expect(niceCeil(12_000_000)).toBe(20_000_000);
  });

  it('compactRupiah memformat tick ringkas', () => {
    expect(compactRupiah(0)).toBe('0');
    expect(compactRupiah(250)).toBe('250');
    expect(compactRupiah(1_000)).toBe('1rb');
    expect(compactRupiah(1_500)).toBe('1,5rb');
    expect(compactRupiah(200_000)).toBe('200rb');
    expect(compactRupiah(1_000_000)).toBe('1jt');
    expect(compactRupiah(1_500_000)).toBe('1,5jt');
    expect(compactRupiah(2_500_000_000)).toBe('2,5M');
  });

  it('smoothPath menangani daftar kosong, satu titik, dan dua titik', () => {
    expect(smoothPath([], 0, 100)).toBe('');
    expect(smoothPath([{ x: 10, y: 20 }], 0, 100)).toBe('M 10.00 20.00');
    expect(
      smoothPath(
        [
          { x: 0, y: 50 },
          { x: 60, y: 50 },
        ],
        0,
        100,
      ),
    ).toBe('M 0.00 50.00 C 10.00 50.00, 50.00 50.00, 60.00 50.00');
  });

  it('xLabelIndices memilih label yang sesuai', () => {
    expect([...xLabelIndices([], 'day')]).toEqual([]);
    expect([...xLabelIndices([{ key: 'a' }, { key: 'b' }, { key: 'c' }], 'day')]).toEqual([
      0, 1, 2,
    ]);

    const month = Array.from({ length: 31 }, (_, index) => ({
      key: `2026-12-${String(index + 1).padStart(2, '0')}`,
    }));
    expect([...xLabelIndices(month, 'day')]).toEqual([0, 4, 9, 14, 19, 24, 29]);

    const generic = Array.from({ length: 10 }, (_, index) => ({ key: `k${index}` }));
    expect([...xLabelIndices(generic, 'week')]).toEqual([0, 2, 4, 6, 8, 9]);
  });

  it('yFor dan bandX menghitung posisi sumbu dan area sentuh', () => {
    expect(yFor(0, 100, 100, 80)).toBe(100);
    expect(yFor(50, 100, 100, 80)).toBe(60);
    expect(yFor(100, 100, 100, 80)).toBe(20);

    expect(bandX(0, [50], 44, 256)).toBe(44);
    expect(bandX(0, [44, 300], 44, 256)).toBe(44);
    expect(bandX(1, [44, 300], 44, 256)).toBe(172);
  });
});
