# Position

The planning brief identifies a real ownership bug in the `check-issue` contract: the current review model asks every checker to refresh one shared `## Review Addendum`, while the authoritative lifecycle phase remains one `state.yaml` value written through the lifecycle module. That combination makes peer verdicts last-writer-wins in both prose and phase state, which violates the framework's own issue-lifecycle vocabulary that `state.yaml` is the authoritative phase and visible paths are only stable artifact locations (`.claude/docs/llm-context.md`, `issues/.scripts/lifecycle.ts`).

The fix should stay skill-text-only and should not add a lifecycle helper, a new phase, or file locking. `check-issue` can compute the composed target phase before calling the existing module writer, and the writer should still be the only mechanism that mutates issue state (`issues/.scripts/lifecycle.ts`). The absence of a missing code primitive matters here: `writeIssuePhase` and `transitionSeriesLeaf` already own legal state mutation, while the missing behavior is reviewer-surface ownership and review-result composition in the skill contract (`issues/.scripts/lifecycle.ts`, `~/.codex/skills/check-issue/SKILL.md`).

Fork A should resolve to one stable `## Review Addendum` container with owned reviewer subsections, not two renamed top-level addendum headings. `implement-issue` and `consult-issue` both already look for the literal `## Review Addendum` heading, so preserving that heading keeps the downstream repair-checklist and preservation contracts intact while still giving each reviewer an owned surface (`~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`). The owned subsections can be `### Review - Claude` and `### Review - Codex`, each with the same metadata and fix checklist fields the current single surface uses.

Fork B should resolve by correcting the seed's distribution claim: the init-issues payload refresh is not involved unless the implementation changes files under `issues/.scripts/`. The payload script copies only lifecycle script files, so a `check-issue` `SKILL.md` edit must be applied directly to the Claude and Codex skill trees with reviewer-identity differences preserved (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).

# Recommended Direction

Rewrite the `check-issue` contract in both skill trees so `## Review Standard` and `## Review Addendum Format` say:

- Keep exactly one top-level `## Review Addendum` in `implementation/plan.md`.
- Inside it, maintain one reviewer-owned subsection per checker, using stable headings such as `### Review - Claude` and `### Review - Codex`.
- Each checker creates or refreshes only its own subsection and never edits the peer subsection.
- Each reviewer subsection carries last review date, checked-by agent, checker LLM, addendum author, issue state, merge readiness, summary, and a fix checklist with sub-checklists when needed.
- `## Addendum Log` remains shared and append-only, with reviewer identity on each entry.

The phase-composition rule should be deterministic and phrased in terms of present reviewer surfaces:

- If any present reviewer subsection contains open required fixes, the composed target is `C-fix`.
- If every present reviewer subsection is clean, the issue is merge-ready but remains in `C-ready` or `C-fix` until explicit operator approval.
- A normal review never advances to `D-merge`.
- If the composed result equals the current phase, do not call the writer; `lifecycle.ts` does not allow self-loop transitions such as `C-fix -> C-fix` (`issues/.scripts/lifecycle.ts`).
- If the composed result is a real legal transition, call the existing module writer in the main checkout and active worktree copy.

Step 7 should add the fresh-read-before-write rule in the same edit: immediately before writing the owned subsection or phase, re-read the live `implementation/plan.md` and `state.yaml`, recompute composition over the current reviewer subsections, and reconcile peer changes into the current write instead of overwriting them. This should land in lockstep with `stale-state-read`, because both issues are addressing the same class of stale lifecycle decisions.

# Risks

The main risk is under-specifying what an implementer reads after the heading is preserved. The contract should say the active `## Review Addendum` container is the repair source of truth and all unchecked items in all reviewer subsections are mandatory until checked or superseded; otherwise a later implementer could read only the most recent subsection and miss a peer's required fix (`~/.codex/skills/implement-issue/SKILL.md`).

