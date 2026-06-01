# Planning Brief

Issue root: `issues/check-verdict-ownership/`
Imported seed: `issues/check-verdict-ownership.md`

## User Intent Snapshot

- **Requested change:** Keep one canonical `implementation/plan.md`, but give each reviewer (Claude, Codex) its own check-verdict surface that no peer overwrites, plus the small companion rules that make one shared file safe for two writers.
- **Outcome sought:** When two agents review the same issue, both verdicts survive side by side, the recorded `state.yaml` phase is derived by a deterministic composition rule instead of last-writer-wins, and every writer re-reads the artifact fresh before writing so concurrent edits reconcile rather than clobber.
- **Why this matters now:** A live `check-issue` run had Claude's verdict overwrite Codex's in the single shared `## Review Addendum`, a "file modified since read" conflict forced a re-read, and the single phase was flipped last-writer-wins with no rule for the reviewers' disagreement. The defect lives in the `check-issue` contract itself and corrupts the authoritative phase.
- **Constraints and exclusions:** No new lifecycle state and no change to the eight phases or their transitions; no heavy file-locking; does not reduce review to a single agent; brief-resync (Status/barrier/anchor prose kept in sync with `state.yaml`) stays a separate fix; app-local remediation is out of scope. Fresh-read-before-write overlaps `stale-state-read` and should land in lockstep.
- **Decision trigger:** Planning synthesis is complete and both forks are resolved in `## Decision`; the phase awaits operator approval to begin implementation planning.

## Scope

In scope:

- `check-issue` (both Claude and Codex trees: `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`).
- The `## Review Addendum` / `## Review Addendum Format` model — converting the single shared verdict surface into per-reviewer owned surfaces.
- The `## Review Standard` step that maps the review result onto the `state.yaml` write (step 6), and the persistence step (step 7) — adding the deterministic phase-composition rule and the fresh-read-before-write rule.
- Keeping wording identical across both trees, allowing only the existing reviewer-identity divergence (`Claude` vs `Codex` lines).

## Non-Goals

- No new lifecycle phase, no change to `allowedTransitions`, no change to the module writer signatures.
- No file-locking machinery; fresh-read-before-write is the only concurrency guard.
- No collapse to single-agent review.
- No brief-resync (Status/barrier/anchor prose sync) absorbed here.
- No consumer-app / project-local remediation.

## Deliverables

- Edited `## Review Addendum Format` defining one owned verdict surface per reviewer with identical wording across trees.
- Edited `## Review Standard` step 6 carrying the deterministic phase-composition rule, and step 7 carrying owned-section persistence plus fresh-read-before-write.
- Byte-aligned change applied to both `check-issue` trees (reviewer-identity lines excepted).
- A resolved position on whether downstream readers (`implement-issue`, `consult-issue`) and the init-issues payload need any coordinated touch, recorded in the synthesized decision.
- A walkthrough scenario: two reviewers reach different verdicts on one leaf, both verdicts survive in their own surfaces, and the phase lands on `C-fix` by the composition rule rather than by write order.

## Inputs Reviewed

- `issues/check-verdict-ownership.md` — the imported portable seed report (pre-planning source).
- `~/.claude/skills/check-issue/SKILL.md` — live Claude contract (`## Review Standard`, `## Review Addendum Format`).
- `~/.codex/skills/check-issue/SKILL.md` — live Codex contract (confirmed identical except reviewer-identity lines).
- `~/.claude/skills/implement-issue/SKILL.md` — reads `## Review Addendum` 4× as the repair-checklist source of truth.
- `~/.claude/skills/consult-issue/SKILL.md` — Canonical File Model + Standard Review Sequence (owned `claude.md`/`codex.md` precedent); Attach Flow step 11 preserves `## Review Addendum`.
- `issues/.scripts/lifecycle.ts` — `writeIssuePhase`, `transitionSeriesLeaf`, `allowedTransitions`, `isAllowedTransition`.
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — the init-issues payload bundler (`PAYLOAD_FILES`).
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary (authoritative `state.yaml`).
- `.claude/docs/reference-index.md` — framework reference index (`grounding.index`).

