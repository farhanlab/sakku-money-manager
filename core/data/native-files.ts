/**
 * Jembatan file native Android (SAF) untuk Data & Cadangan.
 * Di Android WebView memakai `window.SakkuAndroid` (ACTION_CREATE_DOCUMENT /
 * ACTION_OPEN_DOCUMENT). Di browser/desktop memakai fallback unduhan web dan
 * input file biasa.
 */
import { downloadTextFile } from './download';

interface SakkuAndroidBridge {
  saveTextFile(filename: string, mimeType: string, content: string, requestId: string): void;
  openTextFile(requestId: string): void;
  resetWidgetState?: () => void;
}

interface NativePayload {
  requestId?: string;
  ok?: boolean;
  canceled?: boolean;
  error?: string;
  fileName?: string;
  content?: string;
}

type NativeBridgeWindow = Window & {
  SakkuAndroid?: SakkuAndroidBridge;
  __sakkuNativeFileResult?: (payloadJson: string) => void;
};

export type SaveFileResult =
  | { status: 'saved'; fileName?: string }
  | { status: 'canceled' }
  | { status: 'error'; error: string };

export type OpenFileResult =
  | { status: 'picked'; fileName: string; content: string }
  | { status: 'canceled' }
  | { status: 'error'; error: string };

interface PendingRequest {
  resolve: (payload: NativePayload) => void;
  timer: ReturnType<typeof setTimeout>;
}

const pending = new Map<string, PendingRequest>();
let requestSeq = 0;

function bridgeWindow(): NativeBridgeWindow | null {
  if (typeof window === 'undefined') return null;
  return window as NativeBridgeWindow;
}

function nativeBridge(): SakkuAndroidBridge | null {
  const win = bridgeWindow();
  const bridge = win?.SakkuAndroid;
  if (!bridge || typeof bridge.saveTextFile !== 'function' || typeof bridge.openTextFile !== 'function') {
    return null;
  }
  return bridge;
}

export function hasNativeFileBridge(): boolean {
  return nativeBridge() !== null;
}

function handleNativeFileResult(payloadJson: string): void {
  try {
    const payload = JSON.parse(payloadJson) as NativePayload;
    const requestId = typeof payload.requestId === 'string' ? payload.requestId : '';
    const entry = pending.get(requestId);
    if (!entry) return;
    pending.delete(requestId);
    clearTimeout(entry.timer);
    entry.resolve(payload);
  } catch {
    // Payload rusak diabaikan; promise akan timeout dengan pesan lugas.
  }
}

function installListener(): void {
  const win = bridgeWindow();
  if (!win) return;
  if (win.__sakkuNativeFileResult === handleNativeFileResult) return;
  win.__sakkuNativeFileResult = handleNativeFileResult;
}

function nextRequestId(prefix: string): string {
  requestSeq += 1;
  return `${prefix}-${Date.now()}-${requestSeq}`;
}

function waitForNative(requestId: string): Promise<NativePayload> {
  installListener();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      resolve({ ok: false, error: 'Waktu permintaan file habis. Coba lagi.' });
    }, 10 * 60 * 1000);
    pending.set(requestId, { resolve, timer });
  });
}

export async function saveTextFile(
  filename: string,
  content: string,
  mime: string,
): Promise<SaveFileResult> {
  const bridge = nativeBridge();
  if (bridge) {
    const requestId = nextRequestId('save');
    const response = waitForNative(requestId);
    try {
      bridge.saveTextFile(filename, mime, content, requestId);
    } catch {
      pending.delete(requestId);
      return { status: 'error', error: 'Gagal membuka penyimpanan.' };
    }
    const payload = await response;
    if (payload.ok) return { status: 'saved', fileName: payload.fileName };
    if (payload.canceled) return { status: 'canceled' };
    return { status: 'error', error: payload.error || 'Gagal menyimpan file.' };
  }

  const saved = downloadTextFile(filename, content, mime);
  return saved
    ? { status: 'saved' }
    : { status: 'error', error: 'Unduhan tidak didukung di perangkat ini.' };
}

export async function openTextFile(): Promise<OpenFileResult> {
  const bridge = nativeBridge();
  if (!bridge) {
    return { status: 'error', error: 'Pemilih file native tidak tersedia.' };
  }
  const requestId = nextRequestId('open');
  const response = waitForNative(requestId);
  try {
    bridge.openTextFile(requestId);
  } catch {
    pending.delete(requestId);
    return { status: 'error', error: 'Gagal membuka file.' };
  }
  const payload = await response;
  if (payload.ok && typeof payload.content === 'string') {
    return {
      status: 'picked',
      fileName: payload.fileName || 'cadangan.json',
      content: payload.content,
    };
  }
  if (payload.canceled) return { status: 'canceled' };
  return { status: 'error', error: payload.error || 'File tidak bisa dibaca.' };
}

/** Reset preferensi privasi widget ke default tersembunyi dan segarkan widget. */
export function resetNativeWidgetState(): void {
  const bridge = nativeBridge();
  if (!bridge || typeof bridge.resetWidgetState !== 'function') return;
  try {
    bridge.resetWidgetState();
  } catch {
    // Bukan Android / bridge tidak tersedia: abaikan.
  }
}
