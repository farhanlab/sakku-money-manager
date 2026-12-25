<script lang="ts">
  import type { PrivacyMode, TransactionKind } from '../data/api';
  import { formatMoney, formatSignedMoney } from '../domain/format';

  let {
    amount,
    privacy = 'Visible',
    kind = 'plain',
    transactionKind,
    compact = false,
    class: klass = '',
  }: {
    amount: number;
    privacy?: PrivacyMode;
    kind?: 'plain' | 'signed';
    transactionKind?: TransactionKind;
    compact?: boolean;
    class?: string;
  } = $props();

  const text = $derived(
    kind === 'signed'
      ? formatSignedMoney(amount, transactionKind ?? 'Expense', privacy, compact)
      : formatMoney(amount, privacy, compact),
  );
</script>

<span class="tabular-nums {klass}">{text}</span>
