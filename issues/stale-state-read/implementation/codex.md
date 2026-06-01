# Position

Codex recommends implementing this as a skill-text-only contract patch across the five phase-gated issue lifecycle skills in both global skill trees. The live issue phase is the authoritative value in `issues/<slug>/state.yaml` or `issues/<series>/state.yaml`, while issue paths are only slug or marker shaped; that makes a fresh read of the live file the correct contract boundary before each phase-gated branch (`.claude/docs/llm-context.md`, `~/.claude/skills/consult-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`).

The implementation brief is still a scaffold that says "Pending planning synthesis," so the implementation synthesis should first rewrite `implementation/plan.md` from the approved planning decision before execution. That is a plan-artifact freshness problem, not a blocker for this independent position, because the sibling `planning/plan.md` is synthesized, approved, and now carries the canonical decision and locked sentence.

# Recommended Direction

Use the approved planning decision as the execution source of truth and keep the change narrow:

1. Add the locked fresh-read sentence from `planning/plan.md` to the state-resolution surface of each affected skill, in both `~/.claude/skills/` and `~/.codex/skills/`.
2. Do not add a lifecycle phase-read CLI. The local lifecycle module owns parser/writer law and currently exposes `--self-test`, `--audit-bridge`, and `advance`, not a read command; adding a read command would be extra mechanism without removing the need for the same prompt-level distrust rule (`issues/.scripts/lifecycle.ts`, `.claude/docs/reference-index.md`).
3. Do not run the init-issues payload refresh. The payload refresh script bundles `.scripts/` files, while this issue changes skill prose directly in the two global skill trees (`.claude/workflow/scripts/refresh-init-issues-payload.ts`, `.claude/docs/reference-index.md`).
4. Optionally add the non-gating reinforcement line to `.claude/docs/llm-context.md` only after the skill edits are complete; it should mirror the skill contract, not replace it.

Concrete edit sites:

- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md`: add the mandate under `## Issue Root State`, with wording that also binds Attach Flow phase-transition decisions.
- `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md`: add it under `## Issue Root State`, before the `I-*` / `P-*` halt gates.
- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`: add it under `## Issue Root State`, before the "finish implementation first" gate.
- `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`: graft the mandate into `## Canonical Input` / NORMALIZE so the `D-merge` confirmation is based on a fresh live read.
- `~/.claude/skills/explain-issue/SKILL.md` and `~/.codex/skills/explain-issue/SKILL.md`: add the full mandate to `## Investigation Workflow` step 2; do not create a softer special case.

# Risks

- The biggest implementation risk is inconsistent wording across the two global skill trees. The contract should be byte-aligned where possible so future users and agents do not learn subtly different rules from Claude and Codex copies.
- `merge-issue` is the easiest place to over-edit because it already says the lifecycle phase is authoritative. The patch should add "fresh read this invocation / distrust in-context phase values" without restating or widening the merge workflow.
- `consult-issue` needs placement care. A sentence at the top of `## Issue Root State` is necessary, but the implementation must make clear that later Attach Flow state-transition decisions still start from the fresh live value.
- Updating `.claude/docs/llm-context.md` before the skills would create a doc-only comfort patch. The behavior lives in the invoked skill text, so docs are reinforcement only.
- The implementation plan scaffold is stale relative to the approved planning brief. The synthesis pass should fix that shared plan before anyone runs `implement-issue`.

# Simpler Alternative

The only simpler acceptable alternative is to skip the optional `.claude/docs/llm-context.md` reinforcement and edit only the ten skill files. That still satisfies the issue because the invoked skill text is where the phase-gated behavior is decided.

The rejected alternative is adding a `lifecycle.ts` phase-read CLI. It is not simpler: a replayed CLI tool result can be stale too, so the skill still needs the same "re-read this invocation and distrust context" mandate.

# Checklist

For implementation synthesis:

- [ ] Rewrite `implementation/plan.md` from the approved `planning/plan.md`; remove the stale "Pending planning synthesis" scaffold text.
- [ ] Preserve the inherited intent, non-goals, rejected CLI decision, direct two-tree distribution decision, exemptions, optional doc reinforcement, and lockstep note with `check-verdict-ownership`.
- [ ] Keep the execution checklist concrete enough to drive the ten skill edits and the verification pass.

