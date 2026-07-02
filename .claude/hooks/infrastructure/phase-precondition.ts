import { hashCanonicalPath, sha256, stableJsonForHash } from './hash-canonical';

export interface PhaseInputEvaluation {
  inputHash: string;
  shouldRun: boolean;
}

export async function hashPhaseInputs(phaseInputs: readonly string[]): Promise<string> {
  const entries = await Promise.all(phaseInputs.map(async (inputPath) => ({
    path: inputPath.replace(/\\/g, '/'),
    hash: await hashCanonicalPath(inputPath)
  })));
  return sha256(stableJsonForHash(entries));
}

export async function evaluatePhaseInputs(
  phaseInputs: readonly string[],
  lastInputHash: string | null,
): Promise<PhaseInputEvaluation> {
  const inputHash = await hashPhaseInputs(phaseInputs);
  return {
    inputHash,
    shouldRun: inputHash !== lastInputHash
  };
}

export async function shouldRunPhase(
  phaseInputs: readonly string[],
  lastHashes: readonly string[],
): Promise<boolean> {
  const evaluation = await evaluatePhaseInputs(phaseInputs, lastHashes.length === 0 ? null : lastHashes[lastHashes.length - 1]);
  return evaluation.shouldRun;
}