## Findings

1. **The defect is real and framework-owned.** `check-issue` step 7 mandates "maintain exactly one active `## Review Addendum` section," and step 6 maps the review result onto a single `state.yaml` write with no composition rule. Two reviewers therefore share one verdict section and one phase value with no ownership, composition, or fresh-read rule.
2. **The precedent already exists in the same family.** `consult-issue` gives each agent an owned file (`planning/claude.md`, `planning/codex.md`) and lets only the synthesis pass rewrite shared `plan.md`. The check phase abandoned that discipline. Reconciling check to consult's posture is the natural, host-codebase-fitting fix.
3. **The fix is skill-text-only.** The composition rule is a decision the reviewer computes before calling the existing module writer (`writeIssuePhase` / `transitionSeriesLeaf`); no new helper in `lifecycle.ts` is required. The phase value still routes through the existing writer in both roots.
4. **The composition rule lives inside existing transitions.** `lifecycle.ts allowedTransitions` rejects `C-fix -> C-fix` and `C-ready -> C-ready` self-loops, so "stay in the same phase" means *no writer call*. The rule only decides between two outcomes: target `C-fix` (write only if currently `C-ready`) vs. hold merge-ready in `C-ready`/`C-fix` (no `D-merge` on a normal review).
5. **Downstream readers depend on the literal heading.** `implement-issue` reads `## Review Addendum` as its repair-checklist source of truth (4 references), and `consult-issue` Attach Flow step 11 preserves `## Review Addendum` on brief rewrite. Renaming the section to per-reviewer `## ...` headings silently breaks those readers — they would look for `## Review Addendum`, find none, and treat the issue as having no addendum. The seed scopes the fix to `check-issue` only and does not name this dependency. → Resolved in `## Decision` (Fork A: stable container with owned subsections).
6. **The init-issues re-bundle claim does not match the payload.** The seed says the change "re-bundles through the `init-issues` payload like other shared lifecycle changes." `refresh-init-issues-payload.ts` bundles only `.scripts/` files (`lifecycle.ts`, `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts`) — never skill `SKILL.md` text. A skill-text-only change is edited directly in both trees and never touches that payload. → Resolved in `## Decision` (Fork B: direct two-tree edit).

## Decision

Planning synthesis is complete. Both independent positions and both rebuttal rounds converge with no unresolved user fork. The synthesized decision:

**Fork A — owned-surface shape: resolved to one stable `## Review Addendum` container with per-reviewer owned subsections.** Keep the literal H2 `## Review Addendum` heading that `implement-issue` (4 references) and `consult-issue` Attach Flow step 11 already resolve, and make the owned unit a per-reviewer subsection beneath it: `### Review - Claude` and `### Review - Codex`, using an ASCII hyphen for byte-stable cross-tree wording. Each subsection carries the existing field block — last review date, checked-by agent, checker LLM, addendum author, issue state, merge readiness, summary — plus its own `Fix Checklist`. Each reviewer creates or refreshes only its own subsection and never edits the peer's. This is chosen over the seed's two top-level `## Review Addendum - Claude` / `## Review Addendum - Codex` headings because the rename would strand the downstream readers that anchor on the literal `## Review Addendum`, converting a verdict-clobber bug into a dropped-repair-checklist bug. The container shape keeps the fix inside `check-issue`'s declared scope and needs no coordinated `implement-issue` / `consult-issue` edit.

**Fork B — distribution: resolved to a direct two-tree skill-text edit.** The change is skill-text-only and is applied by editing both `check-issue` trees directly (`~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`), reviewer-identity lines excepted. `refresh-init-issues-payload.ts` bundles only `.scripts/` files and never skill `SKILL.md` text, so the seed's "re-bundle through the init-issues payload" framing is incorrect for this change and is dropped; no payload refresh runs unless a concrete `.scripts/` change surfaces, and the composition rule needs none.

