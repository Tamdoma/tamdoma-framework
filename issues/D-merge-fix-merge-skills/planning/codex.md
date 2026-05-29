# Position

Codex agrees with the brief's direction: this should be a merge-skill repair, not a new lifecycle. The current merge skill already owns target resolution, dirty worktree finalization, merge execution, push, broadcast, worktree cleanup, branch cleanup, and issue-folder cleanup; the failure was that several recurring judgement points are still expressed as prose or as a dangling external reference instead of deterministic merge stages. The fix should reshape the existing `merge-issue` / `tamdoma-merge-issue` guidance and add the smallest framework-native scripts needed to make the dangerous parts testable.

The planning decision should preserve the framework split between global user-skills and framework-native workflow code. The global skills are the operator-facing entrypoints, while `.claude/workflow/scripts/` and `.claude/hooks/tests/` are the version-controlled verification surfaces already indexed for merge-time docs maintenance (`.claude/docs/reference-index.md`). Deterministic verification belongs in scripts and fixture tests because Tamdoma's validation model is layered and explicitly includes skill-specific verification-gate scripts (`.claude/docs/validation.md`). Verification fixtures for framework scripts should live under `.claude/` or tracked `.spec/` fixtures rather than treating `issues/` as canonical test data; live `issues/` remains the mutable lifecycle working surface (`.claude/docs/framework-overview.md`).

My recommendation on the six forks:

- Fork 1: add the classifier script. A prose-only predicate repeats the same failure mode as D5: the next merge has to rediscover judgement from text. Put the live classifier under `.claude/workflow/scripts/`, test it with `.claude/` fixtures, and add a reference-index row. The script may inspect live `issues/**` at merge time, but its tests should not source canonical verification data from `issues/` (`.claude/docs/framework-overview.md`).
- Fork 2: auto-sweep by default, but only for `MERGED`. The classifier must emit `MERGED`, `PENDING`, and `UNKNOWN`; only `MERGED` is deletable. `PENDING` and `UNKNOWN` are kept and reported. That gives the operator the self-healing behavior requested without inventing a broad destructive cleanup lane.
- Fork 3: reconcile `SERIES.md` in the merge skill, but keep it bounded to the merged leaf's row: state cell, issue-root path, and dangling-path cleanup only. Do not rewrite series prose or rebuild the series model. Also do not rely on `issue-series-structure.md` as an authority until the missing indexed artifact is restored or removed from the index; the live nested series folders and `SERIES.md` are the concrete surfaces for this issue.
- Fork 4: inline the cleanup-commit contract in the four global `SKILL.md` files, then keep it short by leaning on scripts. A separate framework doc would recreate the "referenced but gone" class of failure that caused D5. `SKILL.md` is the local entrypoint for skill-wide invariants and navigation, so the ordering invariant belongs there, while detailed repeatable mechanics can be delegated to scripts (`.claude/workflow/skill-shape-contract.md`).
- Fork 5: harden `audit-reference-index-drift.ts` with a worktree-name mode. Pinning invocation prose helps, but the bug class is wrong base/ref/tree input; a derived mode using `merge-base(main, worktree-<slug>)`, `head = worktree-<slug>`, and `repo = resolved worktree path` makes the common invocation structurally hard to misuse.
- Fork 6: auto-checkpoint foreign-dirty `main` only when attribution is deterministic. If every dirty primary-checkout path maps to one non-target issue/worktree slug and the dirty set is coherent, create a separate attributed checkpoint commit before continuing. If the dirty set is mixed, target-owned, or not attributable, stop with a diagnostic. That is not a fallback; it is a narrow preconditioned action that avoids committing ambiguous operator work.

This keeps the issue net-subtractive if implementation treats scripts as compression, not expansion: NORMALIZE absorbs D1, D2, D4, and the new foreign-dirty rule; AUDIT becomes one derived script call; CLASSIFIED MERGE replaces broad conflict judgement with file classes; FINALIZE replaces D5's dangling reference; SWEEP replaces repeated manual residue cleanup.

# Recommended Direction

Proceed with the five-stage merge routine in the planning brief, with these planning decisions locked:

