import {
  SakkuApiError,
  type Category,
  type CategoryDeletionInfo,
  type CategoryInput,
  type CategoryUpdateInput,
  type DeleteCategoryResult,
} from '../../../../domain/types';
import { newUuid } from '../ids';
import {
  activeCategories,
  normalizeCategoryColor,
  normalizeCategoryName,
} from '../ledger';
import { getState, persist } from '../storage';
import { deepClone } from '../utils';

export async function getCategories(): Promise<Category[]> {
  return deepClone(activeCategories(getState()));
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const data = getState();
  if (input.kind !== 'Income' && input.kind !== 'Expense') {
    throw new SakkuApiError('INVALID_KIND', 'Jenis kategori tidak dikenal.');
  }
  const name = normalizeCategoryName(data, input.name, input.kind);
  const color = normalizeCategoryColor(input.color);

  const category: Category = {
    id: newUuid(),
    name,
    kind: input.kind,
    icon: input.icon.trim() || 'more',
    color,
    archived_at: null,
  };
  data.categories.push(category);
  persist();
  return deepClone(category);
}

export async function updateCategory(
  id: string,
  input: CategoryUpdateInput,
): Promise<Category> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const name = normalizeCategoryName(data, input.name, category.kind, id);
  const color = normalizeCategoryColor(input.color);
  Object.assign(category, {
    name,
    icon: input.icon.trim() || 'more',
    color,
  });
  persist();
  return deepClone(category);
}

export async function getCategoryDeletionInfo(id: string): Promise<CategoryDeletionInfo> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const count = data.transactions.filter((t) => t.category_id === id).length;
  return {
    category_id: category.id,
    category_name: category.name,
    transaction_count: count,
    will_archive: count > 0,
  };
}

/** Hapus kategori: yang sudah dipakai transaksi diarsipkan, sisanya hilang permanen. */
export async function deleteCategory(id: string): Promise<DeleteCategoryResult> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const used = data.transactions.some((t) => t.category_id === id);
  if (used) {
    category.archived_at = new Date().toISOString();
    persist();
    return { archived: true };
  }
  data.categories = data.categories.filter((c) => c.id !== id);
  persist();
  return { archived: false };
}