**Deterministic phase composition (step 6).** Any present reviewer subsection with an open required-fix item ⇒ target `C-fix`; merge-ready (hold in `C-ready`/`C-fix` awaiting explicit operator approval) only when every present reviewer subsection is clean. "Present reviewer subsections" are the subsections that exist on disk, so a single-reviewer run composes against what is present and a single clean reviewer reads as merge-ready, with the dual-review signal preserved whenever both have reviewed. The phase value routes through the existing module writer (`writeIssuePhase` / `transitionSeriesLeaf`); the composition rule is the decision computed before the writer runs, not a new writer. Because `allowedTransitions` rejects `C-fix -> C-fix` and `C-ready -> C-ready` self-loops, "stay in the same phase" is a no-write hold — the writer is called only on a real transition. A normal review never advances to `D-merge`; that terminal move requires separate explicit operator approval, and this `D-merge` guard is stated as an explicit contract line rather than left implicit in the composition rule.

**Read aggregation — mandatory until verified-and-checked.** The active `## Review Addendum` container is the single repair source of truth, and all unchecked required-fix items across all present reviewer subsections are mandatory repair inputs. An item leaves the mandatory set only when it is verified-and-checked: the implementer/QA pass may flip a fix item to checked only after verification and must leave unverified items unchecked. No reviewer, implementer, or later reader may infer that a peer's unchecked item stopped applying because another subsection is clean or because of write order. The contract carries no free-standing "superseded" term — that word is dropped in favor of "mandatory until verified-and-checked", which closes the discretionary lane an undefined supersession mechanic would reopen. Because the container's subsections are exactly the sub-checklists `implement-issue` already treats as mandatory repair inputs, this aggregation is already enforced by the existing downstream reader and needs no `implement-issue` edit.

**Implementer write exception.** Ownership governs reviewers not overwriting each other's verdicts; it does not freeze the implementer's existing fix-progress ticking. The implementer/QA pass may flip a verified fix item to checked inside a reviewer-owned subsection without violating ownership, but must not alter that subsection's verdict prose, metadata, or the peer's subsection. The contract states this explicitly so a future reader does not treat verified checkbox bookkeeping as an ownership violation.

**Fresh-read-before-write, including the within-subsection two-writer reconcile (step 7).** Immediately before writing its own subsection or the phase, the reviewer re-reads the live `plan.md` and `state.yaml`; on detecting a peer write since it started, it reconciles against current content — leaving the peer's subsection intact and recomputing composition over the now-current subsections — instead of overwriting. The reconcile also covers the two write-authorities inside a single subsection: the owning reviewer (verdict prose, metadata, and the fix-item set, including re-opening an item on re-check) and the implementer/QA (verified-checkbox flips only). The merge is at field/checkbox granularity so a stale reviewer rewrite does not revert a checkmark the implementer just earned, and an implementer write does not clobber a reviewer's re-opened item. This lands in lockstep with `stale-state-read`.

## Detailed Checklist

### A. Owned verdict surfaces (`## Review Addendum Format`)

- [ ] Adopt the single `## Review Addendum` container with owned `### Review - Claude` / `### Review - Codex` subsections (ASCII hyphen); do not rename to two top-level headings.
- [ ] Define exactly one owned verdict surface per reviewer carrying: last review date, checked-by agent, checker LLM, addendum author, issue state, merge readiness, summary, and the `Fix Checklist` with sub-steps.
- [ ] State explicitly that each reviewer creates/refreshes only its own subsection and never edits the peer's.
- [ ] State that the active `## Review Addendum` container is the repair source of truth and all unchecked required-fix items across all present reviewer subsections are mandatory until verified-and-checked; use no free-standing "superseded" term.
- [ ] State the implementer/QA write exception: a verified fix item may be checked inside a reviewer-owned subsection without altering its verdict prose, metadata, or the peer subsection.
- [ ] Keep `## Addendum Log` shared and append-only, with reviewer-identity fields per entry preserved.
- [ ] Keep wording identical across both trees except the reviewer-identity lines (`Claude` vs `Codex`).

