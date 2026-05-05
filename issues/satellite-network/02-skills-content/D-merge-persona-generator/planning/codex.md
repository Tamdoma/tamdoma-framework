# Position

Approve the leaf direction, with one contract correction and one synthesis-critical semantic clarification.

The planning brief is right that this must be a net-new skill generated through `meta-create-skill`, not a hand-authored sibling and not an extension of `arch-create-ia`. The repo evidence points the same way: `issues/satellite-network/SERIES.md` requires every new sibling skill in this series to go through `meta-create-skill`, and `.claude/skills/arch-create-ia/SKILL.md` is an IA generator with a real-business architecture contract, not a per-site satellite-network persona artifact writer. The new skill should remain isolated so downstream leaves can consume a stable `01-persona/persona.json` without pulling in unrelated IA or copywriting behavior.

The issue should not defer the core persona-shape decisions to implementation. This leaf is foundational for the rest of batch 02 and batch 03: schema discovery consumes `business_name` and `brand_archetype`; randomize-page-anatomy consumes persona-aware naming; image bootstrap consumes archetype plus temperament; content-weaver consumes `tone_of_voice`, `writing_instructions`, and `voice_seed`; the audit consumes `voice_seed` and paragraph embeddings. If planning leaves the archetype taxonomy, blacklist semantics, and `voice_seed` object shape too loose, every downstream leaf will either guess or build compatibility shims.

The main correction: the brief should not pin generated skill frontmatter to `version: 0.1.0` or `_schema_version: 0.1.0`. `SERIES.md` says generated skill frontmatter comes from `meta-create-skill` templates and uses `_schema_version: "3.0.0"`. The planning contract can specify deviations such as `model`, `workspace`, `allowed-tools`, and `output-type`, but implementation should let the meta-skill template own the generated frontmatter shape.

The main semantic clarification: the brief currently mixes "8 base archetypes" with "10-site no-repeat" and a single `archetype_blacklist`. Those cannot all be true if the blacklist only contains base archetypes. The plan should lock a 24-cell persona taxonomy: 8 base archetype families times 3 temperaments. The output should expose both `brand_archetype` and `temperament`, and the selection/blacklist contract should operate on the effective pair. That gives the orchestrator enough unique persona signatures for a 10-site network while still letting downstream consumers collapse back to the base archetype when they need price range, logo family, or schema behavior.

# Recommended Direction

Generate `.claude/skills/arch-define-entity/` through `meta-create-skill`, then direct-author the skill-owned data, schemas, examples, and fixture runner as post-generation enrichment.

Use the name `arch-define-entity`. It is less literal than `arch-define-persona`, but the parent seed and sibling planning briefs already refer to `arch-define-entity`; preserving that name avoids cross-leaf churn. The `description` should make clear that the output is `01-persona/persona.json`, so discoverability does not depend on the name alone.

Lock the persona output schema in this planning phase:

- `_schema_version`: const string for the persona artifact, separate from the skill frontmatter schema version.
- `persona_id`: deterministic stable id derived from the input tuple and selected persona signature.
- `business_name`: deterministic synthetic name.
- `brand_archetype`: 8-value base enum.
- `temperament`: 3-value enum.
- `tone_of_voice`: short prose summary for humans and downstream prompt assembly.
- `writing_instructions`: concrete constraints for content generation.
- `voice_seed`: structured object.

Make `voice_seed` structured, not a free string. Required fields should include sentence length band, formality, vocabulary register, clause depth target, sensory preference, signature transitions, banned transitions, idiom allowance, contraction preference, and paragraph rhythm. These are not decorative metadata; they are the levers that prevent downstream LLM content from falling back into the same default sentence shapes and transition vocabulary.

Store enrichment files inside the generated skill folder under conventional subfolders:

