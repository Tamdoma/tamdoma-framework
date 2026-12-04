/**
 * CLASS TABLE - the stop-classification table of issues/chart/lean-scoreboard/forks/false-stop.md,
 * frozen at the baseline date. protection never false; crash is the hook failing;
 * form counted false; mixed awaits the one-time read; retired is the check no longer on main.
 * A code outside the table reports unlabelled.
 */

export const CLASS_TABLE_VERSION = '2026-12-03';

export type StopClass = 'protection' | 'crash' | 'form' | 'mixed' | 'retired';

export const RETIRED_CODES: readonly string[] = [
  'spec-bash-write',
  'spec-bash-write-unresolved',
  'spec-bash-write-blocked',
  'effort-failure',
  'pending-log',
  'log-collision',
];

const CLASS_BY_CODE: Readonly<Record<string, StopClass>> = {
  // retired: the check is no longer on main
  'spec-bash-write': 'retired',
  'spec-bash-write-unresolved': 'retired',
  'spec-bash-write-blocked': 'retired',
  'effort-failure': 'retired',
  'pending-log': 'retired',
  'log-collision': 'retired',
  // protection: never false
  'user-phase-write': 'protection',
  'unconfirmed-termination': 'protection',
  'checkpoint-gate': 'protection',
  'checkpoint-stopped': 'protection',
  'checkpoint-resolution-blocked': 'protection',
  'user-phase-gate': 'protection',
  'progression-tuple': 'protection',
  'selection-writer': 'protection',
  'business-read-undeclared': 'protection',
  'file-read-scope-outside': 'protection',
  'personal-browser-forbidden': 'protection',
  'deploy-accounts': 'protection',
  'partner-identity': 'protection',
  'state-transition': 'protection',
  'spec-path-traversal': 'protection',
  'spec-path-cross-workspace': 'protection',
  'spec-path-no-active-workspace': 'protection',
  'spec-path-framework-owned': 'protection',
  // crash: an exception inside the hook
  'pretool-write-error': 'crash',
  'enforcement-error': 'crash',
  'pretool-skill-error': 'crash',
  'hook-input-invalid': 'crash',
  'agent-lookup-failed': 'crash',
  'ambiguous-running-skill': 'crash',
  'host-version-unreadable': 'crash',
  // form: a path, format, shape or declaration rule the agent could satisfy another way
  'log-route': 'form',
  'log-facts-unresolved': 'form',
  'browser-path-policy': 'form',
  'artifact-size': 'form',
  'spec-path-malformed': 'form',
  'spec-path-unregistered-category': 'form',
  // mixed: the sampled read decides
  'fork-scratch': 'mixed',
  'handoff-schema-invalid': 'mixed',
  'handoff-invalid': 'mixed',
  'orchestrator-write': 'mixed',
  'undeclared-agent': 'mixed',
  'owned-by-other': 'mixed',
  'phase-sequence': 'mixed',
  'checkpoint-ambiguous': 'mixed',
  'extension-selection-invalid': 'mixed',
  'effort-pin-missing': 'mixed',
  'model-not-available': 'mixed',
  'resume-dispatch': 'mixed',
  'retired-dispatch': 'mixed',
  'batch': 'mixed',
  'selection-fields': 'mixed',
  'log-facts-context-missing': 'mixed',
  'log-route-file-missing': 'mixed',
  'log-route-unknown': 'mixed',
  'log-route-skill-unknown': 'mixed',
};

export function classify(code: string): StopClass | null {
  return CLASS_BY_CODE[code] ?? null;
}

export function classTableMixedCodes(): readonly string[] {
  return Object.keys(CLASS_BY_CODE).filter((code) => CLASS_BY_CODE[code] === 'mixed');
}
