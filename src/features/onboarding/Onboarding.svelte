<script lang="ts">
  import SakkuLogo from '../../components/stickers/SakkuLogo.svelte';
  import AlertBanner from '../../components/ui/AlertBanner.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Chip from '../../components/ui/Chip.svelte';
  import TextField from '../../components/ui/TextField.svelte';
  import { app, errorMessage } from '../../store/app-state.svelte';
  import { groupDigits } from '../../utils/format';
  import { keypadToAmount, sanitizeDigits } from '../../utils/keypad';
  import { WALLET_PRESETS } from '../../utils/wallet-presets';

  let { oncomplete }: { oncomplete: () => void } = $props();

  let nickname = $state('');
  let selectedName = $state('Cash');
  let initialDigits = $state('');
  let error = $state<string | null>(null);
  let submitting = $state(false);

  const selectedPreset = $derived(
    WALLET_PRESETS.find((preset) => preset.name === selectedName) ?? WALLET_PRESETS[0],
  );
  const initialAmount = $derived(keypadToAmount(initialDigits));
  const initialDisplay = $derived(initialDigits ? groupDigits(initialAmount) : '');

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (submitting) return;

    const name = nickname.trim();
    if (!name) {
      error = 'Nama panggilan wajib diisi.';
      return;
    }
    if (name.length > 40) {
      error = 'Nama panggilan maksimal 40 karakter.';
      return;
    }

    error = null;
    submitting = true;
    try {
      await app.completeOnboarding({
        nickname: name,
        wallet: {
          name: selectedPreset.name,
          initial_balance: initialAmount,
          icon: selectedPreset.icon,
          color: selectedPreset.color,
        },
      });
      oncomplete();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<form
  onsubmit={handleSubmit}
  class="min-h-dvh w-full max-w-[390px] mx-auto bg-surface text-on-surface px-lg flex flex-col justify-between gap-lg"
  style="padding-top: calc(16px + max(var(--safe-top, 0px), env(safe-area-inset-top, 0px))); padding-bottom: calc(16px + max(var(--safe-bottom, 0px), env(safe-area-inset-bottom, 0px)))"
>
  <header class="flex flex-col gap-lg">
    <div class="flex items-center gap-md">
      <span class="w-[52px] h-[52px] -rotate-[5deg] inline-flex items-center justify-center shrink-0">
        <SakkuLogo size={48} />
      </span>
      <span class="font-display text-headline-lg text-on-surface tracking-tight">Sakku</span>
    </div>

    <div class="flex flex-col gap-sm">
      <h1 class="font-display text-headline-lg text-on-surface text-balance">
        Uang kamu, cuma di HP kamu.
      </h1>
      <p class="font-body text-body-lg text-muted text-pretty">
        100% offline. Tanpa akun, tanpa server, tanpa internet.
      </p>
    </div>
  </header>

  <main class="flex-1 flex flex-col justify-center">
    <section
      class="bg-container text-on-surface border-3 border-outline rounded-card p-lg nb-shadow flex flex-col gap-lg"
    >
      <TextField
        label="Nama panggilan"
        placeholder="Contoh: Farhan"
        maxlength={40}
        bind:value={nickname}
        oninput={() => (error = null)}
      />

      <fieldset class="flex flex-col gap-sm border-0 p-0 m-0 min-w-0">
        <legend class="font-body text-label-lg font-bold text-on-surface p-0 mb-xs">
          Pilih dompet pertama
        </legend>
        <div class="flex flex-wrap gap-sm">
          {#each WALLET_PRESETS as preset (preset.name)}
            <Chip
              pressed={selectedName === preset.name}
              onclick={() => {
                selectedName = preset.name;
                error = null;
              }}
            >
              {preset.name}
            </Chip>
          {/each}
        </div>
        <p class="font-body text-label-sm text-muted">
          Bisa tambah atau ganti nama dompet nanti.
        </p>
      </fieldset>

      <TextField
        label="Saldo awal (boleh 0)"
        prefix="Rp"
        inputmode="numeric"
        placeholder="0"
        value={initialDisplay}
        oninput={(event) => {
          initialDigits = sanitizeDigits((event.currentTarget as HTMLInputElement).value);
          error = null;
        }}
      />

      {#if error}
        <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
      {/if}
    </section>
  </main>

  <footer>
    <Button variant="primary" size="lg" block type="submit" disabled={submitting}>
      {submitting ? 'Menyiapkan...' : 'Mulai Catat'}
    </Button>
  </footer>
</form>
