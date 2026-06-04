# Position

The seed correctly identifies two benign divergence cases that `merge-issue` hard-stops, and its two primary recommendations are sound. My independent read of the live surfaces changes one thing materially: **recommendation 3 (the "upstream authoring" fix) is built on a misframe and should be dropped, not merely downgraded.** The branch carrying its own `issues/open/<slug>/` `plan.md` delta is not a defect — it is the documented, intended behavior of the implementation root, which is "used for code and artifact edits" (`.claude/docs/llm-context.md`). The only file that is truly control-root-only is `state.yaml`, and `issues/.scripts/lifecycle.ts` already isolates it correctly (its self-test proves a worktree `transition` leaves the worktree copy untouched and writes only the control root). So the real defect is entirely in the merge path: NORMALIZE aborts on disjoint commits it should re-baseline past, and `issues/.scripts/merge-branch.ts` refuses an artifact delta it should reconcile to the control root.

Reframed that way, the fix is two changes plus their acceptance surface, and no skill-rewiring:

1. NORMALIZE learns the disjoint-commit re-baseline (a prose change mirroring the existing dirt rule).
2. `merge-branch.ts` reconciles the issue's own folder delta to the control root instead of throwing.

This is the lowest-net-complexity path: it extends the existing tolerance philosophy rather than adding a parallel upstream-authoring code path that would fight the worktree-isolation model.

# Recommended Direction

**1. NORMALIZE: re-baseline on disjoint `main` movement; stop only on overlap.** Replace the unconditional "record `git rev-parse main` at entry and abort if it changed by merge start" clause with the same predicate the dirt path uses: when `main` moved, diff the new commits' paths against the full run write set; if disjoint, rebase the worktree branch onto the new `main` and continue; if overlapping, stop and name the offending path (`~/.claude/skills/merge-issue/SKILL.md`). Be precise that the *stop condition* converges with the dirt rule but the *proceed-remedy* differs: disjoint dirt is left untouched and proceeded past, while disjoint commits are re-baselined onto. Re-read `main` after each rebase and converge on a stable rev before MERGE, with a bounded number of attempts rather than an open loop.

**2. `merge-branch.ts`: reconcile the issue's own folder delta to the control root.** At the throw site in `runMerge()`, replace the "unauthorized lifecycle deltas" `MergeError` with a reconcile of the issue's own `issues/open/<slug>/**` branch paths to the control-root (`main`) version before merging (`issues/.scripts/merge-branch.ts`). Because FINALIZE removes `issues/open/<slug>/` regardless (`~/.claude/skills/merge-issue/SKILL.md`), the cleanest safe operation is to take the control-root side of those paths — equivalently, drop the branch's own-folder changes from the merge — which satisfies "the worktree snapshot must never win" by construction (`.claude/docs/llm-context.md`). Keep the guard's deterministic mechanics in the helper (it already owns `branchExists`, ancestry detection, and conflict classification); do not move this into LLM prose.

**3. Scope the relaxation to the issue's own folder.** Reconcile only `issues/open/<slug>/**`. A branch that edited a *different* issue's folder (`issues/open/<other>/**`) is not a benign self-snapshot; keep a hard stop there (or reconcile-to-control-root-and-log), because that signals genuine cross-issue contamination, not the routine worktree-artifact case.

**4. Drop recommendation 3; sharpen the doc instead.** Do not rewire `implement-issue`/`check-issue` to author `plan.md` on the control root — that breaks the worktree-isolation contract those skills depend on (`~/.claude/skills/implement-issue/SKILL.md`). Instead make the one true boundary explicit in `.claude/docs/llm-context.md`: `state.yaml` is the control-root-only lifecycle-state file; `plan.md`/`claude.md`/`codex.md` are worktree-editable issue artifacts that the merge path absorbs. This removes the ambiguity that lets the guard over-claim.

**5. Coverage-gate the new behavior.** Add fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/` and matching `KNOWN_COVERAGE` tokens in `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, mirroring how `normalize:foreign-tolerated` / `normalize:overlap-stop` are gated, and flip the `merge-branch.ts --self-test` blocked case from "asserts throw" to "asserts reconcile-and-merge."

# Risks

- **Re-baseline non-convergence.** If `main` advances faster than the rebase completes, an open re-baseline loop could spin. Mitigation: bound the attempts and stop-with-report on non-convergence, treating it like a rebase failure rather than looping forever (`~/.claude/skills/merge-issue/SKILL.md`).
- **Reconcile silently masking a real cross-issue edit.** If the relaxation is not scoped to `issues/open/<slug>/**`, a branch that touched another issue's lifecycle state would be silently absorbed. Mitigation: scope to the own-folder subtree and keep foreign-folder deltas loud (Recommended Direction 3).
- **Coverage regex drift.** The recipe-coverage gate matches regexes over `SKILL.md` prose; a reworded NORMALIZE clause that no longer matches `normalize:overlap-stop` would silently drop existing coverage. Mitigation: re-run `check-merge-recipe-coverage.ts` self-test + fixture-dir after the prose change and assert the *existing* tokens still match (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).
- **Guard rename scope creep.** Repurposing `branchLifecycleDeltas()` from "block all" to "reconcile own-folder" touches a guard whose name implies lifecycle state. Keep the diff minimal and rename/comment the function to match its new, narrower meaning so future readers do not re-broaden it.

# Simpler Alternative

If the phase wants the absolute minimum surface: implement only the `merge-branch.ts` reconcile and the NORMALIZE re-baseline, skip any `llm-context.md` wording change, and rely on the new fixtures to document the contract by example. The doc clarification (Recommended Direction 4) is the cheapest possible nicety but not strictly required for the acceptance criteria — the two code/prose fixes plus coverage gating already satisfy every acceptance bullet in `plan.md`. I would still keep the doc sentence because the artifact-vs-lifecycle ambiguity is exactly what let the guard over-claim in the first place, but it is the first thing to cut under time pressure.

# Checklist

- [ ] NORMALIZE clause reworked: disjoint-commit re-baseline + overlap-stop, run-write-set predicate reused, bounded convergence (`~/.claude/skills/merge-issue/SKILL.md`).
- [ ] `merge-branch.ts` `runMerge()` reconciles `issues/open/<slug>/**` to control root instead of throwing; foreign-folder deltas still stop; `--self-test` flipped to reconcile-and-merge (`issues/.scripts/merge-branch.ts`).
- [ ] New fixtures + `KNOWN_COVERAGE` tokens added; existing `normalize:*` tokens re-verified as still matching after the prose rewrite (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).
- [ ] Fork 3 recorded as resolved to "reframe" (drop upstream rewire); optional one-sentence `llm-context.md` boundary clarification (`.claude/docs/llm-context.md`).
- [ ] Regression: foreign-dirt tolerance, file-class conflict handling, and FINALIZE removal unchanged; `hooks:typecheck` clean.

## Rebuttal Addendum

Pending — to be written after Codex's independent position exists, answering Codex's independent position only.

## Addendum Log

- 2026-06-04 — Initial independent planning position. Grounded against live `merge-issue` SKILL.md, `merge-branch.ts`, `lifecycle.ts`, `implement-issue` SKILL.md, `llm-context.md`, the foreign-dirt fixture, and the recipe-coverage gate. Took the substantive stance that recommendation 3 is a misframe (only `state.yaml` is control-root-only) and should be dropped in favor of a doc-boundary clarification.
