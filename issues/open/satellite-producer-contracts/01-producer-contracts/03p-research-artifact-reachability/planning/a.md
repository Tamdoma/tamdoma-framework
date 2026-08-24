# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture all scanned; material fuzz: none. Risk/rollout posture is operator-locked in `planning/plan.md` `## Addendum Log` (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes) and every claim below takes it.

### C1 — `allowed_prep` is not what excludes the producer, so W1 as written cannot work

- Recommendation: Withdraw "add the research subroutine to the prep-scope allowed set" as the mechanism. The exclusion is a partition prefix guard, not a list omission.
- Evidence: `.claude/hooks/validation/validate-parallel-execution.ts:isAllowedPrepSubroutine` returns `false` for every id that does not start with `prep/` before it ever consults `allowed_prep`; `.claude/hooks/validation/validate-parallel-execution.ts:validateUnitExecutionEntries` then blocks any entry outside `batch/*`, `units/*`, or an allowed prep with `PARALLEL_EXECUTION_MANDATE_VIOLATION` whenever the skill declares `unit_execution.batching`, which `.claude/skills/write-content/SKILL.md:unit_execution` does.
- Smallest safe change: none on its own. This claim only redirects C2 and C4; adding `research/page-section-intelligence` to `.claude/skills/write-content/SKILL.md:unit_execution.allowed_prep` would be a dead edit.
- Verify: `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` — the allowed-prep section asserts the prefix behavior directly.

### C2 — The producer is already contractually reachable from prep scope as a startup step

- Recommendation: Treat Step 0.7 as reachable and stop spending the leaf on reachability alone.
- Evidence: `.claude/skills/write-content/SKILL.md:Subroutine Execution Contract` states the skill runs Step 0 and any Step 0.x startup steps before targeted dispatch, and `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` repeats that instruction verbatim in the dispatch prompt. `.claude/skills/write-content/SKILL.md:Step 0.7` is a Step 0.x startup step naming `research/page-section-intelligence`.
- Smallest safe change: none. The defect is downstream of production.
- Verify: read the two anchors above and confirm neither routes Step 0.7 through `handoff.subroutines`.

### C3 — The decisive break is routing: the artifact's path is never handed to its consumer

- Recommendation: Make this the leaf's primary defect, in place of the brief's reachability framing.
- Evidence: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 2.6` reads content research only when `content_research_path` is provided, and its frontmatter declares that key `optional`. `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` omits `content_research_path` from `inputs` entirely. The producer writes `_content-research.yaml` to the content output directory per `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Output`; nothing derives the consumer's input from that location.
- Smallest safe change: add `content_research_path` to the canonical prep handoff inputs in `.claude/workflow/orchestrator/parallel.md`, resolved from `output_path`.
- Verify: `bun run hooks:verify` after promoting the key per C4; the handoff-schema path checks fail on a prep handoff missing it.

### C4 — The host already owns a deterministic gate for exactly this mismatch; reuse it instead of authoring a refusal

- Recommendation: Promote `content_research_path` from `optional` to a variant-required path input keyed on the prep subroutine, so the mismatch is refused before dispatch rather than logged after it.
- Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:activeVariantInputs` evaluates `inputs.variants[].when` against the handoff's `subroutines` array and enforces that variant's `required` entries; `.claude/skills/write-content/SKILL.md:inputs.variants` already uses that exact shape seven times for `units/*` targets. `.claude/hooks/validation/validate-handoff-schema.ts:resolveInPhaseInputProvenance` additionally satisfies a required path input from an earlier subroutine's declared `outputs_written` inside the same handoff.
- Smallest safe change: one `variants` entry on `.claude/skills/write-content/SKILL.md` with `when: {subroutines: ["prep/extract-unit-specs"]}` and `required: [content_research_path]`, plus the same key in the subroutine frontmatter's `required` block.
- Verify: `bun run hooks:verify` — a prep handoff without the key must be rejected by `validate-handoff-schema`, and the canonical example in `.claude/workflow/orchestrator/parallel.md` must pass.

### C5 — The advisory floor is worse than the brief states: on local projects the null logs nothing at all

