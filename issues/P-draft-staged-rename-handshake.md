# Seeded Framework Issue

## User Intent Snapshot

The operator ran the merge global user-skill (`tamdoma-merge-issue`) from the primary `main` checkout to merge a completed `D-merge-…` issue worktree, expecting the documented NORMALIZE auto-commit to commit the dirty worktree and proceed. Instead the routine did nothing to the worktree and dead-ended with no operator-actionable next step, forcing a manual git diagnosis and hand-settle. The operator wants the merge lifecycle to handle this state on its own, and the underlying cross-skill contract gap fixed at the root rather than papered over.

## Observed Symptom

- Invoking the merge user-skill from the `main` checkout against a `D-merge-<slug>` worktree did **not** auto-commit the worktree.
- NORMALIZE halted at its precondition — *"neither checkout nor the worktree index holds same-slug duplicate prefixes or staged renames"* — **before** reaching its `auto-commit-if-dirty` sub-step, because a same-slug issue-folder rename was **staged but uncommitted** in both the `main` checkout index and the worktree index.
- Unlike the foreign-dirty precondition (which ships an exact `git stash push` remedy), the staged-rename precondition defines **no resolution**, so the routine dead-ended with no remedy printed.
- Net effect: the worktree branch sat at **0 commits ahead** of `main` with every deliverable staged-but-uncommitted; nothing merged. The operator could not tell from the skill output why the auto-commit "didn't fire."

## Expected Behavior

NORMALIZE should treat the **merging slug's own** issue-folder state-prefix rename as benign and reconcile it instead of dead-ending:

- When the only staged rename is `<prefix>-<slug>` → `D-merge-<slug>` for the slug being merged, **and** it is a pure rename (100% similarity / zero content delta), reconcile: restore that slug's prefixed paths in the primary checkout to `HEAD` (scoped to that slug alone — the merge re-applies the folder), let the worktree's own staged rename be committed by the existing auto-commit sub-step, then continue.
- STOP **only** when the staged rename carries a content delta, resolves to a **different** slug, or spans **more than one** slug — and then with an exact, scoped remedy command, preserving the existing foreign-dirty protection against committing unattributable work.

## Violated Framework Intent

- **Deterministic merge intent.** The merge routine's stated posture is that every NORMALIZE precondition either resolves deterministically or stops with an exact, operator-actionable remedy (the foreign-dirty case models this correctly). A detected precondition with *no defined recovery path* is a dead-end and violates that intent.
- **One-lifecycle, one-surface intent.** `framework-overview.md` and `architecture.md` both state that `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` form **one lifecycle** that owns the `issues/` working surface and is "licensed to mutate or delete its own folders." Two skills inside that one lifecycle must not hold **contradictory contracts** over the same on-disk artifact.

## Why This Is Framework-Owned

The defect lives entirely in framework-owned global user-skills — `merge-issue` / `tamdoma-merge-issue` and `check-issue` / `tamdoma-check-issue` — and their shared on-disk artifact, the `issues/<prefix>-<slug>/` folder. No consumer-project application code is involved; the framework can fix it without any consumer-app internals. The repository where it surfaced is the Tamdoma framework checkout itself, consuming its own merge skill. Ownership: **framework-owned**.

## Broken Systemic Contract

The **staged-rename handshake** between two lifecycle skills is unspecified and self-contradictory:

- `check-issue` / `tamdoma-check-issue` **intentionally** produces a staged-but-uncommitted issue-folder rename, in **both** checkouts. Its live contract states: *"Treat staged intermediate renames as active workflow state"* and *"Treat the main checkout as the canonical control point for issue-folder naming,"* and it applies the `C-ready/C-fix → D-merge` rename in both the main checkout and the worktree **without committing**.
- `merge-issue` / `tamdoma-merge-issue` NORMALIZE **rejects** any same-slug staged rename in either checkout and provides no resolution.
- The same artifact — a staged issue-folder rename — is described by one skill as *"required active workflow state"* and by the other as *"a blocking precondition with no recovery."* Neither skill defines **who reconciles it at the hand-off**, so the handshake dead-ends. This is a missing contract between siblings, not a bug in either skill's internal logic.

## Scope Of The Framework Problem

**In scope:**
- NORMALIZE precondition handling in the four merge user-skill copies (`merge-issue` + `tamdoma-merge-issue`, `~/.claude` + `~/.codex`).
- The terminal `D-merge` rename behavior in the four check user-skill copies (`check-issue` + `tamdoma-check-issue`, `~/.claude` + `~/.codex`).
- The framework-native machinery that guards the merge user-skills: a `check-merge-recipe-coverage.ts` token, a fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`, a `test-merge-docs-scripts.ts` case, the per-pair byte-parity invariant, and any `reference-index.md` touch.

**Out of scope:**
- The broader F1–F5 deterministic-merge routine already landed by `fix-merge-skills`.
- Any change to `consult-issue` / `implement-issue` or to worktree provisioning.
- Redesign of check-issue's Duplicate-State Guard or its **intermediate** intentional staged-rename model, beyond the **terminal** `D-merge` transition.

## Recommended Direction

Two interlocking fixes that must ship in the same issue:

**(A) Merge user-skills — guarded auto-resolve in NORMALIZE.** In all four copies, add a clause immediately after the staged-rename precondition: when the only staged rename is the merging slug's own `<prefix>-<slug>` → `D-merge-<slug>` and it is a pure rename (zero content delta), reconcile by restoring that slug's prefixed paths in the primary checkout to `HEAD` (scoped), and let the worktree's rename be committed by the existing auto-commit sub-step; STOP with an exact remedy only on a content delta, a different slug, or multiple slugs. The clause is base-content → all four copies, preserving the two-pair byte-identical parity (`merge-issue` pair and `tamdoma-merge-issue` pair are each byte-identical; base and overlay differ).

**(B) Check user-skills — commit at the terminal `D-merge` transition.** In all four copies, at the `C-ready/C-fix → D-merge` transition **only**, commit the rename on the worktree branch so the branch carries the folder and is not left 0-ahead. Leave intermediate transitions (`C-ready → C-fix`, etc.) as "active workflow state" untouched, and leave the Duplicate-State Guard intact.

**Why both:** (B) ensures the worktree branch carries the committed folder (not 0-ahead); (A) cleans the redundant staged rename the canonical-main-checkout rule leaves behind in the shared `main` checkout. Either fix alone leaves a gap — (A) alone still relies on a 0-ahead branch the merge can't carry; (B) alone still leaves `main` dirty with a staged rename NORMALIZE rejects.

**Guard work (same issue):** add a coverage token (e.g. `normalize:staged-rename-reconcile`) to `check-merge-recipe-coverage.ts`, a fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`, and a `test-merge-docs-scripts.ts` case for the reconcile-vs-stop branches; preserve per-pair parity and the `docs:check-merge-recipe-coverage` gate.

