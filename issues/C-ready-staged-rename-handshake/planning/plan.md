# Planning Brief — staged-rename-handshake

Imported from portable seed: `issues/P-draft-staged-rename-handshake.md`

## User Intent Snapshot

- **Requested change:** Fix the unspecified staged-rename handshake between the `check-issue` and `merge-issue` lifecycle skills so a merge run from `main` against a `D-merge-<slug>` worktree completes on its own instead of dead-ending.
- **Outcome sought:** Running the merge user-skill against a merge-ready worktree whose only dirty state is its own pure issue-folder rename auto-commits and merges with no operator intervention; the merge still STOPS with an exact remedy on any unattributable dirty state.
- **Why this matters now:** A real `D-merge` merge silently did nothing (0 commits ahead, all deliverables staged-not-committed) and printed no remedy, forcing manual git diagnosis. The defect is framework-owned and recurs on every merge that hits this state.
- **Constraints and exclusions:** Eight live skill files outside repo VC (`~/.claude`, `~/.codex`); preserve byte parity per runtime pair; minimal diffs; auto-resolve must never widen to other-slug or content-bearing renames. No redesign of check-issue's Duplicate-State Guard or its intermediate staged-rename model beyond the terminal `D-merge` transition.
- **Decision trigger:** Both consultants hold substantive positions plus rebuttals; synthesis resolves placement, the exact STOP remedy wording, and the revised parity criterion (see Findings F5).

## Scope

**In scope:**

- NORMALIZE precondition handling in the four merge user-skill copies (`merge-issue` + `tamdoma-merge-issue`, in `~/.claude` and `~/.codex`).
- The terminal `C-ready/C-fix → D-merge` rename behavior in the four check user-skill copies (`check-issue` + `tamdoma-check-issue`, in `~/.claude` and `~/.codex`).
- Framework-native guard machinery: a coverage token in `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, a fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`, a `.claude/hooks/tests/test-merge-docs-scripts.ts` case, and any `.claude/docs/reference-index.md` touch.

## Non-Goals

- The broader F1–F5 deterministic-merge routine already landed by `fix-merge-skills`.
- Any change to `consult-issue` / `implement-issue` or worktree provisioning.
- Redesign of check-issue's Duplicate-State Guard or its **intermediate** intentional staged-rename model, beyond the **terminal** `D-merge` transition.
- Reconciling the pre-existing cross-runtime drift in the check copies (reviewer-identity block) — out of scope; see Findings F5.

## Deliverables

1. **(A) Merge skills — guarded auto-resolve in NORMALIZE** (all four copies): a clause immediately after the staged-rename precondition that reconciles the merging slug's own pure `<prefix>-<slug> → D-merge-<slug>` rename and STOPs with an exact remedy otherwise.
2. **(B) Check skills — commit at terminal `D-merge`** (all four copies): commit the rename on the worktree branch at the `C-ready/C-fix → D-merge` transition only; leave intermediate transitions staged as active workflow state.
3. **Guard work:** coverage token (e.g. `normalize:staged-rename-reconcile`), a fixture transcript, and a `test-merge-docs-scripts.ts` case asserting both the reconcile branch and the stop branch.
4. **Parity verification:** post-edit sha256 confirmation that each runtime pair stays in its required relationship and that no NEW cross-copy drift is introduced.

## Inputs Reviewed

- Portable seed report `issues/P-draft-staged-rename-handshake.md`.
- Live `~/.claude/skills/merge-issue/SKILL.md` NORMALIZE block (precondition + auto-commit-if-dirty sub-step + foreign-dirty STOP remedy model).
- Live `~/.claude/skills/check-issue/SKILL.md` terminal `D-merge` transition (renames in both checkouts via `git mv`/`git add -A`, staged-not-committed; "treat staged intermediate renames as active workflow state").
- Live guard surfaces: `.claude/workflow/scripts/check-merge-recipe-coverage.ts` (`KNOWN_COVERAGE` token model), `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` (fixture shape), `.claude/hooks/tests/test-merge-docs-scripts.ts` (inline-skill test pattern).
- sha256 of all eight live skill copies.

## Inherited Agreements

- Extends `fix-merge-skills` (F1–F5 deterministic-merge stages) without reopening them. This issue specifies the one handshake F1–F5 left unspecified.

## Findings