The second risk is accidentally retaining the current `C-fix -> C-fix` wording as if it were a writer transition. That wording conflicts with the actual lifecycle writer, which rejects self-loops; the revised skill text needs to describe same-phase outcomes as no-write holds (`issues/.scripts/lifecycle.ts`).

The third risk is over-expanding scope into downstream skills. With the stable container shape, `implement-issue` and `consult-issue` do not need coordinated edits for heading discovery, so broadening the issue into a multi-skill reader migration would add more moving parts than the current defect requires (`~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`).

# Simpler Alternative

The simpler alternative is to keep the existing single `## Review Addendum` and require reviewers to append their verdicts under `## Addendum Log`. I do not recommend it. It preserves history but leaves the active repair checklist ambiguous, does not create owned active verdict surfaces, and still forces the phase-composition rule to infer current state from a history log rather than from stable reviewer-owned surfaces.

Another possible alternative is two top-level `## Review Addendum - Claude` and `## Review Addendum - Codex` sections. That is more direct for ownership, but it needlessly breaks literal downstream heading reads and therefore only makes sense if the issue explicitly expands to update those reader contracts too.

# Checklist

- [ ] Choose the single `## Review Addendum` container shape with `### Review - Claude` and `### Review - Codex` owned subsections.
- [ ] Update both `check-issue` skill trees with identical wording except reviewer-identity examples.
- [ ] State that a reviewer may create or refresh only its own subsection and must not edit the peer subsection.
- [ ] State that all unchecked required-fix items across all present reviewer subsections are active repair inputs.
- [ ] Replace writer-style `C-fix -> C-fix` language with "same-phase no-write hold" language.
- [ ] Define composition over present reviewer subsections: any open required fix means `C-fix`; every present subsection clean means merge-ready hold.
- [ ] Preserve the normal-review rule that `D-merge` requires a separate explicit operator approval.
- [ ] Require a fresh read of live `implementation/plan.md` and `state.yaml` immediately before writing verdict prose or phase state.
- [ ] On fresh-read conflict, recompute composition from the now-current reviewer subsections and merge the current reviewer's own subsection without clobbering peer content.
- [ ] Do not run or require `issues:refresh-init-payload` unless the implementation changes `issues/.scripts/` files.
- [ ] Verify with a walkthrough where Claude reports required fixes, Codex reports clean, both subsections survive, and the composed phase is `C-fix`.
- [ ] Verify with a clean single-reviewer walkthrough that the issue records merge-ready while holding in `C-ready` or `C-fix` until explicit operator approval.

## Rebuttal Addendum

Claude's independent position reaches the same core decision I would want synthesis to preserve: keep one literal `## Review Addendum` container, move reviewer ownership into stable `### Review - Claude` / `### Review - Codex` subsections, compose phase from all present reviewer surfaces, and correct the seed's init-issues payload claim (`~/.codex/skills/check-issue/SKILL.md`, `~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`, `.claude/workflow/scripts/refresh-init-issues-payload.ts`). That is the lowest-risk route because the downstream readers already anchor on `## Review Addendum`, and `state.yaml` remains the authoritative phase surface written through the existing lifecycle module (`.claude/docs/llm-context.md`, `issues/.scripts/lifecycle.ts`).

I agree with Claude's added caveat about implementer checklist writes, and it should become explicit implementation guidance. Reviewer ownership should mean "reviewers do not overwrite each other's verdict subsections," not "no later repair pass may check off completed fix items." `implement-issue` already treats the active `## Review Addendum` as mandatory repair input and asks its QA pass to update that checklist after verification, so the synthesized plan should require the `check-issue` wording to allow verified fix-progress updates inside reviewer subsections while preserving reviewer identity and peer verdict text (`~/.codex/skills/implement-issue/SKILL.md`). Without that sentence, a future implementer could wrongly treat every reviewer-owned subsection as read-only and leave repaired checklist items stale.

