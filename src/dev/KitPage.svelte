<script lang="ts">
  import { app } from '../store/app-state.svelte';
  import { CATEGORY_ICON_OPTIONS, WALLET_ICON_OPTIONS } from '../constants/icons';
  import type { Tone } from '../utils/tone';
  import CategorySticker from '../components/stickers/CategorySticker.svelte';
  import SakkuLogo from '../components/stickers/SakkuLogo.svelte';
  import SunglassesSticker from '../components/stickers/SunglassesSticker.svelte';
  import WalletSticker from '../components/stickers/WalletSticker.svelte';
  import Button from '../components/ui/Button.svelte';
  import Card from '../components/ui/Card.svelte';
  import Chip from '../components/ui/Chip.svelte';
  import EmptyState from '../components/ui/EmptyState.svelte';
  import ErrorState from '../components/ui/ErrorState.svelte';
  import Icon from '../components/ui/Icon.svelte';
  import IconButton from '../components/ui/IconButton.svelte';
  import MoneyText from '../components/ui/MoneyText.svelte';
  import SegmentedTabs from '../components/ui/SegmentedTabs.svelte';
  import TextField from '../components/ui/TextField.svelte';
  import Toggle from './Toggle.svelte';

  const boot = $derived(app.bootstrap);

  const filterOptions = ['Semua', 'Pengeluaran', 'Pemasukan', 'Transfer'] as const;
  const demoTabs = [
    { value: 'Expense', label: 'Pengeluaran', tone: 'expense' as const },
    { value: 'Income', label: 'Pemasukan', tone: 'income' as const },
    { value: 'Transfer', label: 'Transfer', tone: 'transfer' as const },
  ];

  const categoryToneMap: Record<string, Tone> = {
    food: 'primary',
    transport: 'income',
    drink: 'secondary',
    bill: 'transfer',
    shopping: 'expense',
    fun: 'primary',
    more: 'transfer',
    salary: 'income',
    allowance: 'primary',
    freelance: 'transfer',
    gift: 'secondary',
  };

  let selectedFilter = $state<string>('Semua');
  let demoTab = $state<string>('Expense');
  let stickerQuery = $state('');
  let nicknameDraft = $state('');
  let statePreview = $state<'none' | 'empty' | 'error'>('none');
  let deleting = $state(false);

  $effect(() => {
    nicknameDraft = boot?.settings.nickname ?? '';
  });

  const query = $derived(stickerQuery.trim().toLowerCase());
  const walletMatches = $derived(
    WALLET_ICON_OPTIONS.filter((option) => option.label.toLowerCase().includes(query)),
  );
  const categoryMatches = $derived(
    CATEGORY_ICON_OPTIONS.filter((option) => option.label.toLowerCase().includes(query)),
  );
  const hasMatches = $derived(walletMatches.length > 0 || categoryMatches.length > 0);
  const activeDemoTab = $derived(demoTabs.find((tab) => tab.value === demoTab)?.label ?? 'Pengeluaran');

  function categoryTone(icon: string): Tone {
    return categoryToneMap[icon] ?? 'primary';
  }

  async function commitNickname() {
    const next = nicknameDraft.trim();
    const previous = boot?.settings.nickname ?? '';
    if (!next) {
      nicknameDraft = previous;
      app.showToast('Nama panggilan tidak boleh kosong.');
      return;
    }
    if (next === previous) {
      nicknameDraft = next;
      return;
    }
    nicknameDraft = next;
    const ok = await app.setNickname(next);
    if (!ok) nicknameDraft = app.bootstrap?.settings.nickname ?? previous;
  }

  async function handleDeleteDemo() {
    if (deleting) return;
    deleting = true;
    try {
      await app.deleteLatestWithUndo();
    } finally {
      deleting = false;
    }
  }

  async function handleRetry() {
    statePreview = 'none';
    await app.load();
    if (!app.error) app.showToast('Data dimuat ulang.');
  }

  async function handleReset() {
    deleting = false;
    statePreview = 'none';
    await app.resetMock();
    nicknameDraft = app.bootstrap?.settings.nickname ?? '';
  }
</script>

<header class="px-lg pt-lg pb-lg min-h-[80px] flex flex-col gap-xs">
  <div class="flex items-center gap-sm">
    <span class="-rotate-[5deg] inline-flex shrink-0"><SakkuLogo size={36} /></span>
    <span class="font-display text-headline-md text-on-surface tracking-tight">Sakku</span>
  </div>
  <h1 class="font-display text-headline-lg text-on-surface">Kit Komponen M2</h1>
  <p class="font-body text-body-md text-muted text-pretty">
    Komponen dasar M2, tema, dan data contoh. Semua layar utama sudah memakai komponen ini.
  </p>
  <p class="font-body text-label-sm text-muted text-pretty">
    Ketuk tombol + di navigasi bawah untuk mencoba lembar Catat Transaksi dan keypad nominal.
  </p>
</header>