- **F1 — The dead-end is a precondition, not the auto-commit.** NORMALIZE checks "neither checkout nor the worktree index holds same-slug duplicate prefixes or staged renames" **before** its `auto-commit-if-dirty.ts` sub-step. A same-slug staged rename trips the precondition and there is no defined remedy for it (unlike the foreign-dirty STOP, which ships an exact `git stash push` command). That asymmetry is the root cause.
- **F2 — (A) is irreducible.** check-issue stages the `D-merge` rename in **both** checkouts per its "canonical control point" rule. The main checkout sits on the `main` branch — its staged rename can never be committed by the worktree branch (committing issue-folder churn onto `main` directly is wrong; the merge re-applies the folder). So merge-issue must own reconciliation of the main-checkout residue by restoring that slug's paths to `HEAD`. (B) alone cannot clean it.
- **F3 — (B) is the correct other half.** The folder lived in `HEAD` at its original prefix the whole time because every lifecycle rename was staged-not-committed "active workflow state" — which is exactly why the seed observed `R100` `P-draft-<slug> → D-merge-<slug>` renames. Committing only the **terminal** `D-merge` rename on the worktree branch makes the branch ≥1 ahead and self-describing, while leaving intermediate transitions transient as designed.
- **F4 — The auto-resolve boundary is the safety contract.** Reconcile ONLY when the staged change scoped to `issues/` is exactly the merging slug's pure rename (100% similarity / zero content delta), source prefix ≠ `D-merge`, dest prefix = `D-merge`, single slug. STOP (with an exact, scoped remedy) on any content delta, a different slug, or multiple slugs — because restore-to-`HEAD` is loss-free only for a pure rename. This preserves the existing foreign-dirty protection against committing unattributable work.
- **F5 — Pre-existing check-copy drift breaks the seed's parity criterion.** sha256 shows the merge copies are byte-identical per runtime pair, but the **check** copies are NOT: the codex copies of `check-issue` and `tamdoma-check-issue` carry an extra reviewer-identity block (`Checked by agent` / `Checker LLM` / `Addendum authored by`) plus a trailing-space line absent from the claude copies. So "all four check copies remain byte-identical per pair" is already false. The (B) clause must be applied **identically to all four check copies introducing no NEW drift**, but this issue must not try to reconcile the pre-existing reviewer-identity drift (out of scope, unrelated).
- **F6 — Guard wiring is three-place-consistent.** A new `KNOWN_COVERAGE` token's regex predicates must match wording that actually appears in the edited skill; the fixture's `covered_by` column must reference the token; and the skill prose must satisfy the predicates. The guard test (`test-merge-docs-scripts.ts`) drives `checkMergeRecipeCoverageContent` with **inline** skill strings, so the test is portable and does not read the live `~/.claude` paths.

## Judge Synthesis

Both consultants derived independently from the same brief and the same live skills, exchanged rebuttals, and — at operator request — ran a deeper rebuttal-of-rebuttal round. They converged on every decision; no real fork remains. Judged through the six review lenses and host-codebase fit, the merged decisions are:

- **D1 — Ship (A)+(B) together; the split is irreducible, proven on two layers.** *Git-mechanics layer (Claude):* the main checkout sits on `main`, so the worktree branch can never commit the main-checkout staged rename — only `merge-issue` can reconcile that residue, while the merge re-applies the folder and FINALIZE removes it with `chore(<slug>): remove merged issue folder`. (B) cannot reach the main-checkout rename; (A) cannot be folded into (B). *Lifecycle layer (Codex):* the terminal `D-merge` commit belongs only at the boundary where merge becomes the next phase, because the issue-root prefix is the durable next-step signal — a contract owned by the consult-issue *Issue Root State Prefix* rule (not `framework-overview.md`, which anchors only that `issues/` is the lifecycle's working surface — `.claude/docs/framework-overview.md`). Synthesis carries **both** layers: *why folding (A) into (B) is mechanically impossible* and *why making the terminal transition invisible in `main` is a lifecycle-signal regression*.
- **D2 — NORMALIZE clause placement.** The (A) clause goes immediately **after** the staged-rename precondition and **before** `auto-commit-if-dirty.ts`, in all four merge copies. It is scoped to the **primary checkout only**; the worktree's own rename is committed by (B), with `auto-commit-if-dirty.ts` remaining a backstop, not the primary committer (resolves Claude Risk 3 — no double-handling of the same transition).
- **D3 — Reconcile (auto-resolve) predicate.** Fire only when the `issues/`-scoped staged change is exactly: **one** same-slug **pure rename** (`R100` / zero content delta), source prefix = **any** non-`D-merge` lifecycle prefix, dest prefix = `D-merge-<slug>`, single slug. The source prefix is **generalized**, not special-cased to the seed's observed `P-draft` (Codex's deeper-round tightening: the `R100 P-draft-<slug> → D-merge-<slug>` observation is evidence that intermediate renames stayed staged, not a literal predicate). Action: scoped `git restore --source=HEAD -- <that slug's prefixed paths>` in the primary checkout, then continue. `restore` is confined to **this** proven-pure branch.
- **D4 — STOP predicate and remedy (the one item neither independent position pinned).** STOP on any content delta, a different slug, or multiple slugs. The remedy is an **evidence-preserving, scoped, non-interactive** `git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>` — **emitted for the operator to run, never auto-executed** (mirroring the existing foreign-dirty precedent, which emits but does not run its stash command; auto-stashing unattributable state is the success-shaped handling of foreign work the guard exists to prevent). `restore` must **not** appear in the STOP branch — restoring possibly content-bearing state to `HEAD` is the data loss being guarded against. `stash push` preserves reviewable evidence across all three STOP triggers when pathspecs are scoped to the offending paths.
- **D5 — Guard bar: three-place-consistent + negative assertion, no new machinery.** Add token `normalize:staged-rename-reconcile` to `KNOWN_COVERAGE` with **two** predicates — one anchored on the pure-rename reconcile boundary, one on the evidence-preserving STOP/remedy concept — specific enough that bare `staged rename` prose **fails** coverage. The fixture's `## Operator Actions` `covered_by` column names the token; the skill prose satisfies both predicates. Extend the existing inline `test-merge-docs-scripts.ts` (which drives `checkMergeRecipeCoverageContent` with inline strings and must not read the live `~/.claude` copies) with a passing case (both branches present) and a **failing** case (missing-STOP / generic prose). This is the framework's prescribed verification layer for cross-skill contracts: the recipe-coverage guard is itself a "skill-specific verification-gate script" in the validation taxonomy (`.claude/docs/validation.md`).
- **D6 — Parity criterion revised (F5, both-sides verified).** The four merge copies stay byte-identical per runtime pair. The (B) clause is added **identically** to all four check copies with **no new** cross-copy drift; the pre-existing reviewer-identity drift in the codex check copies is preserved untouched (out of scope). Byte-identity across all four check copies is **not** a valid acceptance criterion and is replaced by "identical addition, no new drift."

