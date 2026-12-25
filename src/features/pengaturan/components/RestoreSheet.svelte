<script lang="ts">
  import type { BackupPreview } from '../../../services/api';
  import { errorMessage } from '../../../store/app-state.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';

  let {
    open = true,
    fileName = '',
    preview = null,
    error = null,
    onclose,
    onconfirm,
  }: {
    open?: boolean;
    fileName?: string;
    preview?: BackupPreview | null;
    error?: string | null;
    onclose: () => void;
    onconfirm?: () => Promise<void>;
  } = $props();

  let submitting = $state(false);
  let submitError = $state<string | null>(null);

  const title = $derived(preview ? 'Pulihkan Cadangan' : 'Cadangan Tidak Valid');

  async function handleConfirm() {
    if (!onconfirm || submitting) return;
    submitting = true;
    submitError = null;
    try {
      await onconfirm();
      onclose();
    } catch (err) {
      submitError = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} {title} {onclose}>
  {#if preview}
    <div class="bg-container border-2 border-outline rounded-card px-md py-sm">
      <p class="font-body text-label-sm text-muted">File cadangan</p>
      <p class="font-body text-label-lg font-bold text-on-surface break-all">{fileName}</p>
    </div>

    <div
      class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm flex flex-col gap-sm"
      aria-label="Ringkasan isi cadangan"
    >
      <div class="flex items-center justify-between gap-sm">
        <span class="font-body text-label-sm text-muted">Nama panggilan</span>
        <span class="font-body text-label-lg font-bold text-on-surface">
          {preview.nickname || 'Belum diisi'}
        </span>
      </div>
      <div class="flex items-center justify-between gap-sm">
        <span class="font-body text-label-sm text-muted">Dompet aktif</span>
        <span class="font-body text-label-lg font-bold text-on-surface tabular-nums">
          {preview.active_wallet_count}
        </span>
      </div>
      <div class="flex items-center justify-between gap-sm">
        <span class="font-body text-label-sm text-muted">Kategori</span>
        <span class="font-body text-label-lg font-bold text-on-surface tabular-nums">
          {preview.category_count}
        </span>
      </div>
      <div class="flex items-center justify-between gap-sm">
        <span class="font-body text-label-sm text-muted">Transaksi</span>
        <span class="font-body text-label-lg font-bold text-on-surface tabular-nums">
          {preview.transaction_count}
        </span>
      </div>
    </div>

    <AlertBanner tone="warning" icon="warning">
      Data saat ini akan ditimpa dengan isi cadangan. Tindakan ini tidak bisa dibatalkan.
    </AlertBanner>

    {#if submitError}
      <AlertBanner tone="danger" icon="warning">{submitError}</AlertBanner>
    {/if}

    <Button variant="danger" size="lg" block disabled={submitting} onclick={handleConfirm}>
      {submitting ? 'Memulihkan...' : 'Timpa dengan Cadangan'}
    </Button>
    <Button variant="secondary" block disabled={submitting} onclick={onclose}>Batal</Button>
  {:else}
    <AlertBanner tone="danger" icon="warning">{error ?? 'File cadangan tidak bisa dibaca.'}</AlertBanner>
    <p class="font-body text-body-md text-muted text-pretty">
      Pilih file cadangan JSON yang dibuat dari menu Cadangkan Data.
    </p>
    <Button variant="secondary" block onclick={onclose}>Mengerti</Button>
  {/if}
</Sheet>
