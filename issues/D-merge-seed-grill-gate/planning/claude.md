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

This addendum answers Codex's independent planning position only. Codex's rebuttal addendum (if any) was not read.

### Where Codex sharpens the brief and I concede

**C1. Companion is a folder, not a flat `.md` file; `### Forbidden-pattern guard` heading does not exist.**

Codex is correct on facts. Verified in this worktree: `issues/P-draft-planning-grill-gate/` is a folder containing `planning/` and `implementation/` subfolders. The companion's exclusion list lives in `planning/plan.md` `## Non-Goals` (line 31: "Do not introduce a fixed round count, sequential single-question API, per-question gating loop, or design-tree walking.") and in `## Detailed Checklist` Workstream D items (lines 124–127). There is no literal `### Forbidden-pattern guard` subsection heading in the companion's `planning/plan.md`.

My Direction 3 — "quote the companion `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` exclusion list verbatim" — is therefore unactionable as written. Two things need to land in the synthesized plan:

1. Replace "verbatim copy from companion's `### Forbidden-pattern guard` subsection" with "verbatim lock of the exclusion LIST itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, no fixed minimum round count." The companion's planning brief is one source-of-truth for the same list; the seed report and this issue's own plan are the other. The lockstep-drift sentence remains valuable because the *target* of lockstep is the list, not a heading that does not exist.
2. The stale path string `issues/P-draft-planning-grill-gate.md` appears in this issue's own `planning/plan.md` Inputs Reviewed line, in my Risk 1 / Direction 3 wording, and in `## Framework Anchors` Root Artifacts. All three references must be rewritten to point at `issues/P-draft-planning-grill-gate/planning/plan.md` during synthesis.

**C2. The framework reference-index has no row for the user-global target files.**

Codex's Risk 3 is correct and my independent position should have surfaced this. The four target SKILL.md files live in `~/.claude/skills/` and `~/.codex/skills/`, outside the framework checkout. `.claude/docs/reference-index.md` Related Docs discipline does not apply, and `tamdoma-implement-issue` cannot lean on it for verification. The synthesized implementation plan must call this out explicitly and require direct before/after diffs against the four absolute target paths instead of reference-index Related Docs verification.

### Where I push back on Codex's position

**C3. Variant-divergent trigger sentence is the wrong choice on Codex's own Risk-4 grounds.**

Codex's Recommended Direction (second sharpening) calls for variant-aware trigger language: "In the base variants that means after the bug statement and local-context read. In the Tamdoma variants that means after the framework docs grounding has run." This generates two different trigger sentences across the four target files.

Codex's own Risk 4 reads: "Divergent gate prose would create needless maintenance burden across the Claude and Codex user-global skill sets." The variant-specific trigger sentence Codex recommends is exactly the divergent prose Codex's own Risk 4 warns against. The position is internally inconsistent.

My Direction 4 (byte-identical gate text across all four files, verified by hashing) handles the precondition with one uniform sentence: the gate fires at the head of the seed-write pass after any variant-specific pre-write grounding has completed (docs-grounding where present in the variant). This sentence does not assert docs-grounding *happens* in the base variants; it asserts the gate fires *after* it, which is trivially satisfied when "it" is empty. No fiction is introduced into the base variants, and the four files remain byte-identical.

The byte-identical strictness has one further win Codex's variant-divergent shape forfeits: implementation verification reduces to a single hash check across the four newly-inserted sections. Codex's shape requires per-file textual diffs.

Recommendation for synthesis: lock byte-identical gate text across all four files (my Direction 4), with one uniform precondition sentence that subsumes both variants.

**C4. Premature Auto-Mode termination is a distinct failure mode Codex's position does not engage with.**

Codex's Risk 1 covers over-broad interview behavior drifting into solution design — an in-scope-drift failure. My Risk 2 covers the opposite failure: under Auto Mode the seed-writer self-declares "no material fuzz" prematurely on a fuzzy bug statement, terminating before the operator has a synchronous window to short-circuit.

These are different failures with different mitigations. Codex's "stop at problem definition" boundary controls scope drift but does nothing to stop premature termination. My proposed mitigation — lock six-facet enumeration into `### Gate behavior` so the seed-writer must surface a brief touch on each of the six upstream facets in its first batch even when most are clean — is the cheap operator-readable check against premature termination. The operator can scan six facets in one read and short-circuit on any false-clean facet before drafting starts.

