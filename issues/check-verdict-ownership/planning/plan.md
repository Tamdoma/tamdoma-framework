# Planning Brief

Issue root: `issues/check-verdict-ownership/`
Imported seed: `issues/check-verdict-ownership.md`

## User Intent Snapshot

- **Requested change:** Keep one canonical `implementation/plan.md`, but give each reviewer (Claude, Codex) its own check-verdict surface that no peer overwrites, plus the small companion rules that make one shared file safe for two writers.
- **Outcome sought:** When two agents review the same issue, both verdicts survive side by side, the recorded `state.yaml` phase is derived by a deterministic composition rule instead of last-writer-wins, and every writer re-reads the artifact fresh before writing so concurrent edits reconcile rather than clobber.
- **Why this matters now:** A live `check-issue` run had Claude's verdict overwrite Codex's in the single shared `## Review Addendum`, a "file modified since read" conflict forced a re-read, and the single phase was flipped last-writer-wins with no rule for the reviewers' disagreement. The defect lives in the `check-issue` contract itself and corrupts the authoritative phase.
- **Constraints and exclusions:** No new lifecycle state and no change to the eight phases or their transitions; no heavy file-locking; does not reduce review to a single agent; brief-resync (Status/barrier/anchor prose kept in sync with `state.yaml`) stays a separate fix; app-local remediation is out of scope. Fresh-read-before-write overlaps `stale-state-read` and should land in lockstep.
- **Decision trigger:** The phase is ready for synthesis once both consultants resolve the two open forks below (downstream reader-contract dependency; the init-issues re-bundle claim) and agree on the exact owned-section shape.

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
5. **Downstream readers depend on the literal heading.** `implement-issue` reads `## Review Addendum` as its repair-checklist source of truth (4 references), and `consult-issue` Attach Flow step 11 preserves `## Review Addendum` on brief rewrite. Renaming the section to per-reviewer `## ...` headings silently breaks those readers — they would look for `## Review Addendum`, find none, and treat the issue as having no addendum. The seed scopes the fix to `check-issue` only and does not name this dependency. → Decision Fork A.
6. **The init-issues re-bundle claim does not match the payload.** The seed says the change "re-bundles through the `init-issues` payload like other shared lifecycle changes." `refresh-init-issues-payload.ts` bundles only `.scripts/` files (`lifecycle.ts`, `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts`) — never skill `SKILL.md` text. A skill-text-only change is edited directly in both trees and never touches that payload. → Decision Fork B.

## Decision Framing

The seed's recommended direction (owned verdict sections + deterministic composition + fresh-read-before-write) is sound and operator-confirmed at the level of "single canonical file, owned per-reviewer surface." Two forks remain for the consultants to resolve before synthesis:

- **Fork A — Owned-section shape and downstream reader safety.** Should the owned surface be two top-level `## Review Addendum — Claude` / `## Review Addendum — Codex` headings (seed literal), which silently breaks the `implement-issue` and `consult-issue` readers and thus forces a coordinated multi-skill touch? Or should it be one stable `## Review Addendum` container with per-reviewer owned subsections (e.g. `### Review — Claude` / `### Review — Codex`), which preserves the heading the downstream readers already resolve and keeps the fix inside `check-issue`'s declared scope? Either way the composition rule reads every owned reviewer surface and `## Addendum Log` stays shared and append-only.
- **Fork B — init-issues re-bundle.** Confirm that a skill-text-only change is distributed by editing both `check-issue` trees directly and does not require an init-issues payload refresh, and correct the seed's "re-bundle through the payload" framing — unless the consultants find a real `.scripts/` change the composition rule needs.

## Detailed Checklist

### A. Owned verdict surfaces (`## Review Addendum Format`)