<main class="px-lg flex flex-col gap-lg">
  {#if boot}
    <!-- Total saldo & dua mode privasi -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-saldo">
      <h2 id="kit-saldo" class="font-display text-title-lg text-on-surface">Total &amp; privasi</h2>

      <button
        type="button"
        onclick={() => void app.togglePrivacy()}
        aria-label={app.privacy === 'Hidden' ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
        class="w-full text-left bg-primary text-on-primary border-3 border-outline rounded-card p-lg nb-shadow flex items-center justify-between gap-md nb-press-sm"
      >
        <span class="flex flex-col gap-xs min-w-0">
          <span class="font-body text-label-lg font-bold text-on-primary">Total Saldo</span>
          <MoneyText
            amount={boot.summary.total_balance}
            privacy={app.privacy}
            class="font-display text-display-lg-mobile font-bold text-on-primary"
          />
        </span>
        {#if app.privacy === 'Hidden'}
          <span class="shrink-0" aria-hidden="true">
            <SunglassesSticker width={56} />
          </span>
        {/if}
      </button>

      <p class="font-body text-label-sm text-muted text-pretty">
        Ketuk kartu saldo untuk berganti mode. Mode tersembunyi memakai "Rp ••••••" di saldo dan
        riwayat.
      </p>
    </section>

    <!-- Tombol -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-tombol">
      <h2 id="kit-tombol" class="font-display text-title-lg text-on-surface">Tombol</h2>
      <div class="flex flex-col gap-sm">
        <Button variant="primary" size="lg" block onclick={() => app.showToast('Tombol utama ditekan.')}>
          Simpan Transaksi
        </Button>
        <div class="grid grid-cols-2 gap-sm">
          <Button variant="secondary" onclick={() => app.showToast('Tombol sekunder ditekan.')}>
            Sekunder
          </Button>
          <Button variant="danger" onclick={() => app.showToast('Tombol hapus ditekan.')}>
            Hapus
          </Button>
        </div>
        <div class="flex items-center gap-sm flex-wrap">
          <IconButton label="Tambah" onclick={() => app.showToast('Tombol tambah ditekan.')}>
            <Icon name="plus" />
          </IconButton>
          <IconButton label="Cari" onclick={() => app.showToast('Tombol cari ditekan.')}>
            <Icon name="search" size={20} />
          </IconButton>
          <IconButton
            label="Hapus"
            variant="danger"
            onclick={() => app.showToast('Tombol hapus ditekan.')}
          >
            <Icon name="trash" size={20} />
          </IconButton>
          <Button variant="secondary" disabled>Nonaktif</Button>
        </div>
      </div>
    </section>

    <!-- Chip & tab -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-chip">
      <h2 id="kit-chip" class="font-display text-title-lg text-on-surface">Chip &amp; tab</h2>

      <div class="flex flex-col gap-xs">
        <SegmentedTabs
          tabs={demoTabs}
          value={demoTab}
          ariaLabel="Contoh tab jenis transaksi"
          onchange={(value) => (demoTab = value)}
        />
        <p class="font-body text-label-sm text-muted">
          Tab aktif: <span class="font-bold text-on-surface">{activeDemoTab}</span>
        </p>
      </div>

      <div
        class="flex gap-sm overflow-x-auto no-scrollbar -mx-lg px-lg py-xs"
        role="group"
        aria-label="Contoh filter"
      >
        {#each filterOptions as option (option)}
          <Chip pressed={selectedFilter === option} onclick={() => (selectedFilter = option)}>
            {option}
          </Chip>
        {/each}
      </div>
      <p class="font-body text-label-sm text-muted">
        Filter aktif: <span class="font-bold text-on-surface">{selectedFilter}</span>
      </p>
    </section>

    <!-- Input & toggle -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-input">
      <h2 id="kit-input" class="font-display text-title-lg text-on-surface">Input &amp; toggle</h2>
      <Card tone="surface" padding="lg" class="flex flex-col gap-md">
        <div class="flex items-center justify-between gap-md">
          <div class="flex flex-col min-w-0">
            <span class="font-body text-body-lg text-on-surface">Tema gelap</span>
            <span class="font-body text-label-sm text-muted">Token gelap aktif untuk seluruh layar.</span>
          </div>
          <Toggle
            checked={app.theme === 'Dark'}
            label="Tema gelap"
            onchange={(next) => void app.setTheme(next ? 'Dark' : 'Light')}
          />
        </div>

        <div class="border-t-2 border-outline pt-md flex flex-col gap-xs">
          <TextField
            label="Nama panggilan"
            placeholder="Contoh: Farhan"
            maxlength={40}
            bind:value={nicknameDraft}
            onkeydown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                (event.currentTarget as HTMLInputElement).blur();
              }
            }}
            onblur={() => void commitNickname()}
          />
          <p class="font-body text-label-sm text-muted">
            Tekan Enter atau pindah fokus untuk menyimpan lewat mock API.
          </p>
        </div>
      </Card>
    </section>

    <!-- Ikon stiker -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-stiker">
      <h2 id="kit-stiker" class="font-display text-title-lg text-on-surface">Ikon stiker</h2>

      <TextField
        label="Cari stiker"
        type="search"
        inputmode="search"
        placeholder="Cari stiker (mis. makan, bank)"
        bind:value={stickerQuery}
      >
        {#snippet icon()}
          <Icon name="search" size={20} />
        {/snippet}
      </TextField>

      {#if hasMatches}
        {#if walletMatches.length > 0}
          <h3 class="font-display text-title-md text-on-surface pt-xs">Dompet</h3>
          <div class="grid grid-cols-4 gap-sm">
            {#each walletMatches as option, index (option.icon)}
              <div class="flex flex-col items-center gap-xs text-center">
                <div
                  class="w-12 h-12 rounded-sticker border-2 border-outline bg-container flex items-center justify-center {index %
                    2 ===
                    0
                    ? 'rotate-[4deg]'
                    : '-rotate-[4deg]'}"
                >
                  <WalletSticker icon={option.icon} />
                </div>
                <span class="font-body text-label-sm font-semibold text-on-surface">{option.label}</span>
              </div>
            {/each}
          </div>
        {/if}

        {#if categoryMatches.length > 0}
          <h3 class="font-display text-title-md text-on-surface pt-xs">Kategori</h3>
          <div class="grid grid-cols-4 gap-sm gap-y-md">
            {#each categoryMatches as option, index (option.icon)}
              <div class="flex flex-col items-center gap-xs text-center">
                <CategorySticker
                  icon={option.icon}
                  color={categoryTone(option.icon)}
                  class={index % 2 === 0 ? '-rotate-[3deg]' : 'rotate-[3deg]'}
                />
                <span class="font-body text-label-sm font-semibold text-on-surface leading-tight">
                  {option.label}
                </span>
              </div>
            {/each}
          </div>
        {/if}
      {:else}
        <p
          role="status"
          class="font-body text-body-md text-muted bg-container border-2 border-dashed border-outline rounded-card px-md py-md text-center"
        >
          Stiker "{stickerQuery.trim()}" belum ada. Coba kata lain.
        </p>
      {/if}
    </section>

    <!-- State kosong, galat, toast urungkan -->
    <section class="flex flex-col gap-sm" aria-labelledby="kit-state">
      <h2 id="kit-state" class="font-display text-title-lg text-on-surface">State &amp; toast</h2>

      <div class="flex flex-wrap gap-sm" role="group" aria-label="Pratinjau state">
        <Chip
          pressed={statePreview === 'empty'}
          onclick={() => (statePreview = statePreview === 'empty' ? 'none' : 'empty')}
        >
          State kosong
        </Chip>
        <Chip
          pressed={statePreview === 'error'}
          onclick={() => (statePreview = statePreview === 'error' ? 'none' : 'error')}
        >
          State galat
        </Chip>
      </div>

      {#if statePreview === 'empty'}
        <EmptyState
          title="Belum ada transaksi. Masih suci."
          description="Ketuk + buat catat pengeluaran, pemasukan, atau transfer pertama kamu."
          actionLabel="Catat Sekarang"
          onaction={() => app.openSheet('Expense')}
        />
      {:else if statePreview === 'error'}
        <ErrorState description="Data belum bisa dimuat. Coba lagi." onretry={handleRetry} />
      {/if}

      <Card tone="surface" padding="md" shadow="sm" class="flex flex-col gap-sm">
        <p class="font-body text-body-md text-on-surface text-pretty">
          Coba toast Urungkan: transaksi terakhir dihapus lewat mock API, lalu punya 5 detik untuk
          dikembalikan.
        </p>
        <Button
          variant="danger"
          size="sm"
          block
          disabled={deleting || boot.recent_transactions.length === 0}
          onclick={() => void handleDeleteDemo()}
        >
          {deleting ? 'Menghapus...' : 'Hapus transaksi terakhir'}
        </Button>
      </Card>

      <Button variant="secondary" block href="#widget">Buka Pratinjau Widget Homescreen</Button>

      <div class="flex flex-col gap-xs">
        <button
          type="button"
          onclick={() => void app.startOnboardingPreview()}
          class="self-start min-h-[48px] inline-flex items-center font-body text-label-lg font-bold text-on-surface underline decoration-2 underline-offset-4"
        >
          Coba onboarding dari awal
        </button>
        <p class="font-body text-label-sm text-muted text-pretty">
          Mengosongkan data contoh lalu membuka layar sambutan seperti instalasi baru.
        </p>
        <button
          type="button"
          onclick={() => void handleReset()}
          class="self-start min-h-[48px] inline-flex items-center font-body text-label-lg font-bold text-on-surface underline decoration-2 underline-offset-4"
        >
          Reset data contoh
        </button>
        <p class="font-body text-label-sm text-muted text-pretty">
          Data mock disimpan di perangkat ini agar tema, mode saldo, dan transaksi bertahan saat
          halaman dimuat ulang.
        </p>
      </div>
    </section>
  {/if}
</main>
