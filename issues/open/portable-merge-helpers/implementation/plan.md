# Implementation Brief

Issue root: `issues/open/portable-merge-helpers/`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: Promote the generic merge-time deterministic gates from `.claude/workflow/scripts/` into the portable, init-stamped `issues/.scripts/` payload, parameterized off `issues/config.yaml` grounding.
- **Execution outcome sought**: A freshly `init-issues`'d repo runs the reference-index drift audit and merged-root SWEEP classifier from `issues/.scripts/` with no framework-checkout dependency; `framework:verify` stays green; the LLM-native fallback is preserved.
- **Why this implementation matters now**: The de-framing pass bridged `merge-issue` to existence-check its helpers and fall back to LLM-native when absent — but the helpers never ship, so LLM-native is the *only* behavior consumer repos get. The portability contract is broken for `merge-issue` until the helpers travel in the payload like `lifecycle.ts` already does.
- **Constraints and exclusions**: Ship one generic parameterized script plus config data — no per-repo code generation; no `.claude/*` coupling in the payload; preserve the absent-helper / absent-opt-in LLM-native fallback; `classify-merge-for-docs-review` stays framework-internal.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Approval of this synthesized implementation plan promotes the issue to `I-ready` for execution by `implement-issue`.

## Implementation Scope

This is **one atomic, acceptance-coupled change around the payload boundary**, not a set of independent edits. `lifecycle.ts` is itself a payload file (`.claude/workflow/scripts/refresh-init-issues-payload.ts`), so adding `grounding.indexed_scopes` to its parser forces a re-stamp of both global trees in the *same* change; the audit genericization depends on that parser; and the two relocations break consumers that must be repointed before `framework:verify` can go green again. Ship it as one sequenced unit: schema change first (the dependency root), re-stamp + full verify last.

In scope:

- Relocate both promotable helpers into `issues/.scripts/`: `classify-merged-issue-roots.ts` (SWEEP classifier) and `audit-reference-index-drift.ts` (reference-index drift audit).
- Add `grounding.indexed_scopes` to `lifecycle.ts` `parseGrounding` and the framework's scopes to `issues/config.yaml`.
- Genericize `audit-reference-index-drift.ts` off config grounding (index path + indexed scopes), removing every `.claude/*` literal.
- Repoint consumers: `classify-merge-for-docs-review.ts` (`DiffEntry` import), `test-merge-docs-scripts.ts`, `package.json` (`docs:audit-drift`), `.claude/docs/reference-index.md` rows 237/239.
- Extend payload wiring: `PAYLOAD_FILES`, stamped-tree self-tests, both `init-issues` stamp lists.
- `merge-issue` prose in both global trees.

Out of scope:

- The rest of the de-framing pass (complete).
- Promoting `classify-merge-for-docs-review.ts` — stays framework-internal and LLM-native by default.
- Any behavior change to `merge-branch.ts`, `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts`.
- DRY refactor of duplicated `gitDiffEntries`/`normalizeRepoPath` beyond what relocation forces.

## Non-Goals

- No per-repo code generation by `init-issues`.
- No new abstraction layer for "checks"; reuse the existing payload-file mechanism.
- No `.claude/*` default baked into the promoted audit script.

## Deliverables

