# Brief 3: mechanical batch B — 47 files, test-inject-context … test-write-lane-reachability

## 1. Goal

Rename and convert the second mechanical batch (plan D2, D3): 47 files under `.claude/hooks/tests/` from `test-*.ts` to `<name>.test.ts`, harness → `bun:test`.

## 2. Acceptance criteria

1. Each of the 47 files exists as `<name>.test.ts` (strip `test-` prefix), old name gone.
2. Each file imports `test`/`expect` from `bun:test`, has no `harness/test-harness` or `harness/asserts` import, no `finish()`, no `process.exit`, no `require.main` footer, no self-executing runner tail.
3. Each converted file passes `bun test --isolate .claude/hooks/tests/<name>.test.ts` run from the repo root.
4. Module-scope code interleaved between `test()` calls moved into `beforeEach`/`beforeAll` or the test body — audited per file.
5. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D2/D3 assert-mapping table
- `.claude/hooks/tests/harness/{test-harness,asserts}.ts`
- `.claude/hooks/tests/state-fixtures.test.ts` + `temp-project-root.test.ts` (converted pattern — brief-1 output)
- Skill `ponytail.md`

## 4. Change list and needed interfaces

Files (all under `.claude/hooks/tests/`): inject-context, input-manifest-vocabulary, integration-write-non-canonical, library-injection-regressions, library-injection, manifest-enforcement-batch, merge-docs-scripts, migrate-mode-source, migrate-patch-archive, mode-drift-pretool, normalize-agent-canonicalization, override-ref-integrity, page-assembly-fidelity-carrier, parallel-execution-mandate, parallel-with-phase-flow, path-security-golden, phase-actor, phase-advancement, phase-decomposition-rules, phase-precondition, producer-consumer-bindings, recipe-pack-id-collision, registry-path-normalization, resume-state-contract, root-state-guard, satellite-network-orchestrator-wrapper, satellite-network-paths, satellite-resume-force-reset, scan-section-shape-alignment, scan-skill-shape, secret-env-redactor, secret-field-registry, shared-deliverables, shared-promotion-automation, skill-invocation-guard, spawn-authorization-controls, spawn-gate-rule, spec-sandbox-paths, subagentstart-libraries, user-phase-gate, validate-handoff-schema-invariants, validate-mode-source, verification-gates, workflow-forbidden-phrases, workspace-pathing-migration, workspace-state-scoping, write-lane-reachability — each `test-X.ts` → `X.test.ts`.

Same conversion rules as batch A: `bun:test` imports; assert map (`assertEqual`→`toBe`, `assertContains`→`toContain`, `assertNull`/`assertNotNull`→`toBeNull()`/`not.toBeNull()`, `assertDeepEqual`→`toEqual`, `assert`/`assertTrue`/`assertFalse`→`toBe(true/false)`); delete `finish()`/`process.exit`/`require.main`/runner tails; explicit `{ timeout }` on spawn-heavy tests; codemod under `/tmp` allowed and deleted after.

Note: `test-registry-path-normalization.ts` and `test-resume-state-contract.ts` already import `bun:test` — they still need the rename, `process.exit`/`finish` removal if present, and the ordering audit.

## 5. Do-not, reasons and exceptions

- Do not touch files outside the 47 listed — other batches own them (`test-enforcement-parity.ts`, git files, checkpoint-gate, lock-ownership, parallel-tracker, gates-integration, handoff-fixtures, workspace-paths, verify-script-graph, hooks-selftest-hermeticity, state-fixtures, temp-project-root, paragraph-rhythm, handoff-schema-blueprint-variant, satellite-token-*, satellite-approve-trust-boundary, batch-prep-enforcement, rule-pipeline-order, browser-default-chain.test.ts, default-browser-policy.test.ts, and all orphans).
- Do not delete `harness/test-harness.ts` or `harness/asserts.ts` — brief-6 owns.
- Do not change `package.json`, `bunfig.toml`, or harness files.
- Do not weaken a failing assertion — return a mismatch with evidence; exception is a revised brief from B.
- Keep `fixtures/` free of `*.test.ts`.

## 6. Ordered steps

1. `git mv` all 47 files to their new names.
2. Codemod mechanical transforms; per-file audit for interleaved module-scope code and spawn timeouts.
3. Run each file: `bun test --isolate .claude/hooks/tests/<name>.test.ts` from repo root; repair conversion defects within these files only.
4. Run the section-7 command.

Advisory size: ~47 files, under 60 turns. A file needing redesign rather than conversion returns as a mismatch.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All 47 files green individually + section-7 output pasted. Fill in below and return the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
