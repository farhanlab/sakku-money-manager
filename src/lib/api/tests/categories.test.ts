import { describe, expect, it } from 'vitest';
import { api } from '../index';
import { categoryByName, setupMockApi } from './helpers';

setupMockApi();

describe('mock API Sakku — categories', () => {
  it('kelola kategori: tambah, ubah, dan arsipkan yang sudah dipakai', async () => {
    const created = await api.createCategory({
      name: '  Kopi  ',
      kind: 'Expense',
      icon: 'drink',
      color: 'secondary',
    });
    expect(created).toMatchObject({
      name: 'Kopi',
      kind: 'Expense',
      icon: 'drink',
      color: 'secondary',
      archived_at: null,
    });

    let categories = await api.getCategories();
    expect(categories.filter((c) => c.kind === 'Expense')).toHaveLength(8);

    await expect(
      api.createCategory({ name: 'kopi', kind: 'Expense', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_TAKEN' });
    await expect(
      api.createCategory({ name: '   ', kind: 'Expense', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_REQUIRED' });
    await expect(
      api.createCategory({ name: 'Teh', kind: 'Expense', icon: 'drink', color: 'pelangi' }),
    ).rejects.toMatchObject({ code: 'INVALID_COLOR' });

    // Nama sama di jenis berbeda tetap boleh.
    const incomeKopi = await api.createCategory({
      name: 'Kopi',
      kind: 'Income',
      icon: 'gift',
      color: 'income',
    });
    expect(incomeKopi.kind).toBe('Income');

    const renamed = await api.updateCategory(created.id, {
      name: 'Kopi Susu',
      icon: 'drink',
      color: 'primary',
    });
    expect(renamed).toMatchObject({ name: 'Kopi Susu', color: 'primary' });

    const makan = categoryByName(categories, 'Makan', 'Expense');
    await expect(
      api.updateCategory(created.id, { name: 'makan', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_TAKEN' });

    // Kategori belum terpakai: hilang permanen.
    const unusedInfo = await api.getCategoryDeletionInfo(created.id);
    expect(unusedInfo).toMatchObject({ transaction_count: 0, will_archive: false });
    expect(await api.deleteCategory(created.id)).toEqual({ archived: false });
    categories = await api.getCategories();
    expect(categories.some((c) => c.id === created.id)).toBe(false);

    // Kategori terpakai: diarsipkan, riwayat tetap menampilkan namanya.
    const usedInfo = await api.getCategoryDeletionInfo(makan.id);
    expect(usedInfo).toMatchObject({ transaction_count: 1, will_archive: true });
    expect(await api.deleteCategory(makan.id)).toEqual({ archived: true });

    categories = await api.getCategories();
    expect(categories.some((c) => c.id === makan.id)).toBe(false);
    const history = await api.getTransactions();
    const warteg = history.find((t) => t.note === 'Warteg siang')!;
    expect(warteg.category_name).toBe('Makan');

    // Nama kategori yang sudah diarsipkan boleh dibuat lagi.
    const again = await api.createCategory({
      name: 'Makan',
      kind: 'Expense',
      icon: 'food',
      color: 'primary',
    });
    expect(again.id).not.toBe(makan.id);
  });
});
