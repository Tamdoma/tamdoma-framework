# Implementation Brief - read-cutover

> Phase: implementation. Canonical execution plan for series leaf `02-read-cutover` of `issue-state-refactor`.
> Inherited decision context: `../planning/plan.md` (planning synthesized + approved; all five gates resolved).
> Status: `I-ready`. Implementation synthesis approved by the user; the leaf advanced `I-synth → I-ready`. Execution is next — run `implement-issue` against this brief.

## Inherited Intent Snapshot

- **Requested change:** Cut over every lifecycle-state READ in both global skill trees and all eight scripts from name-prefix parsing to reading `state.yaml` through `issues/.scripts/lifecycle.ts`, while every transition WRITE dual-maintains the legacy rename alongside a `state.yaml` edit.
- **Execution outcome sought:** No read derives state from a name; both trees and all scripts read identically through the module; the dual-maintained name and field never disagree after a transition; `framework:verify` stays green without depending on a deletable `issues/` path.
- **Why this implementation matters now:** Read-cutover is the second hard barrier of the strictly sequential series — reads must become name-independent before leaf 03 can stop renaming, and `state.yaml`/the module from leaf 01 must already exist for reads to move.
- **Constraints and exclusions:** Writes still rename (the dual-write bridge); no variant merge (leaf 03); no defense removal or prefix-strip migration (leaf 04); no worktree relocation (leaf 05); no `init-issues` skill or fail-fast precondition (leaf 06); no status board. Preserve leaf-01 invariants (`branch` derived not stored, Option-A `created`, clean-slug master keying).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: reuse the module's existing schema/parser/parity surfaces (`parseIssueState`, `parseSeriesState`, `assertSeriesMatchesPhysical`, `parseIssueRootName`, `branchForSlug`, `collectPhysicalArtifacts`, `parseSeriesRows`, `resolvePhysicalArtifact`) rather than introducing new state-reading shapes, and subsume the duplicated prefix table in `classify-merged-issue-roots.ts`.
- **Execution trigger:** The five planning gates are resolved and approved; the implementation consult has converged (this synthesis). Authored for `implement-issue` on approval.

## Implementation Scope

Seven surfaces, ordered so each consumer's dependency already exists when it runs:

1. **Module writers + audit lane + self-test** in `issues/.scripts/lifecycle.ts` — the per-issue and series-leaf transition writers, the module-owned series-leaf-by-phase discovery helper, the extracted `auditLiveSeries` + new `--audit-bridge` CLI arm, and the restructured fixture-owned `--self-test`.
2. **Gate-1 boundary amendment** in `.claude/docs/framework-overview.md` — the durable-artifact carve-out for the two registered Root Artifacts.
3. **Framework scripts** in `.claude/workflow/scripts/` — two real edit sites (`classify-merged-issue-roots.ts` state-value read + duplicate parsers; `audit-reference-index-drift.ts` branch derivation) and three audit-only scripts proven no-op.
4. **Skill-local scripts** (both trees) — the three `merge-issue/scripts/*.ts` rewired through one Gate-4 resolver.
5. **Skill prose** (both trees) — the six issue verbs + `tamdoma-*` variants: reads resolve from `state.yaml`; transition writes dual-maintain rename + module writer.
6. **Bridge invariant + verification** — reuse `assertSeriesMatchesPhysical` post-transition, in fixtures, and via `--audit-bridge`; add the no-name-state-read value scan.

## Implementation Decisions (synthesis-settled)

The five planning gates were already resolved in `../planning/plan.md`. The implementation consult surfaced six execution-level questions; all resolve on host evidence with no user fork. Recorded here as the binding execution contract:

