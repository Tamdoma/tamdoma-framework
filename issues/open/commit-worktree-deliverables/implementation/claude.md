# Position

The planning decision is settled and clean to execute. The implementation risk is not "what to change" — Forks A/B/C already fix that — it is **change-propagation correctness across the three mirror surfaces**, because the edited files live in three different sync regimes that this issue's own tooling treats differently:

1. The lifecycle **script** (`auto-commit-if-dirty.ts`) is sync-managed. Editing it by hand in all three places is the wrong move: `sync-payload.ts` copies the `.claude` payload origin to *both* the `.codex` payload mirror and the repo, asserting byte-identity (`init-issues/scripts/sync-payload.ts:67-75`, `:93-103`). So the script is edited in exactly **one** place — the `.claude` payload origin — and `sync-payload.ts --into <repo>` propagates it. The plan's Workstream 1 bullet "Mirror the payload change to `.codex`" is satisfied *by the sync run*, not by a separate hand-edit; hand-editing the `.codex` payload would just be overwritten on the next sync and risks transient drift.
2. The three **SKILL.md** files (`implement-issue`, `check-issue`, `merge-issue`) are *not* in `sync-payload.ts`'s `PAYLOAD_FILES` list (`sync-payload.ts:9-18`). They are hand-mirrored prose. Each must be edited in both `.claude` and `.codex` by hand, kept role-swap-identical.
3. The repo's stamped `issues/.scripts/auto-commit-if-dirty.ts` is a sync *target*, never hand-edited.

The second non-obvious execution fact: `sync-payload.ts` runs `--self-test` only for `lifecycle.ts`, `classify-merged-issue-roots.ts`, and `audit-reference-index-drift.ts` (`sync-payload.ts:20-24`, `:77-81`). `auto-commit-if-dirty.ts` is **not** self-tested by the sync run. So the new exclude-and-report self-test must be run explicitly (`bun issues/.scripts/auto-commit-if-dirty.ts --self-test`) after the stamp — the sync's green output does not cover it.

Both facts are inline-grounded contracts, so they belong in the execution order rather than discovered mid-run.

# Recommended Direction

Execute in dependency order: script first (so the commit primitive is correct before any skill calls it at a new point), then the two new call sites, then the safety-net reword, then live verification.

**Step 1 — `auto-commit-if-dirty.ts` exclude-and-report (payload origin only).**
Edit `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`. Replace the refuse-all block (`issues/.scripts/auto-commit-if-dirty.ts:76-79`) with a path split inside `runAutoCommit`:

- `eligible = dirtyPaths.filter((p) => !isIssueLifecyclePath(p))`
- `skipped  = dirtyPaths.filter(isIssueLifecyclePath)`
- If `eligible.length === 0`: **return** a report string naming the skipped count/paths and commit nothing (the no-empty-commit rule). Do not call `git add`/`git commit`.
- Else: `git add -- ...eligible`, `git commit -m <message>`, return a report that states the committed count **and** lists skipped issue-folder paths when `skipped.length > 0`.

Keep `AutoCommitError` for the worktree-not-found path (`:66`) — that throw is unrelated to the lifecycle refusal and must survive. Keep `isIssueLifecyclePath` (`:28-30`) exactly as-is; it is the structural boundary that guarantees auto-commit can never stage any `issues/open/**` path, which is what preserves the state-authoring invariant without a runtime guard.

The staging change is from `...dirtyPaths` (`:81`) to `...eligible`. The eligible-empty branch must short-circuit before `git add` so an empty pathspec is never passed.

**Step 2 — self-test rewrite (same file).**
Replace the two refusal fixtures (`:109-115` lifecycle `state.yaml`; `:113-115` rename) with skip-and-report assertions, and keep the clean and implementation-only-commit fixtures (`:101-107`) untouched:

- own-dirt: deliverable `src/feature.txt` + dirty `issues/open/sample/implementation/plan.md` → report includes `Auto-committed 1 file` and names the skipped own path; worktree still shows the skipped issue path dirty afterward.
- cross-issue-dirt: deliverable + dirty `issues/open/other/state.yaml` → commits the deliverable, reports the skip, **no throw**.
- only-issue-folder-dirt: dirty `issues/open/sample/state.yaml`, no eligible deliverable → no commit (assert `git rev-list --count HEAD` unchanged or branch tip unmoved), report names "no eligible deliverable paths".

The existing fixture helper `writeFixtureFile` plus the `sample`/`other` slug pattern already supports all three; the cross-issue case just writes under `issues/open/other/`.

**Step 3 — stamp and verify the script.**
`bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework`. This propagates origin → `.codex` payload mirror → repo and asserts byte-identity. Then run the auto-commit self-test explicitly (sync does not): `bun issues/.scripts/auto-commit-if-dirty.ts --self-test`.

