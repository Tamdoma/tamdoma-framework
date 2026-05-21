# Position

Implement the planning decision as four small, parallel `SKILL.md` text edits, not as a framework-runtime change. The target behavior is skill-level consult workflow guidance: a single operator-invoked planning grill mode, before any independent planning position is written, that sharpens `plan.md` and exits without writing a consultant position. Tamdoma treats skills as the specialist execution surface inside the Workspace > Blueprint > Phase > Skill hierarchy, so the durable contract belongs in the four global consult-issue skill files rather than in orchestration code or a new issue artifact (`.claude/docs/llm-context.md`) (`.claude/docs/framework-overview.md`).

The implementation brief is still placeholder text, so this position is grounded in the synthesized planning brief and the live target files. That is acceptable for the independent implementation pass, but the eventual synthesis should rewrite `implementation/plan.md` into an execution-grade contract before any implementation skill executes.

# Recommended Direction

Use one shared paragraph set for the new `## Planning Grill Gate` section, with only variant-specific wording where the planning decision requires it.

Recommended edit shape:

1. Add `## Planning Grill Gate` to each target `SKILL.md`.
2. Add one cross-reference sentence in each `## Standard Review Sequence`.
3. Add `planning grill pass` to each `## Output Standard` label list.

The four target paths are:

- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
- `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`

For the two base variants, place the new section between `## Standard Review Sequence` and `## Start Gate`. For the two Tamdoma variants, also place it after the existing framework-anchor block because `## Anchor Capture Format` currently ends before the canonical file model and the review sequence follows later; do not edit the framework-anchor sections themselves. `SKILL.md` is the right surface for skill-wide startup rules, workflow invariants, and navigation into behavior, while subroutines are for specific execution procedures; this issue is changing skill-wide consult behavior, not adding a subroutine (`.claude/workflow/skill-shape-contract.md`).

The gate text should be explicit but compact:

- It fires only when the operator invokes grill mode by natural language, before any independent planning position is written.
- It runs once per planning phase, by whichever single consultant the operator invokes.
- It reads the phase `plan.md` plus the normal grounding/context surfaces for that variant.
- It asks batched questions only when material fuzz remains across scope, decision triggers, acceptance criteria, non-goals, or risk/rollout posture.
- It integrates answers into existing `plan.md` sections and writes one neutral existing `## Addendum Log` line.
- It exits without writing `codex.md` or `claude.md`.
- It does not fire for rebuttal, synthesis, attach-flow non-initial passes, or implementation passes.
- It forbids sequential single-question loops, per-question gating, and design-tree walking; batching questions by category inside one turn is the only in-grill parallelism.

Use variant-specific trigger wording exactly as the planning synthesis decided:

- Base variants: after phase-brief reading and relevant host-codebase context.
- Tamdoma variants: after framework grounding, phase-brief reading, and relevant host-codebase context.

Do not touch `## Plan Editing Rule`, `issue-series-structure.md`, the consultant-file template, the seed report, or the Tamdoma framework-anchor sections. The orchestrator owns handoff/delegation mechanics, but this issue does not change the handoff envelope or lifecycle state machine, so `.claude/workflow/orchestrator.md` is context only, not an edit target (`.claude/workflow/orchestrator.md`).

# Risks

- **Stale placeholder implementation plan**: `implementation/plan.md` still says "Pending planning synthesis." The synthesis pass should rewrite it before execution so `tamdoma-implement-issue` has a real contract.
- **Over-editing risk**: the tempting mistake is to "make the workflow discoverable" by also editing `## Plan Editing Rule` or the Tamdoma framework-anchor sections. That would violate the planning decision and expand the diff.
- **Parallelism regression**: a sentence that says the grill runs "before any pass below" or "at the head of each initial pass" would reintroduce the race the user corrected. The wording must describe a separate pre-consultation mode, not a per-consultant prerequisite.
- **Variant-fiction risk**: base variants do not have Tamdoma framework grounding. Do not claim they run framework grounding. The reference index confirms the four target files are user-global skill files outside the framework checkout's indexed `.claude/skills/` surfaces, so verification must directly read these paths instead of relying on framework index coverage (`.claude/docs/reference-index.md`).
- **Forbidden-pattern leakage**: because the Tamdoma context anchor mentions the upstream `grill-with-docs` source, implementation must not accidentally import the source's sequential interview mechanics. Only the planning decision's batched, bounded, operator-invoked gate belongs here.

# Simpler Alternative

A smaller implementation would add only one `## Standard Review Sequence` sentence and the output label, with no new `## Planning Grill Gate` section. I reject that alternative. The gate opens a narrow `plan.md` edit lane and changes when the consultant does and does not write a position; that needs a durable local contract in each `SKILL.md`. A one-sentence cross-reference without the section would leave the actual behavior underspecified and would fail the planning acceptance criteria.

