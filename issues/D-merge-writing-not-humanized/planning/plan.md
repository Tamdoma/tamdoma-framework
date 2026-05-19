# Planning Plan: Bind humanizer-contract to write-content's draft-time contract

## User Intent Snapshot

- **Requested change:** Bind `_shared/libraries/humanizer-contract/` as a co-equal write-time contract inside `.claude/skills/write-content/` alongside the existing `libraries/seo-conversion-blueprint.md`, so the writer draft step optimizes for both contracts simultaneously instead of leaving humanization for post-hoc cleanup.
- **Outcome sought:** A fresh `write-content` execution emits draft content that is both SEO-blueprint compliant AND humanizer-contract compliant on the first pass, with the conflict points between the two libraries explicitly reconciled in the framework.
- **Why this matters now:** A real multi-batch `write-content` run produced SEO-compliant copy that was simultaneously AI-tells-dense (~1,973 em-dashes, banned vocab, copula avoidance, signposting, sycophantic tone, multi-cluster long paragraphs across 7 of 9 files). The operator had to inject a mid-phase mini-blueprint humanize pass to bring content to ship-quality. The writer agent has access to humanizer-contract but it is never bound to the draft step, so the writer optimizes only for what is bound.
- **Constraints and exclusions:**
  - Do not weaken any existing `seo-conversion-blueprint.md` contract (anchor patterns, keyword density, semantic clustering, conversion-funnel CTAs, Russian Doll, Token Proximity, paragraph rules).
  - Do not make LLM-judgment the sole enforcement; the deterministic verifier work proposed in the companion seed `P-draft-missing-quality-phase` remains the catch-net.
  - Do not remove `admin-design-mini-blueprint` as an operator recovery valve.
  - Do not bake project-specific brand voice (avoid/use lists from one consumer) into framework files.
  - Do not expand to non-`write-content` writing skills in this issue; siblings (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`) are out of scope here.
- **Decision trigger:** A `write-content` execution under realistic operator conditions emits draft pages whose humanizer-contract violations are typically catchable by the deterministic verifier in a single self-correction pass, instead of requiring an injected mini-blueprint phase.

## Scope

In scope:

1. `.claude/skills/write-content/SKILL.md` — extend `libraries.required` to bind `_shared/libraries/humanizer-contract/INDEX.md` and the new local reconciliation file with `default_load: true`. Update the body sections that name the bound contract surface (Process Step 2 "Load Kit Context", Process Step 4 "Apply SEO Blueprint", Validation Checklist "Content Quality", and Quality Criteria) so both libraries are named as binding write-time contracts.
2. `.claude/skills/_principles/principles-write.md` — add one new section that cross-references humanizer-contract patterns at draft time, with the two-tier distinction between pass-1 hard-fail rules and pass-1 density-capped rules. The existing five principles stay unchanged.
3. `.claude/skills/write-content/subroutines/units/*.md` — every unit subroutine gets one informational line in Step 3 (kit-context loading names the bound humanizer surface plus the reconciliation file) and one mechanical-check line in Step 9a alongside the existing `structure/paragraph-validation` call. No new shared callout file is introduced under `subroutines/units/`.
4. `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Step 5 "Write Batch Summary to Log" gains exactly one new field, `humanizer_contract_version`, sourced from `humanizer-contract/INDEX.md` frontmatter.
5. `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` — new skill-local library that:
   - Enumerates the six concrete conflict points by humanizer paragraph number and SEO principle number, with explicit priority and carve-outs.
   - Quotes the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md`.
   - Pins both library versions (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`) so the future verifier phase can map exceptions to a known version pair.
6. `.claude/docs/reference-index.md` — extend the `write-content/` row's `Related Docs` column to name `libraries/humanizer-seo-reconciliation.md` and `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`, and extend the `_principles/principles-write.md` row's `Related Docs` to include the humanizer contract surface so the live index-to-file linkage no longer drifts.

Out of scope:

- The new deterministic quality-check phase. That belongs to the companion seed `P-draft-missing-quality-phase`.
- Changes to humanizer-contract rule definitions in `.claude/skills/_shared/libraries/humanizer-contract/`.
- Changes to `seo-conversion-blueprint.md` rule definitions.
- `admin-design-mini-blueprint` mechanism stays available as the operator safety valve.
- Changes to sibling writing skills (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`).
- Logging `seo_conversion_blueprint_version` in the batch summary — out of scope for this issue; the verifier reads the SEO blueprint version from the reconciliation file's version pin or from the SEO blueprint frontmatter directly.

## Non-Goals

- Removing or weakening any SEO blueprint principle.
- Replacing the verifier pattern with at-draft enforcement only.
- Adding LLM-judgment-only enforcement with no deterministic backstop.
- Project-specific brand voice baked into framework files.
- Introducing a new placement type under `subroutines/units/` (no `_common-*.md` file).

## Deliverables

1. Updated `write-content/SKILL.md` frontmatter `libraries.required` block plus updated body sections that name humanizer-contract as a co-equal write-time contract.
2. Updated `_principles/principles-write.md` with one new additive section cross-referencing the humanizer-contract pass-1 rule subset, distinguishing pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) from pass-1 density-capped rules, and stating the composition order: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules.
3. Updated `subroutines/units/*.md` (all 16 unit files) with the Step 3 informational line and the Step 9a mechanical-check line. At minimum the high-traffic units (`service-page.md`, `location-page.md`, `core-homepage.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `case-study-page.md`, `commerce-functional.md`, `buying-guide.md`, `category-page.md`, `comparison-page.md`, `product-page.md`, `core-about.md`, `core-contact.md`, `core-pricing.md`, `legal-page.md`) all carry the same uniform shape.
4. Updated `subroutines/batch/batch-writer.md` Step 5 summary block with the new `humanizer_contract_version` field plus a Validation block item: "Batch summary records humanizer-contract version observed".
5. New `write-content/libraries/humanizer-seo-reconciliation.md` enumerating the six concrete carve-outs, quoting the cumulative-signals caveat verbatim, and pinning both library versions.
6. Updated `.claude/docs/reference-index.md` rows for `write-content/`, `_principles/principles-write.md`, and the new reconciliation library, per the Tamdoma framework `tamdoma-implement-issue` docs-index contract.

## Inputs Reviewed

- Portable seed report: `issues/P-draft-writing-not-humanized.md` (the imported source artifact for this issue).
- `.claude/skills/write-content/SKILL.md` — current contract surface; `libraries.required` lists only `seo-conversion-blueprint.md`. Process Step 4 "Apply SEO Blueprint" names the 12 SEO principles only. Validation Checklist's Content Quality section names paragraph structure and CTA vectorization, not humanizer rules.
- `.claude/skills/write-content/subroutines/units/service-page.md` — representative unit subroutine. Step 9a "Paragraph Validation Pass" calls only `structure/paragraph-validation` (sentence length + paragraph rules), not humanizer-contract patterns. Step 3.5 already pulls in `inputs.voice` when `brand_voice_path` is supplied.
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — batch summary block records `batch_id`, unit counts, failed-unit reasons. No `humanizer_contract_version` field.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — confirmed scope is sentence/paragraph length and visual rhythm. Does not enforce humanizer rules.
- `.claude/skills/write-content/libraries/seo-conversion-blueprint.md` — version 6.0, the bound write-time contract today.
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` — version 2.5.1, editor-oriented walkthrough of 29 patterns mirroring Wikipedia's Signs of AI writing.
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — declares 11 rule_ids with pass-1 hard-fail and density-capped severities and an explicit cumulative-signals caveat.
- `.claude/skills/_principles/principles-write.md` — five short principles. Does not currently reference humanizer-contract.
- `.claude/docs/reference-index.md` — confirms `humanizer-contract/` is registered as a shared library "promoted for reuse by audit and copy workflows" and that `write-content/` lists only the `apply-change` shared subroutine in Related Docs. The contract gap the seed describes is visible in the index itself.
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — the live resolver that processes `libraries.required.path`. Relative-path resolution to be verified mechanically at implementation time.
- `.claude/schemas/skill.schema.yaml` — schema source for the `libraries.required` block.

## Inherited Agreements

None. This is a fresh issue. The companion `P-draft-missing-quality-phase` issue is complementary but independent. This issue's scope must remain at-draft-time; the verifier scope belongs to the sibling.

## Findings

1. **The seed report is accurate.** `write-content/SKILL.md` frontmatter `libraries.required` lists only `seo-conversion-blueprint.md`. The body's Process Step 4 "Apply SEO Blueprint" names twelve SEO principles. No reference to humanizer-contract appears anywhere in the skill's contract surface.
2. **`principles-write.md` does not mention humanizer-contract.** It carries five short principles ("Write for the Reader", "Clear Beats Clever", "Every Word Earns Its Place", "Structure Guides the Eye", "Voice Creates Connection"). None bind to a specific rule set, and none reference the shared humanizer library.
3. **Unit subroutines have a paragraph-validation pass, not a humanizer pass.** `service-page.md` Step 9a invokes `structure/paragraph-validation` which validates sentence length and paragraph composition — useful but orthogonal to most humanizer patterns (em-dashes, banned vocab, copula avoidance, sycophantic tone, signposting, chatbot artifacts, knowledge-cutoff hedging).
4. **The humanizer-contract is already framework-grade.** `INDEX.md` registers 11 rule_ids with a pass-1/pass-2 contract, hard-fail vs density-capped severities, calibration state per rule, and an explicit cumulative-signals caveat. It is consumed by `test-audit-backlink-portfolio` via `validation/anti-ai-smell` and is the same library `admin-design-mini-blueprint` references for ad-hoc humanize passes. Binding it into `write-content` reuses an existing framework primitive — it does not invent a parallel one.
5. **`INDEX.md`, not `SKILL.md`, is the right humanizer surface to bind.** `INDEX.md` carries the rule_ids, severity model, calibration state, and cumulative-signals caveat. `SKILL.md` is editor-oriented; it walks through 29 patterns with Before/After examples aimed at editing existing text, not at-draft composition. The at-draft binding wants the contract surface, not the editor walkthrough.
6. **Conflict points are real but bounded.** Six concrete reconciliation points exist: rule-of-three (humanizer §10) vs SEO §2 semantic clustering with three-token windows; significance-inflation (humanizer §1, §7) vs SEO §5 entity-anchoring language; signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs; copula avoidance (humanizer §8) vs SEO §3 SPO Integrity subject framing; hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds; em-dash density (humanizer §14) vs SEO blueprint authorial emphasis. Most non-conflicting humanizer rules (chatbot artifacts, knowledge-cutoff, sycophantic tone, emojis, curly quotes, boldface mechanical use, generic positive conclusions) apply unconditionally and require no carve-out.
7. **Batch-writer logging is silent on contract version.** The per-batch summary at `batch-writer.md` step 4 records `batch_id`, `total_units`, `completed`, `failed`, `skipped`, `failed_units`. There is no contract-version field. Without it, post-hoc audits cannot tell which humanizer-contract version a batch ran under, which matters once thresholds are calibrated.
8. **Path resolution for `libraries.required.path` is relative to the skill folder.** The existing entry `path: libraries/seo-conversion-blueprint.md` resolves to `write-content/libraries/seo-conversion-blueprint.md`, so the shared-library reference is `../_shared/libraries/humanizer-contract/INDEX.md` (one `..` level, not two). Verify mechanically at implementation time against `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` before committing the frontmatter shape.
9. **Brand voice composes underneath the contracts, not above.** `units/service-page.md` Step 3.5 pulls in `inputs.voice` when `brand_voice_path` is supplied. Brand voice shapes rhythm, diction, warmth, and sentence length, but it does not authorize chatbot-artifacts, knowledge-cutoff disclaimers, vague-attribution, or dense clusters of em-dashes and banned vocabulary. The two-tier distinction in the principles section makes this explicit: pass-1 hard-fail rules cannot be overridden by anything; pass-1 density-capped rules give brand voice local discretion on specific choices (which adjective, which sentence break, which hyphen to drop) but never exempt a section from the cumulative-signals threshold.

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
- `.claude/docs/creating-components.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-write.md`

### Root Artifacts

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/schemas/skill.schema.yaml`

## Doc/Code Tensions

- `.claude/docs/reference-index.md` describes `_shared/libraries/humanizer-contract/` as "promoted for reuse by audit and copy workflows" and lists `.claude/skills/_principles/principles-write.md` under its Related Docs column. The live `principles-write.md` does not actually reference humanizer-contract. The index advertises a relationship the live file does not carry. The principles edit in Workstream B resolves the tension.
- The seed report frames step 8a as humanizer-adjacent; the live numbering in `service-page.md` is Step 9a (Paragraph Validation Pass). Implementation work follows the live numbering.
- Resolved terms used in this brief: "binding write-time contract" rather than "draft-time constraint" to match how `seo-conversion-blueprint.md` is currently bound through `libraries.required: default_load: true`; "unit subroutine" rather than "draft step" for the per-page writer files under `subroutines/units/`; "batch writer" for the bounded-parallel agent at `subroutines/batch/batch-writer.md`.

## Judge Synthesis

Both consultants converged on diagnosis and structure: bind humanizer at write time through the existing `libraries.required` primitive; add one short skill-local reconciliation surface; keep `Step 9a` paragraph validation; update `principles-write.md`; add a `humanizer_contract_version` field to the batch log; sync `reference-index.md` in the same edit pass.

Five implementation-shape disagreements existed in Round 1. All five resolved cleanly across Round 2:

1. **Which humanizer file to bind.** Codex argued `INDEX.md` (contract surface with rule_ids, severities, caveat). Claude initially argued `SKILL.md` (editor walkthrough). Codex grounded the argument in what `INDEX.md` actually carries; Claude conceded. The merged plan binds `INDEX.md`.
2. **Relative-path depth.** Codex argued `../_shared/...` (one `..` level, relative to skill folder). Claude wrote `../../_shared/...`. Codex grounded the argument in how the existing `libraries/seo-conversion-blueprint.md` entry resolves; Claude conceded. The merged plan uses `../_shared/libraries/humanizer-contract/INDEX.md`. Resolver behavior still verified mechanically at implementation time against `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`.
3. **Per-unit shape.** Codex originally proposed a shared callout file at `subroutines/units/_common-humanizer-constraints.md`. Claude argued the inline-citation precedent in unit files plus the absence of any `_common-*.md` under `units/` today. Codex retracted in Round 2 ("Claude is right to challenge my proposed `_common-humanizer-constraints.md` shape"). The merged plan uses per-unit inline citation, with one informational line at Step 3 and one mechanical-check line at Step 9a alongside `structure/paragraph-validation`.
4. **Reference-index row placement.** Claude initially placed the reconciliation file under "Shared". Codex argued the file is skill-local (`write-content/libraries/`), not under `_shared/`, so it belongs under the `write-content/` row's `Related Docs` column inside the "Skills" section. Claude conceded. The merged plan extends `write-content/` Related Docs.
5. **Brand voice precedence.** Claude initially framed brand voice as "a third compositional axis above both blueprints". Codex argued brand voice composes underneath the contracts, not above. Claude conceded with one nuance: brand voice can influence the writer's specific choices inside pass-1 density-capped rules (which adjective, which sentence break) but cannot override pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) and cannot exempt a section from cumulative-signals thresholds. The merged plan adopts the two-tier distinction explicitly in the `principles-write.md` new section.

Two of Claude's Round 1 pushbacks survived without contest:

- The reconciliation file enumerates the six concrete carve-outs by humanizer paragraph number and SEO principle number, not a category sort. Codex's category-level summary is the executive prose, not the contract a verifier can act on. Codex confirmed this in Round 2 ("Claude is right that the six carve-outs should stay concrete rather than collapse into my category summary").
- The reconciliation file quotes the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md` to prevent future maintainers from collapsing density-capped rules into a brittle banlist at draft time.

One scope tightening came from Codex: drop `seo_conversion_blueprint_version` from the batch log. The Acceptance Criteria item names only the humanizer contract version. Claude conceded. The batch log change stays minimal — one field, `humanizer_contract_version`. SEO blueprint version is captured in the reconciliation file's version pin.

No real unresolved forks remain after the deeper-debate round. The merged plan is ready to approve.

## Decision

Adopt the merged Round 2 shape as the planning decision:

1. **`libraries.required` binds three entries** in this order: `libraries/seo-conversion-blueprint.md` (unchanged), `../_shared/libraries/humanizer-contract/INDEX.md` (new), `libraries/humanizer-seo-reconciliation.md` (new). All three carry `default_load: true`. Resolver path verified mechanically at implementation time against `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` and `.claude/schemas/skill.schema.yaml`. If the resolver rejects `../_shared/...`, fall back to a one-line transclusion stub under `write-content/libraries/humanizer-contract.md` that single-links the canonical shared library (no rule prose is copied).
2. **`humanizer-seo-reconciliation.md`** is created under `write-content/libraries/`. It does three things only: enumerates the six concrete carve-outs (humanizer §1, §7, §8, §10, §14, §26, §28 against SEO §2, §3, §5, §10), quotes the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md`, and pins both library versions (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`). Format defaults to prose for v1; a YAML carve-out block may be appended later when the companion verifier phase finalizes its shape.
3. **`_principles/principles-write.md`** gains one additive section titled "Avoid AI-tells at draft time". It cross-references the eleven rule_ids in `humanizer-contract/INDEX.md`, distinguishes pass-1 hard-fail rules (cannot be overridden) from pass-1 density-capped rules (cumulative-signal thresholds), and states the composition order: contracts first, brand voice underneath. The five existing principles are unchanged.
4. **Every unit subroutine** (`subroutines/units/*.md`, all 16 files) gets two uniform additions:
   - **Step 3** ("Apply Kit Context"): one informational line naming the bound libraries (`humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`) so the contract surface is visible at the drafting-context moment.
   - **Step 9a** ("Paragraph Validation Pass"): one mechanical-check line alongside the existing `structure/paragraph-validation` call, naming humanizer pass-1 mechanical checks and pointing at the reconciliation file for SEO-blueprint conflicts.
   No new placement type under `subroutines/units/` is introduced. The shape is the same inline-citation pattern unit files already use for `structure/paragraph-validation`.
5. **`subroutines/batch/batch-writer.md`** Step 5 "Write Batch Summary to Log" gains exactly one new field: `humanizer_contract_version`, sourced from `humanizer-contract/INDEX.md` frontmatter. The Validation block on the same file gains an item: "Batch summary records humanizer-contract version observed". No SEO-blueprint version field is added in this issue.
6. **`.claude/docs/reference-index.md`** is updated in the same implementation pass:
   - `write-content/` row's `Related Docs` column gains `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`.
   - `_principles/principles-write.md` row's `Related Docs` column gains `.claude/skills/_shared/libraries/humanizer-contract/` so the live index-to-file linkage no longer drifts.
   - No new row is added under "Shared" for the reconciliation file — it is skill-local.

## Detailed Checklist

### Workstream A — Contract surface

- [ ] `write-content/SKILL.md` frontmatter `libraries.required` adds two new entries in addition to the existing `seo-conversion-blueprint.md` entry: `path: ../_shared/libraries/humanizer-contract/INDEX.md` and `path: libraries/humanizer-seo-reconciliation.md`, each with `default_load: true`.
- [ ] Resolver behavior mechanically verified against `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` and `.claude/schemas/skill.schema.yaml` before committing the frontmatter shape. If `../_shared/...` is rejected, fall back to a one-line transclusion stub at `write-content/libraries/humanizer-contract.md` that points at the canonical shared library.
- [ ] `write-content/SKILL.md` body Step 2 "Load Kit Context" mentions all three bound libraries as required write-time context.
- [ ] `write-content/SKILL.md` body Step 4 "Apply SEO Blueprint" is renamed or split (4a SEO / 4b Humanizer) so humanizer is named as a co-equal write-time contract.
- [ ] `write-content/SKILL.md` Validation Checklist "Content Quality" adds humanizer pass-1 rule-id checks (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells).
- [ ] `write-content/SKILL.md` "Quality Criteria" Strong/Weak content lists are extended to name humanizer compliance.

### Workstream B — Principles

- [ ] `_principles/principles-write.md` gains one new section titled "Avoid AI-tells at draft time" (additive only). The five existing principles stay intact.
- [ ] The new section cross-references the eleven rule_ids in `humanizer-contract/INDEX.md`.
- [ ] The new section names pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) as absolute — cannot be overridden by any other input.
- [ ] The new section names pass-1 density-capped rules (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells) as cumulative-signal rules at draft time.
- [ ] The new section states composition order: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules.

### Workstream C — Unit subroutines

- [ ] Every unit subroutine under `subroutines/units/*.md` (all 16 files: `service-page.md`, `location-page.md`, `core-homepage.md`, `core-about.md`, `core-contact.md`, `core-pricing.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `case-study-page.md`, `legal-page.md`, `product-page.md`, `category-page.md`, `comparison-page.md`, `commerce-functional.md`, `buying-guide.md`) gets one informational line added to Step 3 "Apply Kit Context" naming `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md` as bound libraries.
- [ ] The same 16 unit files get one mechanical-check line added to Step 9a "Paragraph Validation Pass" alongside the existing `structure/paragraph-validation` call, naming humanizer pass-1 mechanical checks and pointing at the reconciliation file for SEO-blueprint conflicts.
- [ ] No new `_common-*.md` file is introduced under `subroutines/units/`.
- [ ] The existing Step 9a `structure/paragraph-validation` invocation remains intact. The humanizer mechanical-check line is additive.
- [ ] A Grep fixture check confirms all 16 unit files carry the same Step 3 line and the same Step 9a line verbatim, to catch drift.

### Workstream D — Batch logging

- [ ] `subroutines/batch/batch-writer.md` Step 5 "Write Batch Summary to Log" gains the `humanizer_contract_version` field, sourced from `humanizer-contract/INDEX.md` frontmatter.
- [ ] The Validation block on the same file gains an item: "Batch summary records humanizer-contract version observed".
- [ ] No `seo_conversion_blueprint_version` field is added in this issue.

### Workstream E — Reconciliation library

- [ ] Create `write-content/libraries/humanizer-seo-reconciliation.md`.
- [ ] Document each of the six concrete carve-outs in plain prose with explicit priority:
  - Rule-of-three (humanizer §10) vs SEO §2 semantic clustering with three-token windows.
  - Significance-inflation phrases (humanizer §1, §7) vs SEO §5 entity-anchoring language.
  - Signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs.
  - Copula avoidance (humanizer §8) vs SEO §3 SPO Integrity subject framing.
  - Hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds.
  - Em-dash density (humanizer §14) vs SEO blueprint authorial emphasis.
- [ ] Quote the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md`.
- [ ] Pin both library versions (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`).
- [ ] Resolution rule for each carve-out: SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token; humanizer wins everywhere else.
- [ ] Format defaults to prose for v1. A YAML carve-out block may be appended later when the companion verifier phase finalizes its consumption shape.

### Workstream F — Docs index sync

- [ ] `.claude/docs/reference-index.md` row for `.claude/skills/write-content/` updates `Related Docs` to include `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`.
- [ ] `.claude/docs/reference-index.md` row for `.claude/skills/_principles/principles-write.md` updates `Related Docs` to include `.claude/skills/_shared/libraries/humanizer-contract/`.
- [ ] No new row is added under "Shared" for the reconciliation file — it stays catalogued via the `write-content/` row.

### Verification and Regression

- [ ] Manual smoke: read `service-page.md` end-to-end after the edit and confirm the contract surface reads coherent with no contradictions between Step 3, Step 9a, and the SEO evidence table at Step 10.
- [ ] Verify `_shared/libraries/humanizer-contract/SKILL.md` is unchanged.
- [ ] Verify `_shared/libraries/humanizer-contract/INDEX.md` is unchanged.
- [ ] Verify `write-content/libraries/seo-conversion-blueprint.md` is unchanged.
- [ ] Verify `admin-design-mini-blueprint/` is unchanged.
- [ ] Verify `structure/paragraph-validation.md` is unchanged.
- [ ] Verify the resolver and skill-shape hooks accept the new frontmatter shape (`bun run hooks:verify` per the workspace dev workflow).

## Acceptance Criteria

1. `write-content/SKILL.md` lists `_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md` as binding write-time contracts alongside `seo-conversion-blueprint.md` in `libraries.required`.
2. `_principles/principles-write.md` cross-references the humanizer pass-1 rule subset at draft time, with the two-tier distinction between hard-fail and density-capped rules explicit.
3. Every unit subroutine names humanizer pass-1 rules at draft time through one informational line at Step 3 and one mechanical-check line at Step 9a. No new placement type under `subroutines/units/`.
4. No SEO blueprint contract is weakened. Where the two libraries could conflict, the framework documents priority and carve-outs in `humanizer-seo-reconciliation.md` with the six concrete carve-outs enumerated by humanizer paragraph number and SEO principle number, and the cumulative-signals caveat quoted verbatim.
5. A future fresh `write-content` execution under realistic operator conditions emits draft content that, in the typical case, passes the deterministic verifier (companion seed's phase) without requiring an injected mid-phase humanize pass for most files.
6. `admin-design-mini-blueprint` is unchanged and remains in the operator's toolbox.
7. Per-batch log records the humanizer-contract version observed via the new `humanizer_contract_version` field.
8. `.claude/docs/reference-index.md` is updated for every touched file in the same edit pass — `write-content/` and `_principles/principles-write.md` rows extended, no new "Shared" row.

## Done Means

The framework's `write-content` skill emits draft pages where AI-tells are absent in the same sense and to the same standard as SEO conversion patterns are present. The two contracts are composed at draft time, not reconciled after the fact. Brand voice composes underneath the two contracts: it can influence specific choices inside density-capped rules but cannot override pass-1 hard-fail rules or exempt a section from cumulative-signals thresholds. The verifier proposed in the companion seed becomes the catch-net for residual semantic-judgment patterns, not the primary humanization mechanism.

## Addendum Log

- Imported from `issues/P-draft-writing-not-humanized.md` (portable seed report).
- Synthesis pass merged both consultant positions plus both rebuttal addendums plus Claude's rebuttal-of-rebuttal under explicit user direction for a deeper debate round. All five implementation-shape disagreements resolved; no unresolved forks remain.