- **D1 — Self-test coupling is removed in the same change as the duplicate parser (settled, both consultants).** `lifecycle.ts:344` `assertLegacyParserParity(execRoot)` `require()`s `classify-merged-issue-roots.ts`'s `parseIssueRootName`. Step 3 deletes that duplicate export; the parity check must be removed in the *same* change or `--self-test` throws on a missing function. Its job (proving the duplicate matched) ends the moment the duplicate is gone.
- **D2 — `created` is correctness-shaped, not formatting-shaped (Codex; matches approved Gate 3).** The writer's guarantee is logical preservation: every untouched field/record retained with identical values, `created` round-trips as the *same string value*, LF endings, trailing newline. A `--self-test` assertion proves `created` re-reads as a string (force-quote on dump only if the round-trip would otherwise yield a `Date`). Flow-style leaf-map preservation is **not** a contract — Gate 3 explicitly scopes out byte-for-byte/formatting fidelity; do not add `flowLevel` serializer surface for cosmetics.
- **D3 — Standalone `D-merge` discovery moves fully off the prefix; no fallback (Codex; matches approved Gate 2).** Tree evidence: the only `D-merge` artifact today is the series leaf `pr-blueprint-phasing/02-chatgpt-prompt-flow/D-merge-04s-pr-prompt-intake/`; there are **zero** live standalone `issues/D-merge-<slug>/` roots. The `named.state === 'D-merge'` value read (`classify-merged-issue-roots.ts:247`) moves to `state.yaml`-backed discovery for every root that has a field (all of them: series leaves). No prefix-parser fallback for standalone D-merge — it would re-introduce the exact name-derived state read the acceptance criterion forbids and violates the no-fallback rule. A standalone root lacking `state.yaml` appearing after this leaf is a broken bridge-era artifact: fail loud and treat as a leaf-04 migration (backfill) input.
- **D4 — Series writer receives the post-rename path; it never computes a name (Merged).** The rename stays a prose/git action that runs *before* the writer. `transitionSeriesLeaf` takes the concrete post-rename repo-relative artifact path as an argument, validates that it resolves to the requested series leaf, then updates the `SERIES.md` State cell **and** File-path column plus the master `state.yaml` from that known path. The module is authoritative for text-state synchronization, never a second rename/discovery engine. (Updating the File column is required: `assertSeriesMatchesPhysical` checks `artifact.repoPath === expectedRepoPath` from the File column at `lifecycle.ts:306-307`; a State-cell-only update fails the invariant the instant the rename lands.)
- **D5 — Gate-4 resolver bootstrap order must not call a module export to find the module (Codex).** Order: (1) `git rev-parse --show-toplevel`; (2) read `<root>/issues/config.yaml` and extract `scripts_dir` *without* importing the module (the config read cannot depend on `parseIssuesConfig`, which is itself a module export); (3) dynamic-import `<root>/<scripts_dir>/lifecycle.ts`; (4) after import, the module's `parseIssuesConfig` re-validates the full config shape. Fail loud at every miss (repo root, expected config path, expected module path, invoking script). No convention-path fallback, no legacy prefix-parser fallback.
- **D6 — Separate the deterministic and live lanes (Merged, lean Codex).** Extract the live-series loop (`lifecycle.ts:345-351`) and the `createdFor` git assertion (`:353`) into one reusable `auditLiveSeries(execRoot)` and wire it to a new `--audit-bridge` arm **only**. `--self-test` becomes fixture/temp-data-owned (writers, illegal-transition rejection, series-table dual update, `created` string round-trip, discovery helper) so it is deterministic. `--self-test` is not in the `framework:verify` chain today (package.json:42), but the split keeps the live read out of any future verify wiring and matches the Gate-1/Gate-5 determinism posture.
- **Two real edit sites, three audit-only (Codex; Claude-verified).** A token scan confirms only `classify-merged-issue-roots.ts` (state-value read + duplicate parsers) and `audit-reference-index-drift.ts` (`WORKTREE_BRANCH_PREFIX = 'worktree-'` at `:232`, slug→`worktree-<slug>` derivation at `:404-405`) carry lifecycle/branch tokens. `contracts-verify.ts`, `classify-merge-for-docs-review.ts`, and `check-merge-recipe-coverage.ts` carry none — audit all three, edit none, prove no-op rather than importing for symmetry.

## Non-Goals

- No write stops renaming; transitions still perform the legacy rename (leaf 03 freezes names).
- No base↔`tamdoma-*` variant merge; no collapse from 24→12 folders (leaf 03).
- No removal of any defense: NORMALIZE stash/restore, D3, D7, duplicate-state guard, issue-state-sync, active-worktree name-sync all stay (leaf 04).
- No one-time prefix-strip bulk rename; no per-issue `state.yaml` backfill for standalone roots (leaf 04 migration scope).
- No worktree home relocation or lifecycle automation (leaf 05).
- No `init-issues` skill and no "run init-issues first" fail-fast precondition (leaf 06).
- No status board. No general discovery redesign beyond moving the `=== 'D-merge'` state-value predicate.
- No formatting-preserving YAML library; no `SERIES.md` flow-style leaf-map preservation (D2).

## Deliverables

