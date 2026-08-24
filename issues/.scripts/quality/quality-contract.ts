import type { CommandRunner } from './quality-command.ts';

// Steps report through the run rather than straight to the console: the aggregate gate overlaps
// independent commands, so the sink collects each line against its step and renders them in
// contract order once the run settles.
export type QualityReport = (step: QualityStep, line: string) => void;

// The resolved run: where the gate reads from, where it writes its effective configs, where each
// step owns its report directory, and the command adapter every step goes through. It lives beside
// the step vocabulary so the fixture module can build one without importing the runner.
export interface QualityContext {
  repoRoot: string;
  scriptsDir: string;
  runDir: string;
  scopes: string[];
  absoluteScopes: string[];
  effectiveTsconfig: string;
  effectiveKnip: string;
  runCommand: CommandRunner;
  report: QualityReport;
}

export const QUALITY_STEPS = [
  'format',
  'typecheck',
  'lint',
  'architecture',
  'test-self-unit',
  'test-self-full',
  'build',
  'dead-code',
  'duplication'
] as const;

export type QualityStep = (typeof QUALITY_STEPS)[number];

export const QUALITY_SELF_TEST_FILES = [
  'atomic-rename-self-test.ts',
  'audit-reference-index-drift.ts',
  'checkpoint-context-rotation.ts',
  'child-process-self-test.ts',
  'classify-merged-issue-roots.ts',
  'commit-reference-index-rows.ts',
  'create-pairs.ts',
  'create-worktree.ts',
  'drill/drill.ts',
  'fixer-watchdog.ts',
  'install-nudge-profile.ts',
  'issue-master-context-statusline.ts',
  'issue-master-liveness.ts',
  'issue-master-session-rotation.ts',
  'issue-master-session-start.ts',
  'issue-master-stop-hook.ts',
  'issue-master-watchdog.ts',
  'launch-agent.ts',
  'lifecycle.ts',
  'lifecycle/self-tests/broadcast-boundary-self-test.ts',
  'merge-drain.ts',
  'merge-finalize.ts',
  'nudge-pane.ts',
  'pair-orchestrator.ts',
  'pane-send.ts',
  'quality.ts',
  'reap.ts',
  'task-recovery.ts',
  'verification.ts'
] as const;

export type QualitySelfTestCoverage = 'unit' | 'full';
export type QualitySelfTestSize = 'small' | 'medium';

// Coverage tier is what a command runs, and nothing else decides it. The unit tier is what an edit
// loop reruns; the two tiers together are what the gate runs, so the gate's coverage is unchanged by
// the split. An entry keeps the tier recorded here whatever its measured resource size turns out to
// be. Measured 2026-08-13 on this repository: the unit tier totals ~2s, the full tier ~79s.
export const QUALITY_SELF_TEST_COVERAGE: Readonly<Record<string, QualitySelfTestCoverage>> = {
  'atomic-rename-self-test.ts': 'full',
  'audit-reference-index-drift.ts': 'unit',
  'checkpoint-context-rotation.ts': 'unit',
  'child-process-self-test.ts': 'full',
  'classify-merged-issue-roots.ts': 'unit',
  'commit-reference-index-rows.ts': 'unit',
  'create-pairs.ts': 'full',
  'create-worktree.ts': 'full',
  'drill/drill.ts': 'full',
  'fixer-watchdog.ts': 'unit',
  'install-nudge-profile.ts': 'full',
  'issue-master-context-statusline.ts': 'unit',
  'issue-master-liveness.ts': 'full',
  'issue-master-session-rotation.ts': 'unit',
  'issue-master-session-start.ts': 'unit',
  'issue-master-stop-hook.ts': 'unit',
  'issue-master-watchdog.ts': 'full',
  'launch-agent.ts': 'unit',
  'lifecycle.ts': 'full',
  'lifecycle/self-tests/broadcast-boundary-self-test.ts': 'full',
  'merge-drain.ts': 'full',
  'merge-finalize.ts': 'full',
  'nudge-pane.ts': 'unit',
  'pair-orchestrator.ts': 'full',
  'pane-send.ts': 'unit',
  'quality.ts': 'unit',
  'reap.ts': 'full',
  'task-recovery.ts': 'full',
  'verification.ts': 'unit'
};

