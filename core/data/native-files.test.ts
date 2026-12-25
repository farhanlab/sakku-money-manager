import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasNativeFileBridge,
  openTextFile,
  resetNativeWidgetState,
  saveTextFile,
} from './native-files';

type BridgeWindow = Window & {
  SakkuAndroid?: Record<string, unknown>;
  __sakkuNativeFileResult?: (payloadJson: string) => void;
};

function clearBridge() {
  const win = window as BridgeWindow;
  delete win.SakkuAndroid;
  delete win.__sakkuNativeFileResult;
}

describe('native-files', () => {
  afterEach(clearBridge);

  it('menyimpan file teks lewat jembatan SAF Android', async () => {
    const save = vi.fn((filename: string, _mime: string, _content: string, requestId: string) => {
      const win = window as BridgeWindow;
      queueMicrotask(() => {
        win.__sakkuNativeFileResult?.(
          JSON.stringify({ requestId, ok: true, fileName: filename }),
        );
      });
    });
    (window as BridgeWindow).SakkuAndroid = {
      saveTextFile: save,
      openTextFile: vi.fn(),
    };

    expect(hasNativeFileBridge()).toBe(true);
    const result = await saveTextFile('sakku.json', '{"ok":true}', 'application/json');
    expect(result).toEqual({ status: 'saved', fileName: 'sakku.json' });
    expect(save).toHaveBeenCalledWith(
      'sakku.json',
      'application/json',
      '{"ok":true}',
      expect.any(String),
    );
  });

  it('meneruskan pembatalan dan error dari native', async () => {
    const save = vi.fn((_f: string, _m: string, _c: string, requestId: string) => {
      const win = window as BridgeWindow;
      queueMicrotask(() => {
        win.__sakkuNativeFileResult?.(JSON.stringify({ requestId, ok: false, canceled: true }));
      });
    });
    (window as BridgeWindow).SakkuAndroid = { saveTextFile: save, openTextFile: vi.fn() };

    await expect(saveTextFile('a.json', '{}', 'application/json')).resolves.toEqual({
      status: 'canceled',
    });
  });

  it('membuka file cadangan lewat SAF dan mengembalikan isi', async () => {
    const open = vi.fn((requestId: string) => {
      const win = window as BridgeWindow;
      queueMicrotask(() => {
        win.__sakkuNativeFileResult?.(
          JSON.stringify({
            requestId,
            ok: true,
            fileName: 'sakku-cadangan.json',
            content: '{"schema_version":1}',
          }),
        );
      });
    });
    (window as BridgeWindow).SakkuAndroid = { saveTextFile: vi.fn(), openTextFile: open };

    await expect(openTextFile()).resolves.toEqual({
      status: 'picked',
      fileName: 'sakku-cadangan.json',
      content: '{"schema_version":1}',
    });
  });

  it('mereset state widget lewat bridge tanpa error di browser', () => {
    expect(() => resetNativeWidgetState()).not.toThrow();

    const reset = vi.fn();
    (window as BridgeWindow).SakkuAndroid = {
      saveTextFile: vi.fn(),
      openTextFile: vi.fn(),
      resetWidgetState: reset,
    };
    resetNativeWidgetState();
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
