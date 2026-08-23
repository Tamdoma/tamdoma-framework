import type { DiscoveredPair, PairFile, RuntimeKind, Slot } from '../pair-orchestrator';

// A pane the pair file still declares but herdr no longer lists as this pair's slot is dead: the
// pane itself may be gone, or its agent process may have exited and left a bare shell that
// discovery no longer binds. The declaration carries what a respawn needs — the pane the pair still
// owns and the runtime it was staffed with — so remediation reads the fact instead of the file.
export interface DeadPaneDeclaration {
  readonly paneId: string;
  readonly runtime: RuntimeKind;
  readonly slot: Slot;
}

export function declaredDeadPanes(pairFile: PairFile, pair: DiscoveredPair | null): readonly DeadPaneDeclaration[] {
  return (['a', 'b'] as const).flatMap((slot) => {
    const declared = pairFile[slot];
    if (declared === undefined || !('pane_id' in declared)) return [];
    return pair === null || pair.slots[slot].paneId !== declared.pane_id
      ? [{ paneId: declared.pane_id, runtime: declared.runtime, slot }]
      : [];
  });
}