// Requested resource size is a qualification input and nothing else. `quality-size-audit.ts`
// measures each requested-small entry's transitive static import closure before launch: a closure
// carrying subprocess, Git, or out-of-scope-write capability becomes an explicit, path-attributed
// effective-medium downgrade that keeps its coverage tier, and only a closure that stays
// effective-small must pass the clean-closure assertion.
export const QUALITY_SELF_TEST_SIZES: Readonly<Record<string, QualitySelfTestSize>> = {
  'atomic-rename-self-test.ts': 'medium',
  'audit-reference-index-drift.ts': 'small',
  'checkpoint-context-rotation.ts': 'small',
  'child-process-self-test.ts': 'medium',
  'classify-merged-issue-roots.ts': 'small',
  'commit-reference-index-rows.ts': 'small',
  'create-pairs.ts': 'medium',
  'create-worktree.ts': 'medium',
  'drill/drill.ts': 'medium',
  'fixer-watchdog.ts': 'medium',
  'install-nudge-profile.ts': 'medium',
  'issue-master-context-statusline.ts': 'small',
  'issue-master-liveness.ts': 'medium',
  'issue-master-session-rotation.ts': 'small',
  'issue-master-session-start.ts': 'small',
  'issue-master-stop-hook.ts': 'small',
  'issue-master-watchdog.ts': 'medium',
  'launch-agent.ts': 'small',
  'lifecycle.ts': 'medium',
  'lifecycle/self-tests/broadcast-boundary-self-test.ts': 'medium',
  'merge-drain.ts': 'medium',
  'merge-finalize.ts': 'medium',
  'nudge-pane.ts': 'small',
  'pair-orchestrator.ts': 'medium',
  'pane-send.ts': 'small',
  'quality.ts': 'medium',
  'reap.ts': 'medium',
  'task-recovery.ts': 'medium',
  'verification.ts': 'small'
};

// Entrypoints discovered outside the scripts directory opt in explicitly. An undeclared configured
// entry resolves to full coverage and medium size, so an unclassified consumer entrypoint costs time
// rather than coverage.
export const QUALITY_CONFIGURED_SELF_TEST_COVERAGE: Readonly<Record<string, QualitySelfTestCoverage>> = {
  'skills/consolidate-issues/scripts/cluster-open-work.ts': 'unit',
  'skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts': 'unit'
};

export const QUALITY_CONFIGURED_SELF_TEST_SIZES: Readonly<Record<string, QualitySelfTestSize>> = {
  'skills/consolidate-issues/scripts/cluster-open-work.ts': 'small',
  'skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts': 'small'
};

// The exact path sets the repository this contract was generated from discovers, so a discovery
// change is a contract change rather than a silent one. They describe one repository: a stamped
// consumer discovers its own entries, and the source-only fixture applies only where its generating
// payload-contract authority exists.
export const QUALITY_SELF_TEST_DISCOVERY_FIXTURE = {
  unit: [
    'issues/.scripts/audit-reference-index-drift.ts',
    'issues/.scripts/checkpoint-context-rotation.ts',
    'issues/.scripts/classify-merged-issue-roots.ts',
    'issues/.scripts/commit-reference-index-rows.ts',
    'issues/.scripts/fixer-watchdog.ts',
    'issues/.scripts/issue-master-context-statusline.ts',
    'issues/.scripts/issue-master-session-rotation.ts',
    'issues/.scripts/issue-master-session-start.ts',
    'issues/.scripts/issue-master-stop-hook.ts',
    'issues/.scripts/launch-agent.ts',
    'issues/.scripts/nudge-pane.ts',
    'issues/.scripts/pane-send.ts',
    'issues/.scripts/quality.ts',
    'issues/.scripts/verification.ts',
    'skills/consolidate-issues/scripts/cluster-open-work.ts',
    'skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts'
  ],
  full: [
    'issues/.scripts/atomic-rename-self-test.ts',
    'issues/.scripts/child-process-self-test.ts',
    'issues/.scripts/create-pairs.ts',
    'issues/.scripts/create-worktree.ts',
    'issues/.scripts/drill/drill.ts',
    'issues/.scripts/install-nudge-profile.ts',
    'issues/.scripts/issue-master-liveness.ts',
    'issues/.scripts/issue-master-watchdog.ts',
    'issues/.scripts/lifecycle.ts',
    'issues/.scripts/lifecycle/self-tests/broadcast-boundary-self-test.ts',
    'issues/.scripts/merge-drain.ts',
    'issues/.scripts/merge-finalize.ts',
    'issues/.scripts/pair-orchestrator.ts',
    'issues/.scripts/reap.ts',
    'issues/.scripts/task-recovery.ts',
    'skills/consult-issue/scripts/derive-series-markers.ts'
  ]
} as const;

