<script lang="ts">
  import type { PrivacyMode, TransactionView } from '../../../core/data/api';
  import { formatListTime } from '../../../core/domain/format';
  import {
    transactionColor,
    transactionIcon,
    transactionSubtitle,
    transactionTitle,
  } from '../../../core/domain/transaction-display';
  import CategorySticker from '../../../core/ui/stickers/CategorySticker.svelte';
  import AmountPill from '../../../core/ui/AmountPill.svelte';

  let {
    tx,
    privacy = 'Visible',
    tilt = '-rotate-[3deg]',
    embedded = false,
  }: {
    tx: TransactionView;
    privacy?: PrivacyMode;
    tilt?: string;
    /** true = tanpa border/bayangan sendiri, untuk dibungkus baris geser riwayat. */
    embedded?: boolean;
  } = $props();

  const title = $derived(transactionTitle(tx));
  const subtitle = $derived(transactionSubtitle(tx));
  const icon = $derived(transactionIcon(tx));
  const color = $derived(transactionColor(tx));

  const outerClass = $derived(
    embedded
      ? 'bg-container text-on-surface px-lg py-md flex items-center justify-between gap-sm'
      : 'bg-container text-on-surface border-3 border-outline rounded-card px-lg py-md nb-shadow-sm flex items-center justify-between gap-sm',
  );
</script>

<span class="{outerClass} block">
  <span class="flex items-center gap-md min-w-0">
    <CategorySticker {icon} {color} class={tilt} />
    <span class="min-w-0 block">
      <span class="font-display text-title-md text-on-surface truncate block">{title}</span>
      <span class="font-body text-label-sm text-muted break-words block">{subtitle}</span>
    </span>
  </span>

  <span class="text-right shrink-0 flex flex-col items-end gap-xs">
    <AmountPill kind={tx.kind} amount={tx.amount} {privacy} />
    <span class="font-body text-label-sm text-muted tabular-nums">
      {formatListTime(tx.occurred_at)}
    </span>
  </span>
</span>
