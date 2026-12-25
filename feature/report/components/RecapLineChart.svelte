<script lang="ts">
  import type { PrivacyMode, RecapGranularity, RecapLinePoint, RecapMode } from '../../../core/data/api';
  import {
    bandX,
    compactRupiah,
    niceCeil,
    smoothPath,
    xLabelIndices as selectXLabelIndices,
    yFor,
  } from '../chart';
  import { HIDDEN_AMOUNT, formatMoney } from '../../../core/domain/format';
  import { recapTooltipLabel } from '../../../core/domain/recap';

  let {
    points,
    mode,
    privacy,
    granularity,
  }: {
    points: RecapLinePoint[];
    mode: RecapMode;
    privacy: PrivacyMode;
    granularity: RecapGranularity;
  } = $props();

  const W = 320;
  const H = 180;
  const TOP = 14;
  const BOTTOM = 30;

  let selected = $state(0);

  const isBoth = $derived(mode === 'both');
  const title = $derived(
    mode === 'expense'
      ? 'Tren Pengeluaran'
      : mode === 'income'
        ? 'Tren Pemasukan'
        : 'Tren Arus Kas',
  );

  const left = $derived(privacy === 'Hidden' ? 62 : 44);
  const right = 10;
  const baseline = H - BOTTOM;
  const plotWidth = $derived(W - left - right);
  const plotHeight = TOP > baseline ? 1 : baseline - TOP;

  const maxValue = $derived.by(() => {
    let max = 0;
    for (const point of points) {
      if (mode === 'expense') max = Math.max(max, point.expense);
      else if (mode === 'income') max = Math.max(max, point.income);
      else max = Math.max(max, point.expense, point.income);
    }
    return max;
  });

  const yMax = $derived(niceCeil(maxValue));
  const yTicks = $derived([yMax, yMax / 2, 0]);

  function yAt(value: number): number {
    return yFor(value, yMax, baseline, plotHeight);
  }

  const xPositions = $derived.by(() => {
    const count = points.length;
    if (count === 0) return [];
    if (count === 1) return [left + plotWidth / 2];
    return points.map((_, index) => left + (index / (count - 1)) * plotWidth);
  });

  const singleSeries = $derived(
    points.map((point) => (mode === 'income' ? point.income : point.expense)),
  );
  const singleCoords = $derived(
    points.map((_, index) => ({ x: xPositions[index], y: yAt(singleSeries[index]) })),
  );
  const singlePath = $derived(smoothPath(singleCoords, TOP, baseline));
  const expenseCoords = $derived(
    points.map((point, index) => ({ x: xPositions[index], y: yAt(point.expense) })),
  );
  const incomeCoords = $derived(
    points.map((point, index) => ({ x: xPositions[index], y: yAt(point.income) })),
  );
  const expensePath = $derived(smoothPath(expenseCoords, TOP, baseline));
  const incomePath = $derived(smoothPath(incomeCoords, TOP, baseline));

  // Pilih titik puncak tiap data/mode berubah agar tooltip awal informatif.
  $effect(() => {
    const list = points;
    const currentMode = mode;
    if (list.length === 0) {
      selected = 0;
      return;
    }
    let peak = 0;
    let peakValue = -1;
    for (let i = 0; i < list.length; i += 1) {
      const value =
        currentMode === 'expense'
          ? list[i].expense
          : currentMode === 'income'
            ? list[i].income
            : Math.max(list[i].expense, list[i].income);
      if (value > peakValue) {
        peakValue = value;
        peak = i;
      }
    }
    selected = peak;
  });

  const selectedPoint = $derived(points[selected] ?? null);
  const selectedX = $derived(xPositions[selected] ?? left);
  const selectedLabel = $derived(
    selectedPoint ? recapTooltipLabel(selectedPoint.key, granularity) : '',
  );

  const visibleXLabels = $derived(selectXLabelIndices(points, granularity));

  const yTickLabels = $derived(
    yTicks.map((tick) => (privacy === 'Hidden' ? HIDDEN_AMOUNT : compactRupiah(tick))),
  );

  const chartAria = $derived(
    mode === 'both'
      ? 'Grafik arus kas pemasukan dan pengeluaran'
      : mode === 'income'
        ? 'Grafik tren pemasukan'
        : 'Grafik tren pengeluaran',
  );

  function bandWidth(): number {
    const count = points.length;
    if (count <= 1) return plotWidth;
    return plotWidth / (count - 1);
  }
</script>

<section
  class="bg-container text-on-surface border-3 border-outline rounded-card p-md nb-shadow flex flex-col gap-md"
