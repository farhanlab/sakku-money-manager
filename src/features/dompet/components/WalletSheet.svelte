<script lang="ts">
  import { untrack } from 'svelte';
  import type { WalletInput, WalletWithBalance } from '../../../services/api';
  import { errorMessage } from '../../../store/app-state.svelte';
  import { groupDigits } from '../../../utils/format';
  import { WALLET_ICON_OPTIONS } from '../../../constants/icons';
  import { keypadToAmount, sanitizeDigits } from '../../../utils/keypad';
  import { TONE_LABELS, TONES, normalizeTone, toneBackground, type Tone } from '../../../utils/tone';
  import { WALLET_PRESETS, presetByName, type WalletPreset } from '../../../utils/wallet-presets';
  import WalletSticker from '../../../components/stickers/WalletSticker.svelte';
  import AlertBanner from '../../../components/ui/AlertBanner.svelte';
  import Button from '../../../components/ui/Button.svelte';
  import Chip from '../../../components/ui/Chip.svelte';
  import Icon from '../../../components/ui/Icon.svelte';
  import Sheet from '../../../components/ui/Sheet.svelte';
  import TextField from '../../../components/ui/TextField.svelte';

  let {
    open = true,
    mode = 'add',
    wallet = null,
    preset = null,
    onclose,
    onsave,
  }: {
    open?: boolean;
    mode?: 'add' | 'edit';
    wallet?: WalletWithBalance | null;
    preset?: WalletPreset | null;
    onclose: () => void;
    onsave: (input: WalletInput) => Promise<void>;
  } = $props();

  let name = $state(untrack(() => wallet?.name ?? preset?.name ?? ''));
  let icon = $state(untrack(() => wallet?.icon ?? preset?.icon ?? 'wallet'));
  let color = $state<Tone>(
    untrack(() => normalizeTone(wallet?.color ?? preset?.color ?? 'primary')),
  );
  let initialDigits = $state(
    untrack(() =>
      wallet && wallet.initial_balance >= 0 ? sanitizeDigits(String(wallet.initial_balance)) : '',
    ),
  );
  let error = $state<string | null>(null);
  let submitting = $state(false);

  const title = $derived(mode === 'edit' ? 'Ubah Dompet' : 'Tambah Dompet');
  const initialDisplay = $derived(initialDigits ? groupDigits(keypadToAmount(initialDigits)) : '');
  const matchedPreset = $derived(mode === 'add' ? (presetByName(name)?.name.toLowerCase() ?? null) : null);

  const presetOptions = $derived(
    WALLET_PRESETS.map((item) => ({
      ...item,
      selected: matchedPreset === item.name.toLowerCase(),
    })),
  );
  const iconOptions = $derived(
    WALLET_ICON_OPTIONS.map((option) => ({ ...option, selected: icon === option.icon })),
  );
  const colorOptions = $derived(
    TONES.map((tone) => ({ tone, label: TONE_LABELS[tone], selected: tone === color })),
  );

  function choosePreset(item: WalletPreset) {
    name = item.name;
    icon = item.icon;
    color = item.color;
    error = null;
  }

  async function handleSave() {
    if (submitting) return;
    if (!name.trim()) {
      error = 'Nama dompet wajib diisi.';
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave({
        name: name.trim(),
        initial_balance: keypadToAmount(initialDigits),
        icon,
        color,
      });
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} {title} {onclose}>
  {#if mode === 'add'}
    <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
      <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">Pilih cepat</legend>
      <div class="flex flex-wrap gap-sm">
        {#each presetOptions as item (item.name)}
          <Chip pressed={item.selected} onclick={() => choosePreset(item)}>{item.name}</Chip>
        {/each}
      </div>
    </fieldset>
  {/if}

  <TextField
    label="Nama dompet"
    placeholder="Contoh: DANA"
    maxlength={30}
    bind:value={name}
    oninput={() => (error = null)}
  />

  <TextField
    label="Saldo awal (boleh 0)"
    prefix="Rp"
    inputmode="numeric"
    placeholder="0"
    value={initialDisplay}
    hint={mode === 'edit'
      ? 'Mengubah saldo awal langsung mengubah saldo dan total.'
      : undefined}
    oninput={(event) => {
      initialDigits = sanitizeDigits((event.currentTarget as HTMLInputElement).value);
      error = null;
    }}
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
          class="min-h-[76px] rounded-card border-3 border-outline flex flex-col items-center justify-center gap-xs px-xs transition-colors {option.selected
            ? 'bg-primary text-on-primary nb-shadow-sm [--nb-sticker-plate:#111111]'
            : 'bg-container text-on-surface hover:bg-surface'}"
        >
          <WalletSticker icon={option.icon} />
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

  <Button variant="primary" size="lg" block disabled={submitting} onclick={handleSave}>
    {submitting ? 'Menyimpan...' : mode === 'add' ? '+ Tambah Dompet' : 'Simpan Perubahan'}
  </Button>
</Sheet>
