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
import { HOUSE_RULE_ROUTE_STANDARD, OPERATOR_DECISION_NECESSITY_STANDARD } from './driver-model';
import { slotAwareStandardKeys } from './prompt-templates';
import { ACTION_SPECS } from './reducer-model';
import { WIP_GUARDED_KEYS } from './wip-policy';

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
    '       pair-orchestrator.ts pair-bind --pane <id> [target] [--allow-live-driver]',
    '       pair-orchestrator.ts park-unpark --pane <id>',
    '       pair-orchestrator.ts usage-report [--since <iso-date>] [--group-by target,semantic-key,slot,outcome]',
    '       pair-orchestrator.ts question open --pane <id> --question <id>',
    '       pair-orchestrator.ts question close --pane <id>',
    '       pair-orchestrator.ts child-registry decide <issue <slug>|series <series> <leaf>> <semantic-step> --fingerprint <digest> --role <bounded-qa|bounded-delta-verifier|bounded-judgment> [--spawn-capability available|absent]',
    '       pair-orchestrator.ts child-registry record <issue <slug>|series <series> <leaf>> <semantic-step> --fingerprint <digest> --role <role> --status <live|completed|failed> [--result <pointer>]',
    '       pair-orchestrator.ts child-registry clear <issue <slug>|series <series> <leaf>>',
    '       pair-orchestrator.ts block-cap release <issue <slug>|series <series> <leaf>> [--scope once|phase|standing]',
    '       pair-orchestrator.ts block-cap revoke <issue <slug>|series <series> <leaf>>',
    '       pair-orchestrator.ts footprint refresh <issue <slug>|series <series> <leaf>>  (observes the current working tree)',
    '       pair-orchestrator.ts footprint <release|revoke|clear|show> <issue <slug>|series <series> <leaf>>',
    '       pair-orchestrator.ts footprint board                                                    (every live footprint and who queues behind whom)',
    '       pair-orchestrator.ts merge-collisions <issue <slug>|series <series> <leaf>>            (D-merge entry: candidate write set against uncommitted control-root changes)',
    '       pair-orchestrator.ts --self-test',
    '       pair-orchestrator.ts --help',
    '',
    'Pending question marker: issues/open/.pending-questions/<encodeSessionRegistrySegment(pane_id)>.json',
    '  JSON keys: protocol, pane_id, question_id, opened_at; protocol=pending-question/v1',
    '  Identifiers: pane_id and question_id are non-empty and contain no control characters',
    '  opened_at: exact UTC YYYY-MM-DDTHH:mm:ss.sssZ; extra or missing keys are refused',
    '  Outcomes: opened (atomic replacement), closed (removed), absent (no marker)',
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
    '',
    'House-rule routes (no automatic dispatch; orchestrator.house_rules decides):',
    `  house rules        ${HOUSE_RULE_ROUTE_STANDARD}`,
    `  operator-decision  ${OPERATOR_DECISION_NECESSITY_STANDARD}`,
    '  pre-existing-quality-failure  a quality gate already red outside the issue diff scope',
    '',
    'Preflight route (no automatic dispatch; no house-rule override):',
    '  environmental      cause lives in repo or host state, not plan text; always parks, and only',
    '                     the lifecycle `preflight-block` verb (re-running the recorded failing_check',
    '                     with exit 0) resolves it for re-dispatch',
    `  text bounds        ${BLOCK_TEXT_MAX_CODEPOINTS} code points at lifecycle write; ${BLOCK_NOTIFICATION_MAX_CODEPOINTS} code points in driver notifications`,
    `  block cap          c_fix_loop_cap per target, per driver run, counted once per unresolved block_id; release resets the count while preserving seen ids in the live run only`,
    '',
    'WIP footprint guard (planning is never queued):',
    ...WIP_GUARDED_KEYS.map((semanticKey) => `  ${semanticKey}`),
    '',
    `Template placeholders: ${TEMPLATE_PLACEHOLDERS.map((key) => `{${key}}`).join(', ')}`,
    `Recovery placeholders: ${RECOVERY_TEMPLATE_PLACEHOLDERS.map((key) => `{${key}}`).join(', ')}`,
    '  {target_path}      repository-relative issue root of the dispatched target: the directory',
    '                     holding its phase folders, pair.yaml, and run status. Same value as',
    '                     `lifecycle.ts pair-targets` pairRoot; its last segment is the slug shorthand.',
    '',
    'Named refusal classes:',
    ...refusalLines
  ].join('\n');
}
