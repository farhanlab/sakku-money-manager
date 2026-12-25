<script lang="ts">
  import { untrack } from 'svelte';

  let {
    message,
    actionLabel,
    duration = 5,
    onaction,
    ondismiss,
  }: {
    message: string;
    /** Jika diisi, tombol aksi tampil dengan hitungan mundur, mis. "Urungkan (5)". */
    actionLabel?: string;
    duration?: number;
    onaction?: () => void;
    ondismiss?: () => void;
  } = $props();

  let remaining = $state(untrack(() => Math.max(1, Math.ceil(duration))));
  let timer: ReturnType<typeof setInterval> | undefined;

  function stopTimer() {
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  }

  $effect(() => {
    // Pesan baru memulai ulang hitungan mundur.
    void message;
    void actionLabel;
    const totalSeconds = Math.max(1, duration);
    remaining = Math.ceil(totalSeconds);
    const startedAt = Date.now();
    timer = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, Math.ceil(totalSeconds - elapsed));
      remaining = left;
      if (left <= 0) {
        stopTimer();
        ondismiss?.();
      }
    }, 250);

    return stopTimer;
  });

  function handleAction() {
    stopTimer();
    onaction?.();
  }
</script>

<div
  role="status"
  aria-live="polite"
  aria-atomic="true"
  class="fixed toast-above-nav left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[358px] bg-ink text-on-ink border-3 border-outline rounded-card nb-shadow flex items-center justify-between gap-md py-sm {actionLabel
    ? 'pl-lg pr-sm'
    : 'px-lg'}"
>
  <span class="font-body text-label-lg font-bold text-on-ink min-w-0">{message}</span>
  {#if actionLabel}
    <button
      type="button"
      onclick={handleAction}
      class="min-h-[48px] px-md shrink-0 bg-primary text-on-primary border-2 border-outline rounded-sticker font-body font-bold text-label-lg whitespace-nowrap nb-press-sm"
    >
      {actionLabel} ({remaining})
    </button>
  {/if}
</div>
