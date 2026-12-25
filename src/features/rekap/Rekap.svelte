<script lang="ts">
  import RecapDonut from './components/RecapDonut.svelte';
  import RecapLineChart from './components/RecapLineChart.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Chip from '../../components/ui/Chip.svelte';
  import EmptyState from '../../components/ui/EmptyState.svelte';
  import ErrorState from '../../components/ui/ErrorState.svelte';
  import Icon from '../../components/ui/Icon.svelte';
  import LoadingState from '../../components/ui/LoadingState.svelte';
  import TextField from '../../components/ui/TextField.svelte';
  import {
    api,
    type RecapInput,
    type RecapMode,
    type RecapPeriod,
    type RecapResult,
  } from '../../services/api';
  import { app, errorMessage } from '../../store/app-state.svelte';
  import { formatMoney, toDateKey } from '../../utils/format';
  import {
    addLocalDays,
    periodDateRange,
    recapPeriodLabel,
    startOfMonthLocal,
    validateCustomRange,
    type RecapCustomRange,
  } from '../../utils/recap';

  const modeOptions: { value: RecapMode; label: string }[] = [
    { value: 'expense', label: 'Pengeluaran' },
    { value: 'income', label: 'Pemasukan' },
    { value: 'both', label: 'Keduanya' },
  ];

  const periodOptions: { value: RecapPeriod; label: string }[] = [
    { value: 'day', label: 'Hari' },
    { value: 'week', label: 'Minggu' },
    { value: 'month', label: 'Bulan' },
    { value: 'custom', label: 'Custom' },
  ];

  const initialNow = new Date();

  let mode = $state<RecapMode>('expense');
  let period = $state<RecapPeriod>('month');
  let anchor = $state<Date>(new Date(initialNow.getFullYear(), initialNow.getMonth(), initialNow.getDate()));
  let customStart = $state(toDateKey(startOfMonthLocal(initialNow)));
  let customEnd = $state(toDateKey(initialNow));
  let customApplied = $state<RecapCustomRange>({
    startKey: toDateKey(startOfMonthLocal(initialNow)),
    endKey: toDateKey(initialNow),
  });

  let recap = $state<RecapResult | null>(null);
  let loading = $state(true);
  let loadError = $state<string | null>(null);
  let retryTick = $state(0);
  let requestSeq = 0;

  const customError = $derived(validateCustomRange(customStart, customEnd));
  const weekStart = $derived(app.weekStart);
  const range = $derived(periodDateRange(period, anchor, weekStart, customApplied));
  const periodLabel = $derived(recapPeriodLabel(period, anchor, weekStart, customApplied));

  const request = $derived<RecapInput>({
    mode,
    period,
    start_ts: range.start.getTime(),
    end_ts: range.end.getTime(),
  });

  const summary = $derived(recap?.summary ?? null);
  const hasData = $derived.by(() => {
    if (!summary) return false;
    if (mode === 'expense') return summary.total_expense > 0;
    if (mode === 'income') return summary.total_income > 0;
    return summary.total_income > 0 || summary.total_expense > 0;
  });

  $effect(() => {
    const input = request;
    // Ikut segarkan saat data transaksi/pengaturan berubah dari layar lain.
    void app.bootstrap;
    void retryTick;
    const seq = ++requestSeq;
    loading = true;
    loadError = null;
    api
      .getRecap(input)
      .then((result) => {
        if (seq !== requestSeq) return;
        recap = result;
        loading = false;
      })
      .catch((error) => {
        if (seq !== requestSeq) return;
        loadError = errorMessage(error);
        loading = false;
      });
  });

  function shiftPeriod(delta: number) {
    if (period === 'day') {
      anchor = addLocalDays(anchor, delta);
    } else if (period === 'week') {
      anchor = addLocalDays(anchor, delta * 7);
    } else if (period === 'month') {
      anchor = new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1, 0, 0, 0, 0);
    }
  }

  function applyCustom() {
    if (customError) return;
    customApplied = { startKey: customStart, endKey: customEnd };
  }

  function retry() {
    retryTick += 1;
  }
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex items-start">
  <h1 class="font-display text-headline-lg text-on-surface">Rekap</h1>
</header>

