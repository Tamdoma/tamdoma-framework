# Position

The planning brief is directionally right: the seed-write workflow needs an operator-intent grounding gate before it reframes a local symptom as a portable framework issue. The current seed skills move straight from "read the user's bug statement" and "inspect only local context" into identifying the failed framework contract, so there is no explicit step that forces the seed-writer to resolve material fuzz before writing the seed report. The framework vocabulary treats skills as bounded workers that produce one class of deliverable, and the seed-issue deliverable is the portable framework-owned issue report, so problem-definition clarity belongs inside the seed skill's own workflow rather than being deferred to consult-issue (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The smallest good change is still one new `## Seed Grill Gate` section plus one inserted workflow step in each of the four user-global seed skill files. The base variants and Tamdoma variants share the same six-step `## Workflow` shape today, while the Tamdoma variants add a docs-first `## Framework Context Anchor` before the base seed workflow. That means the gate can be wired at the same numbered workflow position in all four files, with one sentence in the gate section saying that variant-specific docs grounding, when present, runs first. This preserves the Tamdoma anchor surfaces and keeps the four edits structurally parallel.

I would tighten one part of the brief before implementation: do not require a literal copy from the companion issue's `### Forbidden-pattern guard` subsection unless synthesis confirms that exact subsection still exists. In this worktree, the companion planning-grill issue is a folder at `issues/P-draft-planning-grill-gate/planning/plan.md`, and the current plan records the forbidden patterns in prose and checklist items, not under a literal `### Forbidden-pattern guard` heading. The implementation contract should lock the exclusion list itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, and no fixed minimum round count.

This should remain a skill-instruction change, not a report-format change. The seed report structure should stay stable because downstream consult-issue import expects the seed as a portable pre-planning artifact, and the existing report sections already provide the durable capture surface for the clarified symptom, expected behavior, violated framework intent, ownership boundary, and broken systemic contract (`.claude/workflow/orchestrator.md`, `.claude/docs/framework-overview.md`).

# Recommended Direction

Implement the planning brief with three synthesis refinements.

First, keep the per-file edit shape minimal and identical:

- Insert workflow step 3 as `Seed grill pass` between current steps 2 and 3.
- Renumber the existing steps 3 through 6 to 4 through 7 without rewriting their text.
- Add `## Seed Grill Gate` immediately after `## Workflow` and before `## Report Structure`.
- Use the five planned subsections: `### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, and `### Forbidden-pattern guard`.

Second, make the gate's trigger language variant-aware without changing the Tamdoma docs-grounding sections. The gate should say that it fires at the head of the seed-write pass after any variant-specific pre-write grounding has completed. In the base variants that means after the bug statement and local-context read. In the Tamdoma variants that means after the framework docs grounding has run. This matches the docs-first contract of the Tamdoma skill without editing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`).

Third, replace "literal copy from the companion `### Forbidden-pattern guard` subsection" with "literal reuse of the companion exclusion list as currently represented in the companion planning issue." The wording should still be identical across all four seed files, but the source of truth should be the list of excluded patterns, not a heading that is not present in the current companion folder.

The gate content should make these commitments explicit:

- The gate covers only upstream problem-definition facets: observed symptom, expected behavior, violated framework intent, framework ownership, and broken systemic contract.
- It does not shape recommended direction, acceptance criteria, constraints, sanitized evidence, implementation approach, or report formatting.
- It can ask zero batches when the bug statement is already clear.
- It can ask multiple batched-by-facet question rounds when the bug statement is fuzzy.
- It terminates when the seed-writer self-declares no remaining material fuzz, with operator short-circuit available.
- It fires under Auto Mode because the seed skill's core deliverable is a correctly understood framework issue, while post-grill drafting can still proceed automatically.
- It leaves no separate capture artifact and does not echo the raw interview transcript into the report.

# Risks

The main risk is over-broad interview behavior. If the gate text says "relentless" without a bounded facet list, the seed-writer could drift into solution design or acceptance-test negotiation. The brief's upstream-section boundary is the right control: the gate must stop at problem definition and let the existing report sections carry the clarified result.

