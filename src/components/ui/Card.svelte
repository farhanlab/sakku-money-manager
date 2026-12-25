<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toneSurface, type Tone } from '../../utils/tone';

  let {
    tone = 'surface',
    shadow = 'md',
    padding = 'lg',
    class: klass = '',
    children,
  }: {
    tone?: 'surface' | Tone;
    shadow?: 'none' | 'sm' | 'md';
    padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    class?: string;
    children: Snippet;
  } = $props();

  const paddings: Record<string, string> = {
    none: '',
    sm: 'p-sm',
    md: 'p-md',
    lg: 'p-lg',
    xl: 'p-xl',
    '2xl': 'p-2xl',
  };

  const shadows: Record<string, string> = {
    none: '',
    sm: 'nb-shadow-sm',
    md: 'nb-shadow',
  };

  const toneClass = $derived(
    tone === 'surface' ? 'bg-container text-on-surface' : toneSurface[tone],
  );

  const classes = $derived(
    [
      'border-3 border-outline rounded-card',
      toneClass,
      paddings[padding],
      shadows[shadow],
      klass,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<div class={classes}>
  {@render children()}
</div>