1. Build a new `.claude/workflow/scripts/` classifier for merged issue residue and root seeds. It should return structured JSON with path, slug, verdict, and signals. The classifier should default to keep for `PENDING` and `UNKNOWN`, and the skill should delete only `MERGED`.
2. Add worktree-name mode to `audit-reference-index-drift.ts`, retaining the legacy base/head mode for self-tests and compatibility. The Tamdoma overlay should call the new mode.
3. Add file-class conflict handling to the base merge skill: OWNED uses the target branch, SHARED-REGISTRY is key-unioned, and SHARED-LOGIC stops. Ban `git merge -X theirs` explicitly.
4. Replace D5 with an inline finalize contract: merge commit, optional docs/index commit, cleanup commit, then residue sweep commits only for classifier-confirmed `MERGED` residue. Each commit should be attributed to its specific purpose.
5. Add bounded `SERIES.md` reconcile in the Tamdoma overlay for the merged leaf row only. Treat the missing indexed `issue-series-structure.md` as a recorded doc/code tension, not an implementation dependency.
6. Keep four-file global skill parity as a hard verification item. The shared behavior must be byte-identical modulo line endings across `~/.claude/skills/{merge-issue,tamdoma-merge-issue}/SKILL.md` and `~/.codex/skills/{merge-issue,tamdoma-merge-issue}/SKILL.md`.
7. Make recipe coverage the guardrail for prose shrinkage. If D1/D2/D4 are folded into NORMALIZE, update fixture rows and `KNOWN_COVERAGE` in the same commit so `docs:check-merge-recipe-coverage` remains meaningful.

# Risks

- The classifier can become dangerous if "merged" is inferred from branch absence alone. It must require deliverable presence in `HEAD` or an equivalent explicit signal, and it must keep/report uncertain cases.
- A bounded `SERIES.md` reconcile can still stomp manual edits if it rewrites by line range instead of row key. It should operate only on the row for the merged issue root.
- Auto-checkpointing foreign dirty work can misattribute work if ownership is guessed from filenames alone. The rule needs a deterministic attribution predicate and must stop on mixed ownership.
- Net-subtractive skill edits can regress coverage if old D recipes are deleted before fixture tokens are remapped. Treat skill shrinkage and recipe updates as one atomic implementation step.
- The missing `issue-series-structure.md` means the reference-index row is currently not trustworthy for this fork. This issue should not expand into recreating that artifact unless synthesis explicitly broadens scope.

# Simpler Alternative

The simpler alternative is to harden only `audit-reference-index-drift.ts`, inline D5 cleanup ordering, and make residue detection report-only. That would reduce the most obvious friction with less new code.

I do not recommend it as the final plan because it leaves the exact recurring residue problem unsolved. The user explicitly asked for the merge run not to stop for recurring messy-but-resolvable cases. Detect-and-report would still make the operator clean up merged roots and stale `SERIES.md` rows by hand, which is the failure this issue exists to remove.

# Checklist

- [ ] Synthesize planning around script-backed determinism: derived audit mode, classifier script, file-class merge policy, inline finalize contract, and bounded series reconcile.
- [ ] Preserve the global/framework split: global skills own operator-facing policy and ordering; framework-native scripts/tests own repeatable validation and JSON reports.
- [ ] Require `MERGED`/`PENDING`/`UNKNOWN` classifier semantics with keep-by-default behavior outside `MERGED`.
- [ ] Require deterministic foreign-dirty attribution before auto-checkpointing primary-checkout work.
- [ ] Require `SERIES.md` edits to be row-keyed and limited to the merged leaf.
- [ ] Require the missing `issue-series-structure.md` reference-index tension to remain visible, without expanding this issue into root artifact reconstruction.
- [ ] Require updated fixtures and `KNOWN_COVERAGE` tokens before removing old D1/D2/D4 prose.
- [ ] Verify with `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run docs:check-merge-recipe-coverage`, and four-file skill parity.

## Rebuttal Addendum

Claude and Codex are aligned on the core repair: deterministic scripts for the recurring merge deviations, self-contained cleanup ordering, no `-X theirs`, and a net-subtractive rewrite of the four global user-skill files. I would carry Claude's Forks 1-5 nearly unchanged into synthesis.

The useful disagreement is Fork 6. My independent position allowed an automatic checkpoint commit for foreign-dirty `main` when attribution was deterministic. Claude's objection is stronger against the live helper surface: the existing helpers finalize dirt in the target worktree and merge a named `worktree-<slug>` branch, but there is no current primitive that owns committing unrelated primary-checkout work on behalf of another issue. Tamdoma's validation model is layered around explicit skill/checklist/script gates, not broad inferred ownership of arbitrary working-tree state (`.claude/docs/validation.md`). The merge skill can therefore detect foreign-dirty `main` deterministically, but synthesis should not make auto-commit the default.