For execution:

- [ ] Re-read live `issues/stale-state-read/state.yaml` at invocation start before any phase gate.
- [ ] Edit the five target skills in `~/.claude/skills/`.
- [ ] Edit the matching five target skills in `~/.codex/skills/`.
- [ ] Keep the locked fresh-read mandate consistent across both trees.
- [ ] Do not edit `seed-issue` or `init-issues`; record them as exempt if the implementation plan wants an explicit verification note.
- [ ] Do not edit `issues/.scripts/lifecycle.ts`.
- [ ] Do not run `.claude/workflow/scripts/refresh-init-issues-payload.ts`.
- [ ] Optionally add one reinforcement sentence to `.claude/docs/llm-context.md` after the skill edits.
- [ ] Verify with targeted `rg` across the ten skill files for the locked sentence.
- [ ] Verify with `git --no-pager diff` that only the scoped skill files and optional docs line changed.
- [ ] Walk the stale-snapshot scenario: replayed `I-ready` in context, live `C-ready` on disk, fresh read wins before the check gate.

## Rebuttal Addendum

Claude's implementation position is aligned with the approved planning decision and with the live target-surface scan: ten mirrored skill edits, no `lifecycle.ts` phase-read CLI, no init-issues payload refresh, `seed-issue` and `init-issues` left untouched, and optional vocabulary-doc reinforcement only after the skill contract is in place (`issues/stale-state-read/planning/plan.md`, `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`). I agree with the highest-risk point Claude adds: because the skill files live outside this repository's working tree, repo `git --no-pager diff` cannot verify the behavior-bearing edits; implementation verification must use targeted `rg` across the ten home-tree `SKILL.md` files plus per-skill Claude/Codex tree comparisons.

I also agree with Claude that the stale `implementation/plan.md` scaffold is a real execution gate. The implementation synthesis must rewrite that file before `implement-issue` runs, otherwise the workflow would ask the executor to act from "Pending planning synthesis" text even though the approved planning brief already contains the canonical decision. That is not a new decision fork; it is the next artifact-freshness repair required by this phase.

The only material place to sharpen Claude's recommendation is `merge-issue`. Claude correctly notices that the approved plan names both `## Canonical Input` and the `D-merge` confirmation in NORMALIZE. I would keep the implementation to a single edit under `## Canonical Input`, not a graft on the NORMALIZE line, because that section is the merge skill's state-resolution surface and already governs the later `D-merge` confirmation (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`). Editing the NORMALIZE sentence instead is acceptable only if synthesis explicitly chooses the literal grafting interpretation, but the executor should not edit both sites; double insertion would be the over-edit risk both positions are trying to avoid.

One smaller calibration: Claude says the locked sentence can be "appended as a new sentence" to each existing state-resolution paragraph. That is the right default for `consult-issue`, `implement-issue`, `check-issue`, and `merge-issue`. For `explain-issue`, the target is an ordered workflow step rather than an `Issue Root State` paragraph, so synthesis should phrase the execution instruction as "add the same locked sentence to step 2" rather than require a paragraph-style append. The byte-identical mandate still matters; only the surrounding markdown shape differs (`~/.claude/skills/explain-issue/SKILL.md`, `~/.codex/skills/explain-issue/SKILL.md`).

## Addendum Log

- 2026-06-01 — Placeholder consultant file created during issue import from `issues/stale-state-read.md`. Independent position and rebuttal pending implementation phase.
- 2026-06-01 - Codex independent implementation position written from the approved planning decision and live target-surface scan. Noted that `implementation/plan.md` still needs synthesis because it remains scaffolded from pre-planning approval.
- 2026-06-01 - Codex implementation rebuttal written against Claude's independent implementation position only. Converged on the ten mirrored skill edits, accepted Claude's out-of-repo verification warning, and narrowed the remaining `merge-issue` placement choice to one edit site, not both.
