import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Scratch consumers run the batch phase without an orchestrator to draft it.
export function writeBatchParent(root: string, blueprint: string, phase: string): string {
  const dir = join(root, '.temp', 'batch-parents');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, phase + '.json');
  writeFileSync(file, JSON.stringify({ mode: 'blueprint', blueprint, phase }));
  return file;
}