I would keep downstream skill edits out of the required implementation scope unless synthesis chooses a heading rename or owned-file model. With the stable container shape, `implement-issue` and `consult-issue` still find the same literal heading; the needed change is in `check-issue`'s contract: the active container is the repair source of truth, all unchecked required-fix items across present reviewer subsections are active, and verified repair bookkeeping may update checklist boxes without changing the original reviewer verdict (`~/.codex/skills/check-issue/SKILL.md`, `~/.codex/skills/implement-issue/SKILL.md`). This preserves the issue's minimal scope while capturing Claude's correctness point.

I also agree that the owned-file alternative is useful as a fallback but not as the primary plan. It mirrors `consult-issue` most literally, yet it would force a larger reader migration because review repair instructions currently live in `implementation/plan.md`, not in `implementation/claude.md` or `implementation/codex.md` (`~/.codex/skills/consult-issue/SKILL.md`, `~/.codex/skills/implement-issue/SKILL.md`). The single-file owned-subsection shape is the better host-codebase fit for this issue because it fixes peer clobbering while preserving the existing repair-checklist lane.

For synthesis, I would merge the two positions with no unresolved user fork: adopt the stable container with owned subsections, define composition over present reviewer subsections, describe same-phase results as no-write holds, add fresh-read-before-write, state the implementer checklist-bookkeeping exception, and explicitly say the init-issues payload is not touched unless `.scripts/` files change (`issues/.scripts/lifecycle.ts`, `.claude/workflow/scripts/refresh-init-issues-payload.ts`).

### Rebuttal Of Rebuttal

Claude's rebuttal of my position is mostly convergence, and I accept the two refinements it names as synthesis material. The read side and the write side need to be stated together: the active `## Review Addendum` container is the repair source of truth; all unchecked required-fix items across all present reviewer subsections are mandatory repair inputs; and the implementer or QA repair pass may tick verified checklist items inside those subsections without changing the original reviewer identity or verdict text (`~/.codex/skills/implement-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`). That closes both failure modes: peer verdicts are not overwritten on write, and peer-required fixes are not skipped on read.

I also agree that the `D-merge` guard should be explicit in the synthesized plan. A clean composed review should record merge-ready while holding in `C-ready` or `C-fix`; a normal `check-issue` run must not advance to `D-merge` because that terminal move requires separate operator approval and the lifecycle writer only permits legal phase transitions (`~/.codex/skills/check-issue/SKILL.md`, `issues/.scripts/lifecycle.ts`).

Claude is right to challenge my bare use of "superseded." The current `check-issue` contract has no general supersession mechanic, and leaving that word undefined would reopen the discretion this issue is trying to remove (`~/.codex/skills/check-issue/SKILL.md`). I would not carry the bare term into synthesis. The precise rule should be: an unchecked required-fix item remains mandatory until it is checked as fixed and verified, or until the same reviewer refreshes that same reviewer-owned subsection in a later review and explicitly removes or closes that item. No reviewer, implementer, or later reader may infer that a peer's unchecked item stopped applying just because another subsection is clean.

I also adopt Claude's ASCII heading refinement. The synthesized shape should use `### Review - Claude` and `### Review - Codex`, not dash variants, because byte-stable cross-tree wording is one of the deliverables and the two `check-issue` trees should differ only where reviewer identity requires it (`~/.codex/skills/check-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md`).

This extra exchange does not create a new user fork. It narrows the merged recommendation: stable `## Review Addendum` container, ASCII reviewer subsections, all-subsection read aggregation, verified checklist bookkeeping by repair passes, no undefined supersession, no normal-review `D-merge`, fresh-read-before-write, no init-issues payload touch unless `.scripts/` changes.

## Addendum Log

- 2026-06-01 - Scaffold created during issue import. Awaiting Codex's independent planning position.
- 2026-06-01 - Codex independent planning position written from `planning/plan.md`, configured grounding docs, and live framework surfaces; peer consultant position intentionally not read during this pass.
- 2026-06-01 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum intentionally not read.
- 2026-06-01 - Codex rebuttal-of-rebuttal addendum written after explicitly reading Claude's rebuttal addendum; no new user fork identified.
