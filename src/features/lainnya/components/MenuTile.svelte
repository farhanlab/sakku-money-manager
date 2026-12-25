<script lang="ts">
  import type { IconName } from '../../../constants/icons';
  import type { LainnyaTileConfig } from '../../../constants/lainnya-tiles';
  import { toneBackground, type Tone } from '../../../utils/tone';
  import Icon from '../../../components/ui/Icon.svelte';

  let {
    tile,
    icon,
    pillText = '',
    pillTone = 'neutral',
    disabled = false,
    onclick,
  }: {
    tile: LainnyaTileConfig;
    icon: IconName;
    pillText?: string;
    pillTone?: 'neutral' | 'primary' | 'transfer';
    disabled?: boolean;
    onclick: () => void;
  } = $props();

  const tileClass =
    'relative min-h-[116px] bg-container text-on-surface border-3 border-outline rounded-card p-sm nb-shadow-sm nb-press-sm flex flex-col items-center justify-center text-center gap-sm disabled:opacity-60';
  const pillBase =
    'absolute top-[6px] right-[6px] px-[6px] py-[2px] rounded-chip border-[1.5px] border-outline font-body text-[9px] font-bold leading-[1.1]';
  const plateBase =
    'w-10 h-10 border-2 border-outline rounded-sticker inline-flex items-center justify-center shrink-0';

  const plateClass = $derived(
    tile.tone === 'surface'
      ? 'bg-surface text-on-surface'
      : `${toneBackground[tile.tone as Tone]} text-[#111111]`,
  );
  const pillClass = $derived(
    pillTone === 'primary'
      ? 'bg-primary text-on-primary'
      : pillTone === 'transfer'
        ? 'bg-transfer text-on-transfer'
        : 'bg-surface text-on-surface',
  );
</script>

<button type="button" class={tileClass} {disabled} {onclick}>
  {#if pillText}
    <span
      class="{pillBase} {pillClass} {tile.pill === 'backup-date' ? 'tabular-nums' : ''}"
    >
      {pillText}
    </span>
  {/if}
  <span class="{plateBase} {plateClass}" aria-hidden="true">
    <Icon name={icon} size={22} strokeWidth={2.2} />
  </span>
  <span class="font-body text-label-sm font-semibold leading-tight text-on-surface">
    {tile.label}
  </span>
</button>
