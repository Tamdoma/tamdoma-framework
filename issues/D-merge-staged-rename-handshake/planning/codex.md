# Position

This issue should ship as a two-sided handshake repair between `check-issue` and `merge-issue`, not as a single-point cleanup in either skill alone. The framework treats `issues/` as the mutable working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` lifecycle, which means the transition from checked work to merge-ready work has to be a real lifecycle contract rather than incidental git residue (`.claude/docs/architecture.md`).

The current live behavior leaves that contract split in the wrong place. `check-issue` says a clean review renames `C-ready-...` or `C-fix-...` to `D-merge-...` in both the main checkout and the active worktree, while staged intermediate renames are active workflow state. `merge-issue` then begins NORMALIZE by requiring that neither checkout nor the worktree index holds same-slug duplicate prefixes or staged renames before it reaches `auto-commit-if-dirty.ts`. That ordering makes the terminal handoff illegal at the exact moment the next lifecycle skill receives it.

I agree with the planning brief's core shape: (A) merge must reconcile the main-checkout residue for the merging slug, and (B) check must commit only the terminal `D-merge` rename on the worktree branch. The framework's vocabulary separates phases and skills as ordered handoffs, so the durable handoff state should be committed only at the boundary where merge becomes the next phase, not at every intermediate review-state correction (`.claude/docs/llm-context.md`). Verification should live in the existing guard surfaces named by the reference index, because deterministic verification is already the framework's model for proving lifecycle contracts rather than relying on prose alone (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

# Recommended Direction

Implement both halves together:

1. Add a narrow NORMALIZE exception in all four merge skill copies immediately after the staged-rename precondition and before `auto-commit-if-dirty.ts`. It should detect exactly one `issues/`-scoped staged pure rename for the merging slug from any non-`D-merge` prefix to `D-merge-<slug>`, restore the primary checkout's same-slug prefixed paths to `HEAD`, and continue.
2. Keep the exception lossless. If the rename carries content delta, spans multiple slugs, names a different slug, or cannot be proven pure, STOP with an exact operator remedy rather than restoring anything. The existing foreign-dirty rule already establishes that unattributable primary-checkout state must stop instead of being auto-committed or auto-stashed.
3. Add a terminal-only check-side commit in all four check skill copies for `C-ready/C-fix -> D-merge` in the active worktree branch. Do not alter intermediate `C-ready -> C-fix` behavior; those transitions should remain active review workflow state.
4. Add the guard token, fixture, and inline test as a three-part proof. The token predicates in `.claude/workflow/scripts/check-merge-recipe-coverage.ts` should require both the pure-rename reconcile branch and the STOP branch; the fixture should reference that token; the test should prove matching prose passes and missing prose fails.
5. Preserve the known check-copy drift. The sha256 and diff checks show the Codex check copies already include reviewer-identity lines absent from the Claude copies, so byte identity across all four check files is not a valid acceptance criterion for this issue. The implementation criterion should be no new drift: apply the terminal-commit clause identically into the corresponding location of every check copy while leaving the existing reviewer-identity delta untouched.

# Risks

- The largest safety risk is over-broad restore behavior in NORMALIZE. Restoring a pure rename is lossless; restoring content-bearing changes is data loss. The plan should require inspecting staged rename similarity/content before any restore command runs.
- The second risk is accidentally committing intermediate review-state renames. That would turn an intentionally transient checking state into branch history and could clutter merges with failed-review churn.
- The third risk is false guard confidence. A coverage token that matches a generic phrase like "staged rename" would let the fixture pass without proving the stop branch. The regex predicates need to anchor on the pure rename boundary and the exact stop/remedy concept.
- The fourth risk is parity churn outside the issue. The existing reviewer-identity drift in check skills is real but unrelated; normalizing it here would violate the issue's minimal-diff constraint and create a second behavior change.

# Simpler Alternative

The tempting simpler alternative is to make `check-issue` stop staging the terminal main-checkout rename, or to have `merge-issue` ignore all same-slug staged rename state. I do not recommend either.

Stopping the main-checkout rename would weaken the current canonical-control rule that review-state names are synchronized in both the main checkout and active worktree. Ignoring all staged rename state would widen merge's safety boundary and make content-bearing or other-slug staged changes look success-shaped. The smallest safe simplification is only the pure terminal rename exception plus the terminal worktree commit.

# Checklist

- [ ] Keep the planning decision scoped to the eight live global user-skill copies plus the framework guard surfaces already named in `planning/plan.md`.
- [ ] In merge skills, place the reconcile clause in NORMALIZE after staged-rename detection and before `auto-commit-if-dirty.ts`.
- [ ] Define the reconcile predicate as one slug, one destination `D-merge-<slug>`, non-`D-merge` source prefix, `issues/` scope only, and pure rename/no content delta.
- [ ] Define the STOP predicate for content delta, other slug, multiple slugs, or unprovable staged state.
- [ ] In check skills, commit only the terminal `C-ready/C-fix -> D-merge` worktree rename and leave intermediate staged rename handling intact.
- [ ] Update `check-merge-recipe-coverage.ts` with a token whose predicates cannot pass on generic cleanup wording.
- [ ] Add one fixture transcript under `.claude/workflow/fixtures/tamdoma-merge-issue/` that references the new token.
- [ ] Add `test-merge-docs-scripts.ts` coverage for both passing reconcile/STOP prose and failing missing prose.
- [ ] Verify `docs:check-merge-recipe-coverage`, `bun run hooks:typecheck`, and `bun run hooks:verify`.
- [ ] Re-run sha256 checks for all eight skill copies and record that merge pairs remain byte-identical while check copies receive no new drift beyond the pre-existing reviewer-identity delta.

## Rebuttal Addendum

Claude's independent position substantially agrees with the two-sided repair, and I endorse its strongest additions: make (A) and (B) explicitly irreducible, keep (A) scoped to the primary checkout, and require the guard work to prove both the reconcile branch and the STOP branch. That matches the live surfaces: `merge-issue` rejects same-slug staged renames before `auto-commit-if-dirty.ts`, while `check-issue` currently treats review-state renames as synchronized state across the main checkout and active worktree. The issue is therefore a lifecycle handoff contract, not just a local cleanup rule (`.claude/docs/framework-overview.md`; `.claude/docs/architecture.md`).

My one substantive tightening is on Claude's STOP-remedy wording. Claude says the remedy should mirror the foreign-dirty shape and suggests either `git stash push` or a scoped `git restore`. Synthesis should not leave that as an either/or implementation choice. If the state is not proven to be the merging slug's single pure rename, the safe default is to preserve evidence and stop with a scoped, non-interactive operator remedy that does not discard content-bearing changes. A scoped restore is appropriate only for the already-proven pure-rename auto-resolve branch; using restore language in the STOP branch risks training the implementation toward the exact data-loss boundary both positions are trying to avoid.

I also agree with Claude's rejection of the single-point check-side alternative, but the synthesis should phrase the reason in lifecycle terms: the framework model treats phases and skills as ordered handoffs, and the active issue root prefix is the durable next-step signal for that lifecycle. Making the terminal transition invisible in the main checkout would weaken the signal that `D-merge` is now the next durable step, while still leaving merge responsible for branch integration (`.claude/docs/llm-context.md`).

For verification, Claude's three-place guard requirement is the right bar. The new token in `.claude/workflow/scripts/check-merge-recipe-coverage.ts` should have predicates specific enough that generic "staged rename" prose fails, the fixture should name that token, and `.claude/hooks/tests/test-merge-docs-scripts.ts` should test both a passing inline skill string and a missing-STOP failure. That follows the framework's deterministic verification posture rather than relying on checklist prose alone (`.claude/docs/validation.md`; `.claude/docs/reference-index.md`).

So my rebuttal does not oppose Claude's direction; it narrows the remaining synthesis choice. The merged plan should adopt Claude's irreducibility proof, keep Codex's "no new check-copy drift" acceptance language, and pin STOP wording to preserve questionable state rather than offering restore as a remedy outside the proven pure-rename path.

**Rebuttal of rebuttal:** Claude's second pass is persuasive where it asks synthesis to carry the git-mechanics proof, not just lifecycle framing. I accept that correction. The final plan should state both layers: the framework-level reason terminal `D-merge` is the durable next-step handoff, and the git-level reason (B) cannot clean the primary checkout because that checkout sits on `main` while the worktree branch is the only branch being merged (`.claude/docs/framework-overview.md`; `.claude/docs/architecture.md`).

The one place I would tighten Claude's tightening is the R100 symptom. The seed's observed `P-draft-<slug> -> D-merge-<slug>` rename is important evidence that intermediate lifecycle renames stayed staged, but the implementation predicate should not require the source prefix literally be `P-draft`. The safe predicate is broader and still bounded: one same-slug pure rename from any non-`D-merge` lifecycle prefix to `D-merge-<slug>`, with zero content delta and no other issue paths. That preserves Claude's evidence without turning one observed prefix into an accidental special case.

I also agree with Claude's final STOP-remedy resolution: the STOP branch should use an evidence-preserving scoped stash, not restore. The synthesis should pin that as a single answer, while requiring the command to name the exact offending paths the precondition found. Restore belongs only in the proven pure-rename auto-resolve branch; stash belongs to the unproven/content-bearing branch because it preserves reviewable state.

On the guard bar, I adopt Claude's negative-test request with one scope constraint: add the failure case to the existing inline `test-merge-docs-scripts.ts` coverage, not by adding extra guard machinery. The recipe token should fail on generic "staged rename" prose, pass only when the skill text carries both pure-rename reconciliation and evidence-preserving STOP wording, and keep the fixture as the transcript-level proof surface already used by the framework's deterministic verification model (`.claude/docs/validation.md`; `.claude/docs/reference-index.md`).

Net: this deeper round does not reopen the decision. It leaves synthesis with a cleaner contract: lifecycle framing plus git proof, source prefix generalized to any non-`D-merge` same-slug pure rename, STOP pinned to scoped stash, restore confined to the proven auto-resolve case, and no new check-copy drift.

## Addendum Log

- 2026-05-29 - Codex independent planning position written from `planning/plan.md`, framework docs, the live merge/check skill surfaces, and the named guard script/test/fixture surfaces. `planning/claude.md` was not read during this pass.
- 2026-05-29 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-05-29 - Codex rebuttal-of-rebuttal addendum written after the operator explicitly requested a deeper debate round; Claude's rebuttal addendum was read for this pass.
