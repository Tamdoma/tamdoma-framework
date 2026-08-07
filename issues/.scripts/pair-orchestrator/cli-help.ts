#!/usr/bin/env bun

import {
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS as BLOCK_NOTIFICATION_MAX_CODEPOINTS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS as BLOCK_TEXT_MAX_CODEPOINTS
} from '../lifecycle';
import {
  CONSUMED_CONFIG_KEYS,
  RECOVERY_TEMPLATE_PLACEHOLDERS,
  REFUSAL_CLASSES,
  TEMPLATE_PLACEHOLDERS
} from './command-boundaries';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import { RECOVERY_ACTION_SPECS } from './diagnostics-boundaries';
import { OPERATOR_DECISION_NECESSITY_STANDARD } from './driver-model';
import { slotAwareStandardKeys } from './prompt-templates';
import { ACTION_SPECS } from './reducer-model';

export function renderHelp(): string {
  const configLines = CONSUMED_CONFIG_KEYS.map((entry) => `  ${entry.key.padEnd(32)} ${entry.purpose}`);
  const slotAware = new Set<SemanticPromptKey>(slotAwareStandardKeys());
  const semanticLines = (Object.keys(ACTION_SPECS) as SemanticPromptKey[]).map((key) => {
    const spec = ACTION_SPECS[key];
    return `  ${key.padEnd(42)} ${spec.skill}; owner=${spec.owner}; phase=${spec.phaseFolder}; slot=${slotAware.has(key) ? 'required' : 'none'}`;
  });
  const recoveryLines = Object.values(RECOVERY_ACTION_SPECS).map(
    (spec) =>
      `  ${spec.action.padEnd(15)} target=${spec.phaseFolder.padEnd(14)} action=${spec.id}; prompt=${spec.semanticKey}`
  );
  const refusalLines = REFUSAL_CLASSES.map((reason) => `  ${reason}`);
  return [
    'Usage: pair-orchestrator.ts watch [--once] --pause-file <path>',
    '       pair-orchestrator.ts wake --pause-file <path>',
    '       pair-orchestrator.ts adopt-release --pane <id>',
    '       pair-orchestrator.ts pair-bind --pane <id> [target]',
    '       pair-orchestrator.ts park-unpark --pane <id>',
    '       pair-orchestrator.ts --self-test',
    '       pair-orchestrator.ts --help',
    '',
    'Press p in an interactive watch terminal to pause or resume; press q or Ctrl+C to detach local observations without stopping remote agent work.',
    '',
    'Consumed orchestrator keys:',
    ...configLines,
    '',
    'Semantic actions (implementation_approve is code-owned, not a configured prompt):',
    ...semanticLines,
    '',
    'Recovery routes (automatic block.resolve dispatch):',
    ...recoveryLines,
    `  operator-decision  ${OPERATOR_DECISION_NECESSITY_STANDARD}`,
    `  text bounds        ${BLOCK_TEXT_MAX_CODEPOINTS} code points at lifecycle write; ${BLOCK_NOTIFICATION_MAX_CODEPOINTS} code points in driver notifications`,
    `  block cap          c_fix_loop_cap per target, per driver run, counted once per unresolved block_id`,
    '',
    `Template placeholders: ${TEMPLATE_PLACEHOLDERS.map((key) => `{${key}}`).join(', ')}`,
    `Recovery placeholders: ${RECOVERY_TEMPLATE_PLACEHOLDERS.map((key) => `{${key}}`).join(', ')}`,
    '',
    'Named refusal classes:',
    ...refusalLines
  ].join('\n');
}
