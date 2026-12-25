<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toneSurface, type Tone } from '../../utils/tone';

  let {
    pressed,
    selectedTone = 'primary',
    dashed = false,
    size = 'md',
    disabled = false,
    type = 'button',
    onclick,
    class: klass = '',
    icon,
    children,
  }: {
    /** Isi boolean untuk chip pilihan (aria-pressed); biarkan kosong untuk chip aksi. */
    pressed?: boolean;
    selectedTone?: Tone;
    dashed?: boolean;
    size?: 'sm' | 'md';
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    onclick?: (event: MouseEvent) => void;
    class?: string;
    icon?: Snippet;
    children: Snippet;
  } = $props();

  const classes = $derived(
    [
      'min-h-[48px] shrink-0 inline-flex items-center justify-center gap-xs rounded-chip font-body font-bold select-none transition-colors',
      size === 'sm' ? 'px-md text-label-sm' : 'px-lg text-label-lg',
      disabled
        ? 'bg-surface text-muted border-2 border-outline shadow-none cursor-not-allowed'
        : dashed
          ? 'bg-container text-on-surface border-2 border-dashed border-outline active:translate-y-[2px]'
          : pressed
            ? `${toneSurface[selectedTone]} border-3 border-outline nb-shadow-sm nb-press-sm`
            : 'bg-container text-on-surface border-3 border-outline hover:bg-surface active:translate-y-[2px]',
      klass,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<button
  {type}
  class={classes}
  aria-pressed={pressed}
  {disabled}
  {onclick}
>
  {#if icon}
    <span class="inline-flex shrink-0" aria-hidden="true">{@render icon()}</span>
  {/if}
  {@render children()}
</button>