The better simple version is not "less surface"; it is "one reusable section plus two tiny wire-ins per file."

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis from the approved planning decision; do not execute from the current placeholder.
- [ ] Inspect all four target files immediately before editing and preserve their runner-specific wording (`claude.md` vs `codex.md`) in `## Output Standard`.
- [ ] Insert `## Planning Grill Gate` in all four target files with the same contract shape.
- [ ] Use base-vs-Tamdoma trigger wording exactly as decided.
- [ ] Add one `## Standard Review Sequence` cross-reference sentence per file without modifying the numbered pass steps.
- [ ] Add `planning grill pass` to the operation-label list in each file.
- [ ] Leave `## Plan Editing Rule` untouched in all four files.
- [ ] Leave the Tamdoma framework-anchor sections untouched in both Tamdoma variants.
- [ ] Verify no `## Mutual Understanding`, `grill.md`, new consultant template heading, or seed-report edit was introduced.
- [ ] Verify no wording says the grill fires by default, at the head of each consultant pass, or once per consultant.
- [ ] Verify direct file contents for all four target paths; do not use `.claude/docs/reference-index.md` as proxy evidence for user-global files.

## Rebuttal Addendum

Claude's implementation position is directionally right: it treats the issue as a four-file `SKILL.md` text change, keeps the new `## Planning Grill Gate` section as the durable behavior surface, leaves `## Plan Editing Rule` alone, preserves the Tamdoma framework-anchor sections, and correctly foregrounds direct verification of user-global skill files. I would carry forward most of its execution checklist into synthesis.

I would refute or tighten four points before synthesis.

First, Claude's proposed shared gate opener should not say the grill is "the operator-intent counterpart to the docs-first grounding methodology already applied to framework documentation" in all four files. The planning brief ratified T1: only the two Tamdoma variants have explicit docs-first framework grounding; the base variants do not (`.claude/docs/reference-index.md`). That sentence risks reintroducing the exact base-variant fiction D3 was meant to avoid. The safer synthesis wording is runner-neutral: the grill sharpens operator intent in the planning brief. The Tamdoma variants can then separately say the trigger fires after framework grounding, phase-brief reading, and host-codebase context; the base variants should not mention docs-first framework grounding at all.

Second, Claude's "three Edit operations per file" and "twelve Edit calls" recommendation is too Claude-tool-specific for a shared implementation plan. The issue contract should say "make three surgical edits per target file" and name the anchors; it should not lock an implementation agent to Claude's `Edit` tool or to a particular call count. Codex must use its local editing rules and `apply_patch`, while Claude may use its native edit operation. `SKILL.md` is the correct local entrypoint for skill-wide workflow guidance, but the implementation plan should remain execution-surface specific, not tool-brand specific (`.claude/workflow/skill-shape-contract.md`).

Third, Claude's seed-file verification item points at `issues\P-draft-planning-grill-gate.md`, but that portable seed file is not present in either the active worktree or the main checkout now. The planning acceptance criterion was "do not modify the seed report"; the implementation verification should not make a missing old import artifact into a hard blocker. The synthesized plan should instead verify that no seed report path was touched if it exists in the working tree or index, and that the active issue edits are limited to the expected issue artifacts plus the four user-global target files. This keeps the preservation intent without creating a false failure against an absent pre-import artifact.

Fourth, Claude's wording around "after the operator accepts the sharpened brief" may imply a new formal acceptance gate after the grill pass. The planning decision only requires a single operator-invoked grill mode that sharpens `plan.md` and exits; the operator then launches independent consultations as usual. There is no new checkpoint or approval artifact. Synthesis should word this as "after the grill pass completes" or "after the operator continues from the sharpened brief," not as a new acceptance step.

One smaller tightening: Claude is right that the new section can be inserted immediately before `## Start Gate` in all four live files, because `## Standard Review Sequence` currently sits directly above `## Start Gate`. The implementation plan should still state this as "based on current live-file inspection" rather than as a permanent invariant. If a future local copy drifts before execution, the implementing agent should place the section between `## Standard Review Sequence` and the next existing section while preserving the Tamdoma anchor block. That preserves Claude's concrete anchor without turning today's line layout into the real contract.

My merged recommendation for synthesis is therefore: use Claude's concrete anchors and verification checklist, but rewrite the execution plan in tool-neutral terms, remove base-variant doc-grounding language from shared gate text, avoid a new post-grill acceptance gate, and make seed-file preservation conditional on actual presence rather than an absent `P-draft` path. The implementation remains one new section plus two small amendments per file, with direct reads of the four user-global target paths as the decisive verification surface. The orchestrator remains context only; this issue changes skill guidance, not Task handoff or lifecycle mechanics (`.claude/workflow/orchestrator.md`).

## Addendum Log

- 2026-05-20 - Placeholder file created during portable seed import.
- 2026-05-21 - Wrote Codex independent implementation position from the synthesized planning decision, live target-skill inspection, and Tamdoma framework grounding.
- 2026-05-21 - Wrote Codex rebuttal addendum against Claude's independent implementation position.
