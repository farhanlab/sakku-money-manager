<script lang="ts">
  import type { PrivacyMode, TransactionKind } from '../../services/api';
  import { formatMoney, formatSignedMoney } from '../../utils/format';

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
