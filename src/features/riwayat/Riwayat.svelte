<script lang="ts">
  import { untrack } from 'svelte';
  import FilterSheet from './components/FilterSheet.svelte';
  import HistoryRow from './components/HistoryRow.svelte';
  import SubpageLayout from '../../app/navigation/SubpageLayout.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Chip from '../../components/ui/Chip.svelte';
  import EmptyState from '../../components/ui/EmptyState.svelte';
  import ErrorState from '../../components/ui/ErrorState.svelte';
  import Icon from '../../components/ui/Icon.svelte';
  import LoadingState from '../../components/ui/LoadingState.svelte';
  import {
    api,
    type HistoryDayGroup,
    type HistoryFilter,
    type HistoryResult,
    type TransactionKind,
  } from '../../services/api';
  import { app, errorMessage } from '../../store/app-state.svelte';
  import { formatDateKey, formatDayLabel, formatMoney, parseDateKey } from '../../utils/format';
  import { parseWalletFilter } from '../../app/navigation/routes';

  let {
    initialWalletId = null,
  }: {
    initialWalletId?: string | null;
  } = $props();

  type KindFilter = TransactionKind | 'all';

  const kindOptions: { value: KindFilter; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'Expense', label: 'Pengeluaran' },
    { value: 'Income', label: 'Pemasukan' },
    { value: 'Transfer', label: 'Transfer' },
  ];

  /** Riwayat 10.000 transaksi tetap ringan: render bertahap per 100 baris. */
  const PAGE_SIZE = 100;

  const boot = $derived(app.bootstrap);

  let visibleCount = $state(PAGE_SIZE);
  let kindFilter = $state<KindFilter>('all');
  let walletId = $state<string | null>(
    untrack(() =>
      initialWalletId ??
      parseWalletFilter(typeof window !== 'undefined' ? window.location.hash : ''),
    ),
  );
  let categoryId = $state<string | null>(null);
  let dateFrom = $state('');
  let dateTo = $state('');
  let searchQuery = $state('');
  let showFilter = $state(false);
  let reloadTick = $state(0);

  let history = $state<HistoryResult | null>(null);
  let loading = $state(true);
  let loadError = $state<string | null>(null);
  let loadSeq = 0;

  const filter = $derived<HistoryFilter>({
    kind: kindFilter,
    wallet_id: walletId,
    category_id: categoryId,
    date_from: dateFrom || null,
    date_to: dateTo || null,
    search: searchQuery,
  });

  const extraFilterCount = $derived(
    (walletId ? 1 : 0) + (categoryId ? 1 : 0) + (dateFrom || dateTo ? 1 : 0),
  );

  const isFiltered = $derived(
    kindFilter !== 'all' ||
      extraFilterCount > 0 ||
      searchQuery.trim() !== '',
  );

  const activeSummary = $derived.by(() => {
    const parts: string[] = [];
    if (walletId) {
      const wallet = boot?.wallets.find((w) => w.id === walletId);
      if (wallet) parts.push(wallet.name);
    }
    if (categoryId) {
      const category = boot?.categories.find((c) => c.id === categoryId);
      if (category) parts.push(category.name);
    }
    if (dateFrom || dateTo) {
      const fromLabel = dateFrom ? formatDateKey(dateFrom) : 'Awal';
      const toLabel = dateTo ? formatDateKey(dateTo) : 'Sekarang';
      parts.push(`${fromLabel} - ${toLabel}`);
    }
    return parts.join(' · ');
  });

  const filterCategories = $derived(
    (boot?.categories ?? []).filter((category) => {
      if (kindFilter === 'Expense') return category.kind === 'Expense';
      if (kindFilter === 'Income') return category.kind === 'Income';
      return true;
    }),
  );

  // Prop dari hash (#riwayat?wallet=...) diterapkan saat navigasi berikutnya.
  $effect(() => {
    if (initialWalletId) walletId = initialWalletId;
  });

  // Kalau dompet/kategori yang difilter sudah dihapus, lepaskan filternya.
  $effect(() => {
    if (!boot) return;
    if (walletId && !boot.wallets.some((w) => w.id === walletId)) walletId = null;
    if (categoryId && !boot.categories.some((c) => c.id === categoryId)) categoryId = null;
  });

  const visibleGroups = $derived.by(() => {
    const result = history;
    if (!result) return [];
    let remaining = visibleCount;
    const groups: HistoryDayGroup[] = [];
    for (const group of result.groups) {
      if (remaining <= 0) break;
      const take = group.transactions.slice(0, remaining);
      remaining -= take.length;
      groups.push({ ...group, transactions: take });
    }
    return groups;
  });

  const hasMore = $derived((history?.total_count ?? 0) > visibleCount);
  const remainingCount = $derived(Math.max(0, (history?.total_count ?? 0) - visibleCount));

  // Filter dan pengelompokan riwayat dikerjakan mock API (nanti Rust core).
  $effect(() => {
    const currentFilter = filter;
    void reloadTick;
    void boot;
    const seq = ++loadSeq;
    visibleCount = PAGE_SIZE;
    loading = true;
    loadError = null;

    api
      .queryHistory(currentFilter)
      .then((result) => {
        if (seq !== loadSeq) return;
        history = result;
        loading = false;
      })
      .catch((err) => {
        if (seq !== loadSeq) return;
        loadError = errorMessage(err);
        loading = false;
      });
  });

  function setKindFilter(next: KindFilter) {
    kindFilter = next;
    if (categoryId) {
      const category = boot?.categories.find((c) => c.id === categoryId);
      if (category && next !== 'all' && category.kind !== next) {
        categoryId = null;
      }
    }
  }

  function applyFilter(next: {
    walletId: string | null;
    categoryId: string | null;
    dateFrom: string;
    dateTo: string;
  }) {
    walletId = next.walletId;
    categoryId = next.categoryId;
    dateFrom = next.dateFrom;
    dateTo = next.dateTo;
    showFilter = false;
  }

  function clearExtraFilters() {
    walletId = null;
    categoryId = null;
    dateFrom = '';
    dateTo = '';
  }

  function clearAllFilters() {
    kindFilter = 'all';
    clearExtraFilters();
    searchQuery = '';
  }

  function reload() {
    reloadTick += 1;
  }

  function rowTilt(index: number): string {
    return index % 2 === 0 ? '-rotate-[3deg]' : 'rotate-[4deg]';
  }
