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
          '(?:^|/)(?:issues/)?\\.scripts/drill/drill-provenance-fixture\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/assert-dependency-cruiser-analysis\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/audit-reference-index-drift\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/auto-commit-if-dirty\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/create-worktree\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/drill/drill\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master-context-statusline\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master-session-start\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master-stop-hook\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-branch\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-finalize\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/resolve-worktree\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/task-recovery\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/verification\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-drain/repository-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/pair-orchestrator/node-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reap/reap-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/reap/reap-execution\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/quality/quality-command\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/liveness-boundaries\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/session-registry-process\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/lane-launch\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/watchdog/escalation/escalation-delivery\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/broadcast-boundary\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/nudge/pane-host\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/pair-orchestrator/node-runtime\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/pair-orchestrator/watch-sources\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/drill/drill-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/board-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/issue-master/issue-master-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/merge-status-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/packet-worktree-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/repository-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/lifecycle/run-status-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-drain/merge-lane-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-drain/target-reap-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-finalize/merge-finalize-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merge-replay-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/merged-issue-root-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/submit-fixer-seed-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/pair-orchestrator/merge-collision-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/task-recovery/recovery-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/verification/verification-effects\\.ts$',
          '(?:^|/)(?:issues/)?\\.scripts/worktree-effects\\.ts$'
        ]
      },
      to: { path: '(?:^|/)(?:issues/)?\\.scripts/child-process\\.ts$' }
    },
    {
      name: 'liveness-ownership-is-below-liveness-policy',
      severity: 'error',
      comment:
        'Ownership classification is the lower liveness layer; policy may depend on ownership, never the reverse.',
      from: { path: '(?:^|/)issue-master/liveness-ownership\\.ts$' },
      to: { path: '(?:^|/)issue-master/liveness-policy\\.ts$', dependencyTypesNot: ['type-only'] }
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
      name: 'merge-domain-does-not-depend-on-drivers',
      severity: 'error',
      comment: 'Merge policy may consume lifecycle contracts but not pair, supervision, or nudge capabilities.',
      from: { path: '^issues/\\.scripts/merge-drain/' },
      to: { path: '^issues/\\.scripts/(?:pair-orchestrator|issue-master|nudge)(?:\\.ts|/)' }
    },
    {
      name: 'pair-domain-does-not-depend-on-supervisors',
      severity: 'error',
      comment:
        'Pair orchestration may consume lifecycle and merge contracts but not supervisory or nudge capabilities.',
      from: { path: '^issues/\\.scripts/pair-orchestrator/' },
      to: { path: '^issues/\\.scripts/(?:issue-master|nudge)(?:\\.ts|/)' }
    },
    {
      name: 'reap-uses-public-capability-contracts',
      severity: 'error',
      comment: 'Reap may consume lifecycle and pair contracts only through their public entry modules.',
      from: { path: '^issues/\\.scripts/reap(?:\\.ts|/)' },
      to: { path: '^issues/\\.scripts/(?:lifecycle|pair-orchestrator)/' }
    },
    {
      name: 'reap-internals-are-private',
      severity: 'error',
      comment: 'Other capabilities may consume reap only through its public entry module.',
      from: { path: '^issues/\\.scripts/', pathNot: '^issues/\\.scripts/reap(?:\\.ts|/)' },
      to: { path: '^issues/\\.scripts/reap/' }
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
