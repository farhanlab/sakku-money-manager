<script lang="ts">
  import SunglassesSticker from '../../components/stickers/SunglassesSticker.svelte';

  let {
    balanceText,
    hidden = false,
    negative = false,
    ontoggle,
    pengeluaranHref = '#beranda?catat=pengeluaran',
    pemasukanHref = '#beranda?catat=pemasukan',
  }: {
    balanceText: string;
    hidden?: boolean;
    negative?: boolean;
    ontoggle?: () => void;
    pengeluaranHref?: string;
    pemasukanHref?: string;
  } = $props();

  const balanceClass = $derived(
    hidden ? 'text-[26px]' : balanceText.length > 13 ? 'text-[26px]' : 'text-[30px]',
  );
</script>

<!-- Pratinjau widget 4x2 wide 356x154dp (shadow 4px di luar, clearance kanan/bawah 4px) -->
<div class="w-full max-w-[356px] pr-xs pb-xs">
  <div
    class="w-full h-[154px] bg-surface text-on-surface border-3 border-outline rounded-[16px] p-md nb-shadow flex flex-col gap-[10px]"
  >
    <!-- Hero Total Saldo: solid kuning tanpa grid, ketuk untuk toggle privasi widget -->
    <button
      type="button"
      onclick={ontoggle}
      aria-label={hidden ? 'Tampilkan saldo widget' : 'Sembunyikan saldo widget'}
      class="flex-1 min-h-0 w-full shrink bg-primary text-on-primary border-3 border-outline rounded-[12px] nb-shadow-key flex flex-col items-center justify-center gap-[2px] cursor-pointer"
    >
      <span class="flex items-center justify-center gap-[4px]">
        <span class="font-body text-[11px] leading-none font-semibold text-on-primary">
          Total Saldo
        </span>
        {#if negative}
          <span
            class="inline-flex items-center justify-center bg-expense text-on-expense border-[1.5px] border-outline rounded-chip px-[6px] py-[1px] font-body text-[9px] leading-none font-semibold"
          >
            Minus
          </span>
        {/if}
      </span>
      <span class="flex items-center justify-center gap-[8px] max-w-full min-w-0 px-sm">
        <span
          class="font-display {balanceClass} font-bold leading-[1.08] tabular-nums whitespace-nowrap truncate text-on-primary"
        >
          {balanceText}
        </span>
        {#if hidden}
          <span class="shrink-0" aria-hidden="true">
            <SunglassesSticker width={26} />
          </span>
        {/if}
      </span>
    </button>

    <!-- Dua tombol aksi sejajar -->
    <div class="h-12 grid grid-cols-2 gap-[10px] shrink-0">
      <a
        href={pengeluaranHref}
        class="h-12 w-full bg-expense text-on-expense border-3 border-outline rounded-[12px] font-display text-[15px] font-bold nb-shadow-key inline-flex items-center justify-center no-underline whitespace-nowrap"
      >
        - Pengeluaran
      </a>
      <a
        href={pemasukanHref}
        class="h-12 w-full bg-income text-on-income border-3 border-outline rounded-[12px] font-display text-[15px] font-bold nb-shadow-key inline-flex items-center justify-center no-underline whitespace-nowrap"
      >
        + Pemasukan
      </a>
    </div>
  </div>
</div>
