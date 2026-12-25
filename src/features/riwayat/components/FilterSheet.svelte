<script lang="ts">
  import { untrack } from 'svelte';
  import type { Category, WalletWithBalance } from '../../../services/api';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Chip from '../../../components/ui/Chip.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';
  import TextField from '../../../components/ui/TextField.svelte';

  let {
    open = true,
    wallets,
    categories,
    initialWalletId = null,
    initialCategoryId = null,
    initialDateFrom = '',
    initialDateTo = '',
    onapply,
    onclose,
  }: {
    open?: boolean;
    wallets: WalletWithBalance[];
    categories: Category[];
    initialWalletId?: string | null;
    initialCategoryId?: string | null;
    initialDateFrom?: string;
    initialDateTo?: string;
    onapply: (value: {
      walletId: string | null;
      categoryId: string | null;
      dateFrom: string;
      dateTo: string;
    }) => void;
    onclose: () => void;
  } = $props();

  let walletId = $state<string | null>(untrack(() => initialWalletId));
  let categoryId = $state<string | null>(untrack(() => initialCategoryId));
  let dateFrom = $state(untrack(() => initialDateFrom));
  let dateTo = $state(untrack(() => initialDateTo));
  let error = $state<string | null>(null);

  function handleApply() {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      error = 'Tanggal mulai tidak boleh setelah tanggal akhir.';
      return;
    }
    error = null;
    onapply({ walletId, categoryId, dateFrom, dateTo });
  }

  function handleReset() {
    onapply({ walletId: null, categoryId: null, dateFrom: '', dateTo: '' });
  }
</script>

<Sheet {open} title="Filter Riwayat" {onclose}>
  <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
    <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">Dompet</legend>
    <div class="flex flex-wrap gap-sm">
      <Chip
        size="sm"
        pressed={walletId === null}
        onclick={() => {
          walletId = null;
          error = null;
        }}
      >
        Semua dompet
      </Chip>
      {#each wallets as wallet (wallet.id)}
        <Chip
          size="sm"
          pressed={walletId === wallet.id}
          onclick={() => {
            walletId = wallet.id;
            error = null;
          }}
        >
          {wallet.name}
        </Chip>
      {/each}
    </div>
  </fieldset>

  <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
    <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">Kategori</legend>
    {#if categories.length > 0}
      <div class="flex flex-wrap gap-sm">
        <Chip
          size="sm"
          pressed={categoryId === null}
          onclick={() => {
            categoryId = null;
            error = null;
          }}
        >
          Semua kategori
        </Chip>
        {#each categories as category (category.id)}
          <Chip
            size="sm"
            pressed={categoryId === category.id}
            onclick={() => {
              categoryId = category.id;
              error = null;
            }}
          >
            {category.name}
          </Chip>
        {/each}
      </div>
    {:else}
      <p class="font-body text-label-sm text-muted">Belum ada kategori untuk jenis ini.</p>
    {/if}
  </fieldset>

  <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
    <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">
      Rentang tanggal
    </legend>
    <div class="flex flex-col gap-sm">
      <TextField
        label="Dari tanggal"
        type="date"
        bind:value={dateFrom}
        oninput={() => (error = null)}
      />
      <TextField
        label="Sampai tanggal"
        type="date"
        bind:value={dateTo}
        oninput={() => (error = null)}
      />
    </div>
    <p class="font-body text-label-sm text-muted">Kosongkan kalau tidak dibatasi.</p>
  </fieldset>

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <Button variant="primary" size="lg" block onclick={handleApply}>Terapkan Filter</Button>
  <Button variant="secondary" block onclick={handleReset}>Reset Filter</Button>
  <Button variant="secondary" block href="#kategori" onclick={() => onclose()}>
    Kelola Kategori
  </Button>
</Sheet>
