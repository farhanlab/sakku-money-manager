<script lang="ts">
  import { onMount } from 'svelte';
  import {
    api,
    type PrivacyMode,
    type WalletDeletionInfo,
    type WalletWithBalance,
  } from '../../../services/api';
  import { errorMessage } from '../../../store/app-state.svelte';
  import { formatMoney } from '../../../utils/format';
  import WalletSticker from '../../../components/stickers/WalletSticker.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Chip from '../../../components/ui/Chip.svelte';
  import MoneyText from '../../../components/ui/MoneyText.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';

  let {
    open = true,
    wallet,
    privacy = 'Visible',
    onclose,
    ondelete,
  }: {
    open?: boolean;
    wallet: WalletWithBalance;
    privacy?: PrivacyMode;
    onclose: () => void;
    ondelete: (transferToWalletId: string | null) => Promise<void>;
  } = $props();

  let info = $state<WalletDeletionInfo | null>(null);
  let loading = $state(true);
  let infoError = $state<string | null>(null);
  let transferTo = $state<string | null>(null);
  let error = $state<string | null>(null);
  let submitting = $state(false);
  let loadSeq = 0;

  const confirmLabel = $derived.by(() => {
    if (!info) return 'Hapus Dompet';
    if (transferTo) return 'Transfer & Hapus';
    return info.will_archive ? 'Hapus & Arsipkan' : 'Hapus Permanen';
  });

  async function loadInfo() {
    const seq = ++loadSeq;
    loading = true;
    infoError = null;
    try {
      const result = await api.getWalletDeletionInfo(wallet.id);
      if (seq !== loadSeq) return;
      info = result;
      transferTo =
        result.has_balance && result.other_wallets.length > 0
          ? result.other_wallets[0].id
          : null;
    } catch (err) {
      if (seq === loadSeq) infoError = errorMessage(err);
    } finally {
      if (seq === loadSeq) loading = false;
    }
  }

  onMount(() => {
    void loadInfo();
  });

  async function handleConfirm() {
    if (submitting) return;
    error = null;
    submitting = true;
    try {
      await ondelete(transferTo);
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} title="Hapus Dompet" {onclose}>
  <div class="flex items-center gap-sm">
    <div
      class="w-11 h-11 rounded-sticker border-2 border-outline bg-container flex items-center justify-center shrink-0"
    >
      <WalletSticker icon={wallet.icon} />
    </div>
    <div class="min-w-0">
      <p class="font-display text-title-md text-on-surface truncate">{wallet.name}</p>
      <MoneyText
        amount={wallet.balance}
        {privacy}
        compact
        class="font-body text-label-sm font-semibold text-muted"
      />
    </div>
  </div>

  {#if loading}
    <div
      role="status"
      class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm font-body text-body-md text-on-surface"
    >
      Memeriksa dompet...
    </div>
  {:else if infoError}
    <AlertBanner tone="danger" icon="warning">{infoError}</AlertBanner>
    <Button variant="secondary" block onclick={loadInfo}>Coba lagi</Button>
  {:else if info}
    <div class="bg-container border-2 border-outline rounded-card px-md py-sm">
      <p class="font-body text-body-md text-on-surface text-pretty">
        {#if info.has_transactions}
          Dompet {info.wallet_name} punya {info.transaction_count} transaksi. Dompet dihapus dari daftar
          dan total saldo, tapi riwayatnya tetap tersimpan.
        {:else}
          Dompet {info.wallet_name} belum punya transaksi. Dompet akan dihapus permanen.
        {/if}
      </p>
    </div>

    {#if info.has_balance && info.other_wallets.length > 0}
      <AlertBanner tone="warning" icon="warning">
        Saldo {info.wallet_name} masih {formatMoney(info.balance, privacy, true)}. Pindahkan dulu ke
        dompet lain, atau lanjut hapus.
      </AlertBanner>

      <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
        <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">
          Pindahkan saldo ke:
        </legend>
        <div class="flex flex-wrap gap-sm">
          {#each info.other_wallets as target (target.id)}
            <Chip
              size="sm"
              pressed={transferTo === target.id}
              onclick={() => {
                transferTo = target.id;
                error = null;
              }}
            >
              {target.name}
            </Chip>
          {/each}
          <Chip
            size="sm"
            pressed={transferTo === null}
            onclick={() => {
              transferTo = null;
              error = null;
            }}
          >
            Tanpa transfer
          </Chip>
        </div>
      </fieldset>
    {:else if info.has_balance}
      <AlertBanner tone="warning" icon="warning">
        Belum ada dompet lain untuk transfer. Saldo ikut terhapus kalau lanjut.
      </AlertBanner>
    {/if}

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
      {submitting ? 'Memproses...' : confirmLabel}
    </Button>

    <p class="font-body text-label-sm text-muted text-center">
      Tindakan ini tidak bisa dibatalkan.
    </p>
  {/if}
</Sheet>
