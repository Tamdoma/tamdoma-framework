# Planning Brief — merge-divergence-tolerance

Seed: `issues/open/merge-divergence-tolerance.md`

## User Intent Snapshot

**Requested change.** Make `merge-issue` finish a merge-ready issue without manual surgery when the only obstacles are benign, path-disjoint divergence: (a) unrelated concurrent commits advancing `main` during the run, and (b) the merging branch carrying its own `issues/open/<slug>/` artifact snapshot.

**Outcome sought.** A reviewed `D-merge` issue merges cleanly while another issue concurrently advances its own `state.yaml` on `main`, and while the branch carries `plan.md`/`claude.md`/`codex.md` edits under its own issue folder — with no operator override, no manual rebase, and no manual `plan.md` reset. Control-root authority is preserved: the worktree's inert snapshot never wins.

**Why this matters now.** Ordinary multi-issue operation (one issue merging while another advances in the same checkout) currently dead-locks a clean merge. Two established framework intents — path-disjoint foreign tolerance, and control-root-owns-lifecycle — are in tension with the live hard-stop behavior. The defect is fully framework-owned; no consumer-app code is implicated.

**Constraints and exclusions.** Do not weaken control-root authority (reconcile must resolve toward the control root). Do not tolerate *overlapping* divergence (the run-write-set overlap test is the proceed/stop line). Do not change genuine content-conflict resolution or the OWNED / SHARED-REGISTRY / SHARED-LOGIC file-class rules. Keep the change additive to the merge-foreign-tolerance philosophy, not a redefinition. No consumer-app remediation.

**Decision trigger.** Planning is approved when the phase resolves: (1) where the disjoint-commit re-baseline and the issue-folder reconcile each live (merge-issue NORMALIZE prose vs `merge-branch.ts`), (2) what the safe reconcile operation is, and (3) whether the upstream authoring "fix" (recommendation 3) is actually needed or is a misframe of which issue-folder files are control-root-only.

## Scope

In scope (framework only):

