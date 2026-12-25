<script lang="ts">
  let { label = 'Memuat data...' }: { label?: string } = $props();
</script>

<div
  role="status"
  aria-live="polite"
  class="bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col items-center justify-center gap-md text-center"
>
  <div class="flex items-end gap-xs h-8" aria-hidden="true">
    <span class="w-3 h-3 bg-primary border-2 border-outline rounded-sticker animate-bounce [animation-delay:0ms]"></span>
    <span class="w-3 h-5 bg-income border-2 border-outline rounded-sticker animate-bounce [animation-delay:120ms]"></span>
    <span class="w-3 h-4 bg-transfer border-2 border-outline rounded-sticker animate-bounce [animation-delay:240ms]"></span>
  </div>
  <p class="font-body text-body-md font-semibold text-on-surface">{label}</p>
</div>
