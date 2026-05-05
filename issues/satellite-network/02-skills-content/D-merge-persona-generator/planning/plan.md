# Planning — Persona Generator

## User Intent Snapshot

- **Requested change**: Author a net-new skill that generates one `01-persona/persona.json` per site in a satellite network. The persona is the primary defense against semantic-tic clustering — every downstream content skill (schema, IA naming, content weaving, image-helper-prompt, dilutor sourcing) inherits its voice from this artifact, so this skill must produce 10 personas per network that are cross-site distinct in archetype, vocabulary, and rhythm without losing per-site internal consistency.
- **Outcome sought**: A skill (working name `arch-define-entity`) that takes (niche, geography, site type, randomization seed, archetype-blacklist) and emits a strict-schema `persona.json` carrying `business_name`, `brand_archetype`, `tone_of_voice`, `writing_instructions`, and `voice_seed`. Ten consecutive invocations against one network produce ten personas whose pairwise paragraph-vector similarity (when used to draft the same dummy paragraph) sits below the audit threshold defined in batch 03.
- **Why this matters now**: This is the first batch-02 leaf in the parallel content swarm. It blocks `randomize-page-anatomy` (tone-aware page naming), `image-folder-bootstrap-and-helper-prompt` (persona-driven image specs), `content-weaver` (whole-content voice), and the cross-site quality audit (banned-word and similarity checks). If persona is loose, every downstream defense weakens.
- **Constraints and exclusions**: No tooling beyond what foundation will ship (the schemas under `.claude/workspaces/seo/blueprints/satellite-network/schemas/` and the per-site template). No live network calls. No reuse target — there is no existing arch-* skill that produces a persona artifact. Must respect the archetype-blacklist passed by the orchestrator (so this skill stays stateless about prior sites).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer one skill with a clear input/output contract over splitting into "name generator + voice generator + archetype assigner." Prefer a small structured `voice_seed` over a free string. Prefer a strict enum archetype taxonomy over an open string.
- **Decision trigger**: Approve this planning brief so the implementation-phase consultants can converge on (a) archetype taxonomy size and modifier mechanism, (b) `voice_seed` structure, (c) name-generation strategy, (d) determinism contract under `(niche, geo, site_type, seed)`.

## Scope

**In scope**

- New skill folder `.claude/skills/arch-define-entity/` (name negotiable in implementation phase) with `SKILL.md`, frontmatter shaped like sibling `arch-create-ia`.
- Persona output schema: a strict draft 2020-12 JSON schema for `01-persona/persona.json` co-located either with the skill or under the foundation blueprint's schema folder (placement decision: open).
- Archetype taxonomy: an enum sized large enough to support 10-site networks without forced collisions. Base set documented in the parent seed (line 156): `family_owned`, `high_tech`, `budget`, `premium`, `eco`, `technical`, `corporate`, `traditional`. Expansion strategy is a decision gate.
- `voice_seed` definition: structured set of stylistic constraints (preferred sentence-length band, preferred clause depth, signature transition vocabulary, banned-word allow/deny list, formality 1-5, sensory-vocabulary preference). Free-string fallback is the simpler alternative.
- Determinism contract: same `(niche, geo, site_type, seed, archetype_blacklist)` inputs always produce the same persona JSON.
- Acceptance harness: a deterministic local test that (1) runs the skill 10 times across a single dummy network with rotating seeds, (2) feeds each persona to a fixed dummy-paragraph prompt, (3) computes pairwise paragraph-vector similarity, (4) asserts every pair is below the threshold defined by the cross-site quality audit (batch 03).

**Out of scope**

- The cross-site quality audit itself (batch 03, `pbn-quality-audit`).
- The orchestrator logic that maintains the archetype-blacklist across sites (batch 06).
- Image generation, schema generation, dilutor sourcing, content weaving — every consumer of `persona.json`.
- Dynamic archetype expansion based on network size > taxonomy size at runtime (decision gate, but implementation deferred unless approved here).

## Non-Goals