**Considered-and-rejected lower bound (carried, not chosen).** The single-point alternative — stop check-issue from staging the terminal `D-merge` rename in the main checkout so NORMALIZE sees a clean main and needs no (A) clause — is rejected on two converged grounds: it breaks the canonical-control / both-checkouts-sync invariant the Duplicate-State Guard relies on (Claude's invariant lens: *why it is unsafe*), and it makes the terminal transition invisible in `main`, weakening the `D-merge`-is-next signal (Codex's lifecycle lens: *why it misleads*). It does not reduce net complexity — it moves a special case while violating a load-bearing invariant.

## Decision

Ship the two-part handshake repair exactly as decided in D1–D6. No user choice remains; the phase is ready to advance to implementation on approval. Residual risk is concentrated in the auto-resolve boundary (D3/D4) and is contained by encoding the reconcile conjuncts explicitly and proving the STOP branch in the guard test (D5).

## Detailed Checklist

### (A) Merge skills — NORMALIZE guarded auto-resolve

- [ ] Author the clause as base content so it lands in `merge-issue` (base) and `tamdoma-merge-issue` (overlay) consistently.
- [ ] Place it immediately after the staged-rename precondition, before `auto-commit-if-dirty.ts`.
- [ ] Reconcile branch: when the only `issues/`-scoped staged change is the merging slug's pure rename — `R100` / zero content delta, single slug, source prefix = **any** non-`D-merge` lifecycle prefix (not special-cased to `P-draft`), dest = `D-merge-<slug>` — run scoped `git restore --source=HEAD -- <that slug's prefixed paths>` in the **primary checkout**, then continue; the worktree's own rename is committed by (B), with `auto-commit-if-dirty.ts` as backstop. Confine `restore` to this branch.
- [ ] STOP branch: on content delta, different slug, or multiple slugs, **emit** (do not auto-run) the exact scoped remedy `git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>`, preserving foreign-dirty protection. No `restore` in this branch.
- [ ] Apply identically to all four copies; confirm `merge-issue` claude == codex and `tamdoma-merge-issue` claude == codex post-edit.

### (B) Check skills — commit terminal D-merge rename

- [ ] At the `C-ready/C-fix → D-merge` transition only, commit the rename on the worktree branch so it is ≥1 ahead of `main`.
- [ ] Leave `C-ready → C-fix` and other intermediate transitions staged as active workflow state.
- [ ] Leave the Duplicate-State Guard intact.
- [ ] Apply the clause identically to all four check copies; introduce no new cross-copy drift; do NOT reconcile the pre-existing reviewer-identity drift (F5).

### Guard work

- [ ] Add `normalize:staged-rename-reconcile` (or agreed token) to `KNOWN_COVERAGE` in `check-merge-recipe-coverage.ts` with predicates that match the new clause wording AND a STOP-branch predicate.
- [ ] Add a fixture transcript under `.claude/workflow/fixtures/tamdoma-merge-issue/` whose `## Operator Actions` table references the new token.
- [ ] Add a `test-merge-docs-scripts.ts` case asserting both the reconcile branch (pure-rename → continue) and the stop branch (content delta / other slug → stop).
- [ ] Keep `docs:check-merge-recipe-coverage` green.