The second risk is stale companion-path language. The seed-grill plan still names `issues/P-draft-planning-grill-gate.md`, but the live companion artifact in this worktree is the issue folder `issues/P-draft-planning-grill-gate/planning/plan.md`. If implementation tries to copy a missing `### Forbidden-pattern guard` subsection from the stale path, verification will become fuzzy. Synthesis should record that the current source is the companion planning issue's exclusion list.

The third risk is editing user-global files outside the framework checkout. The framework reference index maps framework checkout surfaces, while these four target skills live under `~/.claude/skills/` and `~/.codex/skills/`, so implementation verification cannot rely on the reference index's Related Docs row for touched files (`.claude/docs/reference-index.md`, `.claude/docs/architecture.md`). The plan should require direct before/after checks against the four absolute target files.

The fourth risk is unnecessary divergence between base and Tamdoma variants. The Tamdoma variants need one extra sentence about docs grounding running first; they do not need a different gate model. Divergent gate prose would create needless maintenance burden across the Claude and Codex user-global skill sets.

# Simpler Alternative

A simpler alternative is to add only one sentence to `## Workflow` step 2: "If the problem definition is fuzzy, ask clarifying questions before continuing." I do not recommend it. It would be cheap, but it would not define scope, Auto Mode behavior, capture format, or forbidden interview patterns. The current issue exists because a vague implicit expectation is not enough; the seed-writer needs a small, explicit gate contract.

The recommended path is still low-complexity: one section and one workflow step per file, no new artifact, no report-structure change, no new schema, and no consult-issue edits.

# Checklist

- [ ] During synthesis, update the decision framing so the companion source is `issues/P-draft-planning-grill-gate/planning/plan.md` unless a flat seed report is restored.
- [ ] During synthesis, lock the forbidden-pattern guard to the exclusion list itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, and no fixed minimum round count.
- [ ] Keep all four target-file edits structurally identical: workflow step insertion, step renumbering, and one new `## Seed Grill Gate` section.
- [ ] Preserve the base seed report structure exactly.
- [ ] Preserve `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, and `## Handoff To Consult Issue` exactly.
- [ ] Preserve all Tamdoma docs-grounding sections exactly.
- [ ] Verify the new gate text explicitly limits itself to upstream problem-definition facets.
- [ ] Verify the new gate text explicitly excludes solution shaping and transcript capture.
- [ ] Verify Auto Mode still runs the gate.
- [ ] Verify the four new gate sections match structurally and do not create variant-specific behavior beyond the docs-grounding precondition sentence.

## Rebuttal Addendum

Claude's independent position is strong on the structural implementation shape. I agree with its adjacency recommendation: the inserted workflow step should be a thin pointer, and `## Seed Grill Gate` should live immediately after `## Workflow` and before `## Report Structure`. That placement keeps the seed skill readable and preserves the existing report contract. I also agree that implementation should verify the new gate section across all four files with a direct extraction/hash check if the final wording can be made byte-identical.

My main disagreement is with Claude's Direction 3 and Checklist B as written: they still depend on opening `issues/P-draft-planning-grill-gate.md` and copying a literal `### Forbidden-pattern guard` subsection. In this worktree, that flat file is not present; the companion exists as `issues/P-draft-planning-grill-gate/planning/plan.md`, and its current plan records the forbidden patterns across prose and checklist items rather than as a literal source subsection. Synthesis should not preserve a verification step that points implementers at a missing path. The safer merged decision is: lock the exclusion list itself verbatim in the synthesized plan, then require the four seed files to reuse that exact list. That preserves Claude's mechanical parity goal without depending on a stale artifact shape.

