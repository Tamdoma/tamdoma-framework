# Position

Codex recommends treating implementation as a narrow four-file text repair, not as a new merge audit mechanism. The planning synthesis already chose `(V-c, B-a)`: keep the Tamdoma variant's `## Anchor Capture Format`, make it delegate remediation to `## Documentation and Index Maintenance`, and reshape the maintenance section with bolded trigger clauses instead of new `###` lanes.

The current `implementation/plan.md` is still a placeholder, so execution should not start from that file yet. The implementation synthesis should first turn the synthesized planning decision into an execution-grade `implementation/plan.md`, then `implement-issue` can apply the actual edits. The framework treats `plan.md` as the canonical phase brief in this workflow, and skill text is the authority that agents execute when the orchestrator delegates through `Task`, not a runtime inheritance layer that reconciles copied global skill prose (`.claude/workflow/orchestrator.md`).

The target files are global skill copies, not framework-shipped `.claude/skills/` rows in this checkout. Because `.claude/docs/reference-index.md` does not list the global `merge-issue` / `tamdoma-merge-issue` copies, this implementation should not try to add those skill paths to the framework reference index as part of the fix (`.claude/docs/reference-index.md`).

# Recommended Direction

Use a conservative text-replacement patch with one canonical wording source and four applications.

- Rewrite `## Anchor Capture Format` in `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md` so the paragraph says the pre-merge audit is mandatory, but remediation is governed by `## Documentation and Index Maintenance` below.
- Rewrite `## Documentation and Index Maintenance` in all four files: both variant copies and both base copies.
- Keep the existing inspection bullets, skip bullets, trigger bullets, update bullets, commit/push sentence, merge sequence, push/broadcast behavior, worktree cleanup, and `## Stale Managed Cleanup` text unless the maintenance-section move requires local indentation or paragraph placement.
- Use exactly three bolded trigger openings inside the maintenance section: pre-merge audit drift, post-merge enrichment, and route-back fallback.
- Put the inline-repair vs route-back bucket boundary inside only the pre-merge audit clause. The variant anchor section must point to that section, not restate a competing boundary.
- Preserve the planning decision's semantic parity standard: the new boundary meaning must be the same in all four files; byte identity is useful where easy, but local typography differences are not worth a wider diff.

The safest execution order is:

1. Patch the two base files' `## Documentation and Index Maintenance` first, preserving the existing post-merge content under the new post-merge clause.
2. Patch the two variant files' `## Documentation and Index Maintenance` to match the base section's meaning.
3. Patch the two variant `## Anchor Capture Format` paragraphs to delegate to the maintenance section.
4. Run literal-reader verification before any dry simulation: confirm no remaining sentence says every reference-index drift routes straight to `C-fix`.

# Risks

- The biggest risk is accidentally creating a second source of truth while trying to clarify the first one. If the bucket boundary appears both in `## Anchor Capture Format` and in `## Documentation and Index Maintenance`, the implementation reintroduces the contradiction in softer language.
- The second risk is under-scoping the base copies. The Tamdoma variant contains copied base text, and the base `merge-issue` copies still need a pre-merge-composable authority surface for the variant to reference; changing only `tamdoma-merge-issue` would leave future copied variants vulnerable to the same temporal defect.
- The third risk is over-editing. This issue is about reference-index remediation choice, not broadcast behavior, merge cleanup, lifecycle states, reference-index format, stale managed cleanup, or a framework-owned source-of-truth install model.
- The placeholder implementation plan is a process risk. If execution begins before synthesis rewrites it, the implementer may follow the planning plan directly and skip implementation-phase verification details that belong in the phase contract.

# Simpler Alternative

The simplest viable implementation is to paste the synthesized planning text almost verbatim into the four files and then verify by search. That is acceptable if synthesis keeps the contract exact enough.

