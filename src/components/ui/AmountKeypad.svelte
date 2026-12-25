<script lang="ts">
  import type { KeypadKey } from '../../utils/keypad';
  import Icon from './Icon.svelte';

  let {
    onkey,
    disabled = false,
    class: klass = '',
  }: {
    onkey: (key: KeypadKey) => void;
    disabled?: boolean;
    class?: string;
  } = $props();

  const digits: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  const base =
    'min-h-[52px] rounded-card border-3 border-outline font-display font-bold tabular-nums select-none inline-flex items-center justify-center disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted disabled:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px]';
</script>

<div class="grid grid-cols-3 gap-sm {klass}">
  {#each digits as key (key)}
    <button
      type="button"
      class="{base} text-headline-md bg-container text-on-surface nb-shadow-key nb-press-key"
      {disabled}
      onclick={() => onkey(key)}
    >
      {key}
    </button>
  {/each}

  <button
    type="button"
    class="{base} text-title-lg bg-primary text-on-primary nb-shadow-key nb-press-key"
    {disabled}
    onclick={() => onkey('000')}
  >
    000
  </button>

  <button
    type="button"
    class="{base} text-headline-md bg-container text-on-surface nb-shadow-key nb-press-key"
    {disabled}
    onclick={() => onkey('0')}
  >
    0
  </button>

  <button
    type="button"
    aria-label="Hapus angka"
    class="{base} text-headline-md bg-container text-on-surface nb-shadow-key nb-press-key"
    {disabled}
    onclick={() => onkey('backspace')}
  >
    <Icon name="backspace" size={22} />
  </button>
</div>
