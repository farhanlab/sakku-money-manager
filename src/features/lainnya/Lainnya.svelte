<script lang="ts">
  import MenuTile from './components/MenuTile.svelte';
  import RestoreSheet from '../pengaturan/components/RestoreSheet.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Sheet from '../../components/ui/Sheet.svelte';
  import { api, type BackupPreview } from '../../services/api';
  import { app, errorMessage } from '../../store/app-state.svelte';
  import { formatShortDate, toDateKey } from '../../utils/format';
  import { LAINNYA_TILES, type LainnyaTileConfig } from '../../constants/lainnya-tiles';
  import {
    hasNativeFileBridge,
    openTextFile,
    saveTextFile,
  } from '../../services/native-files';

  type SheetState =
    | { type: 'none' }
    | { type: 'roadmap'; title: string; description: string }
    | { type: 'restore'; fileName: string; jsonText: string; preview: BackupPreview }
    | { type: 'restore-error'; fileName: string; error: string };

  let sheet = $state<SheetState>({ type: 'none' });
  let fileInput = $state<HTMLInputElement | null>(null);
  let busy = $state<'backup' | 'csv' | 'restore' | null>(null);

  const boot = $derived(app.bootstrap);
  const isDark = $derived(app.theme === 'Dark');
  const backupPill = $derived(
    boot?.settings.last_backup_at ? formatShortDate(boot.settings.last_backup_at) : '',
  );

  function navigate(hash: string) {
    window.location.hash = hash;
  }

  function closeSheet() {
    sheet = { type: 'none' };
  }

  function openRoadmap(title: string, description: string) {
    sheet = { type: 'roadmap', title, description };
  }

  function tilePill(tile: LainnyaTileConfig): {
    text: string;
    tone: 'neutral' | 'primary' | 'transfer';
  } {
    if (tile.pill === 'soon') return { text: 'Segera', tone: 'neutral' };
    if (tile.pill === 'backup-date') return { text: backupPill, tone: 'neutral' };
    if (tile.pill === 'theme') {
      return {
        text: isDark ? 'Gelap' : 'Terang',
        tone: isDark ? 'transfer' : 'primary',
      };
    }
    return { text: '', tone: 'neutral' };
  }

  function tileDisabled(tile: LainnyaTileConfig): boolean {
    return busy !== null && (tile.id === 'backup' || tile.id === 'impor' || tile.id === 'csv');
  }

  function tileIcon(tile: LainnyaTileConfig) {
    return tile.id === 'mode' ? (isDark ? 'moon' : 'sun') : tile.icon;
  }

  const tiles = $derived(
    LAINNYA_TILES.map((tile) => ({
      tile,
      icon: tileIcon(tile),
      pill: tilePill(tile),
    })),
  );

  function handleTile(tile: LainnyaTileConfig) {
    if (tile.route) {
      navigate(tile.route);
      return;
    }
    if (tile.roadmap) {
      openRoadmap(tile.roadmap.title, tile.roadmap.description);
      return;
    }
    switch (tile.id) {
      case 'backup':
        void handleBackup();
        break;
      case 'impor':
        void pickRestoreFile();
        break;
      case 'csv':
        void handleExportCsv();
        break;
      case 'mode':
        toggleMode();
        break;
    }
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

  async function handleBackup() {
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

  async function confirmRestore() {
    if (sheet.type === 'restore') {
      await app.restoreBackup(sheet.jsonText);
    }
  }

  function toggleMode() {
    void app.setTheme(isDark ? 'Light' : 'Dark');
  }
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex items-start">
  <h1 class="font-display text-headline-lg text-on-surface">Lainnya</h1>
</header>

<main class="px-lg flex-1 flex flex-col">
  <section aria-label="Menu lainnya" class="grid grid-cols-3 gap-sm">
    {#each tiles as item (item.tile.id)}
      <MenuTile
        tile={item.tile}
        icon={item.icon}
        pillText={item.pill.text}
        pillTone={item.pill.tone}
        disabled={tileDisabled(item.tile)}
        onclick={() => handleTile(item.tile)}
      />
    {/each}
  </section>

  <input
    bind:this={fileInput}
    type="file"
    accept=".json,application/json"
    class="sr-only"
    tabindex="-1"
    aria-hidden="true"
    onchange={handleFileChange}
  />
</main>

{#if sheet.type === 'roadmap'}
  <Sheet open={true} title={sheet.title} onclose={closeSheet}>
    <p class="font-body text-body-md text-muted text-pretty">{sheet.description}</p>
    <Button variant="primary" size="lg" block onclick={closeSheet}>Mengerti</Button>
  </Sheet>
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
{/if}
