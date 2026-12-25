<script lang="ts">
  import { onMount } from 'svelte';
  import BottomNav from './navigation/BottomNav.svelte';
  import KitPage from '../dev/KitPage.svelte';
  import TransactionSheet from '../features/transaksi/TransactionSheet.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import LoadingState from '../components/ui/LoadingState.svelte';
  import Toast from '../components/ui/Toast.svelte';
  import { app } from '../store/app-state.svelte';
  import type { TransactionInputKind, TransactionUpdateInput } from '../services/api';
  import {
    isNavRoute,
    parseCatatDeepLink,
    parseNominalDeepLink,
    parseRoute,
    parseWalletDeepLink,
    parseWalletFilter,
    type AppRoute,
  } from './navigation/routes';
  import { applyTheme, systemPrefersDark } from './theme/theme';
  import Beranda from '../features/beranda/Beranda.svelte';
  import Dompet from '../features/dompet/Dompet.svelte';
  import Kategori from '../features/kategori/Kategori.svelte';
  import Lainnya from '../features/lainnya/Lainnya.svelte';
  import Onboarding from '../features/onboarding/Onboarding.svelte';
  import Pengaturan from '../features/pengaturan/Pengaturan.svelte';
  import Rekap from '../features/rekap/Rekap.svelte';
  import Riwayat from '../features/riwayat/Riwayat.svelte';
  import WidgetPreview from '../features/widget/WidgetPreview.svelte';

  let route = $state<AppRoute>(
    parseRoute(typeof window !== 'undefined' ? window.location.hash : ''),
  );
  type CatatDeepLink = {
    kind: TransactionInputKind;
    amount: number | null;
    wallet_id: string | null;
  };

  /** Diisi saat deep link hash membawa ?catat=...&nominal=...&wallet=... */
  let catatDeepLink = $state<CatatDeepLink | null>(null);
  /** Filter dompet awal untuk sub-halaman Riwayat Transaksi (#riwayat?wallet=...). */
  let historyWalletFilter = $state<string | null>(null);

  const activeNav = $derived(isNavRoute(route) ? route : null);

  async function handleSheetSave(input: TransactionUpdateInput) {
    const editing = app.editingTransaction;
    if (editing) {
      await app.updateTransaction(editing.id, input);
    } else {
      await app.saveTransaction(input);
    }
  }

  function handleSheetDelete() {
    const tx = app.editingTransaction;
    if (!tx) return;
    app.closeSheet();
    void app.deleteTransactionWithUndo(tx);
  }

  function syncRoute() {
    const rawHash = window.location.hash;
    const catat = parseCatatDeepLink(rawHash);
    if (catat) {
      catatDeepLink = {
        kind: catat,
        amount: parseNominalDeepLink(rawHash),
        wallet_id: parseWalletDeepLink(rawHash),
      };
    }
    route = parseRoute(rawHash);
    historyWalletFilter = route === 'riwayat' ? parseWalletFilter(rawHash) : null;
    const canonical =
      route === 'riwayat' && historyWalletFilter
        ? `#riwayat?wallet=${encodeURIComponent(historyWalletFilter)}`
        : `#${route}`;
    if (rawHash !== canonical) {
      history.replaceState(null, '', canonical);
    }
  }

  // Tombol widget membuka lembar Catat Transaksi tepat di tab yang diminta.
  $effect(() => {
    const pending = catatDeepLink;
    const boot = app.bootstrap;
    if (!pending || !boot || app.loading || !boot.settings.onboarded) return;
    catatDeepLink = null;
    app.openSheet(pending.kind, pending.amount, pending.wallet_id);
  });

  function handleOnboardingComplete() {
    history.replaceState(null, '', '#beranda');
    route = 'beranda';
  }

  let lastResumeRefresh = 0;
  function refreshAfterWidgetWrite() {
    if (!app.bootstrap || app.sheetOpen || app.loading) return;
    const now = Date.now();
    if (now - lastResumeRefresh < 400) return;
    lastResumeRefresh = now;
    void app.refresh();
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') refreshAfterWidgetWrite();
  }

  onMount(() => {
    syncRoute();
    void app.load();
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('sakku-resume', refreshAfterWidgetWrite);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('sakku-resume', refreshAfterWidgetWrite);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  });

  // Tema terang/gelap diterapkan ke <html> sesuai settings.theme.
  $effect(() => {
    const theme = app.theme;
    const prefersDark = systemPrefersDark();
    applyTheme(theme, document, prefersDark);

    if (theme !== 'System' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      applyTheme(theme, document, event.matches);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  });
</script>

{#if app.loading && !app.bootstrap}
  <div
    class="min-h-dvh w-full max-w-[390px] mx-auto bg-surface text-on-surface px-lg pb-lg"
    style="padding-top: calc(16px + max(var(--safe-top, 0px), env(safe-area-inset-top, 0px)))"
  >
    <LoadingState />
  </div>
{:else if app.error && !app.bootstrap}
  <div
    class="min-h-dvh w-full max-w-[390px] mx-auto bg-surface text-on-surface px-lg pb-lg"
    style="padding-top: calc(16px + max(var(--safe-top, 0px), env(safe-area-inset-top, 0px)))"
  >
    <ErrorState detail={app.error} onretry={() => void app.load()} />
  </div>
{:else if app.bootstrap && !app.bootstrap.settings.onboarded}
  <Onboarding oncomplete={handleOnboardingComplete} />
{:else if app.bootstrap}
  <div
    class="min-h-dvh w-full max-w-[390px] mx-auto bg-surface text-on-surface font-body safe-top {isNavRoute(
      route,
    )
      ? 'pb-nav'
      : 'pb-lg'}"
  >
    {#if route === 'komponen'}
      <KitPage />
    {:else if route === 'beranda'}
      <Beranda />
    {:else if route === 'dompet'}
      <Dompet />
    {:else if route === 'rekap'}
      <Rekap />
    {:else if route === 'lainnya'}
      <Lainnya />
    {:else if route === 'riwayat'}
      <Riwayat initialWalletId={historyWalletFilter} />
    {:else if route === 'kategori'}
      <Kategori />
    {:else if route === 'widget'}
      <WidgetPreview />
    {:else if route === 'pengaturan'}
      <Pengaturan />
    {/if}
  </div>

  {#if isNavRoute(route)}
    <BottomNav active={activeNav} onplus={() => app.openSheet('Expense')} />
  {/if}

  {#if app.sheetOpen}
    <TransactionSheet
      open={app.sheetOpen}
      initialKind={app.sheetKind}
      initialAmount={app.sheetAmount}
      initialWalletId={app.sheetWalletId}
      transaction={app.editingTransaction}
      wallets={app.bootstrap.wallets}
      categories={app.bootstrap.categories}
      lastWalletId={app.bootstrap.settings.last_wallet_id}
      onclose={() => app.closeSheet()}
      onsave={handleSheetSave}
      ondelete={app.editingTransaction ? handleSheetDelete : undefined}
    />
  {/if}
{/if}

{#if app.toast}
  <Toast
    message={app.toast.message}
    actionLabel={app.toast.actionLabel}
    duration={app.toast.duration}
    onaction={app.toast.onaction}
    ondismiss={() => app.dismissToast()}
  />
{/if}
