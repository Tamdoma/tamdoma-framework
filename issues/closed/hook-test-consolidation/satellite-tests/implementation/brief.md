# Implementation brief: satellite-tests

## 1. Goal

Execute plan.md D1–D9: fold the 4 satellite input test files under `.claude/hooks/tests/` into per-module owner files (`<module>.test.ts`), verbatim case movement, no case lost, no hook behavior changed.

## 2. Acceptance criteria

1. After the change, each exercised source module has exactly one owner test file named `<module>.test.ts` under `.claude/hooks/tests/`, and none of the 4 input names remain: `satellite-approve-trust-boundary`, `satellite-network-paths`, `satellite-resume-force-reset`, `satellite-network-orchestrator-wrapper`.
2. All 22 input cases are present in owner files: `network-paths.test.ts` (1), `force-reset.test.ts` (4), `resolve-gate.test.ts` (4), `orchestrator-wrapper.test.ts` (11), `shared-promotion.test.ts` (2).
3. Each owner file passes in isolation: `bun test .claude/hooks/tests/<owner>.test.ts` from repo root, exit 0.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. No edited file imports `harness/test-harness` or `harness/asserts`, calls `process.exit`/`process.chdir`, or spawns a hook with the checkout as cwd.
6. `.claude/hooks/checksums.json` regenerated after the file moves (it pins test-file hashes).
7. The report carries the input→owner mapping with per-file case counts before and after.

## 3. Read-first list

- `issues/open/hook-test-consolidation/satellite-tests/{brief,design,plan}.md` — in the registered checkout `/home/ivan/Work/infra/tamdoma/framework`, not the worktree
- The 4 input files under `.claude/hooks/tests/`
- `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`)
- `.claude/hooks/infrastructure/shared-promotion.ts` (`resolveEffectiveOwnership`)
- `.claude/hooks/scripts/generate-checksums.ts`
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

All paths under `.claude/hooks/tests/`:

- `git mv satellite-network-paths.test.ts network-paths.test.ts` — rename only; update the `createTempProjectRoot('satellite-network-paths-')` prefix to `'network-paths-'`.
- `git mv satellite-resume-force-reset.test.ts force-reset.test.ts` — same, prefix `'force-reset-'`.
- `git mv satellite-approve-trust-boundary.test.ts resolve-gate.test.ts` — same, prefix `'resolve-gate-'`. All 4 cases stay (2 resolve-gate cases + 2 checkpoint-gate-rule trust-boundary cases share the fixture).
- `git mv satellite-network-orchestrator-wrapper.test.ts orchestrator-wrapper.test.ts`, prefix `'orchestrator-wrapper-'`, then split:
  - Move to new `shared-promotion.test.ts`: the two `resolveEffectiveOwnership` cases (`'a satellite handoff selecting that subroutine resolves workspace ownership from the subroutine'`, `'the same skill on the default route keeps shared ownership for the client-brand dispatch'`) plus everything they need — the `createTempProjectRoot` call, the `cpSync` of `design-create-design-system`, the `__satellite-token-test__` workspace package fixture (manifest.yaml, fixture blueprint with `route: satellite`, the two `.spec` state.md writes), the `satelliteHandoff()` helper, `REPO_ROOT`, the `SATELLITE_*` constants those cases/fixture use, the `resolveEffectiveOwnership` import, and `afterAll` cleanup. Prefix `'shared-promotion-'`.
  - Keep in `orchestrator-wrapper.test.ts`: the 4 wrapper-behavior cases and the 7 contract/doc assertions, with `writeFixture`/`writeJson`/`readLedger`/`readRepoFile`/`phaseContractRows` and the constants they still use. Audit which constants/imports become unused after the split and remove only those.
- `.claude/hooks/checksums.json`: regenerate via `bun .claude/hooks/scripts/generate-checksums.ts` as the last edit.

Interfaces: `bun:test` `test`/`expect`/`afterAll`/`beforeEach`; `createTempProjectRoot(prefix)` returns `{ root, cleanup() }`; `resolveEffectiveOwnership(handoff)` returns `{ ownership, source }`.

## 5. Do-not, reasons and exceptions

- Do not edit `shared-promotion-automation.test.ts`, `checkpoint-gate.test.ts`, or any test file outside the 4 inputs — they are sibling-leaf inputs; `shared-promotion.test.ts` is created fresh by this leaf (plan D4/D5).
- Do not change hook source, skill scripts, workspace scripts, `package.json`, `bunfig.toml`, tsconfigs, or harness files — design exclusions; tests adapt to current exports.
- Do not weaken, rewrite, or drop an assertion — cases move verbatim; a case that cannot pass in its owner is a mismatch with evidence, not an edit.
- Do not commit anything under `issues/` — artifacts live only in the registered checkout.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: sibling-claimed files and all non-test source are off-limits because ownership and behavior are locked by the design; verbatim movement protects criterion 2; the only exception to any exclusion is a revised brief from B.

## 6. Ordered steps

1. The three pure renames (criteria 1, 2): `git mv` + temp-prefix update; run each in isolation.
2. The wrapper split (criteria 1, 2): `git mv`, move the 2 ownership cases + their fixture into new `shared-promotion.test.ts`, prune now-unused imports/constants from `orchestrator-wrapper.test.ts`; run both in isolation.
3. `git mv` approve-trust-boundary → `resolve-gate.test.ts`; run in isolation.
4. Regenerate `checksums.json` (criterion 6).
5. Run the section-7 command; paste results.
6. Write the input→owner mapping lines into the report (criterion 7).

Advisory size: about 6 files, under 30 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify`

Per-file isolation runs in step order are `bun test .claude/hooks/tests/<owner>.test.ts` from the worktree root.

## 8. Done-when, evidence and report

All 7 acceptance criteria hold with pasted command evidence; the mapping lines name each input file, its owner(s), and case counts before/after.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