**Step 4 — `implement-issue/SKILL.md` finalize commit (both mirrors).**
In Execution Workflow, between the QA pass (step 9) and the `C-ready` transition (step 10, `implement-issue/SKILL.md:119-121`), add a finalize-commit step: run `bun issues/.scripts/auto-commit-if-dirty.ts <worktree-name> --message "feat(<slug>): finalize changes"`, report the committed file count and any skipped issue-folder paths, and do not run the transition if the commit step errors. Reuse the **exact** NORMALIZE finalize message `feat(<slug>): finalize changes` (`merge-issue/SKILL.md:70`) so that when NORMALIZE's safety-net auto-commit later runs, the worktree is already clean and it reports clean rather than producing a divergent second commit subject.

**Step 5 — `check-issue/SKILL.md` D-merge approval floor (both mirrors).**
The approval authority is asserted in **three** places, all of which currently say the approval does *only* the state advance: `check-issue/SKILL.md:72`, `:81`, and `:146`. All three must be reworded consistently, or the skill self-contradicts. Add the worktree finalize auto-commit as authorized at the `C-ready/C-fix -> D-merge` approval: run `auto-commit-if-dirty.ts <worktree-name> --message "feat(<slug>): finalize changes"` before/atomically with the state advance, surface the committed count and any skipped issue-folder (including cross-issue) paths in the approval output, and refuse to advance to `D-merge` on commit failure. Preserve every existing prohibition in the same sentence: the approval still never authorizes merging, rebasing, pushing, cleanup commits, branch/worktree deletion, or broadcast. The widening is scoped to "make the reviewed worktree deliverables durable," nothing else.

**Step 6 — `merge-issue/SKILL.md` NORMALIZE reword (both mirrors).**
NORMALIZE already calls `auto-commit-if-dirty.ts <worktree-name> --message "feat(<slug>): finalize changes"` (`merge-issue/SKILL.md:70`, `:131`). No call change needed. Reword so an already-committed (clean) worktree is the expected case and the auto-commit is the residual safety net for the rare path that reaches merge uncommitted — not the primary commit point. Do not touch the rebase/foreign-dirt/overlap logic in the same step.

**Step 7 — live verification on `automate-pages-deploy`** per Workstream 4.

# Risks

1. **Most of this issue's deliverables are not under any worktree or even under the repo.** The global SKILL.md files and the payload origin live under `C:/Users/ijura/.claude` and `.codex` — outside `D:/Code/Tamdoma/tamdoma-framework` entirely. Only the stamped `issues/.scripts/auto-commit-if-dirty.ts` lands in the repo. Consequence: when *this* issue itself runs through `implement-issue`, the worktree finalize commit will capture only the one stamped script file; the skill-prose deliverables are invisible to the worktree diff and to `merge-branch.ts`. `check-issue` must inspect the global files directly, not infer completeness from the worktree diff. Smallest mitigation: state this explicitly in the implementation summary and the `## Review Addendum` so the checker does not misread a one-file worktree delta as "implementation missing." (Grounded in `sync-payload.ts:9-18` PAYLOAD_FILES scope and `merge-issue/SKILL.md:70` worktree-only commit scope.)
2. **Rename spanning the eligibility boundary.** `parsePorcelainPaths` (`auto-commit-if-dirty.ts:13-26`) emits both halves of a rename/copy. A rename that moves a file from a deliverable path into `issues/open/**` (or vice versa) would put one half in `eligible` and one in `skipped`, and staging only the eligible half stages a half-rename. This is an unusual case (the existing rename fixture is wholly inside `issues/open/`), but it should be a named known-limitation in the self-test comment rather than silently mishandled. Recommend: keep the simple per-path filter (matches the existing porcelain handling) and add a one-line note that boundary-spanning renames are not a supported finalize input; do not build special rename reconciliation (YAGNI).
3. **Triple-location check-issue edit.** Missing one of the three approval-authority assertions (`:72`, `:81`, `:146`) leaves the skill internally contradictory and could be flagged by a later check pass. Treat all three as one atomic edit set.
4. **Message-template drift between the two new commit points and NORMALIZE.** If implement-issue or check-issue uses a different subject than `feat(<slug>): finalize changes`, the worktree accumulates inconsistent finalize subjects and the "already clean at NORMALIZE" assumption breaks. Pin the literal template at all three call sites.
5. **Role-swap parity.** The three SKILL.md pairs must differ only by Claude<->Codex swaps. A finalize step worded slightly differently between mirrors is exactly the drift `check-issue`/sync discipline exists to catch. Diff each pair after editing.

# Simpler Alternative

The plan adopts Fork A's **both** commit points (implement-issue + check-issue). A genuinely simpler execution is **check-issue approval only** — the operator's explicitly requested floor — and skip the implement-issue commit point. That is fewer edits (one SKILL.md pair instead of two) and still guarantees durability at `D-merge`.