- `data/persona.schema.json`
- `data/archetypes.json`
- `data/name-pools/<brand_archetype>.json`
- `data/voice-pools/transitions.json`
- `data/voice-pools/banned-transitions.json`
- `examples/persona.<site_type>.json`
- `test/` or the repo's nearest accepted fixture-runner convention, decided in implementation after checking existing generated-skill test layout

Keep schema discovery centralized by reference, not by relocating the owned schema. The persona generator owns `persona.schema.json`, because it owns the artifact. The foundation or audit can reference that schema path; copying the schema into the blueprint schema folder risks drift unless the framework already has a schema-sync mechanism for skill-owned artifacts.

Use deterministic template-based generation for `business_name`, not LLM emission with seed. A seeded LLM prompt is not a deterministic function across model revisions. Name naturalness can come from curated pools and templates; reproducibility is the harder invariant and should win here.

Make the acceptance harness coordinate with `test-audit-pbn-network` instead of inventing its own semantic threshold. The audit leaf owns `cross_site_semantic_similarity_threshold`, `embedding_provider`, `embedding_model_id`, and the comparison payload contract. This leaf should prove it produces 10 diverse personas and, where the audit comparison fixture is available, run the same pairwise semantic check. It should not hard-code a threshold or an embedding provider.

# Risks

1. **Blacklist ambiguity can break the 10-site promise.** If the blacklist blocks only 8 base archetypes, the tenth site cannot be unique. If it blocks too broadly, the skill halts even though unused temperament cells remain. The plan must define whether blacklist entries are base families or effective `(brand_archetype, temperament)` cells.

2. **A free-string `voice_seed` would create a false sense of safety.** The audit measures actual generated prose similarity, not whether two personas sound different in abstract. Structured lexical and rhythm controls are needed so content-weaver has machine-readable instructions it can enforce and record.

3. **Threshold ownership can drift.** The persona generator should not carry its own similarity threshold. The audit planning brief already states that cross-site semantic thresholds live in `pbn-network-config.json` and are owned by `test-audit-pbn-network`. Duplicating that value here would create pass-in-generation/fail-in-audit behavior.

4. **Generated-skill template details can go stale in this plan.** The current checklist still names frontmatter values that conflict with the series standard. Planning should specify the handoff fields and post-generation enrichment only; the template should own boilerplate.

5. **Name pools can become the new footprint.** If every archetype has a small or mechanically obvious name pool, the network avoids prose clustering while exposing name-template clustering. The plan should require enough per-archetype pool size and enough template variety to support re-rolls.

6. **Structured data consumers need stable field names.** Schema discovery, image bootstrap, randomize-page-anatomy, drip cadence, and content-weaver already point at persona fields. Late schema churn after this leaf will cascade.

# Simpler Alternative

The simplest acceptable version is a whole-skill generated by `meta-create-skill` with no subroutines, a 24-cell `(brand_archetype, temperament)` matrix, deterministic name templates, and a compact structured `voice_seed`. It should omit runtime network checks, omit dynamic taxonomy expansion, omit live business-name collision lookup, and omit a separate name-generator skill.

Do not split this into "name generator", "archetype assigner", and "voice generator" in v1. The artifact has one owner, the input tuple is small, and the downstream contract is clearer when `persona.json` is assembled and schema-validated in one place.

# Checklist