Codex still prefers one small manual editing pass over fully blind paste: preserve the existing maintenance-section bullets where they already say the right thing, and only wrap them in the new trigger structure. This keeps the diff readable and avoids changing unrelated merge-skill behavior.

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis before execution starts; do not execute from the current placeholder brief.
- [ ] Confirm the four target files still exist at `~/.claude/skills/tamdoma-merge-issue/SKILL.md`, `~/.codex/skills/tamdoma-merge-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, and `~/.codex/skills/merge-issue/SKILL.md`.
- [ ] Capture the exact current `## Anchor Capture Format` and `## Documentation and Index Maintenance` sections before editing so the diff can prove only requested sections changed.
- [ ] Apply the V-c anchor rewrite to both variant copies only.
- [ ] Apply the B-a maintenance rewrite to all four copies.
- [ ] Search all four files for the old hard-route sentence: `If any framework-file change lacks a matching index update, the variant halts merge and routes the issue back to \`C-fix\``. It must be gone from both variant copies.
- [ ] Search all four files for the old section opener: `After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates.` It must no longer be the first authority sentence of the section.
- [ ] Search all four files for the new pre-merge audit clause, post-merge clause, and route-back fallback clause.
- [ ] Verify the inline-repair bucket requires a row addition, removal, or path correction derivable from sibling precedent rows in `.claude/docs/reference-index.md`.
- [ ] Verify the route-back bucket covers new prose, new framework-intent decisions, uncertain Related Docs, and consumer ambiguity.
- [ ] Confirm `## Stale Managed Cleanup` is unchanged except for line-number drift.
- [ ] Run a semantic parity check between Claude and Codex copies for the variant and base skills.
- [ ] Run the inline-repair dry simulation against the variant text for both agents using the exact `dev-build-astro/test/markdown-field-fixtures/` scenario from planning; record each copy's choice.
- [ ] Run the route-back dry simulation against the variant text for both agents using the exact `_shared/libraries/foo-pipeline-contract/` scenario from planning; record each copy's choice.
- [ ] Record the scenario inputs, decisions, and parity note in the implementation phase report.
- [ ] Run `git --no-pager diff` on the affected issue artifacts and, if execution has happened, on the four global skill files.

## Rebuttal Addendum

Claude's implementation position is directionally right: it turns the planning decision into concrete stages, keeps the fix centered on the four global skill files, and preserves the existing maintenance bullets instead of rewriting the merge workflow around them. Codex agrees with Claude that `Inspect:` belongs under the post-merge enrichment clause, because the live list names "the merged commits from the merge result" and "the changed files from the diff of those commits"; that list is not the pre-merge audit's input model.

The main correction is process authority. Claude's position is useful as implementation-plan source material, but it should not become the execution contract directly. The current `implementation/plan.md` is still placeholder text, and this workflow treats `plan.md` as the canonical phase brief. Synthesis must rewrite `implementation/plan.md` into the executable contract before `implement-issue` runs, then the issue can advance to `I-ready` only after that implementation synthesis is approved. Actual file editing and any `C-ready` transition belong to `tamdoma-implement-issue`, not to this rebuttal or synthesis pass (`.claude/workflow/orchestrator.md`).

Codex also pushes back on turning typography into an implementation concern. The live relevant sections in all four target files currently use the same ASCII punctuation in the defect text. Planning allows agent-specific typography drift; it does not require creating drift by manufacturing separate "em-dash versions." The implementation plan should say "reuse one canonical wording across all four files, preserving markdown list hyphens and accepting only pre-existing local typography differences," not instruct the implementer to transform punctuation.

Claude's third-clause concern is real but should stay small. The base `merge-issue` copies can include "the variant's `## Anchor Capture Format`" because planning deliberately made the base maintenance section composable by variants. That is an accepted asymmetry in global skill prose, not a new framework doc/code tension requiring extra remediation in this issue. The framework reference index still should not gain rows for these global skill paths, because they are outside the checkout's `.claude/skills/` surface (`.claude/docs/reference-index.md`).

Finally, Codex prefers the base-maintenance-first edit order from its independent position. The maintenance section is the canonical bucket-boundary home in all four files; patching that section first makes the variant anchor rewrite a simple pointer to already-present authority. Claude's order is not unsafe if the implementer captures sections first, but synthesis should choose the order that reduces temporary contradiction while editing: base maintenance, variant maintenance, then variant anchor.

## Addendum Log

- (initial) Consultant scaffold created during seed import.
- (independent implementation position) Codex read `implementation/plan.md`, the synthesized `planning/plan.md`, the framework reference index, vocabulary docs, orchestrator contract, and the live target skill sections. Recommendation: synthesize an execution-grade implementation plan first, then apply a minimal four-file text repair matching `(V-c, B-a)` and verify with literal-reader searches plus the two dry-simulation scenarios.
- (implementation rebuttal addendum) Codex read the placeholder `implementation/plan.md`, synthesized `planning/plan.md`, Codex's implementation position, Claude's independent implementation position, the framework reference index, vocabulary docs, orchestrator contract, and the live target skill sections. Rebuttal agrees with Claude's staged execution shape but tightens synthesis authority, state-transition boundaries, punctuation handling, and edit order.