## Acceptance Criteria

- Running the merge user-skill from `main` against a `D-merge-<slug>` worktree whose only dirty state is its own pure issue-folder rename auto-commits the worktree and merges, with **no operator intervention**.
- The merge still STOPS with an exact remedy when the staged rename carries a content delta, names a different slug, or spans multiple slugs (foreign-dirty protection intact).
- After a check transition to `D-merge`, the worktree branch is **≥1 commit ahead** of `main` (it carries the committed folder); intermediate transitions are unchanged.
- All four merge copies remain byte-identical per pair; all four check copies remain byte-identical per pair.
- `docs:check-merge-recipe-coverage` and `test-merge-docs-scripts.ts` pass, including a case asserting both the reconcile branch and the stop branch.

## Constraints And Exclusions

- The eight skill files live **outside** the framework repo's version control (`~/.claude`, `~/.codex`); the only diff/rollback reference is a pre-edit `{bytes, sha256}` snapshot. Preserve per-pair byte parity (two pairs, not four-identical — the merge skills carry a base/overlay split).
- No redesign of check-issue's Duplicate-State Guard or its intermediate staged-rename model beyond the terminal `D-merge` commit.
- No change to `consult-issue` / `implement-issue`, worktree provisioning, or the F1–F5 routine already shipped by `fix-merge-skills`.
- Minimal diffs; no broad fallbacks. The auto-resolve must never widen to other-slug or content-bearing renames — that is precisely the boundary that keeps foreign work safe.

## Sanitized Evidence Summary

- During a real `D-merge` merge, the worktree branch was 0 commits ahead of `main` with all deliverables staged-not-committed; the `main` checkout held six `R100` (pure, zero-delta) `P-draft-<slug>` → `D-merge-<slug>` renames for that one slug and nothing else.
- NORMALIZE's staged-rename precondition matched and the routine produced no auto-commit and no remedy line.
- The manual settle that unblocked it was: a slug-scoped `git restore --source=HEAD --staged --worktree -- "issues/<prefix>-<slug>" "issues/D-merge-<slug>"` on the primary checkout, then committing the worktree, then a fast-forward merge — i.e., exactly the guarded auto-resolve this issue would encode into the skill.
- This issue **extends** the recently merged `fix-merge-skills` work, which made the F1–F5 stages deterministic but did not specify the `check-issue → merge-issue` staged-rename handshake.

## Framework Context Anchors

### Skills
- None consulted in this checkout. The implicated `merge-issue` / `tamdoma-merge-issue` / `check-issue` / `tamdoma-check-issue` are **global user-skills** installed under `~/.claude` and `~/.codex`, not framework-native skills under this repo's `.claude/skills/`; they are live skill sources, not framework docs.

### Documentation
- `.claude/docs/reference-index.md` — confirmed the implicated merge/check skills are absent from the framework-native skill index (i.e., they are global user-skills).
- `.claude/docs/framework-overview.md` — the one-lifecycle ownership of the `issues/` working surface; deterministic-verification posture.
- `.claude/docs/architecture.md` — same one-lifecycle `issues/`-ownership statement; catalog-only skill registry.
- `.claude/docs/llm-context.md` — vocabulary check.

### Workflow
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `.claude/workflow/scripts/classify-merged-issue-roots.ts`, `.claude/workflow/scripts/audit-reference-index-drift.ts`, and `.claude/workflow/fixtures/tamdoma-merge-issue/` — the framework-native guard surfaces the recommended direction's coverage token, fixture, and test would extend. (Live code/fixtures, consulted as scope evidence.)

### Principles
- None consulted.

### Root Artifacts
- None. (The recently merged `issues/D-merge-fix-merge-skills/implementation/plan.md` informed the diagnosis but is an issue artifact, not a framework doc.)

## Doc/Code Tensions

- `framework-overview.md` and `architecture.md` both frame `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` as **one lifecycle** that jointly owns and is "licensed to mutate or delete" the `issues/` working surface. The live surfaces contradict that coherence: `check-issue` produces a staged issue-folder rename it labels "active workflow state," while `merge-issue` NORMALIZE rejects the same staged rename with no recovery. The shared artifact therefore has **no agreed cross-skill contract at the hand-off** — the precise tension this seed targets.
