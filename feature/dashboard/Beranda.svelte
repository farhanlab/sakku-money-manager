<script lang="ts">
  import TransactionRow from '../transaction/components/TransactionRow.svelte';
  import SunglassesSticker from '../../core/ui/stickers/SunglassesSticker.svelte';
  import WalletSticker from '../../core/ui/stickers/WalletSticker.svelte';
  import Badge from '../../core/ui/Badge.svelte';
  import EmptyState from '../../core/ui/EmptyState.svelte';
  import MoneyText from '../../core/ui/MoneyText.svelte';
  import { app } from '../../core/state/app-state.svelte';
  import { normalizeTone } from '../../core/domain/tone';

  const boot = $derived(app.bootstrap);

  const hasWallets = $derived((boot?.wallets.length ?? 0) > 0);
  const hasTransactions = $derived((boot?.recent_transactions.length ?? 0) > 0);

  function walletTilt(index: number): string {
    return index % 2 === 0 ? 'rotate-[4deg]' : '-rotate-[4deg]';
  }

  function rowTilt(index: number): string {
    return index % 2 === 0 ? '-rotate-[3deg]' : 'rotate-[4deg]';
  }

  function goToDompet() {
    window.location.hash = '#dompet';
  }
</script>

{#if boot}
  <header class="px-lg pt-lg pb-lg min-h-[80px] flex items-start">
    <div class="flex flex-col min-w-0">
      <h1 class="font-display text-headline-md text-on-surface truncate">
        Halo, {boot.settings.nickname || 'Sobat'}
      </h1>
      <p class="font-body text-label-sm text-muted">Jangan lupa track keuangan lo</p>
    </div>
  </header>

  <main class="px-lg flex flex-col gap-lg">
    <button
      type="button"
      onclick={() => void app.togglePrivacy()}
      aria-label={app.privacy === 'Hidden' ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
      class="w-full text-left bg-primary text-on-primary border-3 border-outline rounded-card p-lg nb-shadow flex items-center justify-between gap-md nb-press-sm"
    >
      <span class="flex flex-col gap-xs min-w-0">
        <span class="font-body text-label-lg font-bold text-on-primary">Total Saldo</span>
        <MoneyText
          amount={boot.summary.total_balance}
          privacy={app.privacy}
          class="font-display text-display-lg-mobile font-bold text-on-primary"
        />
      </span>
      {#if app.privacy === 'Hidden'}
        <span class="shrink-0" aria-hidden="true">
          <SunglassesSticker width={56} />
        </span>
      {/if}
    </button>

    {#if !hasWallets}
      <EmptyState
        title="Belum ada dompet."
        description="Tambah dompet dulu buat mulai catat pengeluaran, pemasukan, atau transfer."
        actionLabel="+ Tambah Dompet"
        onaction={goToDompet}
        class="min-h-[340px]"
      />
    {:else if !hasTransactions}
      <EmptyState
        title="Belum ada transaksi."
        description="Ketuk tombol + untuk mencatat pengeluaran, pemasukan, atau transfer pertama kamu."
        actionLabel="Catat Sekarang"
        onaction={() => app.openSheet('Expense')}
        class="min-h-[340px]"
      />
    {:else}
      <!-- Dompet kamu -->
      <section class="flex flex-col gap-md" aria-labelledby="beranda-dompet">
        <div class="flex items-center justify-between gap-md">
          <h2 id="beranda-dompet" class="font-display text-title-lg text-on-surface">
            Dompet kamu
          </h2>
          <a
            href="#dompet"
            class="font-body text-label-lg font-bold text-on-surface underline decoration-2 underline-offset-4 min-h-[48px] inline-flex items-center"
          >
            Kelola
          </a>
        </div>

        <div class="flex gap-md overflow-x-auto no-scrollbar -mx-lg px-lg pb-xs">
          {#each boot.wallets as wallet, index (wallet.id)}
            <a
              href="#riwayat?wallet={encodeURIComponent(wallet.id)}"
              class="w-[152px] shrink-0 bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col gap-sm no-underline"
            >
              <div class="flex items-center justify-between gap-xs">
                <Badge tone={normalizeTone(wallet.color)}>{wallet.name}</Badge>
                <WalletSticker
                  icon={wallet.icon}
                  class="shrink-0 {walletTilt(index)}"
                />
              </div>
              <MoneyText
                amount={wallet.balance}
                privacy={app.privacy}
                compact
                class="font-display text-title-md font-bold text-on-surface"
              />
            </a>
          {/each}
        </div>
      </section>

      <!-- Ringkasan bulan ini -->
      <section class="grid grid-cols-2 gap-md items-stretch" aria-label="Ringkasan bulan ini">
        <div
          class="h-full bg-income text-on-income border-3 border-outline rounded-card p-lg nb-shadow flex flex-col justify-between gap-xs"
        >
          <span class="font-body text-label-sm font-semibold text-on-income">Pemasukan bulan ini</span>
          <MoneyText
            amount={boot.summary.month_income}
            kind="signed"
            transactionKind="Income"
            privacy={app.privacy}
            compact
            class="font-display text-title-md font-bold text-on-income"
          />
        </div>
        <div
          class="h-full bg-expense text-on-expense border-3 border-outline rounded-card p-lg nb-shadow flex flex-col justify-between gap-xs"
        >
          <span class="font-body text-label-sm font-semibold text-on-expense">Pengeluaran bulan ini</span>
          <MoneyText
            amount={boot.summary.month_expense}
            kind="signed"
            transactionKind="Expense"
            privacy={app.privacy}
            compact
            class="font-display text-title-md font-bold text-on-expense"
          />
        </div>
      </section>

      <!-- Transaksi terakhir -->
      <section class="flex flex-col gap-md" aria-labelledby="beranda-terakhir">
        <div class="flex items-center justify-between gap-md">
          <h2 id="beranda-terakhir" class="font-display text-title-lg text-on-surface">
            Transaksi terakhir
          </h2>
          <a
            href="#riwayat"
            class="font-body text-label-lg font-bold text-on-surface underline decoration-2 underline-offset-4 min-h-[48px] inline-flex items-center"
          >
            Lihat semua
          </a>
        </div>

        <div class="flex flex-col gap-md">
          {#each boot.recent_transactions as tx, index (tx.id)}
            <TransactionRow tx={tx} privacy={app.privacy} tilt={rowTilt(index)} />
          {/each}
        </div>
      </section>
    {/if}
  </main>
{/if}