### B. Deterministic phase composition (`## Review Standard` step 6)

- [ ] State the rule: any present reviewer subsection with open required fixes ⇒ target `C-fix`; merge-ready (hold `C-ready`/`C-fix`, awaiting operator approval) only when every present reviewer subsection is clean.
- [ ] Define "present reviewer subsections" as the subsections that exist on disk, so a single-reviewer run composes against what is present and a single clean reviewer reads as merge-ready.
- [ ] Keep the actual write routed through `writeIssuePhase` / `transitionSeriesLeaf` in both the main checkout and the active worktree copy.
- [ ] State the explicit `D-merge` guard: a normal review never advances to `D-merge`; that terminal move requires separate operator approval.
- [ ] Note that "stay in the same phase" is a no-write hold (the module writer rejects self-loops), so the composition rule writes only on a real transition.

### C. Fresh-read-before-write (`## Review Standard` step 7)

- [ ] Require a fresh read of the live `plan.md` and `state.yaml` immediately before writing the reviewer's own subsection or the phase.
- [ ] On detecting a peer write since the reviewer started, reconcile against current content (recompute composition over the now-current subsections) instead of overwriting.
- [ ] Cover the within-subsection two-writer reconcile: merge owner-reviewer writes and implementer verified-checkbox flips at field/checkbox granularity so neither reverts the other.
- [ ] Cross-reference `stale-state-read`; mark the two to land in lockstep.

### D. Cross-tree + distribution

- [ ] Apply the identical edit to both `check-issue` trees (reviewer-identity lines excepted) and add a tree-diff verification step.
- [ ] State the real skill-text distribution path; drop the seed's "re-bundle through the payload" wording.
- [ ] Do not run `issues:refresh-init-payload`; there is no `.scripts/` change in this issue.

### E. Verification

- [ ] Walkthrough fixture: two reviewers, divergent verdicts, both surfaces survive, phase lands on `C-fix` by composition, not write order.
- [ ] Confirm downstream readers (`implement-issue` repair-checklist read; `consult-issue` brief-rewrite preservation) still resolve the chosen surface shape.
- [ ] Confirm no illegal transition is produced (re-check the `C-ready`/`C-fix`/`D-merge` paths against `allowedTransitions`).

## Acceptance Criteria

- `check-issue` writes each reviewer's verdict to its own `### Review - Claude` / `### Review - Codex` subsection under the preserved `## Review Addendum` container; no review pass overwrites a peer's verdict.
- The skill states that the container is the repair source of truth and all unchecked required-fix items across all present reviewer subsections are mandatory until verified-and-checked, with no free-standing "superseded" term.
- The skill states the implementer/QA write exception: verified fix items may be checked inside a reviewer-owned subsection without altering its verdict prose, metadata, or the peer subsection.
- The skill states a deterministic phase-composition rule (any open required fix ⇒ `C-fix`; merge-ready only when every present reviewer subsection is clean), routes the resulting write through the module writer in both roots, and carries an explicit guard that a normal review never advances to `D-merge`.
- The skill requires a fresh read of `plan.md` and `state.yaml` immediately before any verdict or phase write, with reconcile-not-clobber on concurrent change, including the within-subsection reconcile between owner-reviewer writes and implementer verified-checkbox flips.
- The change is consistent across both `check-issue` trees (reviewer-identity lines excepted), and the distribution path is stated as a direct two-tree edit (no init-issues payload refresh).
- A walkthrough shows two reviewers with different verdicts on one leaf, both verdicts surviving in their own subsections, and the phase landing on `C-fix` by the composition rule rather than by write order.
- The preserved `## Review Addendum` heading keeps `implement-issue` and `consult-issue` readers resolving the surface unchanged, with no coordinated edit to them required.