- Recommendation: Do not raise the severity of the depth scan. Retire `content_research` from it and let C4's gate carry the failure.
- Evidence: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` scopes its incident set to `product-page`, `category-page`, `buying-guide`, `comparison-page`, `solution-page`, and `industry-page` only. A local-business project writes `service-page`, `location-page`, `core-*`, and `legal-page` units, so a blanket-null `content_research` produces no `DATA GAPS` row of any severity, not even `info`. The same section classifies `null` as "no data source available", which is indistinguishable from "a source existed and was never routed".
- Smallest safe change: remove `content_research` from the Step 6.5 incident-set table; the field can no longer be null once C4 lands, and a value-derived severity cannot express a routing failure.
- Verify: inspect `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` and confirm no depth-field row names `content_research`.

### C6 — The declared consumer named in `SKILL.md` does not exist

- Recommendation: Correct the declaration to name `prep/extract-unit-specs`, and fence the writer-side hop out of this leaf with a named follow-up.
- Evidence: `.claude/skills/write-content/SKILL.md:Step 0.7` states `_content-research.yaml` is "consumed by unit writers as optional context". A content search for `content_research` across `.claude/skills/write-content/subroutines/units/`, `subroutines/batch/`, and `kit/` returns zero hits; the only reader anywhere in the repository is `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 2.6`, which projects it into the unit spec's `inputs.content_research` block that no unit writer reads.
- Smallest safe change: one sentence in `.claude/skills/write-content/SKILL.md:Step 0.7` naming the real consumer. Wiring unit writers to read `inputs.content_research` is a separate contract change across sixteen unit subroutines and belongs to its own issue.
- Verify: `bun run docs:audit-drift` plus a content search for `content_research` under `subroutines/units/` returning zero.

### C7 — The producer must declare its output before any gate can see it

- Recommendation: Give `page-section-intelligence.md` the standard subroutine frontmatter, including `outputs_written`.
- Evidence: `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` opens at `# Subroutine:` with no frontmatter, so it declares no inputs and no outputs; `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` is the live schema for that block and `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` is a working instance. `.claude/docs/reference-index.md` carries a row for `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` and none for the research producer or its artifact.
- Smallest safe change: add the frontmatter block and one `reference-index.md` row for the producer, following the neighboring row's column shape.
- Verify: `bun run docs:audit-drift` and `bun run hooks:verify`.

# Recommended Direction

Reframe the leaf from reachability to routing. The producer already runs as a startup step; what fails is that its artifact's path is never handed to `prep/extract-unit-specs`, and the consumer declares that path optional. Promote the key to variant-required, route it in the canonical prep handoff, declare the producer's output, and retire the depth-scan row that pretended to cover this.

# Simpler Alternative

Considered and rejected: leave everything optional and only raise the Step 6.5 severity from `info` to `warning`, as the brief's W3 asks. It fails on C5 — for the local-business scope that produced the observed symptom, the field is not in the incident set at all, so raising a severity that never fires changes nothing. It also leaves a value-derived signal standing in for a routing contract, which is the defect class the series exists to close.

Considered and adopted in part: doing nothing about the unit writers (C6). That hop is real but is a sixteen-file contract change, and `decline_new_stores` plus `smallest_safe_change_bias` put it outside this leaf.

# Checklist