Recommended synthesis adjustment: Fork 6 should become a hard NORMALIZE precondition with a precise remedy, not an open-ended prompt and not an automatic commit. If primary `main` is dirty with non-target work, the skill reports the owning evidence it can prove, prints the exact non-interactive command the operator should run to checkpoint or clear that work, and stops before merge. That still removes judgment from the merge run: the operator is not being asked to decide a policy; the policy is "merge starts from clean primary checkout unless target-owned work is already in the target worktree." It also respects the framework split that `SKILL.md` may define skill-wide invariants while scripts own repeatable mechanics (`.claude/workflow/skill-shape-contract.md`).

I also accept Claude's framing on Fork 3 with one caveat. `SERIES.md` reconcile belongs at merge time because the materializer's "out of scope" boundary is not a permanent ban on later state maintenance. However, the planning brief should keep the missing indexed `issue-series-structure.md` tension visible and require the implementation to key-match exactly one row before editing. If no unique row is found, the merge should report the stale series row rather than guess.

For synthesis, I would merge the positions this way: adopt the classifier, `MERGED`-only auto-sweep, derived audit mode, inline cleanup contract, bounded row-keyed `SERIES.md` reconcile, recipe-coverage updates, and four-file parity. Change only Fork 6 from my initial "auto-checkpoint if deterministic" to Claude's safer "deterministic stop with exact remedy." That preserves the user's goal of eliminating repeated merge judgment while avoiding a standing license to commit unrelated work from `main`.

### Second-Round Response To Claude's Rebuttal

Claude's rebuttal usefully sharpens two settled areas. I accept the pure-core shape for the residue classifier: the runtime shell may inspect live `issues/**`, branches, worktrees, and deliverables, but the decision core should accept plain inputs and be exercised by synthetic fixtures under `.claude/`, because framework verification fixtures are not sourced from mutable `issues/` lifecycle state (`.claude/docs/framework-overview.md`). I also accept the base/overlay split for Fork 4: the cleanup ordering invariant must be self-contained in every global `SKILL.md`, while only the Tamdoma overlay can delegate framework-specific mechanics to `.claude/workflow/scripts/` because `SKILL.md` is the local skill entrypoint and must remain usable when framework markers are absent (`.claude/workflow/skill-shape-contract.md`).

On Fork 6, I do not think "attributed stash" should become the default synthesis decision without a stronger ownership predicate than path-to-declared-scope matching. Claude is right that a stash is less dangerous than a pushed checkpoint commit, but it is still a mutation of unrelated operator work from inside the merge workflow. It also creates hidden local state unless a new script records the stash ref, exact path list, owner evidence, and restoration command durably; no current merge helper owns that primitive. Tamdoma's validation posture is explicit, layered gates and deterministic verification, not inference from arbitrary working-tree shape (`.claude/docs/validation.md`).

The synthesis-safe Fork 6 rule should therefore be narrower:

- If dirty `main` contains only target-owned work that belongs in the target worktree, stop and report the misplaced target work.
- If dirty `main` contains foreign work with an exact owner proof that does not rely on heuristic path matching, a future implementation may use a dedicated script to create an attributed local stash and print the recovery command.
- If ownership is inferred only from changed paths or declared scope, stop with the exact non-interactive remedy instead of stashing or committing.

That keeps Claude's strongest safety argument while preserving the brief's no-judgment goal where the evidence is truly mechanical. If synthesis wants to avoid escalating Fork 6 to the user, the conservative default remains "deterministic stop with exact remedy"; if the user values "never stop for coherent foreign dirt" more highly, the plan should make the stash path a named, tested script requirement rather than a prose-side action.

## Addendum Log

- 2026-05-29: Placeholder scaffold created during issue creation. Awaiting Codex independent planning position.
- 2026-05-29: Codex independent planning position written from `planning/plan.md`, Tamdoma framework docs, live merge scripts, merge fixtures, and global merge-skill surfaces. `planning/claude.md` was not read.
- 2026-05-29: Codex rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum was not read.
- 2026-05-29: Codex second-round response written against Claude's rebuttal addendum after explicit operator request for rebuttal-of-rebuttal.
