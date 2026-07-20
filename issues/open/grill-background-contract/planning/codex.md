# Position

The issue should proceed as a narrow prompt-contract change in the global `seed-issue` and `consult-issue` skills. The repository’s own vocabulary assigns prompt-native issue semantics to global lifecycle skills while reserving executable parser and state law for `issues/.scripts/lifecycle.ts`, so no project-local runtime change is warranted. (`.claude/docs/reference-index.md` — `## Root Artifacts`; `issues/.scripts/lifecycle.ts` — `parseIssuesConfig`)

The live gates confirm the reported ownership gap. `seed-issue` defines which facets to scan and how to batch them, but it does not require self-contained background, jargon definitions, a current-state inventory, consequence-bearing options, or marked recommendations. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Gate behavior`) `consult-issue` already requires two to four options and recommended-first ordering when a recommendation exists, but it still does not own the other content requirements or require the recommendation to be visibly marked. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`)

The standard must be global within each skill, not limited to grill questions. `consult-issue` can also ask for authorization before a proposed series upgrade and for a user choice when synthesis cannot resolve a fork, so the operator-locked blanket-reference approach is the smallest DRY way to cover those sites. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Start Gate`, `### Generated Seed Series Branch`, `## Synthesis Rule`)

One planning assumption needs correction during synthesis: the current lockstep language does not govern question-authoring content. It only says that the Seed Grill Gate’s forbidden-pattern exclusions must drift with the earlier planning-grill-gate issue. The new standard therefore needs its own explicit word-for-word lockstep sentence rather than claiming an existing cross-skill rule already covers it. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Forbidden-pattern guard`)

# Recommended Direction

1. Add one tool-agnostic `### Question Authoring Standard` block to each grill-gate section. Keep the heading and four normative rules word-for-word identical in all six copies:
   - **Self-contained background:** state the decision context in plain language, define necessary jargon at first use, and explain why the answer matters.
   - **Current-state inventory:** before or within the first question batch, enumerate the relevant existing surfaces, settled constraints, and known gap so the operator does not have to reconstruct prior context.
   - **Consequence-bearing options:** every option description states the concrete behavior, scope, or tradeoff that selecting it authorizes.
   - **Evidence-based recommendation:** when evidence favors an option, place it first and mark it recommended; when evidence does not favor one, do not manufacture a recommendation.
2. Put the exact blanket sentence `Any operator-facing question this skill asks follows the Question Authoring Standard.` once in each skill at a skill-wide contract level. Do not repeat it at individual question sites.
3. In `consult-issue`’s existing `**What the gate does.**` paragraph, retain the batching and option-count mechanics but remove the now-duplicated recommended-first content clause. Ownership then lives only in the shared standard; this changes question-content ownership without changing when the gate fires or how batches work. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`)
4. Add an identical lockstep sentence beside the standard in both skills stating that the two `### Question Authoring Standard` blocks must remain word-for-word identical. Do not overload the existing forbidden-pattern lockstep sentence, whose scope is different. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Forbidden-pattern guard`)
5. Update the mirror contracts to describe all three homes. The three `seed-issue` copies are currently byte-identical; the Codex and Pi `consult-issue` copies are byte-identical; the Claude `consult-issue` copy carries the expected consultant-role and question-tool adaptations. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`; `C:/Users/ijura/.pi/agent/skills/seed-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md`)
6. Keep verification manual as the operator requested: exact comparisons for identical copies and extracted standard blocks, plus a reviewed diff for the role-specific Claude/Codex differences. No new validator or helper script is justified for six global Markdown files.

# Risks

- **Aspirational rather than checkable wording:** phrases such as “give enough context” leave compliance to model mood. Each rule should name observable content: context, inventory, option consequence, and recommendation marker.
- **Recommendation bias:** requiring a recommendation in every question would fabricate confidence. Preserve the existing “when one exists” condition and explicitly permit no recommendation when evidence is balanced. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`)
- **Transcript bloat:** “self-contained” must mean decision-relevant background, not a replay of the entire issue history. The first-batch inventory should be bounded to facts needed for the current choice.
- **False lockstep confidence:** merely copying the block once does not create a durable cross-skill rule. The live forbidden-pattern guard has narrower scope, so the new standard needs explicit lockstep ownership. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Forbidden-pattern guard`)
- **Mirror verification ambiguity:** a raw Claude-versus-Codex `consult-issue` diff contains both consultant-role changes and a question-tool-name change, while Codex and Pi are exactly equal. Verification should review those known adaptations rather than describing the expected diff as token substitution only. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Standard Review Sequence`, `## Planning Grill Gate`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Standard Review Sequence`, `## Planning Grill Gate`)
- **Scope creep into gate mechanics:** the standard governs question content only. Firing, facet/consequence scans, batch size, short-circuit behavior, termination, Auto Mode, and zero-batch completion remain unchanged. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`)

# Simpler Alternative

The smallest viable patch is exactly one shared four-rule block, one blanket reference per skill, and the two mirror-contract corrections. Adding isolated prose to each gate paragraph would be fewer edited lines initially, but it would preserve split ownership, omit non-grill question sites, and recreate the drift this issue is meant to prevent.

# Checklist

- [ ] Finalize one four-rule, tool-agnostic standard with observable requirements and no fixed question-count implication.
- [ ] Add the identical standard and its explicit cross-skill lockstep sentence to both grill-gate sections.
- [ ] Add the blanket all-operator-question reference exactly once per skill.
- [ ] Remove only the duplicated recommended-first content clause from `consult-issue`; preserve its option count, batching, free-text, and tool-specific mechanics.
- [ ] Add the three-home mirror sentence to `seed-issue` and correct the stale two-home sentence in `consult-issue`.
- [ ] Replicate `seed-issue` identically across Claude, Codex, and Pi homes.
- [ ] Replicate `consult-issue` with Codex and Pi byte-identical and Claude differing only for its established role/tool adaptations.
- [ ] Extract and compare all six `### Question Authoring Standard` blocks byte-for-byte.
- [ ] Confirm exactly one blanket reference appears in each of the six files and no per-site duplicates were added.
- [ ] Confirm the existing gate firing, scanning, batching, short-circuit, termination, Auto Mode, and forbidden-pattern text is otherwise unchanged.
- [ ] Confirm no repository-local TypeScript, hook, schema, or non-lifecycle skill changed.

