<script lang="ts">
  import type { TransactionKind } from '../../../core/data/api';
  import { formatSheetDate } from '../../../core/domain/format';
  import SegmentedTabs from '../../../core/ui/SegmentedTabs.svelte';

  type Tone = 'expense' | 'income' | 'transfer';
  type Tab = { value: string; label: string; tone: Tone };

  let {
    kind,
    isAdjustment,
    tabs,
    adjustmentTabs,
    adjustDirection,
    amountDisplay,
    amountClass,
    openedAt,
    onkind,
    onadjustdirection,
  }: {
    kind: TransactionKind;
    isAdjustment: boolean;
    tabs: Tab[];
    adjustmentTabs: Tab[];
    adjustDirection: string;
    amountDisplay: string;
    amountClass: string;
    openedAt: Date;
    onkind: (next: string) => void;
    onadjustdirection: (next: string) => void;
  } = $props();
</script>

{#if isAdjustment}
  <SegmentedTabs
    tabs={adjustmentTabs}
    value={adjustDirection}
    ariaLabel="Arah koreksi saldo"
    onchange={onadjustdirection}
  />
{:else}
  <SegmentedTabs tabs={tabs} value={kind} ariaLabel="Jenis transaksi" onchange={onkind} />
{/if}

<div
  class="bg-container border-3 border-outline rounded-card p-md nb-shadow-sm flex flex-wrap items-center justify-between gap-sm"
>
  <p
    class="font-display font-bold tabular-nums text-on-surface {amountClass}"
    aria-live="polite"
    aria-label="Nominal"
  >
    {amountDisplay}
  </p>
  <span
    class="font-body text-label-sm font-semibold bg-surface border-2 border-outline rounded-chip px-md py-xs text-on-surface shrink-0"
  >
    {formatSheetDate(openedAt)}
  </span>
</div>
