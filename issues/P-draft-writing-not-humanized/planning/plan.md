# Planning Plan: Bind humanizer-contract to write-content's draft-time contract

## User Intent Snapshot

- **Requested change:** Bind `_shared/libraries/humanizer-contract/` as a co-equal write-time contract inside `write-content` alongside the existing `libraries/seo-conversion-blueprint.md`, so the writer draft step optimizes for both contracts simultaneously instead of leaving humanization for post-hoc cleanup.
- **Outcome sought:** A fresh `write-content` execution emits draft content that is both SEO-blueprint compliant AND humanizer-contract compliant on the first pass, with conflict points between the two libraries explicitly reconciled in the framework.
- **Why this matters now:** A real multi-batch `write-content` run produced SEO-compliant copy that was simultaneously AI-tells-dense (~1,973 em-dashes, banned vocab, copula avoidance, signposting, sycophantic tone, multi-cluster long paragraphs across 7 of 9 files). The operator had to inject a mid-phase mini-blueprint humanize pass to bring content to ship-quality. This is structural — the writer agent has access to humanizer-contract but it is never bound to the draft step, so the writer optimizes only for what is bound.
- **Constraints and exclusions:**
  - Do not weaken any existing `seo-conversion-blueprint.md` contract (anchor patterns, keyword density, semantic clustering, conversion-funnel CTAs, Russian Doll, Token Proximity, paragraph rules).
  - Do not make LLM-judgment the sole enforcement; the deterministic verifier work proposed in the companion seed `P-draft-missing-quality-phase` remains the catch-net.
  - Do not remove `admin-design-mini-blueprint` as an operator recovery valve.
  - Do not bake project-specific brand voice (avoid/use lists from one consumer) into framework files.
  - Do not expand to non-`write-content` writing skills in this issue; siblings (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`) are out of scope here.
- **Decision trigger:** A `write-content` execution under realistic operator conditions emits draft pages whose humanizer-contract violations are typically catchable by the deterministic verifier in a single self-correction pass, instead of requiring an injected mini-blueprint phase.

## Scope

In scope:

1. `.claude/skills/write-content/SKILL.md` — add `humanizer-contract` to `libraries.required` (or an equivalent contract-surface entry) so the writer carries it through context loading the same way `seo-conversion-blueprint.md` is carried today, and update the Validation Contract / Validation Checklist surfaces so both libraries are named as binding write-time contracts.
2. `.claude/skills/_principles/principles-write.md` — extend the writing principles to cross-reference humanizer-contract patterns at draft time, not as a self-audit step.
3. `.claude/skills/write-content/subroutines/units/*.md` — every unit subroutine's draft sequence references a minimum subset of humanizer-contract rules (the regex-able pass-1 rules from `humanizer-contract/INDEX.md`: `em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, `chatbot-artifacts`, `knowledge-cutoff`, `formatting-tells`). Semantic-judgment patterns (rule-of-three, multi-cluster paragraphs) get a draft-time mention with examples.
4. `.claude/skills/write-content/subroutines/batch/batch-writer.md` — per-batch log records the humanizer-contract version observed (currently v2.5.1) so the writer's contract surface is auditable per batch.
5. Reconcile humanizer-contract and `seo-conversion-blueprint.md` where they could conflict. Document priority and carve-outs:
   - rule-of-three (humanizer §10) vs SEO §2 semantic clustering with three-token windows
   - significance-inflation phrases (humanizer §1, §7) vs SEO §5 entity anchoring language
   - signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs
   - copula avoidance (humanizer §8) vs SEO §3 SPO Integrity subject framing
   - hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds
   - em-dash density (humanizer §14) vs SEO blueprint authorial-emphasis usage
6. Decide where the reconciliation lives. Candidates: a new short library file under `.claude/skills/write-content/libraries/` that names both contracts and the carve-outs; or inline notes in `seo-conversion-blueprint.md`. The chosen location is part of the synthesis decision.

Out of scope:

- The new deterministic quality-check phase. That is the companion seed `P-draft-missing-quality-phase`.
- Changes to humanizer-contract rule definitions in `.claude/skills/_shared/libraries/humanizer-contract/`.
- Changes to `seo-conversion-blueprint.md` rule definitions (only carve-out notes are added if reconciliation lives inline).
- `admin-design-mini-blueprint` mechanism stays available as the operator safety valve.
- Changes to sibling writing skills (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`). They compose with humanizer-contract similarly but are tracked separately.

## Non-Goals

- Removing or weakening any SEO blueprint principle.
- Replacing the verifier pattern with at-draft enforcement only.
- Adding LLM-judgment-only enforcement with no deterministic backstop.
- Project-specific brand voice baked into framework files.

## Deliverables

1. Updated `write-content/SKILL.md` frontmatter `libraries.required` block plus updated body sections (Process Step 2 "Load Kit Context", Step 4 "Apply SEO Blueprint", Validation Checklist, Quality Criteria) that name humanizer-contract as a co-equal write-time contract.
2. Updated `_principles/principles-write.md` with a cross-reference section to the 29 humanizer patterns that must be observed at draft time.
3. Updated unit subroutines under `subroutines/units/*.md` with an explicit draft-time humanizer callout listing the regex-able pass-1 rule subset and example fixes. At minimum the high-traffic units: `service-page.md`, `location-page.md`, `core-homepage.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`. The remaining units inherit through a common reference.
4. Updated `subroutines/batch/batch-writer.md` so the per-batch log records `humanizer_contract_version` alongside the existing batch summary fields.
5. A reconciliation surface (location TBD by synthesis) that documents the four-to-six known conflict points between humanizer-contract and SEO blueprint with explicit priority and carve-outs, in a form the future verifier phase can consume without false-flagging.
6. Updated `.claude/docs/reference-index.md` entries for every touched file, per the Tamdoma framework `tamdoma-implement-issue` docs-index contract.

## Inputs Reviewed

- Portable seed report: `issues/P-draft-writing-not-humanized.md` (the imported source artifact for this issue).
- `.claude/skills/write-content/SKILL.md` — current contract surface; `libraries.required` lists only `seo-conversion-blueprint.md`. Process Step 4 "Apply SEO Blueprint" names the 12 SEO principles only. Validation Checklist's Content Quality section names paragraph structure and CTA vectorization, not humanizer rules.
- `.claude/skills/write-content/subroutines/units/service-page.md` — representative unit subroutine. Step 9a "Paragraph Validation Pass" calls only `structure/paragraph-validation` (sentence length + paragraph rules), not humanizer-contract patterns.
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — batch summary block records `batch_id`, unit counts, failed-unit reasons. No `humanizer_contract_version` field.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — confirmed scope is sentence/paragraph length and visual rhythm. Does not enforce humanizer rules.
- `.claude/skills/write-content/libraries/seo-conversion-blueprint.md` — version 6.0, the bound write-time contract today.
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` — version 2.5.1 with 29 numbered patterns mirroring Wikipedia's Signs of AI writing.
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — declares 11 rule_ids with pass-1 hard-fail and density-capped severities and an explicit cumulative-signals caveat.
- `.claude/skills/_principles/principles-write.md` — five short principles. Does not currently reference humanizer-contract.
- `.claude/docs/reference-index.md` — confirms `humanizer-contract/` is registered as a shared library "promoted for reuse by audit and copy workflows" and that `write-content/` lists only the `apply-change` shared subroutine in Related Docs. The contract gap the seed describes is visible in the index itself.

## Inherited Agreements

None. This is a fresh issue. The companion `P-draft-missing-quality-phase` issue is complementary but independent. This issue's scope must remain at-draft-time; the verifier scope belongs to the sibling.

## Findings

1. **The seed report is accurate.** `write-content/SKILL.md` frontmatter `libraries.required` lists only `seo-conversion-blueprint.md`. The body's Process Step 4 "Apply SEO Blueprint" names twelve SEO principles. No reference to humanizer-contract appears anywhere in the skill's contract surface.
2. **`principles-write.md` does not mention humanizer-contract.** It carries five short principles ("Write for the Reader", "Clear Beats Clever", "Every Word Earns Its Place", "Structure Guides the Eye", "Voice Creates Connection"). None bind to a specific rule set, and none reference the shared humanizer library.
3. **Unit subroutines have a paragraph-validation pass, not a humanizer pass.** `service-page.md` Step 9a invokes `structure/paragraph-validation` which validates sentence length and paragraph composition — useful but orthogonal to most humanizer patterns (em-dashes, banned vocab, copula avoidance, sycophantic tone, signposting, chatbot artifacts, knowledge-cutoff hedging).
4. **The humanizer-contract is already framework-grade.** `INDEX.md` registers 11 rule_ids with a pass-1/pass-2 contract, hard-fail vs density-capped severities, calibration state per rule, and an explicit cumulative-signals caveat. It is consumed by `test-audit-backlink-portfolio` via `validation/anti-ai-smell` and is the same library `admin-design-mini-blueprint` references for ad-hoc humanize passes. Binding it into `write-content` reuses an existing framework primitive — it does not invent a parallel one.
5. **Conflict points are real but bounded.** Six concrete reconciliation points exist (rule-of-three vs SEO three-token clusters, significance-inflation vs entity-anchoring language, signposting vs conversion CTAs, copula avoidance vs SPO Integrity subject framing, hyphenated-word-pair vs SEO compound anchors, em-dash density vs blueprint authorial emphasis). Most non-conflicting humanizer rules (chatbot artifacts, knowledge-cutoff, sycophantic tone, emojis, curly quotes, boldface mechanical use, knowledge-cutoff disclaimers, generic positive conclusions) apply unconditionally and require no carve-out.
6. **Batch-writer logging is silent on contract version.** The per-batch summary at `batch-writer.md` step 4 records `batch_id`, `total_units`, `completed`, `failed`, `skipped`, `failed_units`. There is no contract-version field. Without it, post-hoc audits cannot tell which humanizer-contract version a batch ran under, which matters once thresholds are calibrated.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/units/service-page.md` (representative; sibling unit files follow the same shape)
- `.claude/skills/write-content/subroutines/batch/batch-writer.md`
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`
- `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow

- None directly. The phase-lifecycle and orchestrator surfaces are not changed by this issue.

### Principles

- `.claude/skills/_principles/principles-write.md`

### Root Artifacts

- None.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` describes `_shared/libraries/humanizer-contract/` as "promoted for reuse by audit and copy workflows" and lists `.claude/skills/_principles/principles-write.md` under its Related Docs column. The live `principles-write.md` does not actually reference humanizer-contract. The index advertises a relationship the live file does not carry. This issue should resolve the tension by making `principles-write.md` cite humanizer-contract.
- The seed report frames step 8a as humanizer-adjacent; the live numbering in `service-page.md` is Step 9a (Paragraph Validation Pass). Update implementation work to follow the live numbering.
- Resolved terms used in this brief: "binding write-time contract" rather than "draft-time constraint" to match how `seo-conversion-blueprint.md` is currently bound through `libraries.required: default_load: true`; "unit subroutine" rather than "draft step" for the per-page writer files under `subroutines/units/`; "batch writer" for the bounded-parallel agent at `subroutines/batch/batch-writer.md`.

## Decision Framing

Two key decisions:

1. **Where does the reconciliation live?** Options: (a) inline carve-out notes inside `seo-conversion-blueprint.md`; (b) a new short library file `write-content/libraries/humanizer-reconciliation.md` referenced by both contracts; (c) inside `principles-write.md`. Trade-offs: (a) keeps the existing library self-contained but mixes two contracts; (b) is its own primitive but adds a third file the writer must load; (c) is the principles surface and may not be where unit subroutines look.
2. **Does every unit subroutine get an inlined humanizer callout, or do they all reference a single new common section?** Trade-offs: per-unit inlining is explicit but duplicative across 16 unit files; a shared callout is DRY but adds a layer of indirection in already-long unit files.

Both decisions should be resolved by synthesis with input from both consultants.

## Detailed Checklist

### Workstream A — Contract surface

- [ ] `write-content/SKILL.md` frontmatter `libraries.required` adds an entry for `_shared/libraries/humanizer-contract/SKILL.md` (or `INDEX.md` if INDEX is the canonical entry — confirm during implementation) with `default_load: true`.
- [ ] `write-content/SKILL.md` body Step 2 "Load Kit Context" mentions both libraries as required write-time context.
- [ ] `write-content/SKILL.md` body Step 4 "Apply SEO Blueprint" is renamed or extended to "Apply SEO Blueprint and Humanizer Contract" with the same evidence-table expectation generalized appropriately, or the section is split with a clear sequencing rule.
- [ ] `write-content/SKILL.md` Validation Checklist "Content Quality" adds humanizer-contract pass-1 rule-id checks (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells).
- [ ] `write-content/SKILL.md` "Quality Criteria" Strong/Weak content lists are extended to name humanizer compliance.

### Workstream B — Principles

- [ ] `_principles/principles-write.md` gains a section titled along the lines of "Avoid AI-Tells At Draft Time" that cross-references `.claude/skills/_shared/libraries/humanizer-contract/` and names the pass-1 hard-fail rules and the regex-able density-capped rules as draft-time constraints (not self-audit).
- [ ] The five existing principles stay intact; the new section is additive.

### Workstream C — Unit subroutines

- [ ] Decide on per-unit inline callout vs shared callout (synthesis decision).
- [ ] If per-unit: add a "Step 0.9 Humanizer Constraints" or equivalent named step before drafting begins, listing the regex-able pass-1 rules and three short example fixes. Apply to: `service-page.md`, `location-page.md`, `core-homepage.md`, `core-about.md`, `core-contact.md`, `core-pricing.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `case-study-page.md`, `legal-page.md`, `product-page.md`, `category-page.md`, `comparison-page.md`, `commerce-functional.md`, `buying-guide.md`.
- [ ] If shared: add a new `subroutines/units/_common-humanizer-constraints.md` or equivalent, and reference it from each unit's Step 3 "Apply Kit Context" block.
- [ ] Step 9a "Paragraph Validation Pass" remains. It is not replaced. It now becomes one piece of a layered defense (paragraph validation + humanizer pass-1 mechanical check + future deterministic verifier).

### Workstream D — Batch logging

- [ ] `subroutines/batch/batch-writer.md` Step 5 "Write Batch Summary to Log" gains a `humanizer_contract_version` field sourced from the library's frontmatter.
- [ ] The Validation block on the same file gains an item: "Batch summary records humanizer-contract version observed".

### Workstream E — Reconciliation

- [ ] Pick the reconciliation location (see Decision Framing).
- [ ] Document the six conflict points with priority and carve-outs in plain prose, in a form the future verifier phase can consume without false-flagging.
- [ ] Resolve the rule-of-three carve-out so SEO §2 semantic clusters that legitimately use three-token windows are not flagged by humanizer §10.
- [ ] Resolve the entity-anchoring carve-out so SEO §5 anchor language is not flagged by humanizer §1 significance-inflation when the anchor is a genuine brand or service noun.
- [ ] Resolve the signposting carve-out so SEO §10 conversion-funnel transitional CTAs (e.g., "Schedule your service" framing) are not flagged by humanizer §28 signposting.
- [ ] Resolve the copula carve-out so SEO §3 SPO Integrity subject framing remains permitted when humanizer §8 copula-avoidance would otherwise force "is/are" rewrites that flatten SPO.
- [ ] Resolve hyphenated compound modifiers so SEO keyword-anchor compounds are not flagged by humanizer §26.
- [ ] Resolve em-dash density so the writer treats em-dash as default-banned at draft time, with the SEO blueprint's authorial emphasis usage either dropped or routed to commas/periods.

### Workstream F — Docs index sync

- [ ] `.claude/docs/reference-index.md` row for `.claude/skills/write-content/` updates "Related Docs" to include the humanizer-contract path.
- [ ] `.claude/docs/reference-index.md` row for `.claude/skills/_shared/libraries/humanizer-contract/` retains `principles-write.md` in Related Docs (already there) and that linkage becomes accurate after the principles edit.
- [ ] Any new file (e.g., `humanizer-reconciliation.md`) gets a row added to the index.

## Acceptance Criteria

1. `write-content/SKILL.md` lists `humanizer-contract` as a binding write-time contract alongside `seo-conversion-blueprint.md` in `libraries.required`.
2. `_principles/principles-write.md` cross-references the 29 humanizer patterns at the draft-time level, with the pass-1 rule subset named explicitly.
3. Every unit subroutine names humanizer pass-1 rules at draft (either inline or via shared reference).
4. No SEO blueprint contract is weakened. Where the two libraries could conflict, the framework documents priority and carve-outs in a single canonical location.
5. A future fresh `write-content` execution under realistic operator conditions emits draft content that, in the typical case, passes the deterministic verifier (companion seed's phase) without requiring an injected mid-phase humanize pass for most files.
6. `admin-design-mini-blueprint` is unchanged and remains in the operator's toolbox.
7. Per-batch log records the humanizer-contract version observed.
8. `.claude/docs/reference-index.md` is updated for every touched file in the same edit pass.

## Done Means

The framework's `write-content` skill emits draft pages where AI-tells are absent in the same sense and to the same standard as SEO conversion patterns are present. The two contracts are composed at draft time, not reconciled after the fact. The verifier proposed in the companion seed becomes the catch-net for residual semantic-judgment patterns, not the primary humanization mechanism.

## Addendum Log

- Imported from `issues/P-draft-writing-not-humanized.md` (portable seed report).