### Verification & regression

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Recipe-coverage self-test and the new test case pass.
- [ ] Re-verify the four merge sha256 pairs and the four check copies (no new drift) after edits.
- [ ] Confirm the foreign-dirty STOP and existing NORMALIZE recipes are untouched in behavior.

## Acceptance Criteria

- Running the merge user-skill from `main` against a `D-merge-<slug>` worktree whose only dirty state is its own pure issue-folder rename auto-commits the worktree and merges, with **no operator intervention**.
- The merge still STOPS when the staged rename carries a content delta, names a different slug, or spans multiple slugs, **emitting** (not auto-running) a scoped `git -C <main-checkout> stash push -m "<owning-issue>" -- <offending paths>` remedy (foreign-dirty protection intact; no `restore` in the STOP branch).
- After a check transition to `D-merge`, the worktree branch is **≥1 commit ahead** of `main`; intermediate transitions are unchanged.
- All four merge copies remain byte-identical per runtime pair; the (B) clause is added **identically** to all four check copies with **no new cross-copy drift** (the pre-existing reviewer-identity drift is preserved untouched — F5).
- `docs:check-merge-recipe-coverage` and `test-merge-docs-scripts.ts` pass, including a passing case asserting both the reconcile branch and the STOP branch **and** a failing case proving generic `staged rename` prose does not satisfy coverage.

## Done Means

The check→merge staged-rename handshake is specified end to end: check-issue commits the terminal `D-merge` state, merge-issue deterministically reconciles the residual main-checkout rename or stops with an exact remedy, the guard machinery proves both branches, and skill-copy parity is verified.

## Addendum Log

- 2026-05-29 — Imported from portable seed `issues/P-draft-staged-rename-handshake.md`; single-issue import (acceptance is coupled — the two fixes must ship together — so not a series). Planning brief seeded; Claude independent planning position written. Surfaced F5 (pre-existing cross-runtime drift in the check copies) during live-surface parity verification.
- 2026-05-29 — Planning synthesis. Evaluated both independent positions plus both rebuttal addendums and the operator-requested deeper round; no real fork. `## Decision Framing` rewritten into `## Judge Synthesis` + `## Decision` resolving the three previously-open items: STOP remedy pinned to emit-not-run scoped `git stash push` (D4), NORMALIZE clause placement fixed after the staged-rename precondition / primary-checkout-scoped (D2), reconcile source prefix generalized to any non-`D-merge` prefix (D3), parity criterion revised to "identical addition, no new drift" (D6, F5). State stays `P-synth` pending approval (synthesis complete, not yet approved). Grounding: `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`.

## Framework Anchors

### Skills

- The implicated `merge-issue` / `tamdoma-merge-issue` / `check-issue` / `tamdoma-check-issue` are **global user-skills** under `~/.claude` and `~/.codex`, not framework-native skills in this repo's `.claude/skills/`. Consulted live as the surfaces being changed; they are skill sources, not framework docs.

### Documentation

- `.claude/docs/reference-index.md` — confirmed the implicated merge/check skills are absent from the framework-native skill index, and located the guard surfaces (`check-merge-recipe-coverage.ts`, `fixtures/tamdoma-merge-issue/`, `test-merge-docs-scripts.ts`).

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker (present).
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — `KNOWN_COVERAGE` token + predicate model the guard work extends. (Live code, consulted as scope evidence.)
- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — fixture shape the new reconcile/stop fixture mirrors. (Live fixture.)
- `.claude/hooks/tests/test-merge-docs-scripts.ts` — inline-skill recipe-coverage test pattern. (Live test.)

### Principles

- None consulted.

### Root Artifacts

- None. (The recently merged `fix-merge-skills` issue artifacts informed the diagnosis but are issue artifacts, not framework docs.)

## Doc/Code Tensions

- `framework-overview.md` and `architecture.md` (per the seed) frame `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` as **one lifecycle** that jointly owns and is "licensed to mutate or delete" the `issues/` surface, yet the live skills contradict that coherence: `check-issue` labels its staged `D-merge` rename "active workflow state" while `merge-issue` NORMALIZE rejects the same staged rename with no recovery. No agreed cross-skill contract exists at the hand-off — the precise tension this issue closes.
- **Live-surface tension found this pass:** the seed asserts "all four check copies remain byte-identical per pair," but sha256 shows the check copies have drifted across runtimes (codex copies carry an extra reviewer-identity block). The acceptance criterion is restated in F5 to require identical addition of the (B) clause with no new drift, rather than byte-identity that does not currently hold.
