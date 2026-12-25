import { resetNativeWidgetState } from '../services/native-files';
import {
  api,
  type AdjustmentResult,
  type BootstrapData,
  type CategoryInput,
  type CategoryUpdateInput,
  type DeleteCategoryResult,
  type DeleteWalletInput,
  type DeleteWalletResult,
  type PrivacyMode,
  type Settings,
  type ThemeMode,
  type TransactionInputKind,
  type TransactionUpdateInput,
  type TransactionView,
  type WalletInput,
  type WeekStart,
} from '../services/api';

export interface ToastState {
  id: number;
  message: string;
  actionLabel?: string;
  duration?: number;
  onaction?: () => void | Promise<void>;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Terjadi kesalahan. Coba lagi.';
}

/**
 * State UI global. Semua perubahan data tetap lewat `api` (nanti Tauri command),
 * bukan ditulis langsung oleh komponen.
 */
class AppStore {
  bootstrap = $state<BootstrapData | null>(null);
  loading = $state(true);
  error = $state<string | null>(null);

  sheetOpen = $state(false);
  sheetKind = $state<TransactionInputKind>('Expense');
  /** Nominal preset dari widget (opsional); diisi otomatis ke keypad. */
  sheetAmount = $state<number | null>(null);
  /** Dompet pilihan dari widget ("Dari:"); dipakai sebagai dompet awal. */
  sheetWalletId = $state<string | null>(null);
  /** Terisi kalau lembar transaksi sedang mengubah transaksi lama. */
  editingTransaction = $state<TransactionView | null>(null);

  toast = $state<ToastState | null>(null);
  private toastSeq = 0;

  get settings(): Settings | null {
    return this.bootstrap?.settings ?? null;
  }

  get privacy(): PrivacyMode {
    return this.bootstrap?.settings.privacy_mode ?? 'Hidden';
  }

  get theme(): ThemeMode {
    return this.bootstrap?.settings.theme ?? 'Light';
  }

