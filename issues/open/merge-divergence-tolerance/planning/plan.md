# Planning Brief — merge-divergence-tolerance

Seed: `issues/open/merge-divergence-tolerance.md`

## User Intent Snapshot

**Requested change.** Make `merge-issue` finish a merge-ready issue without manual surgery when the only obstacles are benign, path-disjoint divergence: (a) unrelated concurrent commits advancing `main` during the run, and (b) the merging branch carrying its own `issues/open/<slug>/` artifact snapshot.

**Outcome sought.** A reviewed `D-merge` issue merges cleanly while another issue concurrently advances its own `state.yaml` on `main`, and while the branch carries `plan.md`/`claude.md`/`codex.md` edits under its own issue folder — with no operator override, no manual rebase, and no manual `plan.md` reset. Control-root authority is preserved: the worktree's inert snapshot never wins.

**Why this matters now.** Ordinary multi-issue operation (one issue merging while another advances in the same checkout) currently dead-locks a clean merge. Two established framework intents — path-disjoint foreign tolerance, and control-root-owns-lifecycle — are in tension with the live hard-stop behavior. The defect is fully framework-owned; no consumer-app code is implicated.

**Constraints and exclusions.** Do not weaken control-root authority (reconcile must resolve toward the control root). Do not tolerate *overlapping* divergence (the run-write-set overlap test is the proceed/stop line). Do not change genuine content-conflict resolution or the OWNED / SHARED-REGISTRY / SHARED-LOGIC file-class rules. Keep the change additive to the merge-foreign-tolerance philosophy, not a redefinition. No consumer-app remediation.

**Decision trigger.** Planning is approved when the phase resolves: (1) where the disjoint-commit re-baseline and the issue-folder reconcile each live (merge-issue NORMALIZE prose vs `merge-branch.ts`), (2) what the safe reconcile operation is, and (3) whether the upstream authoring "fix" (recommendation 3) is actually needed or is a misframe of which issue-folder files are control-root-only. **All three are resolved below; the phase is awaiting approval.**

## Scope

In scope (framework only):