## Done Means

Both `check-issue` trees encode owned per-reviewer verdict subsections under a preserved `## Review Addendum` container, all-subsection read aggregation (mandatory until verified-and-checked), the implementer verified-checkbox write exception, a deterministic phase-composition rule routed through the existing module writer with an explicit `D-merge` guard, and a fresh-read-before-write guard that also reconciles the within-subsection two-writer case; the container shape leaves `implement-issue` / `consult-issue` readers unchanged; the distribution path is a direct two-tree edit; and the walkthrough demonstrates two divergent verdicts coexisting with a composition-derived `C-fix`.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md` — the `## Review Standard` (steps 6–7) and `## Review Addendum` / `## Review Addendum Format` model this issue changes; confirmed identical except reviewer-identity lines.
- `~/.claude/skills/consult-issue/SKILL.md` — Canonical File Model and Standard Review Sequence (owned `claude.md`/`codex.md`, synthesis-only shared `plan.md` rewrite) is the precedent the check phase should mirror; Attach Flow step 11 preserves `## Review Addendum`.
- `~/.claude/skills/implement-issue/SKILL.md` — reads the active `## Review Addendum` as the mandatory repair-checklist source of truth (downstream consumer of the surface this issue changes).

### Documentation

- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary: the lifecycle phase is the authoritative value in `state.yaml`; grounds why last-writer-wins multi-writer flips corrupt that authority.
- `.claude/docs/reference-index.md` — framework reference index consulted as `grounding.index`.

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — the init-issues payload bundler; its `PAYLOAD_FILES` list (scripts only) grounds Decision Fork B.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — the module writer (`writeIssuePhase`, `transitionSeriesLeaf`) plus `allowedTransitions` / `isAllowedTransition`; the composition rule decides the target phase before this writer runs, and self-loops are rejected so same-phase outcomes are no-write holds.
- `issues/<slug>/state.yaml` and `issues/<series>/state.yaml` — the single authoritative phase the composition rule must derive deterministically.
- `issues/check-verdict-ownership.md` — the imported seed report this brief translates.

## Doc/Code Tensions

- The imported seed says the change "re-bundles through the `init-issues` payload like other shared lifecycle changes," but `refresh-init-issues-payload.ts` bundles only `.scripts/` files, never skill `SKILL.md` text. A skill-text-only change is edited directly in both trees and never flows through that payload. Recorded as Decision Fork B.
- The seed scopes the fix to `check-issue` only, yet `implement-issue` (4 references) and `consult-issue` Attach Flow step 11 read the literal `## Review Addendum` heading. The framework's owned-surface precedent (`consult-issue`) uses owned *files*, not owned *sections*; the operator confirmed single-file owned-section, which is defensible but creates a downstream reader-contract dependency the seed does not name. Recorded as Decision Fork A.

## Addendum Log

- 2026-06-01 — Issue created by importing the portable seed report `issues/check-verdict-ownership.md` through `consult-issue` (single-issue path; no series breakdown present). Initial planning brief seeded; `planning/claude.md` independent position written. State held at `P-draft`.
- 2026-06-01 — Planning synthesized from both independent positions and both rebuttal rounds (including the operator-requested rebuttal-of-rebuttal). Both forks resolved with no user fork: Fork A → stable `## Review Addendum` container with `### Review - Claude` / `### Review - Codex` owned subsections; Fork B → direct two-tree skill-text edit. Folded in the converged refinements: all-subsection read aggregation (mandatory until verified-and-checked, no "superseded"), implementer verified-checkbox write exception, explicit `D-merge` guard, and fresh-read extended to the within-subsection two-writer reconcile. `## Decision Framing` replaced by finalized `## Decision`. State held at `P-synth` pending operator approval to begin implementation planning.
- 2026-06-01 — Operator approved the planning decision. Advanced `P-synth -> I-draft` through `writeIssuePhase`; implementation planning is next.
