import { invalidateCache, resetState } from '../../infrastructure/hook-state-core';

export function resetHookState(): void {
  invalidateCache();
  resetState();
}