- **Disjoint-commit tolerance in NORMALIZE.** Replace the unconditional "abort if `main` changed by merge start" clause with a re-baseline-and-proceed path gated by the same run-write-set overlap predicate the foreign-*dirt* path already uses. Stop only when a new `main` commit overlaps a run-write-set path, naming it. *(Primary.)*
- **Auto-reconcile the branch's own `issues/open/<slug>/` delta in the merge path.** Before merging, realign the issue's own folder paths to the control-root version (never the worktree's inert snapshot), so the merge proceeds without a manual reset. The issue folder is removed at FINALIZE regardless. *(Primary.)*
- **Two-doc artifact-vs-lifecycle boundary repair.** The upstream-authoring "fix" (recommendation 3) is dropped as a misframe — only `state.yaml` is control-root-only and `lifecycle.ts` already isolates it. In its place, repair the two docs that currently contradict each other so "lifecycle delta" names authoritative state, not every worktree-editable issue artifact: correct `.claude/docs/framework-overview.md` and sharpen `.claude/docs/llm-context.md`. *(Required; resolved from Fork 3 — see `## Decision`.)*
- Extend — do not replace — the foreign-dirt tolerance, the control-root authority model, and the merge file-class rules.

## Non-Goals

- Weakening or bypassing control-root lifecycle authority; the worktree's inert snapshot must still never win a reconcile.
- Tolerating overlapping divergence (a concurrent commit or dirt that touches a run-write-set path must still stop).
- Any change to merge conflict resolution for genuine content conflicts (OWNED / SHARED-REGISTRY / SHARED-LOGIC classes).
- Changing the FINALIZE issue-folder removal behavior.
- Rewiring `implement-issue` / `check-issue` to author `plan.md` on the control root (Fork 3 resolved to reframe; their worktree-artifact model is correct).
- Reconciling-away a *cross-issue* `issues/open/<other>/**` branch delta; that stays a hard stop.
- Any consumer-app behavior.

## Deliverables

1. Reworked NORMALIZE clause in `merge-issue` `SKILL.md` (global skill: `~/.claude/skills/merge-issue/SKILL.md`) that re-baselines on disjoint `main` movement and stops only on run-write-set overlap.
2. Reworked `issues/.scripts/merge-branch.ts` `runMerge()` / `branchLifecycleDeltas()` that auto-reconciles the issue's own `issues/open/<slug>/` branch delta to the control-root version instead of throwing, suppresses the fast-forward only on that own-folder-delta path, keeps a hard stop for cross-issue `issues/open/<other>/**` deltas, and updates its `--self-test` to the three-way assertion (clean ff preserved / own-folder reconcile-and-merge / cross-issue throw).
3. New acceptance fixture(s) under `.claude/workflow/fixtures/tamdoma-merge-issue/` plus new `KNOWN_COVERAGE` tokens in `.claude/workflow/scripts/check-merge-recipe-coverage.ts` so the new tolerances are coverage-gated the same way `normalize:foreign-tolerated` / `normalize:overlap-stop` are, with the *existing* `normalize:*` tokens re-verified as still matching after the prose rewrite.
4. Two-doc boundary repair: correct the "blocks worktree branches from carrying lifecycle deltas" sentence in `.claude/docs/framework-overview.md` and sharpen `.claude/docs/llm-context.md`'s artifact-vs-lifecycle boundary so "lifecycle delta" means authoritative state (`state.yaml`, series state), not every worktree-editable issue artifact. No `implement-issue`/`check-issue` authoring change.

## Inputs Reviewed

- Seed report `issues/open/merge-divergence-tolerance.md`.
- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE step (the `git rev-parse main` abort clause + adjacent foreign-dirt tolerance), MERGE step delegation to `merge-branch.ts`, FINALIZE folder removal, run-write-set definition.
- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` (lines 45–49), `runMerge()` throw (lines 58–61), fast-forward classification with no `--no-ff` (lines 65–66), and the `--self-test` clean-ff assertion (line 134) + blocked-throw case (lines 136–144).
- `issues/.scripts/lifecycle.ts` — `transition` / `writeIssuePhase` route `state.yaml` writes to the control root only; the self-test proves the worktree copy is left untouched.
- `.claude/docs/llm-context.md` — lifecycle control root / implementation root / inert issue snapshot definitions (lines 113–118).
- `.claude/docs/framework-overview.md` — line 521 "lifecycle tooling … blocks worktree branches from carrying lifecycle deltas" (the doc-level origin of the over-broad guard).
- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — the path-disjoint tolerance precedent for *dirt*.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — the recipe-coverage gate (`KNOWN_COVERAGE` token → regex over `SKILL.md`).
- `~/.claude/skills/implement-issue/SKILL.md` — confirms implementation edits + `plan.md` checklist updates happen against the active worktree.
- `~/.claude/skills/check-issue/SKILL.md` — confirms the review result persists to the active-worktree `plan.md` (independently corroborates dropping recommendation 3).
- `package.json` + `tsconfig.hooks.json` — `hooks:typecheck` = `tsc --noEmit -p tsconfig.hooks.json`; `include` is `.claude/hooks/**/*.ts` + `.claude/workflow/**/*.ts` only, so it type-checks `check-merge-recipe-coverage.ts` but not `merge-branch.ts`.

## Findings

1. **The disjoint-commit abort and the disjoint-dirt tolerance live in the *same* NORMALIZE clause and disagree.** NORMALIZE both "record `git rev-parse main` at entry and abort if it changed by merge start" *and* "if `main` carries foreign … changes … outside the issue's root … ignore that path-disjoint foreign work … Stop only when a foreign change overlaps a path in the full run write set." The rev-abort fires on *committed* movement that the dirt rule would have tolerated as *uncommitted* movement. The stop condition is inconsistent across the two representations of the same divergence.

2. **`merge-branch.ts` blocks the entire `issues/open/**` subtree, not just true lifecycle state.** `branchLifecycleDeltas()` computes `git diff --name-only <merge-base> <branch> -- issues/open/` and `runMerge()` throws "unauthorized lifecycle deltas" on any non-empty result. But the only file that is unambiguously *lifecycle state* (`state.yaml`) is already control-root-isolated by `lifecycle.ts`. The branch delta the operator hit was `plan.md` — an *artifact* the implementation root is explicitly allowed to edit per `llm-context.md`. The guard's label ("lifecycle deltas") over-claims what it blocks.

3. **The worktree-carried `plan.md` delta is expected, not anomalous.** `implement-issue` does implementation edits against the worktree and updates `implementation/plan.md` checklist items there; `check-issue` persists its review result to the active-worktree `plan.md`; `consult-issue`'s own Active Worktree Rule writes `plan.md`/`claude.md`/`codex.md` into the active worktree. So a merge-ready branch *normally* carries an `issues/open/<slug>/` delta. Recommendation 3's premise — that this is an upstream defect — does not survive the worktree-isolation model.

4. **The reconcile target is content the merge throws away.** FINALIZE removes `issues/open/<slug>/` regardless. So "realign to control root" and "drop the branch's own-folder changes from the merge" both yield the same outcome (control-root content, then deleted) and both satisfy "the worktree snapshot must never win." The remaining subtlety is purely mechanical: the live merge is fast-forward-capable, so the own-folder snapshot can land *before* any reconcile unless the fast-forward is suppressed on that path.

5. **The acceptance surface is the recipe-coverage gate.** `check-merge-recipe-coverage.ts` matches each fixture `covered_by` token against `KNOWN_COVERAGE` regexes scanned over `SKILL.md`. New behavior is not "covered" until (a) a fixture names the token, (b) `KNOWN_COVERAGE` defines its regex, and (c) the `SKILL.md` prose matches that regex. This mirrors how `normalize:foreign-tolerated` / `normalize:overlap-stop` are already gated.

## Judge Synthesis

Both consultants ran the same live scan and converged on the same shape; the rebuttal rounds and the operator-requested deeper round closed the three mechanical gaps that remained. Judged on host-codebase fit and the six review lenses — not on authorship — every fork resolves cleanly. No user choice is required.

### Fork 1 — Where does each fix live? → split by ownership.

The host pattern is consistent: deterministic git mechanics live in scripts, orchestration lives in skill prose. NORMALIZE is LLM-run prose with no deterministic helper owning the `main`-rev check, so the disjoint-commit re-baseline is a `SKILL.md` prose change next to the existing dirt rule. The issue-folder throw, by contrast, lives in `merge-branch.ts` `runMerge()`, and that helper already owns `branchExists`, ancestry/merge-type detection, and conflict classification — so the reconcile belongs at the throw site in the helper (Candidate A), not lifted into NORMALIZE prose (Candidate B). Both consultants landed here; *Systems* and *DRY* lenses agree (no parallel placement, reuse the existing owner).

### Fork 2 — What is the safe reconcile operation? → take the control-root side of `issues/open/<slug>/**`, with scoped fast-forward suppression.

Reconcile the issue's own folder paths to the control-root (`main`) version — equivalently, drop the branch's own-folder changes — which satisfies "the worktree snapshot must never win" by construction (FINALIZE deletes the folder anyway). The rebuttals surfaced and confirmed live the one real mechanical hazard: the merge is `git merge <branch> --no-edit` with no `--no-ff`, and a descendant branch classifies as `fast-forward` (`issues/.scripts/merge-branch.ts:65-66`), so a clean own-folder-delta branch would fast-forward and land the worktree `plan.md` on the control root *before* any reconcile runs. Resolution: suppress the fast-forward **only** on the own-folder-delta path and restore the issue root from the pre-merge control-root `HEAD` (not the branch, not the worktree filesystem); the clean no-delta path keeps its fast-forward, which the self-test asserts (`cleanResult.type === "fast-forward"`, line 134). A global `--no-ff` is rejected — it would regress that existing assertion.

The cross-issue guard is resolved to a **binary hard stop**, not an option. The deeper round withdrew the earlier "reconcile-to-control-root-and-log" alternative: an own-slug snapshot is benign self-drift, but a `issues/open/<other>/**` delta is outside the current merge contract, and silently reconciling it away would let a contaminating merge succeed. So the rule is binary — reconcile `issues/open/<slug>/**`; throw on every other `issues/open/**` branch delta with exact paths and a control-root remedy. The *Security/integrity* lens drives this; the *Intent* lens confirms it (control-root authority preserved, tolerance philosophy extended not redefined).

### Fork 3 — Is the upstream authoring "fix" needed? → no; reframe and repair the docs.

Recommendation 3 is a misframe and is dropped, not downgraded. Only `state.yaml` is control-root-only, and `lifecycle.ts` already isolates it (its self-test proves a worktree `transition` leaves the worktree copy untouched). `plan.md`/`claude.md`/`codex.md` are worktree-editable artifacts for both `implement-issue` and `check-issue`, so routing their writes upstream would fight the very worktree model those skills depend on. What remains is a live two-doc contradiction that *caused* the over-broad guard: `framework-overview.md:521` says lifecycle tooling "blocks worktree branches from carrying lifecycle deltas" while `llm-context.md` calls the implementation root the place for artifact edits. The doc repair is therefore **required, not optional**, and covers **both** surfaces — after the code fix, the `framework-overview.md` sentence becomes factually wrong (the guard will reconcile own-folder artifacts and stop only on true lifecycle state plus cross-issue deltas).

### Bookkeeping settled by the rebuttal rounds (not forks).

- **Three-way self-test.** `merge-branch.ts --self-test` ends with three assertions: clean branch still fast-forwards (existing, preserved), own-folder delta reconciles to pre-merge control-root content and merges (new), cross-issue `issues/open/<other>/**` delta still throws (new) — proving the narrowed rule on both sides.
- **Existing-token regression made explicit.** The NORMALIZE rewrite edits the very prose the `normalize:overlap-stop` / `normalize:foreign-tolerated` regexes scan, so "existing `normalize:*` tokens still match after the prose rewrite" is named as an explicit regression assertion, not left implicit in the fixture-dir pass.
- **`hooks:typecheck` scoped by file.** Verification stays tied to the owning gate. `hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json`) type-checks `.claude/workflow/**`, so it owns the `check-merge-recipe-coverage.ts` edit — but its `include` excludes `issues/.scripts/**`, so it does **not** cover `merge-branch.ts`, whose owning gate is its own `--self-test`. The checklist keeps `hooks:typecheck` scoped to the recipe-coverage edit only; it does not stand in for the merge-helper self-test.
- **Bounded re-baseline.** The NORMALIZE re-baseline re-reads `main` after each rebase and converges on a stable rev before MERGE, with a bounded attempt count and stop-with-report on non-convergence (no open loop) — the *Scale* lens guard.

## Decision

Implement the two primary merge tolerances plus their acceptance surface and the two-doc boundary repair; make no upstream-authoring change.

1. **NORMALIZE (`~/.claude/skills/merge-issue/SKILL.md`):** disjoint `main` movement is re-baselined onto (not aborted), gated by the existing run-write-set overlap predicate; stop only on overlap, naming the path. Disjoint *dirt* stays untouched-and-proceeded; disjoint *commits* are re-baselined-then-proceeded — same stop condition, different proceed action. Bounded convergence; `main`-checkout writes stay path-scoped (`git add -A` / `git commit -a` remain banned).
2. **`merge-branch.ts` `runMerge()`:** reconcile the branch's own `issues/open/<slug>/**` delta to the pre-merge control-root `HEAD` with fast-forward suppressed on that path only; hard-stop with exact paths on any cross-issue `issues/open/<other>/**` delta; preserve `branchExists`, ancestry/merge-type detection, the `-X theirs` ban, conflict classification, and the clean-branch fast-forward.
3. **Acceptance surface:** new fixtures + `KNOWN_COVERAGE` tokens for both tolerances; existing `normalize:*` tokens re-verified; three-way `merge-branch.ts --self-test`.
4. **Two-doc repair:** correct `framework-overview.md:521` and sharpen `llm-context.md`'s artifact-vs-lifecycle boundary. No `implement-issue`/`check-issue` change.

Residual risks carried into implementation: re-baseline non-convergence (mitigated by bounded attempts + stop-with-report), coverage-regex drift on the reworded NORMALIZE prose (mitigated by the explicit existing-token regression assertion), and guard-rename re-broadening (mitigated by renaming/commenting `branchLifecycleDeltas()` to its narrower meaning). None blocks approval.

## Detailed Checklist

### Workstream A — NORMALIZE disjoint-commit re-baseline (`SKILL.md`, primary)

- [ ] Replace the "abort if `main` changed by merge start" clause with: on changed `main`, compute the new commits' changed paths (`git diff --name-only <recorded-rev> <new-main>`); if disjoint from the full run write set, rebase the worktree branch onto the new `main` and continue; if overlapping, stop and name the offending path exactly as the dirt-overlap case does.
- [ ] Preserve the existing run-write-set definition (merge writes + FINALIZE `docs:` / `chore(<slug>): remove merged issue folder` / `SERIES.md` writes + SWEEP removals) as the overlap predicate.
- [ ] State the proceed-remedy difference explicitly: disjoint *dirt* is left untouched and proceeded past; disjoint *commits* are re-baselined onto (the branch rebases), then proceeded — same stop condition, different proceed action.
- [ ] Bound the re-baseline against a `main` that keeps moving (re-read `main` after each rebase; converge on a stable rev before MERGE; bounded attempts; stop-with-report on non-convergence) without introducing an unbounded loop.
- [ ] Keep all `main`-checkout git writes path-scoped; `git add -A` / `git commit -a` stay banned.

### Workstream B — Issue-folder auto-reconcile (`merge-branch.ts`, primary)

- [ ] Replace the unconditional throw in `runMerge()` with a classification that splits the branch's `issues/open/**` delta into own-slug `issues/open/<slug>/**` paths and everything else.
- [ ] Reconcile the own-slug paths to the pre-merge control-root `HEAD` (not the branch, not the worktree filesystem); take the control-root side and stage only those paths.
- [ ] Suppress the fast-forward **only** on the own-folder-delta path so the worktree snapshot cannot land on the control root before the reconcile; leave the clean no-delta path's fast-forward intact (do not globalize `--no-ff`).
- [ ] Hard-stop on any cross-issue `issues/open/<other>/**` delta with the exact paths and a control-root remedy (binary; no reconcile-and-log option).
- [ ] Rename/comment `branchLifecycleDeltas()` to its narrower meaning so a future reader does not re-broaden it to the whole subtree.
- [ ] Update `--self-test` to three assertions: clean branch still fast-forwards (preserved); own-folder delta reconciles to control-root content and merges (new); cross-issue `issues/open/<other>/**` delta still throws (new).
- [ ] Preserve `branchExists`, ancestry/merge-type detection, the `-X theirs` ban, and conflict detection unchanged.

### Workstream C — Acceptance surface (fixtures + coverage gate)

- [ ] Add fixture(s) under `.claude/workflow/fixtures/tamdoma-merge-issue/` (e.g. `disjoint-commit-normalize.transcript.md`, `lifecycle-delta-reconcile.transcript.md`) with `## Operator Actions` tables naming new tokens.
- [ ] Add the new tokens to `KNOWN_COVERAGE` in `check-merge-recipe-coverage.ts` with regexes that match the reworked `SKILL.md` prose (mirror the `normalize:foreign-tolerated` / `normalize:overlap-stop` pattern).
- [ ] Explicitly assert the *existing* `normalize:overlap-stop` / `normalize:foreign-tolerated` tokens still match after the NORMALIZE prose rewrite (regression guard, not a side effect).
- [ ] Confirm `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test` and a `--fixture-dir` run over the merge fixtures both pass against the reworked `SKILL.md`.
- [ ] Confirm `bun issues/.scripts/merge-branch.ts --self-test` passes with the three-way assertion.
- [ ] Run `bun run hooks:typecheck` to type-check the `check-merge-recipe-coverage.ts` edit only (it is under the `.claude/workflow/**` include); note that this gate does **not** cover `merge-branch.ts` (`issues/.scripts/**` is outside the include) — that file's owning gate is its `--self-test`.

### Workstream D — Two-doc boundary repair (Fork 3 resolved to reframe)

- [ ] Correct `.claude/docs/framework-overview.md` line 521 so it no longer says lifecycle tooling "blocks worktree branches from carrying lifecycle deltas"; state instead that it resolves authoritative state writes to the control root and reconciles worktree-carried issue artifacts on merge, stopping on cross-issue deltas.
- [ ] Sharpen `.claude/docs/llm-context.md`'s artifact-vs-lifecycle boundary so `state.yaml` (and series state) is named the control-root-only lifecycle state and `plan.md`/`claude.md`/`codex.md` are named worktree-editable artifacts the merge path absorbs.
- [ ] Do not change `implement-issue` or `check-issue` authoring; their worktree-artifact model is confirmed correct.

## Acceptance Criteria

- A merge-ready issue merges cleanly while a *different* issue concurrently advances its own `state.yaml` on `main`, with no operator override and no manual rebase.
- A merge stops, naming the exact path, only when concurrent movement or dirt overlaps the issue's run write set.
- A branch carrying its own `issues/open/<slug>/` delta merges without a manual `plan.md` reset; the merged result reflects the pre-merge control-root version of those files, never the worktree snapshot, and the own-folder path does not fast-forward the snapshot onto the control root.
- A branch carrying a *cross-issue* `issues/open/<other>/**` delta still hard-stops with the exact paths and a control-root remedy.
- The control-root `state.yaml` authority is never overwritten by a worktree snapshot during reconcile.
- Existing foreign-dirt tolerance, conflict file-class handling, and FINALIZE folder-removal are unchanged.
- `merge-branch.ts --self-test` (three-way) and `check-merge-recipe-coverage.ts` (self-test + fixture-dir, existing `normalize:*` tokens still matching) pass with the new behavior coverage-gated; `hooks:typecheck` is clean for the `check-merge-recipe-coverage.ts` edit.
- `framework-overview.md` no longer contradicts the reconcile behavior, and `llm-context.md` names the artifact-vs-lifecycle boundary explicitly.

## Done Means

Planning synthesis is complete: both consultant files carry substantive independent positions plus substantive rebuttal addendums (and an operator-requested deeper round), the three forks are resolved with no user choice outstanding, and this `plan.md` is one coherent decision brief. The phase stays at `P-synth` until the operator approves implementation planning, at which point it advances `P-synth` → `I-draft`.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE `main`-rev abort + foreign-dirt tolerance + run-write-set definition; MERGE delegation; FINALIZE folder removal.
- `~/.claude/skills/implement-issue/SKILL.md` — confirms worktree-scoped implementation + `plan.md` checklist edits (rules out the Fork 3 upstream rewire).
- `~/.claude/skills/check-issue/SKILL.md` — confirms the review result persists to the active-worktree `plan.md` (independently corroborates dropping recommendation 3).

### Documentation

- `.claude/docs/llm-context.md` — lifecycle control root, implementation root, inert issue snapshot (lines 113–118); the artifact-vs-lifecycle boundary the repair sharpens.
- `.claude/docs/framework-overview.md` — line 521 "blocks worktree branches from carrying lifecycle deltas" (confirmed diverged; the doc-level origin of the over-broad guard).
- `.claude/docs/reference-index.md` — grounding index (consulted to locate merge surfaces; merge scripts not individually rowed).

### Workflow

- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — path-disjoint tolerance precedent for dirt.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — recipe-coverage gate and `KNOWN_COVERAGE` token map.

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` / `runMerge()` hard-stop site, fast-forward classification (no `--no-ff`), and the `--self-test` clean-ff + blocked-throw assertions.
- `issues/.scripts/lifecycle.ts` — `state.yaml` control-root isolation (proves only `state.yaml` is lifecycle state).
- `tsconfig.hooks.json` / `package.json` — `hooks:typecheck` include scope (covers `.claude/workflow/**`, not `issues/.scripts/**`).
- `issues/config.yaml` — grounding configuration (placement only).

## Doc/Code Tensions

- **Tolerance philosophy vs. the `main`-rev abort — confirmed.** `foreign-dirty-normalize.transcript.md` and the NORMALIZE dirt clause promise "proceed when path-disjoint, stop only on run-write-set overlap," but the adjacent `git rev-parse main` clause aborts on *any* HEAD movement. Verified live in `~/.claude/skills/merge-issue/SKILL.md` NORMALIZE: both clauses coexist and disagree for committed movement. *Repaired by Workstream A.*
- **"Lifecycle deltas" guard scope vs. the artifact/lifecycle boundary — confirmed diverged.** `merge-branch.ts` `branchLifecycleDeltas()` diffs the whole `issues/open/` subtree and throws "unauthorized lifecycle deltas," but `llm-context.md` calls the implementation root one "used for code and artifact edits," and `lifecycle.ts` already isolates the only true lifecycle-state file (`state.yaml`) to the control root. The guard conflates worktree-editable artifacts (`plan.md`/`claude.md`/`codex.md`) with control-root-only state. *Repaired by Workstreams B + D.*
- **`framework-overview.md` "blocks … lifecycle deltas" sentence vs. the reconcile behavior — confirmed diverged.** `framework-overview.md:521` states lifecycle tooling "blocks worktree branches from carrying lifecycle deltas." After Workstream B the guard reconciles own-folder artifacts and stops only on true lifecycle state plus cross-issue deltas, so the sentence becomes factually wrong. *Repaired by Workstream D.*
- **Guard intent correct, guard behavior brittle — confirmed.** The guard's intent ("the worktree snapshot must never win a merge") is sound and consistent with the control-root model, but it enforces by refusing rather than reconciling to the control root, converting a safely-resolvable situation into a manual stop. *Repaired by Workstream B.*

## Addendum Log

- 2026-06-04 — Imported from seed `issues/open/merge-divergence-tolerance.md` as a single standalone issue (no `### Issue Series Breakdown`; coupled acceptance surface). Re-resolved all seed Framework Context Anchors against live surfaces; recorded confirmations/divergences in `## Doc/Code Tensions`. Seeded planning brief; `state.yaml` at `P-draft`.
- 2026-06-04 — Planning synthesis. Judged both independent positions + both rebuttal addendums + the operator-requested deeper round through host-codebase fit and the six review lenses. Re-confirmed live this turn: `merge-branch.ts` throw/fast-forward/self-test, `tsconfig.hooks.json` include split, and `framework-overview.md:521`. Resolved Fork 1 (split by ownership), Fork 2 (control-root reconcile + scoped ff-suppression + binary cross-issue hard stop), and Fork 3 (reframe + required two-doc repair); folded in the three-way self-test, the explicit existing-token regression assertion, the file-scoped `hooks:typecheck`, and bounded re-baseline. No user choice outstanding; `state.yaml` held at `P-synth` pending implementation-planning approval.
