<script lang="ts">
  import type { PrivacyMode, RecapMode, RecapPieSlice, RecapSummary } from '../../../core/data/api';
  import { formatMoney } from '../../../core/domain/format';

  let {
    mode,
    privacy,
    summary,
    pieExpense,
    pieIncome,
  }: {
    mode: RecapMode;
    privacy: PrivacyMode;
    summary: RecapSummary;
    pieExpense: RecapPieSlice[];
    pieIncome: RecapPieSlice[];
  } = $props();

  const RADIUS = 68;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  let categoryTab = $state<'expense' | 'income'>('expense');

  const isBoth = $derived(mode === 'both');
  const activeTotal = $derived(
    mode === 'income' ? summary.total_income : summary.total_expense,
  );
  const activePie = $derived(
    mode === 'income' ? pieIncome : mode === 'expense' ? pieExpense : [],
  );

  interface RingSegment {
    color: string;
    length: number;
    offset: number;
  }

  function makeSegments(
    items: Array<{ amount: number; color_hex: string }>,
    total: number,
  ): RingSegment[] {
    if (!Number.isFinite(total) || total <= 0) return [];
    const segments: RingSegment[] = [];
    let offset = 0;
    for (const item of items) {
      if (!Number.isFinite(item.amount) || item.amount <= 0) continue;
      const fraction = Math.min(1, item.amount / total);
      const length = fraction * CIRCUMFERENCE;
      segments.push({ color: item.color_hex, length, offset });
      offset += length;
    }
    return segments;
  }

  const ringSegments = $derived.by(() => {
    if (isBoth) {
      const total = summary.total_income + summary.total_expense;
      return makeSegments(
        [
          { amount: summary.total_income, color_hex: '#6BE585' },
          { amount: summary.total_expense, color_hex: '#FF6B6B' },
        ],
        total,
      );
    }
    return makeSegments(
      activePie.map((slice) => ({ amount: slice.amount, color_hex: slice.color_hex })),
      activeTotal,
    );
  });

  const totalBoth = $derived(summary.total_income + summary.total_expense);
  const incomePercent = $derived(
    totalBoth > 0 && Number.isFinite(totalBoth) ? (summary.total_income / totalBoth) * 100 : 0,
  );
  const expensePercent = $derived(
    totalBoth > 0 && Number.isFinite(totalBoth) ? (summary.total_expense / totalBoth) * 100 : 0,
  );

  const listSlices = $derived(
    isBoth ? (categoryTab === 'expense' ? pieExpense : pieIncome) : activePie,
  );

  function formatPercent(percent: number): string {
    if (!Number.isFinite(percent) || percent <= 0) return '0%';
    if (percent < 1) return '<1%';
    return `${Math.round(percent)}%`;
  }
</script>

<section
  class="bg-container text-on-surface border-3 border-outline rounded-card p-md nb-shadow flex flex-col gap-md"
