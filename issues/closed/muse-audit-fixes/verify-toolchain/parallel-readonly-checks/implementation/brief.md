# Implementation brief: parallel-readonly-checks

Single unit. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/parallel-readonly-checks`.

## 1. Goal

Parallelize the read-only typecheck/lint steps already inside `framework:verify:core` with `bun run --parallel`, per plan decisions D1–D6. No check added or removed; the root state guard still wraps only the outer `framework:verify`.

## 2. Acceptance criteria

1. `framework:verify:core` runs the same script set as before, with `skills:typecheck`, `fingerprint:typecheck`, `lint` moved into one `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint` step placed immediately after `bun run hooks:verify:core`; their three sequential `bun run` steps are removed. Every other step unchanged.
2. A disposable package fixture test runs the same `bun run --parallel --no-exit-on-error` form through the guard with one child failing early and one still running; parent exits nonzero only after the still-running child's side effect lands. Exit policy `--no-exit-on-error` is stated in the test name/assertions.
3. `hooks:verify:core` still contains `bun run hooks:typecheck` (standalone `bun run hooks:verify` keeps running it); `framework:verify:core` contains no standalone `bun run hooks:typecheck`.
4. `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` passes; no nested guard invocation.
5. Changed-test command (section 7) exits 0.

## 3. Read-first

- `package.json` — the four verify scripts.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — guard contract.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — copy its `withProjectRoot`/`runGuard`/`occurrences` patterns; extend `runGuard` with an optional `cwd` param defaulting to `sourceRoot`.
- `.claude/hooks/scripts/generate-checksums.ts` — covers `tests/**.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

Verified fact (bun 1.4.0, probed): default `--parallel` SIGINTs surviving children on first failure; `--no-exit-on-error` runs all to completion and exits with the failing child's code. Do not re-probe.

## 4. Change list and needed interfaces

- `package.json`: rewrite `framework:verify:core` per criterion 1. Touch nothing else.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`:
  - Extend `runGuard(root, command, args)` with optional `cwd: string = sourceRoot`.
  - New test in `root-state-guard` describe: fixture `package.json` in the tmp root with scripts `verify:core` = `bun run --parallel --no-exit-on-error fail-fast slow-ok`, `fail-fast` = `bun -e "process.exit(7)"`, `slow-ok` = `bun -e` writing `slow-done.txt` in cwd after ~1500ms. Run `runGuard(root, 'bun', ['run', 'verify:core'], root)`. Assert status `toBe(7)`, `slow-done.txt` exists under root, stderr has no `preservation violation`. Pass an explicit timeout (e.g. `}, 20000)`).
  - New assertions in `verify-script-graph` describe: `framework:verify:core` contains the parallel invocation exactly once; zero occurrences of `bun run skills:typecheck`, `bun run fingerprint:typecheck`, `bun run lint`, `bun run hooks:typecheck`; `hooks:verify:core` contains `bun run hooks:typecheck &&`.
- `.claude/hooks/checksums.json`: regenerate last via `bun .claude/hooks/scripts/generate-checksums.ts`.

## 5. Do-not, reasons and exceptions

- Do not add `ahrefs:typecheck` or any new check; foreclosed by the locked design. No exception.
- Do not lift `hooks:typecheck` out of `hooks:verify:core`; that would duplicate it and break standalone `hooks:verify`. No exception.
- Do not edit `framework:verify`, `hooks:verify`, or `hooks:verify:core` scripts; guard placement is locked. No exception.
- Do not parallelize test suites or add a devDependency; design excludes both. No exception.
- Do not weaken or remove existing test assertions. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: the exclusions above exist because the design locks check coverage, guard placement, and dependency policy; the only exception to any of them is a revised brief from B.

## 6. Ordered steps

1. Record the current `framework:verify:core` string verbatim for the report's before-list.
2. Add the new test and assertions to `run-with-root-state-guard.test.ts` (criteria 2, 3, 4). Run `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`; the new structural assertions must be red, everything else green. Paste red output.
3. Edit `package.json` `framework:verify:core` per criterion 1. Rerun the same test file green. Paste green output.
4. Run the section 7 changed-test command.
5. Regenerate `.claude/hooks/checksums.json` (last write under `.claude/hooks/`).
6. Record the new `framework:verify:core` string verbatim for the report's after-list.

Advisory size: 2 files plus regenerated checksums, under 15 turns.

## 7. Commands

Changed-test command (run with the env var set):

```text
AKROGON_BASE=3d2c2b9870c77b5b578c4bad92d54f17c8487d53 bun run hooks:parity && bun run contracts:verify
```

Targeted verification (criteria 2–4), from the worktree root:

```text
bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts
```

Do not run `hooks:selftest` or `framework:verify`; B runs the full suite after.

## 8. Done-when, evidence and report

All five criteria hold, the targeted file is green, the changed-test command exits 0, and checksums are regenerated, with pasted command results and the verbatim before/after `framework:verify:core` strings.

Changed files and reasons: `package.json` (criterion 1: `framework:verify:core` moved `skills:typecheck`, `fingerprint:typecheck`, `lint` into `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint` after `bun run hooks:verify:core`, sequential copies removed); `.claude/hooks/tests/run-with-root-state-guard.test.ts` (criteria 2–4: `runGuard` gained optional `cwd`, new guarded parallel fixture test asserting exit 7 + `slow-done.txt` side effect + no preservation violation, new script-graph assertions for the parallel group and standalone `hooks:typecheck`); `.claude/hooks/checksums.json` (regenerated last, 204 checksums).
Tests run: `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` red before package edit (22 pass, 1 fail: parallel-invocation assertion), green after (23 pass, 0 fail). `AKROGON_BASE=3d2c2b9870c77b5b578c4bad92d54f17c8487d53 bun run hooks:parity && bun run contracts:verify` exit 0 (13 parity pass; contracts ok, pre-existing backlink warnings). B reran both: same result. `bun run hooks:selftest` 1376 pass, 0 fail. `bun run hooks:verify` exit 0, `hooks:typecheck` ran as first step of `hooks:verify:core` (criterion 3). `bun run framework:verify` exercised the parallel group: `skills:typecheck` and `fingerprint:typecheck` done, `lint` exited 1 on pre-existing errors, parent exited 1 after all children settled (policy verified live).
Before `framework:verify:core` (sequential): `bun run hooks:verify:core && bun run skills:typecheck && bun run fingerprint:typecheck && bun run contracts:verify && bun run skills:scan && bun run sections:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run validators:verify-mockup-coverage-fixtures && bun run validators:verify-render-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures && bun run validators:verify-repo-paths-fixtures && bun run validators:verify-motion-vocabulary-fixtures && bun run test:motion-coverage && bun run test:mockup-prefix && bun run test:script-execution-gate && bun run validators:verify-secret-env && bun run validators:verify-secret-env-index && bun run test:ahrefs-env-runner && bun run test:ahrefs-client && bun run test:index-urls-runner && bun run test:content-quality && bun run test:report-coverage && bun run test:redirect-continuity && bun run test:local-business-coverage && bun run test:markdown-field-coverage && bun run test:canonical-section-coherence && bun run test:composition-rules && bun run test:section-required-fields && bun run test:section-content-purity && bun run test:canonical-data-sources && bun run test:n1-content-source && bun run test:analytics-id-gate && bun run test:gtm-import-gate && bun run test:analytics-apply-gate && bun run test:schema-conformance && bun run test:sitemap-finalizer && bun run test:site-url && bun run test:sitemap-shape && bun run test:nav-closure && bun run test:nonindexable-archetypes && bun run test:section-traceability && bun run integrations:verify && bun run test:integrations && bun run test:audit-design-impeccable && bun run test:factory-update-delta-scan && bun run test:schema-version-gate && bun run test:schema-version-bumps && bun run test:pre-update-risk-scan && bun run test:fetchmerge-root-artifacts && bun run test:apply-framework-update-reconcile && bun run test:satellite-network-blueprint && bun run test:satellite-network-paths && bun run test:mockup-refine && bun run test:lens-connector && bun run test:cf-workers-deploy && bun run test:token-contrast && bun run lint`
After `framework:verify:core`: `bun run hooks:verify:core && bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint && bun run contracts:verify && bun run skills:scan && bun run sections:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run validators:verify-mockup-coverage-fixtures && bun run validators:verify-render-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures && bun run validators:verify-repo-paths-fixtures && bun run validators:verify-motion-vocabulary-fixtures && bun run test:motion-coverage && bun run test:mockup-prefix && bun run test:script-execution-gate && bun run validators:verify-secret-env && bun run validators:verify-secret-env-index && bun run test:ahrefs-env-runner && bun run test:ahrefs-client && bun run test:index-urls-runner && bun run test:content-quality && bun run test:report-coverage && bun run test:redirect-continuity && bun run test:local-business-coverage && bun run test:markdown-field-coverage && bun run test:canonical-section-coherence && bun run test:composition-rules && bun run test:section-required-fields && bun run test:section-content-purity && bun run test:canonical-data-sources && bun run test:n1-content-source && bun run test:analytics-id-gate && bun run test:gtm-import-gate && bun run test:analytics-apply-gate && bun run test:schema-conformance && bun run test:sitemap-finalizer && bun run test:site-url && bun run test:sitemap-shape && bun run test:nav-closure && bun run test:nonindexable-archetypes && bun run test:section-traceability && bun run integrations:verify && bun run test:integrations && bun run test:audit-design-impeccable && bun run test:factory-update-delta-scan && bun run test:schema-version-gate && bun run test:schema-version-bumps && bun run test:pre-update-risk-scan && bun run test:fetchmerge-root-artifacts && bun run test:apply-framework-update-reconcile && bun run test:satellite-network-blueprint && bun run test:satellite-network-paths && bun run test:mockup-refine && bun run test:lens-connector && bun run test:cf-workers-deploy && bun run test:token-contrast`
Same 56 checks in both lists; only grouping of the three read-only steps changed. Exit policy: `--no-exit-on-error` (stated and verified by the fixture test and the live run).
Known limitations: `bun run lint` fails at base 3d2c2b98 with pre-existing biome errors in untouched files (verified identical with the diff stashed), so `framework:verify` exits 1 at the lint child; every other step is unaffected and the parallel mechanism itself is verified. Nit, not a leaf defect. Worktree needed `bun install` (no node_modules at creation).
Unverified criteria: none
