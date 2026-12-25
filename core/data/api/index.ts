/** Facade API Sakku: memilih mock browser atau adaptor Tauri sesuai runtime. */

import { mockApi, type SakkuApi } from './mock';
import { isTauriRuntime, tauriApi } from './tauri';

export * from '../../domain/types';
export type { SakkuApi } from './mock';

export const api: SakkuApi = isTauriRuntime() ? tauriApi : mockApi;