>
  <div class="flex items-center justify-between gap-sm flex-wrap">
    <h2 class="font-display text-title-lg text-on-surface">{title}</h2>
    {#if isBoth}
      <div class="flex items-center gap-md font-body text-label-sm font-semibold text-on-surface">
        <span class="inline-flex items-center gap-xs">
          <span class="w-3 h-3 rounded-sticker border-2 border-outline bg-income" aria-hidden="true"></span>
          Pemasukan
        </span>
        <span class="inline-flex items-center gap-xs">
          <span class="w-3 h-3 rounded-sticker border-2 border-outline bg-expense" aria-hidden="true"></span>
          Pengeluaran
        </span>
      </div>
    {/if}
  </div>

  <div class="flex justify-center items-center min-h-[30px]" aria-live="polite">
    {#if selectedPoint}
      <span
        class="bg-ink text-on-ink rounded-chip px-md py-xs font-body text-label-sm font-bold tabular-nums text-center max-w-full leading-tight"
      >
        {#if isBoth}
          <span class="block">{selectedLabel}</span>
          <span class="block">
            Pemasukan {formatMoney(selectedPoint.income, privacy)} · Pengeluaran {formatMoney(
              selectedPoint.expense,
              privacy,
            )} · Selisih {formatMoney(selectedPoint.income - selectedPoint.expense, privacy)}
          </span>
        {:else}
          {selectedLabel} · {formatMoney(
            mode === 'income' ? selectedPoint.income : selectedPoint.expense,
            privacy,
          )}
        {/if}
      </span>
    {/if}
  </div>

  <svg viewBox="0 0 {W} {H}" class="w-full h-auto" role="img" aria-label={chartAria}>
    {#each yTicks as tick, index (index)}
      <line
        x1={left}
        x2={W - right}
        y1={yAt(tick)}
        y2={yAt(tick)}
        stroke="currentColor"
        stroke-opacity={index === 2 ? 0.35 : 0.16}
        stroke-width={index === 2 ? 1.5 : 1.2}
        stroke-dasharray={index === 2 ? undefined : '4 4'}
      />
      <text
        x={left - 6}
        y={yAt(tick) + 3}
        text-anchor="end"
        font-family="Plus Jakarta Sans, sans-serif"
        font-size={privacy === 'Hidden' ? 8 : 9.5}
        font-weight="600"
        fill="currentColor"
        class="tabular-nums"
      >
        {yTickLabels[index]}
      </text>
    {/each}

    {#if selectedPoint}
      <line
        x1={selectedX}
        x2={selectedX}
        y1={TOP}
        y2={baseline}
        stroke="currentColor"
        stroke-opacity="0.25"
        stroke-width="1.5"
        stroke-dasharray="3 3"
      />
    {/if}

    {#if isBoth}
      <path
        d={expensePath}
        fill="none"
        stroke="#FF6B6B"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d={incomePath}
        fill="none"
        stroke="#6BE585"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      {#if selectedPoint}
        <circle
          cx={selectedX}
          cy={yAt(selectedPoint.expense)}
          r="5.5"
          fill="#FF6B6B"
          stroke="currentColor"
          stroke-width="2.5"
        />
        <circle
          cx={selectedX}
          cy={yAt(selectedPoint.income)}
          r="5.5"
          fill="#6BE585"
          stroke="currentColor"
          stroke-width="2.5"
        />
      {/if}
    {:else}
      <path
        d={singlePath}
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      {#if selectedPoint}
        <circle
          cx={selectedX}
          cy={yAt(mode === 'income' ? selectedPoint.income : selectedPoint.expense)}
          r="6.5"
          fill={mode === 'income' ? '#6BE585' : '#FF6B6B'}
          stroke="currentColor"
          stroke-width="3"
        />
      {/if}
    {/if}

    {#each points as point, index (point.key)}
      {#if visibleXLabels.has(index)}
        <text
          x={xPositions[index]}
          y={H - 9}
          text-anchor="middle"
          font-family="Plus Jakarta Sans, sans-serif"
          font-size="9.5"
          font-weight="600"
          fill="currentColor"
          class="tabular-nums"
        >
          {point.label}
        </text>
      {/if}
      <rect
        x={bandX(index, xPositions, left, plotWidth)}
        y={TOP}
        width={bandWidth()}
        height={plotHeight}
        fill="transparent"
        role="button"
        tabindex="-1"
        aria-label={recapTooltipLabel(point.key, granularity)}
        onpointerenter={() => (selected = index)}
        onclick={() => (selected = index)}
        onkeydown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selected = index;
          }
        }}
      />
    {/each}
  </svg>
</section>