- [ ] Decide Fork A shape (two `##` sections vs. one `##` container with owned `###` subsections per reviewer).
- [ ] Define exactly one owned verdict surface per reviewer carrying: last review date, checked-by agent, checker LLM, addendum author, issue state, merge readiness, summary, and the `Fix Checklist` with sub-steps.
- [ ] State explicitly that each reviewer creates/refreshes only its own surface and never edits the peer's.
- [ ] Keep `## Addendum Log` shared and append-only, with reviewer-identity fields per entry preserved.
- [ ] Keep wording identical across both trees except the reviewer-identity lines (`Claude` vs `Codex`).

### B. Deterministic phase composition (`## Review Standard` step 6)

- [ ] State the rule: any reviewer surface with open required fixes ⇒ target `C-fix`; merge-ready (hold `C-ready`/`C-fix`, awaiting operator approval) only when every present reviewer surface is clean.
- [ ] Define "present reviewer surfaces" so a single-reviewer run composes against the surfaces that exist (resolve whether merge-ready requires both reviewers or only every present one).
- [ ] Keep the actual write routed through `writeIssuePhase` / `transitionSeriesLeaf` in both the main checkout and the active worktree copy.
- [ ] Preserve the existing rule that a normal review never advances to `D-merge`; the composition rule only chooses between `C-fix` and the merge-ready hold.
- [ ] Note that "stay in the same phase" is a no-write hold (the module writer rejects self-loops), so the composition rule writes only on a real transition.

### C. Fresh-read-before-write (`## Review Standard` step 7)

- [ ] Require a fresh read of the live `plan.md` and `state.yaml` immediately before writing the reviewer's own surface or the phase.
- [ ] On detecting a peer write since the reviewer started, reconcile against current content (recompute composition over the now-current surfaces) instead of overwriting.
- [ ] Cross-reference `stale-state-read`; mark the two to land in lockstep.

### D. Cross-tree + distribution

- [ ] Apply the identical edit to both `check-issue` trees (reviewer-identity lines excepted).
- [ ] Resolve Fork B: confirm skill-text distribution path; correct the seed's re-bundle wording if no `.scripts/` change exists.
- [ ] If Fork A picks the renaming shape, schedule the coordinated `implement-issue` reader update and `consult-issue` Attach Flow step 11 preservation update, and record that scope expansion explicitly.

### E. Verification

- [ ] Walkthrough fixture: two reviewers, divergent verdicts, both surfaces survive, phase lands on `C-fix` by composition, not write order.
- [ ] Confirm downstream readers (`implement-issue` repair-checklist read; `consult-issue` brief-rewrite preservation) still resolve the chosen surface shape.
- [ ] Confirm no illegal transition is produced (re-check the `C-ready`/`C-fix`/`D-merge` paths against `allowedTransitions`).

## Acceptance Criteria

- `check-issue` writes each reviewer's verdict to a per-reviewer owned surface; no review pass overwrites a peer's verdict.
- The skill states a deterministic phase-composition rule (any open required fix ⇒ `C-fix`; merge-ready only when every present reviewer surface is clean) and routes the resulting write through the module writer in both roots.
- The skill requires a fresh read of `plan.md` and `state.yaml` immediately before any verdict or phase write, with reconcile-not-clobber on concurrent change.
- The change is consistent across both `check-issue` trees (reviewer-identity lines excepted), and the distribution path (direct tree edit vs. init-issues payload) is stated correctly.
- A walkthrough shows two reviewers with different verdicts on one leaf, both verdicts surviving in their own surfaces, and the phase landing on `C-fix` by the composition rule rather than by write order.
- Downstream readers (`implement-issue`, `consult-issue`) still resolve the verdict surface, or any required coordinated edit to them is explicitly scoped and applied.

## Done Means

Both `check-issue` trees encode owned per-reviewer verdict surfaces, a deterministic phase-composition rule routed through the existing module writer, and a fresh-read-before-write guard; the chosen surface shape does not silently break `implement-issue` / `consult-issue` readers; the distribution path is stated correctly; and the walkthrough demonstrates two divergent verdicts coexisting with a composition-derived `C-fix`.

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
