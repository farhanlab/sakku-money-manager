<script lang="ts">
  import { onMount } from 'svelte';
  import SubpageLayout from '../../app/navigation/SubpageLayout.svelte';
  import DeleteAllSheet from './components/DeleteAllSheet.svelte';
  import SakkuLogo from '../../core/ui/stickers/SakkuLogo.svelte';
  import Icon from '../../core/ui/Icon.svelte';
  import { api, type StorageInfo } from '../../core/data/api';
  import { app } from '../../core/state/app-state.svelte';
  import {
    formatBytes,
    formatClock,
    formatDateKey,
    toDateKey,
  } from '../../core/domain/format';

  let storageInfo = $state<StorageInfo | null>(null);
  let showReset = $state(false);

  const boot = $derived(app.bootstrap);
  const weekStart = $derived(app.weekStart === 'sunday' ? 'sunday' : 'monday');

  const sizeLabel = $derived(
    storageInfo ? formatBytes(storageInfo.data_bytes) : 'Menghitung...',
  );
  const lastBackupLabel = $derived.by(() => {
    const raw = boot?.settings.last_backup_at;
    if (!raw) return 'Belum pernah backup.';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return 'Belum pernah backup.';
    return `${formatDateKey(toDateKey(date))}, ${formatClock(date)}`;
  });

  onMount(() => {
    let cancelled = false;
    api
      .getStorageInfo()
      .then((info) => {
        if (!cancelled) storageInfo = info;
      })
      .catch(() => {
        if (!cancelled) storageInfo = { data_bytes: 0, backup_bytes: 0 };
      });
    return () => {
      cancelled = true;
    };
  });

  async function confirmReset() {
    await app.deleteAllData();
  }
</script>

<SubpageLayout title="Pengaturan" backFallback="#lainnya" backLabel="Kembali">
  <!-- Awal Minggu -->
  <section class="flex flex-col gap-md" aria-labelledby="pengaturan-minggu">
    <h2 id="pengaturan-minggu" class="font-display text-title-md text-on-surface">Awal Minggu</h2>
    <div
      class="bg-container border-3 border-outline rounded-card nb-shadow p-md flex flex-col gap-sm"
    >
      <div class="grid grid-cols-2 gap-sm" role="group" aria-label="Pilih awal minggu">
        <button
          type="button"
          aria-pressed={weekStart === 'monday'}
          onclick={() => void app.setWeekStart('monday')}
          class="min-h-[48px] rounded-card border-2 border-outline font-body text-label-lg font-bold transition-colors {weekStart ===
          'monday'
            ? 'bg-primary text-on-primary nb-shadow-sm'
            : 'bg-surface text-on-surface hover:bg-container'}"
        >
          Senin
        </button>
        <button
          type="button"
          aria-pressed={weekStart === 'sunday'}
          onclick={() => void app.setWeekStart('sunday')}
          class="min-h-[48px] rounded-card border-2 border-outline font-body text-label-lg font-bold transition-colors {weekStart ===
          'sunday'
            ? 'bg-primary text-on-primary nb-shadow-sm'
            : 'bg-surface text-on-surface hover:bg-container'}"
        >
          Minggu
        </button>
      </div>
      <p class="font-body text-label-sm text-muted">
        Memengaruhi batas 7 hari pada filter Minggu di layar Rekap.
      </p>
    </div>
  </section>

  <!-- Penyimpanan Lokal -->
  <section class="flex flex-col gap-md" aria-labelledby="pengaturan-penyimpanan">
    <h2 id="pengaturan-penyimpanan" class="font-display text-title-md text-on-surface">
      Penyimpanan Lokal
    </h2>
    <div
      class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden divide-y-2 divide-outline"
    >
      <div class="px-lg py-md flex items-center justify-between gap-md">
        <span class="font-body text-body-lg text-on-surface">Ukuran data lokal</span>
        <span class="font-display text-title-md font-bold text-on-surface tabular-nums">
          {sizeLabel}
        </span>
      </div>
      <div class="px-lg py-md flex items-center justify-between gap-md">
        <span class="font-body text-body-lg text-on-surface">Backup JSON terakhir</span>
        <span class="font-body text-label-lg font-bold text-on-surface text-right tabular-nums">
          {lastBackupLabel}
        </span>
      </div>
      <div class="px-lg py-md bg-surface">
        <p class="font-body text-label-sm text-muted text-pretty">
          Semua data Sakku tersimpan lokal di perangkat ini dalam file data JSON. Tidak ada server
          atau akun.
        </p>
      </div>
    </div>
  </section>

  <!-- Tentang Sakku -->
  <section class="flex flex-col gap-md" aria-labelledby="pengaturan-tentang">
    <h2 id="pengaturan-tentang" class="font-display text-title-md text-on-surface">
      Tentang Sakku
    </h2>
    <div
      class="bg-container border-3 border-outline rounded-card p-lg nb-shadow flex items-start gap-md"
    >
      <span class="-rotate-[5deg] inline-flex shrink-0" aria-hidden="true">
        <SakkuLogo size={44} />
      </span>
      <div class="flex flex-col gap-xs min-w-0">
        <span class="font-display text-title-lg font-bold text-on-surface">Sakku</span>
        <span class="font-body text-label-sm font-semibold text-on-surface tabular-nums">
          Versi 1.0.0
        </span>
        <p class="font-body text-label-sm text-muted text-pretty">
          Semua data hanya tersimpan di HP ini. Tanpa akun, tanpa server.
        </p>
      </div>
    </div>
  </section>

  <!-- Reset Data -->
  <section class="flex flex-col gap-md" aria-labelledby="pengaturan-reset">
    <h2 id="pengaturan-reset" class="font-display text-title-md text-on-surface">Reset Data</h2>
    <div class="bg-container border-3 border-outline rounded-card nb-shadow overflow-hidden">
      <p class="px-lg py-md font-body text-label-sm text-muted text-pretty">
        Reset akan menghapus semua dompet, kategori, transaksi, dan pengaturan di perangkat ini.
      </p>
      <button
        type="button"
        onclick={() => (showReset = true)}
        class="w-full min-h-[52px] px-lg py-md bg-expense text-on-expense border-t-3 border-outline flex items-center justify-between gap-md text-left transition-colors active:bg-expense/85"
      >
        <span class="font-body text-label-lg font-bold text-on-expense">Reset Data</span>
        <Icon name="trash" size={18} />
      </button>
    </div>
  </section>
</SubpageLayout>

{#if showReset}
  <DeleteAllSheet
    open={true}
    onclose={() => (showReset = false)}
    onconfirm={confirmReset}
  />
{/if}
