<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import IconButton from './IconButton.svelte';

  let {
    open,
    title,
    onclose,
    children,
  }: {
    open: boolean;
    title: string;
    onclose: () => void;
    children: Snippet;
  } = $props();

  const uid = $props.id();
  const titleId = `sheet-title-${uid}`;

  let panel = $state<HTMLElement | null>(null);

  function getFocusable(): HTMLElement[] {
    if (!panel) return [];
    return Array.from(
      panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.getAttribute('aria-hidden') !== 'true');
  }

  $effect(() => {
    if (!open) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled || !panel) return;
      const target =
        panel.querySelector<HTMLElement>('[data-autofocus]') ?? getFocusable()[0] ?? panel;
      target.focus({ preventScroll: true });
    });

    return () => {
      cancelled = true;
      document.body.style.overflow = previousOverflow;
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  });

  function handleKeydown(event: KeyboardEvent) {
    if (!open) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      onclose();
      return;
    }

    if (event.key !== 'Tab') return;

    const items = getFocusable();
    if (items.length === 0) {
      event.preventDefault();
      panel?.focus();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !panel?.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !panel?.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-end justify-center">
    <button
      type="button"
      tabindex="-1"
      aria-label="Tutup lembar"
      class="absolute inset-0 bg-ink/60 animate-fade-in"
      onclick={onclose}
    ></button>

    <div
      bind:this={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
      class="relative z-10 w-full max-w-[390px] max-h-[calc(100dvh-12px)] overflow-y-auto overscroll-contain bg-surface text-on-surface border-t-3 border-x-3 border-outline rounded-t-sheet px-lg pt-lg pb-sheet flex flex-col gap-md animate-sheet-in"
    >
      <div class="w-12 h-1 bg-on-surface rounded-chip mx-auto shrink-0" aria-hidden="true"></div>

      <header class="flex items-center justify-between gap-md shrink-0">
        <h2 id={titleId} class="font-display text-headline-md text-on-surface">{title}</h2>
        <IconButton label="Tutup" shadow="sm" onclick={onclose}>
          <Icon name="close" size={20} />
        </IconButton>
      </header>

      {@render children()}
    </div>
  </div>
{/if}
