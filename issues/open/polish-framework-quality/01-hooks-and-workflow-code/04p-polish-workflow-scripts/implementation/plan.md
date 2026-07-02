# Implementation Plan

Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/`
Status: synthesized; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish `.claude/workflow/scripts/` (7 TS files, ~2.4k lines) of merge/docs/contracts tooling to `.claude/docs/quality-standards.md` Part I.
Execution outcome sought: every gate and self-test green with verdicts identical to baseline; script behavior byte-for-byte preserved; parity note per changed file.
Why this implementation matters now: these scripts gate merges, docs review, and contract verification; they are operator-facing tooling that must stay trustworthy through the polish.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2, 4, 6 (cold paths — free wins only), 7, 8, 9, 15 (sync-lane byte-identity), 16 (operator approval for behavior-adjacent one-liners), 20 (full uniform depth) bind in full; `issues/.scripts/` is leaf 17's territory; all matched output and CLI contracts frozen.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

Six files edited under `.claude/workflow/scripts/`: `generate-skill-deps.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, `git-executor.ts`, `test-satellite-network-blueprint.ts`, `contracts-verify.ts`. `pull-init-issues-payload.ts` stays byte-identical (Locked Decision 15). Code edits happen in the issue worktree; consult artifacts, parity notes, this plan, and lifecycle state stay in the primary checkout.

Lane taxonomy: `contracts-verify.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, `generate-skill-deps.ts` are behavior lanes (output-frozen polish); `git-executor.ts` is a local cleanup lane with a focused test gate (`hooks:test-git`, never a live queue drain); `test-satellite-network-blueprint.ts` is the structural-refactor lane (the `validateFixtureBehavior` factoring), not a behavior lane.

## Non-Goals

- No output-format, exit-code, or classification changes; no new script capabilities.
- No edits to fixtures under `.claude/workflow/fixtures/`.
- No touching `pull-init-issues-payload.ts` semantics — leaf 17 depends on it exactly as-is.
- No cross-territory dedup: `splitMarkdownRow` and the third `normalizeRepoPath` copy in `issues/.scripts/audit-reference-index-drift.ts` are recorded, not touched.
- No behavior change to error paths, path anchoring, or shared-state mutation without operator approval (Decision 16) or a deferred finding.
- No §11 performance change requiring measurement to justify — cold paths never earn before/after numbers (Decision 6, Part III rule 7).

## Deliverables

- Polished TS for six files with a parity note per changed file.
- Captured verbatim baselines for all nine verification lanes, plus baseline and final global-mirror line counts.
- The frozen-surface inventory below, used as the mechanical diff-audit target list.
- A completed deferred-findings ledger (see `## Deferred-Findings Ledger`).
- The recorded operator verdict on the `process.cwd()` → `__dirname` anchor (gate G1).
- Cross-leaf tripwire notes delivered to leaf 15 and leaf 17 plans.
- Index-row updates only where purposes changed (expected: none).

## Risks

- The `assertNever` trap: the `(signal as any).action` default branch does three observable things — logs `[git-executor] Unknown action: …`, sets `success = true`, and thereby removes the corrupt signal from the queue. Canonical `never` exhaustiveness throws and would change all three behaviors on out-of-contract queue input. Stage B6 pins the required behavior; throw-vs-log goes to the deferred ledger under Decision 16 (`.claude/workflow/scripts/git-executor.ts:385`).
- `normalizePhase` restructuring breaks the blueprint fixture via the ordering-sensitive `JSON.stringify` comparison; the field-order constraint comment must land in the same change as any edit to that file (`test-satellite-network-blueprint.ts:213`).
- Recipe-coverage verdicts depend on machine state outside the repo (`~/.claude` and `~/.codex` mirrors) while sibling leaves are in flight; baseline AND final mirror line counts are the only defense against misattributing an environment shift to this leaf.
- Baselines are platform-bound: `contracts-verify.ts` composes paths with `path.sep`, so baseline and final runs must happen on the same machine (`contracts-verify.ts:266`).
- `generate:deps` is a writing probe: every run is diff-audited; any pre-existing drift in `.claude/workflow/skill-dependencies.yaml` is restored and logged as a pre-existing finding, never absorbed into this leaf's diff.
- Executing from a stale brief: this plan supersedes the scaffold; execution follows the ordered structure below, not memory.