I do **not** recommend collapsing to it. The planning decision already weighed this: the implement-issue commit point closes the loss window at the moment work completes and hands `check-issue` a pinned commit to review rather than dirty files, and every `C-fix` repair re-check re-crosses the check-issue floor anyway. The both-points design is the settled decision; I record the single-point fallback only as the contingency if the implement-issue edit proves unexpectedly entangled. The exclude-and-report script change (Step 1) is **non-negotiable in either path** — without it the check-issue floor itself throws on the bookkeeping dirt `implement-issue` is contractually required to produce (`auto-commit-if-dirty.ts:76-79` vs `implement-issue/SKILL.md:123-129`).

# Checklist

### Workstream 1 — script: exclude-and-report
- [ ] Edit `init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` (origin): split `dirtyPaths` into `eligible`/`skipped`, stage/commit only `eligible`, return-with-no-commit when `eligible` empty, report skipped issue-folder paths. Remove the refuse-all (`:76-79`); keep `AutoCommitError` for worktree-not-found (`:66`) and `isIssueLifecyclePath` (`:28-30`).
- [ ] Rewrite self-test: replace refusal fixtures (`:109-115`) with own-dirt, cross-issue-dirt, only-issue-folder-dirt (no commit) assertions; keep clean and implementation-only fixtures (`:101-107`).
- [ ] `bun .../init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` (propagates to `.codex` payload mirror + repo, asserts byte-identity).
- [ ] `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` explicitly (sync does not run it).

### Workstream 2 — commit-point contracts
- [ ] `implement-issue/SKILL.md` (`.claude` + `.codex`): add finalize commit between QA (step 9) and `C-ready` transition (`:119-121`), message `feat(<slug>): finalize changes`, report counts, no transition on commit failure.
- [ ] `check-issue/SKILL.md` (`.claude` + `.codex`): reword all three approval-authority assertions (`:72`, `:81`, `:146`) to authorize + run the finalize commit at `D-merge` approval, surface committed/skipped paths, refuse advance on failure; preserve the merge/rebase/push/cleanup prohibitions verbatim.
- [ ] `merge-issue/SKILL.md` (`.claude` + `.codex`): reword NORMALIZE (`:70`) so clean worktree is the expected case; keep the call and rebase/foreign-dirt logic unchanged.
- [ ] Diff each SKILL.md pair: differs only by Claude<->Codex role swaps.

### Workstream 3 — regression preservation
- [ ] `lifecycle.ts --self-test` passes; `transition` single-commit fixtures unchanged (Fork C keeps `transition` control-root-pure).
- [ ] `merge-branch.ts` own-folder reconciliation and cross-issue committed-delta gate unchanged.
- [ ] No SKILL.md introduces `git add -A` / `git commit -a` against the main checkout (`merge-issue/SKILL.md:70` ban preserved).
- [ ] Byte-identity: payload origin = `.codex` payload mirror = repo stamped copy (sync report clean).

### Workstream 4 — live verification on `automate-pages-deploy`
- [ ] Run `merge-issue automate-pages-deploy`: NORMALIZE/upstream commit lands deliverables on `worktree-automate-pages-deploy`, `merge-branch.ts` reports ≥1 commit, merge lands `.claude/skills/dev-cf-workers-deploy/` in `HEAD`, FINALIZE/SWEEP complete.
- [ ] Post-merge `git log` shows a finalize commit on the branch (not only control-root checkpoints); the "ancestor of main / 0 commits" misread does not reproduce.

### Self-deliverable caveat (this issue)
- [ ] Record in the implementation summary and `## Review Addendum` that the worktree diff for *this* issue contains only the stamped `issues/.scripts/auto-commit-if-dirty.ts`; the SKILL.md and payload-origin deliverables live outside the repo and must be checked directly.

## Rebuttal Addendum

Codex's independent position and mine converge on the whole spine — script-first, exclude-and-report with an eligible/skipped split, `eligible`-only staging, no empty commit, `AutoCommitError` retained for worktree-not-found, `lifecycle.ts` and `merge-branch.ts` untouched, both commit points, NORMALIZE demoted to safety net, propagation via `sync-payload.ts` rather than hand-copying. I take none of that as contested; judged neutrally, Codex's ordered direction is a correct execution skeleton. My rebuttal is that three of its steps are necessary but **insufficient as written**, and an implementer following them literally would ship a subtly broken result.

