<script lang="ts">
  import { untrack } from 'svelte';
  import {
    api,
    type Category,
    type CategoryDeletionInfo,
    type CategoryInput,
    type CategoryKind,
  } from '../../../services/api';
  import { errorMessage } from '../../../store/app-state.svelte';
  import { CATEGORY_ICON_OPTIONS } from '../../../constants/icons';
  import { TONE_LABELS, TONES, normalizeTone, toneBackground, type Tone } from '../../../utils/tone';
  import CategoryGlyph from '../../../components/stickers/CategoryGlyph.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Icon from '../../../components/ui/Icon.svelte';
  import SegmentedTabs from '../../../components/ui/SegmentedTabs.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';
  import TextField from '../../../components/ui/TextField.svelte';

  let {
    open = true,
    mode = 'add',
    category = null,
    initialKind = 'Expense',
    onclose,
    onsave,
    ondelete,
  }: {
    open?: boolean;
    mode?: 'add' | 'edit';
    category?: Category | null;
    initialKind?: CategoryKind;
    onclose: () => void;
    onsave: (input: CategoryInput) => Promise<void>;
    ondelete?: (category: Category) => Promise<void>;
  } = $props();

  const kindTabs = [
    { value: 'Expense', label: 'Pengeluaran', tone: 'expense' as const },
    { value: 'Income', label: 'Pemasukan', tone: 'income' as const },
  ];

  function initialIcon(): string {
    const icon = category?.icon ?? 'more';
    return CATEGORY_ICON_OPTIONS.some((option) => option.icon === icon) ? icon : 'more';
  }

  let name = $state(untrack(() => category?.name ?? ''));
  let kind = $state<CategoryKind>(untrack(() => category?.kind ?? initialKind));
  let icon = $state(untrack(initialIcon));
  let color = $state<Tone>(untrack(() => normalizeTone(category?.color ?? 'primary')));
  let error = $state<string | null>(null);
  let submitting = $state(false);

  let confirmingDelete = $state(false);
  let deleteInfo = $state<CategoryDeletionInfo | null>(null);
  let deleting = $state(false);

  const title = $derived(mode === 'edit' ? 'Ubah Kategori' : 'Tambah Kategori');
  const iconOptions = $derived(
    CATEGORY_ICON_OPTIONS.map((option) => ({ ...option, selected: option.icon === icon })),
  );
  const colorOptions = $derived(
    TONES.map((tone) => ({ tone, label: TONE_LABELS[tone], selected: tone === color })),
  );

  function setKind(next: string) {
    kind = next === 'Income' ? 'Income' : 'Expense';
    error = null;
  }

  async function handleSave() {
    if (submitting) return;
    if (!name.trim()) {
      error = 'Nama kategori wajib diisi.';
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave({ name: name.trim(), kind, icon, color });
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }

  async function startDelete() {
    if (!category || !ondelete) return;
    error = null;
    try {
      deleteInfo = await api.getCategoryDeletionInfo(category.id);
      confirmingDelete = true;
    } catch (err) {
      error = errorMessage(err);
    }
  }

  async function handleConfirmDelete() {
    if (!category || !ondelete || deleting) return;
    error = null;
    deleting = true;
    try {
      await ondelete(category);
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      deleting = false;
    }
  }
</script>

<Sheet {open} {title} {onclose}>
  {#if mode === 'add'}
    <SegmentedTabs tabs={kindTabs} value={kind} ariaLabel="Jenis kategori" onchange={setKind} />
  {:else if category}
    <p class="font-body text-label-sm text-semibold text-muted">
      Jenis kategori: {category.kind === 'Income' ? 'Pemasukan' : 'Pengeluaran'}
    </p>
  {/if}

  <TextField
    label="Nama kategori"
    placeholder="Contoh: Kopi"
    maxlength={30}
    bind:value={name}
    oninput={() => (error = null)}
  />

  <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
    <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">Ikon</legend>
    <div class="grid grid-cols-4 gap-sm">
      {#each iconOptions as option (option.icon)}
        <button
          type="button"
          aria-pressed={option.selected}
          aria-label={`Ikon ${option.label}`}
          onclick={() => {
            icon = option.icon;
            error = null;
          }}
          class="min-h-[72px] rounded-card border-3 border-outline flex flex-col items-center justify-center gap-xs px-xs transition-colors {option.selected
            ? 'bg-primary text-on-primary nb-shadow-sm'
            : 'bg-container text-on-surface hover:bg-surface'}"
        >
          <CategoryGlyph icon={option.icon} size={30} />
          <span class="font-body text-label-sm font-semibold leading-none">{option.label}</span>
        </button>
      {/each}
    </div>
  </fieldset>

  <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
    <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">Warna kartu</legend>
    <div class="flex items-center gap-sm flex-wrap">
      {#each colorOptions as option (option.tone)}
        <button
          type="button"
          aria-pressed={option.selected}
          aria-label={`Warna ${option.label}`}
          onclick={() => {
            color = option.tone;
            error = null;
          }}
          class="min-w-[48px] min-h-[48px] rounded-chip border-3 border-outline inline-flex items-center justify-center {toneBackground[
            option.tone
          ]} {option.selected ? 'nb-shadow-sm' : ''}"
        >
          <Icon
            name="check"
            size={20}
            strokeWidth={3}
            class={option.selected ? 'text-ink' : 'opacity-0'}
          />
        </button>
      {/each}
      <span class="font-body text-label-sm font-semibold text-on-surface ml-xs">
        {TONE_LABELS[color]}
      </span>
    </div>
  </fieldset>

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <Button variant="primary" size="lg" block disabled={submitting || deleting} onclick={handleSave}>
    {submitting ? 'Menyimpan...' : mode === 'add' ? '+ Tambah Kategori' : 'Simpan Perubahan'}
  </Button>

  {#if mode === 'edit' && category && ondelete}
    {#if confirmingDelete && deleteInfo}
      <div
        class="bg-expense/20 border-2 border-expense rounded-card p-md flex flex-col gap-sm"
        role="group"
        aria-label="Konfirmasi hapus kategori"
      >
        <p class="font-body text-body-md text-on-surface text-pretty">
          {#if deleteInfo.will_archive}
            Kategori {deleteInfo.category_name} sudah dipakai di {deleteInfo.transaction_count} transaksi.
            Kategori disembunyikan dari pilihan, tapi riwayatnya tetap tersimpan.
          {:else}
            Kategori {deleteInfo.category_name} belum dipakai di transaksi. Kategori akan dihapus
            permanen.
          {/if}
        </p>
        <Button variant="danger" block disabled={deleting} onclick={handleConfirmDelete}>
          {deleting ? 'Menghapus...' : 'Ya, Hapus Kategori'}
        </Button>
        <Button
          variant="secondary"
          block
          disabled={deleting}
          onclick={() => {
            confirmingDelete = false;
            deleteInfo = null;
          }}
        >
          Batal
        </Button>
      </div>
    {:else}
      <Button variant="danger" size="md" block disabled={submitting || deleting} onclick={startDelete}>
        <Icon name="trash" size={18} />
        Hapus Kategori
      </Button>
    {/if}
  {/if}
</Sheet>
