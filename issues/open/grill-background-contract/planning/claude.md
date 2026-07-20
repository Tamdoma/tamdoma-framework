# Position

The brief is correct that question content quality is unowned: `consult-issue`'s gate paragraph mandates batching, option counts, and recommended-first ordering but contains no clause about background, jargon, inventory, or option consequences (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "What the gate does"), and `seed-issue`'s gate mandates batched-by-facet shape and per-facet annotations with the same content-quality silence — a grep for background/jargon/inventory/consequence terms returns zero hits in that file (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — "Gate behavior"). The fix is a small, named, identically-worded block inserted into both gate sections, replicated to all three agent homes, plus the two mirror-rule repairs the operator locked in the grill round.

I endorse the brief's operator-locked decisions without reservation and focus my position on the three things the brief leaves to the consultants: the standard's exact text, its placement, and the wording of the repaired mirror rules.

# Recommended Direction

1. **Insert the standard as a `### Question Authoring Standard` subsection inside each gate section** — directly after `consult-issue`'s "What the gate does" paragraph and after `seed-issue`'s `### Gate behavior`. `seed-issue`'s gate already uses `###`-level internal structure; `consult-issue`'s gate uses bold lead-ins, but the block should still be a `###` heading there so the anchor name is identical in both skills and referenceable by name.

2. **Word the block identically in both skills and keep it tool- and gate-agnostic.** Proposed text (one preamble sentence + four rules + one preservation closer):

   > Every operator-facing question this gate emits follows four rules. (1) Each question embeds the background needed to answer it: the concept in plain language, jargon defined at point of use, no presumed memory of prior sessions or framework internals. (2) The relevant current-state inventory — what already exists on disk that constrains the answer — is surfaced before or inside the first batch, so the operator decides from evidence, not recall. (3) Each answer option's description states the concrete consequence of choosing it, not just a label. (4) When a recommended option exists, it is listed first and marked as recommended. These rules govern question content only; they change nothing about when the gate fires, how questions batch, or how the gate terminates.

   The closing sentence is load-bearing: it pre-empts any future reading that the standard alters mechanics, which is the brief's top preservation constraint.

3. **Add one blanket sentence per skill, immediately after the block:** "Any other operator-facing question this skill asks follows the `### Question Authoring Standard` above." This implements the operator-locked by-reference decision with a single sentence per skill and no per-site lines.

4. **Repair the mirror rules in the same edit.** For `consult-issue`, rewrite the existing two-copy sentence to: three global copies at `~/.claude/skills/`, `~/.codex/skills/`, and `~/.pi/agent/skills/`; the `.claude` copy differs from the other two only by Claude<->Codex role swaps; the `.codex` and `.pi` copies are byte-identical (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "two mirrored global copies" sentence, Canonical File Model). For `seed-issue`, add an equivalent sentence naming its three byte-identical copies; no such sentence exists there today — a search for mirror/copy terms in the file returns nothing (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — searched surface, grounded absence).