## Ordered Execution Structure

**Stage A — baselines (unconditional; no operator gate).** Baselines describe current behavior and run before and independently of any approval verdict.

1. Run and capture verbatim: `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload` (separate explicit entry — it is not chained by `framework:verify`), `test:satellite-network-blueprint`, `hooks:test-git`, `hooks:typecheck`, plus direct `--self-test` invocations of `classify-merge-for-docs-review.ts` and `check-merge-recipe-coverage.ts`.
2. Record line counts of both global merge-issue SKILL.md mirrors alongside the recipe-coverage baseline.
3. Run `generate:deps` once with a diff audit of `.claude/workflow/skill-dependencies.yaml`; restore any drift and log it as pre-existing.
4. Build the exported-symbol/importer map: `contracts-verify.ts` exports consumed by `.claude/hooks/tests/test-contracts-verify.ts`; git-executor's `{ main, executeBranch, executeCommit, executeMerge, isEligibleFile }` consumed by `.claude/hooks/tests/test-git-executor.ts`; `generateYaml`/`collectSkillContracts`/`loadExistingDeps` consumed by `contracts-verify.ts`.

**Gate G1 — operator verdict, immediately before Stage B1.** Record the operator's verdict on `process.cwd()` → `__dirname` in `generate-skill-deps.ts:15` under `## Review Addendum`. The gate blocks only whether the B1 edit ships the anchor change; it does not block baselines or any other file. Unapproved or unanswered means the anchor stays unchanged and the item moves to the deferred ledger.

**Stage B — per-file polish in this order.** After each file: `hooks:typecheck` plus that file's own lane green before the next file, and a parity note written for the file. These per-file verification gates and parity notes are contractual. One commit per file is the recommended default (it makes a parity failure bisectable to one file), but commit granularity is implementer discipline, not a plan requirement.

1. **B1 `generate-skill-deps.ts`**: export `ExistingProducerEntry`/`ExistingDeps`; Part I pass; the blind `yaml.load(...) as ExistingDeps` cast and the metadata-wiping broad catch stay as deferred findings (boundary-validation changes are behavior changes); apply the `__dirname` anchor only if G1 approved it, with its own parity note stating the intended write-target change. Lane: `hooks:typecheck` + diff-audited `generate:deps` probe.
2. **B2 `classify-merge-for-docs-review.ts`**: Part I pass; `parseArgs` stays per-file (Decision 5); trigger body-vs-subject mismatch stays deferred. Lane: `docs:classify-merge` + `--self-test`.
3. **B3 `check-merge-recipe-coverage.ts`**: Part I pass; `KNOWN_COVERAGE` byte-untouched. Lane: `docs:check-merge-recipe-coverage` + `--self-test`.
4. **B4 `normalizeRepoPath` input-domain proof attempt** (must precede B5): enumerate every call site of the test-satellite variant and show whether padded or leading-slash inputs can occur; record the outcome either way.
5. **B5 shared-module decision point**: create the in-leaf shared module only if it houses `assert`, `defaultRoot`, AND the proven `normalizeRepoPath` (≥3-member rule, Decision 3); otherwise leave the two byte-identical pairs duplicated and write the one-line deferred entry.
6. **B6 `git-executor.ts`**: local cleanups only (`let`→`const` and similar); no stdout/stderr line added or removed; in-place `getGitState()`/`setGitState()` mutation untouched and deferred. The `signal as any` fix is stated as required behavior, not a prescribed shape: any typed expression qualifies that removes the `any` while keeping the `[git-executor] Unknown action:` log line and the `success = true` continuation (signal removed from queue) byte-stable — the reference implementation is a narrowly-typed cast with a why-comment; if no typed expression preserves that behavior cleanly, defer the whole item under Decision 16. Throw-vs-log on corrupt queue input goes to the deferred ledger in every outcome. Lane: `hooks:test-git`.
7. **B7 `test-satellite-network-blueprint.ts`** (structural-refactor lane): factor `validateFixtureBehavior` into the in-file `validateXxx(): Result` pattern without altering result names or order; add the `normalizePhase` field-order constraint comment in the same change; verify fixture cleanup under `.spec/workspaces/seo/deliverables/...` after the run. Lane: `test:satellite-network-blueprint`.
8. **B8 `contracts-verify.ts` last** (largest, most output-frozen): replace the narrow `ExistingProducerEntry`/`ExistingDeps` redeclarations with type-only imports from the producer; Part I pass; `path.sep` composition untouched. Lane: `contracts:verify` + `.claude/hooks/tests/test-contracts-verify.ts`.

