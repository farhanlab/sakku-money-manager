<script lang="ts">
  import type { PrivacyMode, TransactionView } from '../../../services/api';
  import { transactionTitle } from '../../../utils/transaction-display';
  import TransactionRow from '../../transaksi/TransactionRow.svelte';

  let {
    tx,
    privacy = 'Visible',
    tilt = '-rotate-[3deg]',
    onedit,
    ondelete,
  }: {
    tx: TransactionView;
    privacy?: PrivacyMode;
    tilt?: string;
    onedit: (tx: TransactionView) => void;
    ondelete: (tx: TransactionView) => void;
  } = $props();

  const DELETE_WIDTH = 88;

  let offset = $state(0);
  let dragging = $state(false);
  let moved = false;
  let startX = 0;
  let startY = 0;
  let startOffset = 0;

  const title = $derived(transactionTitle(tx));

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startY = event.clientY;
    startOffset = offset;
  }

  function onPointerMove(event: PointerEvent) {
    if (!dragging) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!moved) {
      // Gerakan vertikal = scroll halaman, bukan geser baris.
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        dragging = false;
        return;
      }
      if (Math.abs(dx) <= 6) return;
      moved = true;
      event.currentTarget instanceof HTMLElement &&
        event.currentTarget.setPointerCapture?.(event.pointerId);
    }

    offset = Math.max(-DELETE_WIDTH, Math.min(0, startOffset + dx));
  }

  function finishDrag(event: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    if (moved) {
      offset = offset < -DELETE_WIDTH / 2 ? -DELETE_WIDTH : 0;
      if (event.currentTarget instanceof HTMLElement && event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  function cancelDrag() {
    if (!dragging) return;
    dragging = false;
    offset = offset < -DELETE_WIDTH / 2 ? -DELETE_WIDTH : 0;
  }

  function handleOpen() {
    if (moved) {
      moved = false;
      return;
    }
    if (offset < 0) {
      offset = 0;
      return;
    }
    onedit(tx);
  }

  function handleDelete() {
    offset = 0;
    ondelete(tx);
  }
</script>

<div
  class="relative overflow-hidden rounded-card border-3 border-outline bg-expense nb-shadow-sm"
>
  <button
    type="button"
    aria-label={`Hapus transaksi ${title}`}
    tabindex={offset < 0 ? 0 : -1}
    aria-hidden={offset < 0 ? undefined : 'true'}
    class="absolute inset-y-0 right-0 w-[88px] bg-expense text-on-expense font-body text-label-lg font-bold flex items-center justify-center active:bg-expense/85"
    onclick={handleDelete}
  >
    Hapus
  </button>

  <button
    type="button"
    aria-label={`Ubah transaksi ${title}`}
    class="relative block w-full text-left touch-pan-y bg-container border-r-3 border-outline {dragging
      ? ''
      : 'transition-transform duration-150'}"
    style="transform: translateX({offset}px);"
    onclick={handleOpen}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={finishDrag}
    onpointercancel={cancelDrag}
  >
    <TransactionRow {tx} {privacy} {tilt} embedded />
  </button>
</div>
