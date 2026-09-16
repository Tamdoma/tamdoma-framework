# Review A: derived-schema-placeholder

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `d37684ccd` (branch `derived-schema-placeholder`, 2 files, +15)

## Scope check

Diff touches exactly the two planned files: `validate-placeholders.ts` (+3: import, comment, early return) and `write-lane-reachability.test.ts` (+12: require, one test). `classify-spec-bash-mutation.ts`, `index.ts` wiring, `validate-spec-path.ts`, and `admin-select-blueprint/SKILL.md` unchanged, matching D4 and the design exclusions. No AREA.md files in the diff; area-path check not applicable.

## Done-criteria verification

1. Root `.spec/schema.md` with `[YYYY-MM-DD]` + `lorem ipsum` allowed: test asserts `validatePlaceholders(<tempRoot>/.spec/schema.md, content).allowed === true` and `preWriteValidation('.spec/schema.md', content).allowed === true`. Pass.
2. Negative tests: nested `.spec/workspaces/website/deliverables/x/schema.md` → false; `.spec/config.md` → false. Both asserted in the same test. Pass.
3. `spec-bash-write-unresolved` coverage (`Bash classifier blocks invalid, traversal, unresolved, and opaque mutations`) passes unchanged: 35 pass, 0 fail in the file.
4. `bun run hooks:parity && bun run contracts:verify` → 13 pass, `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` warnings only).

## Live-contract checks

- `normalizeRepoRelative` (`infrastructure/paths.ts:84`) strips repo root, test spec root (`TAMDOMA_TEST_SPEC_ROOT` via `rootSpecDir`), leading `/` and `./`. Foreign-root paths keep interior segments (`/other/repo/.spec/schema.md` → `other/repo/.spec/schema.md`), so the match is root-scoped; a bare `endsWith` would have leaked. D1 holds.
- `validateOrchestratorWork` → `validateWritePath` calls `normalizeRepoRelative` (`validate-orchestrator-work.ts:296`) before `validatePlaceholders` runs in `preWriteValidation` (`index.ts:131-133` vs `index.ts:68`), so `repoRoot()` resolution failure already aborts the Write upstream. For Edit, `validateOrchestratorWork` early-returns, but a `repoRoot()` throw inside `validatePlaceholders` propagates to the same catch in `index.ts` that emits `pretool-write-error` and blocks — identical fail-closed outcome, no new failure domain. D2 holds.
- `.spec/schema.md` is already classified orchestrator-owned exact-match (`validate-orchestrator-work.ts:292`) and control-plane (`validate-spec-path.ts:336`), so the `preWriteValidation` end-to-end assertion proves the canonical Write path, not a bypass. D3 holds.
- Exemption is exact and case-sensitive, consistent with `matchesSpecPath(..., { exact: true })` semantics for the same artifact. No widening to the control-plane family.
- Spot check from the worktree root: `validatePlaceholders('.spec/schema.md', '[YYYY-MM-DD] lorem ipsum').allowed` → `true`; `validatePlaceholders('.spec/config.md', '[YYYY-MM-DD]').allowed` → `false`. Matches plan verification.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` → 35 pass, 0 fail, 576 expect() calls; new test `derived root schema is exempt from placeholder enforcement` present and passing.
- `bun run hooks:parity && bun run contracts:verify` → exit 0.
- `bun -e` spot check → `true false`.

## Findings

None.

## Verdict

ready

## Merge evidence

- Rebased `d37684ccd` onto `origin/main` `bf140b325` cleanly (no conflicts); rebased head `650b84f15`. Post-rebase `AKROGON_BASE`: `bf140b325bcffde9bf3a41bf8412516742558b30`.
- `bun run hooks:parity && bun run contracts:verify` → 13 pass, `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test_changed` with refreshed `AKROGON_BASE` → exit 0.
- `bun run hooks:selftest` → 1430 pass, 0 fail, 98 files.
- First push rejected non-fast-forward (remote moved to `925ac3152`); re-fetched, rebased cleanly to `8d9ee705d`, re-ran checks: parity+contracts exit 0, `test_changed` exit 0, selftest 1434 pass / 0 fail. Pushed `8d9ee705d` → `origin/main` fast-forward.
