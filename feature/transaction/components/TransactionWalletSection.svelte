<script lang="ts">
  import type { TransactionKind, WalletWithBalance } from '../../../core/data/api';
  import Chip from '../../../core/ui/Chip.svelte';

  let {
    kind,
    wallets,
    walletId,
    toWalletId,
    onselectwallet,
    onselecttowallet,
  }: {
    kind: TransactionKind;
    wallets: WalletWithBalance[];
    walletId: string;
    toWalletId: string | null;
    onselectwallet: (id: string) => void;
    onselecttowallet: (id: string) => void;
  } = $props();

  const sourceLabel = $derived(
    kind === 'Income' ? 'Ke dompet:' : kind === 'Adjustment' ? 'Dompet:' : 'Dari dompet:',
  );
  const sourceAria = $derived(
    kind === 'Income' ? 'Ke dompet' : kind === 'Adjustment' ? 'Dompet' : 'Dari dompet',
  );
</script>

<div class="flex flex-col gap-sm">
  <div class="flex items-center gap-sm flex-wrap" role="group" aria-label={sourceAria}>
    <span class="font-body text-label-sm font-semibold text-muted">{sourceLabel}</span>
    {#each wallets as wallet (wallet.id)}
      <Chip size="sm" pressed={wallet.id === walletId} onclick={() => onselectwallet(wallet.id)}>
        {wallet.name}
      </Chip>
    {/each}
  </div>

  {#if kind === 'Transfer'}
    <div class="flex items-center gap-sm flex-wrap" role="group" aria-label="Ke dompet">
      <span class="font-body text-label-sm font-semibold text-muted">Ke dompet:</span>
      {#each wallets as wallet (wallet.id)}
        <Chip
          size="sm"
          pressed={wallet.id === toWalletId}
          disabled={wallet.id === walletId}
          onclick={() => onselecttowallet(wallet.id)}
        >
          {wallet.name}
        </Chip>
      {/each}
    </div>
  {/if}
</div>