</script>

<SubpageLayout title="Riwayat Transaksi" backFallback="#beranda" backLabel="Kembali">
  <div class="flex flex-col gap-xs">
    <label for="riwayat-search" class="font-body text-label-lg font-bold text-on-surface">
      Cari transaksi
    </label>
    <div class="nb-field-split">
      <div class="nb-field-split-input">
        <span class="inline-flex shrink-0 text-on-surface" aria-hidden="true">
          <Icon name="search" size={20} />
        </span>
        <input
          id="riwayat-search"
          type="search"
          inputmode="search"
          autocomplete="off"
          placeholder="Cari catatan, kategori, dompet, nominal..."
          bind:value={searchQuery}
        />
      </div>
      <button
        type="button"
        aria-label={extraFilterCount > 0 ? `Filter (${extraFilterCount} aktif)` : 'Filter'}
        onclick={() => (showFilter = true)}
        class="nb-field-split-action relative"
      >
        <Icon name="filter" size={20} />
        {#if extraFilterCount > 0}
          <span
            class="absolute top-[3px] right-[3px] min-w-[18px] h-[18px] px-[3px] rounded-chip bg-primary text-on-primary border-2 border-outline inline-flex items-center justify-center font-body text-[10px] leading-none font-bold tabular-nums"
            aria-hidden="true"
          >
            {extraFilterCount}
          </span>
        {/if}
      </button>
    </div>
  </div>

  <div
    class="flex gap-sm overflow-x-auto no-scrollbar -mx-lg px-lg py-xs"
    role="group"
    aria-label="Filter jenis transaksi"
  >
    {#each kindOptions as option (option.value)}
      <Chip pressed={kindFilter === option.value} onclick={() => setKindFilter(option.value)}>
        {option.label}
      </Chip>
    {/each}
  </div>

  {#if extraFilterCount > 0 && activeSummary}
    <div class="flex items-center justify-between gap-sm">
      <p class="font-body text-label-sm text-muted text-pretty">
        Filter aktif: <span class="font-bold text-on-surface">{activeSummary}</span>
      </p>
      <button
        type="button"
        onclick={clearExtraFilters}
        class="min-h-[48px] shrink-0 font-body text-label-sm font-bold text-on-surface underline decoration-2 underline-offset-4"
      >
        Hapus filter
      </button>
    </div>
  {/if}

  {#if loading && !history}
    <LoadingState label="Memuat riwayat..." />
  {:else if loadError}
    <ErrorState
      description="Riwayat belum bisa dimuat. Coba lagi."
      detail={loadError}
      onretry={reload}
    />
  {:else if history}
    {#if history.total_count === 0}
      {#if isFiltered}
        <EmptyState
          title="Nggak ada transaksi yang cocok."
          description="Coba ubah kata kunci atau hapus filter."
          actionLabel="Hapus Filter"
          onaction={clearAllFilters}
          class="min-h-[300px]"
        />
      {:else}
        <EmptyState
          title="Belum ada transaksi."
          description="Ketuk tombol + untuk mencatat pengeluaran, pemasukan, atau transfer pertama kamu."
          actionLabel="Catat Sekarang"
          onaction={() => app.openSheet('Expense')}
          class="min-h-[300px]"
        />
      {/if}
    {:else}
      {#each visibleGroups as group (group.date)}
        <section class="flex flex-col gap-md" aria-labelledby={`hari-${group.date}`}>
          <div class="flex items-center justify-between gap-sm flex-wrap">
            <h2 id={`hari-${group.date}`} class="font-display text-title-md text-on-surface">
              {formatDayLabel(parseDateKey(group.date))}
            </h2>
            <span class="font-body text-label-sm font-semibold tabular-nums text-muted">
              + {formatMoney(group.total_income, app.privacy, true)} · - {formatMoney(
                group.total_expense,
                app.privacy,
                true,
              )}
            </span>
          </div>

          <div class="flex flex-col gap-md">
            {#each group.transactions as tx, index (tx.id)}
              <HistoryRow
                {tx}
                privacy={app.privacy}
                tilt={rowTilt(index)}
                onedit={(item) => app.openEditSheet(item)}
                ondelete={(item) => void app.deleteTransactionWithUndo(item)}
              />
            {/each}
          </div>
        </section>
      {/each}

      {#if hasMore}
        <Button variant="secondary" block onclick={() => (visibleCount += PAGE_SIZE)}>
          Muat Lebih Banyak ({remainingCount} lagi)
        </Button>
      {/if}
    {/if}
  {/if}
</SubpageLayout>

{#if showFilter && boot}
  <FilterSheet
    open={true}
    wallets={boot.wallets}
    categories={filterCategories}
    initialWalletId={walletId}
    initialCategoryId={categoryId}
    initialDateFrom={dateFrom}
    initialDateTo={dateTo}
    onapply={applyFilter}
    onclose={() => (showFilter = false)}
  />
{/if}