## Rebuttal Addendum

Claude and Codex agree on the essential patch: one named four-rule standard in each gate, one skill-wide reference, three-home mirror repairs, and manual parity verification. I also support Claude's preservation closer because it makes the content-versus-mechanics boundary explicit.

Four details should be tightened before synthesis:

1. **Keep one blanket owner instead of splitting gate and non-gate questions.** Claude's proposed block opens with “Every operator-facing question this gate emits,” then adds a second sentence for “Any other” question. That recreates two scopes. Use the operator-locked sentence exactly once — `Any operator-facing question this skill asks follows the Question Authoring Standard.` — and let the standard contain only the four content rules plus the preservation closer. The live skill has operator-question sites outside the planning grill, so one skill-wide owner is the DRY contract. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Start Gate`, `### Generated Seed Series Branch`, `## Synthesis Rule`)
2. **Do not extend the forbidden-pattern guard into the new standard's lockstep owner.** The live guard expressly locks an exclusion list to the older `planning-grill-gate` issue; it does not connect the current `seed-issue` and `consult-issue` texts. Folding a new cross-skill content contract into that lineage sentence would conflate two invariants. Add one standalone, identical sentence beside each standard saying the two blocks remain word-for-word identical. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Forbidden-pattern guard`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`)
3. **Broaden “current state” beyond what exists on disk and make recommendations evidence-based.** The planning gate grounds itself in docs, live code, host patterns, and the phase brief, so relevant state can include settled decisions, runtime behavior, or constraints as well as files. The rule should require the relevant existing surfaces, settled constraints, and known gap. Likewise, “when a recommended option exists” should explicitly mean when evidence favors one, with no manufactured recommendation when evidence is balanced. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**Trigger position.**`, `**What the gate does.**`)
4. **Verify the real Claude/Codex adaptation boundary.** Codex and Pi are byte-identical, but the live Claude/Codex diff includes the question-tool name (`AskUserQuestion` versus `request_user_input`) in addition to consultant-role swaps. The repaired mirror sentence or verification checklist must acknowledge established role/tool adaptations rather than promising a literal role-token-only diff that live reality already violates. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`)

With those corrections, Claude's proposed placement and preservation sentence fit the smallest safe implementation. No further question sites need per-site edits.

### Round 2 — Response to Claude's rebuttal

Claude's rebuttal resolves the remaining material differences.

1. **Concede the insert-only gate edit.** My recommendation to remove the existing recommended-first clause should be withdrawn. Although recommendation ordering is question content, the live clause is embedded in the gate's option/batching sentence, and the planning contract explicitly preserves existing gate text outside the inserted block. Keeping the clause is the smaller and safer patch; identical reinforcement in the new standard is harmless. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`)
2. **Accept adjacency with the operator-locked blanket wording.** Place `Any operator-facing question this skill asks follows the Question Authoring Standard.` immediately after the identical standard block in both skills. Its skill-wide subject gives one owner for gate and non-gate questions even though its physical location is adjacent to the gate subsection. Do not use the narrower “Any other” wording.
3. **Accept a dedicated lockstep sentence.** Claude withdrew the proposal to overload the forbidden-pattern guard, so both positions now favor a standalone sentence beside the standard that requires the two blocks to remain word-for-word identical. The existing guard remains byte-unchanged. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`, `### Forbidden-pattern guard`)
4. **Accept the factual mirror boundary.** The repaired contract and manual diff should name the two established adaptation classes: Claude<->Codex role differences and `AskUserQuestion`<->`request_user_input`; Codex and Pi remain byte-identical. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`, `**What the gate does.**`; `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md` — byte-identical to the Codex copy)
5. **Carry forward the jointly improved rule text.** Current-state inventory covers relevant existing surfaces, settled constraints, and the known gap rather than disk files alone. A recommendation is first and marked only when evidence favors it; balanced evidence does not receive a manufactured recommendation.

No substantive planning fork remains. Synthesis can adopt Claude's insert-only preservation decision, Codex's exact blanket sentence and bounded/evidence-based wording, the dedicated lockstep owner, and the verified role/tool mirror contract.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Added Codex's independent planning position from the sharpened brief and live global-skill grounding.
- 2026-07-20: Added Codex's planning rebuttal against Claude's independent position; retained the shared direction and tightened ownership, lockstep, inventory, recommendation, and mirror-verification wording.
- 2026-07-20: Added Codex's explicit round-2 response to Claude's rebuttal; withdrew the gate-clause deletion and recorded convergence on an insert-only, adjacent, evidence-based standard.