I partially agree with Claude's byte-identical parity recommendation, but only if the wording is generic enough to cover both base and Tamdoma variants. The four new gate sections can be byte-identical if `### Gate scope` says the gate fires after any variant-specific pre-write grounding has completed. That single phrase covers "nothing extra" in base seed-issue and docs grounding in tamdoma-seed-issue without changing the Tamdoma anchor sections. If synthesis instead wants language that names the Tamdoma preamble directly, then strict byte identity should yield to precise variant behavior. The framework vocabulary already treats base and Tamdoma as different skill variants, and the Tamdoma variant's docs-first anchor remains a real precondition (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

I would also soften Claude's Risk 2 mitigation. Requiring the seed-writer to enumerate all six facets in the first batch, even when most are clean, risks turning the gate into a visible checklist ritual. The planning brief's lower-complexity intent is better served by requiring the seed-writer to scan all facets, ask only material fuzz, and self-declare completion when no material fuzz remains. When questions are needed, grouping them by facet is the right shape. When no questions are needed, a compact no-fuzz declaration is enough; the report's upstream sections become the durable capture surface.

Claude's Risk 3 observation about the dangling `## Locked Text Fragments` reference in the Tamdoma preamble is useful, but it should stay out of this implementation scope. The plan explicitly forbids edits to `## Framework Context Anchor`, and the discovered dangling reference predates this issue. Synthesis can record it as an out-of-scope doc/code tension so check-issue does not mistake it for a regression, but the implementation plan should not repair it here.

Recommended merged path: adopt Claude's adjacency, thin-pointer workflow step, five-subsection gate layout, and direct section-hash verification; adopt Codex's stale-companion-path correction and scope-bounded Auto Mode wording; record the pre-existing Tamdoma dangling-reference tension without expanding the edit surface.

### Second Rebuttal Addendum

Claude's rebuttal resolves the largest factual disagreement: the companion path is a folder, not a flat seed file, and there is no literal `### Forbidden-pattern guard` subsection to copy. That concession should become the synthesis baseline. The implementation contract should name the live companion source as `issues/P-draft-planning-grill-gate/planning/plan.md` and lock the exclusion list itself, not a nonexistent heading.

On trigger wording, Claude's rebuttal mostly reframes my position rather than opposing it. I do not need variant-divergent gate prose. A byte-identical gate section is acceptable if it uses the uniform phrase "after any variant-specific pre-write grounding has completed." That phrase is precise enough for both base and Tamdoma variants: base variants have no extra pre-write grounding, while Tamdoma variants have the docs-first anchor preamble. Synthesis should adopt byte-identical section text if that generic phrase is used, because it improves verification without lying about either variant.

The remaining disagreement is Claude's proposed six-facet visible enumeration under Auto Mode. I still think that overshoots the issue's "least lines, least complexity, least mental-model burden" constraint. The gate should require the seed-writer to scan every upstream fuzz class internally, but it should not require a visible six-item clean checklist before every seed report. That would make the no-question path noisy, and the plan explicitly allows zero batches for a clean bug statement.

The better merged rule is: if material fuzz exists, ask batched questions grouped by upstream facet; if no material fuzz exists, self-declare completion in one compact sentence before drafting. This preserves the anti-premature-termination guard because the seed-writer must make an explicit no-fuzz declaration, but it avoids turning clean inputs into a ritualized inspection table. It also keeps capture transient: the durable artifact remains the rewritten upstream seed-report sections, not a visible pre-report audit block.

On the dangling `## Locked Text Fragments` reference, I agree with Claude's rebuttal only as a synthesis-recording point. It belongs in `planning/plan.md` `## Doc/Code Tensions` as pre-existing and out of scope. It should not add any implementation task beyond preserving the Tamdoma anchor sections byte-identically.

Final Codex recommendation for synthesis: take Claude's byte-identical gate-section verification, take Codex's stale-path correction, and replace Claude's six-facet visible enumeration requirement with "scan all upstream fuzz classes; ask only material facet-batched questions; otherwise make one compact no-fuzz self-declaration."

## Addendum Log

- 2026-05-21 - Initial independent planning position written from `planning/plan.md`, framework grounding docs, the four live user-global seed skill files, `issue-series-structure.md`, and the live companion planning-grill plan. Claude's peer consultant file was not used as an input to this position.
- 2026-05-21 - Second rebuttal addendum written after explicit operator request for a rebuttal-of-rebuttal. Read Claude's rebuttal addendum and kept the response scoped to the remaining synthesis forks: byte-identical trigger wording, Auto Mode facet enumeration, stale companion source path, and the pre-existing Tamdoma `## Locked Text Fragments` dangling reference.
