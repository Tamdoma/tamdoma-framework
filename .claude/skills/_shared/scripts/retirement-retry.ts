// Retirement-aware split for a stopped mixed batch: proven selected units are
// kept, every other selected unit retries alone through the existing batch
// helper, and excluded units appear in neither output. The selection record
// never proves a unit; only a live `complete` disposition at the current
// revision keeps one. Callers pin the repo root (unit-outcomes resolves
// manifest paths through it) before calling.
import { getTerminationRecord } from '../../../hooks/infrastructure/hook-state';
import { normalizeRepoRelative } from '../../../hooks/infrastructure/paths';
import { createBatchItems, type Unit } from './batch-size-fit';
import { unitStatus } from './unit-outcomes';

export interface StoppedBatchSplit {
  kept: string[];
  retryItems: Unit[];
  retired: string[];
}

export interface SplitStoppedBatchArgs {
  manifestDir: string;
  manifest: Unit;
  batchUnitIds: string[];
  outdirRel: string;
  retiredPaths: Set<string>;
  // The stopped batch dispatch's window key; when given, the split refuses
  // until the U2 termination record confirms the stop.
  batchWindowKey?: string;
}

const unitOutputs = (unit: Unit, outdirRel: string): string[] => {
  const raw = [unit.path, unit.output_path]
    .filter((value): value is string => typeof value === 'string' && value !== '');
  return raw.map((rel) => rel.startsWith('/') || rel.startsWith('.spec/')
    ? normalizeRepoRelative(rel)
    : normalizeRepoRelative(outdirRel + '/' + rel));
};

export function splitStoppedBatch(args: SplitStoppedBatchArgs): StoppedBatchSplit {
  if (args.batchWindowKey !== undefined && getTerminationRecord(args.batchWindowKey) === null) {
    throw new Error('retirement-retry: batch ' + args.batchWindowKey + ' has no confirmed termination; stop it first');
  }
  const units: Unit[] = Array.isArray(args.manifest.units) ? (args.manifest.units as Unit[]) : [];
  const batch = new Set(args.batchUnitIds);
  const kept: string[] = [];
  const retired: string[] = [];
  const retryIds: string[] = [];
  for (const unit of units) {
    const id = typeof unit.unit_id === 'string' ? unit.unit_id : '';
    if (id === '' || !batch.has(id)) {
      continue;
    }
    const outputs = unitOutputs(unit, args.outdirRel);
    if (outputs.length > 0 && outputs.every((output) => args.retiredPaths.has(output))) {
      retired.push(id);
      continue;
    }
    if (unitStatus(args.manifestDir, { unit_id: id }) === 'complete') {
      kept.push(id);
    } else {
      retryIds.push(id);
    }
  }
  return {
    kept,
    retryItems: createBatchItems({ unit_ids: retryIds }, args.manifestDir, args.manifest, args.outdirRel),
    retired
  };
}