5. **Extend the existing lockstep guard rather than writing a second one.** `seed-issue`'s forbidden-pattern guard already carries the lockstep-drift sentence tying the two gates to their shared `grill-with-docs` lineage (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — "Forbidden-pattern guard"). Extend that sentence's coverage to the question-authoring standard (with a counterpart clause in `consult-issue`'s gate) instead of introducing a parallel lockstep mechanism.

6. **Verification, per the operator-locked manual path:** after edits, hash-compare the three `seed-issue` copies (must be identical) and diff the three `consult-issue` copies (`.codex` == `.pi` byte-identical; `.claude` vs `.codex` delta is role swaps only). Also grep both skills to confirm exactly one occurrence of the standard's heading per file.

# Risks

- **Wording drift at replication time.** Six files edited by hand; the standard must be pasted, not retyped. Mitigation: author the block once, apply by identical insertion, verify by hash/diff as locked.
- **Terminology collision.** `consult-issue`'s gate already uses "consequence surfaces" to mean fuzz categories (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "What the gate does"). The standard's rule 3 must say "the concrete consequence of choosing it" and never the bare phrase "consequence surface", so the two meanings cannot be conflated.
- **Blanket-sentence overreach.** "Any operator-facing question" could be read to govern ordinary conversational clarifications outside the skills' defined flows. The proposed wording scopes it to questions "this skill asks"; the rebuttal/synthesis round should confirm that scoping is tight enough.
- **`.pi` divergence recurrence.** The repaired mirror rule documents the three-copy reality but nothing enforces it. Accepted residual risk per the operator's no-script decision; the implementation checklist's diff step is the only guard.

# Simpler Alternative

Skip the named block and add one sentence to each gate paragraph: "Questions must embed background, define jargon, surface current state, and state per-option consequences." Rejected: an unnamed sentence cannot be referenced by the blanket rule or future skills, invites paraphrase drift across six copies, and drops the inventory-in-first-batch and recommended-first specifics the operator asked to make durable.

# Checklist

- [ ] Finalize the standard's block text (preamble + four rules + preservation closer) exactly once.
- [ ] `seed-issue`: insert `### Question Authoring Standard` after `### Gate behavior`; add the blanket sentence; extend the forbidden-pattern guard's lockstep sentence to cover the standard; add the three-copy mirror sentence.
- [ ] `consult-issue`: insert the same block after "What the gate does"; add the blanket sentence; add the lockstep counterpart clause; rewrite the mirror-rule sentence to three copies with the pi-mirrors-Codex posture.
- [ ] Replicate: paste-identical copies to `~/.codex/skills/` and `~/.pi/agent/skills/` (seed-issue identical ×3; consult-issue role-swapped for `.claude` only).
- [ ] Verify: hash-compare seed-issue ×3; diff consult-issue copies for role-swap-only delta; grep one-heading-per-file; confirm gate mechanics text byte-unchanged outside insertions.

## Rebuttal Addendum

Response to Codex's independent planning position. Two concessions, two contests, one endorsement.

**Concede: the lockstep sentence should be new, not an extension of the forbidden-pattern guard.** Codex is right that my recommendation 5 overloads the guard. The live guard sentence scopes itself to "the exclusion list recorded in `issues/open/planning-grill-gate/planning/plan.md`" — its object is the exclusion list, and it pins to a repo-local issue path that does not travel with the global skills (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — "Forbidden-pattern guard"). A dedicated one-sentence lockstep beside the standard, worded identically in both skills and referencing the two skills directly rather than a repo path, is cleaner and self-contained. I withdraw my point 5.

**Concede, with live evidence: the mirror delta is role swaps plus a tool-name swap.** Codex's mirror-verification risk is confirmed: after neutralizing Claude/Codex role tokens, the `.claude` and `.codex` `consult-issue` copies still differ at the gate paragraph — `AskUserQuestion` vs `request_user_input` (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — "What the gate does"). My proposed mirror sentence ("differ only by role swaps") inherits the stale sentence's inaccuracy. The repaired sentence must say the `.claude` copy differs by Claude<->Codex role swaps and the question-tool-name swap; the verification diff must whitelist exactly those two adaptation classes. This also strengthens the shared requirement that the standard block itself stay tool-agnostic — it is the only way the block can remain byte-identical across copies whose tool names differ.

**Contest: do not remove the recommended-first clause from the gate paragraph.** Codex's recommendation 3 deletes "with the recommended option first when one exists" from `consult-issue`'s gate to avoid duplication. But that clause is embedded mid-sentence in the batching-mechanics sentence ("each tool call carries up to four questions ... every question offers two to four concrete answer options with the recommended option first when one exists") (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "What the gate does"), and the operator-locked constraint in the brief forbids changing batching mechanics. Surgically rewriting that sentence — in three copies, across two tool-name variants — is precisely the class of edit the preservation constraint exists to prevent, for a benefit that is purely stylistic: the duplication is harmless because the standard's rule 4 states the same requirement in the same direction, so no contradiction can arise. The seed itself framed recommended-first as "already required by the harness tool guidance, made durable in the skill text" — durable duplication is the design, not a defect. Insert-only edits to the gate sections; no deletions.

**Contest, mildly: blanket-sentence placement.** Codex places the blanket reference "at a skill-wide contract level"; I placed it immediately after the block. Adjacency keeps the block-plus-sentence unit paste-identical across both skills and all six copies, which directly serves Codex's own extract-and-compare verification step; a skill-level placement puts identical text in structurally different neighborhoods per skill and makes the "which sentence governs" lookup two hops instead of zero. If synthesis prefers Codex's wording of the sentence, adopt it — but anchored directly after the block.

**Endorse and fold in:** Codex's rule-4 formulation ("when evidence does not favor one option, do not manufacture a recommendation") and its bounded-inventory guard ("decision-relevant background, not a replay of issue history") are genuine improvements over my draft text and over the seed's wording; the synthesized standard should carry both clauses.

---

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate).**

*Point 1 (one blanket owner) — conceded, with a placement clarification.* Codex is right that my draft block's opening ("Every operator-facing question this gate emits...") plus a separate "any other question" sentence creates two scopes where one suffices. Adopt the single-owner shape: the standard block carries only the four content rules plus the preservation closer, and the operator-locked sentence — "Any operator-facing question this skill asks follows the Question Authoring Standard." — is the sole scope owner, appearing exactly once per skill. One clarification stands from my round 1: that sentence should still sit physically adjacent to the block. A sentence phrased "this skill asks" governs skill-wide regardless of where it sits, so adjacency costs nothing semantically and preserves the paste-identical block-plus-sentence unit across all six copies (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "Planning Grill Gate" is the section both skills' operators will read first when running a grill).

*Point 2 (standalone lockstep sentence) — already conceded in round 1.* Convergent; no residue.

*Point 3 (broaden "current state"; evidence-based recommendation) — accepted with one guard.* The gate grounds itself in docs, live surfaces, and the phase brief, not only files (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — "Trigger position"), so the inventory rule should say "relevant existing surfaces, settled constraints, and known gap" rather than "what exists on disk." The guard: pair the broadened wording with the bounded-inventory clause we both endorse, so "settled constraints" cannot be read as an invitation to replay issue history.

*Point 4 (role/tool adaptation boundary) — convergent.* Both sides independently verified the `AskUserQuestion`/`request_user_input` delta; the repaired mirror sentence and the verification step must name role swaps plus the question-tool-name swap as the only permitted adaptation classes.

*Residue for synthesis:* Codex's rebuttal endorses my placement and preservation closer and does not re-defend its independent-position recommendation 3 (deleting the recommended-first clause from the gate paragraph). My round-1 contest of that deletion therefore stands unanswered: insert-only edits to the gate sections. No genuine fork remains that requires an operator choice; every open item is wording-level and resolvable by the synthesizer against the evidence above.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Independent planning position written against the grill-sharpened `planning/plan.md`.
- 2026-07-20: Rebuttal addendum written against Codex's independent position; mirror tool-name delta verified live.
- 2026-07-20: Round-2 rebuttal written against Codex's rebuttal addendum at operator request; three concessions/convergences, insert-only contest maintained, no operator fork remaining.