- [ ] Keep the issue rooted in `P-draft-persona-generator` until both consultant positions and both rebuttal addendums are present.
- [ ] In synthesis, correct generated-skill frontmatter expectations to align with `SERIES.md` and `meta-create-skill` templates.
- [ ] Lock the skill name as `arch-define-entity` unless the peer position surfaces a stronger cross-leaf naming reason.
- [ ] Define persona taxonomy as 8 base archetype families times 3 temperament variants.
- [ ] Define blacklist semantics against effective persona cells, with explicit behavior when all cells are exhausted.
- [ ] Add `persona_id` and `temperament` to the canonical persona schema if synthesis keeps the 24-cell direction.
- [ ] Keep `brand_archetype` as a stable base-family field for downstream schema, image, price-range, and layout consumers.
- [ ] Require structured `voice_seed`; reject the free-string option for this issue.
- [ ] Require deterministic template-based `business_name` generation from curated pools.
- [ ] Put skill-owned schema and data files under the generated skill folder, preferably `data/`, and have external leaves reference the path rather than copying it.
- [ ] Make the acceptance harness inherit threshold/provider/model details from `test-audit-pbn-network` or the shared network config contract.
- [ ] Add fixture checks for byte-identical reruns on the same input tuple.
- [ ] Add fixture checks for blacklist exclusion and all-cells-exhausted halt behavior.
- [ ] Add fixture checks proving examples for all supported site types validate against `persona.schema.json`.
- [ ] File or preserve cross-leaf coordination notes for schema discovery, randomize-page-anatomy, image bootstrap, content-weaver, drip cadence, and pbn-quality-audit.

## Rebuttal Addendum

Claude and Codex broadly agree on the important shape: use `meta-create-skill`, keep `arch-define-entity`, make this a whole-skill generator with direct-authored enrichment files, use an 8 base archetype times 3 temperament matrix, require structured `voice_seed`, avoid ledger reads, and inherit the semantic-similarity threshold from the audit leaf. That convergence is strong enough that synthesis should not reopen free-string voice, enlarged flat enums, or manual SKILL authoring.

The main correction to Claude's position is that the creation-path correction must be carried all the way through the concrete checklist. Claude correctly says `SKILL.md` is generated by `meta-create-skill`, but the Recommended Direction and Checklist still prescribe exact generated frontmatter such as `version: 0.1.0` and `_schema_version: 0.1.0`. That conflicts with `SERIES.md`, which says `meta-create-skill` owns generated frontmatter and uses the current template shape. Synthesis should remove hard-coded frontmatter versions from this leaf and instead specify the handoff values that matter: `name`, `description`, `output-type`, omitted `subroutines`, and any intentional deviations like `model`, `workspace`, and allowed tools.

I agree with Claude's schema-placement conclusion, but would tighten the path. The schema should live with the producer skill, not in the foundation schema folder. However, `SERIES.md` describes skill-owned schema files as `data/<name>.schema.json`, and existing skill conventions put contract/data files under skill-owned kit/data-style folders rather than loose at root when they are enrichment artifacts. Synthesis should prefer `.claude/skills/arch-define-entity/data/persona.schema.json`, with `archetypes.json`, name pools, and voice pools also under `data/`. This gives downstream leaves one canonical producer-owned path without cluttering the generated skill root or creating a foundation-schema copy.

Claude's 24-cell taxonomy is the right answer, but the blacklist contract needs one more explicit decision. If `archetype_blacklist` contains only base archetypes, the 24-cell model still collapses back to 8 usable slots. If it contains effective cells, the orchestrator can blacklist `family_owned:warm` while leaving `family_owned:neutral` available. Synthesis should either rename the input to `persona_signature_blacklist` or define `archetype_blacklist` entries as structured effective cells. The top-level output should still expose `brand_archetype` and `temperament` separately so downstream consumers can choose the level of detail they need.

Claude's acceptance-harness design is directionally right, but the stubbed dummy-paragraph responder must not become the semantic proof. A deterministic stub can prove the harness wiring, blacklist progression, and schema validity; it cannot prove real-model prose will avoid embedding clusters. The real semantic acceptance must reuse the audit leaf's embedding provider/model/threshold contract, or be explicitly marked as deferred until the audit fixture exists. Otherwise this leaf could produce a green test that does not predict the real `test-audit-pbn-network` halt behavior.

