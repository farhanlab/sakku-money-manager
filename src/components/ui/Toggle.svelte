<script lang="ts">
  let {
    checked = false,
    label,
    disabled = false,
    onchange,
  }: {
    checked?: boolean;
    /** Nama aksesibel untuk switch; label visual ditulis di luar komponen. */
    label: string;
    disabled?: boolean;
    onchange?: (next: boolean) => void;
  } = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  {disabled}
  onclick={() => onchange?.(!checked)}
  class="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-chip disabled:cursor-not-allowed"
>
  <span
    class="w-[56px] h-[32px] rounded-chip border-3 border-outline flex items-center p-[3px] transition-colors {checked
      ? 'bg-primary'
      : 'bg-container'} {disabled ? 'opacity-60' : ''}"
  >
    <span
      class="w-[20px] h-[20px] rounded-full transition-transform duration-150 {checked
        ? 'bg-ink translate-x-[24px]'
        : 'bg-on-surface translate-x-0'}"
    ></span>
  </span>
</button>
