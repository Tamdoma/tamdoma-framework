/**
 * PROGRESSION TUPLE GUARD
 *
 * Refuses an agent Write or Edit to an existing orchestrator/state.md that
 * changes any progression-tuple frontmatter key:
 *
 *   blueprint, phase, current_phase_index, phase_entered_at, blueprint_bindings
 *
 * Those fields move only through the checked writers: the posttool
 * progression path and the workflow scripts
 * .claude/workflow/scripts/advance-phase.ts,
 * .claude/workflow/scripts/enter-blueprint.ts,
 * .claude/workflow/scripts/reconcile-phase.ts and
 * .claude/workflow/scripts/rewind-phase.ts. Every other frontmatter field
 * stays editable, and a new file passes.
 *
 * The guard reads the current file from disk as the previous content because
 * the hook path passes no previousState. Bash writes are outside this guard.
 */

import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { emit } from '../infrastructure/hook-logger';
import { normalizeRepoRelative, resolveRepoPathField } from '../infrastructure/paths';

interface TupleGuardResult {
  allowed: boolean;
  reason?: string;
}

const PROGRESSION_TUPLE_KEYS = [
  'blueprint',
  'phase',
  'current_phase_index',
  'phase_entered_at',
  'blueprint_bindings'
] as const;

function canonical(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record)) {
      return JSON.stringify(record.map(canonical));
    }
    const sorted: Record<string, string | undefined> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = canonical(record[key]);
    }
    return JSON.stringify(sorted);
  }
  return JSON.stringify(value);
}

function frontmatterValue(content: string, key: string): unknown {
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return undefined;
  }
  return frontmatter[key];
}

/**
 * Returns { allowed: false, reason } when the file exists on disk and the new
 * content changes a progression-tuple key; { allowed: true } otherwise.
 */
export function validateProgressionTuple(filePath: string, content: string): TupleGuardResult {
  const normalized = normalizeRepoRelative(filePath);
  if (!normalized.endsWith('orchestrator/state.md')) {
    return { allowed: true };
  }

  const diskPath = fs.existsSync(filePath) ? filePath : resolveRepoPathField(normalized);
  if (!fs.existsSync(diskPath)) {
    return { allowed: true };
  }

  const previousContent = fs.readFileSync(diskPath, 'utf8');
  const changed = PROGRESSION_TUPLE_KEYS.filter(
    (key) => canonical(frontmatterValue(previousContent, key)) !== canonical(frontmatterValue(content, key))
  );
  if (changed.length === 0) {
    return { allowed: true };
  }

  const reason =
    '[tamdoma][BLOCK][progression-tuple] ' + normalized + ' progression fields are owned by ' +
    '.claude/workflow/scripts/advance-phase.ts, .claude/workflow/scripts/enter-blueprint.ts, .claude/workflow/scripts/reconcile-phase.ts and .claude/workflow/scripts/rewind-phase.ts; ' +
    'direct edits are refused changed=' + changed.join(',');
  emit('BLOCK', 'progression-tuple', 'Progression tuple fields may only change through advance-phase.ts, enter-blueprint.ts, reconcile-phase.ts or rewind-phase.ts', {
    path: normalized,
    changed: changed.join(',')
  });
  return { allowed: false, reason };
}

if (require.main === module) {
  const os = require('os');
  const path = require('path');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'progression-tuple-'));
  const statePath = path.join(tmp, 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });

  const previous = [
    '---',
    'mode: blueprint',
    'blueprint: local-business-website',
    'workflow_state: ready',
    'phase: wireframes',
    'current_phase_index: 1',
    'phase_entered_at: 1000',
    'blueprint_bindings:',
    '  network_id: A',
    '---',
    ''
  ].join('\n');
  fs.writeFileSync(statePath, previous, 'utf8');

  const probe = (name: string, next: string): void => {
    const result = validateProgressionTuple(statePath, next);
    console.log(name + ': allowed=' + result.allowed + (result.reason ? ' reason=' + result.reason : ''));
  };

  probe('tuple phase change', previous.replace('phase: wireframes', 'phase: content-writing'));
  probe('tuple index change', previous.replace('current_phase_index: 1', 'current_phase_index: 2'));
  probe('tuple entered_at change', previous.replace('phase_entered_at: 1000', 'phase_entered_at: 2000'));
  probe('tuple bindings change', previous.replace('network_id: A', 'network_id: B'));
  probe('workflow_state only', previous.replace('workflow_state: ready', 'workflow_state: phase_active'));
  const freshStatePath = path.join(tmp, 'fresh', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(freshStatePath), { recursive: true });
  console.log('new file: allowed=' + validateProgressionTuple(freshStatePath, previous).allowed);
  fs.rmSync(statePath);
  console.log('removed file: allowed=' + validateProgressionTuple(statePath, previous).allowed);
  fs.rmSync(tmp, { recursive: true, force: true });
}