- Do not generate the persona's visual identity (logo, color, typography). Those are the design-system picker's and image-folder bootstrap's concern.
- Do not generate content. The skill emits voice instructions only; `content-weaver` consumes them.
- Do not invent a "persona blender" that mixes archetypes. One persona = one archetype + one voice_seed. Variation comes from rotating seeds and blacklist enforcement.
- Do not write to the ledger. The orchestrator is the only writer; this skill emits the artifact and exits.

## Deliverables

1. `.claude/skills/arch-define-entity/SKILL.md` — frontmatter, inputs, outputs, process, validation.
2. `.claude/skills/arch-define-entity/persona.schema.json` (or co-located under foundation's schema folder if synthesis prefers that) — draft 2020-12 strict schema for `persona.json`.
3. `.claude/skills/arch-define-entity/archetypes.json` (or inline in SKILL.md) — the canonical archetype enum and per-archetype voice prior.
4. `.claude/skills/arch-define-entity/process.md` — process kit document (matching the convention of other arch-* skills): how the skill picks an archetype from the unblacklisted set, how it generates `business_name`, how it composes `tone_of_voice` and `writing_instructions`, how it builds `voice_seed`.
5. A documented determinism contract: pseudocode showing how `(niche, geo, site_type, seed, archetype_blacklist)` → persona.
6. Acceptance harness: a runnable check (script or documented procedure) demonstrating 10 distinct personas with low pairwise similarity on a fixed dummy paragraph.

## Inputs Reviewed

- Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md` lines 15-23 (footprint risk register), 153-160 (per-site config block including archetype enum example), 211-214 (per-site template `01-persona/persona.json`), 282-294 (footprint risk register table including LLM tic clustering row), 381-382 (audit acceptance: banned-word list and pairwise paragraph-vector similarity), 421-430 (this leaf's spec).
- Sibling blueprints: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md` for frontmatter shape.
- Sibling skill `arch-create-ia/SKILL.md` for skill frontmatter shape, inputs/outputs convention, and process-kit pattern.
- Foundation leaf decisions in flight: per-site template path (`.claude/workspaces/seo/blueprints/satellite-network/per-site-template/01-persona/`), instance-state path (`.spec/workspaces/seo/satellite-network/<network_id>/sites/<site_id>/01-persona/persona.json`), schema-placement decision (open at foundation; this leaf inherits whatever foundation lands on).

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `arch-define-entity/SKILL.md`, its quickref, or its kit. The skill is generated by `meta-create-skill` invoked through a Task subagent. This brief specifies the **inputs to that handoff**, not file content. All concrete checklist items and decisions below describe values for the handoff fields and post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `arch-define-entity`
- **description** (40-80 words): "Generates one `01-persona/persona.json` per satellite-network site carrying `business_name`, `brand_archetype`, `temperament`, `tone_of_voice`, `writing_instructions`, and a structured `voice_seed`. Deterministic given `(niche, geography, site_type, seed, archetype_blacklist)`. Pushes the LLM into per-site lexical territory via per-site sentence-length band, formality, signature-transition list, and banned-transition list — defending against cross-site semantic-tic clustering at the audit's embedding threshold."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist Sections B–H): validate inputs and resolve persona path; halt if every archetype is blacklisted; pick archetype-temperament cell from the unblacklisted set via seeded PRNG; generate `business_name` from per-archetype name pool via deterministic template; compose `tone_of_voice` and `writing_instructions` from the archetype-temperament voice prior; compose structured `voice_seed` from seeded picks against curated transition pools; assemble `persona.json` and validate against `persona.schema.json`; write artifact and execution log.
- **validation-checks** (distilled from Acceptance Criteria + Done Means): `persona.json` validates against `persona.schema.json`; the determinism contract holds (same input tuple → byte-identical persona); 10 invocations across one dummy network with rotating seeds yield 10 personas whose pairwise paragraph-vector cosine similarity (computed under the threshold inherited from `pbn-quality-audit`) is below threshold; the skill halts cleanly when every archetype is blacklisted.
- **subroutines**: omit (whole-skill default fits — no branches, no repeated units; one input → one artifact). The skill's process is a single linear pipeline whose data files (`archetypes.json`, `name-pools/<archetype>.json`) are post-generation enrichment, not subroutine bodies.

### Direct-authored enrichment files (post-generation edits)

