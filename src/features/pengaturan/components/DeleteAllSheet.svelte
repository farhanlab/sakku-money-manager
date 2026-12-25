<script lang="ts">
  import { errorMessage } from '../../../store/app-state.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';
  import TextField from '../../../components/ui/TextField.svelte';

  let {
    open = true,
    onclose,
    onconfirm,
  }: {
    open?: boolean;
    onclose: () => void;
    onconfirm: () => Promise<void>;
  } = $props();

  let step = $state<'type' | 'final'>('type');
  let confirmText = $state('');
  let submitting = $state(false);
  let error = $state<string | null>(null);

  const canContinue = $derived(confirmText.trim().toUpperCase() === 'HAPUS');

  function handleContinue() {
    if (!canContinue) return;
    error = null;
    step = 'final';
  }

  async function handleConfirm() {
    if (step !== 'final' || submitting) return;
    submitting = true;
    error = null;
    try {
      await onconfirm();
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} title="Hapus Semua Data" {onclose}>
  {#if step === 'type'}
    <AlertBanner tone="danger" icon="warning">
      Semua dompet, kategori, transaksi, dan pengaturan di HP ini akan dihapus permanen. Sakku kembali
      seperti pertama kali dibuka.
    </AlertBanner>

    <TextField
      label='Ketik "HAPUS" untuk konfirmasi'
      placeholder="HAPUS"
      maxlength={10}
      bind:value={confirmText}
      oninput={() => (error = null)}
    />
    <p class="font-body text-label-sm text-muted">
      Tombol lanjut aktif setelah kamu mengetik HAPUS. Masih ada satu konfirmasi lagi setelah ini.
    </p>

    {#if error}
      <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
    {/if}

    <Button
      variant="danger"
      size="lg"
      block
      disabled={!canContinue || submitting}
      onclick={handleContinue}
    >
      Lanjutkan
    </Button>
    <Button variant="secondary" block disabled={submitting} onclick={onclose}>Batal</Button>
  {:else}
    <AlertBanner tone="danger" icon="warning">
      Konfirmasi terakhir: seluruh data Sakku akan dihapus permanen dan tidak bisa dikembalikan.
      Widget juga direset ke kondisi awal.
    </AlertBanner>

    <div
      class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm flex flex-col gap-xs"
      aria-label="Ringkasan konfirmasi hapus"
    >
      <span class="font-body text-label-sm text-muted">Konfirmasi yang diketik</span>
      <span class="font-display text-title-md font-bold text-on-surface">HAPUS</span>
    </div>

    {#if error}
      <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
    {/if}

    <Button
      variant="danger"
      size="lg"
      block
      disabled={submitting}
      onclick={handleConfirm}
    >
      {submitting ? 'Menghapus...' : 'Ya, Hapus Semua Data'}
    </Button>
    <Button
      variant="secondary"
      block
      disabled={submitting}
      onclick={() => {
        step = 'type';
        error = null;
      }}
    >
      Kembali
    </Button>
  {/if}
</Sheet>
