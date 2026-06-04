# Implementation Brief — merge-divergence-tolerance

Seed: `issues/open/merge-divergence-tolerance.md`
Inherits: `issues/open/merge-divergence-tolerance/planning/plan.md` (decision context)

## Inherited Intent Snapshot

**Requested change.** Teach `merge-issue` to absorb benign, path-disjoint divergence — disjoint concurrent `main` commits, and a branch carrying its own `issues/open/<slug>/` artifact snapshot — instead of hard-stopping and forcing manual surgery.

**Execution outcome sought.** NORMALIZE re-baselines on disjoint `main` movement and stops only on run-write-set overlap; `merge-branch.ts` reconciles the issue's own folder delta to the pre-merge control root instead of throwing, with fast-forward suppressed only on that path; cross-issue deltas still hard-stop; the new behavior is fixture- and coverage-gated; control-root authority is preserved.

**Why this implementation matters now.** The live guard dead-locks routine multi-issue operation — one issue merging while another advances `main`, or a merge-ready branch carrying its own routine `plan.md`/`claude.md`/`codex.md` edits — and the only workaround is manual rebase or a manual `plan.md` reset.

**Constraints and exclusions.** Preserve control-root authority (the worktree's inert snapshot never wins), the run-write-set overlap stop line, the OWNED / SHARED-REGISTRY / SHARED-LOGIC file-class rules, the `-X theirs` ban, FINALIZE folder removal, and the existing foreign-dirt tolerance. No `implement-issue`/`check-issue` authoring change. No consumer-app change.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The whole change is one prose surface (two `SKILL.md` copies), one code surface (`merge-branch.ts`), one acceptance surface (fixtures + coverage tokens), and two doc lines — no new abstractions, no new placement locations.

**Execution trigger.** Implementation begins after this brief is approved and `state.yaml` advances `I-synth` → `I-ready`. This synthesis pass leaves the phase at `I-synth`.

## Implementation Scope

Framework-only, four surfaces:

- **Prose (both verified merge-skill copies).** `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` — NORMALIZE disjoint-commit re-baseline **and** a new MERGE-step sentence describing the own-folder reconcile / cross-issue hard stop. Both copies, both edits (see Deliverable 1 / Risk: dual skill-copy drift).
- **Code.** `issues/.scripts/merge-branch.ts` — reshape `branchLifecycleDeltas()` into an own-vs-cross classifier; make `runMerge()` three-branch (cross → throw, own → scoped-reconcile merge, clean → unchanged); extend `--self-test` to three assertions.
- **Acceptance.** `.claude/workflow/fixtures/tamdoma-merge-issue/` (new fixtures) + `KNOWN_COVERAGE` tokens in `.claude/workflow/scripts/check-merge-recipe-coverage.ts` (+ its `runSelfTest` cases).
- **Docs.** `.claude/docs/framework-overview.md` (the "blocks worktree branches from carrying lifecycle deltas" sentence) and `.claude/docs/llm-context.md` (the artifact-vs-lifecycle boundary).

Out of scope this issue: series-leaf own-folder reconcile (see `## Rollout Notes` → series-leaf scope; resolves to standalone-only, a no-op for series leaves which already hard-stop today).

## Non-Goals

Inherited from planning, unchanged: no control-root weakening; no overlapping-divergence tolerance (run-write-set overlap still stops, naming the path); no content-conflict file-class rule change; no FINALIZE change; no `implement-issue`/`check-issue` authoring rewire; no consumer-app change. New explicit non-goal: do **not** thread a resolved series-leaf artifact root into `merge-branch.ts` in this issue (deferred, extension point named below).

## Deliverables

1. **Reworked NORMALIZE + new MERGE sentence in BOTH verified merge-skill copies** — `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`. NORMALIZE re-baselines on disjoint `main` movement and stops only on run-write-set overlap; the MERGE step gains one sentence stating that `merge-branch.ts` reconciles the issue's own `issues/open/<slug>/**` branch delta to the pre-merge control-root version and hard-stops on any cross-issue `issues/open/<other>/**` delta. *Both copies because `package.json:14` `docs:check-merge-recipe-coverage` runs the coverage check against both, and `framework:verify` (`package.json:43`) chains it; the Codex copy currently carries the identical old abort clause at `~/.codex/skills/merge-issue/SKILL.md:70`.*
2. **Reworked `issues/.scripts/merge-branch.ts`** — `branchLifecycleDeltas()` reshaped into an own-vs-cross classifier; `runMerge()` reconciles the own `issues/open/<slug>/` branch delta to the pre-merge control-root `HEAD` (whole-folder restore, index-cleared first so branch-added files are dropped), fast-forward suppressed only on that path; hard-stop preserved for cross-issue deltas; `--self-test` extended to the three-way assertion.
3. **New acceptance fixtures + `KNOWN_COVERAGE` tokens** under `.claude/workflow/fixtures/tamdoma-merge-issue/` and `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, gating both new tolerances the same way `normalize:foreign-tolerated` / `normalize:overlap-stop` are gated, with the existing `normalize:*` tokens re-verified as still matching after the prose rewrite.
4. **Two-doc boundary repair** — correct the "blocks worktree branches from carrying lifecycle deltas" sentence in `.claude/docs/framework-overview.md` and sharpen `.claude/docs/llm-context.md`'s artifact-vs-lifecycle boundary. No skill-authoring change.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Dual skill-copy drift (verified live).** `package.json:14` checks coverage against both `~/.claude/...` and `~/.codex/...`; both carry the old NORMALIZE clause today. Updating one copy leaves the second `--skill` invocation scanning un-rewritten prose, so `bun run docs:check-merge-recipe-coverage` (and `framework:verify`) goes red the moment Workstream C adds a token. *Mitigation: apply both edits to both copies; Step 6 runs both `--skill` invocations.*
- **Coverage gate scans prose, not code (verified live).** `recipeTokenCovered` (`check-merge-recipe-coverage.ts:123-129`) tests each token's regexes against the whole `skillContent`; the reconcile is a MERGE-step behavior, so a new reconcile token has nothing to match unless the MERGE step gains a describing sentence. *Mitigation: Deliverable 1 pairs the code change with a MERGE sentence in both copies; the sentence is the regex target.*
- **Branch-added own-folder files survive a naive restore.** `git checkout <pre-merge HEAD> -- issues/open/<slug>/` only restores paths present in that tree; a file the branch newly *added* under its own folder (a new consultant file, an `implementation/` artifact) stays staged and lands on `main`. *Mitigation: clear the own folder from index + worktree first (`git rm -r --cached --ignore-unmatch -- issues/open/<slug>/` plus filesystem cleanup of branch-added paths), then restore from pre-merge `HEAD`, so the result exactly equals the control-root tree. Proven by the self-test's branch-added assertion.*
- **Fast-forward leakage.** The live merge is `git merge <branch> --no-edit` with no `--no-ff` (`merge-branch.ts:66`) and a descendant classifies as `fast-forward` (`:65`), so a clean own-folder-delta branch would fast-forward the worktree snapshot onto `main` before any reconcile runs. *Mitigation: `--no-ff --no-commit` scoped to the own-folder path only; the clean no-delta path keeps its fast-forward (self-test asserts `cleanResult.type === "fast-forward"`, `:134`). A global `--no-ff` is rejected — it regresses that assertion.*
- **`type` reporting change on the reconcile path.** Forcing the merge commit means an own-folder-delta merge reports `merge-commit` where an equivalent clean branch reports `fast-forward`. This is honest (a merge commit is forced) and is also *required*: the merge commit makes the branch an ancestor of `HEAD` so downstream cleanup recognizes it as merged (`failure:preserve-issue-and-branch` keeps a branch "unless confirmed merged into `HEAD`"). The JSON `type` is descriptive only; risk is cosmetic but named.
- **Coverage-regex drift on the reworded NORMALIZE prose.** The rewrite edits the exact text the `normalize:overlap-stop` (`/\boverlap/`, `/\bstop\b/`, `/offending path/`) and `normalize:foreign-tolerated` (`/foreign \(other-issue\)/`, `/\bignore[sd]?\b/`, `/\bproceed/`) regexes scan (`check-merge-recipe-coverage.ts:36-37`). *Mitigation: preserve those literal tokens in the new prose; Workstream C's explicit existing-token regression assertion is the guard.*
- **Re-baseline non-convergence under a fast-moving `main`.** *Mitigation: bounded attempt count + stop-with-report (no open loop); a rebase conflict surfaces the failing files, not swallowed.*
- **Guard re-broadening.** Leaving the classifier named/commented as "lifecycle deltas" invites a future editor to restore the whole-subtree throw. *Mitigation: rename to its narrower meaning (e.g. `branchIssueArtifactDeltas`) + a one-line comment naming the contract.*

## Ordered Execution Structure

Execute in this order. The prose lands before the coverage gate so the gate has a regex target.

### Step 1 — `SKILL.md` prose, BOTH copies (Workstream A + the MERGE coupling)

Targets: `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` (both line ~70 NORMALIZE, both lines ~72-75 MERGE).

- [x] **NORMALIZE rewrite.** Replace `record \`git rev-parse main\` at entry and abort if it changed by merge start` with a re-baseline-and-proceed clause gated by the existing run-write-set overlap predicate (merge writes + FINALIZE `docs:` / `chore(<slug>): remove merged issue folder` / `SERIES.md` writes + SWEEP removals): on changed `main`, compute `git diff --name-only <recorded-rev> <current-main>`; if disjoint from the run write set, rebase the worktree branch onto current `main`, re-read `main`, and repeat under a bounded attempt count, stopping-with-report on non-convergence or rebase conflict; stop only on run-write-set overlap, naming the offending path exactly as the dirt-overlap case does.
- [x] State the proceed-remedy difference explicitly: disjoint *dirt* is left untouched and proceeded past; disjoint *commits* are re-baselined onto — same stop condition, different proceed action.
- [x] Preserve the foreign-dirt sentence and the literal tokens the `normalize:overlap-stop` / `normalize:foreign-tolerated` regexes scan (regression guard depends on this prose surviving).
- [x] Keep `main`-checkout writes path-scoped; `git add -A` / `git commit -a` stay banned.
- [x] **MERGE sentence (the Workstream C regex target).** Add one sentence to the MERGE step stating that `merge-branch.ts` reconciles the issue's own `issues/open/<slug>/**` branch delta to the pre-merge control-root version (the worktree snapshot never wins; the folder is removed at FINALIZE regardless) and hard-stops on any cross-issue `issues/open/<other>/**` delta with the exact paths and a control-root remedy.
- [x] Apply both edits identically to both copies; do not touch the OWNED / SHARED-REGISTRY / SHARED-LOGIC classes or the `-X theirs` ban.

### Step 2 — `merge-branch.ts` reconcile (Workstream B)

Target: `issues/.scripts/merge-branch.ts`.

- [x] Reshape `branchLifecycleDeltas()` (`:45-49`) into a classifier that splits the raw `git diff --name-only <base> <branch> -- issues/open/` result into `{ own: string[], cross: string[] }`, keyed on the prefix `issues/open/<worktreeName>/` (`worktreeName` is already passed to `runMerge`, `:51`). Rename to its narrower meaning + one-line contract comment so it cannot be re-broadened.
- [x] Make `runMerge` three-branch:
  1. `cross.length > 0` → throw `MergeError` with `{ paths: cross, remedy }`, preserving a stable matchable substring for the self-test (see Step 3). This is the binary cross-issue hard stop.
  2. `own.length > 0` (and no cross) → reconcile path: record `preMergeHead = git rev-parse HEAD`; `git merge <branch> --no-edit --no-ff --no-commit`; classify conflicts — confined to `issues/open/<slug>/**` are benign (resolved by the restore), any conflict outside it → `git merge --abort` + throw `MergeConflictError`; take the control-root side of the own folder via `git rm -r --cached --ignore-unmatch -- issues/open/<slug>/` then `git checkout <preMergeHead> -- issues/open/<slug>/` plus filesystem removal of any branch-added own-folder paths; `git commit --no-edit`; report `{ type: "merge-commit", commits }`.
  3. `own.length === 0 && cross.length === 0` → the existing clean path unchanged (`git merge <branch> --no-edit`, ff or merge-commit as classified at `:65`).
- [x] Preserve `branchExists` (`:54`), ancestry/merge-type detection (`:65`), the existing conflict-detection branch (`:74-79`), and the `commits` count (`:63-64`).

### Step 3 — `merge-branch.ts --self-test` (three-way)

Target: `merge-branch.ts` `runSelfTest()` (`:125-147`).

- [x] Keep the clean fast-forward assertion (`:133-134`) verbatim.
- [x] Convert/keep the blocked case (`:136-144`) as the **cross-issue** assertion: worktree `blocked` carrying an `issues/open/sample/state.yaml` delta is cross-issue relative to own folder `issues/open/blocked/` and still throws; update the `assertThrows` matched substring if the cross-issue message wording changes, and keep the "current branch unchanged" assertion.
- [x] Add the **own-folder reconcile** case: a `worktree-sample` branch that modifies an own-folder artifact and *adds* a new own-folder file under `issues/open/sample/**` (seed an own-folder artifact in `createFixtureRepo` if needed to exercise the modify path), with `main` holding the control-root version. Assert: `runMerge` returns `{ type: "merge-commit", … }`; `HEAD` did not fast-forward to the branch tip; the merged `issues/open/sample/` content equals the pre-merge control-root content (worktree modify discarded); the branch-added file is **absent** post-merge (add discarded). This proves both reconcile sides plus ff-suppression plus the branch-added drop.

### Step 4 — Acceptance surface (Workstream C)

Targets: `.claude/workflow/fixtures/tamdoma-merge-issue/`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`.

- [x] Add `disjoint-commit-normalize.transcript.md` and `lifecycle-delta-reconcile.transcript.md`, each with a `## Operator Actions` section containing a `| action | covered_by |` table (the parser requires that exact section + headers — `check-merge-recipe-coverage.ts:97-110`; mirror `foreign-dirty-normalize.transcript.md`).
- [x] Add the new tokens to `KNOWN_COVERAGE` (`:22-43`) with regexes that match the Step 1 prose — e.g. a NORMALIZE disjoint-commit re-baseline token (`/disjoint/i`, `/re-?baseline|rebase/i`, `/\bproceed/i`) and a MERGE own-folder-reconcile / cross-issue-stop token (`/own .*issues\/open|issues\/open\/<slug>/i`, `/\breconcile/i`, `/cross-issue|other-issue/i`, `/\b(stop|hard[- ]stop|throw)\b/i`). Mirror the `normalize:*` pattern; the exact wording is finalized against the Step 1 prose.
- [x] Add own-folder-reconcile / cross-issue-stop / disjoint-commit string-fixture cases to the script's `runSelfTest` (`:209-289`) alongside the existing normalize cases, so the new tokens are self-tested (rewritten prose passes, old prose fails) the same way `normalize:*` already is (`:257-287`).
- [x] **Explicit regression assertion:** assert `normalize:overlap-stop` and `normalize:foreign-tolerated` still match after the NORMALIZE rewrite — a named step, not a side effect of the fixture-dir pass.

### Step 5 — Two-doc boundary repair (Workstream D)

Targets: `.claude/docs/framework-overview.md` (~line 521), `.claude/docs/llm-context.md` (~lines 114-115).

- [x] Rewrite the `framework-overview.md` sentence so it no longer says lifecycle tooling "blocks worktree branches from carrying lifecycle deltas"; state instead that it resolves authoritative state writes to the control root and the merge path reconciles worktree-carried issue artifacts to the control-root version, stopping only on cross-issue artifact deltas.
- [x] Sharpen `llm-context.md` so `state.yaml` (and series state) is named the control-root-only lifecycle state while `plan.md`/`claude.md`/`codex.md` are named worktree-editable artifacts the merge path absorbs.
- [x] Do not touch `implement-issue` / `check-issue` authoring.

### Step 6 — Verification gate

- [x] `bun issues/.scripts/merge-branch.ts --self-test` (three-way) passes.
- [x] `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test` passes.
- [x] `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue --skill ~/.claude/skills/merge-issue/SKILL.md` passes.
- [x] `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue --skill ~/.codex/skills/merge-issue/SKILL.md` passes (the second verified copy).
- [x] `bun run docs:check-merge-recipe-coverage` (the repo's own command chaining both `--skill` runs + self-test) passes; it is folded into `bun run framework:verify`.
- [x] `bun run hooks:typecheck` clean — it type-checks the `check-merge-recipe-coverage.ts` edit (under the `.claude/workflow/**` include); it does **not** cover `merge-branch.ts` (`issues/.scripts/**` is outside the include), whose owning gate is its `--self-test`.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-04
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Reviewed the live implementation on the unmerged `worktree-merge-divergence-tolerance` branch (it carries the code; `main` carries only this issue's lifecycle artifact + `state.yaml` writes). All six contract steps satisfied, all six verification gates rerun clean, no required fixes; two residual risks noted below, neither a fix.

#### Fix Checklist
- [x] No required fixes from this review.

### Review - Codex

- Last review date: 2026-06-04
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No contract defects found against the approved plan. The implementation satisfies the requested behavior, keeps the issue folder names in sync, and the required verification gates pass.

#### Fix Checklist
- [x] No required fixes from this review.

## Regression Checklist

- [x] `bun issues/.scripts/merge-branch.ts --self-test` passes with the three-way assertion (clean ff preserved / own-folder reconcile / cross-issue throw).
- [x] `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test` passes.
- [x] Recipe coverage over `.claude/workflow/fixtures/tamdoma-merge-issue/` passes against **both** reworked `SKILL.md` copies (`bun run docs:check-merge-recipe-coverage`).
- [x] Existing `normalize:overlap-stop` / `normalize:foreign-tolerated` tokens still match after the NORMALIZE rewrite (explicit assertion).
- [x] `bun run hooks:typecheck` clean for the `check-merge-recipe-coverage.ts` edit.
- [x] Foreign-dirt tolerance, OWNED / SHARED-REGISTRY / SHARED-LOGIC conflict handling, the `-X theirs` ban, and FINALIZE folder removal unchanged (existing fixtures still pass).
- [x] Clean no-delta branch still fast-forwards (no global `--no-ff` regression).
- [x] Control-root `state.yaml` authority never overwritten by a worktree snapshot during reconcile (own-folder restore takes the control-root side of the whole folder, `state.yaml` included).

## Rollout Notes

- **Two-copy edit discipline.** Every prose edit in Step 1 must be applied to both `~/.claude/...` and `~/.codex/...` copies in the same change; the verify command checks both and `framework:verify` chains it.
- **Series-leaf scope — resolved to standalone-only (no escalation, no regression).** `runMerge` receives only a flat `worktreeName` and keys the own folder on `issues/open/<worktreeName>/`. A series leaf's real root is nested (`issues/open/<series>/<phase>/<NN-leaf>/`), so a leaf's own delta would not match that prefix and would classify as cross-issue → hard stop. This is a **no-op for series leaves**: today the whole `issues/open/**` subtree throws, so a leaf already hard-stops; after this fix it still hard-stops (now as cross-issue). Standalone issues go from throw → reconcile. No series-leaf behavior changes, so no regression and no user choice is required. The acceptance criteria are all standalone-phrased; threading a resolved leaf root into `merge-branch.ts` is deliberately deferred. **Extension point for a follow-up:** `resolveSeriesLeafArtifact(execRoot, config, series, leaf)` (`issues/.scripts/lifecycle.ts:343`) returns the leaf's nested `repoPath`; a follow-up would add a CLI arg to pass series+leaf (or the resolved root) into `merge-branch.ts` and a matching MERGE-step note, then classify own-folder deltas by that resolved root.
- **Whole-folder restore is the correct granularity.** A standalone own folder mixes control-root-only `state.yaml` with worktree-editable artifacts; "take the control-root side of the whole folder" is correct for both — it preserves `state.yaml` authority by construction and discards artifact drift uniformly, which is why path-by-path special-casing is unnecessary.

## Done Means

Implementation synthesis is complete: both implementation consultant files carry substantive independent positions plus substantive rebuttal addendums, the one deferred item (series-leaf scope) is resolved to standalone-only on evidence with no user choice outstanding, and this `implementation/plan.md` is one coherent execution brief. The phase advances `I-draft` → `I-synth` and holds at `I-synth` until the operator approves execution, at which point it advances `I-synth` → `I-ready` and `implement-issue` runs the ordered steps above. Implementation is complete when all Step 1-6 boxes and the Regression Checklist pass on both verified skill copies.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` — NORMALIZE `main`-rev abort + foreign-dirt tolerance + run-write-set definition; MERGE step (file classes, `-X theirs` ban); FINALIZE folder removal. *Edited (NORMALIZE + MERGE) by Step 1.*
- `~/.codex/skills/merge-issue/SKILL.md` — second verified copy carrying the identical old NORMALIZE clause (`:70`) and MERGE block (`:72-75`). *Edited by Step 1; checked by the second `--skill` run.*
- `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md` — confirm worktree-scoped artifact edits (rule out the dropped Fork 3 upstream rewire); not edited.

### Documentation

- `.claude/docs/llm-context.md` — control root / implementation root / inert snapshot; the artifact-vs-lifecycle boundary Step 5 sharpens.
- `.claude/docs/framework-overview.md` — the "blocks worktree branches from carrying lifecycle deltas" sentence (~line 521) Step 5 corrects.
- `.claude/docs/reference-index.md` — grounding index (locator only).

### Workflow

- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — path-disjoint tolerance precedent and the `## Operator Actions` fixture shape Step 4 mirrors.
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — recipe-coverage gate; `KNOWN_COVERAGE` (`:22-43`), `recipeTokenCovered` (`:123-129`, scans whole `skillContent`), `parseOperatorActions` (`:95-121`), `runSelfTest` (`:209-289`). *Edited by Step 4.*

### Principles

- None consulted this pass.

### Root Artifacts

- `issues/.scripts/merge-branch.ts` — `branchLifecycleDeltas()` / `runMerge()` throw site (`:45-61`), fast-forward classification with no `--no-ff` (`:65-66`), `--self-test` (`:125-147`). *Edited by Steps 2-3.*
- `issues/.scripts/lifecycle.ts` — `state.yaml` control-root isolation; `branchForSlug` (`:93`), `resolveSeriesLeafArtifact` (`:343`, the deferred series extension point), `transition issue` checkpoint (`:867-877`).
- `package.json` — `docs:check-merge-recipe-coverage` (`:14`, both `--skill` copies) chained by `framework:verify` (`:43`); `hooks:typecheck` (`:56`). `tsconfig.hooks.json` — include covers `.claude/workflow/**`, excludes `issues/.scripts/**`.

## Doc/Code Tensions

- **Tolerance philosophy vs. the `main`-rev abort — confirmed (both copies).** Verified live in both `~/.claude/skills/merge-issue/SKILL.md:70` and `~/.codex/skills/merge-issue/SKILL.md:70`: the foreign-dirt clause promises "proceed when path-disjoint, stop only on run-write-set overlap," while the adjacent `git rev-parse main` clause aborts on any committed movement. *Repaired by Step 1 in both copies.*
- **"Lifecycle deltas" guard scope vs. the artifact/lifecycle boundary — confirmed diverged.** `merge-branch.ts` `branchLifecycleDeltas()` diffs the whole `issues/open/` subtree and throws "unauthorized lifecycle deltas" (`:47-60`), but `llm-context.md` calls the implementation root the place for artifact edits and `lifecycle.ts` already isolates the only true lifecycle-state file (`state.yaml`) to the control root. *Repaired by Steps 2 + 5.*
- **`framework-overview.md` "blocks … lifecycle deltas" vs. the reconcile behavior — confirmed diverged.** After Step 2 the guard reconciles own-folder artifacts and stops only on true cross-issue deltas, so `framework-overview.md:521` becomes factually wrong. *Repaired by Step 5.*
- **Coverage gate scans prose, not code — confirmed (live).** `recipeTokenCovered` (`check-merge-recipe-coverage.ts:123-129`) tests tokens against `skillContent`, so a code-only reconcile change is un-gateable; the MERGE sentence is the required regex target. *Resolved by coupling Step 1's MERGE sentence to Step 4's token.*

## Addendum Log

- 2026-06-04 — Seeded scaffold created during import. Awaiting planning synthesis before population.
- 2026-06-04 — Implementation synthesis. Judged both independent implementation positions + both rebuttal addendums through host-codebase fit and the six implementation review lenses; authorship not weighted. Re-confirmed live this turn: `merge-branch.ts` flat `worktreeName` arg + throw/ff/self-test (`:45-66`, `:125-147`); `check-merge-recipe-coverage.ts` whole-`skillContent` token scan + `## Operator Actions` parser requirement (`:97-129`); `package.json:14`/`:43` dual `--skill` coverage; `lifecycle.ts:343` `resolveSeriesLeafArtifact` + `:867-877` `transition issue` whole-issue-dir checkpoint. Both positions converged on the shape (split by ownership, scoped `--no-ff --no-commit`, binary cross-issue stop, whole-root restore, two-doc repair); synthesis folded in the verified dual skill-copy requirement (both copies, both edits), the `git rm -r --cached` precedence for branch-added drops, the `## Operator Actions` fixture shape, and the merge-commit-as-ancestor cleanup rationale. The one deferred fork — series-leaf own-folder prefix — resolved to standalone-only scope on evidence (a no-op for series leaves, which hard-stop today and continue to hard-stop), with `resolveSeriesLeafArtifact` named as the follow-up extension point. No user choice outstanding. Phase advanced `I-draft` → `I-synth`, held pending execution approval.
- 2026-06-04 — Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. QA reviewed the implementation worktree diff plus both global merge-skill copies against the plan; verified the own-vs-cross issue artifact split, scoped own-folder reconcile, branch-added own-file drop, clean fast-forward preservation, cross-issue hard stop, prose coverage targets, fixture table shape, and doc boundary repair. Commands rerun clean: `bun issues/.scripts/merge-branch.ts --self-test`; `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test`; both direct `--fixture-dir` checks against `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`; `bun run docs:check-merge-recipe-coverage`; `bun run hooks:typecheck`. No required fixes found.
- 2026-06-04 — Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. Contract review re-checked the implementation branch diff, grounding docs, live merge-skill copies, fixture coverage, and issue-root sync against the approved plan. Commands rerun clean: `bun issues/.scripts/merge-branch.ts --self-test`; `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test`; both direct `--fixture-dir` checks against `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`; `bun run docs:check-merge-recipe-coverage`; `bun run hooks:typecheck`. No required fixes found; issue remains `C-ready` and merge-ready pending explicit operator approval.
- 2026-06-04 — Review - Claude. Checked by agent: Claude. Checker LLM: claude-opus-4-8. Addendum authored by: Claude. Resolved the review target correctly to the unmerged `worktree-merge-divergence-tolerance` branch (the control-root `main` carries only the `[x]` checkbox flips, the review addendum, and the `I-ready` → `C-ready` `state.yaml` write; the code lives on the worktree branch — the very control-root/worktree split this issue absorbs). Verified on that branch: `merge-branch.ts` `branchIssueArtifactDeltas` own/cross classifier (`:51-60`, renamed + contract comment, keyed on `issues/open/<worktreeName>/`); three-branch `runMerge` (cross → throw `cross-issue artifact deltas`; own → scoped `git merge --no-ff --no-commit` then `restoreOwnIssueRoot` via `git rm -r --cached --ignore-unmatch` + `fs.rmSync` + `git checkout <preMergeHead>` then `git commit --no-edit`, returning `merge-commit`; clean → unchanged ff/merge-commit); own-confined-conflict handling (outside-own conflict → `merge --abort` + `MergeConflictError`); three-way `--self-test` asserting ff preservation, control-root content kept for both `state.yaml` and `plan.md`, branch-added `codex.md` discarded, and the cross-issue throw + current-branch-unchanged. Confirmed both global `SKILL.md` copies carry the NORMALIZE disjoint-commit re-baseline rewrite and the MERGE reconcile sentence; both new fixtures (`disjoint-commit-normalize`, `lifecycle-delta-reconcile`) with `## Operator Actions` tables; three new `KNOWN_COVERAGE` tokens (`normalize:disjoint-commit-rebaseline`, `merge:own-folder-reconcile`, `merge:cross-issue-stop`) plus old-prose-fails self-test cases; both doc repairs (`framework-overview.md:521`, `llm-context.md:112-115`). All six gates rerun clean in the worktree. Confirmed the `branchLifecycleDeltas` → `branchIssueArtifactDeltas` rename and the `unauthorized lifecycle deltas` → `cross-issue artifact deltas` message change have no live consumer (only the issue seed references the old string, as its historical problem statement). Reconciled a peer write: Codex's subsection advanced to `C-ready`/merge-ready mid-review; composed over the now-present subsections rather than overwriting. No required fixes. Residual (non-fix): the NORMALIZE disjoint-commit re-baseline is skill-prose executed by the merge-issue LLM, gated only by coverage-token prose match, not by an executable test; and `restoreOwnIssueRoot` assumes the own folder exists at `preMergeHead` (always true in the real lifecycle, where the control root creates it first). Issue held at `C-ready`, merge-ready pending explicit operator approval; no transition (a normal review never advances to `D-merge`).