- `persona.schema.json` (placement TBD per Decision 4) — JSON Schema, draft 2020-12, strict.
- `archetypes.json` — 24-cell `(archetype × temperament)` voice prior matrix, hand-curated.
- `name-pools/<archetype>.json` — per-archetype name pool, ≥50 entries, hand-curated.
- `persona.example.json` per site type — reference example, must validate against schema.
- `archive of curated signature-transition + banned-transition pools (~200 entries each)` under `voice-pools/` — hand-curated.
- `kit/quickref.md` (template-stub generated by meta-create-skill) is filled with persona-handoff documentation, the determinism contract, and the threshold-coordination dependency on `pbn-quality-audit`.
- The acceptance harness under `test/` (placement TBD per Decision 6) is direct-authored as a Bun runner; it is not a subroutine.

### Cross-skill considerations

- The cross-site embedding threshold is inherited from `pbn-quality-audit` (Leaf 9), not invented here. The implementation phase coordinates with Leaf 9 to read one canonical threshold value.
- Network config additions (none for this leaf — persona generator's inputs are passed at invocation time, not configured globally) are direct edits to Leaf 1's schema if/when synthesis decides any persona-generator parameter belongs in network config.
- No existing-skill extensions (this leaf does not touch `arch-create-ia`, `write-content`, or any other shipped skill).

### Implementation phase contract

Per the Skill Creation Standard, this leaf's `implementation/plan.md` MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill; verify the generated folder structure; direct-author the enrichment files (schema, archetypes, name pools, voice pools, examples, harness); fill the quickref stub; run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`; record any cross-leaf coordination resolutions (threshold value with Leaf 9, archetype taxonomy with Leaves 4 and 10) in the implementation log.

## Findings

1. **The skill is net-new with no reuse candidate.** Existing arch-* skills are: `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe`. None produce a persona artifact; none take an archetype-blacklist input. Forking one would be more work than starting fresh.
2. **Archetype taxonomy of 8 is insufficient.** The seed shows 8 archetypes (`family_owned`, `high_tech`, `budget`, `premium`, `eco`, `technical`, `corporate`, `traditional`). A network with `network_package=10` and `no_repeat_within_network=true` exhausts the enum exactly. With audit halts that may force re-roll, the enum needs slack — either by enlarging to 16-20 entries or by adding a single modifier dimension (e.g., archetype + temperament: warm/neutral/sharp) that yields 24 effective combinations from 8 base entries.
3. **`voice_seed` as a free string transfers complexity to the LLM at generation time.** The cross-site audit measures paragraph-vector similarity, not narrative voice. A free string says "write warm, write punchy" — but two sites can both be "warm and punchy" and still vector-cluster because the LLM defaults to the same vocabulary. A structured `voice_seed` (sentence-length band, formality, banned-word deny-list per site, signature transitions per site) actively pushes the LLM into different lexical territory per site. The acceptance criterion (pairwise similarity below threshold) is materially easier to hit with structure than with free strings.
4. **Determinism is required by the orchestrator's halt-resume contract.** The blueprint manifest in foundation will commit to halt-on-failure with operator resume. If the persona generator is non-deterministic on the same `(seed, blacklist)` inputs, a resumed run would produce a different persona than the failed run, breaking continuity for sites whose downstream phases already consumed the original persona. So the skill must hash-derive every random choice from `(niche, geo, site_type, seed)`, not call `Math.random()`.
5. **Archetype-blacklist is the orchestrator's responsibility, not the skill's.** This skill must accept the blacklist as input and refuse blacklisted archetypes, but it must not read the ledger or any cross-site state. That keeps the skill testable in isolation and lets the orchestrator decide when to clear the blacklist (e.g., between drip-content cadence rotations in batch 05).
6. **`business_name` collision risk is non-trivial.** Ten fake businesses in one geography risk colliding with real businesses (legal/Maps confusion) or with each other. The skill should generate names from a `(persona_archetype, geo, niche)`-aware pattern, then optionally verify against a quick reality check (no Google query at this layer; verification is the deployer's `cf-domain-purchaser` concern). For v1, document the pattern and let the deployer reject collisions during domain purchase.
7. **The acceptance harness must be runnable by a downstream consultant.** "Pairwise paragraph-vector similarity below threshold" needs a concrete threshold and a concrete vectorizer. Defer the vectorizer choice to the implementation phase, but commit the threshold contract here: pairwise cosine similarity of dummy-paragraph embeddings must be below the value defined by `pbn-quality-audit` (batch 03). The persona generator's acceptance harness re-uses whatever embedding the audit uses, to avoid drift between "passes generation" and "passes audit."

## Decision Framing

The implementation-phase consultants must converge on:

1. **Skill name**: `arch-define-entity` (per seed) vs `arch-define-persona` (more accurate to the artifact) vs `write-persona-seed` (closer to where the artifact is consumed). Recommend `arch-define-entity` for seed continuity unless implementation finds a strong reason to rename.
2. **Archetype taxonomy size and shape**: enlarge enum to ~20 vs base-8 + modifier dimension (e.g., temperament). Trade-off is enum sprawl vs combinatorial complexity.
3. **`voice_seed` shape**: structured object with explicit fields (recommended) vs free string. Trade-off is schema-rigidity vs LLM-flexibility.
4. **Schema placement**: co-locate `persona.schema.json` under the skill folder vs under the foundation blueprint's schemas folder. Trade-off is skill encapsulation vs central schema discovery.
5. **Name-generation algorithm**: deterministic templates (e.g., `{adjective}-{noun}-{geo_token}` from a curated word list) vs LLM emission with seed. Trade-off is reproducibility vs naturalness.
6. **Acceptance harness location**: ship as a fixture under the skill (e.g., `arch-define-entity/test/`) vs ship under the foundation acceptance suite vs document only. Recommend: ship as a fixture under the skill, with a CLI runner.
7. **Banned-word list source**: per-site (skill emits site-specific bans into `voice_seed`) vs network-wide (audit owns one list). Recommend per-site emission so the prompt-side defense and the audit-side detection are decoupled.

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/arch-define-entity/` does not exist.
- [ ] Confirm no existing arch-* skill produces a persona artifact.
- [ ] Confirm sibling skill `arch-create-ia` frontmatter shape and inputs convention so this skill matches.
- [ ] Confirm the foundation leaf's per-site template will land at `.claude/workspaces/seo/blueprints/satellite-network/per-site-template/01-persona/.gitkeep`.

### B. Skill scaffolding

- [ ] Create `.claude/skills/arch-define-entity/SKILL.md` with frontmatter: `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write`, `output-type: artifact`, `workspace: architecture`, `context: fork`, `allowed-tools: [Read, Write]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Declare `inputs.required`: `niche` (string), `geography` (string), `site_type` (enum: `fake_business | review | info_or_blog`), `seed` (integer or hex string), `archetype_blacklist` (array of archetype enum values).
- [ ] Declare `inputs.optional`: `archetype_override` (enum), `business_name_override` (string).
- [ ] Declare `outputs`: `persona_path` (path) — must end in `01-persona/persona.json`.

### C. Archetype taxonomy

- [ ] Decide taxonomy size. Document final enum in `archetypes.json` (or inline).
- [ ] For each archetype, document a one-line voice prior (e.g., `family_owned`: "warm, generational, references local landmarks") that the SKILL uses to build `tone_of_voice` and `writing_instructions`.
- [ ] Document blacklist semantics: skill picks the first archetype from the unblacklisted set whose deterministic seeded position matches the seed; refuses to run if all archetypes are blacklisted.
- [ ] Decide: does the skill accept a non-empty `archetype_override` even if it is in the blacklist? Recommend yes (operator override beats automation).

### D. `persona.json` schema

- [ ] Author `persona.schema.json` (draft 2020-12, `additionalProperties: false`) with: `business_name` (string, regex), `brand_archetype` (enum), `tone_of_voice` (string), `writing_instructions` (string), `voice_seed` (object — structured, see E), `_schema_version` (const).
- [ ] Add `default` for every field that has one.
- [ ] Ship `persona.example.json` for each site type that validates.

### E. `voice_seed` structure

- [ ] Decide: structured object vs free string. If structured, fields:
  - `sentence_length_band`: object `{min, max, target_mean, target_variance}`
  - `formality`: integer 1-5
  - `signature_transitions`: array of 5-10 strings (per site, deterministic from seed) — these are the transitions this site's voice prefers
  - `banned_transitions`: array of 5-10 strings — explicit bans for the LLM-tic words ("Furthermore", "delve", "landscape", "crucial", and the persona's chosen-and-rejected transitions to push lexical diversity)
  - `sensory_preference`: enum (`visual | auditory | tactile | kinesthetic | mixed`)
  - `clause_depth_target`: integer 1-3 (1 = mostly simple sentences, 3 = mostly compound-complex)
- [ ] Document why each field exists (push the LLM into different lexical territory per site).

### F. Name generation

- [ ] Decide: deterministic templates vs LLM emission with seed.
- [ ] If templates: ship a curated word list per archetype, with at least 50 candidates per slot to avoid intra-network collision.
- [ ] If LLM: document the prompt template and the seed-injection strategy.
- [ ] Document collision-handling: if the deterministic generator produces a name colliding with an earlier site in the network, the orchestrator (not this skill) re-rolls with `seed + 1`.

### G. Determinism

- [ ] Document the determinism contract: `persona = f(niche, geo, site_type, seed, archetype_blacklist)`.
- [ ] Ship at least one fixture: input tuple → expected persona JSON.
- [ ] Implement seeded random via a documented PRNG (e.g., a standard hash-based PRNG seeded from `sha256(niche|geo|site_type|seed|blacklist)`).

### H. Acceptance harness

- [ ] Ship a runner under `.claude/skills/arch-define-entity/test/` (or named per repo convention).
- [ ] Runner invokes the skill 10 times with rotating seeds against a fixed niche/geo, accumulates the personas, runs each through a fixed dummy-paragraph prompt, and computes pairwise embedding similarity.
- [ ] Threshold and embedding choice deferred to implementation phase but constrained: must be the same embedding/threshold pair the cross-site quality audit (batch 03) uses, or the audit will halt the network when the persona generator passed.

### I. Documentation and contracts

- [ ] Write `process.md` documenting the order of operations: blacklist filter → archetype pick → name generation → tone/voice composition → voice_seed composition → schema validation → write artifact.
- [ ] Document downstream consumers: every batch-02 sibling reads `persona.json`. Document the consumed fields per consumer to make schema migrations easier later.
- [ ] Document failure modes: empty blacklist set, name generation collision, schema validation failure. Each failure mode emits a structured error the orchestrator can interpret.

### J. Decision gates

- [ ] Resolve skill-name decision in synthesis.
- [ ] Resolve archetype taxonomy decision in synthesis.
- [ ] Resolve `voice_seed` shape decision in synthesis.
- [ ] Resolve schema-placement decision in synthesis.
- [ ] Resolve name-generation algorithm decision in synthesis.
- [ ] Resolve acceptance-harness location decision in synthesis.

## Acceptance Criteria

- A new skill exists at `.claude/skills/arch-define-entity/` (or the synthesized name) with SKILL.md, schema, archetype taxonomy, process kit, and a runnable acceptance fixture.
- `persona.json` validates against `persona.schema.json` for all three site types using shipped examples.
- Determinism: invoking the skill twice with identical inputs produces byte-identical output.
- Blacklist enforcement: invoking with `archetype_blacklist = [enum_member_X]` never produces a persona with `brand_archetype = enum_member_X` (unless `archetype_override` is set).
- Acceptance harness: 10 invocations on `(niche=hvac, geo=phoenix-az, site_type=info_or_blog)` with seeds `1..10` and growing blacklist produce 10 personas; pairwise dummy-paragraph cosine similarity is below the threshold defined by `pbn-quality-audit`.
- Frontmatter validates against the framework's skill schema (whatever the foundation leaf finalizes).

## Done Means

- All deliverables exist on disk under `.claude/skills/arch-define-entity/`.
- The acceptance harness runs locally and passes.
- The skill is discoverable to the orchestrator (the satellite-network blueprint manifest references it by name in the `per-site-loop` phase, even if the orchestrator wiring lands in batch 06).
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Addendum Log

- (none yet — initial planning brief)