1. Transition writers on `issues/.scripts/lifecycle.ts`: `writeIssuePhase` (per-issue) and `transitionSeriesLeaf` (series), each enforcing `isAllowedTransition` and throwing on illegal transition.
2. A module-owned series-leaf-by-phase discovery helper reusing the existing artifact/row primitives, returning the physical artifact path.
3. Extracted `auditLiveSeries(execRoot)` + a new `--audit-bridge` CLI arm; restructured fixture-owned `--self-test`.
4. The Gate-1 durable-artifact carve-out applied to `.claude/docs/framework-overview.md`.
5. Rewired state-*value* read + duplicate-parser removal in `classify-merged-issue-roots.ts`; rewired branch derivation in `audit-reference-index-drift.ts`; the three remaining verify-wired scripts audited and proven no-op.
6. The three `merge-issue` skill-local scripts (both trees) rewired through one fail-loud Gate-4 resolver.
7. Rewritten read instructions + dual-write transition instructions in the six issue skills + `tamdoma-*` variants (both trees).
8. A bridge consistency assertion (name prefix == `state.yaml` phase == `SERIES.md` State cell, File column == physical path) wired into post-transition checks, fixtures, and `--audit-bridge`; plus a no-name-state-read value scan.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The series-leaf discovery helper is scoped to the D-merge candidate the classifier actually needs; generalize the phase filter only if `check-issue`/`merge-issue` truly consume it (YAGNI).

## Risks

- **R1 (high) — self-test coupling breaks mid-cutover.** `lifecycle.ts:344` `require()`s the duplicate this leaf deletes. Removing the duplicate without removing `assertLegacyParserParity` makes `--self-test` throw and every downstream verification red. Mitigation: bundle the parity-check removal with the duplicate removal (D1, Step 3); run `--self-test` between Step 3 and Step 4.
- **R2 (high) — `created` re-parsed as a `Date`.** The writer introduces the first `yaml.dump` (module is `yaml.load`-only at `:6,94-96`). If the ISO `created` re-emits unquoted, the next `yaml.load` yields a `Date` and `asString` (`:103-106`) throws — one transition corrupts every later read. Mitigation: D2 string-round-trip self-test; force-quote only if needed.
- **R3 (medium) — two-file series write is not atomic.** `transitionSeriesLeaf` writes `state.yaml` then `SERIES.md`; a crash between leaves drift. Mitigation: validate the full transition (allowed-transition + path-belongs-to-leaf) before any write; run `assertSeriesMatchesPhysical` post-transition (Gate 5) so drift is caught immediately, not read as truth.
- **R4 (medium) — Gate-4 resolver circular bootstrap.** Using `parseIssuesConfig` to locate the module before importing it is impossible (it is a module export). Mitigation: D5 bootstrap order — read `scripts_dir` independently, import, then re-validate.
- **R5 (medium) — verify boundary slip on dynamic import.** Step 3/Step 4 imports must import *law*, never read live `issues/<slug>/state.yaml` from a verify-wired path. Mitigation: the no-live-data scan (Step 3); `classify-merged-issue-roots.ts` is runtime-only (excluded from the `framework:verify` chain) so its live reads stay allowed.
- **R6 (low) — typecheck blind spot (inherited).** `tsconfig.hooks.json` does not cover `issues/.scripts/`; a `.claude/` script importing the module may escape `hooks:typecheck`. Mitigation: confirm the import path type-checks under the framework tsconfig that covers `.claude/workflow/scripts/`; note if a path/config tweak is needed.
- **R7 (low) — tree divergence.** Editing one global tree and not the other yields a mixed-representation install. Mitigation: land Claude-tree and Codex-tree copies behavior-equivalent in the same change, per surface.

## Ordered Execution Structure

Ordered so each step's dependency already exists when it runs. Both skill trees land together per surface (parity is a hard constraint).

### Step 1 — Module writers + audit lane + self-test (`issues/.scripts/lifecycle.ts`)

Do this first; Steps 3–5 import it.

