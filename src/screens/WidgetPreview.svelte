<script lang="ts">
  import SubpageLayout from '../components/layout/SubpageLayout.svelte';
  import LoadingState from '../components/ui/LoadingState.svelte';
  import WidgetMedium from '../components/widget/WidgetMedium.svelte';
  import { app } from '../lib/app-state.svelte';
  import { WIDGET_HIDDEN_AMOUNT, formatRupiah } from '../lib/format';

  const boot = $derived(app.bootstrap);
  // Status privasi widget berdiri sendiri (default tersembunyi), tidak mengikuti mode saldo aplikasi.
  let widgetHidden = $state(true);

  const previewView = $derived.by(() => {
    const summary = boot?.summary;
    if (!summary) return null;
    const hidden = widgetHidden;
    const balance = summary.total_balance;
    return {
      hidden,
      negative: !hidden && balance < 0,
      balanceText: hidden ? WIDGET_HIDDEN_AMOUNT : formatRupiah(balance),
    };
  });

  function toggleWidgetPrivacy() {
    widgetHidden = !widgetHidden;
  }
</script>

<SubpageLayout title="Widget Homescreen Android" backFallback="#lainnya" backLabel="Kembali">
  <p class="font-body text-label-sm text-muted text-pretty">
    Pratinjau widget Sakku 4x2 wide di layar utama HP.
  </p>

  {#if !previewView}
    <LoadingState label="Menyiapkan snapshot widget..." />
  {:else}
    <section class="flex flex-col gap-md" aria-labelledby="widget-4x2">
      <h2 id="widget-4x2" class="font-display text-title-md text-on-surface">Widget 4x2 Wide</h2>
      <WidgetMedium
        balanceText={previewView.balanceText}
        hidden={previewView.hidden}
        negative={previewView.negative}
        ontoggle={toggleWidgetPrivacy}
      />
    </section>

    <p class="font-body text-label-sm text-muted max-w-[350px] text-pretty">
      Widget 4x2 wide ultra-minimal: kartu kuning Total Saldo di atas (ketuk untuk
      menyembunyikan/menampilkan saldo khusus widget) dan tombol - Pengeluaran / + Pemasukan di
      bawah yang membuka popup native. Tema mengikuti pengaturan aplikasi; privasi widget
      tersimpan terpisah di widget.
    </p>
  {/if}
</SubpageLayout>
