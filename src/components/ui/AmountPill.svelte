<script lang="ts">
  import type { PrivacyMode, TransactionKind } from '../../services/api';
  import { formatSignedMoney } from '../../utils/format';
  import { kindPillSurface } from '../../utils/tone';

  let {
    kind,
    amount,
    privacy = 'Visible',
    class: klass = '',
  }: {
    kind: TransactionKind;
    amount: number;
    privacy?: PrivacyMode;
    class?: string;
  } = $props();

  // Warna dan tanda +/- selalu tampil bersamaan.
  const label = $derived(formatSignedMoney(amount, kind, privacy, true));
</script>

<span
  class="inline-flex items-center font-body font-bold text-label-lg tabular-nums border-2 border-outline rounded-sticker px-sm py-xs shrink-0 {kindPillSurface[kind]} {klass}"
>
  {label}
</span>