Two small contract details should be cleaned up in synthesis. First, this leaf and Claude's position use `site_type = review`, while sibling briefs use `review_or_comparison`; the persona generator should align with the foundation/site-type enum rather than introducing a local synonym. Second, Claude leaves a narrow opening for LLM-emitted `tone_of_voice` and `writing_instructions` with caching. I would close that for v1: compose both fields deterministically from the 24-cell voice prior and seeded pool choices. The persona artifact is upstream of every resume-sensitive downstream phase, so deterministic composition is simpler than explaining which generated prose was cached, where, and when it is allowed to change.

Net: Claude's position should be adopted with these edits. The merged plan should lock the shared direction, strip stale generated-frontmatter specifics, put enrichment contracts under skill-owned `data/`, make blacklist entries effective persona cells, align the site-type enum with the rest of the satellite-network series, and treat stubbed similarity checks as harness validation rather than real semantic evidence.

## Second Rebuttal Addendum

Claude's rebuttal moves the phase closer to synthesis rather than farther from it. I accept the major concessions Claude names: remove generated-frontmatter version pins, make blacklist entries effective cells, add `persona_id`, lock the cross-leaf persona schema in planning, and move enrichment files under `data/` and `examples/`. Those points no longer need debate.

The remaining live disagreement is the `voice_seed` field count. Claude argues for six fields and calls my ten-field shape over-curated. I agree that synthesis should avoid top-level fields that downstream consumers cannot enforce, but I would not treat all four extra fields as equally redundant. `vocabulary_register` is probably redundant with `formality`; `idiom_allowance` and `contraction_preference` can be represented through voice pools or writing instructions. `paragraph_rhythm`, however, is not fully captured by sentence length and clause depth. Two voices can share the same sentence band and clause depth while differing in paragraph alternation, list frequency, and opening cadence. That said, this issue should optimize for a stable v1 contract, so the merged plan can adopt Claude's six required fields and reserve `paragraph_rhythm` as a named future audit-driven extension if batch 03 proves sentence-level controls are insufficient.

Claude's universal-ban split is right, but it should be expressed as a consumer contract, not as a hidden merge step. The persona schema should keep `voice_seed.banned_transitions` for site-specific bans, while the skill-owned data should also expose `data/voice-pools/universal-bans.json`. Downstream `content-weaver` and `test-audit-pbn-network` should union universal bans with site-specific bans explicitly and record both sources in their manifests. That prevents duplicated per-site JSON while keeping the ban source visible enough to debug.

On `persona_id`, Claude is right to pin the selected cell into the hash, but I disagree with excluding all selection context without qualification. If `business_name_override` or cell override is supplied, the id must either include the final emitted `business_name` and selected cell or the ledger must persist an override hash beside the id. The simpler v1 rule is: derive `persona_id` from the final normalized emitted identity fields, not from the whole input path: `sha256(site_type|niche|geography|business_name|brand_archetype|temperament|persona_schema_version)`. That makes the id follow the artifact that downstream consumers join on, while blacklist order remains irrelevant.

The cell override naming should be cleaned up in synthesis. I prefer `persona_signature_override` over `cell_override`, because "cell" is implementation language from the taxonomy matrix and will read oddly in operator-facing handoffs. The blacklist should likewise be `persona_signature_blacklist`, with entries shaped as `{ brand_archetype, temperament }`. That names the actual contract without leaking the internal table metaphor.

Net of the second round: adopt Claude's six-field `voice_seed` as required v1, add `universal-bans.json` as a separate producer-owned data source, derive `persona_id` from the final emitted identity fields, and rename blacklist/override inputs around `persona_signature`. Those edits preserve the simpler contract Claude wants while keeping the downstream audit/debug hooks Codex was trying to protect.

## Addendum Log

- 2026-05-05: Initial independent planning position written from `planning/plan.md` and live repo context. `planning/claude.md` was not read.
- 2026-05-05: Rebuttal addendum written after reading `planning/plan.md`, Codex's position, and Claude's independent position only.
- 2026-05-05: Second rebuttal addendum written after the user explicitly requested a rebuttal of Claude's rebuttal.