>
  <h2 class="font-display text-title-lg text-on-surface">Proporsi Kategori</h2>

  <div class="flex justify-center py-xs">
    <div class="relative w-[184px] h-[184px] flex items-center justify-center">
      <svg
        viewBox="0 0 184 184"
        class="w-full h-full"
        role="img"
        aria-label={isBoth
          ? 'Diagram rasio pemasukan dan pengeluaran'
          : mode === 'income'
            ? 'Diagram donat proporsi kategori pemasukan'
            : 'Diagram donat proporsi kategori pengeluaran'}
      >
        <g transform="rotate(-90 92 92)">
          <circle
            cx="92"
            cy="92"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            stroke-width="34"
          />
          {#each ringSegments as segment, index (index)}
            <circle
              cx="92"
              cy="92"
              r={RADIUS}
              fill="none"
              stroke={segment.color}
              stroke-width="28"
              stroke-dasharray="{segment.length} {CIRCUMFERENCE}"
              stroke-dashoffset={-segment.offset}
            />
          {/each}
          <circle
            cx="92"
            cy="92"
            r="54"
            style="fill: var(--nb-container); stroke: var(--nb-outline);"
            stroke-width="3"
          />
        </g>
      </svg>

      <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-sm pointer-events-none">
        {#if isBoth}
          <span class="font-body text-label-sm text-muted">Rasio</span>
          <span class="font-display text-[13px] leading-tight font-bold text-on-surface tabular-nums">
            {Math.round(incomePercent)}% : {Math.round(expensePercent)}%
          </span>
        {:else}
          <span class="font-body text-label-sm text-muted">Total</span>
          <span class="font-display text-[12px] leading-tight font-bold text-on-surface tabular-nums">
            {formatMoney(activeTotal, privacy)}
          </span>
        {/if}
      </div>
    </div>
  </div>

  {#if isBoth}
    <div class="flex items-center justify-center gap-lg font-body text-label-sm font-semibold text-on-surface tabular-nums">
      <span class="inline-flex items-center gap-xs">
        <span class="w-3 h-3 rounded-sticker border-2 border-outline bg-income" aria-hidden="true"></span>
        Pemasukan {Math.round(incomePercent)}%
      </span>
      <span class="inline-flex items-center gap-xs">
        <span class="w-3 h-3 rounded-sticker border-2 border-outline bg-expense" aria-hidden="true"></span>
        Pengeluaran {Math.round(expensePercent)}%
      </span>
    </div>

    <div
      role="tablist"
      aria-label="Kategori proporsi"
      class="grid grid-cols-2 gap-xs bg-surface border-2 border-outline rounded-sticker p-xs"
    >
      <button
        type="button"
        role="tab"
        aria-selected={categoryTab === 'expense'}
        onclick={() => (categoryTab = 'expense')}
        class="min-h-[48px] rounded-sticker border-2 font-body text-label-sm font-bold transition-colors {categoryTab ===
        'expense'
          ? 'bg-primary text-on-primary border-outline nb-shadow-sm'
          : 'border-transparent text-muted hover:bg-container'}"
      >
        Kategori Keluar
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={categoryTab === 'income'}
        onclick={() => (categoryTab = 'income')}
        class="min-h-[48px] rounded-sticker border-2 font-body text-label-sm font-bold transition-colors {categoryTab ===
        'income'
          ? 'bg-primary text-on-primary border-outline nb-shadow-sm'
          : 'border-transparent text-muted hover:bg-container'}"
      >
        Kategori Masuk
      </button>
    </div>
  {/if}

  {#if listSlices.length > 0}
    <ul
      class="flex flex-col divide-y-2 divide-outline border-t-2 border-outline"
      aria-label={isBoth
        ? categoryTab === 'expense'
          ? 'Rincian kategori keluar'
          : 'Rincian kategori masuk'
        : 'Rincian kategori'}
    >
      {#each listSlices as slice (slice.category_id)}
        <li class="py-sm flex items-center justify-between gap-sm">
          <div class="flex items-center gap-sm min-w-0">
            <span
              class="w-4 h-4 border-2 border-outline rounded-sticker shrink-0"
              style="background-color: {slice.color_hex};"
              aria-hidden="true"
            ></span>
            <span class="font-display text-label-lg text-on-surface truncate">{slice.name}</span>
          </div>
          <div class="flex items-center gap-sm shrink-0">
            <span class="font-body text-label-sm text-muted tabular-nums">
              {formatPercent(slice.percent)}
            </span>
            <span class="font-display text-label-lg text-on-surface tabular-nums">
              {formatMoney(slice.amount, privacy)}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p
      class="font-body text-body-md text-muted text-center bg-surface border-2 border-dashed border-outline rounded-card px-md py-md"
    >
      {isBoth
        ? categoryTab === 'expense'
          ? 'Belum ada kategori keluar di periode ini.'
          : 'Belum ada kategori masuk di periode ini.'
        : 'Belum ada data kategori di periode ini.'}
    </p>
  {/if}
</section>
