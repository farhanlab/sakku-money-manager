<script lang="ts">
  import type { Snippet } from 'svelte';
  import SubpageHeader from './SubpageHeader.svelte';

  let {
    title,
    backFallback = '#lainnya',
    backLabel = 'Kembali',
    actions,
    children,
  }: {
    title: string;
    backFallback?: string;
    backLabel?: string;
    actions?: Snippet;
    children: Snippet;
  } = $props();
</script>

<SubpageHeader {title} {backFallback} {backLabel} {actions} />
<main class="px-lg flex flex-col gap-lg">
  {@render children()}
</main>