  get weekStart(): WeekStart {
    return this.bootstrap?.settings.week_start ?? 'monday';
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.bootstrap = await api.getBootstrap();
      const warning = await api.getRecoveryWarning().catch(() => null);
      if (warning) this.showToast(warning, { duration: 6 });
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.loading = false;
    }
  }

  async refresh(): Promise<void> {
    try {
      this.bootstrap = await api.getBootstrap();
      this.error = null;
    } catch (error) {
      if (this.bootstrap) this.showToast(errorMessage(error));
      else this.error = errorMessage(error);
    }
  }

  private applySettings(settings: Settings): void {
    if (!this.bootstrap) return;
    this.bootstrap = { ...this.bootstrap, settings };
  }

  private patchLocalSettings(patch: Partial<Settings>): void {
    if (!this.bootstrap) return;
    this.bootstrap = {
      ...this.bootstrap,
      settings: { ...this.bootstrap.settings, ...patch },
    };
  }

  async setPrivacy(mode: PrivacyMode): Promise<void> {
    const previous = this.bootstrap?.settings.privacy_mode;
    this.patchLocalSettings({ privacy_mode: mode });
    try {
      const settings = await api.updateSettings({ privacy_mode: mode });
      this.applySettings(settings);
    } catch (error) {
      if (previous) this.patchLocalSettings({ privacy_mode: previous });
      this.showToast(errorMessage(error));
    }
  }

  async togglePrivacy(): Promise<void> {
    await this.setPrivacy(this.privacy === 'Hidden' ? 'Visible' : 'Hidden');
  }

  async setTheme(theme: ThemeMode): Promise<void> {
    const previous = this.bootstrap?.settings.theme;
    this.patchLocalSettings({ theme });
    try {
      const settings = await api.updateSettings({ theme });
      this.applySettings(settings);
    } catch (error) {
      if (previous) this.patchLocalSettings({ theme: previous });
      this.showToast(errorMessage(error));
    }
  }

  async setNickname(nickname: string): Promise<boolean> {
    const previous = this.bootstrap?.settings.nickname;
    try {
      const settings = await api.updateSettings({ nickname });
      this.applySettings(settings);
      this.showToast('Nama panggilan diperbarui.');
      return true;
    } catch (error) {
      if (previous !== undefined) this.patchLocalSettings({ nickname: previous });
      this.showToast(errorMessage(error));
      return false;
    }
  }

  /** Simpan nama panggilan dari halaman Atur; error dilempar ke pemanggil. */
  async saveNickname(nickname: string): Promise<void> {
    const settings = await api.updateSettings({ nickname });
    this.applySettings(settings);
    this.showToast('Nama panggilan diperbarui.');
  }

  async setMonthStartDay(day: number): Promise<void> {
    await api.updateSettings({ month_start_day: day });
    await this.refresh();
    this.showToast('Tanggal awal bulan diperbarui.');
  }

  async setWeekStart(weekStart: WeekStart): Promise<void> {
    const previous = this.bootstrap?.settings.week_start;
    this.patchLocalSettings({ week_start: weekStart });
    try {
      const settings = await api.updateSettings({ week_start: weekStart });
      this.applySettings(settings);
      this.showToast('Awal minggu diperbarui.');
    } catch (error) {
      if (previous) this.patchLocalSettings({ week_start: previous });
      this.showToast(errorMessage(error));
    }
  }

  async restoreBackup(jsonText: string): Promise<void> {
    await api.restoreBackup(jsonText);
    await this.refresh();
    this.showToast('Data dipulihkan.');
  }

  async recordBackupSaved(): Promise<void> {
    const settings = await api.markBackupSaved();
    this.applySettings(settings);
  }

  async deleteAllData(): Promise<void> {
    await api.deleteAllData();
    // Snapshot widget sudah ditulis ulang oleh Rust core; reset juga status
    // privasi widget native ke default tersembunyi.
    resetNativeWidgetState();
    this.sheetOpen = false;
    this.sheetAmount = null;
    this.sheetWalletId = null;
    this.editingTransaction = null;
    this.toast = null;
    await this.refresh();
  }

  openSheet(
    kind: TransactionInputKind = 'Expense',
    amount: number | null = null,
    walletId: string | null = null,
  ): void {
    this.editingTransaction = null;
    this.sheetKind = kind;
    this.sheetAmount =
      amount !== null && Number.isSafeInteger(amount) && amount > 0 ? amount : null;
    this.sheetWalletId = walletId && walletId.trim().length > 0 ? walletId : null;
    this.sheetOpen = true;
  }

  openEditSheet(transaction: TransactionView): void {
    this.editingTransaction = transaction;
    this.sheetAmount = null;
    this.sheetWalletId = null;
    this.sheetOpen = true;
  }

  closeSheet(): void {
    this.sheetOpen = false;
    this.sheetAmount = null;
    this.sheetWalletId = null;
    this.editingTransaction = null;
  }

  async saveTransaction(input: TransactionUpdateInput): Promise<void> {
    if (input.kind === 'Adjustment') {
      throw new Error('Jenis transaksi tidak dikenal.');
    }
    await api.createTransaction({
      kind: input.kind,
      amount: input.amount,
      wallet_id: input.wallet_id,
      to_wallet_id: input.to_wallet_id,
      fee: input.fee,
      category_id: input.category_id,
      note: input.note,
      occurred_at: input.occurred_at,
    });
    try {
      this.bootstrap = await api.getBootstrap();
    } catch {
      // Tersimpan walau pembacaan ulang gagal; data akan dimuat lagi nanti.
    }
    this.sheetOpen = false;
    this.sheetAmount = null;
    this.sheetWalletId = null;
    this.editingTransaction = null;
    this.showToast('Tercatat. Dompet aman?', { duration: 3 });
  }

  async updateTransaction(id: string, input: TransactionUpdateInput): Promise<void> {
    await api.updateTransaction(id, input);
    try {
      this.bootstrap = await api.getBootstrap();
    } catch {
      // Perubahan tersimpan walau pembacaan ulang gagal.
    }
    this.sheetOpen = false;
    this.sheetAmount = null;
    this.sheetWalletId = null;
    this.editingTransaction = null;
    this.showToast('Perubahan tersimpan.', { duration: 3 });
  }

  showToast(
    message: string,
    options: {
      actionLabel?: string;
      duration?: number;
      onaction?: () => void | Promise<void>;
    } = {},
  ): void {
    this.toastSeq += 1;
    this.toast = {
      id: this.toastSeq,
      message,
      actionLabel: options.actionLabel,
      duration: options.duration ?? (options.actionLabel ? 5 : 3),
      onaction: options.onaction,
    };
  }

  dismissToast(): void {
    this.toast = null;
  }

  /** Hapus transaksi lalu tampilkan toast Urungkan selama 5 detik. */
  async deleteTransactionWithUndo(transaction: { id: string }): Promise<void> {
    try {
      const deleted = await api.deleteTransaction(transaction.id);
      await this.refresh();
      this.showToast('Transaksi dihapus', {
        actionLabel: 'Urungkan',
        duration: 5,
        onaction: async () => {
          try {
            await api.restoreTransaction(deleted);
            await this.refresh();
            this.showToast('Transaksi dikembalikan.');
          } catch (error) {
            this.showToast(errorMessage(error));
          }
        },
      });
    } catch (error) {
      this.showToast(errorMessage(error));
    }
  }

  /** Hapus transaksi terbaru (dipakai pratinjau kit M2). */
  async deleteLatestWithUndo(): Promise<void> {
    const recent = this.bootstrap?.recent_transactions[0];
    if (!recent) {
      this.showToast('Belum ada transaksi untuk dihapus.');
      return;
    }
    await this.deleteTransactionWithUndo(recent);
  }

  /** Selesaikan layar sambutan: buat dompet pertama lalu tandai sudah onboarding. */
  async completeOnboarding(payload: { nickname: string; wallet: WalletInput }): Promise<void> {
    const nickname = payload.nickname.trim();
    if (!nickname) throw new Error('Nama panggilan wajib diisi.');
    if (nickname.length > 40) throw new Error('Nama panggilan maksimal 40 karakter.');

    await api.createWallet(payload.wallet);
    await api.updateSettings({ nickname, onboarded: true });
    this.bootstrap = await api.getBootstrap();
    this.editingTransaction = null;
    this.error = null;
  }

  async addWallet(input: WalletInput): Promise<void> {
    await api.createWallet(input);
    await this.refresh();
    this.showToast('Dompet ditambahkan.');
  }

  async updateWallet(id: string, input: WalletInput): Promise<void> {
    await api.updateWallet(id, input);
    await this.refresh();
    this.showToast('Dompet diperbarui.');
  }

  async deleteWallet(input: DeleteWalletInput): Promise<DeleteWalletResult> {
    const result = await api.deleteWallet(input);
    await this.refresh();
    this.showToast(
      result.archived ? 'Dompet dihapus. Riwayatnya tetap tersimpan.' : 'Dompet dihapus.',
    );
    return result;
  }

  async adjustWallet(walletId: string, actualBalance: number): Promise<AdjustmentResult> {
    const result = await api.adjustWalletBalance(walletId, actualBalance);
    await this.refresh();
    this.showToast(result.transaction ? 'Saldo disesuaikan.' : 'Saldo sudah sesuai.');
    return result;
  }

  async addCategory(input: CategoryInput): Promise<void> {
    await api.createCategory(input);
    await this.refresh();
    this.showToast('Kategori ditambahkan.');
  }

  async updateCategory(id: string, input: CategoryUpdateInput): Promise<void> {
    await api.updateCategory(id, input);
    await this.refresh();
    this.showToast('Kategori diperbarui.');
  }

  async deleteCategory(id: string): Promise<DeleteCategoryResult> {
    const result = await api.deleteCategory(id);
    await this.refresh();
    this.showToast(
      result.archived ? 'Kategori diarsipkan. Riwayatnya tetap tersimpan.' : 'Kategori dihapus.',
    );
    return result;
  }

  /** Khusus data contoh di kit M2 (mode mock browser). */
  async resetMock(): Promise<void> {
    try {
      await api.resetMockData();
      await this.refresh();
      this.showToast('Data contoh dikembalikan.');
    } catch (error) {
      this.showToast(errorMessage(error));
    }
  }

  /** Khusus pratinjau: kosongkan data lalu tampilkan layar sambutan (mode mock). */
  async startOnboardingPreview(): Promise<void> {
    try {
      await api.startFreshInstall();
      this.sheetOpen = false;
      this.toast = null;
      await this.refresh();
    } catch (error) {
      this.showToast(errorMessage(error));
    }
  }
}

export const app = new AppStore();
