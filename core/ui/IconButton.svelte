<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    label,
    variant = 'secondary',
    shadow = 'md',
    disabled = false,
    onclick,
    type = 'button',
    class: klass = '',
    children,
  }: {
    /** Wajib: tombol ikon tidak punya teks yang terlihat. */
    label: string;
    variant?: 'secondary' | 'primary' | 'danger' | 'transfer';
    shadow?: 'md' | 'sm' | 'none';
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    type?: 'button' | 'submit' | 'reset';
    class?: string;
    children: Snippet;
  } = $props();

  const variants: Record<string, string> = {
    secondary: 'bg-container text-on-surface',
    primary: 'bg-primary text-on-primary',
    danger: 'bg-expense text-on-expense',
    transfer: 'bg-transfer text-on-transfer',
  };

  const shadowClass: Record<string, string> = {
    md: 'nb-shadow nb-press',
    sm: 'nb-shadow-sm nb-press-sm',
    none: 'active:translate-y-[2px]',
  };

  const classes = $derived(
    [
      'w-12 h-12 shrink-0 inline-flex items-center justify-center border-3 border-outline rounded-card transition-transform',
      disabled
        ? 'bg-surface text-muted shadow-none translate-x-[2px] translate-y-[2px] cursor-not-allowed'
        : `${variants[variant] ?? variants.secondary} ${shadowClass[shadow]}`,
      klass,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<button {type} class={classes} {disabled} aria-label={label} {onclick}>
  {@render children()}
</button>
