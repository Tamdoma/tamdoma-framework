# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Commit the implementation worktree branch durably — at the latest when the operator approves the transition to `D-merge` — instead of leaving all work uncommitted until `merge-issue` NORMALIZE.
- Execution outcome sought: Approved issues always present a real, committed branch delta to `merge-issue`; the recurring "ancestor of main / fast-forward 0 commits / deliverables absent from HEAD" misread stops.
- Why this implementation matters now: Recurring on every merge; `automate-pages-deploy` is live-stuck in `D-merge` with deliverables existing only as uncommitted worktree files.
- Constraints and exclusions: Control-root state authority unchanged; `.claude`/`.codex` skill mirrors stay role-swap-identical; payload origin and stamped scripts stay byte-identical via `sync-payload.ts`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis complete; awaiting operator approval to begin execution (`I-synth -> I-ready`).

## Implementation Scope

Reshape the existing finalize primitive and wire it at the two approved commit points — no new commit subsystem, no `transition` change:

1. `auto-commit-if-dirty.ts` (payload origin): replace the refuse-all on `issues/open/**` with an exclude-and-report split (Fork B).
2. `implement-issue/SKILL.md` (both mirrors): finalize-commit step at implementation completion (Fork A, first commit point).
3. `check-issue/SKILL.md` (both mirrors): finalize-commit at the `D-merge` approval, rewording the approval-authority contract at all three sites where it currently says approval advances lifecycle state and nothing else (Fork A, second commit point — the operator's requested floor).
4. `merge-issue/SKILL.md` (both mirrors): reword NORMALIZE so a clean (already-committed) worktree is the expected case; keep the auto-commit call as a residual safety net.
5. Propagation + verification across the three sync regimes.

## Non-Goals

Inherited from `planning/plan.md` Non-Goals: no lifecycle phase-model or control-root state-authority redesign; no change to `merge-branch.ts` conflict file-class rules or own-folder reconciliation; no state surgery on the live `automate-pages-deploy` issue; no changes to unrelated lifecycle skills; no special boundary-spanning rename reconciliation (named as a known limitation, not built — YAGNI).

## Deliverables

- `auto-commit-if-dirty.ts` exclude-and-report behavior + rewritten self-test, edited at the `.claude` payload origin and propagated to the `.codex` payload mirror and the repo stamped copy via `sync-payload.ts` (byte-identical).
- `implement-issue/SKILL.md` (`.claude` + `.codex`): finalize-commit step between the QA pass and the `C-ready` transition.
- `check-issue/SKILL.md` (`.claude` + `.codex`): three-site approval-authority reword adding the `D-merge` finalize-commit, gated on the auto-commit process exit status, surfacing the commit report verbatim.
- `merge-issue/SKILL.md` (`.claude` + `.codex`): NORMALIZE reworded to treat a clean worktree as expected.
- Live verification that `automate-pages-deploy` merges with deliverables in `HEAD`.

## Risks

1. **Three sync regimes, edited differently (highest-leverage correctness risk).** The eight touched files fall into three regimes that this issue's own tooling treats differently, and editing any of them in the wrong regime produces silent drift:
   - **Sync-managed script** — `auto-commit-if-dirty.ts` is edited in exactly one place, the `.claude` payload origin; `sync-payload.ts` copies it to the `.codex` payload mirror and the repo stamped copy and asserts byte-identity (`init-issues/scripts/sync-payload.ts`, `copyPayload` byte-identity assert + targets `[codexMirror, ...repo]`). Hand-editing the `.codex` payload or the repo copy is wrong — the next sync overwrites it and risks transient drift.
   - **Hand-mirrored prose** — the three `SKILL.md` files are **not** in `sync-payload.ts`'s `PAYLOAD_FILES`; each is edited in both `.claude` and `.codex` by hand and kept role-swap-identical.
   - **Sync target** — the repo's stamped `issues/.scripts/auto-commit-if-dirty.ts` is never hand-edited.
2. **Sync does not self-test this script.** `sync-payload.ts` runs `--self-test` only for `lifecycle.ts`, `classify-merged-issue-roots.ts`, and `audit-reference-index-drift.ts` — **not** `auto-commit-if-dirty.ts`. The new self-test must be run explicitly (`bun issues/.scripts/auto-commit-if-dirty.ts --self-test`) after stamping; the sync's green output does not cover it.
3. **`check-issue` is a three-site reword, not a single-lane insert.** The approval-authority contract asserts "approval advances lifecycle state only" in three separate places (authority enumeration, review-state-rename clause, Review Standard step). Editing only the approval lane leaves the other two contradicting the new behavior, and `check-issue`'s own contract-review pass is built to flag exactly that internal drift. Treat the three as one atomic edit set; preserve each site's surrounding prohibitions verbatim (no merging, rebasing, pushing, cleanup commits, branch/worktree deletion, broadcast).
4. **This issue under-represents itself in its own worktree diff.** Most deliverables live outside the repo (the three global `SKILL.md` files and the payload origin under `C:/Users/ijura/.claude` and `.codex`); only the stamped `issues/.scripts/auto-commit-if-dirty.ts` lands in the repo. When this issue runs through `implement-issue`, the worktree finalize commit captures only that one file, and `merge-branch.ts`'s branch-delta probe sees only it. The checker must inspect the global files directly and must not read a one-file worktree diff as "implementation incomplete." Recorded in `## Review Addendum`.
5. **Finalize-message drift across the three call sites.** If `implement-issue`, `check-issue`, and NORMALIZE use different commit subjects, the worktree accumulates inconsistent finalize subjects and the "already clean at NORMALIZE" assumption breaks. Pin the literal `feat(<slug>): finalize changes` template at all three sites.
6. **Boundary-spanning rename (named limitation, not a blocker).** `parsePorcelainPaths` emits both halves of an `R`/`C` entry; a rename that crosses the eligibility boundary (deliverable path ↔ `issues/open/**`) splits the pair across `eligible`/`skipped`, so staging only `eligible` would stage a half-rename. This is outside the intended finalize input. Name it as a known limitation in the self-test; do not build rename reconciliation.
7. **Approval now has a commit failure mode.** Pathological worktree dirt could make the `D-merge` approval auto-commit fail. The approval gates on the process exit status and refuses to advance on non-zero exit — failing loudly at approval beats failing silently at merge.

## Ordered Execution Structure

Execute in dependency order: make the commit primitive correct before any skill calls it at a new point, then wire the call sites, then the safety-net reword, then live verification. Line numbers below are locator hints from this synthesis pass, not the contract — re-grep the current files and edit the matching prose/behavior rather than trusting stale anchors.

**Step 1 — `auto-commit-if-dirty.ts` exclude-and-report (payload origin only).**
Edit `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`. In `runAutoCommit`, replace the refuse-all block with a path split:
- `eligible = dirtyPaths.filter((p) => !isIssueLifecyclePath(p))`
- `skipped  = dirtyPaths.filter(isIssueLifecyclePath)`
- `eligible.length === 0`: return a report naming the skipped count/paths and commit nothing (no empty commit) — short-circuit before `git add` so an empty pathspec is never passed.
- else: `git add -- ...eligible`, `git commit -m <message>`, return a report stating the committed count and listing skipped issue-folder paths when `skipped.length > 0`.
- Keep `AutoCommitError` for the worktree-not-found path (unrelated to the lifecycle refusal). Keep `isIssueLifecyclePath` exactly as-is — it is the structural boundary that guarantees auto-commit can never stage any `issues/open/**` path, which preserves the state-authoring invariant without a runtime guard, and matches the OWN/cross definition `merge-branch.ts` already uses.

**Step 2 — self-test rewrite (same file).**
Replace the two refusal fixtures (lifecycle `state.yaml` refusal; rename refusal) with skip-and-report assertions; keep the clean and implementation-only-commit fixtures untouched:
- own-dirt: deliverable + dirty own `issues/open/<slug>/implementation/plan.md` → commits the deliverable only, reports the skipped own path, worktree still shows the skipped path dirty afterward.
- cross-issue-dirt: deliverable + dirty `issues/open/<other>/**` → commits the deliverable, reports the skip, **no throw**.
- only-issue-folder-dirt: dirty `issues/open/<slug>/**`, no eligible deliverable → no commit (branch tip unmoved), report names "no eligible deliverable paths".
- Add a brief note that boundary-spanning renames are an unsupported finalize input (known limitation; no special handling).

**Step 3 — stamp and verify the script.**
`bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` (propagates origin → `.codex` payload mirror → repo, asserts byte-identity). Then run the script self-test explicitly (sync does not): `bun issues/.scripts/auto-commit-if-dirty.ts --self-test`.

**Step 4 — `implement-issue/SKILL.md` finalize commit (both mirrors).**
In Execution Workflow, between the QA pass and the `C-ready` transition, add a finalize-commit step: `bun issues/.scripts/auto-commit-if-dirty.ts <worktree-name> --message "feat(<slug>): finalize changes"`, report the committed file count and any skipped issue-folder paths, and do not run the transition if the commit step errors (non-zero exit). Reuse the exact NORMALIZE finalize message so a later NORMALIZE auto-commit finds the worktree already clean.

**Step 5 — `check-issue/SKILL.md` D-merge approval floor (both mirrors).**
Reword all three approval-authority assertions (authority enumeration, review-state-rename clause, Review Standard step) in one atomic pass so the `C-ready/C-fix -> D-merge` approval authorizes and runs `auto-commit-if-dirty.ts <worktree-name> --message "feat(<slug>): finalize changes"` before/atomically with the state advance. Gate on the process **exit status** (not on string-matching the report); surface the commit report verbatim, including skipped issue-folder (own and cross) paths; refuse to advance to `D-merge` on non-zero exit. Preserve every existing prohibition in each site's surrounding prose: the approval still never authorizes merging, rebasing, pushing, cleanup commits, branch/worktree deletion, or broadcast. The widening is scoped to "make the reviewed worktree deliverables durable," nothing else.

**Step 6 — `merge-issue/SKILL.md` NORMALIZE reword (both mirrors).**
No call change. Reword so an already-committed (clean) worktree is the expected case and the auto-commit is the residual safety net for the rare uncommitted-at-merge path. Do not touch the rebase/foreign-dirt/overlap logic, and keep the `git add -A` / `git commit -a` ban intact.

**Step 7 — mirror parity check.**
Diff each `SKILL.md` pair (`.claude` vs `.codex`): differs only by Claude<->Codex role swaps.

**Step 8 — live verification on `automate-pages-deploy` (Workstream 4).**

## Review Addendum

- **Self-deliverable verification caveat (this issue).** The worktree diff for *this* issue contains only the stamped `issues/.scripts/auto-commit-if-dirty.ts`. The three `SKILL.md` deliverables and the payload origin live outside the repo under `C:/Users/ijura/.claude` and `.codex` and are invisible to the worktree diff and to `merge-branch.ts`. Whoever checks this issue must inspect those global files directly and must not read a one-file worktree delta as "implementation missing." This caveat belongs in the implementation summary as well.

### Review - Codex

- Last review date: 2026-06-12
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: implementation QA clean; ready for finalize commit and C-ready transition
- Summary: No required fixes. Verified contract compliance across global skill mirrors, payload/stamped script propagation, required self-tests, and live main-HEAD deliverable evidence.

#### Fix Checklist
- [x] No required fixes from Codex QA.

## Regression Checklist

- [x] `lifecycle.ts --self-test` passes; `transition` single-commit fixtures unchanged (Fork C keeps `transition` control-root-pure).
- [x] `merge-branch.ts` own-folder reconciliation and committed cross-issue-delta gate unchanged (it remains the single hard gate for committed cross-issue deltas).
- [x] `auto-commit-if-dirty.ts --self-test` passes (run explicitly after stamping).
- [x] No `SKILL.md` introduces `git add -A` / `git commit -a` against the main checkout (NORMALIZE ban preserved).
- [x] Byte-identity: payload origin = `.codex` payload mirror = repo stamped copy (sync report clean).
- [x] Each `SKILL.md` pair differs only by Claude<->Codex role swaps.

## Rollout Notes

- The script change must land and pass its explicit self-test before the new commit-point call sites are exercised — otherwise the `check-issue` floor itself throws on the bookkeeping dirt `implement-issue` is contractually required to produce.
- The eight touched files cross machine boundaries (global `.claude`/`.codex` skill dirs + this repo). The stamped repo script is the only piece captured by version control here; the rest are global skill state.

## Done Means

An approved issue's implementation is durably committed on its worktree branch no later than `D-merge` approval, and `merge-issue` merges a real branch delta instead of discovering uncommitted work at merge time. The live `automate-pages-deploy` issue merges through the repaired flow with `.claude/skills/dev-cf-workers-deploy/` present in `HEAD`.

## Grounding Anchors

- `issues/.scripts/auto-commit-if-dirty.ts`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/merge-branch.ts`
- `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

- `implement-issue` QA bookkeeping (checklist writes to the worktree `implementation/plan.md`) contradicts the current `auto-commit-if-dirty.ts` refuse-all on `issues/open/**`; the exclude-and-report change resolves it. (Confirmed against `auto-commit-if-dirty.ts` and `implement-issue/SKILL.md`.)
- `check-issue` asserts approval authorizes "only the lifecycle-state advance" in three places; the operator intent is that approval also makes the reviewed work durable, so all three must move together. (Confirmed against `check-issue/SKILL.md`.)
- `sync-payload.ts` self-tests three scripts but not `auto-commit-if-dirty.ts`; the verification step compensates with an explicit self-test run. (Confirmed against `sync-payload.ts`.)

## Addendum Log

- 2026-06-11: Scaffold created at issue creation; awaiting planning synthesis.
- 2026-06-12: Implementation synthesis written. Both consultants converged on the full execution spine (script-first exclude-and-report, eligible/skipped split, no empty commit, `AutoCommitError` kept for worktree-not-found, `lifecycle.ts`/`merge-branch.ts` untouched, both commit points, NORMALIZE demoted to safety net, propagation via `sync-payload.ts`). No fork survived. Folded in the four resolved refinements: check-issue as a three-site reword, self-deliverable verification caveat, boundary-spanning rename named as a known limitation, and exit-status (not stdout-parse) gating on the approval auto-commit. Plan names stable surfaces/behavior; line numbers are locator hints only. State stays `I-synth` pending operator execution approval.
- 2026-06-12: Review - Codex (Codex / Codex (GPT-5)): QA pass found no required fixes. Confirmed SHA256 script identity across origin/mirror/worktree, normalized `.claude`/`.codex` parity for implement/check/merge skills, passing auto-commit/lifecycle/merge-branch self-tests, and `.claude/skills/dev-cf-workers-deploy/` present in local `main` HEAD.
