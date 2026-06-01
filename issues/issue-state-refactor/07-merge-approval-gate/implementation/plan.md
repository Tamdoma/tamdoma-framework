# Implementation Brief - merge-approval-gate

> Phase: implementation. Canonical execution brief for series leaf `07-merge-approval-gate` of `issue-state-refactor`.
> Leaf seed: `issues/issue-state-refactor/07-merge-approval-gate/07s-merge-approval-gate.md`
> Inherited decision: `issues/issue-state-refactor/07-merge-approval-gate/planning/plan.md` (`## Decision`, gates G1-G5 locked, no surviving fork).
> Inherited barrier: satisfied. `06-init-issues-skill` is merged to `main` at commit `17b13c75` and is `D-merge` in master `state.yaml`, so this leaf's implementation was allowed to execute.
> Status: `D-merge`. Implementation code and issue artifacts are reviewed clean; explicit operator approval has advanced this leaf to the merge phase.

Status: Approved for merge
Review result: merge-ready, operator approval granted.
Next lifecycle action: `merge-issue`.

## Inherited Intent Snapshot

- **Requested change:** Gate the check phase's advance into the terminal merge phase (`→ D-merge`) on explicit operator approval; a single clean `check-issue` review must not advance the issue to `D-merge` on its own.
- **Execution outcome sought:** `lifecycle.ts` allows `C-fix → D-merge` (with `--self-test` coverage and illegal advances still throwing); `check-issue` in both trees holds a clean review in the check phase, reports merge-ready-pending-approval, and advances to `D-merge` only on an explicit operator approval through the module writer; the approved advance is a single deterministic `lifecycle.ts` CLI command that writes both the main checkout and the active worktree copy in one idempotent call through a leaf-scoped fast path whose runtime and success depend only on the transitioning leaf — never aborted or slowed by an unrelated untracked sibling leaf; `merge-issue` stays a separate operator step starting from `D-merge`.
- **Why this implementation matters now:** A live regression advanced a series leaf to the terminal `D-merge` on a single Codex review with no approval and no second-consultant review, with no sanctioned way back. The fix restores the approval gate the rest of the lifecycle enforces.
- **Constraints and exclusions:** No new lifecycle state; no change to other transitions' approval semantics; no auto-invocation of `merge-issue`; no rewrite of `check-issue`'s legacy rename/prefix prose beyond retying the terminal-transition trigger.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The skill change is the fix; the law change is its reconciliation, and the two ship together under a hard ordering rule.
- **Execution trigger:** Satisfied after planning synthesis approval and leaf `06-init-issues-skill` merging to `main` (the `lifecycle.ts` payload-bundling barrier).

## Implementation Scope

