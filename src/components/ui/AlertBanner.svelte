<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { IconName } from '../../constants/icons';
  import Icon from './Icon.svelte';

  let {
    tone = 'warning',
    icon,
    class: klass = '',
    children,
  }: {
    tone?: 'warning' | 'danger' | 'info' | 'primary' | 'surface';
    icon?: IconName;
    class?: string;
    children: Snippet;
  } = $props();

  const toneClasses: Record<string, string> = {
    warning: 'bg-expense/20 border-expense text-on-surface',
    danger: 'bg-expense border-outline text-on-expense',
    info: 'bg-transfer border-outline text-on-transfer',
    primary: 'bg-primary border-outline text-on-primary',
    surface: 'bg-container border-outline text-on-surface',
  };

  const iconName = $derived<IconName | undefined>(
    icon ??
      (tone === 'warning' || tone === 'danger'
        ? 'warning'
        : tone === 'info' || tone === 'primary'
          ? 'info'
          : undefined),
  );
</script>

<div
  role={tone === 'warning' || tone === 'danger' ? 'alert' : 'status'}
  class="rounded-card border-2 px-md py-sm flex items-center gap-sm {toneClasses[tone] ?? toneClasses.warning} {klass}"
>
  {#if iconName}
    <span class="shrink-0 inline-flex"><Icon name={iconName} size={18} /></span>
  {/if}
  <div class="font-body text-label-sm font-semibold leading-snug min-w-0">
    {@render children()}
  </div>
</div>