- Relocated origin `issues/.scripts/classify-merged-issue-roots.ts` (path-depth fixed, lifecycle import rewritten to `./lifecycle`).
- Relocated + genericized origin `issues/.scripts/audit-reference-index-drift.ts` (index path and indexed scopes sourced from config; no `.claude/*` literal; `--scope` retained as explicit override).
- New `grounding.indexed_scopes` field in `lifecycle.ts` `IssuesGroundingPaths` + `parseGrounding` (opt-in to the deterministic audit; `indexed_scopes ⟹ index` invariant; empty array malformed), with parser self-test cases.
- A new audit config-sourcing self-test case asserting resolved index/scopes routing.
- Framework scopes declared under `grounding.indexed_scopes` in `issues/config.yaml`.
- Updated `refresh-init-issues-payload.ts` (`PAYLOAD_FILES` extended; promoted-helper self-tests run in the stamped tree post-copy).
- Updated `~/.claude/skills/init-issues/SKILL.md` and `~/.codex/skills/init-issues/SKILL.md` "Script Stamp Rules" lists.
- Updated `test-merge-docs-scripts.ts` import paths and `readRepoFile` path lists.
- Updated `.claude/docs/reference-index.md` rows for the two promoted helpers.
- Updated `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` prose.
- Updated `package.json` `docs:audit-drift` path.
- Refreshed stamped payloads in both global trees with byte-identity assertions.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Genericization is green-but-unverified without a new self-test case.** Highest severity. `docs:audit-drift` runs only `--self-test`, and every audit self-test case feeds *explicit* scopes to the pure `auditReferenceIndexDriftFromInputs` against a `grounding: none` fixture (`.claude/workflow/scripts/audit-reference-index-drift.ts` lines 368, 378-417; `package.json` line 12). The new config→scopes/index resolution stays unexercised unless a self-test case parses a config carrying `indexed_scopes` and asserts the resolved routing. Both consultants converged on this as a named requirement. Smallest fix: the config-sourcing self-test in Step 4.
- **Stamp-list drift on the `~/.codex` copy.** Nothing machine-checks the two `init-issues` "Script Stamp Rules" lists against `PAYLOAD_FILES`; `docs:check-merge-recipe-coverage` validates only the `merge-issue` copies (`package.json` line 14). The refresh self-test extension catches a missing/broken stamped *file*; the manual list check catches a missing *list entry*. Both are needed; neither substitutes for the other.
- **Half-moved audit script fails at runtime, not parse time.** If `audit-reference-index-drift.ts` moves but `classify-merge-for-docs-review.ts`, `package.json`, or `test-merge-docs-scripts.ts` still import the old path, Bun fails at runtime. Repoint all consumers before re-stamp.
- **Over-editing test data.** It is easy to "fix" the path *strings* at `test-merge-docs-scripts.ts` lines 57/287/289 along with the real ones, silently weakening the framework-path-change tests. Only the import lines (5, 8) and the `readRepoFile` lists (96-119) move.
- **Re-stamp is mandatory, not optional.** Editing the `lifecycle.ts` parser without re-running `issues:refresh-init-payload` leaves the stamped trees byte-divergent, invisible until the next refresh asserts identity. Sequence the re-stamp inside this change.
- **Three scope-default sites.** Missing any one of `.claude/workflow/scripts/audit-reference-index-drift.ts` lines 197 (pure-function default param), 333 (CLI options init), or 359 (`parseArgs` fallback) when removing `DEFAULT_SCOPES` leaves a residual `.claude/*` literal or a silent fallback that defeats the de-framing goal.

## Ordered Execution Structure

Each numbered step is a coherent checkpoint. Both consultants converged on this spine; the fallback-ownership and self-test decisions below are settled (see `## Review Addendum`).

