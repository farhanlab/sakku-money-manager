<script lang="ts">
  import SakkuLogo from '../stickers/SakkuLogo.svelte';
  import Button from './Button.svelte';

  let {
    title,
    description,
    actionLabel,
    onaction,
    class: klass = '',
  }: {
    title: string;
    description?: string;
    actionLabel?: string;
    onaction?: () => void;
    class?: string;
  } = $props();
</script>

<div
  class="bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col items-center justify-center text-center gap-lg {klass}"
>
  <div class="-rotate-[5deg]" aria-hidden="true">
    <SakkuLogo size={64} />
  </div>

  <div class="flex flex-col gap-xs">
    <h2 class="font-display text-headline-md text-on-surface text-balance">{title}</h2>
    {#if description}
      <p class="font-body text-body-md text-muted text-pretty">{description}</p>
    {/if}
  </div>

  {#if actionLabel}
    <Button variant="primary" block onclick={() => onaction?.()}>{actionLabel}</Button>
  {/if}
</div>
