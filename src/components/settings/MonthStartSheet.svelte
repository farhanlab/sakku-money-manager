<script lang="ts">
  import { untrack } from 'svelte';
  import { errorMessage } from '../../lib/app-state.svelte';
  import AlertBanner from '../ui/AlertBanner.svelte';
  import Button from '../ui/Button.svelte';
  import Sheet from '../ui/Sheet.svelte';

  let {
    open = true,
    current,
    onclose,
    onsave,
  }: {
    open?: boolean;
    current: number;
    onclose: () => void;
    onsave: (day: number) => Promise<void>;
  } = $props();

  const days = Array.from({ length: 28 }, (_, index) => index + 1);

  let selected = $state(untrack(() => current));
  let error = $state<string | null>(null);
  let submitting = $state(false);

  async function handleSave() {
    if (submitting) return;
    if (selected === current) {
      onclose();
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave(selected);
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} title="Tanggal Awal Bulan" {onclose}>
  <p class="font-body text-body-md text-muted text-pretty">
    Periode bulanan dimulai dari tanggal ini. Cocokkan dengan tanggal gajian kamu.
  </p>

  <div class="grid grid-cols-4 gap-sm" role="group" aria-label="Pilih tanggal awal bulan">
    {#each days as day (day)}
      <button
        type="button"
        aria-pressed={selected === day}
        aria-label={`Tanggal ${day}`}
        onclick={() => {
          selected = day;
          error = null;
        }}
        class="min-h-[48px] rounded-card border-2 border-outline font-display text-title-md tabular-nums transition-colors {selected ===
        day
          ? 'bg-primary text-on-primary nb-shadow-sm'
          : 'bg-container text-on-surface hover:bg-surface'}"
      >
        {day}
      </button>
    {/each}
  </div>

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <Button variant="primary" size="lg" block disabled={submitting} onclick={handleSave}>
    {submitting ? 'Menyimpan...' : 'Simpan Tanggal'}
  </Button>
</Sheet>
