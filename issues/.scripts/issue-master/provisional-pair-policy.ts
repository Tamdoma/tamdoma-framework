import type { AuthorizedActionSummary, ProvisionalPairObservation } from './liveness-model';

export function provisionalAuthorizedActions(
  observations: readonly ProvisionalPairObservation[]
): readonly AuthorizedActionSummary[] {
  return observations.flatMap((target) =>
    target.quietReason === null
      ? [
          {
            targetKey: target.targetKey,
            targetPath: target.targetPath,
            phase: 'bootstrap' as const,
            actionId: target.actionId,
            slot: target.slot,
            semanticKey: target.semanticKey,
            prompt: target.prompt,
            class: 'supervision-work' as const,
            fingerprint: target.targetFingerprint
          }
        ]
      : []
  );
}
