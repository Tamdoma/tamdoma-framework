#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { assert } from './harness/asserts';
import { finish, test } from './harness/test-harness';

const PRELOAD_MODULE = './.claude/hooks/tests/harness/spec-sandbox-preload.ts';
const BASELINE_TARGETS: string[] = [
  '.claude/hooks/tests/test-effective-phases.ts',
  '.claude/hooks/tests/test-effective-phase-closure.ts',
  '.claude/hooks/tests/test-frontmatter-fence-closure.ts',
  '.claude/hooks/tests/test-integration-write-non-canonical.ts',
  '.claude/hooks/tests/test-write-lane-reachability.ts',
  '.claude/hooks/tests/test-declared-output-window.ts',
  '.claude/hooks/tests/test-hook-syntax.ts',
  '.claude/hooks/tests/test-analytics-config-contracts.ts',
  '.claude/hooks/tests/test-phase-actor.ts',
  '.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts',
  '.claude/hooks/tests/test-phase-advancement.ts',
  '.claude/hooks/tests/test-user-phase-gate.ts',
  '.claude/hooks/tests/test-engine-v2-smoke.ts',
  '.claude/hooks/tests/test-handoff-extraction.ts',
  '.claude/hooks/tests/test-handoff-schema-when-mode.ts',
  '.claude/hooks/tests/test-handoff-schema-verified-inputs.ts',
  '.claude/hooks/tests/test-handoff-schema-ownership.ts',
  '.claude/hooks/tests/test-handoff-schema-conformance.ts',
  '.claude/hooks/tests/test-input-manifest-vocabulary.ts',
  '.claude/hooks/tests/test-path-security-golden.ts',
  '.claude/hooks/tests/test-hook-runtime-overhead.ts',
  '.claude/hooks/tests/test-deliverable-verification-lifecycle.ts',
  '.claude/hooks/tests/test-parallel-with-phase-flow.ts',
  '.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts',
  '.claude/hooks/tests/test-handoff-resolver.ts',
  '.claude/hooks/tests/test-page-assembly-fidelity-carrier.ts',
  '.claude/hooks/tests/test-validate-handoff-schema-invariants.ts',
  '.claude/hooks/tests/test-producer-consumer-bindings.ts',
  '.claude/hooks/tests/test-context-embed-top-level-subroutine.ts',
  '.claude/hooks/tests/test-library-injection.ts',
  '.claude/hooks/tests/test-library-injection-regressions.ts',
  '.claude/hooks/tests/test-subagentstart-libraries.ts',
  '.claude/hooks/tests/test-spawn-gate-rule.ts',
  '.claude/hooks/tests/test-spawn-authorization-controls.ts',
  '.claude/hooks/tests/test-agent-lane-scope-tripwires.ts',
  '.claude/hooks/tests/test-resume-state-contract.ts',
  '.claude/hooks/tests/test-normalize-agent-canonicalization.ts',
  '.claude/hooks/tests/test-skill-invocation-guard.ts',
  '.claude/hooks/tests/test-scan-skill-shape.ts',
  '.claude/hooks/tests/test-scan-section-shape-alignment.ts',
  '.claude/hooks/tests/test-contracts-verify.ts',
  '.claude/hooks/tests/test-merge-docs-scripts.ts',
  '.claude/hooks/tests/test-rule-pipeline-order.ts',
  '.claude/hooks/tests/test-workflow-forbidden-phrases.ts',
  '.claude/hooks/tests/test-shared-promotion-automation.ts',
  '.claude/hooks/tests/test-phase-decomposition-rules.ts',
  '.claude/hooks/tests/test-verification-gates.ts',
  '.claude/hooks/tests/test-parallel-execution-mandate.ts',
  '.claude/hooks/tests/test-batch-prep-enforcement.ts',
  '.claude/hooks/tests/test-manifest-enforcement-batch.ts',
  '.claude/hooks/tests/test-workspace-pathing-migration.ts',
  '.claude/hooks/tests/test-workspace-state-scoping.ts',
  '.claude/hooks/tests/test-validate-mode-source.ts',
  '.claude/hooks/tests/test-migrate-mode-source.ts',
  '.claude/hooks/tests/test-migrate-patch-archive.ts',
  '.claude/hooks/tests/test-mode-drift-pretool.ts',
  '.claude/hooks/tests/test-shared-deliverables.ts',
  '.claude/hooks/tests/test-content-path-matching.ts',
  '.claude/hooks/tests/test-registry-path-normalization.ts',
  '.claude/hooks/tests/test-browser-packs-phase-field.ts',
  '.claude/hooks/tests/test-blueprint-extension-points.ts',
  '.claude/hooks/tests/test-extension-verify-gates.ts',
  '.claude/hooks/tests/test-extension-selection-flow.ts',
  '.claude/hooks/tests/test-browser-pack-schema.ts',
  '.claude/hooks/tests/test-secret-env-redactor.ts',
  '.claude/hooks/tests/test-secret-field-registry.ts',
  '.claude/hooks/tests/test-browser-recipe-schema.ts',
  '.claude/hooks/tests/test-browser-override-schema.ts',
  '.claude/hooks/tests/test-browser-run-manifest-schema.ts',
  '.claude/hooks/tests/test-recipe-pack-id-collision.ts',
  '.claude/hooks/tests/test-override-ref-integrity.ts',
  '.claude/hooks/tests/test-blueprint-pack-refs.ts',
  '.claude/hooks/tests/test-blueprint-call-refs.ts',
  '.claude/hooks/tests/test-hash-canonical.ts',
  '.claude/hooks/tests/test-phase-precondition.ts',
  '.claude/hooks/tests/test-satellite-approve-trust-boundary.ts',
  '.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts',
  '.claude/hooks/tests/test-satellite-resume-force-reset.ts',
  '.claude/hooks/tests/test-browser-policy-classifier.ts',
  '.claude/hooks/tests/default-browser-policy.test.ts',
  '.claude/hooks/tests/test-browser-path-policy.ts',
  '.claude/hooks/tests/test-browser-path-policy-hooks.ts',
  '.claude/hooks/tests/browser-default-chain.test.ts',
  '.claude/hooks/tests/test-browser-core-install.ts'
];
const SANCTIONED_ADDITIONS: string[] = [
  '.claude/hooks/tests/test-spec-sandbox-paths.ts',
  '.claude/hooks/tests/test-handoff-schema-delta.ts',
  '.claude/hooks/tests/test-fixture-consumer-state-isolation.ts',
  '.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts',
  '.claude/hooks/tests/test-hooks-selftest-hermeticity.ts',
  '.claude/hooks/tests/test-state-fixtures.ts',
  '.claude/hooks/tests/test-temp-project-root.ts',
  '.claude/hooks/tests/test-root-state-guard.ts',
  '.claude/hooks/tests/test-verify-script-graph.ts',
  '.claude/hooks/tests/test-satellite-network-paths.ts',
  '.claude/hooks/tests/test-blueprint-output-declarations.ts',
  '.claude/hooks/tests/test-inject-context.ts',
  '.claude/hooks/tests/test-batch-scripts.ts',
  '.claude/hooks/tests/test-fork-probe.ts',
  '.claude/hooks/tests/test-log-route.ts',
  '.claude/hooks/tests/test-phase-sequence-done-log.ts',
  '.claude/hooks/tests/test-task-notification.ts'
];

function bunfigFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') {
      continue;
    }
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (path.relative(process.cwd(), fullPath).replace(/\\/g, '/') === 'issues/worktrees') {
        continue;
      }
      files.push(...bunfigFiles(fullPath));
    } else if (entry.name === 'bunfig.toml') {
      files.push(fullPath);
    }
  }
  return files;
}

test('hooks:selftest keeps the preload boundary and target order exact', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  const entries = packageJson.scripts['hooks:selftest'].split(' && ');
  const targets: string[] = [];
  for (const entry of entries) {
    const preloadMatches = entry.match(/--preload/g) ?? [];
    assert(preloadMatches.length === 1, `expected exactly one --preload in: ${entry}`);
    const match = entry.match(/^bun --preload (\S+) (\S+)$/);
    assert(match !== null, `unexpected hooks:selftest entry shape: ${entry}`);
    assert(match[1] === PRELOAD_MODULE, `unexpected preload module in: ${entry}`);
    targets.push(match[2]);
  }
  const expected = [...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS];
  assert(
    JSON.stringify(targets) === JSON.stringify(expected),
    `hooks:selftest target drift: expected ${JSON.stringify(expected)}, got ${JSON.stringify(targets)}`
  );
  assert(
    packageJson.scripts['hooks:parity'] ===
      `bun --preload ${PRELOAD_MODULE} .claude/hooks/tests/test-enforcement-parity.ts`,
    `hooks:parity must use the per-command sandbox preload: ${packageJson.scripts['hooks:parity']}`
  );
});

test('no repository bunfig preloads the hook spec sandbox', () => {
  const offenders = bunfigFiles(process.cwd()).filter((filePath) =>
    fs.readFileSync(filePath, 'utf8').includes('spec-sandbox-preload')
  );
  assert(offenders.length === 0, `bunfig sandbox preload is forbidden: ${offenders.join(', ')}`);
});

finish();