**Stage C — final verification and closure.**

1. Full suite green: `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `hooks:typecheck`, `hooks:test-git`, `test:satellite-network-blueprint`, `framework:verify` — verdicts identical to Stage A baselines.
2. Re-record both global-mirror line counts; any shift from baseline must be attributed to a sibling leaf with evidence before the recipe-coverage verdict is trusted.
3. `git --no-pager diff` audited line-by-line against `## Frozen-Surface Inventory`.
4. `pull-init-issues-payload.ts` diff empty.
5. Parity notes complete; deferred-findings ledger finalized; tripwire notes written into leaf 15 and leaf 17 plans.

## Frozen-Surface Inventory

The mechanical diff-audit target list; every item byte-identical after Stage B:

- Stdout contracts: `contracts: ok`, `contracts: verify skipped (…)`, the `contracts: verify failed - …` stderr family, `check-merge-recipe-coverage: self-test ok`, `classify-merge-for-docs-review: self-test ok`, the `[git-executor]` line prefix (no line added or removed), `PASS|FAIL <name>: <detail>` rows.
- Exit-code semantics (`toExitCode`, covered by leaf 03's 29 test cases).
- `KNOWN_COVERAGE` 22-entry token→regex map (`check-merge-recipe-coverage.ts:22`).
- `REGISTRY_HEADER_LINE` and the 18-element `expectedPhases` array with its ordering-sensitive `JSON.stringify` comparison (`test-satellite-network-blueprint.ts`).
- `BLOCKLIST_PATTERNS` (`git-executor.ts:34`).
- CLI usage strings and argument surfaces, JSON keys, failure prefixes, generated-header text.
- Blueprint result names and result order; fixture cleanup behavior.
- Exported symbols per the Stage A importer map.
- `pull-init-issues-payload.ts` in its entirety.

## Deferred-Findings Ledger

Recorded, not fixed, in this leaf:

1. Empty `catch {}` swallowing log-summary read errors (`git-executor.ts:213`).
2. Broad catch turning corrupt YAML into `{}`, which would silently wipe curated metadata on the next `generate:deps` run (`generate-skill-deps.ts:41`).
3. Body-vs-subject mismatch in classify-merge's trigger reporting (`classify-merge-for-docs-review.ts:46`).
4. Non-discriminated `Result` type behind three `.value!` assertions — the real fix is leaf 01's (coupling logged, not chased).
5. Git-executor's in-place hook-state mutation via `getGitState()`/`setGitState()` (`git-executor.ts:241`).
6. Throw-vs-log for unknown queue actions in git-executor's switch default (Decision 16 operator question).
7. Conditional entries per execution outcome — **all three resolved empty at execution (2026-07-02)**: the B4 proof succeeded (no `normalizeRepoPath` divergence entry), B5 created `shared-utils.ts` (no duplication entry), and G1 approved the anchor (no `process.cwd()` entry).

Execution-time additions (pre-existing findings surfaced during verification, not fixed in this leaf):

8. `issues:pull-init-payload` overwrites the running checkout's `issues/.scripts/` from the older global payload (observed live, restored twice); leaf 17's port-first ordering confirmed (tripwire note delivered).
9. `generate:deps` always rewrites `last_updated`, so every run dirties `skill-dependencies.yaml` by one date line even with no content change (`generate-skill-deps.ts:57`).
10. `framework:verify` carries one pre-existing failure — `dev-build-astro legacy injection remains byte-equivalent` in `test-library-injection.ts` — reproduced identically at the pristine base commit `a2895e85` and on the `main` tip; independent of this leaf (see `parity-notes.md` Stage C).

## Review Addendum

G1 verdict (2026-07-02): operator APPROVED the `process.cwd()` → `__dirname` anchor change in `generate-skill-deps.ts:15`. B1 ships the anchor change with its own parity note stating the intended write-target change (observable only when the script runs from a non-root cwd).

Stage C exception (2026-07-02): operator-approved plan exception replacing Stage C.1's unqualified "full suite green" — `framework:verify` is accepted as green **except** the documented pre-existing `dev-build-astro legacy injection remains byte-equivalent` failure in `test-library-injection.ts` (deferred ledger item 10), which reproduces identically at the pristine base commit `a2895e85` and on the `main` tip and is independent of this leaf. Approval granted via the operator's 2026-07-02 directive to process the C-fix findings and advance the leaf to C-ready.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the Stage C exception repair and the workflow-script implementation remains behavior-preserving. All focused lanes are green; `framework:verify` exits 1 only for the documented pre-existing `test-library-injection` failure covered by the operator-approved exception.

#### Fix Checklist
- [x] Resolve the Stage C verification contract mismatch.
  - [x] Either make `bun run framework:verify` exit 0 or obtain an operator-approved plan exception that replaces the current "full suite green" requirement. (Operator-approved Stage C exception recorded above, 2026-07-02.)
  - [x] Update the Stage C checklist/result text so it no longer checks "framework:verify green" while `parity-notes.md` records exit 1. (Stage C regression-checklist line reworded to cite the exception.)
  - [x] Re-run `bun run framework:verify` and record the resulting verdict in the implementation evidence. (Re-run 2026-07-02: exit 1 with the identical single pre-existing failure; recorded in `parity-notes.md` Stage C and confirmed again by Codex re-check.)
- [x] Codex re-check found no additional required fixes.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent fresh-context review found the 6-file code diff behavior-preserving with every frozen surface intact and all focused lanes green (typecheck, contracts:verify, both self-tests, blueprint 24/24, test-git 10/10, test-contracts-verify 30/30). Two process findings — the Stage C `framework:verify` contract mismatch (same as Codex's blocker) and the Codex review record living only in the worktree's uncommitted plan copy — both repaired and verified this pass.

#### Fix Checklist
- [x] Record the operator-approved Stage C exception in the control-root plan and reword the Stage C regression-checklist line so it no longer claims an unqualified `framework:verify` green.
- [x] Reconcile the Codex review subsection into the control-root `plan.md` and revert the worktree's duplicated `issues/` artifact copies (plan.md modification, untracked parity-notes.md) per Rollout Notes.

## Regression Checklist

- [x] Stage A: nine baseline lanes captured verbatim; both `--self-test` invocations captured; mirror line counts recorded; `generate:deps` diff audit done, drift restored and logged pre-existing; exported-symbol/importer map written.
- [x] G1: operator verdict recorded in `## Review Addendum` before any B1 edit ships the anchor change.
- [x] B1: types exported; Part I pass; deferred findings 2 and (conditionally) 7 recorded; `hooks:typecheck` + `generate:deps` diff-audit green; parity note written.
- [x] B2: Part I pass; `docs:classify-merge` + self-test green; parity note written.
- [x] B3: Part I pass; `KNOWN_COVERAGE` untouched; `docs:check-merge-recipe-coverage` + self-test green; parity note written.
- [x] B4: input-domain proof attempted; outcome recorded before B5.
- [x] B5: shared module only on ≥3 members; otherwise deferred entry written.
- [x] B6: `any` removed with log-and-continue semantics byte-stable (or item deferred whole); no stdout change; `hooks:test-git` green; parity note written.
- [x] B7: `validateFixtureBehavior` factored with result names/order preserved; `normalizePhase` constraint comment added in the same change; fixture cleanup verified; `test:satellite-network-blueprint` green; parity note written.
- [x] B8: type-only producer imports; narrow redeclarations deleted; `path.sep` untouched; `contracts:verify` + `test-contracts-verify.ts` green; parity note written.
- [x] Stage C: full suite green with verdicts matching baseline, where `framework:verify` is green under the operator-approved Stage C exception (exit 1 solely from the pre-existing `test-library-injection` failure, ledger item 10; re-run 2026-07-02 during C-fix repair with the identical single failure); mirror line counts re-recorded and reconciled; frozen-surface diff audit clean; `pull-init-issues-payload.ts` diff empty; ledger finalized; tripwire notes delivered to leaves 15 and 17.

## Rollout Notes

- All baseline and final verification runs on the same machine (`path.sep`-composed baselines are platform-bound).
- Code edits in the issue worktree; consult artifacts, parity notes, and lifecycle state in the primary checkout.
- Per-file verification gates are contractual; commit-per-file is recommended implementer discipline for bisectability, not a required history shape.
- The planning checklist line "replace `(signal as any).action` with a proper `never` exhaustiveness handling" is bound by this plan's B6 behavior contract: it must be read as a non-throwing typed fix, never a canonical `assertNever` throw.
- No rollback machinery needed beyond git: any parity failure reverts the offending file's change and re-runs its lane.

## Done Means

All seven scripts conform to Part I or carry recorded justifications, every gate and self-test is green with verdicts identical to baseline, `pull-init-issues-payload.ts` is byte-identical, and the parity notes, deferred-findings ledger, G1 verdict, and cross-leaf tripwire notes are complete.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/scripts/generate-skill-deps.ts`
- `.claude/workflow/scripts/git-executor.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/workflow/scripts/pull-init-issues-payload.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/hooks/tests/test-git-executor.ts`

## Doc/Code Tensions

None observed during the implementation grounding pass. Two consultation-time resolutions carried forward: `issues:pull-init-payload` is not chained by `framework:verify` (confirmed against live `package.json`; stays a separate verification entry), and the planning checklist's "proper `never` exhaustiveness" wording resolves to the non-throwing B6 behavior contract because the live default logs, sets `success = true`, and removes the signal (`git-executor.ts:385`).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: both independent positions plus both rebuttal addendums merged; Claude's staged execution order adopted with Codex's two trims (commit granularity demoted to recommendation; baselines decoupled from the G1 operator verdict); git-executor unknown-action semantics pinned as a behavior contract rather than a cast prescription; Codex's lane taxonomy adopted (2026-07-02).
- Implementation executed end-to-end with QA reviewer pass (one informational finding, fixed); leaf advanced to C-ready (2026-07-02).
- Lifecycle-infrastructure workaround, operator-approved: the C-ready transition was blocked by a pre-existing `lifecycle.ts` defect — `createdRepresentativePath` derives a leaf's `created` from the first-sorted tracked file, so leaf 03's newly committed `implementation/artifacts/` files shifted the derived timestamp and `assertSeriesMatchesPhysical` failed for every series transition. Per operator decision, `state.yaml`'s `polish-hooks-tests.created` was patched to the now-derived `2026-07-02T01:09:24+02:00`; the real heuristic fix is routed to leaf 17 (2026-07-02).
- Codex review: required C-fix for the Stage C `framework:verify` mismatch; primary implementation evidence reconciled into the active worktree before review addendum write; Codex subsection originally written to the worktree plan copy, reconciled verbatim into this control-root plan during the Claude repair pass (2026-07-02).
- Claude review + C-fix repair (Checked by agent: Claude; Checker LLM: Claude Fable 5): independent fresh-context reviewer confirmed the code diff clean and all focused lanes green; Codex's blocker repaired via the operator-approved Stage C exception, Stage C checklist reword, and a `framework:verify` re-run (identical single pre-existing failure); worktree `issues/` artifact duplicates reverted; leaf advanced C-fix → C-ready (2026-07-02).
- Codex re-check (Checked by agent: Codex; Checker LLM: GPT-5 Codex): verified the C-fix repair, reran focused workflow lanes plus `framework:verify`, reconciled the primary evidence into the active worktree for this review record, and found the leaf merge-ready under the operator-approved Stage C exception (2026-07-02).