export const QUALITY_BUILD_DISCOVERY_FIXTURE = [
  'issues/.scripts/assert-dependency-cruiser-analysis.ts',
  'issues/.scripts/assert-jscpd-analysis.ts',
  'issues/.scripts/audit-reference-index-drift.ts',
  'issues/.scripts/auto-commit-if-dirty.ts',
  'issues/.scripts/checkpoint-context-rotation.ts',
  'issues/.scripts/classify-merged-issue-roots.ts',
  'issues/.scripts/commit-reference-index-rows.ts',
  'issues/.scripts/create-pairs.ts',
  'issues/.scripts/create-worktree.ts',
  'issues/.scripts/drill/drill.ts',
  'issues/.scripts/format-staged-check.ts',
  'issues/.scripts/install-nudge-profile.ts',
  'issues/.scripts/issue-master-context-statusline.ts',
  'issues/.scripts/issue-master-liveness.ts',
  'issues/.scripts/issue-master-session-rotation.ts',
  'issues/.scripts/issue-master-session-start.ts',
  'issues/.scripts/issue-master-stop-hook.ts',
  'issues/.scripts/issue-master-watchdog.ts',
  'issues/.scripts/launch-agent.ts',
  'issues/.scripts/lifecycle.ts',
  'issues/.scripts/lifecycle/self-tests/broadcast-boundary-self-test.ts',
  'issues/.scripts/merge-branch.ts',
  'issues/.scripts/merge-drain.ts',
  'issues/.scripts/merge-finalize.ts',
  'issues/.scripts/nudge-pane.ts',
  'issues/.scripts/pair-orchestrator.ts',
  'issues/.scripts/pane-send.ts',
  'issues/.scripts/prune-worktree.ts',
  'issues/.scripts/quality.ts',
  'issues/.scripts/reap.ts',
  'issues/.scripts/resolve-worktree.ts',
  'issues/.scripts/task-recovery.ts',
  'issues/.scripts/verification.ts',
  'skills/consolidate-issues/scripts/cluster-open-work.ts',
  'skills/consolidate-issues/scripts/materialize-fixer-series.ts',
  'skills/consult-issue/scripts/derive-series-markers.ts',
  'skills/init-issues/scripts/payload-sync/quality-consumer-self-test.ts'
] as const;

// One shared machine budget for the aggregate gate, acquired by leaf command calls only, so a step
// awaiting its entry jobs never holds a permit. Bounded rather than machine-wide on purpose: the
// gate's heaviest entries build throwaway Git repositories, and an unbounded pool trades wall time
// for filesystem contention.
export const QUALITY_COMMAND_BUDGET = 12;

export const QUALITY_BUILD_FILES = [
  'assert-dependency-cruiser-analysis.ts',
  'assert-jscpd-analysis.ts',
  'audit-reference-index-drift.ts',
  'auto-commit-if-dirty.ts',
  'checkpoint-context-rotation.ts',
  'classify-merged-issue-roots.ts',
  'commit-reference-index-rows.ts',
  'create-pairs.ts',
  'create-worktree.ts',
  'drill/drill.ts',
  'format-staged-check.ts',
  'install-nudge-profile.ts',
  'issue-master-context-statusline.ts',
  'issue-master-liveness.ts',
  'issue-master-session-rotation.ts',
  'issue-master-session-start.ts',
  'issue-master-stop-hook.ts',
  'issue-master-watchdog.ts',
  'launch-agent.ts',
  'lifecycle.ts',
  'lifecycle/self-tests/broadcast-boundary-self-test.ts',
  'merge-branch.ts',
  'merge-drain.ts',
  'merge-finalize.ts',
  'nudge-pane.ts',
  'pair-orchestrator.ts',
  'pane-send.ts',
  'prune-worktree.ts',
  'quality.ts',
  'reap.ts',
  'resolve-worktree.ts',
  'task-recovery.ts',
  'verification.ts'
] as const;

export const QUALITY_MAINTAINER_FORMAT_PATHS = ['docs', 'issues/config.yaml', 'README.md'] as const;

export const QUALITY_MAINTAINER_DOCS_PATHS = ['skills/init-issues/scripts/doc-budget-lint.ts'] as const;

export const QUALITY_MAINTAINER_SELF_TEST_PATHS = [
  'issues/.scripts/assert-dependency-cruiser-analysis.ts',
  'issues/.scripts/assert-jscpd-analysis.ts',
  'issues/.scripts/auto-commit-if-dirty.ts',
  'issues/.scripts/format-staged-check.ts',
  'issues/.scripts/merge-branch.ts',
  'issues/.scripts/prune-worktree.ts',
  'herdr/plugin.ts',
  'skills/consult-issue/scripts/derive-series-markers.ts',
  'skills/init-issues/scripts/sync-payload.ts',
  'skills/init-issues/scripts/doc-budget-lint.ts'
] as const;

export const QUALITY_MAINTAINER_BUILD_PATHS = [
  'herdr/plugin.ts',
  'skills/consult-issue/scripts/derive-series-markers.ts',
  'skills/init-issues/scripts/sync-payload.ts',
  'skills/init-issues/scripts/doc-budget-lint.ts'
] as const;

export const QUALITY_PRETTIER_ARGS = ['--print-width', '120', '--single-quote', '--trailing-comma', 'none'] as const;
