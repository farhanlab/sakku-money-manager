<script lang="ts">
  import { untrack } from 'svelte';
  import { errorMessage } from '../../lib/app-state.svelte';
  import AlertBanner from '../ui/AlertBanner.svelte';
  import Button from '../ui/Button.svelte';
  import Sheet from '../ui/Sheet.svelte';
  import TextField from '../ui/TextField.svelte';

  let {
    open = true,
    current,
    onclose,
    onsave,
  }: {
    open?: boolean;
    current: string;
    onclose: () => void;
    onsave: (nickname: string) => Promise<void>;
  } = $props();

  let nickname = $state(untrack(() => current));
  let error = $state<string | null>(null);
  let submitting = $state(false);

  async function handleSave() {
    if (submitting) return;
    const value = nickname.trim();
    if (!value) {
      error = 'Nama panggilan wajib diisi.';
      return;
    }
    if (value === current.trim()) {
      onclose();
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave(value);
      onclose();
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} title="Ubah Nama Panggilan" {onclose}>
  <TextField
    label="Nama panggilan"
    placeholder="Contoh: Farhan"
    maxlength={40}
    bind:value={nickname}
    oninput={() => (error = null)}
    onkeydown={(event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        void handleSave();
      }
    }}
  />

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <Button variant="primary" size="lg" block disabled={submitting} onclick={handleSave}>
    {submitting ? 'Menyimpan...' : 'Simpan Nama'}
  </Button>
</Sheet>