**1. The `check-issue` edit is a three-site reword, not a single-lane insertion (strongest point).** Codex step 9 wires the finalize commit "only in the explicit `D-merge` approval lane, before the lifecycle transition." That lane is the right place — but `check-issue` asserts that the approval does *only* the state advance in **three** separate locations: the authority enumeration (`check-issue/SKILL.md:72`), the review-state-rename clause (`:81`), and the Review Standard step (`:146`). All three say, in different words, that the approval moves lifecycle state and nothing else. Editing only the lane Codex names leaves `:81` and `:146` flatly contradicting the new behavior, and `check-issue`'s own contract-review pass is built to flag exactly that kind of internal drift as a finding (`:125`, `:135`). So the smallest *correct* fix is to reword all three sites in one atomic pass, each preserving its surrounding prohibitions (no merging, rebasing, pushing, cleanup, deletion, broadcast — `:72`). Codex's step 9 is true but under-scoped; treat it as "reword the approval contract," not "insert a command."

**2. Codex's risk list omits the self-referential verification gap.** Codex's four risks (mirror drift, staging issue artifacts, weakening approval on auto-commit failure, live-issue-last) are all real and I agree with each. But none of them captures that *this* issue's deliverables are mostly outside the repo: the three `SKILL.md` files and the payload origin live under `C:/Users/ijura/.claude` and `.codex`, and only the stamped `issues/.scripts/auto-commit-if-dirty.ts` lands inside `D:/Code/Tamdoma/tamdoma-framework` (`sync-payload.ts:9-18` scopes the payload to scripts only; SKILL.md files are not in `PAYLOAD_FILES`). Consequence: when this issue runs through `implement-issue`, the new worktree finalize commit will capture a single file, and `merge-branch.ts`'s branch-delta probe sees only that file. A checker who reads the one-file worktree diff as "implementation incomplete" would be wrong. This must be recorded for the `check-issue` pass (my position's self-deliverable caveat), and Codex's plan has no equivalent line — its checklist verifies the *mechanism* (`--self-test`, byte-identity) but not the *meta-risk* that this issue's own merge under-represents its deliverables.

**3. "Rename/copy porcelain remains covered" only holds within the issue folder.** Codex step 7's last self-test bullet asserts rename/copy issue-folder porcelain "remains covered by the parser and is skipped, not committed." That is true for a rename wholly inside `issues/open/**`, which is what the existing fixture exercises (`auto-commit-if-dirty.ts:113-115`). It is *not* automatically true for a rename that crosses the eligibility boundary: `parsePorcelainPaths` emits both halves of an `R`/`C` entry (`:13-26`), so a move from a deliverable path into `issues/open/**` (or out of it) puts one half in `eligible` and one in `skipped`, and staging only `eligible` stages a half-rename. This is an unusual input, not a blocker — but Codex's "remains covered" wording would let an implementer assume the parser handles it. The correct move is to name boundary-spanning renames as an explicit known limitation in the self-test comment rather than imply coverage; do not build rename reconciliation for it (YAGNI). We agree on the within-folder case; I am only sharpening the boundary case Codex's phrasing glosses.

**Where Codex sharpens *me*, and I concede it:** Codex's "do not parse auto-commit stdout into a new machine contract; surface the report verbatim" (its independent position, closing paragraph) is the right call and tightens my Step 5. The `check-issue` refuse-on-failure gate should key on the process **exit status**, not on string-matching the report text — that keeps `auto-commit-if-dirty.ts` a single-interface helper and avoids coupling skill prose to its exact output strings. I fold that in: gate on non-zero exit, surface stdout as-is. One footnote — Codex step 1's "copies it … after running self-tests" slightly overstates the sync's coverage, since `sync-payload.ts` only self-tests `lifecycle.ts`, `classify-merged-issue-roots.ts`, and `audit-reference-index-drift.ts` (`sync-payload.ts:20-24`); Codex's own checklist line ("Run `auto-commit-if-dirty.ts --self-test`") correctly compensates, so this is a wording nit, not a plan defect.

Net: adopt Codex's ordered direction as the execution skeleton, with check-issue treated as a three-site contract reword, the self-deliverable verification caveat carried into the review addendum, and the boundary-spanning rename named as a known limitation. Nothing here reopens a fork; both positions resolve to the same execution plan once these three are tightened.

## Addendum Log

- 2026-06-11: Placeholder file created at issue creation.
- 2026-06-12: Independent Claude implementation position written. Grounded the execution order in the three sync regimes (sync-managed script via `sync-payload.ts`, hand-mirrored SKILL.md prose, repo as sync target), flagged that `sync-payload.ts` does not self-test `auto-commit-if-dirty.ts`, that `check-issue` asserts approval authority in three places that must move together, and that this issue's own non-repo deliverables make the worktree diff a partial view.
- 2026-06-12: Claude rebuttal addendum written against Codex's independent position. Agreement on the full spine; three tightenings — check-issue is a three-site reword (`:72`/`:81`/`:146`) not a single-lane insert, Codex's risk list omits the self-deliverable verification gap, and "rename remains covered" holds only within the issue folder; conceded Codex's exit-code-not-stdout gating. No fork reopened.