- `issues/.scripts/lifecycle.ts`: `allowedTransitions['C-fix']` (line 72) and the `--self-test` lane (the predicate block near lines 506-509 and the writer-level negatives that follow).
- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`: the advance-behavior sites — frontmatter line 3; `## Issue Root State` line 65; the two touched terminal-transition bullets lines 73-74; `## Review Standard` line 125; the `## Review Addendum Format` fenced template (header line 137; `Issue state` enum line 148 inside the fence at 141-154).
- Distribution: re-bundle the edited `lifecycle.ts` into both trees' `init-issues` payloads (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and the `~/.codex` peer) via leaf 06's maintainer refresh.
- `issues/.scripts/lifecycle.ts` (determinism additions, same change set): a `runCli` (lines 570-581) operator-approved advance subcommand that performs the `C-ready/C-fix → D-merge` write in the main checkout and the active worktree copy (resolved via `resolve-worktree.ts`) in one idempotent invocation, through a **leaf-scoped** write path that validates only the transitioning leaf (`isAllowedTransition` plus that one leaf's structural folder↔state correspondence) and does **not** run the whole-series `assertSeriesMatchesPhysical` reconciliation (306-328) on the approval path — its per-sibling `createdFor` git derivation (94-102) is both the slow step (one `git log` per leaf) and the non-deterministic one that aborted leaf 06's hand-advance on leaf 07's untracked seed. The generic `transitionSeriesLeaf` (399-420) and `findSeriesLeavesByPhase` (348-363) keep the whole-series post-write audit. Both ride the same payload re-bundle above.

## Non-Goals

- No new lifecycle state or status surface; no mechanical dual-consultant precondition.
- No change to the eight phases, their order, or any other transition's approval semantics.
- No `merge-issue` contract change; no auto-merge.
- No broad cleanup of `check-issue`'s pre-migration rename/prefix prose (lines 68, 70-72, 75-77); flagged in `## Doc/Code Tensions`, not absorbed.

## Deliverables

1. `issues/.scripts/lifecycle.ts`: `allowedTransitions['C-fix']` extended from `['C-ready']` to `['C-ready', 'D-merge']` (line 72); `'C-ready'` and `'D-merge'` entries unchanged.
2. `--self-test` extended: a positive predicate assert that `isAllowedTransition('C-fix', 'D-merge')` is true; a regression predicate assert that `isAllowedTransition('C-ready', 'D-merge')` stays true; a negative predicate assert that `isAllowedTransition('I-ready', 'D-merge')` is false; and a writer-level negative that reuses the existing `folder` fixture leaf (still `P-draft`) so `transitionSeriesLeaf(... 'folder', 'D-merge')` throws `Illegal series transition`.
3. The behavior-equivalent `check-issue` approval-gate rewrite across both trees: clean review records its verdict, reports merge-ready-pending-approval, and holds at `C-ready`/`C-fix`; the operator-approved `C-ready/C-fix → D-merge` write is a distinct, explicitly-approved invocation through the module writer in the main checkout and the active worktree copy.
4. A distinct `Merge readiness:` field added to the `## Review Addendum Format` fenced template (after line 148), with `Issue state` kept truthful to the held lifecycle phase; reviewer identity continues to come from the existing `Checked by agent` / `Checker LLM` / `Addendum authored by` fields (lines 145-147).
5. The re-bundled payloads, byte-identical to the repo origin (SHA-256 whole-file identity across the three `lifecycle.ts` copies).
7. A deterministic operator-approved advance CLI subcommand in `lifecycle.ts` (`runCli`) that performs the `C-ready/C-fix → D-merge` write in the main checkout and (when present) the active worktree copy in one idempotent invocation, with `--self-test` coverage; illegal targets still throw.
8. The approved-advance path is **leaf-scoped and deterministic**: it validates only the transitioning leaf (`isAllowedTransition` plus that leaf's structural folder↔state correspondence) and skips the whole-series `assertSeriesMatchesPhysical` reconciliation, so the approval's runtime and success depend only on the transitioning leaf — an untracked sibling seed (such as leaf 07's during leaf 06's advance) never aborts it, and the command does not pay an O(leaves) `createdFor` git cost. The whole-series audit remains the post-write invariant for the generic `transitionSeriesLeaf` / `findSeriesLeavesByPhase` call sites. `--self-test` covers the leaf-scoped approval write against an untracked-sibling fixture.
9. The verification-battery results (see `## Regression Checklist`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis

Both implementation consultant files entered synthesis already converged. Judged authorship-blind through the six implementation lenses (QA and repro, Systems and regression, Security and exploitability, Scale and bottlenecks, Intent and root-cause alignment, DRY and patch-vs-refactor) and host-codebase fit, no decision fork survives. The merged brief takes the planning `## Decision` as binding and converts it into an execution contract; the only items synthesis adjudicates are execution-grade deltas, all of which are non-forks.

**The spine both sides hold (Intent + Systems).** The behavioral defect is the `check-issue` mechanical trigger, not the transition table. `allowedTransitions['C-ready']` already includes `D-merge` (`issues/.scripts/lifecycle.ts:71`), so a from-`C-ready` clean review can already march to the terminal state today, and a from-`C-fix` merge is already *reachable* through the two legal writes `C-fix → C-ready → D-merge` (lines 71-72). The law edit therefore unlocks no new reachability — it (a) removes the skill/law contradiction (`check-issue` documents a direct `C-fix → D-merge` the writer rejects) and (b) lets the approved advance be one honest transition instead of a misleading `C-ready` bounce. Skill is the cure; law is the reconciliation; they ship together.

**Resolved execution deltas (non-forks):**

1. **Both-trees parity rule (the headline correction).** The two `check-issue` trees are NOT whole-file identical: they diverge by design at agent-name sites — `.claude` reads `Claude` and `.codex` reads `Codex` in the review-standard authoring instruction, the `Checked by agent:` template line, the `Addendum authored by:` template line, and the terminal `Next step:` example. They are byte-equivalent only on the defect lines (3, 65, 73-74, 125, 148). So parity is asserted per surface: **SHA-256 whole-file identity only across the three `lifecycle.ts` copies** (repo origin + both `init-issues` payloads); **target-diff parity on the edited blocks only** for the two `check-issue` trees, allowing the agent-name lines to differ. Concrete safety rule: edit each tree **in place** — never copy one tree's file over the other, which would clobber the agent-name lines and silently rewrite `.codex`'s `Codex` to `Claude`.
2. **Self-test negative fixture, pinned.** The writer-level `→ D-merge` negative reuses the existing `folder` fixture leaf (still `P-draft`, the same leaf the live negative at `issues/.scripts/lifecycle.ts:560` uses), because `P-draft → D-merge` is illegal. It must NOT target the `sample` leaf, which is mutated to `C-ready` at line 552 where `C-ready → D-merge` is *legal* (a `sample → D-merge` "negative" would pass for the wrong reason). Pair it with the unconditional predicate `assert(!isAllowedTransition('I-ready', 'D-merge'), …)`.
3. **Readiness field name.** Carry merge readiness in a field named `Merge readiness:` (the value space is merge-readiness — `merge-ready, awaiting operator approval | not yet merge-ready`). `Issue state` stays the truthful lifecycle phase. This is a cosmetic pick between `Merge readiness:` and Codex's `Review verdict:`; chosen on fit (the field names what the operator approves), not authorship.
4. **Verify battery (R4 resolved against live `package.json`).** `framework:verify` exists (`package.json:42`) and already chains `bun issues/.scripts/lifecycle.ts --self-test`, `hooks:verify` (which includes `hooks:typecheck`), and `docs:check-merge-recipe-coverage` (which checks `merge-issue` in **both** trees — a built-in guard for the "merge-issue unchanged" claim). The execution plan runs `--self-test` directly first so a law-edit failure localizes, then `framework:verify` as the full gate.
5. **Hard ordering rule (R1).** Law-before-skill is the one invalid order: shipping the `C-fix → D-merge` law alone, while `check-issue` still auto-advances, removes the accidental safety net (the writer currently throws on a mechanical `C-fix → D-merge`) and widens the un-approved advance from one source state to two. A and B ship in one change set; a B-first split is the only acceptable separation.

## Risks

Implementation-level, severity-ordered; these are the execution-time guards.

- **R1 — ordering (Systems/Security, high).** Law-before-skill is invalid. Today the writer's rejection of `C-fix → D-merge` is an accidental safety net (a mechanical clean review at `C-fix` throws `Illegal series transition` at `issues/.scripts/lifecycle.ts:406-408`). Shipping Workstream A alone removes that net while the skill still auto-advances. Mitigation: A and B in one change set; if split, B-only with the Workstream C lane restriction.
- **R2 — approval degrading into a tool side-effect (Intent/Security, high).** If the skill prose is vague about *where* approval comes from, re-running `check-issue` becomes a silent auto-advance again. The fix only holds if approval is a **named operator act on a distinct invocation**; the rewrite must say so explicitly, not imply it.
- **R3 — addendum phase truthfulness (Systems).** The `## Review Addendum` `Issue state` line records the lifecycle phase, which `state.yaml` owns (`.claude/docs/llm-context.md`). A clean-but-unapproved review holds at `C-ready`/`C-fix`, so that line must read the held state, not `D-merge`. Merge-readiness rides the separate `Merge readiness:` field.
- **R4 — verify-script names (QA). Resolved.** Against live `package.json`: `framework:verify` (line 42), `hooks:verify` (line 60, includes `hooks:typecheck` at line 55), and `hooks:typecheck` all exist; `framework:verify` already wraps `bun issues/.scripts/lifecycle.ts --self-test`. Run `--self-test` directly first for localization, then `framework:verify`. Re-confirm names hold after leaf 06 lands (leaf 06 touches adjacent surfaces).
- **R5 — legacy-prose scope bleed (DRY/scope).** Touch only the two terminal bullets the retie crosses (lines 73-74); leave the broader rename cluster (lines 68, 70-72, 75-77) flagged in `## Doc/Code Tensions`. This leaf is not a legacy-prose sweep.
- **R6 — both-trees / payload parity (Systems/regression).** `check-issue` trees diverge at agent-name sites; full-body parity holds only on the defect lines. Edit once per surface in place; close with a per-tree target-diff on the edited blocks plus a SHA-256 whole-file identity assertion across the three `lifecycle.ts` copies.
- **R7 — execution barrier (process, resolved).** Leaf `06-init-issues-skill` is merged to `main` at commit `17b13c75` and is `D-merge` in master `state.yaml`; the payload-bundling barrier is satisfied, so execution of this leaf was legitimate.

## Ordered Execution Structure

Sequenced after leaf 06 merges. Workstream B lands with or before Workstream A (R1, hard).

### Workstream B — `check-issue` approval gate (both trees, edited in place)

1. `## Issue Root State` line 65: a clean review records its verdict and holds in the check phase; it never advances to `D-merge` on its own.
2. `## Review Standard` line 125 (result-mapping): a clean review reports merge-ready-pending-approval; the `→ D-merge` write is a separate operator-approval action, not a review result.
3. Define approval as a **distinct operator act** on a separate, explicitly-approved invocation: a normal `check-issue` run reviews, records "merge-ready, awaiting operator approval", and holds at `C-ready`/`C-fix`; a separate approved invocation performs the `C-ready/C-fix → D-merge` write through the module writer (`transitionSeriesLeaf` / `writeIssuePhase`) in the main checkout and the active worktree copy. State plainly that re-running `check-issue` without explicit approval does not advance (R2). Reuse the existing both-locations module-writer phrasing already in `## Issue Root State`; introduce no new write mechanism.
4. Frontmatter `description` line 3: reword the trailing state-expectation clause so it no longer promises an unconditional "advance to `D-merge` when merge-ready", while preserving its invocation-routing function. New trailing sense: enters review as `C-ready`/`C-fix`, advances to `C-fix` if fixes are needed, reports merge-ready, and holds for explicit operator approval before any `D-merge` advance.
5. Terminal bullets lines 73-74 (touched-only): line 73 keeps the still-valid "≥1 commit ahead of `main`" requirement `merge-issue` needs and drops the "staged rename" framing; line 74's terminal clause regates on the approval action without the prefix-reconcile premise. Do **not** touch lines 68, 70-72, 75-77 (R5).
6. `## Review Addendum Format` fenced template (141-154): keep `Issue state: C-ready | C-fix | D-merge` truthful (line 148), and add a distinct `Merge readiness: merge-ready, awaiting operator approval | not yet merge-ready` line. Reviewer identity is already satisfied by the existing `Checked by agent` / `Checker LLM` / `Addendum authored by` fields (145-147) — no new identity surface (G3).
7. State that the check phase supports unbounded review/fix rounds from either consultant before approval; no machine-counted dual-review gate (G3).
8. Apply each edit once per surface to both trees in place; close with a per-tree target-diff on the edited blocks (allow the intentional agent-name divergence).

### Workstream A — executable law (`issues/.scripts/lifecycle.ts`), same change set, never before B

1. Line 72: `'C-fix': ['C-ready']` → `['C-ready', 'D-merge']`; leave lines 71 and 73 unchanged.
2. Extend `--self-test` near the predicate block at 506-509:
   - `assert(isAllowedTransition('C-fix', 'D-merge'), 'expected C-fix to advance to D-merge on approval');`
   - `assert(isAllowedTransition('C-ready', 'D-merge'), 'expected C-ready to stay mergeable');` (regression)
   - `assert(!isAllowedTransition('I-ready', 'D-merge'), 'expected I-ready to reject skipped merge');`
   - a writer-level negative reusing the `folder` fixture leaf (still `P-draft`): `assertThrows(() => transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'folder', 'D-merge'), 'Illegal series transition');`
3. Add a deterministic operator-approved advance subcommand to `runCli` (lines 570-581), e.g. `advance <series> <leaf> <to>`: resolve config via `readConfig`, resolve the leaf's worktree via `resolve-worktree.ts`, and perform the approved `C-ready/C-fix → D-merge` write in the main checkout and — when an active worktree exists for the leaf — that worktree copy too, in one idempotent call (no-op when already at the target; illegal targets still throw `Illegal series transition`). Turns the approved advance into one mechanical command instead of an ad-hoc per-root action.
4. Make that approval write **leaf-scoped and deterministic** (the "faster change"): validate only the transitioning leaf — `isAllowedTransition(current.phase, to)` plus the single-leaf structural folder↔state correspondence — write the new phase to both roots, and do **not** call the whole-series `assertSeriesMatchesPhysical` (306-328) on the approval path. That audit re-derives every sibling leaf's `created` via `createdFor` (94-102, an `execFileSync` git log per leaf), which is both the slow step (O(leaves) git invocations) and the non-deterministic one — it threw `Unable to derive created timestamp` on leaf 07's untracked seed when the operator advanced leaf 06 `C-ready → D-merge`. The approval result must depend only on the transitioning leaf, never on whether a sibling seed is git-tracked. Leave `transitionSeriesLeaf` (399-420) and `findSeriesLeavesByPhase` (348-363) on the whole-series audit; only the approval fast-path skips it.
5. Extend `--self-test`: a fixture series with an untracked / zero-git-history sibling leaf where the approved `C-ready → D-merge` advance of a *different* leaf succeeds without throwing and without invoking the whole-series audit; plus coverage of the both-roots idempotent write helper (second call is a no-op; an illegal target throws `Illegal series transition`).
6. Run `bun issues/.scripts/lifecycle.ts --self-test` green.

### Workstream C — distribution + sequencing

1. After leaf 06 settles/merges, re-bundle the edited `lifecycle.ts` into both trees' `init-issues` payloads **through leaf 06's maintainer refresh** (do not hand-edit the present payload copies, which leaf 06 re-bundles from its settled source — a pre-leaf-06 edit would fork or be clobbered, F7).
2. Assert SHA-256 whole-file identity across the three copies (repo origin == both `init-issues` payloads).
3. **Leaf-06-stall fallback (operator-declared urgency only):** land Workstream B first with the interim approval lane restricted to the already-legal `C-ready → D-merge`; defer the `C-fix` approval lane and all of Workstream A; make the interim skill state explicitly to the operator that direct `C-fix` approval is blocked until the law edit lands (so no approval is offered that the writer rejects with `Illegal series transition`).

### Workstream D — verification

1. `bun issues/.scripts/lifecycle.ts --self-test` (run first, localizes the law edit).
2. `bun run framework:verify` (full gate; already chains `--self-test`, `hooks:verify`→`hooks:typecheck`, and `docs:check-merge-recipe-coverage` which checks `merge-issue` in both trees).
3. `git --no-pager diff --check`.
4. Scan both `check-issue` trees: no mechanical "clean review → advance to `D-merge`" language survives; the approval-gate text is present and behavior-equivalent across trees.
5. Both-trees target-diff on the edited blocks (reviewer-identity divergence allowed); SHA-256 identity across the three `lifecycle.ts` copies.
6. Walkthrough: a clean review holds at `C-ready`/`C-fix` and reports merge-ready-pending-approval; an explicit approval advances to `D-merge`; `merge-issue` (separate step) starts from `D-merge`.

## Review Addendum

- Last review date: 2026-06-01
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: D-merge
- Merge readiness: merge-ready, operator approval granted
- Summary: Contract review found no remaining implementation, artifact, grounding, or verification findings. Explicit operator approval advanced the issue to `D-merge`; `merge-issue` is now unblocked.

### Fix Checklist

- [x] No required fixes identified in this review pass.

## Regression Checklist

- [x] `bun issues/.scripts/lifecycle.ts --self-test` green (including the new `C-fix → D-merge` / `C-ready → D-merge` positives, the `!I-ready → D-merge` negative, and the `folder`-leaf writer throw).
- [x] `bun run framework:verify` green.
- [x] `bun run hooks:typecheck` green (also covered inside `framework:verify`).
- [x] `git --no-pager diff --check` clean.
- [x] No mechanical "clean review → advance to `D-merge`" language survives in either `check-issue` tree.
- [x] Both `check-issue` trees behavior-equivalent on the edited blocks; intentional agent-name divergence intact (`.claude`=`Claude`, `.codex`=`Codex`).
- [x] SHA-256 whole-file identity across the three `lifecycle.ts` copies (repo origin + both `init-issues` payloads).
- [x] `merge-issue` still starts from `D-merge`; `check-issue` does not auto-run it (`docs:check-merge-recipe-coverage` both-trees guard passes).
- [x] No new lifecycle state; the eight phases / order / other transitions' approval semantics unchanged.
- [x] `## Review Addendum` `Issue state` line stays truthful to the held phase; `Merge readiness:` carries the readiness verdict.
- [x] Deterministic approved-advance CLI subcommand performs `C-ready/C-fix → D-merge` in the main checkout and (when present) the active worktree copy in one idempotent call; illegal targets throw; `--self-test` covers it.
- [x] The approval write is leaf-scoped: it validates only the transitioning leaf and does not run the whole-series `assertSeriesMatchesPhysical`, so its success and runtime depend only on the transitioning leaf; an untracked sibling seed never aborts it; `--self-test` covers the untracked-sibling approval case.

## Rollout Notes

Leaf `06-init-issues-skill` has merged, satisfying the `lifecycle.ts` payload-bundling barrier. The `lifecycle.ts` edit fans out to three byte-identical copies through leaf 06's maintainer refresh; because the barrier is satisfied, the full skill-plus-law implementation is the active rollout shape.

## Done Means

Leaf 07 is mergeable in isolation once leaf 06 has settled: `lifecycle.ts` allows `C-fix → D-merge` (with `--self-test` covering it and still rejecting illegal advances via the `folder`-leaf writer throw), the `check-issue` skill in both trees holds a clean review in the check phase and reports merge-ready-pending-approval, the operator-approved `→ D-merge` write is the only path into the terminal phase, `merge-issue` remains a separate operator step starting from `D-merge`, no new lifecycle state is introduced, both trees are behavior-equivalent on the edited blocks (reviewer-identity divergence preserved), and the `lifecycle.ts` change is re-bundled SHA-256-identically into both `init-issues` payloads.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` (+ `~/.codex/skills/check-issue/SKILL.md`) — the advance-behavior surface this leaf edits (frontmatter 3, `## Issue Root State` 65, terminal bullets 73-74, `## Review Standard` 125, `## Review Addendum Format` 137-154); agent-name divergence intentionally remains in the review-standard instruction, review-addendum template, and terminal next-step example.
- `~/.claude/skills/consult-issue/SKILL.md` (+ Codex) — the `*-synth → next` approval-gate precedent mirrored here one phase later.
- `~/.claude/skills/merge-issue/SKILL.md` — the unchanged `D-merge`-only downstream finalizer.

### Documentation

- `.claude/docs/reference-index.md` — the lifecycle-authority split (global issue skills own prompt-native phase semantics; `issues/.scripts/lifecycle.ts` owns the executable transition law) that scopes where this fix lands.
- `.claude/docs/llm-context.md` — the Issue Lifecycle Vocabulary (state lives in `state.yaml`; paths are slug-/marker-only; no lifecycle primitive records a per-round reviewer count) grounding R3 and the no-new-state / no-machine-counted-gate decisions.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — the executable transition law this leaf amends (`allowedTransitions` 65-74, `isAllowedTransition` 76-78, `transitionSeriesLeaf` 399-420, `runSelfTest` 499-568, `runCli` 570-581).
- `package.json` — the verify scripts (`framework:verify` line 42, `hooks:verify` line 60, `hooks:typecheck` line 55) the regression battery runs.
- `issues/issue-state-refactor/state.yaml` + `SERIES.md` — the series this leaf joins, and the live corroboration (leaf `init-issues-skill` at `D-merge`; leaf `merge-approval-gate` at `D-merge` after explicit operator approval).
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **`check-issue` documents a `C-fix → D-merge` transition the executable law rejects.** `check-issue/SKILL.md` lines 65, 73-74, 125 name `C-fix → D-merge`, but `issues/.scripts/lifecycle.ts:72` `allowedTransitions['C-fix']` is `['C-ready']` only. Workstream A (`'C-fix': ['C-ready', 'D-merge']`) resolves it, shipped under the R1 ordering rule.
- **`check-issue` treats a clean reviewer verdict as merge authorization, contradicting the lifecycle's approval-gate intent.** Lines 65 and 125 advance mechanically, while `consult-issue`'s `*-synth → next` holds for explicit operator approval. Workstream B reconciles the check boundary to the same posture.
- **`check-issue` lines 73-74 carry pre-migration "rename / prefix" mechanics.** The series moved to slug-only/marker-only paths (the prefix bridge was retired), yet the terminal-transition handling still speaks of committing a "staged rename". Legacy residue adjacent to the edited surface; only the two touched bullets are reworded, the broader cluster (68, 70-72, 75-77) is flagged for a dedicated cleanup leaf, not absorbed (R5).

## Addendum Log

- 2026-06-01: Seeded the implementation scaffold during leaf `07-merge-approval-gate` materialization. Not an execution contract yet; finalized after planning synthesis is approved and the implementation consultant rounds run. Leaf stayed `P-draft`.
- 2026-06-01: Implementation synthesis. Rewrote this scaffold into the canonical execution brief after both implementation consultant files (independent position + one rebuttal round each) converged with no surviving fork. Re-grounded this turn against the configured docs `.claude/docs/reference-index.md` and `.claude/docs/llm-context.md`, and against the live surfaces: `issues/.scripts/lifecycle.ts` (table at 65-74 — edit target line 72; `transitionSeriesLeaf` 399-420; `runSelfTest` 499 with the predicate block 506-509, the `sample`→`C-ready` mutation at 552, and the `folder`-leaf writer negative at 560), and `package.json` (verify scripts). Resolved the execution-grade deltas: (1) both-trees parity is per-surface — SHA-256 whole-file identity only across the three `lifecycle.ts` copies, target-diff parity on `check-issue` edited blocks (trees diverge by design at reviewer-identity lines 130/145/147), edit each tree in place never copy-over; (2) the self-test `→ D-merge` writer negative reuses the `folder` fixture leaf (still `P-draft`), not the `sample` leaf (legal `C-ready → D-merge` after line 552), paired with a `!isAllowedTransition('I-ready','D-merge')` predicate; (3) the readiness field is `Merge readiness:` with `Issue state` kept truthful; (4) R4 resolved — `framework:verify` exists (`package.json:42`) and already wraps `--self-test`, `hooks:verify`→`hooks:typecheck`, and a `merge-issue` both-trees coverage check; (5) R1 hard ordering rule (skill-with-law normal, skill-before-law the only acceptable split, law-before-skill invalid). Advanced the series leaf `I-draft → I-synth` through the module writer (`transitionSeriesLeaf`, the mandated path; not a hand-edit). State held at `I-synth` pending operator approval. Did not commit.
- 2026-06-01: Operator approved the implementation plan as execution-ready. Advanced the series leaf `I-synth → I-ready` through the module writer (`transitionSeriesLeaf`, the mandated path; not a hand-edit); the durable `state.yaml` write landed (leaf now `I-ready`, `created` preserved). Plan approval and the leaf-06 execution barrier are separable: `I-ready` records that the approved plan is complete and execution is the next phase, while execution itself stays recorded as `Status: Blocked` behind leaf `06-init-issues-skill` (`C-fix`, not merged) per the framework's blocked-work pattern (no separate state marker; block recorded in this brief). Nothing auto-executes; `implement-issue` is operator-invoked and will see the block. Did not commit.
- 2026-06-01: Operator-directed scope addition (Claude, Claude Opus 4.8). Folded two determinism items into Workstream A: a deterministic `lifecycle.ts` approved-advance CLI subcommand that writes the main checkout and the active worktree copy in one idempotent call, and a scoping of `assertSeriesMatchesPhysical` so an untracked sibling leaf no longer aborts a legal transition. Surfaced by leaf 06's approved `C-ready → D-merge` advance, where the main write tripped leaf 07's untracked seed. Added to Scope, Deliverables (7-8), Workstream A (steps 3-6), and the Regression Checklist; ships under the same leaf-06 barrier, R1 ordering, and payload re-bundle. Leaf state unchanged (I-ready); not run through a fresh dual-consult round.
- 2026-06-01: Operator-directed scope sharpening (Claude, Claude Opus 4.8). Surfaced while the operator advanced leaf 06 to `D-merge` by hand and asked for a faster, more deterministic `C-ready/C-fix → D-merge` approval than the prior shape. Sharpened the approved-advance determinism work into a **leaf-scoped, deterministic fast path**: the advance subcommand validates only the transitioning leaf and skips the whole-series `assertSeriesMatchesPhysical` reconciliation (306-328) on the approval path — its per-sibling `createdFor` git derivation (94-102) was both the slow step (O(leaves) `git log`) and the step that threw `Unable to derive created timestamp` on leaf 07's untracked seed. This replaces the earlier "scope the git cross-check inside the whole-series audit" shape (still legible in the prior log entry) with the faster "skip the whole-series audit on the approval path" shape; `transitionSeriesLeaf` (399-420) and `findSeriesLeavesByPhase` (348-363) keep the whole-series audit for their call sites. Updated Inherited Intent Snapshot, Implementation Scope, Deliverables 7-8, Workstream A steps 3-5, and the Regression Checklist. Ships under the same leaf-06 barrier, R1 ordering, and payload re-bundle. Leaf state unchanged (`I-ready`); not run through a fresh dual-consult round.
- 2026-06-01: Implementation QA repair (Codex, GPT-5 Codex session). Added `--self-test` coverage for the public approved-advance CLI/helper path using a registered managed worktree fixture: the command writes the main checkout and managed worktree copy, the second call is a no-op, and an illegal target throws `Illegal series transition`. Consolidated managed-worktree discovery by exporting `listManagedWorktrees` / `resolveManagedWorktree` from `lifecycle.ts` and reusing them in `resolve-worktree.ts`, then refreshed both global `init-issues` payload trees with byte-identical script copies. Re-ran `bun issues/.scripts/lifecycle.ts --self-test`, `bun issues/.scripts/resolve-worktree.ts merge-approval-gate` from the main checkout, `bun run hooks:typecheck`, `bun run issues:refresh-init-payload`, `bun run framework:verify`, and hash identity checks. Advanced the leaf to `C-ready` in the main checkout and active worktree copy after repairing the leaf `created` metadata to the lifecycle-audited tracked timestamp.
- 2026-06-01: Independent check pass (Codex, GPT-5 Codex session). Reviewed the implementation against this plan, the configured grounding docs, the worktree diff, the global `check-issue` skill edits, and the refreshed global `init-issues` payloads. No findings; recorded `merge-ready, awaiting operator approval` and kept the leaf at `C-ready`.
- 2026-06-01: Independent check pass (Claude, Claude Opus 4.8). Verified the executed implementation against disk in the active worktree: `bun issues/.scripts/lifecycle.ts --self-test` green (the new `C-fix→D-merge` / `C-ready→D-merge` positives, the `!I-ready→D-merge` negative, the `folder`-leaf writer throw, and the public approval-path coverage — managed-worktree fixture + untracked sibling + idempotent re-call + illegal-target-no-partial-write); `bun run framework:verify` green; SHA-256 identity across the three `lifecycle.ts` copies (worktree origin + both `init-issues` payloads = `f252a963`); both `check-issue` trees behavior-equivalent (only agent-name lines differ). Confirmed the leaf-scoped approval fast path (`advanceSeriesLeafForApproval` / the `advance` CLI) validates only the transitioning leaf and skips the whole-series `assertSeriesMatchesPhysical`, writing both roots idempotently — the requested deterministic change — and that the `listManagedWorktrees`/`resolveManagedWorktree` export reused by `resolve-worktree.ts` resolves the prior duplication finding at net-negative complexity. Confirmed leaf 06 is merged to `main` (commit `17b13c75`), so the leaf-06/F7 barrier is satisfied and execution was legitimate. Findings (documentation-truth only, no code defect, diverging from the concurrent Codex clean verdict above): (1) the brief still declares `Status: Blocked` / leaf 06 `C-fix` / this leaf `I-ready` — stale and self-contradictory with the implemented `C-ready` / merged-leaf-06 reality; (2) the both-trees parity line numbers (130/145/147) are stale — live divergence is at 132/147/149 plus a fourth agent-name site at 207. Advanced the leaf `C-ready → C-fix` through `transitionSeriesLeaf` in the main checkout and the active worktree copy; recorded the fix checklist in the active `## Review Addendum`. Did not re-implement; did not commit.
- 2026-06-01: Claude-finding repair pass (Codex, GPT-5 Codex session). Fixed the documentation-truth findings from Claude's review in this brief only: converted the stale blocked/pre-execution header to the executed `C-fix` repair state, refreshed the leaf-06 corroboration to `D-merge`, and replaced stale reviewer-identity line-number references with kind-based agent-name divergence language. No implementation code changed.
- 2026-06-01: Repair QA pass (Codex subagent Huygens, GPT-5 Codex session). Rechecked the repaired plan copies, lifecycle state, diff cleanliness, and plan-copy text identity. No further corrections were needed; the implementation is again merge-ready awaiting explicit operator approval.
- 2026-06-01: Contract review clean (Codex, GPT-5 Codex session). Reviewed the implementation against this plan, the configured grounding docs, the worktree diff, the global `check-issue` skill edits, and the refreshed global `init-issues` payloads. No remaining findings; recorded `merge-ready, awaiting operator approval` and kept the leaf at `C-ready`.
- 2026-06-01: Operator approval granted (Codex, GPT-5 Codex session). Created implementation commit `15518115` on `worktree-merge-approval-gate` so the active worktree branch was ahead of `main`, then advanced `merge-approval-gate` from `C-ready` to `D-merge` through `advanceSeriesLeafForApproval` with the main checkout as execution root. The writer updated both the main checkout and active worktree `state.yaml` copies.