- Ground first: `.claude/hooks/validation/validate-handoff-schema.ts` (`activeVariantInputs`, `resolveInPhaseInputProvenance`), `.claude/hooks/validation/validate-parallel-execution.ts` (`isAllowedPrepSubroutine`, `validateUnitExecutionEntries`), `.claude/skills/write-content/SKILL.md` frontmatter `inputs.variants`, `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`.
- Add the prep-scoped `inputs.variants` entry requiring `content_research_path`. Basis: C4.
- Flip the same key to required in the `extract-unit-specs.md` frontmatter and Step 2.6 prose, with a named HALT following the existing `MISSING_INPUT: wireframes_path` shape in that section. Basis: C4.
- Route `content_research_path` in `.claude/workflow/orchestrator/parallel.md` `#### Prep Phase Handoff`. Basis: C3.
- Add frontmatter with `outputs_written` to `page-section-intelligence.md`. Basis: C7.
- Drop the `content_research` rows from the Step 6.5 incident-set table. Basis: C5.
- Correct the consumer sentence in `SKILL.md` Step 0.7. Basis: C6.
- Add `reference-index.md` rows for the producer and the artifact. Basis: C7.
- Leave the parallel-execution mandate hook, the targeted-change lane, the content-depth advisory in `test-content-quality`, and every unit writer untouched.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where the producer runs relative to prep dispatch | Keep it a Step 0.x startup step; do not make it a dispatch target | The mandate hook rejects non-`prep/` partitions before `allowed_prep` is read, so a dispatch target requires changing a shared enforcement hook that three other batching skills depend on | If routed as a dispatch entry instead, every `unit_execution.batching` skill inherits a relaxed partition guard and the mandate stops being deterministic | C1, C2 |
| F2 | What makes the blanket-null state fail | A variant-required handoff input enforced by `validate-handoff-schema` | The refusal then fires before any spec is written, on an existing deterministic surface, rather than after a whole project is generated | If left to a prose HALT inside Step 2.6 alone, the failure depends on an LLM honoring prose and the project is already half-produced when it fires | C3, C4 |
| F3 | What happens to the Step 6.5 depth scan | Remove `content_research` from the incident set rather than raise its severity | Its `null`/`[]` classification cannot distinguish an unrouted input from an absent source, and it does not cover the local-business unit types at all | If the severity is raised instead, local-business projects still emit nothing and the leaf ships believing it fixed the silence | C5 |
| F4 | The always-produced invariant in the producer | Keep and enforce it by declaring `outputs_written`, do not withdraw it | The invariant is true of the subroutine's own contract; what was missing is a machine-readable declaration of it | If withdrawn, degraded-mode runs may legitimately produce nothing and the consumer's required input becomes unsatisfiable | C7 |
| F5 | The unit-writer hop | Out of scope; correct the declaration only | Sixteen unit subroutines would need a new spec-field read, which is a separate deliverable class under the locked strict defaults | If wired here, the leaf's diff crosses into `style-enforcement-asymmetry`'s file set and breaks the series' disjoint-files claim | C6 |

## Outside Frame

The canonical prep handoff in `.claude/workflow/orchestrator/parallel.md` also omits `wireframes_path`, which `.claude/skills/write-content/SKILL.md:inputs.required` declares required and `extract-unit-specs.md:Step 2.6` HALTs on. That is the same routing-omission shape as C3 but a different key, and it belongs to whoever owns the prep handoff example rather than to this leaf. Recording it as evidence, not as a row.

The waiver the brief's W3 asks for has no host precedent that fits: `.claude/skills/write-content/SKILL.md:Validation Contract` states this skill does not accept an `accept_all_and_advance` handoff input, and the only exception primitive is the per-paragraph `pv-skip` comment, which has no analogue for a missing artifact. Under `decline_new_stores` I am not proposing a waiver mechanism; a project that genuinely cannot research passes `research_status: domain_only`, which the producer already emits and which satisfies the required input.

## Grounding Anchors

- `.claude/hooks/validation/validate-parallel-execution.ts` - the partition guard that actually excludes the producer from dispatch.
- `.claude/hooks/validation/validate-handoff-schema.ts` - variant-required input enforcement and in-phase producer/consumer provenance.
- `.claude/skills/write-content/SKILL.md` - prep-scope routing, Step 0.7, and the `inputs.variants` pattern to reuse.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - the consumer, its optional input, and the Step 6.5 severity scan.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` - the producer, its output, and the always-produced invariant.
- `.claude/workflow/orchestrator/parallel.md` - the canonical prep handoff and the mandate carve-out.
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` - the subroutine frontmatter schema for `outputs_written`.
- `.claude/docs/reference-index.md` - lookup index rows present for the consumer, absent for the producer.
- `.claude/docs/llm-context.md` - skill/subroutine/phase vocabulary.

## Doc/Code Tensions

- `.claude/skills/write-content/SKILL.md:Step 0.7` claims `_content-research.yaml` is consumed by unit writers; no unit subroutine reads `content_research`. Live code wins: the only consumer is `prep/extract-unit-specs`.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` states the artifact is always produced; nothing in the skill, the hooks, or the blueprint asserts it, and no index row records it.
- `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff` shows a canonical example missing `wireframes_path`, which the skill manifest declares required.
- `planning/plan.md` `## Recommended Direction` names the prep-scope allowed set as the fix surface; `validate-parallel-execution.ts:isAllowedPrepSubroutine` shows that surface is never reached for a `research/` id.

