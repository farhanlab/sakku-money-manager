<script lang="ts">
  import DeleteAllSheet from '../components/settings/DeleteAllSheet.svelte';
  import MonthStartSheet from '../components/settings/MonthStartSheet.svelte';
  import NicknameSheet from '../components/settings/NicknameSheet.svelte';
  import RestoreSheet from '../components/settings/RestoreSheet.svelte';
  import Icon from '../components/ui/Icon.svelte';
  import Toggle from '../components/ui/Toggle.svelte';
  import { api, type BackupPreview } from '../lib/api';
  import { app, errorMessage } from '../lib/app-state.svelte';
  import { backupReminderText, toDateKey } from '../lib/format';
  import {
    hasNativeFileBridge,
    openTextFile,
    saveTextFile,
  } from '../lib/native-files';

  type SheetState =
    | { type: 'none' }
    | { type: 'nickname' }
    | { type: 'month' }
    | { type: 'restore'; fileName: string; jsonText: string; preview: BackupPreview }
    | { type: 'restore-error'; fileName: string; error: string }
    | { type: 'delete-all' };

  let sheet = $state<SheetState>({ type: 'none' });
  let fileInput = $state<HTMLInputElement | null>(null);
  let busy = $state<'backup' | 'csv' | 'restore' | null>(null);

  const boot = $derived(app.bootstrap);
  const backupBanner = $derived(backupReminderText(boot?.settings.last_backup_at));

  const rowButton =
    'w-full min-h-[52px] px-lg py-md flex items-center justify-between gap-md text-left transition-colors hover:bg-surface active:bg-surface disabled:cursor-not-allowed disabled:opacity-60';

  function closeSheet() {
    sheet = { type: 'none' };
  }

  function readFileText(file: File): Promise<string> {
    if (typeof file.text === 'function') return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('File tidak bisa dibaca.'));
      reader.readAsText(file);
    });
  }

  async function handleExportBackup() {
    if (busy) return;
    busy = 'backup';
    try {
      const json = await api.exportBackup();
      const result = await saveTextFile(
        `sakku-cadangan-${toDateKey(new Date())}.json`,
        json,
        'application/json',
      );
      if (result.status === 'canceled') return;
      if (result.status === 'error') {
        app.showToast(result.error);
        return;
      }
      await app.recordBackupSaved();
      app.showToast('Cadangan tersimpan.');
    } catch (err) {
      app.showToast(errorMessage(err));
    } finally {
      busy = null;
    }
  }

  async function handleExportCsv() {
    if (busy) return;
    busy = 'csv';
    try {
      const csv = await api.exportTransactionsCsv();
      const result = await saveTextFile(
        `sakku-transaksi-${toDateKey(new Date())}.csv`,
        csv,
        'text/csv;charset=utf-8',
      );
      if (result.status === 'canceled') return;
      if (result.status === 'error') {
        app.showToast(result.error);
        return;
      }
      app.showToast('CSV diekspor.');
    } catch (err) {
      app.showToast(errorMessage(err));
    } finally {
      busy = null;
    }
  }

  async function previewRestore(fileName: string, text: string) {
    try {
      const preview = await api.previewBackup(text);
      sheet = { type: 'restore', fileName, jsonText: text, preview };
    } catch (err) {
      sheet = { type: 'restore-error', fileName, error: errorMessage(err) };
    }
  }

  async function pickRestoreFile() {
    if (busy) return;
    if (hasNativeFileBridge()) {
      busy = 'restore';
      try {
        const picked = await openTextFile();
        if (picked.status === 'canceled') return;
        if (picked.status === 'error') {
          sheet = { type: 'restore-error', fileName: '', error: picked.error };
          return;
        }
        await previewRestore(picked.fileName, picked.content);
      } catch (err) {
        sheet = { type: 'restore-error', fileName: '', error: errorMessage(err) };
      } finally {
        busy = null;
      }
      return;
    }
    fileInput?.click();
  }

  async function handleFileChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    try {
      const text = await readFileText(file);
      await previewRestore(file.name, text);
    } catch (err) {
      sheet = { type: 'restore-error', fileName: file.name, error: errorMessage(err) };
    }
  }

  async function saveNickname(nickname: string) {
    await app.saveNickname(nickname);
  }

  async function saveMonthStart(day: number) {
    await app.setMonthStartDay(day);
  }

  async function confirmRestore() {
    if (sheet.type === 'restore') {
      await app.restoreBackup(sheet.jsonText);
    }
  }

  async function confirmDeleteAll() {
    await app.deleteAllData();
  }
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex items-start">
  <h1 class="font-display text-headline-lg text-on-surface">Atur</h1>
</header>

