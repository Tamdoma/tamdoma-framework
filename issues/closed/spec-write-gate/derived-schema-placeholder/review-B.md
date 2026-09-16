# Review B: derived-schema-placeholder

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `d37684ccd` on `derived-schema-placeholder`

## Scope reviewed

Diff: `.claude/hooks/validation/validate-placeholders.ts` (+2 code lines, +1 import, +1 comment) and `.claude/hooks/tests/write-lane-reachability.test.ts` (+1 require, +1 test). No AREA.md files touched; `.claude/hooks/AREA.md` and `README.md` name the file only as a tree entry, so no doc/index update was owed.

## Findings

None.

Checks performed:

- **D1/D2 conformance.** `shouldEnforcePlaceholders` exempts via `normalizeRepoRelative(normalized) === '.spec/schema.md'`. Verified the normalization semantics in `infrastructure/paths.ts:84`: repo root and test spec root are stripped, leading slashes/`./` removed, and paths outside the repo root keep interior segments (`/other/repo/.spec/schema.md` → `other/repo/.spec/schema.md`), so the match is genuinely root-scoped. This is the same exact-match form `validate-orchestrator-work.ts:292` uses for the same artifact, satisfying the design's agreement requirement without widening to the control-plane family (`config.md` still blocked — pinned by the test).
- **No cycle / no new failure mode.** `infrastructure/paths.ts` does not import `validate-placeholders`. `repoRoot()` can throw on undetectable root, but `validateOrchestratorWork` already calls `normalizeRepoRelative` upstream in the same pipeline (`index.ts:133`), so this introduces no new abort path.
- **Criteria coverage.** Test asserts all four: nested `.spec/workspaces/website/deliverables/x/schema.md` blocked, `.spec/config.md` blocked, root `.spec/schema.md` allowed, and `preWriteValidation('.spec/schema.md', content)` allowed end-to-end. Assertions are real calls against the unit under test, not mocks. Red evidence in report: root case failed before the source edit.
- **Criterion 3 (existing test unchanged).** The `spec-bash-write-unresolved` spawned-hook test is untouched in the diff and passed in the full-file run (35 pass, 0 fail).
- **Design exclusions held.** `classify-spec-bash-mutation.ts`, `hooks/index.ts`, `validate-spec-path.ts`, `admin-select-blueprint/SKILL.md` all unchanged. Bash path for `.spec/schema.md` remains governed by the classifier's schema-map rule (`getSchemaForPath` returns null for `schema.md` → ALLOW), which the design marks intended.
- **Blocking checks.** `bun run hooks:selftest` → 1430 pass, 0 fail. `bun run hooks:parity && bun run contracts:verify` → 13 pass, `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` warnings unrelated).

## Verdict

ready