<main class="px-lg flex flex-col gap-lg">
  <!-- Segmented control jenis rekap -->
  <section
    aria-label="Jenis rekap"
    class="bg-container border-3 border-outline rounded-card p-xs nb-shadow-sm grid grid-cols-3 gap-xs"
  >
    {#each modeOptions as option (option.value)}
      <button
        type="button"
        aria-pressed={mode === option.value}
        onclick={() => (mode = option.value)}
        class="min-h-[48px] rounded-sticker border-2 font-body text-label-lg font-bold transition-colors {mode ===
        option.value
          ? 'bg-primary text-on-primary border-outline'
          : 'bg-container text-muted border-transparent hover:bg-surface'}"
      >
        {option.label}
      </button>
    {/each}
  </section>

  <!-- Chip periode -->
  <section aria-label="Rentang waktu" class="flex items-center justify-between gap-xs">
    {#each periodOptions as option (option.value)}
      <Chip
        size="sm"
        pressed={period === option.value}
        onclick={() => (period = option.value)}
        class="flex-1 px-xs"
      >
        {option.label}
      </Chip>
    {/each}
  </section>

  {#if period === 'custom'}
    <section
      aria-label="Rentang tanggal custom"
      class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm flex flex-col gap-sm"
    >
      <div class="flex flex-col gap-sm">
        <TextField
          label="Tanggal Mulai"
          type="date"
          bind:value={customStart}
        />
        <TextField
          label="Tanggal Selesai"
          type="date"
          bind:value={customEnd}
        />
      </div>
      {#if customError}
        <p
          role="alert"
          class="bg-expense text-on-expense border-2 border-outline rounded-sticker px-sm py-xs font-body text-label-sm font-bold"
        >
          {customError}
        </p>
      {/if}
      <Button variant="primary" block disabled={customError !== null} onclick={applyCustom}>
        Terapkan
      </Button>
      <p class="font-body text-label-sm text-muted text-center tabular-nums">
        Periode aktif: <span class="font-bold text-on-surface">{periodLabel}</span>
      </p>
    </section>
  {:else}
    <section aria-label="Navigasi periode" class="flex items-center justify-between gap-sm">
      <button
        type="button"
        aria-label="Sebelumnya"
        onclick={() => shiftPeriod(-1)}
        class="w-12 h-12 shrink-0 bg-container text-on-surface border-[2.5px] border-outline rounded-sticker nb-shadow-sm nb-press-sm inline-flex items-center justify-center"
      >
        <Icon name="chevron-left" size={20} />
      </button>
      <p class="font-display text-title-lg text-on-surface text-center tabular-nums">
        {periodLabel}
      </p>
      <button
        type="button"
        aria-label="Berikutnya"
        onclick={() => shiftPeriod(1)}
        class="w-12 h-12 shrink-0 bg-container text-on-surface border-[2.5px] border-outline rounded-sticker nb-shadow-sm nb-press-sm inline-flex items-center justify-center"
      >
        <Icon name="chevron-right" size={20} />
      </button>
    </section>
  {/if}

  {#if loading && !recap}
    <LoadingState label="Menghitung rekap..." />
  {:else if loadError}
    <ErrorState
      description="Rekap belum bisa dimuat. Coba lagi."
      detail={loadError}
      onretry={retry}
    />
  {:else if recap && summary}
    <!-- Kartu ringkasan -->
    {#if mode === 'both'}
      <section
        class="bg-container text-on-surface border-3 border-outline rounded-card p-md nb-shadow grid grid-cols-3 gap-sm"
        aria-label="Ringkasan arus kas"
      >
        <div
          class="bg-income text-on-income border-2 border-outline rounded-sticker p-sm flex flex-col gap-xs min-w-0"
        >
          <span class="font-body text-label-sm font-semibold text-on-income">Pemasukan</span>
          <span class="font-display text-label-lg font-bold tabular-nums break-words">
            {formatMoney(summary.total_income, app.privacy)}
          </span>
        </div>
        <div
          class="bg-expense text-on-expense border-2 border-outline rounded-sticker p-sm flex flex-col gap-xs min-w-0"
        >
          <span class="font-body text-label-sm font-semibold text-on-expense">Pengeluaran</span>
          <span class="font-display text-label-lg font-bold tabular-nums break-words">
            {formatMoney(summary.total_expense, app.privacy)}
          </span>
        </div>
        <div
          class="bg-primary text-on-primary border-2 border-outline rounded-sticker p-sm flex flex-col gap-xs min-w-0"
        >
          <span class="font-body text-label-sm font-semibold text-on-primary">Selisih</span>
          <span class="font-display text-label-lg font-bold tabular-nums break-words">
            {formatMoney(summary.net, app.privacy)}
          </span>
        </div>
      </section>
    {:else}
      <section
        class="border-3 border-outline rounded-card p-lg nb-shadow flex flex-col gap-sm {mode ===
        'expense'
          ? 'bg-expense text-on-expense'
          : 'bg-income text-on-income'}"
        aria-label={mode === 'expense' ? 'Ringkasan pengeluaran' : 'Ringkasan pemasukan'}
      >
        <div class="flex flex-col gap-xs">
          <span
            class="font-body text-label-lg font-bold {mode === 'expense'
              ? 'text-on-expense'
              : 'text-on-income'}"
          >
            {mode === 'expense' ? 'Total Pengeluaran' : 'Total Pemasukan'}
          </span>
          <p
            class="font-display text-display-lg-mobile font-bold tabular-nums break-words {mode ===
            'expense'
              ? 'text-on-expense'
              : 'text-on-income'}"
          >
            {formatMoney(
              mode === 'expense' ? summary.total_expense : summary.total_income,
              app.privacy,
            )}
          </p>
        </div>
        <div
          class="pt-sm border-t-2 border-outline flex items-center justify-between gap-sm flex-wrap font-body text-label-sm font-semibold tabular-nums {mode ===
          'expense'
            ? 'text-on-expense'
            : 'text-on-income'}"
        >
          <span>{summary.tx_count} transaksi</span>
          <span>Rata-rata {formatMoney(summary.avg_per_day, app.privacy)}/hari</span>
        </div>
      </section>
    {/if}

    {#if !hasData}
      <EmptyState
        title="Belum ada transaksi di periode ini."
        description="Coba ganti periode atau catat transaksi baru untuk melihat rekap."
        class="min-h-[220px]"
      />
    {:else}
      <RecapLineChart
        points={recap.line_series}
        {mode}
        privacy={app.privacy}
        granularity={recap.granularity}
      />
      <RecapDonut
        {mode}
        privacy={app.privacy}
        {summary}
        pieExpense={recap.pie_expense}
        pieIncome={recap.pie_income}
      />
    {/if}
  {/if}
</main>
