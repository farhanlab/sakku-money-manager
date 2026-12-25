<script lang="ts">
  import type { NavRoute } from '../../lib/routes';
  import Icon from '../ui/Icon.svelte';

  let {
    active = null,
    onplus,
  }: {
    active?: NavRoute | null;
    onplus: () => void;
  } = $props();

  const items: { route: NavRoute; label: string }[] = [
    { route: 'beranda', label: 'Beranda' },
    { route: 'riwayat', label: 'Riwayat' },
    { route: 'dompet', label: 'Dompet' },
    { route: 'atur', label: 'Atur' },
  ];

  const linkBase =
    'min-w-[48px] min-h-[48px] flex flex-col items-center justify-center gap-xs no-underline rounded-card transition-colors';
</script>

<nav
  aria-label="Navigasi utama"
  class="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[390px] bg-surface border-t-3 border-outline px-lg pt-sm pb-nav-bar flex items-center justify-around"
>
  <a
    href="#beranda"
    class="{linkBase} {active === 'beranda' ? '' : 'hover:bg-container'}"
    aria-current={active === 'beranda' ? 'page' : undefined}
  >
    <span
      class={active === 'beranda'
        ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
        : 'px-md py-xs inline-flex items-center text-on-surface'}
    >
      <Icon name="home" size={active === 'beranda' ? 18 : 20} />
    </span>
    <span
      class="font-body text-label-sm {active === 'beranda'
        ? 'font-bold text-on-surface'
        : 'font-semibold text-muted'}"
    >
      Beranda
    </span>
  </a>

  <a
    href="#riwayat"
    class="{linkBase} {active === 'riwayat' ? '' : 'hover:bg-container'}"
    aria-current={active === 'riwayat' ? 'page' : undefined}
  >
    <span
      class={active === 'riwayat'
        ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
        : 'px-md py-xs inline-flex items-center text-on-surface'}
    >
      <Icon name="list" size={active === 'riwayat' ? 18 : 20} />
    </span>
    <span
      class="font-body text-label-sm {active === 'riwayat'
        ? 'font-bold text-on-surface'
        : 'font-semibold text-muted'}"
    >
      Riwayat
    </span>
  </a>

  <button
    type="button"
    aria-label="Catat Transaksi"
    onclick={onplus}
    class="w-14 h-14 -mt-[28px] shrink-0 bg-primary text-on-primary border-3 border-outline rounded-full nb-shadow nb-press inline-flex items-center justify-center"
  >
    <Icon name="plus" size={26} strokeWidth={3} />
  </button>

  <a
    href="#dompet"
    class="{linkBase} {active === 'dompet' ? '' : 'hover:bg-container'}"
    aria-current={active === 'dompet' ? 'page' : undefined}
  >
    <span
      class={active === 'dompet'
        ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
        : 'px-md py-xs inline-flex items-center text-on-surface'}
    >
      <Icon name="wallet" size={active === 'dompet' ? 18 : 20} />
    </span>
    <span
      class="font-body text-label-sm {active === 'dompet'
        ? 'font-bold text-on-surface'
        : 'font-semibold text-muted'}"
    >
      Dompet
    </span>
  </a>

  <a
    href="#atur"
    class="{linkBase} {active === 'atur' ? '' : 'hover:bg-container'}"
    aria-current={active === 'atur' ? 'page' : undefined}
  >
    <span
      class={active === 'atur'
        ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
        : 'px-md py-xs inline-flex items-center text-on-surface'}
    >
      <Icon name="settings" size={active === 'atur' ? 18 : 20} />
    </span>
    <span
      class="font-body text-label-sm {active === 'atur'
        ? 'font-bold text-on-surface'
        : 'font-semibold text-muted'}"
    >
      Atur
    </span>
  </a>
</nav>
