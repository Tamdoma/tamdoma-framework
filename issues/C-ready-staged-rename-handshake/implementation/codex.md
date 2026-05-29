# Position

Codex's independent implementation position is: do not execute from the current implementation scaffold as-is. The planning synthesis is decisive, but `implementation/plan.md` still says its scope, deliverables, risks, ordered execution structure, and done criteria are pending. The implementation phase should first synthesize that scaffold into an execution-grade plan, then implement the two-sided handshake exactly as D1-D6 specify.

The actual repair should remain narrow. `check-issue` owns making the terminal `D-merge` state real on the worktree branch, while `merge-issue` owns reconciling the primary-checkout staged rename that the worktree branch cannot commit. That split matches the framework lifecycle shape where issue roots are mutable workflow state under `issues/`, while deterministic verification belongs in framework scripts and hook tests rather than in issue artifacts (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`).

The implementation should treat the four merge/check skill pairs as live global user-skill surfaces, not repo-native `.claude/skills/` sources. The repo-owned guard work belongs in `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `.claude/workflow/fixtures/tamdoma-merge-issue/`, and `.claude/hooks/tests/test-merge-docs-scripts.ts`, which are the indexed workflow/test surfaces for this contract (`.claude/docs/reference-index.md`, `.claude/docs/validation.md`).

# Recommended Direction

1. Rewrite `implementation/plan.md` before execution so it no longer says `Pending`. Carry forward the planning synthesis decisions verbatim enough to bind implementers: clause placement, primary-checkout scope, pure-rename predicate, evidence-preserving STOP remedy, terminal-only `D-merge` commit, guard token, fixture, negative test, and parity/no-new-drift verification.

2. Snapshot all eight live skill files before editing with path, byte length, and SHA-256. This is necessary because the merge/check skill files live outside repo version control, and the planning synthesis explicitly made byte-pair/no-new-drift verification part of acceptance.

3. Patch merge NORMALIZE in all four merge copies immediately after the existing same-slug duplicate/staged-rename precondition and before `auto-commit-if-dirty.ts`. The auto-resolve branch should fire only for one `issues/`-scoped same-slug pure rename from any non-`D-merge` lifecycle prefix to `D-merge-<slug>` with no content delta. Its action should be scoped `git restore --source=HEAD -- <that slug's prefixed paths>` in the primary checkout only.

4. Keep the STOP branch separate from auto-resolve. Any content delta, different slug, or multiple slugs should STOP and print a scoped, non-interactive `git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>` remedy for the operator to run. The implementation must not auto-stash and must not use `restore` in this branch.

5. Patch check review-state transition prose in all four check copies so only `C-ready/C-fix -> D-merge` commits the issue-root rename on the worktree branch. Intermediate review-state renames remain staged active workflow state. The Duplicate-State Guard stays intact.

6. Add `normalize:staged-rename-reconcile` to `KNOWN_COVERAGE` with conjunctive predicates strict enough that generic `staged rename` language fails. The fixture should reference the token in the `covered_by` column, and `test-merge-docs-scripts.ts` should add both a pass case and a fail case using inline skill strings. That matches the existing recipe-coverage pattern and the framework's skill-specific verification layer (`.claude/docs/validation.md`).

7. Verify in layers: targeted recipe-coverage test, `bun run hooks:typecheck`, `bun run hooks:verify`, post-edit hashes for all eight skill copies, merge runtime-pair equality, and check-copy no-new-drift evidence. Do not require all four check copies to become byte-identical, because the inherited planning synthesis already proved that is false before this issue.

# Risks

- The biggest implementation risk is widening the merge auto-resolve predicate. A broad "staged rename" match would turn a safety stop into silent data loss. Keep every predicate conjunct explicit: one slug, same slug, pure rename, source not `D-merge`, destination exactly `D-merge-<slug>`, no content delta.
- The second risk is accidentally treating the primary checkout and active worktree as symmetrical. They are not. The worktree branch can receive the terminal `D-merge` commit; the primary checkout on `main` needs merge-time reconciliation.
- The third risk is introducing new cross-copy drift while preserving old drift. The safest check strategy is to record pre/post hashes and compare only the intended text addition across the four check copies, not to normalize unrelated reviewer-identity blocks.
- The fourth risk is weak guard wording. If the coverage token only checks for "staged rename", the verification layer will bless the exact generic prose this issue is meant to reject.

# Simpler Alternative

The only simpler alternative is to update `implementation/plan.md` first and defer live skill edits to a later implementation run. That is acceptable if the operator wants a stricter phase boundary, because the current execution brief is still a scaffold. It does not solve the bug by itself.

The rejected simpler alternative is a one-sided fix in either `check-issue` or `merge-issue` alone. The planning synthesis already proved that `check-issue` cannot commit the primary checkout's staged rename from the worktree branch, while `merge-issue` alone cannot make the worktree branch self-describing and ahead of `main`.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to executable brief before any code edits.
- [ ] Capture pre-edit `{path, bytes, sha256}` for the eight live skill files.
- [ ] Patch all four merge skill copies with the NORMALIZE pure-rename reconcile branch and evidence-preserving STOP branch.
- [ ] Patch all four check skill copies with terminal-only `D-merge` commit wording.
- [ ] Preserve pre-existing check-copy reviewer-identity drift; introduce no new drift.
- [ ] Add the `normalize:staged-rename-reconcile` coverage token.
- [ ] Add the staged-rename handshake fixture transcript.
- [ ] Add inline pass/fail guard tests to `test-merge-docs-scripts.ts`.
- [ ] Run targeted guard verification plus `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Capture post-edit hashes and prove the revised parity/no-new-drift criteria.

## Rebuttal Addendum

Claude's independent implementation position is largely right, and synthesis should adopt its live-surface details. The package script confirms that `docs:check-merge-recipe-coverage` reads the live `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md` overlay files, so the overlay NORMALIZE clause, `KNOWN_COVERAGE` token, and new fixture have to land as one verification unit. That is not extra process; it is a direct consequence of the framework's deterministic verification layer (`.claude/docs/validation.md`).

I also agree with Claude's two placement refinements. The NORMALIZE anchor is shared by the merge copies, and the existing foreign-dirty STOP sentence already supplies the correct "emit a scoped stash command, never auto-stash" shape. The check-side insertion should use the review-state rename area or the reflect-state bullets, because those are the drift-free zones before the codex-only reviewer-identity block. That best satisfies the planning decision's "identical addition, no new drift" criterion while leaving the existing Duplicate-State Guard intact.

The one correction I would make is to Claude's proposed final parity proof. "Assert `diff claude codex` is byte-identical to the pre-edit diff exactly" is too brittle if the identical check-side insertion lands before the existing codex-only drift: unified diff hunk coordinates and surrounding context can move even when the only semantic pairwise difference is unchanged. The safer execution-grade acceptance check is: capture the pre-edit check-pair diff, apply the identical (B) clause to both sides, then prove the post-edit pairwise differences contain only the same pre-existing reviewer-identity/trailing-space drift plus no unequal copy of the new (B) text. A normalized diff comparison or explicit hunk-content comparison is better than raw diff-byte equality.

I still hold the phase-boundary objection from my independent position. Claude treats the planning synthesis as the execution contract, but `implementation/plan.md` is still a scaffold with pending scope, deliverables, risks, ordered execution, regression checklist, and done means. The `consult-issue` file model makes `implementation/plan.md` the execution plan, so implementation synthesis should first rewrite it to carry Claude's ordered workstreams and the corrected parity proof before any live out-of-VC skill edits begin (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

For synthesis, I would merge the positions this way: keep Codex's "rewrite the implementation plan first" gate; adopt Claude's Step 0 through Step 6 workstream order; adopt the atomic landing warning for overlay edit + token + fixture; reuse the existing inline test scaffold; and replace raw diff-byte equality with no-new-drift evidence that is robust to line-number movement.

## Addendum Log

- 2026-05-29 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live merge/check/guard surfaces without reading `implementation/claude.md`.
- 2026-05-29 - Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