- **Disjoint-commit tolerance in NORMALIZE.** Replace the unconditional "abort if `main` changed by merge start" clause with a re-baseline-and-proceed path gated by the same run-write-set overlap predicate the foreign-*dirt* path already uses. Stop only when a new `main` commit overlaps a run-write-set path, naming it. *(Primary.)*
- **Auto-reconcile the branch's own `issues/open/<slug>/` delta in the merge path.** Before merging, realign the issue's own folder paths to the control-root version (never the worktree's inert snapshot), so the merge proceeds without a manual reset. The issue folder is removed at FINALIZE regardless. *(Primary.)*
- **Upstream authoring question (resolve, don't presume).** Determine whether `implement-issue`/`check-issue` authoring `plan.md` into the worktree is actually a defect, or whether `plan.md`/`claude.md`/`codex.md` are legitimately worktree-editable artifacts and only `state.yaml` is control-root-only. *(Secondary / candidate root cause; the planning fork below resolves it.)*
- Extend — do not replace — the foreign-dirt tolerance, the control-root authority model, and the merge file-class rules.

## Non-Goals

- Weakening or bypassing control-root lifecycle authority; the worktree's inert snapshot must still never win a reconcile.
- Tolerating overlapping divergence (a concurrent commit or dirt that touches a run-write-set path must still stop).
- Any change to merge conflict resolution for genuine content conflicts (OWNED / SHARED-REGISTRY / SHARED-LOGIC classes).
- Changing the FINALIZE issue-folder removal behavior.
- Any consumer-app behavior.

## Deliverables

1. Reworked NORMALIZE clause in `merge-issue` `SKILL.md` (global skill: `~/.claude/skills/merge-issue/SKILL.md`) that re-baselines on disjoint `main` movement and stops only on run-write-set overlap.
2. Reworked `issues/.scripts/merge-branch.ts` `runMerge()` / `branchLifecycleDeltas()` that auto-reconciles the issue's own `issues/open/<slug>/` branch delta to the control-root version instead of throwing, with its `--self-test` updated from "asserts throw" to "asserts reconcile-and-merge."
3. New acceptance fixture(s) under `.claude/workflow/fixtures/tamdoma-merge-issue/` plus new `KNOWN_COVERAGE` tokens in `.claude/workflow/scripts/check-merge-recipe-coverage.ts` so the new tolerances are coverage-gated the same way `normalize:foreign-tolerated` / `normalize:overlap-stop` are.
4. A resolved decision on the upstream authoring question, recorded here and (only if a change is warranted) carried into the implementation brief as a scoped edit to `implement-issue`/`check-issue`.

## Inputs Reviewed

- Seed report `issues/open/merge-divergence-tolerance.md`.
- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE step (the `git rev-parse main` abort clause + adjacent foreign-dirt tolerance), MERGE step delegation to `merge-branch.ts`, FINALIZE folder removal, run-write-set definition.
- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` (lines 45–49) and `runMerge()` throw (lines 58–61), plus the `--self-test` blocked case (lines 136–144).
- `issues/.scripts/lifecycle.ts` — `transition` / `writeIssuePhase` route `state.yaml` writes to the control root only; the self-test proves the worktree copy is left untouched (lines 805–811).
- `.claude/docs/llm-context.md` — lifecycle control root / implementation root / inert issue snapshot definitions (lines 113–118).
- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — the path-disjoint tolerance precedent for *dirt*.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — the recipe-coverage gate (`KNOWN_COVERAGE` token → regex over `SKILL.md`).
- `~/.claude/skills/implement-issue/SKILL.md` — confirms implementation edits + `plan.md` checklist updates happen against the active worktree (lines 70, 125).

## Findings

1. **The disjoint-commit abort and the disjoint-dirt tolerance live in the *same* NORMALIZE clause and disagree.** NORMALIZE both "record `git rev-parse main` at entry and abort if it changed by merge start" *and* "if `main` carries foreign … changes … outside the issue's root … ignore that path-disjoint foreign work … Stop only when a foreign change overlaps a path in the full run write set." The rev-abort fires on *committed* movement that the dirt rule would have tolerated as *uncommitted* movement. The stop condition is inconsistent across the two representations of the same divergence.

2. **`merge-branch.ts` blocks the entire `issues/open/**` subtree, not just true lifecycle state.** `branchLifecycleDeltas()` computes `git diff --name-only <merge-base> <branch> -- issues/open/` and `runMerge()` throws "unauthorized lifecycle deltas" on any non-empty result. But the only file that is unambiguously *lifecycle state* (`state.yaml`) is already control-root-isolated by `lifecycle.ts`. The branch delta the operator hit was `plan.md` — an *artifact* the implementation root is explicitly allowed to edit per `llm-context.md`. The guard's label ("lifecycle deltas") over-claims what it blocks.

3. **The worktree-carried `plan.md` delta is expected, not anomalous.** `implement-issue` does implementation edits against the worktree and updates `implementation/plan.md` checklist items there; `consult-issue`'s own Active Worktree Rule writes `plan.md`/`claude.md`/`codex.md` into the active worktree. So a merge-ready branch *normally* carries an `issues/open/<slug>/` delta. Recommendation 3's premise — that this is an upstream defect — needs testing against the worktree-isolation model before it is accepted.

4. **The reconcile target is content the merge throws away.** FINALIZE removes `issues/open/<slug>/` regardless. So "realign to control root" and "drop the branch's own-folder changes from the merge" both yield the same outcome (control-root content, then deleted) and both satisfy "the worktree snapshot must never win." The simplest safe operation is whichever is mechanically cleanest in git.

5. **The acceptance surface is the recipe-coverage gate.** `check-merge-recipe-coverage.ts` matches each fixture `covered_by` token against `KNOWN_COVERAGE` regexes scanned over `SKILL.md`. New behavior is not "covered" until (a) a fixture names the token, (b) `KNOWN_COVERAGE` defines its regex, and (c) the `SKILL.md` prose matches that regex. This mirrors how `normalize:foreign-tolerated` / `normalize:overlap-stop` are already gated.

## Decision Framing

Three forks the planning phase must resolve before implementation:

### Fork 1 — Where does each fix live?

- **Disjoint-commit re-baseline:** NORMALIZE is LLM-run prose, so the re-baseline is a `SKILL.md` prose change (no script). Candidate: keep it in NORMALIZE next to the dirt rule.
- **Issue-folder reconcile:** the throw is in `merge-branch.ts` `runMerge()`. Candidate A: reconcile at the throw site in `merge-branch.ts`. Candidate B: realign in NORMALIZE prose before MERGE, keeping `merge-branch.ts` a pure executor. The two consultants should weigh helper-owned vs skill-owned placement against the host pattern (scripts own deterministic mechanics; the skill owns orchestration).

### Fork 2 — What is the safe reconcile operation?

- (i) realign the branch's `issues/open/<slug>/` paths to the control-root/`main` version, then merge; or
- (ii) merge with those paths resolved to the control-root side via a path-scoped strategy; or
- (iii) exclude the issue's own folder from the merge entirely (it is deleted at FINALIZE).
- Cross-cutting guard: scope the relaxation to the issue's *own* `issues/open/<slug>/**`. A branch that edited a *different* issue's folder is a genuine cross-issue concern, not a benign self-snapshot — decide whether that still stops or is also reconciled-to-control-root-and-logged.

### Fork 3 — Is the upstream authoring "fix" (recommendation 3) needed?

- **Reframe candidate:** `state.yaml` is the only control-root-only file and `lifecycle.ts` already enforces that; `plan.md`/`claude.md`/`codex.md` are worktree-editable artifacts. If so, recommendation 3 is dropped, the merge-path reconcile is the routine path (not a backstop), and the only doc change is to sharpen `llm-context.md`'s artifact-vs-lifecycle boundary.
- **Defect candidate:** if the framework intends `plan.md` lifecycle text (synthesis, review addenda) to be control-root-only, route those writes upstream so the branch never accrues the delta, making the merge-path reconcile a defense-in-depth backstop.

## Detailed Checklist

### Workstream A — NORMALIZE disjoint-commit re-baseline (`SKILL.md`, primary)

- [ ] Replace the "abort if `main` changed by merge start" clause with: on changed `main`, compute the new commits' changed paths (`git diff --name-only <recorded-rev> <new-main>`); if disjoint from the full run write set, rebase the worktree branch onto the new `main` and continue; if overlapping, stop and name the offending path exactly as the dirt-overlap case does.
- [ ] Preserve the existing run-write-set definition (merge writes + FINALIZE `docs:` / `chore(<slug>): remove merged issue folder` / `SERIES.md` writes + SWEEP removals) as the overlap predicate.
- [ ] State the proceed-remedy difference explicitly: disjoint *dirt* is left untouched and proceeded past; disjoint *commits* are re-baselined onto (the branch rebases), then proceeded — same stop condition, different proceed action.
- [ ] Bound the re-baseline against a `main` that keeps moving (re-read `main` after each rebase; converge on a stable rev before MERGE) without introducing an unbounded loop.
- [ ] Keep all `main`-checkout git writes path-scoped; `git add -A` / `git commit -a` stay banned.

### Workstream B — Issue-folder auto-reconcile (`merge-branch.ts`, primary)

- [ ] Replace the unconditional throw in `runMerge()` with a reconcile of the issue's own `issues/open/<slug>/**` branch delta to the control-root version (resolution from Fork 2).
- [ ] Keep a hard stop only for deltas that cannot be safely reconciled to the control root, and (per Fork 2 guard) for cross-issue foreign-folder deltas if the phase decides those still stop.
- [ ] Update the `--self-test` blocked case (lines 136–144): the "worktree edits its own issue folder" fixture must now assert reconcile-and-merge (control-root content wins) rather than the "unauthorized lifecycle deltas" throw; retain a throw assertion only for whatever residual unsafe case the phase keeps.
- [ ] Preserve `branchExists`, ancestry/merge-type detection, the `-X theirs` ban, and conflict detection unchanged.

### Workstream C — Acceptance surface (fixtures + coverage gate)

- [ ] Add fixture(s) under `.claude/workflow/fixtures/tamdoma-merge-issue/` (e.g. `disjoint-commit-normalize.transcript.md`, `lifecycle-delta-reconcile.transcript.md`) with `## Operator Actions` tables naming new tokens.
- [ ] Add the new tokens to `KNOWN_COVERAGE` in `check-merge-recipe-coverage.ts` with regexes that match the reworked `SKILL.md` prose (mirror the `normalize:foreign-tolerated` / `normalize:overlap-stop` pattern).
- [ ] Confirm `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test` and a `--fixture-dir` run over the merge fixtures both pass against the reworked `SKILL.md`.
- [ ] Confirm `bun issues/.scripts/merge-branch.ts --self-test` passes with the updated reconcile assertion.

### Workstream D — Upstream authoring resolution (Fork 3)

- [ ] Resolve Fork 3 in synthesis. If "reframe": no `implement-issue`/`check-issue` change; sharpen the `llm-context.md` artifact-vs-lifecycle boundary so `plan.md` is named an editable worktree artifact and `state.yaml` the control-root-only state.
- [ ] If "defect": scope the minimal edit routing `plan.md` lifecycle writes to the control root, and note that the merge-path reconcile becomes a backstop.

## Acceptance Criteria

- A merge-ready issue merges cleanly while a *different* issue concurrently advances its own `state.yaml` on `main`, with no operator override and no manual rebase.
- A merge stops, naming the exact path, only when concurrent movement or dirt overlaps the issue's run write set.
- A branch carrying an `issues/open/<slug>/` delta merges without a manual `plan.md` reset; the merged result reflects the control-root version of those files, never the worktree snapshot.
- The control-root `state.yaml` authority is never overwritten by a worktree snapshot during reconcile.
- Existing foreign-dirt tolerance, conflict file-class handling, and FINALIZE folder-removal are unchanged.
- `merge-branch.ts --self-test` and `check-merge-recipe-coverage.ts` (self-test + fixture-dir) pass with the new behavior coverage-gated.
- *(If Fork 3 = defect)* `implement-issue`/`check-issue` no longer leave lifecycle deltas on the worktree branch.

## Done Means

Both planning consultant files (`planning/claude.md`, `planning/codex.md`) carry a substantive independent position plus a substantive rebuttal addendum; the three forks are resolved (or escalated with a clear user-choice prompt); and `plan.md` is synthesized into one decision brief ready for `P-synth` → `I-draft` approval.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE `main`-rev abort + foreign-dirt tolerance + run-write-set definition; MERGE delegation; FINALIZE folder removal.
- `~/.claude/skills/implement-issue/SKILL.md` — confirms worktree-scoped implementation + `plan.md` checklist edits (candidate upstream source for Fork 3).

### Documentation

- `.claude/docs/llm-context.md` — lifecycle control root, implementation root, inert issue snapshot (lines 113–118).
- `.claude/docs/reference-index.md` — grounding index (consulted to locate merge surfaces; merge scripts not individually rowed).

### Workflow

- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — path-disjoint tolerance precedent for dirt.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — recipe-coverage gate and `KNOWN_COVERAGE` token map.

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` / `runMerge()` hard-stop site and its `--self-test`.
- `issues/.scripts/lifecycle.ts` — `state.yaml` control-root isolation (proves only `state.yaml` is lifecycle state).
- `issues/config.yaml` — grounding configuration (placement only).

## Doc/Code Tensions

- **Tolerance philosophy vs. the `main`-rev abort — confirmed.** `foreign-dirty-normalize.transcript.md` and the NORMALIZE dirt clause promise "proceed when path-disjoint, stop only on run-write-set overlap," but the adjacent `git rev-parse main` clause aborts on *any* HEAD movement. Verified live in `~/.claude/skills/merge-issue/SKILL.md` NORMALIZE: both clauses coexist and disagree for committed movement.
- **"Lifecycle deltas" guard scope vs. the artifact/lifecycle boundary — confirmed diverged.** `merge-branch.ts` `branchLifecycleDeltas()` diffs the whole `issues/open/` subtree and throws "unauthorized lifecycle deltas," but `llm-context.md` calls the implementation root one "used for code and artifact edits," and `lifecycle.ts` already isolates the only true lifecycle-state file (`state.yaml`) to the control root. The guard conflates worktree-editable artifacts (`plan.md`/`claude.md`/`codex.md`) with control-root-only state. The artifact-vs-lifecycle boundary for `plan.md` is under-specified in `llm-context.md`.
- **Guard intent correct, guard behavior brittle — confirmed.** The guard's intent ("the worktree snapshot must never win a merge") is sound and consistent with the control-root model, but it enforces by refusing rather than reconciling to the control root, converting a safely-resolvable situation into a manual stop.

## Addendum Log

- 2026-06-04 — Imported from seed `issues/open/merge-divergence-tolerance.md` as a single standalone issue (no `### Issue Series Breakdown`; coupled acceptance surface). Re-resolved all seed Framework Context Anchors against live surfaces; recorded confirmations/divergences in `## Doc/Code Tensions`. Seeded planning brief; `state.yaml` at `P-draft`.
