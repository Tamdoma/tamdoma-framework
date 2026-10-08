/**
 * SELECTION FIELDS GUARD
 *
 * Refuses an agent Write or Edit to an existing orchestrator/state.md that
 * changes any selection-record frontmatter key:
 *
 *   selected_artifact_path, selected_artifact_hash, selection_log,
 *   retired_designs
 *
 * Those fields move only through the checked writer
 * .claude/workflow/scripts/select-mockup.ts. Every other frontmatter field
 * stays editable, and a new file passes. Caller identity is irrelevant: the
 * guard runs before the orchestrator-path allowance.
 *
 * The guard reads the current file from disk as the previous content because
 * the hook path passes no previousState. Bash writes are outside this guard.
 */

import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { emit } from '../infrastructure/hook-logger';
import { normalizeRepoRelative, resolveRepoPathField } from '../infrastructure/paths';

interface SelectionGuardResult {
  allowed: boolean;
  reason?: string;
}

const SELECTION_FIELD_KEYS = [
  'selected_artifact_path',
  'selected_artifact_hash',
  'selection_log',
  'retired_designs'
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
 * content changes a selection-record key; { allowed: true } otherwise.
 */
export function validateSelectionFields(filePath: string, content: string): SelectionGuardResult {
  const normalized = normalizeRepoRelative(filePath);
  if (!normalized.endsWith('orchestrator/state.md')) {
    return { allowed: true };
  }

  const diskPath = fs.existsSync(filePath) ? filePath : resolveRepoPathField(normalized);
  if (!fs.existsSync(diskPath)) {
    return { allowed: true };
  }

  const previousContent = fs.readFileSync(diskPath, 'utf8');
  const changed = SELECTION_FIELD_KEYS.filter(
    (key) => canonical(frontmatterValue(previousContent, key)) !== canonical(frontmatterValue(content, key))
  );
  if (changed.length === 0) {
    return { allowed: true };
  }

  const reason =
    '[tamdoma][BLOCK][selection-fields] ' + normalized + ' selection fields are owned by ' +
    '.claude/workflow/scripts/select-mockup.ts; ' +
    'direct edits are refused changed=' + changed.join(',');
  emit('BLOCK', 'selection-fields', 'Selection record fields may only change through select-mockup.ts', {
    path: normalized,
    changed: changed.join(',')
  });
  return { allowed: false, reason };
}

if (require.main === module) {
  const os = require('os');
  const path = require('path');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'selection-fields-'));
  const statePath = path.join(tmp, 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });

  const previous = [
    '---',
    'mode: blueprint',
    'blueprint: local-business-website',
    'workflow_state: phase_active',
    'selected_artifact_path: null',
    'selected_artifact_hash: null',
    'selection_log: []',
    '---',
    ''
  ].join('\n');
  fs.writeFileSync(statePath, previous, 'utf8');

  const probe = (name: string, next: string): void => {
    const result = validateSelectionFields(statePath, next);
    console.log(name + ': allowed=' + result.allowed + (result.reason ? ' reason=' + result.reason : ''));
  };

  probe('path set', previous.replace('selected_artifact_path: null', 'selected_artifact_path: variant-01.html'));
  probe('log append', previous.replace('selection_log: []', 'selection_log: [{words: "x"}]'));
  probe('workflow_state only', previous.replace('workflow_state: phase_active', 'workflow_state: ready'));
  const freshStatePath = path.join(tmp, 'fresh', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(freshStatePath), { recursive: true });
  console.log('new file: allowed=' + validateSelectionFields(freshStatePath, previous).allowed);
  fs.rmSync(tmp, { recursive: true, force: true });
}
