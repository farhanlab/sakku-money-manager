<script lang="ts">
  import { untrack } from 'svelte';
  import { api, type AdjustmentPreview, type WalletWithBalance } from '../../../services/api';
  import { errorMessage } from '../../../store/app-state.svelte';
  import { formatRupiah, formatSignedMoney, groupDigits } from '../../../utils/format';
  import { keypadToAmount, sanitizeDigits } from '../../../utils/keypad';
  import WalletSticker from '../../../components/stickers/WalletSticker.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Badge from '../../../components/ui/Badge.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';
  import TextField from '../../../components/ui/TextField.svelte';

  let {
    open = true,
    wallet,
    onclose,
    onsave,
  }: {
    open?: boolean;
    wallet: WalletWithBalance;
    onclose: () => void;
    onsave: (actualBalance: number) => Promise<void>;
  } = $props();

  let actualDigits = $state(
    untrack(() => (wallet.balance >= 0 ? sanitizeDigits(String(wallet.balance)) : '')),
  );
  let preview = $state<AdjustmentPreview | null>(null);
  let error = $state<string | null>(null);
  let submitting = $state(false);
  let previewSeq = 0;

  const actualAmount = $derived(keypadToAmount(actualDigits));
  const actualDisplay = $derived(actualDigits !== '' ? groupDigits(actualAmount) : '');

  const differenceHint = $derived.by(() => {
    if (actualDigits === '') return 'Isi saldo asli dulu.';
    if (!preview) return 'Menghitung selisih...';
    if (preview.difference === 0) return 'Saldo sudah sesuai. Tidak ada yang dicatat.';
    return preview.difference > 0
      ? 'Saldo bertambah, akan dicatat.'
      : 'Saldo berkurang, akan dicatat.';
  });

  // Selisih dihitung mock API (nanti Rust core), bukan di komponen.
  $effect(() => {
    const digits = actualDigits;
    const seq = ++previewSeq;
    if (digits === '') {
      preview = null;
      return;
    }
    api
      .previewAdjustment(wallet.id, keypadToAmount(digits))
      .then((result) => {
        if (seq === previewSeq) preview = result;
      })
      .catch(() => {
        if (seq === previewSeq) preview = null;
      });
  });

  async function handleSave() {
    if (submitting) return;
    if (actualDigits === '') {
      error = 'Saldo asli wajib diisi.';
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave(actualAmount);
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} title="Sesuaikan Saldo" {onclose}>
  <div class="flex items-center gap-sm">
    <div
      class="w-11 h-11 rounded-sticker border-2 border-outline bg-container flex items-center justify-center shrink-0"
    >
      <WalletSticker icon={wallet.icon} />
    </div>
    <div class="min-w-0">
      <p class="font-display text-title-md text-on-surface truncate">{wallet.name}</p>
      <p class="font-body text-label-sm text-muted">
        Saldo saat ini: {formatRupiah(wallet.balance)}
      </p>
    </div>
  </div>

  <TextField
    label="Saldo asli"
    prefix="Rp"
    inputmode="numeric"
    placeholder="0"
    value={actualDisplay}
    hint="Isi saldo yang benar-benar ada di dompet. Selisihnya dicatat otomatis."
    oninput={(event) => {
      actualDigits = sanitizeDigits((event.currentTarget as HTMLInputElement).value);
      error = null;
    }}
  />

  <div
    class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm flex flex-col gap-sm"
  >
    <div class="flex items-center justify-between gap-sm">
      <span class="font-body text-label-sm font-semibold text-muted">Saldo tercatat</span>
      <span class="font-body text-label-lg font-bold tabular-nums text-on-surface">
        {formatRupiah(wallet.balance)}
      </span>
    </div>

    <div class="flex items-center justify-between gap-sm">
      <span class="font-body text-label-sm font-semibold text-muted">Selisih</span>
      {#if actualDigits !== '' && preview}
        {#if preview.difference === 0}
          <Badge tone="surface" shape="tag">Rp 0</Badge>
        {:else}
          <Badge tone={preview.difference > 0 ? 'income' : 'expense'} shape="tag">
            {formatSignedMoney(
              preview.difference,
              preview.difference > 0 ? 'Income' : 'Expense',
              'Visible',
            )}
          </Badge>
        {/if}
      {:else}
        <span class="font-body text-label-sm text-muted">Belum dihitung</span>
      {/if}
    </div>

    <p class="font-body text-label-sm text-muted text-pretty">{differenceHint}</p>
  </div>

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <Button variant="primary" size="lg" block disabled={submitting} onclick={handleSave}>
    {submitting ? 'Menyimpan...' : 'Simpan Saldo'}
  </Button>
</Sheet>
