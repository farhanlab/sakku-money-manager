<script lang="ts">
  import type { Snippet } from 'svelte';
  import BackButton from './BackButton.svelte';

  let {
    title,
    backFallback = '#lainnya',
    backLabel = 'Kembali',
    actions,
  }: {
    title: string;
    backFallback?: string;
    backLabel?: string;
    actions?: Snippet;
  } = $props();
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex items-center gap-md">
  <BackButton fallback={backFallback} label={backLabel} />
  <h1 class="font-display text-headline-md text-on-surface flex-1 min-w-0 leading-tight break-words">
    {title}
  </h1>
  {#if actions}
    <div class="shrink-0 flex items-center gap-sm">{@render actions()}</div>
  {/if}
</header>
