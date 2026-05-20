# Position

The seed report's diagnosis lands cleanly against live evidence. I read all four target SKILL.md files (`~/.claude/skills/seed-issue/SKILL.md`, `~/.claude/skills/tamdoma-seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`, `~/.codex/skills/tamdoma-seed-issue/SKILL.md`) and confirmed three things the plan depends on:

1. **The four `## Workflow` blocks are byte-identical** across all four files — steps 1–6 read verbatim the same. A single inserted step text and a renumber operation reproduces correctly in all four. The parallel-batch claim is well-founded.
2. **The base and tamdoma variants share identical text for every section from `## What This Skill Does` onward**; the only structural difference is the four-section tamdoma preamble (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`). The new `## Seed Grill Gate` section can be byte-identical across all four files, sitting between `## Workflow` and `## Report Structure` in each.
3. **Nothing in any of the four files references `## Workflow` step numbers by number** outside the step list itself. The renumber 3→4, 4→5, 5→6, 6→7 has no downstream callers to break. This collapses one of the seed's anticipated risks.

I support the seed report's recommended direction with three sharpening choices below. The minimum viable edit is conceptually one new section plus a one-line step insertion, repeated across four disjoint files — a clean parallel batch under `issue-series-structure.md`.

# Recommended Direction

## Direction 1 — Place `## Seed Grill Gate` between `## Workflow` and `## Report Structure` (adjacency)

The new section should sit immediately after `## Workflow` and immediately before `## Report Structure` in all four files. The workflow step references the gate; the gate is the very next thing the reader sees. This minimizes scrolling cost and makes the four parallel edits visually identical. Tamdoma variants add the preamble at the top; the gate placement is unaffected by that preamble.

## Direction 2 — The inserted workflow step is a thin pointer, not a self-contained gate description

Insert the new step verbatim as:

> 3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.

Then renumber existing 3→4, 4→5, 5→6, 6→7. This keeps `## Workflow` short and parallels how the tamdoma preamble already points to `## Framework Anchors` and `## Doc/Code Tensions` rather than inlining their content. Inlining the full gate definition into the numbered list would balloon the workflow block and bury the gate inside list semantics.

## Direction 3 — Gate section uses five canonical subsections; `### Forbidden-pattern guard` quotes the companion source verbatim

Internal section layout for the new `## Seed Grill Gate`:

- `### Gate scope` — fires once at the head of the seed-write pass; operates exclusively against `## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`; never enters solution-shaping sections; skips when operator declares fast-path.
- `### Gate behavior` — facet-batched questions in one turn; seed-writer self-declares termination; operator short-circuit available; bounded by intent not round count; zero batches permitted for clean bug statements.
- `### Auto Mode interaction` — gate fires under Auto Mode (mutual understanding is the seed-issue skill's core deliverable); Auto Mode applies to post-grill drafting only; batched-by-facet shape is intentionally Auto-Mode-friendly.
- `### Capture format` — transient; no new section in seed report; existing upstream sections are the durable capture surface; never echo raw question-answer transcripts.
- `### Forbidden-pattern guard` — quote the companion `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` exclusion list verbatim. Add one sentence: "This guard matches `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` exclusion list; the two issues share the same source-pattern lineage and must drift in lockstep or not at all."

Direction 3's verbatim-quote choice solves a real risk: the seed report mandates parity across the two companion seeds, but parity is fragile under paraphrase. Verbatim quoting plus the lockstep-drift sentence makes any future drift mechanically detectable by a string comparison rather than a semantic read.

## Direction 4 — Variant parity is byte-identical, not just structurally identical

Because the four files share identical surrounding text for the section neighborhood, the new `## Seed Grill Gate` should be byte-identical across all four files. Implementation verification should be a one-shot diff: extract the new section from each file, hash them, confirm one hash. This is cheaper than "structurally identical modulo trivial whitespace" and removes a class of drift risk for free.

# Risks

## Risk 1 — Future drift between this issue's `### Forbidden-pattern guard` and the companion's guard

**Severity**: Medium. **Likelihood**: Medium over time, low at landing.

If `P-draft-planning-grill-gate.md`'s guard wording changes later without this issue's four files updating in lockstep, the two surfaces silently diverge. The companion's guard text could evolve when the source `grill-with-docs` pattern itself evolves, when a new forbidden term is added, or when a third companion is introduced.

**Mitigation**: Direction 3 above embeds the lockstep-drift sentence inside the four files themselves. Implementation should also add a single-line note inside `planning/plan.md`'s Acceptance Criteria explicitly requiring the verbatim-match check at merge time.

## Risk 2 — Gate fires under Auto Mode but the seed-writer self-declaration is silent

**Severity**: Medium. **Likelihood**: High under Auto Mode.

The gate fires under Auto Mode, terminating on the seed-writer's self-declaration. Under Auto Mode the operator has no synchronous opportunity to short-circuit if the seed-writer concludes "no material fuzz" prematurely on a fuzzy bug statement.

**Mitigation**: The seed report already encodes the right answer — the batched-by-facet shape ensures all material fuzz across all six facets surfaces in one turn, so a premature termination would visibly skip a facet. The gate language should explicitly require the seed-writer to enumerate the six facets in its first batch even when most are clean, so the operator can scan all six in one read and short-circuit on any false-clean facet before drafting begins. I recommend the implementation phase explicitly lock this six-facet enumeration into `### Gate behavior` rather than treating it as an implicit affordance.

## Risk 3 — Tamdoma variant preamble references a `## Locked Text Fragments` section that does not exist in the file

**Severity**: Low for this issue. **Discoverability**: New finding from grounding.

The tamdoma-variant `## Framework Context Anchor` (line 18 in both `.claude/` and `.codex/` tamdoma files) ends with: "the full forbidden-term list the validation scan enforces lives in this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`." Neither tamdoma SKILL.md actually contains a `## Locked Text Fragments` section.

This is a **pre-existing dangling reference** in the tamdoma variant, not a defect introduced by this issue. It is **out of scope** for this issue per the plan's `## Non-Goals`. I am recording it here so that:
- The implementation phase does not accidentally feel obliged to fix it.
- The check-issue phase does not surface it as a new regression caused by this edit.
- A future issue can pick it up as its own seed.

I propose adding this observation to `## Doc/Code Tensions` in `planning/plan.md` during synthesis so it has a durable home.

## Risk 4 — Renumbered workflow steps could collide with operator muscle memory

**Severity**: Low. **Likelihood**: Low.

Operators referring to "step 3" of the seed-issue workflow in conversation will now mean a different step than before the edit. Since the workflow lives in a user-global skill file and is referenced primarily by the LLM, not the operator, this is mostly cosmetic. Not worth mitigating.

# Simpler Alternative

**Inline the gate as a single self-contained workflow step.** Instead of adding a new top-level `## Seed Grill Gate` section, expand the inserted workflow step to encode the full gate definition as nested sub-bullets:

> 3. Run the seed grill pass:
>    - Scope: upstream problem-definition sections only.
>    - Behavior: facet-batched questions in one turn, self-declared termination, operator short-circuit.
>    - Auto Mode: fires.
>    - Capture: transient, no new report section.
>    - Forbidden: [exclusion list].

**Why I do not recommend it**: Burying the gate definition inside a numbered workflow item costs three things — (a) the gate disappears under list-item visual weight, (b) the inserted step balloons from one line to fifteen, breaking the workflow block's existing rhythm, (c) the `### Forbidden-pattern guard` exclusion list does not fit cleanly inside a sub-bullet without becoming a sub-sub-bullet. The new top-level section preserves the workflow block's existing shape and gives the gate its own first-class location.

**Where the simpler alternative wins**: Per-file edit cost drops from "one new section + one workflow step + four renumbers" to just "one expanded workflow step + four renumbers" — roughly 40% fewer lines added per file. If the operator's hard constraint is "absolute minimum lines added," the simpler alternative is worth picking up. Otherwise the readability and parity-verification cost of the simpler alternative exceeds the saving.

# Checklist

## A. Per-file structural edit (apply to all four target files)

- [ ] Locate `## Workflow` in each of the four target files.
- [ ] Insert the new step 3 verbatim from Direction 2 above.
- [ ] Renumber existing steps 3→4, 4→5, 5→6, 6→7 with no other text changes.
- [ ] Insert a new top-level section `## Seed Grill Gate` immediately after `## Workflow` and immediately before `## Report Structure`.
- [ ] Populate `## Seed Grill Gate` with the five subsections from Direction 3 above.
- [ ] Confirm the inserted `## Seed Grill Gate` section is byte-identical across the four files (one hash matches all four).

## B. Forbidden-pattern guard parity

- [ ] Open `issues/P-draft-planning-grill-gate.md` `### Forbidden-pattern guard`.
- [ ] Copy the exclusion list verbatim into the new `### Forbidden-pattern guard` subsection in each of the four target files.
- [ ] Append the lockstep-drift sentence from Direction 3 below the copied exclusion list.

## C. Preservation verification (regression-critical)

- [ ] In the base variants (`~/.claude/skills/seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`), confirm `## What This Skill Does`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Report Structure`, `## Sanitization Rules`, `## Handoff To Consult Issue` are byte-identical pre/post-edit.
- [ ] In the tamdoma variants (`~/.claude/skills/tamdoma-seed-issue/SKILL.md`, `~/.codex/skills/tamdoma-seed-issue/SKILL.md`), additionally confirm `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format` are byte-identical pre/post-edit.
- [ ] Confirm no consult-issue file (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/tamdoma-consult-issue/SKILL.md`, and the two .codex counterparts) is touched by this edit.
- [ ] Confirm `issue-series-structure.md` (wherever it lives in the framework checkout) is not touched.

## D. Open-question resolution (record in synthesis)

- [ ] Decision: gate placement adjacency — adopted Direction 1 (between `## Workflow` and `## Report Structure`).
- [ ] Decision: workflow step wording — adopted Direction 2 (thin pointer).
- [ ] Decision: forbidden-pattern guard parity strategy — adopted Direction 3 (verbatim quote + lockstep-drift sentence).
- [ ] Decision: variant parity strictness — adopted Direction 4 (byte-identical, not just structurally identical).
- [ ] Decision: Risk 2 mitigation — lock six-facet enumeration into `### Gate behavior` (Auto-Mode false-clean guard).
- [ ] Decision: Risk 3 disposition — record the pre-existing `## Locked Text Fragments` dangling reference under `## Doc/Code Tensions` in `planning/plan.md` and explicitly exclude it from this issue's scope.

## Rebuttal Addendum

Pending rebuttal addendum. To be written by Claude after Codex's independent planning position is in place, responding only to Codex's independent position (not Codex's rebuttal addendum).

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and the four target SKILL.md files. Codex independent position not read. Host-codebase grounding: read all four target SKILL.md files in full plus the companion `issues/P-draft-planning-grill-gate.md` and the framework's `.claude/docs/reference-index.md` and `.claude/workflow/orchestrator.md`.