## Rebuttal Addendum

### Rebuttal Round 1

**A1 — b-F1 (C2).** Choice adopted, mechanism contested. Routing the existing producer before extraction is right, but `unit_execution.allowed_prep` is not the surface that excludes it: `.claude/hooks/validation/validate-parallel-execution.ts:isAllowedPrepSubroutine` returns `false` for any id not prefixed `prep/` before it reads `allowed_prep` at all, so adding `research/page-section-intelligence` to `.claude/skills/write-content/SKILL.md:unit_execution.allowed_prep` is a dead edit that changes no dispatch outcome. The producer is already reachable as the Step 0.7 startup step; b-C2's second half — hand the produced path into extraction through the existing prep sequence with no new operator input — is the live half and is my C3.

**A2 — b-F2 (C4, C6).** Contested as the primary boundary. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` is prose an LLM executes; no hook asserts its Step 6.5 or any halt inside it, so an aggregate guard there is enforced only by the model honoring prose. `.claude/hooks/validation/validate-handoff-schema.ts:activeVariantInputs` is executing code that already enforces variant-required inputs against `handoff.subroutines`, and `.claude/skills/write-content/SKILL.md:inputs.variants` already uses that shape. Timing decides it too: b's guard fires after every spec is assembled, which is the observed symptom's own timing — a whole project produced, then a report. A pre-dispatch input requirement makes the state unreachable instead of detected, and it makes b-C4's "at least one spec exists" vacuity guard unnecessary, since there is no empty-project edge case before dispatch.

Residual b-F2 covers that my gate does not: an artifact that is present but carries no `page_types` entry matching the project's unit types. That is real and narrow. It belongs in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 2.6`, where the file is already parsed into `content_research_by_type`, not in a post-assembly scan.

**A3 — b-F5 (C3).** Converged, and b's rationale strengthens mine. `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` plus the `research_status: complete | degraded | domain_only` field in its `## Output` do make degraded research a schema-shaped artifact, which retires the risk I recorded on F4 — a required input stays satisfiable in degraded mode. It is not sufficient on its own: that producer file opens at `# Subroutine:` with no frontmatter, so it declares no `outputs_written`, and `.claude/hooks/validation/validate-handoff-schema.ts:resolveInPhaseInputProvenance` cannot satisfy the consumer's required path from it. Keep b's clarification and add the declaration; the invariant is prose until something machine-readable asserts it.

**A7 — b-F3 (C5). Contest.** `content_research_waiver` with `reason` and `decided_by` is a new operator-facing store, and `decline_new_stores` is operator-locked in `planning/plan.md` `## Addendum Log`. The escape it buys already exists in the host: a project that cannot research emits `research_status: domain_only`, which `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` guarantees and which satisfies a required path input. What a waiver would uniquely permit is proceeding with no artifact at all — the exact state this leaf exists to make unreachable. This contests the brief's W3 as well as b-F3; my `## Outside Frame` carries the same objection.

**A8 — b-F4 (C6). Adopt.** Per-page nulls stay valid spec values, and the non-`content_research` depth rows in Step 6.5 keep reporting them unchanged.

**A9 — b-F6 (C7). Adopt.** Confirmed live: `.claude/docs/reference-index.md` carries a row for `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` and none for the producer or `_content-research.yaml`. Same conclusion as my C7, same surface, no new documentation location.

**A10 — b-F7 (C8). Adopt, with the gate narrowed.** `framework:verify` exists (`package.json:framework:verify`) but chains roughly eighty suites and is the merge gate, not the per-edit loop. The gates that actually bind this leaf's diff are `bun run hooks:verify` — it runs `test:handoff-fixtures`, which is where a variant-required input is proven — and `bun run docs:audit-drift` for the index rows. b's scenario list is adopted as written; run it against those two, then `framework:verify` once before merge.

**A11 — b `## Outside Frame`. Adopt.** Every exclusion listed matches the brief's `## Constraints And Exclusions` or my position. Add one: the parallel-execution mandate hook itself stays untouched, per my C1 — three other `unit_execution.batching` skills depend on its partition guard.