1. **Schema first, in `lifecycle.ts` (the dependency root).** Add `indexed_scopes?: string[]` to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts` lines 58-62). Extend `parseGrounding` (lines 166-182): parse via the existing `asStringArray`, throw when `indexed_scopes` is present but `index` is absent, throw on an empty array — mirroring the existing empty-array throws for `docs`/`surfaces` (lines 175-180). Add three self-test cases as inline `parseIssuesConfig` strings in the style of the existing docs-only / surfaces-only / empty-surfaces cases (lines 698-702): one positive round-trip with `index`+`indexed_scopes`; one `assertThrows` for `indexed_scopes` without `index`; one `assertThrows` for empty `indexed_scopes`. Use inline strings rather than editing the shared `fixtureConfigYaml` (lines 612-626) so its many consuming assertions are not perturbed.

2. **Declare the framework's scopes in `issues/config.yaml`.** Add `grounding.indexed_scopes` with the seven entries currently hardcoded as `DEFAULT_SCOPES` (`.claude/workflow/scripts/audit-reference-index-drift.ts` lines 36-44). `grounding.index` already exists. This is the framework repo opting into its own audit.

3. **Relocate `classify-merged-issue-roots.ts` (the clean helper, no genericization).** `git mv` into `issues/.scripts/`; rewrite the lifecycle import from `'../../../issues/.scripts/lifecycle'` to `'./lifecycle'` (line 6); change `defaultRoot()` from `path.resolve(__dirname, '../../..')` to `path.resolve(__dirname, '../..')` (lines 194-196). Run its `--self-test` (lines 374, 462) post-move.

4. **Relocate + genericize `audit-reference-index-drift.ts`.** `git mv`; apply the same import and `defaultRoot()` depth fixes (lines 6, 48-50). Keep the pure `auditReferenceIndexDriftFromInputs(base, head, content, entries, scopes)` signature intact — it is the tested unit — and push genericization into the CLI/resolver layer only. The CLI reads config, sources the index path from `grounding.index` and scopes from `grounding.indexed_scopes`. Remove the `REFERENCE_INDEX_PATH` literal (line 46) and `DEFAULT_SCOPES`, clearing **all three** scope-default sites: the pure-function default param (line 197), the CLI options init (line 333), and the `parseArgs` fallback (line 359). Keep `--scope` as the explicit override (lines 349-351). **Add a self-test case** parsing a config with `indexed_scopes` and asserting the resolved scopes/index routing — closes the highest-severity gap. Repoint the type-only `DiffEntry` import in `classify-merge-for-docs-review.ts` from `./audit-reference-index-drift` to `../../../issues/.scripts/audit-reference-index-drift` (line 5).

5. **Repoint the coverage that relocation breaks, before re-stamping.** In `test-merge-docs-scripts.ts`: change the two relocated imports (lines 5, 8) to `../../../issues/.scripts/...`; leave the two framework-internal imports (lines 6, 7) unchanged. Update the path **strings** for the relocated files inside the `verifyWiredScripts` list (lines 96-102) and the `workflowScripts` list (lines 112-119) to `issues/.scripts/...` — these drive `readRepoFile` (lines 51-53) and throw ENOENT otherwise. Do **not** touch the path strings at lines 57, 287, 289 — synthetic test *data* (diff-entry inputs and deliverable-parse inputs), not file reads. Update `docs:audit-drift` to `issues/.scripts/audit-reference-index-drift.ts --self-test` (`package.json` line 12). Repoint reference-index rows 237/239 to `issues/.scripts/...` and drop the "Tamdoma merge variants" wording (`.claude/docs/reference-index.md`).

6. **Payload + stamp lists.** Add both helpers to `PAYLOAD_FILES` (`.claude/workflow/scripts/refresh-init-issues-payload.ts` lines 9-16). Extend `runSelfTest` (lines 49-51), which today runs only `lifecycle.ts --self-test`, to also run each promoted helper's `--self-test` in the stamped directory — catches relative-import breakage that byte-identity alone does not. Add both helpers to the "Script Stamp Rules" list in `~/.claude/skills/init-issues/SKILL.md` and `~/.codex/skills/init-issues/SKILL.md`. Run `bun run issues:refresh-init-payload`.

7. **`merge-issue` prose, both trees.** Update the promoted-helper paths and reframe them from optional-per-repo to always-present-via-payload (audit gated on `grounding.indexed_scopes`) in `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`. The caller owns the gate: `merge-issue` decides whether to invoke the audit, and routes to LLM-native when the opt-in config is absent (it does not call a helper that would return a success-shaped empty report). Re-run `bun run docs:check-merge-recipe-coverage`.

8. **Full verification.** `bun run hooks:typecheck`, then `bun run framework:verify` (which reaches `test-merge-docs-scripts.ts` through `hooks:selftest` → `hooks:verify`, per `package.json` lines 8, 61, 43).

## Review Addendum

Both consultants converged on the execution spine. Three points needed explicit resolution; all are settled with no fork left for the operator:

- **Fallback ownership — caller gates, helper stays strict.** The decision whether to run the deterministic audit lives in `merge-issue` (the caller): when the opt-in config is absent it routes to LLM-native and does not invoke the helper. The helper, once actually asked to audit without `--scope`, requires a usable index path and scopes and must **not** emit a success-shaped empty report — it errors with a specific setup/invocation message. This fits the repo's no-silent-fallback style better than folding the skip into the helper's own output. (Claude adopted this split from Codex in rebuttal.)
- **Config-sourcing audit self-test is a named requirement, not an implied item.** Parser self-tests in `lifecycle.ts` and stamped-location `--self-test` runs are both necessary but neither exercises the audit's resolution-and-routing path (read config → index from `grounding.index`, scopes from `grounding.indexed_scopes` → run-vs-error). The new self-test in Step 4 closes it. (Codex accepted this from Claude in rebuttal.)
- **A1 opt-in precondition held exactly as the planning decision locked it.** The parser enforces `indexed_scopes ⟹ index` (scopes-without-index is malformed → hard error). The *absence* of `indexed_scopes` is the clean opt-out: `merge-issue` routes to LLM-native. Codex's "specific invocation error" is confined to the invoked-to-audit-but-unusable case; it must not become a hard error on the normal opt-out path. `grounding.index` keeps its independent role as the consult-issue grounding lookup surface, so coupling `index ⟹ scopes` would force every index-using repo into a merge-time audit it may not want — a portability regression.

### Review - Codex

- Last review date: 2026-06-08
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No contract findings. Focused verification passes; full `framework:verify` is blocked only by the pre-existing `contracts:verify` blueprint artifact-resolution findings reproduced in the control root.

#### Fix Checklist
- [x] No required implementation fixes identified in this contract review.
- [x] `framework:verify` failure triaged against the control root and confirmed baseline/unrelated.

### Review - Claude

- Last review date: 2026-06-08
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No implementation defects against the plan. All eight ordered execution steps verified directly on the live worktree surfaces, and every in-scope deterministic gate is green. The single unmet item — `framework:verify` green end-to-end — is blocked solely by the pre-existing `contracts:verify` blueprint artifact-resolution baseline, reproduced identically on `main` and not caused, touched, or worsened by this change.

#### Fix Checklist
- [x] No required implementation fixes identified in this contract review.
- [x] `framework:verify` failure independently reproduced on the control root (`main`): identical eight `unresolved-consumer-artifact`/`unresolved-source-artifact` findings in `landing-pages`/`website` blueprints; confirmed baseline and out of this issue's scope.

## Regression Checklist

- [x] `bun issues/.scripts/lifecycle.ts --self-test` — new `indexed_scopes` parser cases pass (positive round-trip; `indexed_scopes` without `index` throws; empty `indexed_scopes` throws).
- [x] `bun issues/.scripts/classify-merged-issue-roots.ts --self-test` from the new origin path.
- [x] `bun issues/.scripts/audit-reference-index-drift.ts --self-test` from the new origin path — including the new config-sourcing routing case.
- [x] All three audit scope-default sites cleared (lines 197, 333, 359); no `.claude/*` literal and no `DEFAULT_SCOPES`/`REFERENCE_INDEX_PATH` remain in the promoted audit.
- [x] In `test-merge-docs-scripts.ts`, only imports (5, 8) and the `readRepoFile` path lists (96-119) changed; test-data strings (57, 287, 289) untouched.
- [x] `bun run issues:refresh-init-payload` — byte identity asserted for `lifecycle.ts` and both helpers in both trees; stamped-tree `--self-test` passes for both promoted helpers.
- [x] Both `init-issues` "Script Stamp Rules" lists name the promoted helpers (manual — not machine-checked; the `~/.codex` copy is the easy miss).
- [x] `bun run docs:check-merge-recipe-coverage` green against both `merge-issue` copies.
- [x] `bun run hooks:typecheck`.
- [ ] `bun run framework:verify` green end-to-end. QA note: left unchecked because this still fails at baseline `contracts:verify` blueprint artifact-resolution findings, reproduced in the control root and unrelated to this implementation.

## Rollout Notes

- The change is atomic: the `lifecycle.ts` parser edit and the payload re-stamp must land together, because `lifecycle.ts` is a payload file and a stamped tree diverges silently until the next refresh asserts identity.
- Manual portability proof (optional but recommended): in a scratch repo, `init-issues` with a `grounding.index` + `grounding.indexed_scopes`, confirm the promoted helpers run from `issues/.scripts/` with no `.claude/workflow/scripts/` present; confirm a `grounding: none` or index-only repo skips the audit cleanly via the caller.
- Operator-elected de-risk fallback (C2, not the default): promote only `classify-merged-issue-roots.ts` this pass and defer the audit. It satisfies only half the Decision trigger and leaves the audit consumer-broken, so it is a two-pass split, not a reduction of the goal.

## Done Means

The promoted helpers ship through the stamped payload, are genericized off config data (not per-repo generated code), pass byte-identity and self-test in both global trees, are referenced correctly by `merge-issue` and the reference index, and `framework:verify` is green — with the LLM-native fallback preserved for repos that lack a helper or the `grounding.indexed_scopes` opt-in, the deterministic audit's config-sourcing path covered by a self-test, and a config declaring `indexed_scopes` without `index` failing as a hard setup error.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/classify-merged-issue-roots.ts`
- `issues/.scripts/audit-reference-index-drift.ts`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `.claude/workflow/scripts/refresh-init-issues-payload.ts`
- `.claude/hooks/tests/test-merge-docs-scripts.ts`
- `.claude/docs/reference-index.md`
- `package.json`
- `~/.claude/skills/init-issues/SKILL.md`
- `~/.codex/skills/init-issues/SKILL.md`
- `~/.claude/skills/merge-issue/SKILL.md`
- `~/.codex/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

- **Seed "promote verbatim" vs. path-depth coupling (diverged).** Both helpers import `'../../../issues/.scripts/lifecycle'` and use `defaultRoot()` = `'../../..'`. Relocating into `issues/.scripts/` forces `'./lifecycle'` and `'../..'`; verbatim promotion is impossible.
- **Audit genericization vs. unexercised config path (diverged).** `docs:audit-drift` is `--self-test`-only and every case feeds explicit scopes against a `grounding: none` fixture; the config→scopes/index resolution is green-but-unverified until the new self-test case is added.
- **`classify-merge-for-docs-review.ts` `DiffEntry` import (diverged).** Imports the type from `./audit-reference-index-drift`; breaks if `audit` relocates while this file stays framework-internal. Repoint, type-only, no shared-type relocation.
- **reference-index row 237 wording (diverged).** Describes the audit as "for Tamdoma merge variants" — repo-specific, contradicts genericization.
- **merge-issue prose framing (diverged).** Frames helpers as optional-per-repo at `.claude/workflow/scripts/`; promotion changes them to always-present-via-payload — a semantic change beyond a path swap, gated in two global trees by `docs:check-merge-recipe-coverage`.
- **reference-index already indexes `issues/.scripts/lifecycle.ts` (confirmed, line 335).** Repointing promoted-helper rows to `issues/.scripts/` is consistent precedent.

## Addendum Log

- Implementation scaffold created during seed import; awaited planning approval.
- Implementation synthesis: judged both independent implementation positions plus both rebuttal addendums (authorship-neutral) against the live surfaces and the inherited locked planning decision (A1 opt-in / B1 / C1). Both consultants converged on the execution spine; resolved the three live points — caller-gates/helper-stays-strict fallback ownership (adopted from Codex), the config-sourcing audit self-test as a named requirement (adopted from Claude), and the A1 opt-in precondition held as locked. No fork left for the operator; phase awaits approval to begin execution.
- 2026-06-08 Codex / GPT-5 Codex QA review: checked the implementation against the contract, verified the promoted helpers, config-sourced worktree audit path, payload byte identity, global stamp lists, merge-issue prose, recipe coverage, and hooks typecheck. No implementation defects found; `framework:verify` remains unchecked because the only known failure is the baseline `contracts:verify` blueprint artifact-resolution failure reproduced in the control root.

## Merge Blocked (2026-06-08)

`merge-issue` halted in NORMALIZE; issue held in `D-merge`, branch `worktree-portable-merge-helpers` preserved, issue folder preserved. Broken handoff: the implementation deliverables and the final check-issue reviews were authored in the worktree but never committed to the branch. Evidence:

- Worktree branch tip `1ed62dd5` is an ancestor of `main` (`4b0d1ee3`); `merge-branch.ts` returns `{type: fast-forward, commits: 0}` — nothing to merge.
- Deliverables absent from `main` HEAD: `issues/.scripts/audit-reference-index-drift.ts`, `issues/.scripts/classify-merged-issue-roots.ts` do not exist; `issues/config.yaml` has no `grounding.indexed_scopes`.
- All deliverables sit uncommitted in the worktree working tree (relocated scripts + `lifecycle.ts`, `config.yaml`, `package.json`, `test-merge-docs-scripts.ts`, `classify-merge-for-docs-review.ts`, `refresh-init-issues-payload.ts`, `reference-index.md`).
- `auto-commit-if-dirty.ts` refuses because lifecycle `implementation/plan.md` is dirty in the worktree; that worktree `plan.md` is richer than this control-root copy (it carries both the Codex and Claude check-issue reviews marking the issue `C-ready` / merge-ready).
- Only lifecycle `state.yaml` commits (`9adfd85b`, `4b0d1ee3`) reached `main`; no deliverable commit exists.

Proceeding would have fast-forwarded 0 commits and FINALIZE would have pruned the worktree and deleted the issue folder, destroying the sole copy of the implementation and review record. Resolved 2026-06-08 on operator approval: the worktree deliverables were committed onto the branch as `c895c489`, the worktree `plan.md` Codex+Claude review content was reconciled into this control-root copy, and the merge was resumed (rebase branch onto `main` → fast-forward).
