<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    variant = 'primary',
    size = 'md',
    block = false,
    href,
    type = 'button',
    disabled = false,
    onclick,
    class: klass = '',
    ariaLabel,
    children,
  }: {
    variant?: 'primary' | 'secondary' | 'danger' | 'income' | 'transfer';
    size?: 'sm' | 'md' | 'lg';
    block?: boolean;
    href?: string;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    class?: string;
    ariaLabel?: string;
    children: Snippet;
  } = $props();

  const variants: Record<string, string> = {
    primary: 'bg-primary text-on-primary',
    secondary: 'bg-container text-on-surface',
    danger: 'bg-expense text-on-expense',
    income: 'bg-income text-on-income',
    transfer: 'bg-transfer text-on-transfer',
  };

  const sizes: Record<string, string> = {
    sm: 'min-h-[48px] px-md text-label-sm',
    md: 'min-h-[48px] px-lg text-label-lg',
    lg: 'min-h-[56px] px-xl text-label-lg',
  };

  const disabledClasses = 'bg-surface text-muted shadow-none translate-x-[4px] translate-y-[4px]';

  const classes = $derived(
    [
      'inline-flex items-center justify-center gap-xs border-3 border-outline rounded-card font-body font-bold no-underline select-none',
      disabled
        ? disabledClasses
        : `${variants[variant] ?? variants.primary} ${
            size === 'sm' ? 'nb-shadow-sm nb-press-sm' : 'nb-shadow nb-press'
          }`,
      sizes[size] ?? sizes.md,
      block ? 'w-full' : '',
      klass,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

{#if href !== undefined}
  <a
    {href}
    class={classes}
    aria-label={ariaLabel}
    aria-disabled={disabled ? 'true' : undefined}
    tabindex={disabled ? -1 : undefined}
    {onclick}
  >
    {@render children()}
  </a>
{:else}
  <button {type} class={classes} {disabled} aria-label={ariaLabel} {onclick}>
    {@render children()}
  </button>
{/if}
