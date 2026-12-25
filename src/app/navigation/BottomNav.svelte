<script lang="ts">
  import type { NavRoute } from './routes';
  import type { IconName } from '../../constants/icons';
  import Icon from '../../components/ui/Icon.svelte';

  let {
    active = null,
    onplus,
  }: {
    active?: NavRoute | null;
    onplus: () => void;
  } = $props();

  const leftItems: { route: NavRoute; label: string; icon: IconName }[] = [
    { route: 'beranda', label: 'Beranda', icon: 'home' },
    { route: 'dompet', label: 'Dompet', icon: 'wallet' },
  ];
  const rightItems: { route: NavRoute; label: string; icon: IconName }[] = [
    { route: 'rekap', label: 'Rekap', icon: 'pie' },
    { route: 'lainnya', label: 'Lainnya', icon: 'more' },
  ];

  const linkBase =
    'min-w-[48px] min-h-[48px] flex flex-col items-center justify-center gap-xs no-underline rounded-card transition-colors';
</script>

<nav
  aria-label="Navigasi utama"
  class="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[390px] bg-surface border-t-3 border-outline px-sm pt-sm pb-nav-bar flex items-center justify-around"
>
  {#each leftItems as item (item.route)}
    <a
      href="#{item.route}"
      class="{linkBase} {active === item.route ? '' : 'hover:bg-container'}"
      aria-current={active === item.route ? 'page' : undefined}
    >
      <span
        class={active === item.route
          ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
          : 'px-md py-xs inline-flex items-center text-on-surface'}
      >
        <Icon name={item.icon} size={active === item.route ? 18 : 20} />
      </span>
      <span
        class="font-body text-label-sm {active === item.route
          ? 'font-bold text-on-surface'
          : 'font-semibold text-muted'}"
      >
        {item.label}
      </span>
    </a>
  {/each}

  <button
    type="button"
    aria-label="Catat Transaksi"
    onclick={onplus}
    class="w-14 h-14 -mt-[28px] shrink-0 bg-primary text-on-primary border-3 border-outline rounded-full nb-shadow nb-press inline-flex items-center justify-center"
  >
    <Icon name="plus" size={26} strokeWidth={3} />
  </button>

  {#each rightItems as item (item.route)}
    <a
      href="#{item.route}"
      class="{linkBase} {active === item.route ? '' : 'hover:bg-container'}"
      aria-current={active === item.route ? 'page' : undefined}
    >
      <span
        class={active === item.route
          ? 'bg-primary text-on-primary border-2 border-outline rounded-chip px-md py-xs inline-flex items-center'
          : 'px-md py-xs inline-flex items-center text-on-surface'}
      >
        <Icon name={item.icon} size={active === item.route ? 18 : 20} />
      </span>
      <span
        class="font-body text-label-sm {active === item.route
          ? 'font-bold text-on-surface'
          : 'font-semibold text-muted'}"
      >
        {item.label}
      </span>
    </a>
  {/each}
</nav>
