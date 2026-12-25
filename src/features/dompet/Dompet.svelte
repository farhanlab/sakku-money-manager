<script lang="ts">
  import WalletSticker from '../../components/stickers/WalletSticker.svelte';
  import AdjustBalanceSheet from './components/AdjustBalanceSheet.svelte';
  import DeleteWalletSheet from './components/DeleteWalletSheet.svelte';
  import WalletSheet from './components/WalletSheet.svelte';
  import Badge from '../../components/ui/Badge.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Card from '../../components/ui/Card.svelte';
  import EmptyState from '../../components/ui/EmptyState.svelte';
  import MoneyText from '../../components/ui/MoneyText.svelte';
  import { app } from '../../store/app-state.svelte';
  import type { WalletInput, WalletWithBalance } from '../../services/api';
  import { formatMoney } from '../../utils/format';

  type SheetState =
    | { type: 'none' }
    | {
        type: 'wallet';
        mode: 'add' | 'edit';
        wallet: WalletWithBalance | null;
      }
    | { type: 'adjust'; wallet: WalletWithBalance }
    | { type: 'delete'; wallet: WalletWithBalance };

  let sheet = $state<SheetState>({ type: 'none' });

  const boot = $derived(app.bootstrap);

  const actionSecondary =
    'min-h-[48px] bg-surface text-on-surface border-2 border-outline rounded-card font-body text-label-sm font-semibold transition-colors hover:bg-container active:translate-y-[1px]';
  const actionDanger =
    'min-h-[48px] bg-expense text-on-expense border-2 border-outline rounded-card font-body text-label-sm font-semibold transition-colors active:translate-y-[1px]';

  function closeSheet() {
    sheet = { type: 'none' };
  }

  function openAdd() {
    sheet = { type: 'wallet', mode: 'add', wallet: null };
  }

  function openEdit(wallet: WalletWithBalance) {
    sheet = { type: 'wallet', mode: 'edit', wallet };
  }

  function openAdjust(wallet: WalletWithBalance) {
    sheet = { type: 'adjust', wallet };
  }

  function openDelete(wallet: WalletWithBalance) {
    sheet = { type: 'delete', wallet };
  }

  async function saveWallet(input: WalletInput) {
    if (sheet.type === 'wallet' && sheet.mode === 'edit' && sheet.wallet) {
      await app.updateWallet(sheet.wallet.id, input);
    } else {
      await app.addWallet(input);
    }
  }

  async function saveAdjustment(actualBalance: number) {
    if (sheet.type === 'adjust') {
      await app.adjustWallet(sheet.wallet.id, actualBalance);
    }
  }

  async function removeWallet(transferToWalletId: string | null) {
    if (sheet.type === 'delete') {
      await app.deleteWallet({
        wallet_id: sheet.wallet.id,
        transfer_to_wallet_id: transferToWalletId,
      });
    }
  }
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex items-start justify-between gap-md">
  <h1 class="font-display text-headline-lg text-on-surface">Dompet</h1>
  <Button variant="primary" onclick={openAdd}>+ Tambah</Button>
</header>

<main class="px-lg flex flex-col gap-lg">
  {#if boot}
    {#if boot.wallets.length > 0}
      <Card tone="primary" class="flex flex-col gap-xs">
        <span class="font-body text-label-lg font-bold text-on-primary">
          Total {boot.wallets.length} dompet aktif
        </span>
        <MoneyText
          amount={boot.summary.total_balance}
          privacy={app.privacy}
          class="font-display text-display-lg-mobile font-bold text-on-primary"
        />
      </Card>

      <section class="flex flex-col gap-md" aria-label="Daftar dompet">
        {#each boot.wallets as wallet, index (wallet.id)}
          <article
            class="bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col gap-md"
          >
            <a
              href="#riwayat?wallet={encodeURIComponent(wallet.id)}"
              aria-label={`Lihat riwayat ${wallet.name}`}
              class="flex flex-col gap-md no-underline text-on-surface rounded-sticker"
            >
              <header class="flex items-center justify-between gap-sm">
                <div class="flex items-center gap-sm min-w-0">
                  <WalletSticker
                    icon={wallet.icon}
                    class="shrink-0 {index % 2 === 0 ? 'rotate-[4deg]' : '-rotate-[4deg]'}"
                  />
                  <h2 class="font-display text-title-lg text-on-surface truncate">{wallet.name}</h2>
                </div>
                <MoneyText
                  amount={wallet.balance}
                  privacy={app.privacy}
                  compact
                  class="font-display text-title-lg font-bold text-on-surface shrink-0"
                />
              </header>

              {#if wallet.initial_balance > 0}
                <div>
                  <Badge tone="income">
                    Saldo awal {formatMoney(wallet.initial_balance, app.privacy, true)}
                  </Badge>
                </div>
              {/if}
            </a>

            <footer class="grid grid-cols-3 gap-sm">
              <button type="button" class={actionSecondary} onclick={() => openAdjust(wallet)}>
                Sesuaikan
              </button>
              <button type="button" class={actionSecondary} onclick={() => openEdit(wallet)}>
                Ubah
              </button>
              <button type="button" class={actionDanger} onclick={() => openDelete(wallet)}>
                Hapus
              </button>
            </footer>
          </article>
        {/each}
      </section>
    {:else}
      <EmptyState
        title="Belum ada dompet."
        description="Tambah dompet pertama buat mulai catat pengeluaran, pemasukan, atau transfer."
        actionLabel="+ Tambah Dompet"
        onaction={openAdd}
        class="min-h-[280px]"
      />
    {/if}
  {/if}
</main>

{#if sheet.type === 'wallet'}
  <WalletSheet
    open={true}
    mode={sheet.mode}
    wallet={sheet.wallet}
    onclose={closeSheet}
    onsave={saveWallet}
  />
{:else if sheet.type === 'adjust'}
  <AdjustBalanceSheet
    open={true}
    wallet={sheet.wallet}
    onclose={closeSheet}
    onsave={saveAdjustment}
  />
{:else if sheet.type === 'delete'}
  <DeleteWalletSheet
    open={true}
    wallet={sheet.wallet}
    privacy={app.privacy}
    onclose={closeSheet}
    ondelete={removeWallet}
  />
{/if}