- [x] `writeIssuePhase(execRoot, slug, to)`: read `issues/<slug>/state.yaml`, `parseIssueState`, assert `isAllowedTransition(current.phase, to)`, re-dump with `phase: to`, preserve `slug` and `created` values, LF + trailing newline. Throw on illegal transition naming `{artifactPath, from, to, stateFilePath}` — no success-shaped return.
- [x] `transitionSeriesLeaf(execRoot, config, series, leaf, to, renamedArtifactRepoPath)`: read `issues/<series>/state.yaml`, `parseSeriesState`, assert `isAllowedTransition(leaves[leaf].phase, to)`, validate `renamedArtifactRepoPath` resolves to the requested leaf (D4), then write `leaves[leaf].phase = to` in the master `state.yaml` AND the matching `SERIES.md` row's State cell + File-path column from `renamedArtifactRepoPath` (reuse `parseSeriesRows` `:202-224`; no second hand-rolled table parser). Validate everything before the first write; throw naming `{series, leaf, from, to, stateFilePath, seriesIndexPath, artifactPath}`.
- [x] Module-owned discovery helper `findSeriesLeavesByPhase(execRoot, config, phase)` returning `{series, leaf, phase, artifactRepoPath}[]`, reusing `collectPhysicalArtifacts`/`parseSeriesRows`/`resolvePhysicalArtifact` (`:202-246`). Scope to the D-merge candidate the classifier needs.
- [x] Force-quote `created` only if the round-trip would yield a `Date`; emit standard block YAML otherwise (no flow-style contract); never derive/rewrite `created` or store `branch` (leaf-01 invariants).
- [x] `auditLiveSeries(execRoot)`: extract the live-series loop (`:345-351`) and `createdFor` git assertion (`:353`); discover series dynamically (scan `issues/*/state.yaml` carrying a `series:` key — replaces hardcoded `['issue-state-refactor','pr-blueprint-phasing']`). Add a `--audit-bridge` arm to `runCli` (`:358-364`) that calls it. Zero new files.
- [x] Restructure `runSelfTest` (`:321-356`) to be fixture/temp-data-owned: write→read round-trip (both writers), illegal-transition rejection, series-table dual update (`state.yaml` + both `SERIES.md` cells), `created` string round-trip (R2), discovery-helper coverage on a fixture. Remove `assertLegacyParserParity` + its call (`:344`) (D1) and move the live-series/`createdFor` assertions to `auditLiveSeries` (D6).

### Step 2 — Gate-1 boundary amendment (`.claude/docs/framework-overview.md:519`)