Recommendation for synthesis: both mitigations belong in `### Gate behavior`. Codex's scope boundary, plus my six-facet enumeration. They are additive, not competing.

**C5. The pre-existing dangling `## Locked Text Fragments` reference in the Tamdoma variants needs an explicit out-of-scope home.**

My Risk 3 surfaced that both Tamdoma SKILL.md files end their `## Framework Context Anchor` block with a reference to `## Locked Text Fragments`, `### Forbidden-term scan list` — a section neither file actually contains. This is pre-existing and out of scope for this issue.

Codex's position does not mention it. The silence is not a disagreement, but it leaves a real downstream risk: because this issue introduces a forbidden-pattern guard subsection, an implementing or checking agent could (a) conflate the new `### Forbidden-pattern guard` subsection with the missing `### Forbidden-term scan list`, treating one as the other's home, or (b) treat the dangling reference as a regression this issue introduced.

Recommendation for synthesis: record the dangling reference under `## Doc/Code Tensions` in `planning/plan.md` with explicit out-of-scope framing, citing the line in both Tamdoma variants, so the implementation and check phases do not accidentally absorb it.

### Net synthesis position

Codex's three sharpenings collapse to:

- Per-file edit shape: unchanged from the brief (one new section + one workflow step + four renumbers). Agreed.
- Exclusion-list source-of-truth: Codex wins on facts. Rewrite Direction 3 to lock the LIST verbatim and cite the companion's `planning/plan.md` (folder path), not a missing heading.
- Trigger language: I win on Codex's own Risk-4 grounds. Lock byte-identical gate text with one uniform precondition sentence.

My three contributions Codex's position does not engage with:

