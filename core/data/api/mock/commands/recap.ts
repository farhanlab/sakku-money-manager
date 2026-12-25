import type { RecapInput, RecapResult } from '../../../../domain/types';
import { buildRecap } from '../recap';
import { getState } from '../storage';
import { deepClone } from '../utils';

export async function getRecap(input: RecapInput): Promise<RecapResult> {
  return deepClone(buildRecap(getState(), input));
}