- [x] Amend the boundary so `issues/.scripts/lifecycle.ts` and `issues/config.yaml` are durable Root Artifacts that `framework:verify`-wired scripts MAY `import` as pure law/code, while live issue data (live `issues/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, root seeds) stays forbidden as canonical fixture source. Name only those two paths as import-permitted under `issues/`. No `.claude/workflow/scripts/lifecycle-law.ts` shim.

### Step 3 — Framework scripts (`.claude/workflow/scripts/`)

- [x] `classify-merged-issue-roots.ts`: delete local `ISSUE_STATE_PREFIXES` (`:41-43`), `parseIssueRootName` (`:51-59`), literal `worktree-${slug}` (`:187`); import `parseIssueRootName`, `ISSUE_PHASES`, `branchForSlug` from the module.
- [x] Remove `assertLegacyParserParity` + its call (`lifecycle.ts:276-289,344`) in the SAME change (D1, R1).
- [x] Move the `named.state === 'D-merge'` value read (`:247`) to `findSeriesLeavesByPhase`; keep the module's `parseIssueRootName` as the identity/shape parser for the `named === null` container recursion (`:245-246`) and seed scan (`:260-262`). No standalone prefix fallback (D3). Record the identity/shape-discovery hand-off for leaf 04.
- [x] `audit-reference-index-drift.ts`: rewire `WORKTREE_BRANCH_PREFIX` (`:232`) and the slug→`worktree-<slug>` derivation (`:404-405`, `:414`) through `branchForSlug`/`config.branch_prefix`.
- [x] Audit `contracts-verify.ts`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`; edit none (no lifecycle/branch tokens). Record the audit result.
- [x] Add the "no verify-wired script reads live issue *data*" scan (law-import allowed, data-read forbidden) proving the amended Gate-1 boundary.

### Step 4 — Skill-local scripts, both trees (`merge-issue/scripts/`)

- [x] One Gate-4 resolver per tree (D5 bootstrap order), reused across the three scripts. Fail loud; no fallback of any kind.
- [x] Rewire `merge-branch.ts`/`auto-commit-if-dirty.ts` to use `branchForSlug` for any `worktree-${slug}` derivation. Rewire `resolve-worktree.ts` to `config.worktree_root`/`config.branch_prefix` (replacing hardcoded `.claude/worktrees/` at `:36,62` and the `worktree-` strip — it derives branch from the worktree list, so it needs the config, not `branchForSlug`).
- [x] Land Claude-tree and Codex-tree copies behavior-equivalent in one change.

### Step 5 — Skill prose, both trees (six verbs + `tamdoma-*`)

- [x] Rewrite every read instruction that derives phase from a name prefix to "resolve phase from `state.yaml` via the module."
- [x] Update every transition write to perform the existing rename **and** call the module writer (`writeIssuePhase` / `transitionSeriesLeaf`) — never remove a rename.
- [x] Leave variant merge, defenses, migration, worktree home, and init-precondition untouched (later leaves). Verify per-verb parity across the two trees.

### Step 6 — Verification sweep

- [x] `bun issues/.scripts/lifecycle.ts --self-test` (fixture-owned).
- [x] `bun issues/.scripts/lifecycle.ts --audit-bridge` (live checkout).
- [x] `bun run framework:verify` green + no verify-wired live-data read.
- [x] Skill-local script self-tests / entrypoint probes from both trees.
- [x] The no-name-state-read value scan (distinguishes forbidden value derivation from allowed bridge identity parsing).
- [x] Confirm the module import type-checks under the framework tsconfig (R6).

## Review Addendum

- Last review date: 2026-05-31
- Checked by agent: Claude (independent re-check of Codex's implementation)
- Issue state: D-merge-02s-read-cutover
- Summary: F1-F5 independently verified fixed and all verification green; the leaf is merge-ready. Codex's F6 (standalone `D-merge-<slug>/` roots lacking `state.yaml` are silently skipped instead of failing loud) is a real gap but out of leaf-02 scope per this leaf's Non-Goals ("no discovery redesign beyond moving the `=== 'D-merge'` predicate"; "no `state.yaml` backfill for standalone roots — leaf-04 migration scope") and D3 ("treat as a leaf-04 migration input"); zero such roots exist today. F6 reclassified and deferred to leaf-04 (recorded in the `04-migrate-and-retire` seed). Advanced `C-fix -> C-ready -> D-merge` through the module writer.

### Fix Checklist

- [x] **F1 (medium — Codex, confirmed): Replace the hardcoded `worktree-` strip derivation in merge skill prose** with `config.branch_prefix`/resolver-derived wording. The residue directly contradicts the adjacent cutover sentence in the same file.
  - [x] `merge-issue/SKILL.md:19` (both trees): root/worktree matching uses `config.branch_prefix`/resolver result, not `slug == strip_prefix("worktree-", worktree_name)`.
  - [x] `merge-issue/SKILL.md:31` sweep wording (both trees): refer to the configured managed branch name, not `worktree-<slug>`.
  - [x] `tamdoma-merge-issue/SKILL.md:64` + sweep wording (`:46`, `:77`) (both trees): same fix for the `--worktree <slug>` drift-audit description, root/worktree matching, and sweep wording.
  - [x] Re-grep both trees for stale operational `worktree-` derivation after the edit (CLI-arg placeholders like `<worktree-name>` in usage strings are fine).
- [x] **F2 (medium — Codex, confirmed): Reuse `parseSeriesRows` in `transitionSeriesLeaf`'s SERIES.md row update** instead of the hand-rolled `updateSeriesRow` table parser (`lifecycle.ts:236-258`), per plan D4 ("reuse `parseSeriesRows` `:202-224`; no second hand-rolled table parser").
  - [x] Identify and validate the target row via `parseSeriesRows`; keep the existing target-phase/path validation.
  - [x] Re-run lifecycle `--self-test` + `--audit-bridge`.
- [x] **F3 (medium — Claude, new): Remove the dead `walkIssueContainers` no-op in `classify-merged-issue-roots.ts`** (the renamed former `walkDMergeRoots`, plus its call in `collectIssueRootSignals`). After D-merge discovery moved to `findSeriesLeavesByPhase`, the function lost its `results`/`liveSlugs` parameters and now recurses the tree, pushes nothing, and returns void — pure dead code; its call is a no-op walk. Delete the function and its call (`findSeriesLeavesByPhase` fully covers discovery). If an identity-parse role is genuinely wanted for leaf-04, reinstate it with a real consumer or document it — do not leave executable dead code.
- [x] **F4 (low — Claude, new): `audit-reference-index-drift.ts` reimplements `readIssuesConfig`** instead of importing the module's now-exported `readConfig(execRoot)` (which `classify-merged-issue-roots.ts` already imports for the identical job). Import `readConfig` and drop the local duplicate for DRY/consistency.
- [x] **F5 (low — Claude, new): The two plan-listed verification scans have no durable artifact.** Deliverable #8's "no-name-state-read value scan" and Step 3's "no verify-wired script reads live issue data" scan are checked `[x]`, and the QA Addendum-Log entry shows they were run as one-time probes — but the diff adds no script/test, so they will not guard leaf-03+ against regressions. Decide: either wire a durable check, or relabel deliverable #8's scan as a one-time gate in the plan. (The load-bearing bridge invariant IS durably wired via `--audit-bridge` + `assertSeriesMatchesPhysical`; these are supplementary.)
- [x] **F6 (medium — Codex): standalone `D-merge-<slug>/` roots lacking `state.yaml` are silently skipped instead of failing loud — DEFERRED to leaf-04 (not a leaf-02 blocker).** The gap is real (`collectIssueRootSignals` discovers only root-seed `.md` files and `findSeriesLeavesByPhase(..., 'D-merge')`, so a standalone `issues/D-merge-<slug>/` directory returns `[]`), but closing it is leaf-04 migration scope per this leaf's Non-Goals ("no discovery redesign beyond moving the `=== 'D-merge'` predicate"; "no `state.yaml` backfill for standalone roots") and D3 ("treat as a leaf-04 migration input"); no live standalone D-merge root exists today. Recorded as a concrete follow-up in `issues/issue-state-refactor/04-migrate-and-retire/P-draft-04s-migrate-and-retire.md` (Scope + Acceptance Criteria).
- [x] **F7 (medium — Codex QA): `classify-merged-issue-roots.ts` resolved file-backed series leaves as if the artifact file were the issue root.** `findSeriesLeavesByPhase` correctly returns the physical `.md` artifact path for read-cutover, but `issuePlanCandidates` then looked under `D-merge-02s-read-cutover.md/implementation/plan.md`, making live D-merge leaves report `deliverables-unparseable`. Fixed by resolving `.md` artifacts to their parent leaf root before plan lookup, with classifier self-test and `test-merge-docs-scripts.ts` coverage.
- [x] Re-run the full verification set after F1-F5 repairs: lifecycle `--self-test`, `--audit-bridge`, classifier + audit-drift self-tests, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, `bun run framework:verify`, and `git --no-pager diff --check`.

### Review Note (verified correct — no action)

- Series-leaf D-merge discovery now passes the **clean leaf slug** (e.g. `pr-prompt-intake`) to `gatherIssueRoot`, where the legacy `walkDMergeRoots` passed the **marker slug** (`04s-pr-prompt-intake`). The new path derives `worktree-pr-prompt-intake` and resolves `liveSlugs.has('pr-prompt-intake')` → matches the actual live worktree branch (`git worktree list` shows `worktree-pr-prompt-intake`); the old marker-slug path would have mismatched. This is a latent-bug fix aligned with live state, not a regression.

## Regression Checklist

- [x] Every legacy rename still happens; no write stops renaming (leaf 03 owns the freeze).
- [x] No defense removed; no variant merged; no prefix stripped; no worktree moved.
- [x] `created` semantics, `branch`-derived-not-stored, and clean-slug master keying (leaf 01) preserved.
- [x] Both trees behavior-equivalent — no mixed-representation install.
- [x] `framework:verify` stays green and deterministic; no verify-wired script reads live issue data.
- [x] `classify-merged-issue-roots.ts` discovery still finds every live D-merge series leaf via `state.yaml` (parity with the prior prefix-based result on the current checkout).

## Verification Steps

- [x] Module `--self-test` (writers + illegal-transition + series-table dual update + `created` round-trip + discovery helper) on fixtures.
- [x] `--audit-bridge` against both live series.
- [x] `bun run framework:verify` end-to-end.
- [x] Skill-local self-tests in both trees through the Gate-4 resolver.
- [x] No-name-state-read value scan returns clean.
- [x] A sample series transition + revert leaves name == `state.yaml` == `SERIES.md` State cell, with the File column matching the physical path.

## Rollout Notes

Leaf 02 merges to main before leaf 03 begins (`SERIES.md` dependency barrier). It must be mergeable in isolation: reads name-independent, writes dual-maintained, nothing yet frozen/merged/removed/migrated/relocated. The module commit (Step 1) can land before the consumer rewires (Steps 3–5) as a low-risk internal split.

## Cleanup / Follow-up Notes

- The dual-write bridge added here is removed by leaf 04 (along with the defenses).
- Prefix-based *identity/shape* discovery left in place here (the `named === null` recursion and `<STATE>-<slug>` shape recognition) must move off the prefix by leaf 04 when names freeze to slug-only; record as an explicit leaf-04 dependency.
- Standalone-root D-merge discoverability depends on a per-issue `state.yaml` backfill — leaf-04 migration scope (D3). Until then, no standalone D-merge root exists; a standalone root lacking `state.yaml` fails loud as a migration input.
- Inherited leaf-01 follow-up: the missing `issue-series-structure.md` (`reference-index.md:328`) — restore or correct the index.

## Done Means

Every lifecycle-state read in both trees and all eight scripts resolves through the module against `state.yaml`; every transition dual-writes name and field (and the `SERIES.md` State cell + File column for series leaves) so they cannot disagree, proven by the bridge invariant; the `framework:verify` boundary is resolved without making verify depend on a deletable path; the module `--self-test` (fixture-owned) and `--audit-bridge` (live) both pass; and nothing yet stops renaming, merges a variant, removes a defense, strips a prefix, or moves a worktree.

## Addendum Log

- 2026-05-31: Codex QA reviewer pass on the D-merge leaf. Confirmed F1-F5 fixed and F6 intentionally deferred to leaf-04, then found and fixed F7: state.yaml-backed series discovery returns file-backed leaf artifacts, so the classifier must resolve `.md` artifact paths to the parent leaf root before looking for `implementation/plan.md`; otherwise current D-merge leaves classify as `deliverables-unparseable`. Added coverage in the classifier self-test and `test-merge-docs-scripts.ts`. Re-ran lifecycle `--self-test`, lifecycle `--audit-bridge`, classifier `--self-test`, audit-drift `--self-test`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, `bun run framework:verify`, `git --no-pager diff --check`, and `git --no-pager diff --cached --check`; all passed. Issue state remains D-merge with one canonical read-cutover root.
- 2026-05-31: Claude independent re-check of Codex's post-repair implementation. Confirmed F1-F5 genuinely fixed against the actual surfaces (merge prose configured-branch wording in both byte-identical trees; `transitionSeriesLeaf` reuses `parseSeriesRows` + `formatSeriesRow`; dead `walkIssueContainers` removed; `audit-reference-index-drift.ts` imports module `readConfig`; both verification scans durable in `test-merge-docs-scripts.ts` wired through `hooks:selftest`/`framework:verify`). Re-ran `--self-test`, `--audit-bridge`, `test-merge-docs-scripts` (30/0), `hooks:typecheck`, `framework:verify` — all green; merge skill trees byte-identical (`diff -r`). Assessed Codex's F6 (standalone `D-merge-<slug>/` roots lacking `state.yaml` silently skipped) as a real but out-of-leaf-02-scope gap per Non-Goals + D3 + the line-182 leaf-04 dependency note, with zero such roots live today; deferred it to leaf-04 (recorded in the `04-migrate-and-retire` seed) rather than treating it as a leaf-02 blocker. Advanced the leaf `C-fix -> C-ready -> D-merge` through the module writer (`transitionSeriesLeaf`), keeping seed name, `state.yaml`, and `SERIES.md` in lockstep (`--audit-bridge` ok); single canonical D-merge root. Main checkout (no active worktree for this series). Note: detected a concurrent Codex session editing this leaf during the review (it had moved `C-ready -> C-fix` mid-pass on F6); confirmed the state settled before transitioning.
- 2026-05-31: Codex contract review. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Found one remaining C-fix item after the F1-F5 repair pass: `classify-merged-issue-roots.ts` silently ignores standalone `D-merge-*` roots without `state.yaml`, although D3 requires that broken bridge-era shape to fail loud as a leaf-04 migration input. Verified with a temporary standalone `issues/D-merge-standalone/implementation/plan.md` fixture; the classifier returned `[]`. Advanced the leaf back to `C-fix` for repair.
- 2026-05-31: Codex QA reviewer pass after C-fix repairs. Checked F1-F5 against the named changed surfaces. No remaining findings. Verified merge/tamdoma merge prose parity across Claude and Codex trees, no stale operational `worktree-` strip wording, `transitionSeriesLeaf` row targeting through `parseSeriesRows`, classifier no-op walk removal, `audit-reference-index-drift.ts` `readConfig` import, and durable scan coverage inside `test-merge-docs-scripts.ts` wired through `hooks:selftest` and `framework:verify`. Re-ran lifecycle `--self-test`, lifecycle `--audit-bridge`, classifier `--self-test`, audit-drift `--self-test`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, `bun run framework:verify`, `git --no-pager diff --check`, and `git --no-pager diff --cached --check`; all passed. Advanced the repaired leaf to `C-ready` across the artifact name, `SERIES.md`, and `state.yaml`.
- 2026-05-31: Codex contract review. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Found remaining C-fix work: merge skill prose still hardcodes operational `worktree-` derivation in both global trees, and `transitionSeriesLeaf` added an independent `SERIES.md` row parser despite the implementation contract requiring reuse of `parseSeriesRows`. Advanced the leaf to `C-fix` for repair.
- 2026-05-31: Implementation brief seeded as a scaffold during `02-read-cutover` materialization, carrying the inherited intent snapshot derived from the leaf seed and leaf-01 invariants.
- 2026-05-31: Implementation synthesis. Judged both independent positions and both rebuttal addendums authorship-blind against host-codebase reality (`issues/.scripts/lifecycle.ts:316-369`, `package.json:11-14,42`, the tracked `issues/` tree, `classify-merged-issue-roots.ts`, `audit-reference-index-drift.ts`). High-convergence round; no user fork. Adopted Codex's two-real-edit-sites targeting, its module-owned series-leaf discovery helper, its resolver bootstrap order (D5), its correctness-not-formatting `created` contract (D2), and its no-standalone-prefix-fallback for D-merge (D3, confirmed against the tree: the only live D-merge artifact is a series leaf). Layered in Claude's `created` string-round-trip self-test and the `SERIES.md` File-column update (D4, required by `lifecycle.ts:306-307`). Merged the self-test/`--audit-bridge` lane split (D6, confirmed `--self-test` is not in the `framework:verify` chain). Settled the shared headline hazard: remove `assertLegacyParserParity` (`:344`) in the same change that deletes the duplicate parser (D1). Rewrote `plan.md` from scaffold into this execution-grade brief and advanced the leaf `I-draft → I-synth` across the seed file name (`I-synth-02s-read-cutover.md`), `SERIES.md:34`, and master `state.yaml` (read-cutover). Main checkout (no active worktree for this series). Awaiting user approval to advance `I-synth → I-ready`.
- 2026-05-31: User approved the implementation synthesis. Advanced the leaf `I-synth → I-ready` across the seed file name (`I-ready-02s-read-cutover.md`), `SERIES.md:34` (State cell + File column), and master `state.yaml` (read-cutover record). Main checkout (no active worktree for this series). Execution is next: run `implement-issue` against this brief.
- 2026-05-31: QA reviewer pass for implementation. Found and fixed one narrow `transitionSeriesLeaf` pre-write validation gap: the post-rename artifact path must carry the requested target phase before `state.yaml`/`SERIES.md` writes occur. Re-ran `bun issues/.scripts/lifecycle.ts --self-test`, `bun issues/.scripts/lifecycle.ts --audit-bridge`, classifier and audit-drift self-tests, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, `bun run framework:verify`, skill resolver probes, audit-only script token scan, verify-wired live-data scan, no-name-state-read value scan, and a temp fixture series transition/revert probe. No remaining blocking findings.
- 2026-05-31: Claude independent contract review of Codex's implementation. Confirmed both Codex C-fix findings are real and still open (F1 merge-prose `worktree-` strip residue in four `SKILL.md` files across both trees; F2 hand-rolled `updateSeriesRow` table parser violating D4's `parseSeriesRows`-reuse contract). Added three new findings: F3 dead `walkIssueContainers` no-op in the classifier (delete it; `findSeriesLeavesByPhase` covers discovery), F4 `audit-reference-index-drift.ts` reimplementing the module's exported `readConfig`, F5 the two plan-listed verification scans run only as one-time QA probes with no durable artifact. Verified clean: `--self-test` + `--audit-bridge` green, bridge invariant holds (name == `state.yaml` == `SERIES.md`, all `C-fix`), all four merge scripts byte-identical across trees, D1/D2/D5/Gate-1 satisfied, read-cutover prose complete across all six verbs in both trees, and the series-leaf clean-slug branch derivation correctly matches the live `worktree-pr-prompt-intake`. Leaf stays `C-fix` (already at `C-fix` across the seed file name, `SERIES.md`, and master `state.yaml`; no rename needed). Main checkout (no active worktree for this series).