<main class="px-lg flex flex-col gap-lg">
  {#if boot}
    <!-- Profil -->
    <section class="flex flex-col gap-md" aria-labelledby="atur-profil">
      <h2 id="atur-profil" class="font-display text-title-md text-on-surface">Profil</h2>
      <div class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden">
        <button
          type="button"
          onclick={() => (sheet = { type: 'nickname' })}
          class={rowButton}
        >
          <span class="font-body text-body-lg text-on-surface">Nama panggilan</span>
          <span class="flex items-center gap-xs min-w-0">
            <span class="font-body text-label-lg font-bold text-on-surface truncate">
              {boot.settings.nickname || 'Belum diisi'}
            </span>
            <Icon name="chevron-right" size={18} />
          </span>
        </button>
      </div>
    </section>

    <!-- Tampilan -->
    <section class="flex flex-col gap-md" aria-labelledby="atur-tampilan">
      <h2 id="atur-tampilan" class="font-display text-title-md text-on-surface">Tampilan</h2>
      <div
        class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden"
      >
        <div class="min-h-[56px] px-lg py-md flex items-center justify-between gap-md">
          <span class="font-body text-body-lg text-on-surface">Tema Gelap</span>
          <Toggle
            checked={app.theme === 'Dark'}
            label="Tema Gelap"
            onchange={(next) => void app.setTheme(next ? 'Dark' : 'Light')}
          />
        </div>
      </div>
    </section>

    <!-- Keuangan -->
    <section class="flex flex-col gap-md" aria-labelledby="atur-keuangan">
      <h2 id="atur-keuangan" class="font-display text-title-md text-on-surface">Keuangan</h2>
      <div
        class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden divide-y-2 divide-outline"
      >
        <button type="button" onclick={() => (sheet = { type: 'month' })} class={rowButton}>
          <span class="flex flex-col min-w-0">
            <span class="font-body text-body-lg text-on-surface">Tanggal awal bulan</span>
            <span class="font-body text-label-sm text-muted">Ikuti tanggal gajian</span>
          </span>
          <span class="flex items-center gap-xs shrink-0">
            <span
              class="font-display text-title-md tabular-nums bg-primary text-on-primary border-2 border-outline rounded-sticker px-sm py-xs"
            >
              {boot.settings.month_start_day}
            </span>
            <Icon name="chevron-right" size={18} />
          </span>
        </button>

        <a
          href="#kategori"
          class="w-full min-h-[52px] px-lg py-md flex items-center justify-between gap-md text-left no-underline transition-colors hover:bg-surface active:bg-surface"
        >
          <span class="font-body text-body-lg text-on-surface">Kelola Kategori</span>
          <Icon name="chevron-right" size={18} />
        </a>
      </div>
    </section>

    <!-- Data & Cadangan -->
    <section class="flex flex-col gap-md" aria-labelledby="atur-data">
      <h2 id="atur-data" class="font-display text-title-md text-on-surface">Data &amp; Cadangan</h2>
      <div
        class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden divide-y-2 divide-outline"
      >
        <div class="bg-primary text-on-primary px-lg py-md flex items-center gap-sm">
          <span class="shrink-0 inline-flex"><Icon name="info" size={18} /></span>
          <span class="font-body text-label-sm font-semibold text-on-primary">
            {backupBanner}
          </span>
        </div>

        <button
          type="button"
          disabled={busy !== null}
          onclick={() => void handleExportBackup()}
          class={rowButton}
        >
          <span class="font-body text-body-lg text-on-surface">Cadangkan Data (JSON)</span>
          <Icon name="chevron-right" size={18} />
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onclick={() => void pickRestoreFile()}
          class={rowButton}
        >
          <span class="font-body text-body-lg text-on-surface">Pulihkan Cadangan (JSON)</span>
          <Icon name="chevron-right" size={18} />
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onclick={() => void handleExportCsv()}
          class={rowButton}
        >
          <span class="font-body text-body-lg text-on-surface">Ekspor ke CSV</span>
          <Icon name="chevron-right" size={18} />
        </button>

        <button
          type="button"
          onclick={() => (sheet = { type: 'delete-all' })}
          class="w-full min-h-[52px] px-lg py-md bg-expense text-on-expense flex items-center justify-between gap-md text-left transition-colors active:bg-expense/85"
        >
          <span class="font-body text-label-lg font-bold text-on-expense">Hapus Semua Data</span>
          <Icon name="trash" size={18} />
        </button>
      </div>

      <input
        bind:this={fileInput}
        type="file"
        accept=".json,application/json"
        class="sr-only"
        tabindex="-1"
        aria-hidden="true"
        onchange={handleFileChange}
      />
    </section>

    <!-- Tentang -->
    <section class="flex flex-col gap-md" aria-labelledby="atur-tentang">
      <h2 id="atur-tentang" class="font-display text-title-md text-on-surface">Tentang</h2>
      <div class="bg-container border-3 border-outline rounded-card p-lg nb-shadow flex flex-col gap-xs">
        <span class="font-body text-body-lg text-on-surface">Sakku</span>
        <p class="font-body text-label-sm text-muted text-pretty">
          Semua data hanya tersimpan di HP ini. Tanpa akun, tanpa server.
        </p>
      </div>
    </section>
  {/if}
</main>

{#if sheet.type === 'nickname' && boot}
  <NicknameSheet
    open={true}
    current={boot.settings.nickname}
    onclose={closeSheet}
    onsave={saveNickname}
  />
{:else if sheet.type === 'month' && boot}
  <MonthStartSheet
    open={true}
    current={boot.settings.month_start_day}
    onclose={closeSheet}
    onsave={saveMonthStart}
  />
{:else if sheet.type === 'restore'}
  <RestoreSheet
    open={true}
    fileName={sheet.fileName}
    preview={sheet.preview}
    onclose={closeSheet}
    onconfirm={confirmRestore}
  />
{:else if sheet.type === 'restore-error'}
  <RestoreSheet
    open={true}
    fileName={sheet.fileName}
    error={sheet.error}
    onclose={closeSheet}
  />
{:else if sheet.type === 'delete-all'}
  <DeleteAllSheet open={true} onclose={closeSheet} onconfirm={confirmDeleteAll} />
{/if}
