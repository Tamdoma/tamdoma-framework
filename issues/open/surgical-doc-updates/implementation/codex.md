# Position

Codex supports the synthesized planning decision, with one implementation caveat: `implementation/plan.md` is still a placeholder scaffold, so the implementation synthesis must rewrite that brief from `planning/plan.md` before execution is handed to `implement-issue`. The lifecycle state is already `I-draft`, which means implementation consulting is open, but the execution contract is not yet runnable as written.

The implementation should stay prose-only and touch exactly two live files: `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`. The current live copies are byte-identical by SHA256 before this pass, and both copies place `### Documentation and Index Maintenance` at lines 106-110 with only the existing audit/update trigger wording there, making that section the smallest correct insertion point for the doctrine. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`

The doctrine belongs under `### Documentation and Index Maintenance`, not in scripts or fixtures. `package.json` wires `docs:check-merge-recipe-coverage` to run the recipe checker once against `~/.claude/skills/merge-issue/SKILL.md` and once against `~/.codex/skills/merge-issue/SKILL.md`, while `.claude/workflow/scripts/check-merge-recipe-coverage.ts` verifies fixture `## Operator Actions` tokens and named edge-case recipes rather than arbitrary prose under the documentation-maintenance section. `package.json`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

# Recommended Direction

Implement the planning decision with the lowest net complexity path:

1. Rewrite `implementation/plan.md` during synthesis so it becomes an execution brief instead of a placeholder. The brief should inherit the planning decision, declare the two global skill files as the only edit targets, and keep scripts, fixtures, lifecycle gates, and the `portable-merge-helpers` issue out of scope.
2. Edit `~/.claude/skills/merge-issue/SKILL.md` first, under `### Documentation and Index Maintenance`, immediately after the existing "when to update" paragraph or as a replacement/extension of that paragraph if the prose reads cleaner.
3. Add one compact required-language doctrine: post-merge documentation updates must make the smallest edit that records the new current truth; integrate the change into the existing relevant passage; delete or rewrite stale or contradicted text in the same edit; and never leave new content beside old content it contradicts.
4. Apply the identical resulting text to `~/.codex/skills/merge-issue/SKILL.md`.
5. Verify cross-copy identity with an unconditional post-edit whole-file comparison or SHA256 pair. The current pre-edit hashes match, so a whole-file identity check is proportionate and stronger than a fragment check; if drift appears during implementation, compare the doctrine hunk directly, report unrelated drift, and keep the fix scoped to this doctrine.
6. Run `bun run docs:check-merge-recipe-coverage` as the regression guard. This confirms existing merge recipes still pass for both skill copies, not that the new doctrine exists. `package.json`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

# Risks

- The largest execution risk is accidentally turning a surgical prose change into a script or fixture change. The planning decision explicitly excludes checker, fixture, lifecycle, trigger, and helper-script edits, and the live checker confirms the coverage gate is recipe-token driven rather than doctrine-prose driven. `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- The second risk is duplicating the doctrine into multiple skill sections. `merge-issue` already routes post-merge docs work through `FINALIZE`, `Automatic Actions`, and the dedicated `Documentation and Index Maintenance` reference section; adding a second full doctrine elsewhere would create the same stale-parallel-prose shape this issue is meant to prevent. `~/.claude/skills/merge-issue/SKILL.md`
- The third risk is over-trusting the coverage gate. `docs:check-merge-recipe-coverage` should stay green, but byte identity between the two global skill copies is the presence/alignment proof for this issue. `package.json`
- The final risk is executing from the current implementation brief before synthesis. Because `implementation/plan.md` still says "Pending planning approval" in its scope, deliverables, risks, execution structure, checklist, and rollout sections, it is not yet an execution-grade contract.

# Simpler Alternative

The only simpler alternative would be to add a single sentence to the existing documentation-maintenance paragraph and stop. I do not recommend that for execution because the planning phase already found that a principle-only statement would preserve the ambiguity: a merge runner could still append new prose without deleting stale prose and claim the rule was followed.

The selected implementation is still small: one compact doctrine in one section, copied identically into two files, with one identity check and one existing regression command.

# Checklist

- [ ] During implementation synthesis, replace the placeholder `implementation/plan.md` sections with the planning decision's concrete execution contract.
- [ ] Confirm no active issue worktree exists before editing the global skill copies.
- [ ] Re-read `~/.claude/skills/merge-issue/SKILL.md` around `### Documentation and Index Maintenance`.
- [ ] Re-read `~/.codex/skills/merge-issue/SKILL.md` around the same section.
- [ ] Edit only `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`.
- [ ] Keep the doctrine under `### Documentation and Index Maintenance`.
- [ ] Preserve the existing row-key union rule in the merge conflict section.
- [ ] Preserve the existing separate `docs: update documentation after merge of <slug>` commit convention.
- [ ] Do not edit `.claude/workflow/scripts/check-merge-recipe-coverage.ts`.
- [ ] Do not edit `.claude/workflow/fixtures/tamdoma-merge-issue/`.
- [ ] Do not edit `package.json`.
- [ ] Run a post-edit whole-file diff or SHA256 comparison between the two global `merge-issue/SKILL.md` copies.
- [ ] If the whole-file comparison finds unrelated pre-existing drift, compare the doctrine hunk directly, report the unrelated drift, and avoid widening the issue.
- [ ] Run `bun run docs:check-merge-recipe-coverage`.
- [ ] Record verification results in the implementation completion notes.

## Rebuttal Addendum

Claude's implementation position is directionally correct and improves the execution brief in three useful ways. First, it pins the insertion point to the paragraph after the post-merge when-to-update rule and before `### Stale Managed Cleanup`, which matches the live section shape in both global copies. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md` Second, its proposed doctrine is compact enough to satisfy the planning decision without becoming a second procedure. Third, it correctly treats a pre-edit hash match as a useful precondition for relying on a post-edit whole-file hash as the identity proof.

I would fold Claude's precision into synthesis with two small corrections.

The execution contract should not require a specific editor mechanism such as a single named Edit tool operation. What matters is the invariant: apply byte-identical doctrine text to both global copies, then prove the resulting files match. The implementer may use whatever repository-appropriate edit mechanism is available, as long as it preserves scope, avoids incidental normalization, and the post-edit identity check is clean.

The final doctrine should also avoid implying that row-structured index behavior is being rewritten. Claude's closing sentence is right to fence off the row-key union rule, and synthesis should preserve that fence. The live merge skill already owns row-key conflict behavior separately under `SHARED-REGISTRY`, while this issue is about how the post-merge documentation/index maintenance edit is authored. `~/.claude/skills/merge-issue/SKILL.md`

Codex's earlier caveat still matters: `implementation/plan.md` is not yet runnable because its execution sections are placeholders. Synthesis should rewrite it into a concrete execution brief before the issue can advance, and that brief should include Claude's exact landing site, the pre-edit and post-edit hash checks, the coverage command, the no-script/no-fixture boundary, and the instruction to hard-stop on post-edit identity mismatch rather than treating it as a warning. `package.json`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

## Addendum Log

- Placeholder scaffold created during issue creation; awaiting planning approval and the implementation phase.
- Added Codex's independent implementation position after the issue entered `I-draft`, grounded in the synthesized planning decision and the live `merge-issue` skill plus coverage-gate surfaces.
- Added Codex's implementation rebuttal against Claude's independent implementation position, accepting Claude's insertion-point and hash-check refinements while keeping the execution contract tool-agnostic.
