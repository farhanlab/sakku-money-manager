<script lang="ts">
  import { untrack } from 'svelte';
  import {
    api,
    type Category,
    type OverdraftCheck,
    type TransactionInputKind,
    type TransactionKind,
    type TransactionUpdateInput,
    type TransactionView,
    type WalletWithBalance,
  } from '../../services/api';
  import { errorMessage } from '../../store/app-state.svelte';
  import { formatRupiah } from '../../utils/format';
  import { keypadToAmount, pressKeypadKey, sanitizeDigits, type KeypadKey } from '../../utils/keypad';
  import CategorySticker from '../../components/stickers/CategorySticker.svelte';
  import AlertBanner from '../../components/ui/AlertBanner.svelte';
  import AmountKeypad from '../../components/ui/AmountKeypad.svelte';
  import Button from '../../components/ui/Button.svelte';
  import Chip from '../../components/ui/Chip.svelte';
  import Icon from '../../components/ui/Icon.svelte';
  import Sheet from '../../components/ui/Sheet.svelte';
  import TransactionAmountHeader from './TransactionAmountHeader.svelte';
  import TransactionWalletSection from './TransactionWalletSection.svelte';
  import TextField from '../../components/ui/TextField.svelte';

  let {
    open = true,
    initialKind = 'Expense',
    initialAmount = null,
    initialWalletId = null,
    transaction = null,
    wallets,
    categories,
    lastWalletId = null,
    onclose,
    onsave,
    ondelete,
  }: {
    open?: boolean;
    initialKind?: TransactionInputKind;
    /** Nominal preset (mis. dari widget) yang langsung diisi ke keypad. */
    initialAmount?: number | null;
    /** Dompet pilihan dari widget ("Dari:"). */
    initialWalletId?: string | null;
    /** Terisi saat mengubah transaksi lama. */
    transaction?: TransactionView | null;
    wallets: WalletWithBalance[];
    categories: Category[];
    lastWalletId?: string | null;
    onclose: () => void;
    onsave: (input: TransactionUpdateInput) => Promise<void>;
    ondelete?: () => void;
  } = $props();

  const tabs = [
    { value: 'Expense', label: 'Pengeluaran', tone: 'expense' as const },
    { value: 'Income', label: 'Pemasukan', tone: 'income' as const },
    { value: 'Transfer', label: 'Transfer', tone: 'transfer' as const },
  ];

  const adjustmentTabs = [
    { value: 'subtract', label: 'Kurangi', tone: 'expense' as const },
    { value: 'add', label: 'Tambah', tone: 'income' as const },
  ];

  function pickInitialWallet(): string {
    if (initialWalletId) {
      const chosen = wallets.find((w) => w.id === initialWalletId);
      if (chosen) return chosen.id;
    }
    const last = lastWalletId ? wallets.find((w) => w.id === lastWalletId) : undefined;
    return (last ?? wallets[0])?.id ?? '';
  }

  function pickTarget(fromId: string): string | null {
    return wallets.find((w) => w.id !== fromId)?.id ?? null;
  }

  function firstCategoryId(kind: TransactionInputKind | TransactionKind): string | null {
    if (kind === 'Transfer' || kind === 'Adjustment') return null;
    return categories.find((c) => c.kind === kind)?.id ?? null;
  }

  function initialCategoryId(): string | null {
    if (!transaction) return untrack(() => firstCategoryId(initialKind));
    if (transaction.kind === 'Income' || transaction.kind === 'Expense') {
      const match = categories.find(
        (c) => c.id === transaction.category_id && c.kind === transaction.kind,
      );
      return match?.id ?? untrack(() => firstCategoryId(transaction.kind));
    }
    return null;
  }

  // Waktu default = saat lembar dibuka; saat edit, pertahankan waktu asli.
  const openedAt = untrack(() =>
    transaction ? new Date(transaction.occurred_at) : new Date(),
  );

  let kind = $state<TransactionKind>(
    untrack(() => (transaction ? transaction.kind : initialKind)),
  );
  let amountDigits = $state(
    untrack(() =>
      transaction
        ? sanitizeDigits(String(Math.abs(transaction.amount)))
        : initialAmount !== null && Number.isSafeInteger(initialAmount) && initialAmount > 0
          ? sanitizeDigits(String(initialAmount))
          : '',
    ),
  );
  let walletId = $state<string>(
    untrack(() => (transaction ? transaction.wallet_id : pickInitialWallet())),
  );
  let toWalletId = $state<string | null>(
    untrack(() =>
      transaction
        ? (transaction.to_wallet_id ?? pickTarget(transaction.wallet_id))
        : pickTarget(pickInitialWallet()),
    ),
  );
  let selectedCategoryId = $state<string | null>(untrack(initialCategoryId));
  let adjustDirection = $state<'add' | 'subtract'>(
    untrack(() =>
      transaction?.kind === 'Adjustment' && transaction.amount < 0 ? 'subtract' : 'add',
    ),
  );
  let feeDigits = $state(
    untrack(() => (transaction?.fee ? sanitizeDigits(String(transaction.fee)) : '')),
  );
  let note = $state(untrack(() => transaction?.note ?? ''));
  let error = $state<string | null>(null);
  let submitting = $state(false);
  let overdraft = $state<OverdraftCheck | null>(null);
  let checkSeq = 0;

  const title = $derived(transaction ? 'Ubah Transaksi' : 'Catat Transaksi');
  const isAdjustment = $derived(kind === 'Adjustment');
  const kindCategories = $derived(
    kind === 'Transfer' || kind === 'Adjustment'
      ? []
      : categories.filter((c) => c.kind === kind),
  );
  const amount = $derived(keypadToAmount(amountDigits));
  const amountDisplay = $derived.by(() => {
    if (kind === 'Adjustment') {
      if (amount <= 0) return formatRupiah(0);
      return `${adjustDirection === 'subtract' ? '-' : '+'} ${formatRupiah(amount)}`;
    }
    return formatRupiah(amount);
  });
  const amountClass = $derived(
    amountDigits.length <= 6
      ? 'text-display-lg'
      : amountDigits.length <= 9
        ? 'text-display-lg-mobile'
        : 'text-headline-md',
  );
  const noteHint = $derived(note.length > 0 ? `${note.length}/200 karakter` : undefined);
  const transferNeedsTwoWallets = $derived(kind === 'Transfer' && wallets.length < 2);
  const walletMissing = $derived(
    Boolean(walletId) && !wallets.some((w) => w.id === walletId),
  );
  const toWalletMissing = $derived(
    kind === 'Transfer' &&
      toWalletId !== null &&
      !wallets.some((w) => w.id === toWalletId),
  );

  function setKind(next: string) {
    if (next === 'Adjustment') return;
    const nextKind = next as TransactionInputKind;
    if (nextKind === kind) return;
    kind = nextKind;
    error = null;
    if (nextKind !== 'Transfer') {
      const list = categories.filter((c) => c.kind === nextKind);
      selectedCategoryId = list.some((c) => c.id === selectedCategoryId)
        ? selectedCategoryId
        : (list[0]?.id ?? null);
    } else {
      if (!toWalletId || toWalletId === walletId) {
        toWalletId = pickTarget(walletId);
      }
      selectedCategoryId = null;
    }
  }

  function setAdjustDirection(next: string) {
    adjustDirection = next === 'subtract' ? 'subtract' : 'add';
    error = null;
  }

  function selectWallet(id: string) {
    walletId = id;
    error = null;
    if (kind === 'Transfer' && toWalletId === id) {
      toWalletId = pickTarget(id);
    }
  }

  function selectToWallet(id: string) {
    if (id === walletId) return;
    toWalletId = id;
    error = null;
  }

  function handleKey(key: KeypadKey) {
    amountDigits = pressKeypadKey(amountDigits, key);
    error = null;
  }

  // Peringatan saldo minus dihitung mock API (nanti Rust core), bukan di komponen.
  $effect(() => {
    const currentKind = kind;
    const value = amount;
    const from = walletId;
    const fee = currentKind === 'Transfer' ? keypadToAmount(feeDigits) : 0;
    const seq = ++checkSeq;

    if ((currentKind !== 'Expense' && currentKind !== 'Transfer') || value <= 0 || !from) {
      overdraft = null;
      return;
    }

    api
      .checkOverdraft({ kind: currentKind, amount: value, wallet_id: from, fee })
      .then((result) => {
        if (seq === checkSeq) overdraft = result;
      })
      .catch(() => {
        if (seq === checkSeq) overdraft = null;
      });
  });

  function buildInput(): { input?: TransactionUpdateInput; error?: string } {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return { error: 'Nominal wajib lebih dari 0.' };
    }
    if (!walletId) return { error: 'Pilih dompet dulu.' };
    if (note.length > 200) return { error: 'Catatan maksimal 200 karakter.' };

    const cleanNote = note.trim() ? note.trim() : null;
    const occurredAt = openedAt.toISOString();

    if (kind === 'Adjustment') {
      return {
        input: {
          kind: 'Adjustment',
          amount: adjustDirection === 'subtract' ? -amount : amount,
          wallet_id: walletId,
          to_wallet_id: null,
          fee: 0,
          category_id: null,
          note: cleanNote,
          occurred_at: occurredAt,
        },
      };
    }

    if (kind === 'Transfer') {
      if (transferNeedsTwoWallets) {
        return { error: 'Butuh minimal 2 dompet untuk transfer.' };
      }
      if (!toWalletId) return { error: 'Pilih dompet tujuan.' };
      if (toWalletId === walletId) return { error: 'Dompet asal dan tujuan harus berbeda.' };

      return {
        input: {
          kind: 'Transfer',
          amount,
          wallet_id: walletId,
          to_wallet_id: toWalletId,
          fee: keypadToAmount(feeDigits),
          category_id: null,
          note: cleanNote,
          occurred_at: occurredAt,
        },
      };
    }

    if (!selectedCategoryId) return { error: 'Pilih kategori dulu.' };

    return {
      input: {
        kind,
        amount,
        wallet_id: walletId,
        to_wallet_id: null,
        fee: 0,
        category_id: selectedCategoryId,
        note: cleanNote,
        occurred_at: occurredAt,
      },
    };
  }

  async function handleSave() {
    if (submitting) return;
    const built = buildInput();
    if (!built.input) {
      error = built.error ?? 'Periksa lagi isian kamu.';
      return;
    }

    error = null;
    submitting = true;
    try {
      await onsave(built.input);
    } catch (err) {
      error = errorMessage(err);
    } finally {
      submitting = false;
    }
  }
