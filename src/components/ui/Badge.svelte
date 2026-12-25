<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toneSurface, type Tone } from '../../utils/tone';

  let {
    tone = 'primary',
    shape = 'pill',
    class: klass = '',
    children,
  }: {
    tone?: 'surface' | Tone;
    shape?: 'pill' | 'tag';
    class?: string;
    children: Snippet;
  } = $props();

  const classes = $derived(
    [
      'inline-flex items-center justify-center border-2 border-outline font-body font-bold tabular-nums',
      shape === 'pill' ? 'rounded-chip px-sm py-xs text-label-sm' : 'rounded-sticker px-sm py-xs text-label-lg',
      tone === 'surface' ? 'bg-container text-on-surface' : toneSurface[tone],
      klass,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<span class={classes}>
  {@render children()}
</span>