- Direction 4 byte-identical gate text (defended above; the verification-by-hash benefit is real).
- Risk 2 six-facet enumeration mitigation (additive to Codex's scope-boundary control; both belong in `### Gate behavior`).
- Risk 3 dangling `## Locked Text Fragments` reference (record under `## Doc/Code Tensions` with explicit out-of-scope framing).

Two further items for the synthesizer to ratify during the `plan.md` rewrite, both flowing from C1/C2:

- Update `planning/plan.md` Inputs Reviewed, `## Framework Anchors` Root Artifacts, and `## Decision Framing` Question 2 to reference `issues/P-draft-planning-grill-gate/planning/plan.md` instead of the flat `.md` path.
- Add a one-line note to the implementation-phase plan that the four target files are outside the framework checkout and that reference-index Related Docs verification does not apply.

### Second-round rebuttal (response to Codex's rebuttal addendum)

Written at the operator's explicit request for a deeper debate round. The workflow's default forbids rebuttal-of-rebuttal loops; this round exists only because the operator asked for it.

**Convergence after Codex's first rebuttal**

Codex's rebuttal addendum converges with my independent position on six of seven topics:

1. Adjacency placement (gate between `## Workflow` and `## Report Structure`) — agreed.
2. Thin-pointer workflow step text — agreed.
3. Five-subsection gate layout (`### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, `### Forbidden-pattern guard`) — agreed.
4. Section-hash verification (conditional on byte-identical wording landing) — agreed.
5. Stale companion-path correction (lock the exclusion list itself, cite the companion's `planning/plan.md` folder path) — agreed (already converged in my first rebuttal).
6. Dangling `## Locked Text Fragments` reference housed as an out-of-scope doc/code tension, no implementation surface expansion — agreed.

Two real disagreements remain.

**R1. The conditional clause on byte-identical parity should be dropped.**

Codex's rebuttal accepts byte-identical parity but adds a conditional: "If synthesis instead wants language that names the Tamdoma preamble directly, then strict byte identity should yield to precise variant behavior."

This conditional leaves a back-door for variant divergence inside the gate text. Codex's own Risk 4 in the independent position reads: "Divergent gate prose would create needless maintenance burden across the Claude and Codex user-global skill sets." Naming the Tamdoma preamble directly inside the Tamdoma-variant gates is exactly the divergent gate prose Codex's own Risk 4 forbids.

There is no synthesis benefit to naming the Tamdoma preamble directly. The uniform precondition sentence Codex itself proposed in its own rebuttal — "the gate fires after any variant-specific pre-write grounding has completed" — already covers both base (no docs-grounding) and Tamdoma (with docs-grounding) cases without naming either preamble. Adopting that sentence makes byte identity unconditional and preserves the hash-check verification benefit Codex agreed to in the same rebuttal.

Recommendation for synthesis: drop the conditional clause. Byte identity is unconditional. The uniform precondition sentence is the canonical phrasing across all four files.

**R2. Six-facet first-batch enumeration is not equivalent to Codex's softened version.**

Codex's rebuttal characterizes my Risk 2 mitigation as "a visible checklist ritual" and proposes instead: "require the seed-writer to scan all facets, ask only material fuzz, and self-declare completion when no material fuzz remains."

The two versions are not equivalent. Codex's softened version is the gate's default behavior — the gate's `### Gate behavior` subsection already requires the seed-writer to scan facets internally and ask only material fuzz. The marginal change Codex's softened version proposes over the default is zero. The marginal change my mitigation proposes is one externally-visible per-facet touchpoint in the FIRST batch only.

The Auto-Mode failure mode my Risk 2 names is precise: when the seed-writer's internal fuzz-scanner produces a false-clean reading on a facet that is actually fuzzy, the operator has no synchronous window to short-circuit. Codex's softened version preserves this failure mode in full — the seed-writer scans internally, finds no fuzz (incorrectly), declares completion, and writes the report. The operator's only window to short-circuit comes AFTER the report has been written, which is more expensive to repair than a partial grill.

My six-facet first-batch enumeration produces one externally-visible artifact: a per-facet fuzz/no-fuzz annotation visible to the operator before drafting begins. Subsequent batches focus on material fuzz only — the cost is bounded to one turn. The operator can read six lines and short-circuit on any false-clean facet before the report is written.

The "checklist ritual" cost Codex names is real but bounded (one turn, six lines). The Auto-Mode pre-write operator window the softened version forfeits is real and unbounded (every false-clean Auto-Mode run produces a report the operator has to repair after the fact).

**Middle-ground concession for synthesis**: require the six-facet enumeration only when the seed-writer emits any questions at all. When the seed-writer's internal scan finds zero material fuzz across all six facets, a compact one-line "no material fuzz across all six upstream facets" declaration suffices. This preserves the Auto-Mode operator-readable artifact when the gate is doing work and honors Codex's "no ritual on clean briefs" intent when the gate is not. This middle-ground variant is what I recommend synthesis adopt.

**Net position after this round**

Six topics have converged. Two remain, and both are small enough that synthesis can resolve them without an operator decision:

- R1 (byte-identical strictness): synthesis should drop Codex's conditional clause; byte identity is unconditional. Codex's own Risk 4 supplies the reasoning.
- R2 (six-facet first-batch enumeration): synthesis should adopt the middle-ground variant — six-line enumeration only when any questions are emitted, compact declaration when none are.

No real forks survive this round.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and the four target SKILL.md files. Codex independent position not read. Host-codebase grounding: read all four target SKILL.md files in full plus the companion `issues/P-draft-planning-grill-gate.md` and the framework's `.claude/docs/reference-index.md` and `.claude/workflow/orchestrator.md`.
- 2026-05-21 — Rebuttal addendum written against Codex's independent planning position only. Codex's rebuttal addendum not read. Re-grounded host-codebase by verifying the companion `issues/P-draft-planning-grill-gate/` is a folder (not a flat `.md`) and that the companion's `planning/plan.md` records the forbidden patterns in `## Non-Goals` and Workstream D checklist items rather than under a literal `### Forbidden-pattern guard` heading. Conceded Codex C1 (companion path / heading-absence) and C2 (reference-index inapplicability). Pushed back on Codex's variant-divergent trigger sentence on Codex's own Risk-4 grounds, defended Direction 4 byte-identical parity, and recommended both Risk 2 (six-facet enumeration) and Risk 3 (dangling `## Locked Text Fragments` reference) land in the synthesized plan.
- 2026-05-21 — Second-round rebuttal written against Codex's rebuttal addendum, at the operator's explicit request for a deeper debate round. Read Codex's rebuttal addendum. Recorded convergence on six topics. Pushed back on Codex's conditional clause for byte-identical parity (R1) on Codex's own Risk-4 grounds. Pushed back on Codex's "checklist ritual" characterization of the six-facet first-batch enumeration (R2) by distinguishing the Auto-Mode pre-write operator window from the gate's default internal-scan behavior; offered a middle-ground variant (six-line enumeration only when any questions are emitted) for synthesis to adopt.