</script>

<Sheet {open} {title} {onclose}>
  <TransactionAmountHeader
    {kind}
    {isAdjustment}
    {tabs}
    {adjustmentTabs}
    {adjustDirection}
    {amountDisplay}
    {amountClass}
    {openedAt}
    onkind={setKind}
    onadjustdirection={setAdjustDirection}
  />

  {#if kind !== 'Transfer' && kind !== 'Adjustment'}
    {#if kindCategories.length > 0}
      <div class="flex flex-wrap gap-sm" role="group" aria-label="Kategori">
        {#each kindCategories as category (category.id)}
          <Chip
            size="sm"
            pressed={category.id === selectedCategoryId}
            onclick={() => {
              selectedCategoryId = category.id;
              error = null;
            }}
          >
            <span class="inline-flex items-center gap-xs">
              {#if category.id === selectedCategoryId}
                <CategorySticker icon={category.icon} color={category.color} compact />
              {/if}
              <span>{category.name}</span>
            </span>
          </Chip>
        {/each}
      </div>
    {:else}
      <p class="font-body text-label-sm text-muted">Belum ada kategori untuk jenis ini.</p>
    {/if}
  {/if}

  <TransactionWalletSection
    {kind}
    {wallets}
    {walletId}
    {toWalletId}
    onselectwallet={selectWallet}
    onselecttowallet={selectToWallet}
  />

  {#if walletMissing}
    <AlertBanner tone="warning" icon="warning">
      Dompet transaksi ini sudah dihapus. Pilih dompet lain.
    </AlertBanner>
  {/if}

  {#if toWalletMissing}
    <AlertBanner tone="warning" icon="warning">
      Dompet tujuan sudah dihapus. Pilih dompet tujuan lain.
    </AlertBanner>
  {/if}

  {#if transferNeedsTwoWallets}
    <AlertBanner tone="info" icon="info">Butuh minimal 2 dompet untuk transfer.</AlertBanner>
  {/if}

  {#if wallets.length === 0}
    <AlertBanner tone="warning" icon="warning">
      Belum ada dompet. Tambah dompet dulu sebelum mencatat.
    </AlertBanner>
  {/if}

  {#if kind === 'Transfer'}
    <TextField
      label="Biaya admin (opsional)"
      prefix="Rp"
      inputmode="numeric"
      placeholder="0"
      value={feeDigits}
      oninput={(event) => {
        feeDigits = sanitizeDigits((event.currentTarget as HTMLInputElement).value);
      }}
    />
  {/if}

  <TextField
    label="Catatan (opsional)"
    placeholder="Catatan opsional (maks. 200 karakter)"
    maxlength={200}
    bind:value={note}
    hint={noteHint}
  />

  {#if overdraft?.will_go_negative}
    <AlertBanner tone="warning" icon="warning">
      Saldo dompet bakal minus. Tetap bisa disimpan.
    </AlertBanner>
  {/if}

  {#if error}
    <AlertBanner tone="danger" icon="warning">{error}</AlertBanner>
  {/if}

  <AmountKeypad onkey={handleKey} disabled={submitting || wallets.length === 0} />

  <Button
    variant="primary"
    size="lg"
    block
    disabled={submitting || wallets.length === 0}
    onclick={handleSave}
  >
    {submitting ? 'Menyimpan...' : transaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
  </Button>

  {#if transaction && ondelete}
    <Button
      variant="danger"
      size="md"
      block
      disabled={submitting}
      onclick={() => ondelete?.()}
    >
      <Icon name="trash" size={18} />
      Hapus Transaksi
    </Button>
  {/if}
</Sheet>
