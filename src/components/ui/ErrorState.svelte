<script lang="ts">
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';

  let {
    title = 'Gagal memuat data',
    description = 'Data belum bisa dimuat. Coba lagi.',
    detail,
    retryLabel = 'Coba lagi',
    onretry,
    class: klass = '',
  }: {
    title?: string;
    description?: string;
    detail?: string;
    retryLabel?: string;
    onretry?: () => void;
    class?: string;
  } = $props();
</script>

<div
  role="alert"
  class="bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col items-center justify-center text-center gap-lg {klass}"
>
  <div
    class="w-14 h-14 -rotate-[4deg] bg-expense text-on-expense border-2 border-outline rounded-sticker flex items-center justify-center nb-shadow-sm"
    aria-hidden="true"
  >
    <Icon name="warning" size={28} />
  </div>

  <div class="flex flex-col gap-xs">
    <h2 class="font-display text-headline-md text-on-surface text-balance">{title}</h2>
    <p class="font-body text-body-md text-muted text-pretty">{description}</p>
    {#if detail}
      <p class="font-body text-label-sm text-on-surface break-words pt-xs">{detail}</p>
    {/if}
  </div>

  <Button variant="primary" block onclick={() => onretry?.()}>{retryLabel}</Button>
</div>
