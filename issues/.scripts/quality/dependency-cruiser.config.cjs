module.exports = {
  forbidden: [
    {
      name: 'no-circular-runtime-dependencies',
      severity: 'error',
      comment: 'Runtime dependency direction must remain acyclic.',
      from: { pathNot: '(?:self-test|self-tests|test-harness|fixtures|(?:^|/)tests/)' },
      to: { circular: true, dependencyTypesNot: ['dynamic-import', 'type-only'] }
    },
    {
      name: 'child-process-imports-are-centralized',
      severity: 'error',
      comment: 'Direct child_process imports must use the shared child-process boundary.',
      from: { path: '(?:^|/)(?:issues/)?\\.scripts/', pathNot: '(?:^|/)(?:issues/)?\\.scripts/child-process\\.ts$' },
      to: { path: '^(?:node:)?child_process$' }
    },
    {
      name: 'child-process-capability-imports-are-adapted',
      severity: 'error',
      comment:
        'Governed modules must reach the shared subprocess boundary through their named capability adapter, never by importing child-process.ts directly.',
      from: {
        path: '(?:^|/)(?:issues/)?\\.scripts/',
        pathNot: [
          '(?:self-test|self-tests|test-harness|fixtures|(?:^|/)tests/)',
          '(?:^|/)(?:issues/)?\\.scripts/child-process\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/assert-dependency-cruiser-analysis\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/audit-reference-index-drift\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/auto-commit-if-dirty\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/create-worktree\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-branch\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-finalize\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/resolve-worktree\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/verification\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/quality/quality-command\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/broadcast-boundary\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/merge-status-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/repository-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/run-status-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-finalize/merge-finalize-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-replay-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merged-issue-root-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/akrogon\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/commit-lock\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/broadcast-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/fixture\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/item-start\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/materialize-pi-seats\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/proof-reader\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/proof-rules-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/runtime-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reconciler/transport\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/verification/recovery-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/verification/verification-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/worktree-effects\\.ts$'
        ]
      },
      to: { path: '(?:^|/)(?:issues/)?\\.scripts/child-process\\.ts$' }
    },
    {
      name: 'production-does-not-import-tests',
      severity: 'error',
      comment: 'Production scripts may not depend on any test-only module surface.',
      from: {
        path: '^issues/\\.scripts/',
        pathNot: '(?:self-test|self-tests|test-harness|fixtures|(?:^|/)tests/|(?:^|/)pane-refusal-cases\\.ts$)'
      },
      to: {
        path: '(?:self-test|self-tests|test-harness|fixtures|(?:^|/)tests/)',
        dependencyTypesNot: ['dynamic-import', 'type-only']
      }
    },
    {
      name: 'lifecycle-domain-is-independent',
      severity: 'error',
      comment: 'Lifecycle policy may not depend on orchestration, merge, supervision, or nudge capabilities.',
      from: { path: '^issues/\\.scripts/lifecycle/' },
      to: { path: '^issues/\\.scripts/(?:pair-orchestrator|merge-drain|issue-master|nudge)(?:\\.ts|/)' }
    },
    {
      name: 'payload-is-self-contained',
      severity: 'error',
      comment: 'Shipped payload modules may import only files inside the payload.',
      from: { path: '^skills/init-issues/payload/issues/\\.scripts/' },
      to: {
        pathNot: '^(skills/init-issues/payload/issues/\\.scripts/|node:)',
        dependencyTypesNot: ['core', 'npm', 'npm-dev', 'npm-optional', 'npm-peer', 'type-only']
      }
    }
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: ['issues/worktrees', 'issues/run/quality', 'issues/\\.scripts/\\.build-check', 'node_modules'],
    tsConfig: { fileName: process.env.ISSUES_QUALITY_TSCONFIG },
    tsPreCompilationDeps: true
  }
};
