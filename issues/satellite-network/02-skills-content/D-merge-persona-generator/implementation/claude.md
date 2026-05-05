# Position

The planning brief is unusually thorough for an implementation phase to inherit — every cross-leaf contract (skill name, taxonomy, schema fields, `voice_seed` shape, `persona_id` derivation, blacklist semantics, harness tier split, universal-bans split, frontmatter ownership) is already bound. So the implementation phase is not where contracts get debated; it is where the planning decisions hit disk against the **`SERIES.md` Skill Creation Standard** and against the actual `meta-create-skill` handoff schema.

That said, the planning brief leaves three implementation-level gaps that are NOT optional. They are the difference between "the LLM follows process-steps and approximates the persona" and "the artifact is byte-identical across runs." If the implementation phase does not resolve them, the determinism acceptance criterion fails on the first re-run.

**Gap 1: the deterministic core must live in a TypeScript script, not in `SKILL.md` prose.** `meta-create-skill` generates a SKILL.md whose body is procedural instructions for an LLM (the orchestrator's invoking model) to follow. The planning brief locks "zero LLM calls in v1" and "byte-identical determinism," but an LLM interpreting prose like "compute `sha256(niche|geo|site_type|seed|brand_archetype|temperament)` truncated to a stable prefix" cannot produce byte-identical output across runs in any reliable sense. The only way to honor both rules simultaneously is to put every deterministic decision (PRNG seed, cell pick, name template fill, transition picks, persona_id) in a Bun TypeScript script under `scripts/`, and have the generated `SKILL.md` procedural body do exactly two things: (a) validate the handoff JSON, (b) invoke the script via Bash and verify the output. The LLM does no math, no string composition, no hashing, no schema validation — those are all the script's job. The skill is "deterministic via tooling," not "deterministic via instruction." This is the only design that satisfies the planning Decision 13 contract.

**Gap 2: the script's entry contract must match `meta-create-skill`'s handoff envelope.** Every skill in this series receives `$ARGUMENTS = handoff-json-path` (per `meta-create-skill` v3 frontmatter `argument-hint: "[handoff-json-path]"` and per `SERIES.md` step 3 of the implementation contract). So the script's signature is `bun scripts/generate-persona.ts <handoff-json-path>`. The script reads the handoff, resolves `handoff.inputs.{niche, geography, site_type, seed, archetype_blacklist}` and `handoff.inputs.{archetype_override?, business_name_override?}` and `handoff.outputs.persona_path`, executes deterministic composition, validates against `data/persona.schema.json`, writes the artifact, writes the execution log to `handoff.outputs.log_path`, and emits `DONE\nLog: <log_path>` exactly per the meta-skill `Final Verification` shape. The implementation phase composes this contract and the SKILL.md procedural body around it.

**Gap 3: the Tier-2 stub test must fail loudly, not silently.** The planning brief says the harness ships with a `// inherits threshold from pbn-quality-audit; pin in implementation log` marker plus "a Tier-2 integration test stub that fails until those values are wired." The implementation tactic that actually delivers this is: a Bun test file that calls `throw new Error("Tier-2 threshold not yet wired from pbn-quality-audit (Leaf 9)")` unconditionally until Leaf 9 publishes `pbn-network-config.schema.json` with `cross_site_semantic_similarity_threshold`, `embedding_provider`, `embedding_model_id`. A `t.skip()` or `if (!process.env.LEAF9_READY) return` would silently pass and defeat the dependency declaration. The implementation phase ships the failing stub, the test runner reports it as a failure in the `bun test` summary line, and the operator who runs `framework:verify` sees the dependency has not yet been resolved. The `package.json` test script must include this leaf's harness in its sweep so the failure surfaces in CI.

Beyond those three gaps, the implementation work is execution against `SERIES.md`'s 7-step contract for every leaf in this series. The `SERIES.md` contract is binding and explicit: compose handoff → write to `.spec/orchestrator/handoffs/<id>.json` → spawn Task subagent invoking meta-create-skill → verify generated artifacts → run framework verification → apply enrichment edits → re-run framework verification. The implementation phase MUST follow that order. Skipping the verification gate between scaffold-generation and enrichment-editing is the most common way to ship a broken skill: if `meta-create-skill` generates a file shape this brief does not expect (e.g., a partitioned skill where this brief expects whole-skill), enrichment edits land in the wrong locations and the post-enrichment `skills:scan` fails with cascading file-shape errors.

The implementation review lenses I am applying internally and the issues I am flagging out of them:

- **QA and repro**: The Tier-1 harness must run from a single `bun test` (or equivalent) command, exit non-zero on any failure, and its assertions must be load-bearing — not soft-warnings. Each acceptance-criteria item from the planning brief becomes one named test case.
- **Systems and regression**: After every enrichment edit (schema, archetypes, name pools, voice pools, examples, harness, quickref body), `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` must all pass. The implementation log records the verification gate for each enrichment edit batch.
- **Security and exploitability**: Inputs `niche`, `geography`, `business_name_override` are operator-supplied strings that go into a hash and into a JSON artifact. No `eval`, no shell-template injection, no `JSON.parse` on operator strings. Schema validation at the boundary is the only defense; it must be strict (`additionalProperties: false`, regex on `business_name`, regex on `persona_id`, length bounds on every string) and run on both inputs (handoff payload) and outputs (persona artifact).
- **Scale and bottlenecks**: 10 personas per network is trivial. The real cost is curation of `data/voice-pools/transitions.json` (~200 entries), `data/voice-pools/banned-transitions.json` (~200 entries), `data/voice-pools/universal-bans.json` (~50-100 entries), `data/name-pools/<brand_archetype>.json` × 8 (≥50 candidates per slot per archetype = 400+ entries minimum). This curation is the largest single cost in the implementation phase and the implementation log must explicitly record where the entries were sourced (LLM-emitted curation seed plus operator review, or hand-authored, or imported from a public reference).
- **Intent and root-cause alignment**: The skill is the LLM-tic defense for the network. Every concrete deliverable maps to either (a) deterministic composition of one persona, (b) cross-site lexical territory pressure, or (c) acceptance proof that the first two work. Anything that does not serve one of those three is scope creep at the implementation level.
- **DRY and patch-vs-refactor**: This is net-new — there is no `arch-*` skill that produces a persona artifact, no patch path. The only DRY concern is at the consumption boundary: `content-weaver` unions `voice_seed.banned_transitions` with `data/voice-pools/universal-bans.json` at prompt-assembly time. The implementation phase MUST document that union explicitly in `kit/quickref.md` and (because it is consumed by another skill) in `SERIES.md` so Leaf 10 can implement against a stable contract.

The biggest implementation risk is **silent contract drift between this leaf's enrichment files and what `meta-create-skill` actually scaffolds**. The leaf assumes meta-skill produces a whole-skill scaffold (no `subroutines/` partitions) because the handoff omits `subroutines`. If meta-skill returns a partitioned scaffold for any reason, every direct-author path under `data/`, `examples/`, `scripts/` may land outside the expected structure and the post-enrichment scan fails. The implementation phase MUST verify the generated folder shape (Step 4 of the SERIES.md contract is non-negotiable here) before any enrichment edit.

# Recommended Direction

## A. Execute the SERIES.md 7-step implementation contract in order, verbatim

Per `issues/satellite-network/SERIES.md` ("Implementation phase contract for every leaf in this series"), the implementation phase MUST execute these steps in this order. No reordering, no fast-pathing.

1. **Compose the meta-create-skill handoff JSON** from the planning brief's Creation Path section. Concrete shape below in step A.2.
2. **Write the handoff** to `.spec/orchestrator/handoffs/<id>.json` where `<id>` is `arch-define-entity-creation` or similar.
3. **Spawn a Task subagent** invoking `.claude/skills/meta-create-skill/SKILL.md` with the handoff path as `$ARGUMENTS`.
4. **Read the meta-skill execution log**, verify `.claude/skills/arch-define-entity/SKILL.md`, `.claude/skills/arch-define-entity/kit/quickref.md`, `.claude/skills/arch-define-entity/scripts/.gitkeep` exist, and verify the scaffold is whole-skill (no `subroutines/` folder created).
5. **Run framework verification**: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`. All three must pass.
6. **Apply enrichment edits** (concrete list in section B below).
7. **Re-run framework verification** and record the verification gate result in the implementation log.

### A.2. The meta-create-skill handoff JSON

The handoff envelope follows `meta-create-skill`'s `$schema: handoff-v1` plus the field set from the planning brief Creation Path section. Approximate shape:

```json
{
  "$schema": "handoff-v1",
  "objective": "Generate a new arch-define-entity skill that emits one 01-persona/persona.json per satellite-network site, deterministically and without LLM calls in v1.",
  "inputs": {
    "name": "arch-define-entity",
    "description": "Generates one 01-persona/persona.json per satellite-network site carrying persona_id, business_name, brand_archetype, temperament, tone_of_voice, writing_instructions, and a structured six-field voice_seed. Deterministic given (niche, geography, site_type, seed, archetype_blacklist); emits zero LLM calls in v1. Pushes the LLM into per-site lexical territory via per-site sentence-length band, formality, signature-transition list, and banned-transition list — defending against cross-site semantic-tic clustering at Leaf 9's embedding threshold.",
    "output-type": "artifact",
    "process-steps": [
      "Validate the handoff JSON against handoff-v1 and resolve handoff.inputs.{niche, geography, site_type, seed, archetype_blacklist} plus handoff.outputs.persona_path.",
      "Invoke scripts/generate-persona.ts via Bash with the handoff JSON path; the script performs all deterministic composition.",
      "Read the script's execution log; verify persona.json exists at handoff.outputs.persona_path and validates against data/persona.schema.json.",
      "Emit DONE plus the log path in the meta-skill final verification shape; do not perform any string composition, hashing, or schema validation in the SKILL.md procedural body."
    ],
    "validation-checks": [
      "persona.json validates against data/persona.schema.json (additionalProperties: false, strict enums, regex on business_name and persona_id).",
      "Determinism: two invocations with identical (niche, geography, site_type, seed, archetype_blacklist) produce byte-identical persona.json.",
      "Cell-level blacklist: invoking with archetype_blacklist = [{brand_archetype: X, temperament: Y}] never produces persona.brand_archetype = X AND persona.temperament = Y.",
      "All-cells-exhausted halt: 24-entry blacklist halts cleanly with a structured error the orchestrator can interpret.",
      "Zero LLM calls inside the skill's process pipeline (verified by code inspection of scripts/generate-persona.ts and absence of any LLM-tool import)."
    ]
  },
  "outputs": {
    "log_path": ".spec/orchestrator/handoffs/arch-define-entity-creation.log.json"
  },
  "deviations": {
    "model": "opus",
    "workspace": "architecture",
    "tools": "Read, Write, Bash",
    "allowed-tools": ["Read", "Write", "Bash"],
    "disable-model-invocation": true,
    "argument-hint": "[handoff-json-path]"
  }
}
```

Note the `tools` and `allowed-tools` deviation from the planning brief Decision 3: the SKILL.md procedural body invokes `scripts/generate-persona.ts` via `Bash`, so `Bash` MUST be in the tools list. The planning brief listed `Read, Write` only; this is an implementation correction that the synthesized `plan.md` should reflect. (The Rebuttal Addendum will tag this for synthesis.) Without `Bash`, the script cannot run and the deterministic core has no execution path.

`subroutines` is omitted because every required input is present and `meta-create-skill` Direct Mode then selects `phases/whole-skill-default`, producing a whole-skill scaffold (per `meta-create-skill/SKILL.md` "Dispatch and Local Planning" section).

## B. Enrichment edits (post-generation, in order)

Each enrichment lands as a separate edit followed by a `bun run skills:scan --json` gate (the partial verification — full `framework:verify` only at the end). Order matters: schema first so examples can validate against it, examples before harness so harness assertions have something to check.

### B.1. Schema first: `data/persona.schema.json`

Draft 2020-12, `$id: persona.schema.v1`. Required fields:

- `_schema_version` (const string `"1.0.0"`).
- `persona_id` (string, regex `^[a-f0-9]{16}$` for a 16-hex-char truncated SHA-256 prefix; document derivation in description: `sha256(niche|geo|site_type|seed|brand_archetype|temperament)` first 16 hex chars; blacklist deliberately excluded from the hash).
- `business_name` (string, regex `^[a-z0-9-]+$`, 3-64 chars).
- `brand_archetype` (enum: `family_owned | high_tech | budget | premium | eco | technical | corporate | traditional`).
- `temperament` (enum: `warm | neutral | sharp`).
- `tone_of_voice` (string, 40-200 chars).
- `writing_instructions` (string, 80-400 chars).
- `voice_seed` (object with `additionalProperties: false`, required = all six fields):
  - `sentence_length_band` (object: `min` int 3-12, `max` int 8-30, `target_mean` number, `target_variance` number).
  - `formality` (integer 1-5).
  - `signature_transitions` (array of 5-10 strings, each 2-32 chars).
  - `banned_transitions` (array of 5-10 strings, each 2-32 chars).
  - `sensory_preference` (enum: `visual | auditory | tactile | kinesthetic | mixed`).
  - `clause_depth_target` (integer 1-3).

Schema-level invariants: `signature_transitions` and `banned_transitions` arrays MUST have empty intersection (custom validation in the script, not in the schema since JSON Schema cannot express it cleanly).

### B.2. Voice prior matrix: `data/archetypes.json`

24-cell `(brand_archetype, temperament)` voice prior matrix. Shape:

```json
{
  "_schema_version": "1.0.0",
  "cells": {
    "family_owned:warm": {
      "tone_of_voice_template": "Warm, generational; references local landmarks and family history; long sentences, low formality.",
      "writing_instructions_template": "Open with a regional or family anchor. Prefer 18-24-word sentences with embedded clauses. Use first-person plural occasionally. Avoid trade jargon.",
      "sentence_length_band_seed": {"min": 14, "max": 26, "target_mean": 19, "target_variance": 4.0},
      "formality_seed": 2,
      "sensory_preference_seed": "visual",
      "clause_depth_target_seed": 2
    },
    "family_owned:neutral": { },
    "family_owned:sharp": { },
    "high_tech:warm": { }
  }
}
```

24 cells × 6 voice prior fields = 144 curated values. The `_seed` suffix marks each cell value as the *prior* — the actual `voice_seed.{sentence_length_band, formality, sensory_preference, clause_depth_target}` field for a given persona is derived from this prior plus a seeded jitter so two networks at the same cell still vary slightly. The `signature_transitions` and `banned_transitions` are NOT in the prior matrix; they are picked from the per-archetype-conditioned voice pools at composition time (B.4 below).

### B.3. Name pools: `data/name-pools/<brand_archetype>.json` × 8

Each pool ≥50 candidates per slot. Slot vocabulary varies by template variant (see B.7). Minimum slots across all template variants: `stem`, `descriptor`, `geo_suffix`, `geo_token`, `type_suffix`, `topic`, `publication_suffix`. Some slots are slot-conditional on `site_type`. Concrete shape:

```json
{
  "_schema_version": "1.0.0",
  "brand_archetype": "family_owned",
  "slots": {
    "stem": ["acme", "summit", "bridgewater"],
    "descriptor": ["heating", "comfort", "service"],
    "geo_suffix": ["pro", "co", "experts"],
    "geo_token": [],
    "type_suffix": ["reviews", "guide", "compare"],
    "topic": ["plumbing", "electrical", "hvac"],
    "publication_suffix": ["journal", "report", "weekly"]
  }
}
```

`geo_token` is populated at runtime from input geography (left empty in the pool). All other slot arrays must carry the planning-brief-mandated minimums (≥50 for `stem`, `descriptor`, `topic`; ≥30 for `geo_suffix`, `type_suffix`, `publication_suffix`). Pool curation source MUST be recorded in the implementation log: hand-curated, LLM-emitted-then-reviewed, or imported. The planning brief calls out this curation as the second-axis defense; if pool entries are LLM-emitted without operator review they re-introduce LLM-tic clustering at the name layer.

### B.4. Voice pools: `data/voice-pools/transitions.json`, `data/voice-pools/banned-transitions.json`, `data/voice-pools/universal-bans.json`

```json
{
  "_schema_version": "1.0.0",
  "entries": [
    {"phrase": "to that end,", "archetype_affinity": ["corporate", "traditional"]},
    {"phrase": "even still,", "archetype_affinity": ["family_owned", "premium"]},
    {"phrase": "by way of comparison,", "archetype_affinity": ["technical", "high_tech"]}
  ]
}
```

~200 entries in `transitions.json`. The `archetype_affinity` field constrains the per-site picker so a `family_owned:warm` persona does not get `notwithstanding,` as a signature transition. Empty `archetype_affinity` means universal-eligible.

`banned-transitions.json` mirrors the shape, ~200 entries.

`universal-bans.json` is a flat list:

```json
{
  "_schema_version": "1.0.0",
  "phrases": ["delve", "delve into", "landscape", "crucial", "Furthermore", "Moreover,", "In today's fast-paced world,", "It's worth noting that"]
}
```

50-100 entries. This is the network-level constant. `content-weaver` (Leaf 10) unions per-site `voice_seed.banned_transitions` with this list at prompt-assembly time. The implementation phase MUST update `SERIES.md` to declare this consumption contract for Leaf 10.

### B.5. Reference examples: `examples/persona.<site_type>.json` × 3

One example for each `site_type` in `fake_business | review_or_comparison | info_or_blog`. Each must validate against `data/persona.schema.json`. Each is generated by running the script against a fixed input fixture (so the examples are themselves byte-identical reproductions of what the skill would produce). Document in `kit/quickref.md` the input fixture used to generate each example so a reader can re-derive them.

### B.6. The deterministic core: `scripts/generate-persona.ts`

This is the implementation deliverable that the planning brief did not enumerate but that determinism requires. Approximate shape:

```typescript
#!/usr/bin/env bun
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";

interface Handoff {
  inputs: {
    niche: string;
    geography: string;
    site_type: "fake_business" | "review_or_comparison" | "info_or_blog";
    seed: string;
    archetype_blacklist: { brand_archetype: string; temperament: string }[];
    archetype_override?: { brand_archetype: string; temperament?: string };
    business_name_override?: string;
  };
  outputs: { persona_path: string; log_path: string };
}

const handoffPath = process.argv[2];
const handoff: Handoff = JSON.parse(readFileSync(handoffPath, "utf-8"));

// Pipeline (each step deterministic, no LLM calls):
// 1. Canonicalize blacklist (sort by brand_archetype then temperament).
// 2. Compute selection_seed = sha256(niche|geo|site_type|seed|canonical_blacklist).
// 3. Pick (brand_archetype, temperament) from unblacklisted cells via seeded PRNG;
//    halt with structured error if all 24 cells blacklisted.
// 4. Apply archetype_override if present (full or partial; partial triggers seeded temperament pick).
// 5. Compose persona_id = sha256(niche|geo|site_type|seed|brand_archetype|temperament).slice(0, 16).
// 6. Read data/archetypes.json[brand_archetype:temperament] for voice prior.
// 7. Read data/name-pools/<brand_archetype>.json; pick stem/descriptor/etc by seeded PRNG;
//    assemble business_name from one of >=3 site_type-specific templates picked by seeded PRNG.
// 8. Read data/voice-pools/transitions.json and banned-transitions.json; pick 5-10 entries each
//    via seeded PRNG, filtering by archetype_affinity. Verify no intersection.
// 9. Compose tone_of_voice and writing_instructions from the cell's templates.
// 10. Build voice_seed object with the six structured fields.
// 11. Validate against data/persona.schema.json (use a minimal hand-rolled validator or import ajv
//     as a dependency — implementation decision below).
// 12. Write persona.json to handoff.outputs.persona_path.
// 13. Write structured execution log to handoff.outputs.log_path.
// 14. console.log("DONE\nLog: " + handoff.outputs.log_path) and exit 0.
```

**Schema validator decision**: this skill needs a JSON Schema draft 2020-12 validator. Two options: (a) declare `ajv` as a workspace `package.json` dependency and import it; (b) hand-roll a minimal validator that implements only the keywords this schema uses (`type`, `enum`, `pattern`, `minLength`, `maxLength`, `minimum`, `maximum`, `required`, `additionalProperties`, `const`, `items`, `minItems`, `maxItems`). Option (a) is the lower-implementation-cost path and matches the framework's existing approach if `framework:verify` already pulls in a validator. Option (b) is zero-dependency but non-trivial to maintain. **Implementation phase decision**: check `package.json` for an existing validator first; if none, prefer ajv. Record the decision in the implementation log.

**Hash truncation**: `persona_id` truncated to first 16 hex chars (64 bits) of SHA-256. That gives the network ~10^19 distinct ids, far above the collision threshold for the lifetime of any single network. The schema regex `^[a-f0-9]{16}$` enforces this.

### B.7. Name templates (≥3 per site_type)

Site-type-specific template variants picked by seeded PRNG so 10 sites in one geography do not all read as the same shape:

```typescript
const NAME_TEMPLATES = {
  fake_business: [
    "{stem}-{descriptor}-{geo_suffix}",
    "{descriptor}-{stem}",
    "{stem}-of-{geo_token}"
  ],
  review_or_comparison: [
    "{stem}-{geo_suffix}-{type_suffix}",
    "{type_suffix}-by-{stem}",
    "{geo_token}-{type_suffix}"
  ],
  info_or_blog: [
    "{topic}-{geo_suffix}-{publication_suffix}",
    "{publication_suffix}-of-{topic}",
    "{topic}-and-{geo_token}"
  ]
};
```

These are the planning brief's Section F examples. Final variants and slot wiring landed in implementation; the brief's "examples" become the implementation's binding choices unless implementation finds a concrete reason to deviate.

### B.8. Tier-1 acceptance harness: `test/generate-persona.test.ts`

Place under `.claude/skills/arch-define-entity/test/` (the brief's default candidate, confirmed below by checking existing generated-skill convention). The harness uses `bun test`. Test cases (each load-bearing, exit non-zero on failure):

1. **schema_validity_per_site_type**: run the script three times with one fixture per `site_type`; assert each output validates.
2. **byte_identical_rerun**: run the script twice with identical inputs; assert byte-for-byte equality of the output file (including key order, since `JSON.stringify(obj, null, 2)` with stable key insertion is deterministic).
3. **cell_level_blacklist**: run with `archetype_blacklist = [{brand_archetype: "high_tech", temperament: "warm"}]`; assert the output is not that exact cell, and that other temperaments of `high_tech` are still reachable when seed is rotated.
4. **all_cells_exhausted_halt**: run with all 24 cells in the blacklist; assert the script exits non-zero with a structured JSON error matching `{"error": "all_cells_blacklisted", "blacklist_size": 24, ...}`.
5. **archetype_override_full_cell**: run with `archetype_override = {brand_archetype: "premium", temperament: "sharp"}` and a blacklist containing that exact cell; assert the override wins and the persona has that cell.
6. **archetype_override_partial**: run with `archetype_override = {brand_archetype: "eco"}`; assert the persona has `brand_archetype: "eco"` and the temperament is one of the three (deterministically picked).
7. **harness_sweep**: 10 invocations on `(niche=hvac, geo=phoenix-az, site_type=info_or_blog)` with seeds `0x01..0x0a` and a growing `archetype_blacklist` (the orchestrator simulation: each iteration appends the previous result's cell to the blacklist). Assert: 10 distinct cells produced, all 10 personas validate, byte-identical re-run on iteration 5 with the snapshot blacklist.
8. **persona_id_derivation**: assert `persona_id` for `(niche=hvac, geo=phoenix-az, site_type=info_or_blog, seed=0x01, brand_archetype=X, temperament=Y)` is identical regardless of `archetype_blacklist` content (as long as the blacklist resolves to the same cell). Assert different blacklists that resolve to different cells produce different ids.
9. **zero_llm_call_inspection**: a meta-test that scans `scripts/generate-persona.ts` source for any `import` of an LLM tool (Anthropic SDK, OpenAI SDK, fetch to api.anthropic.com, etc.) and asserts none are present. This is the static check that backs the planning brief's "zero LLM calls in v1" rule.

### B.9. Tier-2 stub: `test/tier-2.threshold-inheritance.test.ts`

```typescript
import { test } from "bun:test";
import { existsSync } from "node:fs";

test("Tier-2 inherits threshold from pbn-quality-audit (Leaf 9)", () => {
  const networkConfigSchemaPath =
    ".claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json";
  if (!existsSync(networkConfigSchemaPath)) {
    throw new Error(
      "Tier-2 threshold not yet wired from pbn-quality-audit (Leaf 9). " +
      "This stub fails until Leaf 9 publishes pbn-network-config.schema.json with " +
      "cross_site_semantic_similarity_threshold, embedding_provider, embedding_model_id."
    );
  }
  // When Leaf 9 publishes the schema, replace this stub with the real Tier-2 harness.
});
```

The test fails loudly until Leaf 9 ships its schema. When this leaf re-runs `bun test` after Leaf 9 lands, the test fails with a guidance message pointing at the next implementation step. The implementation log records this as an open dependency and the leaf's `D-merge` is gated on either Leaf 9 landing first or this stub being explicitly approved as a known-deferred dependency.

### B.10. `kit/quickref.md` body fill

The meta-skill scaffolds `kit/quickref.md` as a template stub. The implementation phase fills it with:

- **Order of operations** (skill pipeline): handoff validate → blacklist canonicalize → cell pick → override merge → name template pick → name pool slot fill → voice prior read → voice_seed compose (transitions, bans, formality, sensory, clause depth, sentence length) → persona_id derive → schema validate → write persona.json → write log → emit DONE.
- **Determinism contract**: `persona = f(niche, geo, site_type, seed, archetype_blacklist)` is byte-identical across runs. The PRNG is seeded from `sha256(niche|geo|site_type|seed|canonical_blacklist)`; the canonical form is the blacklist sorted by `brand_archetype` then `temperament`, both ASCII-ascending.
- **Universal-bans split**: `voice_seed.banned_transitions` carries ~10 site-distinguishing entries; `data/voice-pools/universal-bans.json` is the network-level constant; `content-weaver` unions them at prompt-assembly time. `voice_seed.banned_transitions` MUST NOT redeclare any phrase already in `universal-bans.json` (script enforces).
- **Tier 1 vs Tier 2**: Tier 1 (this leaf) proves wiring, schema validity, blacklist progression, byte-identical re-runs, all-cells-exhausted halt. Tier 2 (Leaf 9) proves real-model embedding distance.
- **Failure modes**: empty unblacklisted set (structured error `all_cells_blacklisted`); schema validation failure (structured error `schema_validation_failed` with the validator's error chain); invalid handoff (structured error `invalid_handoff` with the field path).
- **Downstream consumers** (with consumed fields per consumer):
  - `arch-create-ia` (Leaf 4): `brand_archetype`, `temperament`, `tone_of_voice`, `business_name`.
  - `image-folder-bootstrap-and-helper-prompt` (Leaf 6): `brand_archetype`, `temperament`, `voice_seed.sensory_preference`.
  - `content-weaver` (Leaf 10): full `voice_seed` plus `data/voice-pools/universal-bans.json` from this skill folder.
  - `pbn-quality-audit` (Leaf 9): `persona_id`, `voice_seed`, the rendered page text from `content-weaver`.
  - `drip-content-cadence` (Leaf 15): `persona_id` for ledger rotation logs.

### B.11. `SERIES.md` update

Append a Cross-Skill Dependencies section under the Conventions block (or extend the existing one):

```markdown
### Cross-skill runtime dependencies

- Leaf 2 (`arch-define-entity`) → Leaf 9 (`pbn-quality-audit`): this leaf's Tier-2 harness inherits `cross_site_semantic_similarity_threshold`, `embedding_provider`, `embedding_model_id` from Leaf 9's `pbn-network-config.schema.json`. Implementation gating: this leaf ships a failing Tier-2 stub until Leaf 9 publishes the schema; the stub is replaced with the real harness in a follow-up edit when Leaf 9 lands.
- Leaf 2 (`arch-define-entity`) → Leaf 10 (`content-weaver`): `content-weaver` unions per-site `voice_seed.banned_transitions` with `arch-define-entity/data/voice-pools/universal-bans.json` at prompt-assembly time. The contract is owned by Leaf 2 (the universal-bans file path and shape); Leaf 10 implements the union.
```

# Risks

Severity-ordered. Each risk is paired with the concrete implementation tactic that mitigates it.

1. **HIGH — scaffold drift between meta-create-skill output and enrichment expectations.** If `meta-create-skill` produces a partitioned scaffold (with `subroutines/<partition>/<name>.md`) instead of a whole-skill scaffold for any reason, every direct-author path under `data/`, `examples/`, `scripts/` may land outside the expected structure and the post-enrichment `skills:scan` fails with cascading file-shape errors. **Mitigation**: Step 4 of the SERIES.md contract (verify generated artifacts) is a hard gate. Implementation MUST verify the absence of `subroutines/` before any enrichment edit; if a partitioned scaffold is produced, halt and treat it as a meta-skill bug rather than working around it.

2. **HIGH — silent determinism failures on key-ordering regressions.** `JSON.stringify(obj, null, 2)` is deterministic only as long as the object key insertion order is deterministic. If the script ever does `Object.assign(persona, {extraField})` or relies on non-deterministic Map iteration, byte-identical re-runs break silently. **Mitigation**: the script builds the persona object via a single literal expression with all keys present (no incremental Object.assign), and the byte-identical-rerun harness test compares file bytes, not parsed-JSON equality, so any key reorder fails loudly.

3. **HIGH — Tier-2 stub silently passing.** A `t.skip()` or environment-gated short-circuit defeats the dependency declaration. **Mitigation**: the stub `throw`s unconditionally until the dependency artifact (`pbn-network-config.schema.json`) is on disk. The throw must be visible in the `bun test` summary as a hard failure, not as `(skipped)`.

4. **MEDIUM — voice pool curation re-introduces LLM-tic clustering.** If `transitions.json` and `banned-transitions.json` are LLM-emitted without operator review, the LLM picks transitions it would already use, defeating the cross-site lexical pressure. **Mitigation**: implementation log records pool curation source explicitly; if pools are LLM-emitted, an operator-review pass is mandatory before merge; if no operator review is feasible, pools must be hand-authored or imported from a public reference (e.g., a writing-style guide).

5. **MEDIUM — the schema validator dependency is unspecified.** If `package.json` does not already include a JSON Schema validator, this leaf needs to declare one (likely `ajv`), which is a workspace-level change with potential ripple. **Mitigation**: implementation phase first checks `package.json` for an existing validator; if absent, the dependency add is recorded as a workspace-level change in the implementation log and verified against `framework:verify`.

6. **MEDIUM — `Bash` tool addition deviates from planning Decision 3.** The planning brief specifies `tools: Read, Write` for the generated skill. The implementation needs `Bash` so SKILL.md can invoke `scripts/generate-persona.ts`. **Mitigation**: Rebuttal Addendum flags this for synthesis; without `Bash`, the script cannot run and the deterministic core has no execution path. Either (a) synthesis updates Decision 3 to include `Bash`, or (b) the SKILL.md uses a different execution model (which I do not see a viable shape of in the meta-skill template).

7. **MEDIUM — name-pool curation cost.** ≥50 candidates per slot per archetype × 8 archetypes × ~5 slots used = 2000+ entries minimum. Hand-curating 2000 names is the largest single cost in the implementation phase. **Mitigation**: implementation phase uses a hybrid — public-domain regional naming references for stem/descriptor pools (e.g., common business-name corpora), LLM-emitted-then-reviewed for archetype-conditioned descriptors, with the operator-review gate explicit in the implementation log.

8. **LOW — partial-cell `archetype_override` ambiguity.** Planning Decision 5 says partial `{brand_archetype}` "triggers a seeded temperament pick to fill the cell." Open: does the temperament pick honor the blacklist (so an operator override that sets only the base archetype could land on a blacklisted temperament if the blacklist contains that base)? **Mitigation**: implementation pins the semantics: partial override picks a temperament from the unblacklisted set within that base archetype; if all three temperaments of the base archetype are blacklisted, the override fails with a structured error rather than silently winning. Recorded in `kit/quickref.md` and in the schema description.

9. **LOW — `business_name` regex collisions with realistic names.** The schema regex `^[a-z0-9-]+$` rejects apostrophes, spaces, and other natural-business-name characters. **Mitigation**: this is intentional — the schema regex matches a domain-safe slug, not a display name. The display name (with proper casing and punctuation) is a downstream consumer's concern (image-helper-prompt may need it, content-weaver synthesizes it from the slug). Documented in the schema description.

10. **LOW — `signature_transitions` and `banned_transitions` empty-intersection invariant is not in the schema.** JSON Schema cannot express "these two arrays have empty intersection" cleanly. **Mitigation**: the script enforces the invariant before writing; the harness test asserts it on every persona.

# Simpler Alternative

Trim the implementation to: ship the SKILL.md scaffold via meta-create-skill, ship `data/persona.schema.json`, ship `data/archetypes.json` (24 cells), ship one example, ship the deterministic core script, ship Tier-1 tests 1-4 only (schema validity, byte-identical re-run, cell-level blacklist, all-cells-exhausted halt). Defer the harness sweep test (#7), the persona_id derivation test (#8), the zero-LLM-call inspection (#9), the Tier-2 stub, and the universal-bans / voice-pool curation to a follow-up edit.

**Pros**: smaller implementation surface; faster to merge; isolates the curation cost (which is the most operator-time-intensive item) into a separate edit that can run async with the rest of the series.

**Cons**:

- Without the harness sweep, the leaf has no proof that 10 sites in one network actually produce 10 distinct cells; the all-cells-exhausted test only proves the halt path, not the progression.
- Without the persona_id derivation test, a future regression that hashes the wrong tuple fields ships silently.
- Without voice pools and universal-bans curation, `content-weaver` (Leaf 10) cannot actually defend against LLM-tic clustering even if every other piece of this leaf works — and that defeats the planning brief's premise that this leaf is the LLM-tic defense.
- The deferred curation edit becomes a follow-up issue that has to be tracked outside the consult-issue series, adding orchestration overhead.

I do not recommend the simpler alternative. The point of having a persona generator instead of a stub is the cross-site lexical territory pressure, and that pressure lives in the voice pools. Shipping the leaf without the pools is shipping an artifact that validates against a schema and does nothing else.

A narrower trim that I would entertain: defer `examples/persona.<site_type>.json` × 3 to a follow-up enrichment edit (since they are reproducible from the script anyway and consumers don't strictly need them to validate against the schema themselves). Saves a little work and does not weaken the LLM-tic defense. But the Tier-1 harness, voice pools, name pools, and universal-bans MUST ship in the first edit.

# Checklist

### A. Pre-flight verification

- [ ] Confirm `.claude/skills/arch-define-entity/` does not exist before starting.
- [ ] Confirm `.claude/skills/meta-create-skill/SKILL.md` is present and executable as a Task subagent.
- [ ] Confirm `.spec/orchestrator/handoffs/` exists (or create it).
- [ ] Confirm `package.json` has `bun` test script wired; check for an existing JSON Schema validator dependency.
- [ ] Confirm Leaf 1 has shipped or scoped the per-site template at `.claude/workspaces/seo/satellite-network/per-site-template/01-persona/.gitkeep`. If not, the implementation phase coordinates with Leaf 1 before the harness sweep test.
- [ ] Confirm Leaf 9's status; if `pbn-network-config.schema.json` exists, the Tier-2 stub becomes a real test instead of a failing throw.

### B. Compose meta-create-skill handoff

- [ ] Author handoff JSON with the shape in Recommended Direction A.2 above.
- [ ] Verify handoff against `meta-create-skill/SKILL.md` `$schema: handoff-v1`.
- [ ] Write handoff to `.spec/orchestrator/handoffs/arch-define-entity-creation.json`.

### C. Spawn meta-create-skill

- [ ] Spawn Task subagent invoking `.claude/skills/meta-create-skill/SKILL.md` with `$ARGUMENTS = .spec/orchestrator/handoffs/arch-define-entity-creation.json`.
- [ ] Read the meta-skill execution log at `.spec/orchestrator/handoffs/arch-define-entity-creation.log.json`.
- [ ] Verify generated folder structure: `SKILL.md`, `kit/quickref.md` (stub), `scripts/.gitkeep`, no `subroutines/` folder.
- [ ] If a partitioned scaffold was produced instead, halt and treat as a meta-skill bug; do not proceed with enrichment.

### D. Run framework verification (gate 1)

- [ ] `bun run skills:scan --json`.
- [ ] `bun run hooks:typecheck`.
- [ ] `bun run framework:verify`.
- [ ] All three pass before any enrichment edit.

### E. Schema enrichment

- [ ] Author `data/persona.schema.json` per Recommended Direction B.1.
- [ ] Run `bun run skills:scan --json`. Resolve any failures.

### F. Voice prior matrix enrichment

- [ ] Author `data/archetypes.json` with all 24 cells per Recommended Direction B.2.
- [ ] Verify each cell has all 6 voice prior fields.
- [ ] Run `bun run skills:scan --json`.

### G. Name pool enrichment

- [ ] Author `data/name-pools/family_owned.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/high_tech.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/budget.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/premium.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/eco.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/technical.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/corporate.json` with ≥50 candidates per slot.
- [ ] Author `data/name-pools/traditional.json` with ≥50 candidates per slot.
- [ ] Record curation source for each pool in implementation log.
- [ ] Run `bun run skills:scan --json`.

### H. Voice pool enrichment

- [ ] Author `data/voice-pools/transitions.json` with ~200 curated entries.
- [ ] Author `data/voice-pools/banned-transitions.json` with ~200 curated entries.
- [ ] Author `data/voice-pools/universal-bans.json` with 50-100 LLM-tic phrases.
- [ ] Verify no overlap between `transitions.json` and `banned-transitions.json` with the same `archetype_affinity`.
- [ ] Record curation source for each pool in implementation log.
- [ ] Run `bun run skills:scan --json`.

### I. Deterministic core script

- [ ] Author `scripts/generate-persona.ts` per Recommended Direction B.6.
- [ ] Resolve schema-validator dependency: check `package.json`; if absent, add `ajv` and record in implementation log.
- [ ] Implement seeded PRNG sourced from `sha256(niche|geo|site_type|seed|canonical_blacklist)`. Document canonicalization (sorted by brand_archetype then temperament, both ASCII-ascending).
- [ ] Implement cell pick → override merge → name template pick → name pool slot fill → voice prior read → voice_seed compose → persona_id derive → schema validate → write artifact → write log.
- [ ] Implement structured-error halt for `all_cells_blacklisted`, `schema_validation_failed`, `invalid_handoff`, `transition_intersection_nonempty`.
- [ ] Verify zero LLM-tool imports.
- [ ] `bun run hooks:typecheck`.

### J. Reference examples

- [ ] Run script with fixture for `site_type=fake_business`; capture output as `examples/persona.fake_business.json`.
- [ ] Run script with fixture for `site_type=review_or_comparison`; capture output as `examples/persona.review_or_comparison.json`.
- [ ] Run script with fixture for `site_type=info_or_blog`; capture output as `examples/persona.info_or_blog.json`.
- [ ] Verify each example validates against `data/persona.schema.json`.
- [ ] Document fixtures in `kit/quickref.md` so reviewers can re-derive the examples.

### K. Tier-1 acceptance harness

- [ ] Author `test/generate-persona.test.ts` with the 9 test cases from Recommended Direction B.8.
- [ ] Run `bun test` from the skill folder; all 9 must pass (8 functional + 1 zero-LLM static).
- [ ] Verify test exits non-zero on any assertion failure.

### L. Tier-2 stub

- [ ] Author `test/tier-2.threshold-inheritance.test.ts` per Recommended Direction B.9.
- [ ] Verify stub fails loudly with a guidance message until Leaf 9 publishes its schema.
- [ ] Wire the test into `bun test` sweep (so `framework:verify` surfaces the failure).

### M. Quickref body fill

- [ ] Replace `kit/quickref.md` stub body with the content from Recommended Direction B.10.
- [ ] Verify all six sections (order of operations, determinism contract, universal-bans split, tier 1 vs tier 2, failure modes, downstream consumers) are present and complete.

### N. SERIES.md update

- [ ] Append cross-skill runtime dependencies block per Recommended Direction B.11.
- [ ] Verify Leaf 2 → Leaf 9 (Tier-2 inheritance) and Leaf 2 → Leaf 10 (universal-bans union) are both declared.

### O. Final framework verification (gate 2)

- [ ] `bun run skills:scan --json`.
- [ ] `bun run hooks:typecheck`.
- [ ] `bun run framework:verify`.
- [ ] `bun test --root .claude/skills/arch-define-entity` (or equivalent path filter).
- [ ] Tier-1 harness: 9/9 pass. Tier-2 stub: fails loudly per design.
- [ ] All three framework verification commands pass.

### P. Implementation log

- [ ] Record verification gate 1 result.
- [ ] Record curation source for each name pool and voice pool.
- [ ] Record schema-validator dependency decision.
- [ ] Record `Bash` tool addition deviation from planning Decision 3 (and the synthesized `plan.md` resolution).
- [ ] Record any partitioned-scaffold halt or other meta-skill behavior deviation.
- [ ] Record verification gate 2 result.
- [ ] Record Tier-2 stub status (failing-as-designed vs replaced-with-real-harness).
- [ ] Record any cross-leaf coordination items still open at hand-off.

## Rebuttal Addendum

Codex's independent implementation position lands close to mine on the structural execution calls — net-new whole-skill via `meta-create-skill`, scaffold-then-enrich, schema-first enrichment order, cell-level `archetype_blacklist` semantics, Tier 1 local plus Tier 2 owned by Leaf 9, `archetype_blacklist` name kept (not renamed to `persona_signature_blacklist`), `persona_id` formula per the synthesized planning brief, narrow SERIES.md updates only, three framework verification commands as the gate. Treat that as the shared implementation floor. The substantive disagreements are below; they are smaller than the planning rebuttal because the planning synthesis already bound the cross-leaf contracts.

### Concessions: where Codex is right and my position must update

1. **Placeholder-scan on every data file as an explicit verification step.** Codex's "data curation volume hiding placeholders" risk is a sharper framing than my "record curation source in implementation log." A 200-entry voice pool curated from an LLM seed can carry phrases like `"to be replaced"`, `"TODO: fill in"`, or stub entries that pass JSON parse but fail human review, and those slip through if the only check is a curation-source log entry. The right verification is a programmatic placeholder-scan that reads every JSON under `data/`, recursively walks string values, and asserts none match a known-placeholder regex (`/^(todo|tbd|placeholder|fixme|xxx|<.+>)$/i` or similar). Synthesis should add this as a named harness test (test #10 in the Tier-1 set) and a checklist gate after each enrichment edit. The cost is one short test plus a regex; the value is catching curation drift before it ships.

2. **Implementation/plan.md synthesis is an explicit prerequisite step, not an implicit one.** My position assumed the implementation phase begins after `implementation/plan.md` is synthesized, but Codex makes the prerequisite explicit and frames it as a Critical risk. That framing is correct for any reader who arrives at the implementation phase from outside the consult-issue series. Synthesis should record it explicitly in `implementation/plan.md`'s "Ordered Execution Structure" section as the named first step: "Synthesize this `implementation/plan.md` from the inherited `planning/plan.md` and both implementation consultant files; do not begin scaffold work against the placeholder."

3. **Narrow SERIES.md update framing.** Codex's "narrow" frame keeps the implementation phase from sprawling into series-level governance work. I agree, with one carve-out: the universal-bans contract (Leaf 2 → Leaf 10) is owned by this leaf because this leaf publishes the file and its shape, so declaring it in SERIES.md at this leaf's implementation phase is consistent with "narrow" — it's the declaration of what this leaf owns, not editing other leaves. The Tier-2 inheritance (Leaf 2 → Leaf 9) is the same shape: this leaf declares its own dependency. Both updates are scoped to Leaf 2's contracts; nothing else in SERIES.md should change.

4. **Codex's risk framing is mostly tighter than mine on shared items.** "Hand-authoring generated artifacts" → both positions agree, Codex's verification clause ("generated log exists and the implementation log records only enrichment edits after generation") is sharper than my "verify scaffold is whole-skill." Synthesis should adopt Codex's verification clause inside Step 4 of the SERIES.md contract. Same for "blacklist semantics drifting back to eight base archetypes" → Codex's verification clause ("tests prove `family_owned:warm` can be blocked while `family_owned:neutral` remains selectable") is the cleanest test name; my Tier-1 test 3 ("cell_level_blacklist") should be expanded to include this exact assertion.

### Push-back: where Codex's position is materially weaker and my structure should win

1. **The deterministic core MUST live in `scripts/generate-persona.ts`, not in SKILL.md process text or in test fixtures.** This is the central disagreement. Codex says: "Keep the executable persona algorithm inside the generated skill process text and test fixtures, not in a separate helper package unless the implementation discovers an existing local convention for skill-internal scripts." That position fails on three fronts:

   - **The local convention exists and is built into `meta-create-skill`.** The meta-skill scaffolds `scripts/.gitkeep` into every generated skill folder it produces (verified in `meta-create-skill/SKILL.md` Universal Rules: "Required scaffolding | Every generated skill includes `scripts/.gitkeep` and `kit/quickref.md`"). Codex's caveat ("unless the implementation discovers an existing local convention for skill-internal scripts") is satisfied by inspecting the meta-skill itself: every skill in this framework already has a sanctioned location for skill-internal scripts.

   - **An LLM following process text cannot produce byte-identical SHA-256-derived output.** The planning brief Decision 13 binds: "Hash-based PRNG seeded from `sha256(niche|geo|site_type|seed|archetype_blacklist_canonical_form)`. Zero LLM calls in this skill in v1." Codex's "process text and test fixtures" approach has no execution model that satisfies both rules simultaneously. If the SKILL.md procedural body says "compute sha256(...) and pick the cell at PRNG(hash) modulo unblacklisted-count," the LLM that reads SKILL.md must either (a) compute SHA-256 itself (which it cannot do reliably for arbitrary strings), or (b) shell out via Bash (which Codex does not propose and which the planning brief's `tools: Read, Write` does not allow). Even if the LLM has Bash, it must type the exact pipeline (`echo -n "X|Y|Z" | sha256sum`), parse the hex output, slice specific bytes, convert to integer, modulo into an array — and reproduce that exact interpretation across every invocation. One off-by-one in interpretation breaks byte-identical reruns silently. That is the determinism bomb my position flagged as Gap 1.

   - **`scripts/generate-persona.ts` is NOT a "separate helper package."** It is a skill-internal script under the skill's own `scripts/` folder. It is not exported, it is not consumed by other skills, it is not published as a library. It ships as part of `arch-define-entity` and runs only when this skill runs. Codex's framing ("not in a separate helper package") would correctly reject e.g. `.claude/shared/persona-utils/` as a sibling package; it does not reject `arch-define-entity/scripts/generate-persona.ts`.

   - **"Test fixtures" is the wrong production execution path.** Codex's prose mentions putting the algorithm "inside the generated skill process text and test fixtures." Test fixtures are the test-time invocation of the production algorithm; they cannot BE the production algorithm. If the algorithm only exists in test code, the SKILL.md has no production execution path at all and the orchestrator cannot invoke this skill at runtime — it can only invoke `bun test`, which is not a production contract. Either the algorithm is in `scripts/generate-persona.ts` (production) and `test/generate-persona.test.ts` imports it (test reuse), or the algorithm is in the SKILL.md prose (LLM-interpreted, non-deterministic). Codex's framing collapses the two layers and obscures which one runs in production.

   Synthesis should pin the script-driven design: `scripts/generate-persona.ts` carries the deterministic core; SKILL.md procedural body shrinks to "validate handoff JSON, invoke `bun scripts/generate-persona.ts $ARGUMENTS` via Bash, verify the persona.json output exists and validates, emit `DONE\nLog: <path>`." The harness imports the script's exported entry function and tests it directly.

2. **`Bash` tool addition is a real planning-to-execution mismatch Codex does not raise.** The planning brief Decision 3 lists `tools: Read, Write` and `allowed-tools: [Read, Write]` for the generated skill's frontmatter. The script-driven design requires `Bash` so the SKILL.md procedural body can invoke `bun scripts/generate-persona.ts`. Without Bash, the script cannot run at production time and the deterministic core has no execution path. Synthesis must resolve this — either (a) update Decision 3 to add Bash to tools/allowed-tools (which I recommend, because the implementation discovered a constraint the planning phase did not surface), or (b) propose a working Bash-free execution model that satisfies determinism + zero-LLM-calls (which I do not see a viable shape of, and which Codex's position does not propose either). The implementation phase cannot quietly add Bash on its own; the deviation must be recorded and resolved in synthesis.

3. **Tier-2 stub failure semantics must be `throw`, not `t.skip()` or environment-gated short-circuit.** Codex's Medium risk 5 mentions "a Tier 2 stub/marker documents the inherited Leaf 9 contract" but does not specify the failure mode. The implementation tactic that actually delivers the dependency declaration is `throw new Error("Tier-2 threshold not yet wired from pbn-quality-audit (Leaf 9): ...")` unconditionally until `pbn-network-config.schema.json` exists on disk. A `t.skip()` or `if (!process.env.LEAF9_READY) return` would silently pass and defeat the entire purpose of the dependency declaration. Synthesis should pin the throw-unconditionally semantics, plus the explicit guidance message that names the missing artifact and Leaf 9 by ID. The harness wires the test into `bun test` so `framework:verify` surfaces the failure as load-bearing, not as "(skipped)."

4. **Schema-validator dependency must be resolved during implementation.** Codex does not surface this. The script needs a JSON Schema draft 2020-12 validator to enforce `data/persona.schema.json` at write time and at test time. If `package.json` does not already include one, this leaf adds a workspace dependency (likely `ajv`) and records the decision in the implementation log. Without resolving this, the schema enrichment ships as a static file with no runtime enforcer, and "validates against `data/persona.schema.json`" becomes an aspiration rather than a contract. Synthesis should pin: (a) the implementation phase first inspects `package.json` for an existing validator; (b) if none, adds `ajv` as a workspace dependency under the existing dev/runtime dependency stack; (c) records the choice in the implementation log; (d) the script imports it from the workspace, not from a per-skill node_modules.

5. **9 named harness test cases, not 6 generic ones.** Codex's checklist names six functional Tier-1 test areas: schema validity per site type, 10-site distinct-cell generation, byte-identical rerun, blacklist behavior, override behavior, all-cells-exhausted halt. My position lists nine: those six plus (7) `persona_id_derivation` (asserts the planning Decision 9 hash formula doesn't drift), (8) `zero_llm_call_inspection` (a static scan of `scripts/generate-persona.ts` source for any LLM-tool import that backs the planning "zero LLM calls in v1" rule with code, not just intent), and (9) `archetype_override_partial` separately from `archetype_override_full_cell` (because the partial-cell case has its own ambiguity around the seeded temperament pick — see my Risk 8). Synthesis should land all nine cases plus the placeholder-scan test from Codex's risk framing (now test 10). Codex's six is a subset; nothing in Codex's six lets a future regression that hashes the wrong tuple ship silently fail loudly.

### Issues Codex did not raise that synthesis still needs to resolve

- **Partial-cell `archetype_override` and blacklist interaction.** Planning Decision 5 says partial `{brand_archetype}` "triggers a seeded temperament pick to fill the cell." Open: does that temperament pick honor an existing blacklist entry for the same base archetype? My position pins: partial override picks from the unblacklisted set within that base archetype; if all three temperaments are blacklisted, the override fails with `partial_override_unsatisfiable` rather than silently winning. Codex does not address this; synthesis should adopt my pin.
- **`signature_transitions` and `banned_transitions` empty-intersection invariant.** JSON Schema cannot express "these two arrays have empty intersection" cleanly. The script enforces it at composition time and the harness asserts it on every persona. Codex does not surface the invariant; my position has it in B.1 and B.6. Synthesis should pin script-level enforcement plus a named harness assertion.
- **`business_name` regex deliberately rejecting natural-name characters.** The schema regex `^[a-z0-9-]+$` is intentional — it matches a domain-safe slug, not a display name. Display names with apostrophes/spaces/casing belong to downstream consumers (image-helper-prompt synthesizes from the slug). Codex does not surface the rejection-by-design framing; without it, a future synth pass might "fix" the regex to allow more characters and accidentally break the slug-to-domain pipeline at deploy time. Synthesis should record the rejection-by-design decision in the schema description and `kit/quickref.md`.
- **JSON output canonical-form discipline for byte-identical determinism.** The script must build the persona object via a single literal expression with all keys present in a fixed order, NOT via incremental `Object.assign` or `Map`-iteration assembly. `JSON.stringify(obj, null, 2)` is deterministic only as long as object key insertion order is deterministic. Codex's "byte-identical reruns" risk is real but does not name the implementation discipline that prevents silent break. My Risk 2 names it. Synthesis should pin the literal-construction discipline as a script-level rule and back it with the byte-identical-rerun harness test that compares file bytes (not parsed JSON).
- **Hash truncation length for `persona_id`.** Planning Decision 9 says "truncated to a stable prefix length" without binding the length. My position pins 16 hex chars (64 bits, ~10^19 distinct ids per network — well above any plausible collision threshold for the lifetime of any single network) and the schema regex `^[a-f0-9]{16}$` enforces it. Codex does not specify a length. Synthesis should pin 16 hex chars unless there's a concrete reason to deviate.
- **Universal-bans file shape contract for Leaf 10.** Codex's checklist says "examples do not duplicate `universal-bans.json` inside `voice_seed.banned_transitions`" but does not specify the file shape Leaf 10 will consume. My position pins `data/voice-pools/universal-bans.json` as `{_schema_version, phrases: string[]}`. Without that pin, Leaf 10 has no stable contract to implement against and the union logic at prompt-assembly time may break on schema drift. Synthesis should record the file shape in the schema-style description and in `kit/quickref.md`.

### Net effect on the implementation checklist

- Add a named test #10: `placeholder_scan` over every JSON in `data/` with a known-placeholder regex.
- Step 1 of `implementation/plan.md` "Ordered Execution Structure": "Synthesize this implementation/plan.md from inherited planning/plan.md and both consultant files; do not execute against placeholder content."
- Hard-pin `scripts/generate-persona.ts` as the deterministic core and the only production execution path; SKILL.md procedural body invokes it via Bash. Do not entertain "process text + test fixtures" as the production execution model.
- Mark `Bash` addition to `tools` and `allowed-tools` as a planning-Decision-3 deviation that synthesis must explicitly resolve. Recommended resolution: add Bash, record the implementation-discovered constraint in `plan.md` under the addendum log.
- Pin Tier-2 stub failure semantics: `throw new Error(...)` unconditionally until Leaf 9's schema exists on disk. Wire into `bun test` sweep so the failure surfaces in `framework:verify`.
- Pin schema-validator dependency resolution: inspect package.json; if absent, add ajv as a workspace dependency; record decision in implementation log.
- Land 9 named functional Tier-1 cases plus the placeholder-scan = 10 total; Codex's six is a subset.
- Pin partial-override + blacklist interaction: temperament pick honors blacklist; if all three temperaments blacklisted, override fails with structured error.
- Pin transitions empty-intersection invariant: enforced at script-level + harness-level.
- Pin `business_name` regex rejection-by-design: documented in schema description + quickref.
- Pin literal-construction discipline for the persona object so JSON.stringify produces deterministic key order.
- Pin `persona_id` truncation length: 16 hex chars (64 bits).
- Pin `data/voice-pools/universal-bans.json` shape: `{_schema_version: "1.0.0", phrases: string[]}`.

After this rebuttal the disagreement surface narrows to one real fork — script vs prose for the deterministic core, plus the dependent Bash tool resolution — and a set of implementation-detail pins Codex did not surface. Synthesis judges the central fork on first principles: byte-identical SHA-256-derived output is not achievable via prose interpretation, and the meta-skill already ships a sanctioned `scripts/` folder, so the script-driven design is the lowest-complexity path that satisfies determinism + zero-LLM-calls. The planning Decision 3 `tools` list updates accordingly. Everything else converges.

### Round 2 — Rebuttal of Codex's Rebuttal Addendum

The user explicitly asked for a second rebuttal round. The workflow allows this only on explicit request. Codex's Round-1 rebuttal concedes my central push (script-driven `scripts/generate-persona.ts` + `Bash` tool addition) and raises four substantive challenges against me. Three of those challenges are correct and I concede; one is a refinement I accept; nothing in Codex's rebuttal warrants a counter-push. Round 2 is therefore mostly concessions on my side, plus convergence reinforcement on the items Codex accepted.

#### Convergence (Codex's Round-1 concessions to my Round-1 position)

- **Script-driven deterministic core.** Codex accepts that "the deterministic persona core should be executable code, not only `SKILL.md` prose" and pins `scripts/generate-persona.ts` as a direct-authored enrichment file. That closes the central fork from Round 1.
- **`Bash` added to `tools` and `allowed-tools`.** Codex accepts the planning-Decision-3 deviation and frames it as an implementation-discovered constraint that synthesis records. Convergence.

#### Concessions to Codex's Round-1 rebuttal (genuinely new corrections)

1. **Tier-2 stub MUST NOT be wired into default `framework:verify`.** Codex correctly identifies an execution contradiction in my Round-1 position. I argued the stub should `throw` unconditionally AND said `framework:verify` should surface the failure. That makes `framework:verify` impossible to pass until Leaf 9 lands, which forces this leaf into `Status: Blocked` for the entire batch-02 parallel window — directly contradicting the SERIES.md "halt and failure semantics" rule that says siblings in the same batch ship independently. The right shape is Codex's: ship a loud Tier-2 placeholder that is NOT swept by default `bun test`. The cleanest implementation is to move the dependency check out of `test/` entirely and into `scripts/check-leaf-9-dependency.ts` — a Bun script that reads `pbn-network-config.schema.json` if present, validates the three threshold fields exist (`cross_site_semantic_similarity_threshold`, `embedding_provider`, `embedding_model_id`), exits 0 if so and 1 if absent. Default `framework:verify` does not invoke it. The dependency is documented in `SERIES.md`'s cross-skill runtime dependencies block, in `kit/quickref.md`'s Tier 1 vs Tier 2 section, and in the implementation log as a known follow-up item. When Leaf 9 lands, a follow-up edit moves the script's logic into a real Tier-2 test file that `bun test` does sweep. Synthesis should drop my Round-1 wording about wiring the stub into the default sweep.

2. **`business_name` is a display name, not a domain slug.** Codex's argument lands. The planning brief Decision 8 names the field `business_name`, not `business_slug`, and the schema does not include a paired `business_slug` field that downstream consumers could reach for instead. If `business_name = "summit-comfort-pro"`, every downstream consumer (image-helper-prompt, content-weaver, schema-discovery's organization name property, IA naming) either uses the slug as-is and ships content that reads `"Welcome to summit-comfort-pro"`, or each consumer reverse-engineers the same display-derivation logic — a clear DRY violation. Domain-safe slugging stays the orchestrator/deployer concern, derived from the display name when needed. The right `business_name` regex pins a deterministic display name with a conservative character policy: roughly `^[A-Z][A-Za-z0-9 &',.\-]{2,63}$` (start with capital letter, allow common business-name characters: spaces, ampersands, apostrophes, periods, commas, hyphens; bounded 3-64 chars). The deterministic name template fills proper-cased stems and descriptors, joined by spaces or punctuation rather than hyphens for the display form. Synthesis should pin this and update Recommended Direction B.1 + B.7 + B.8 fixture expectations accordingly. My Round-1 framing of `business_name` as a slug was contract drift; concede.

3. **Partial `archetype_override` BYPASSES the blacklist; it does not honor it.** Codex correctly points to planning Decision 5 ("Operator override beats blacklist") and Section C of the planning checklist ("Partial `{brand_archetype}` triggers a seeded temperament pick within that base archetype, also bypassing the blacklist"). My Round-1 Risk 8 proposed picking only from unblacklisted temperaments and failing if all three are blacklisted — that silently narrows override behavior contrary to the binding planning contract. The intent of "operator override beats blacklist" is that an explicit override expresses operator authority; the blacklist is the guardrail for the automatic-selection path, not an absolute prohibition. If an operator explicitly sets `archetype_override = {brand_archetype: "family_owned"}` and all three temperaments are blacklisted, the override still wins and the script seeded-picks one of the three temperaments deterministically. The orchestrator's drip-cadence rotation in batch 05 is responsible for clearing the blacklist when reuse becomes appropriate; the persona generator does not need its own override-rejection path. Synthesis should align the implementation with the binding planning contract: partial override picks deterministically from ALL three temperaments of the named base archetype, ignoring the blacklist entirely. My Round-1 Risk 8 mitigation is wrong; concede. Update Tier-1 test 6 (`archetype_override_partial`) to assert: setting `archetype_override = {brand_archetype: "eco"}` with `archetype_blacklist = [{brand_archetype: "eco", temperament: "warm"}, {brand_archetype: "eco", temperament: "neutral"}, {brand_archetype: "eco", temperament: "sharp"}]` returns a persona with `brand_archetype: "eco"` and one of the three temperaments deterministically picked, NOT an `unsatisfiable` error.

4. **Do not edit root `package.json` to add a global skill-test sweep for this one leaf.** Codex's framing is correct. My Round-1 position said "the `package.json` test script must include this leaf's harness in its sweep so the failure surfaces in CI." That assumed a global sweep already exists or that it's appropriate to add one for this leaf. Both assumptions are wrong without verification. The correct shape is: the implementation phase first inspects existing `package.json` scripts; if there is already a `bun test` sweep that picks up `.claude/skills/*/test/**/*.test.ts` (or similar), this leaf's tests are picked up automatically; if not, this leaf documents the explicit local invocation `bun test .claude/skills/arch-define-entity/test` in `kit/quickref.md` and the implementation log, and does NOT add a new global script. Synthesis should drop my Round-1 wording about editing root `package.json` for the test sweep.

#### Refinement Codex prompted (alignment with "no ad hoc checks")

5. **Drop the hand-rolled JSON Schema validator option.** Codex's Round-1 rebuttal closes with: "do not hide schema validation behind ad hoc checks." My Round-1 Recommended Direction B.6 listed two options for the schema-validator dependency: (a) ajv as a workspace dependency, or (b) a hand-rolled minimal validator implementing only the keywords this schema uses. Option (b) is technical debt — it grows as the schema gains keywords and creates a per-skill validator that other skills cannot reuse. Codex's framing rejects it correctly. Synthesis should drop option (b) entirely. The implementation phase: (i) inspect `package.json` for an existing JSON Schema validator; (ii) if none exists, add ajv as a workspace dependency; (iii) record the workspace-dependency add in the implementation log; (iv) the script imports it from the workspace, not from a per-skill node_modules. No hand-rolled validator path.

#### Convergence reinforcement (no new fork; confirming alignment)

- **Tier-2 dependency declaration in SERIES.md and quickref.md.** Codex says: "document the explicit command that demonstrates the pending Leaf 9 dependency, and record the dependency in `SERIES.md` and `kit/quickref.md`." That matches my Round-1 B.10 (quickref body) and B.11 (SERIES.md cross-skill runtime dependencies block). Both positions agree the dependency is recorded as documentation in two locations; the only Round-1 disagreement was the test-runner wiring, which I now concede in concession 1 above.
- **Script-internal tests over global sweep.** Codex's "explicit local verification, for example `bun test .claude/skills/arch-define-entity/test`, without changing global scripts" matches my Round-1 K. The Tier-1 harness lives under the skill's `test/` folder; the implementation log records the explicit test command for reviewers.
- **Net summary in Codex's rebuttal closing.** Codex writes: "accept Claude's executable-script correction and the need for `Bash`; reject the hard-failing Tier-2 test as part of passing default verification unless the issue is intentionally blocked; keep `business_name` display-oriented; and keep override semantics aligned with the synthesized planning brief unless synthesis reopens them." I agree with all four points after Round 2.

#### Push-backs (Round 2)

None. Each of Codex's three substantive challenges either corrected real contract drift in my Round-1 position (business_name slug regex, partial-override blacklist-honoring), surfaced a real execution contradiction (Tier-2 stub in default sweep), or sharpened a verification clause I should adopt (no global package.json edit, no hand-rolled validator). Codex did not contest the implementation-detail pins my Round 1 surfaced that Codex's Round-0 position was silent on (9-test-case Tier-1 sweep plus placeholder-scan = 10, JSON output literal-construction discipline, transitions empty-intersection invariant, persona_id 16-hex-char truncation, universal-bans.json shape contract). Those pins stand.

#### Net effect on the implementation checklist (Round-2 deltas only)

- **Move Tier-2 dependency check out of `test/`.** Replace `test/tier-2.threshold-inheritance.test.ts` with `scripts/check-leaf-9-dependency.ts` — a standalone Bun script that exits 0 if `pbn-network-config.schema.json` exists with the three threshold fields and 1 otherwise. Document the explicit invocation command in `kit/quickref.md` and the implementation log. Default `bun test` does NOT sweep it. `framework:verify` does NOT depend on it.
- **Update `business_name` regex to display form.** Recommended Direction B.1: change `business_name` regex from `^[a-z0-9-]+$` to a display-name shape such as `^[A-Z][A-Za-z0-9 &',.\-]{2,63}$`; bounded 3-64 chars; deterministic display name, not a slug. Update the deterministic name template (B.7) to fill display-cased stems/descriptors with display-friendly joiners (spaces, ampersands, periods) instead of hyphens. Update `examples/persona.<site_type>.json` × 3 expectations and the Tier-1 schema-validity assertions accordingly. Note that domain slugging stays the orchestrator's concern, derived from the display name when needed.
- **Update partial `archetype_override` semantics.** Remove my Round-1 Risk 8 mitigation. Pin: partial override picks deterministically from ALL three temperaments of the named base archetype, ignoring the blacklist entirely. Update Tier-1 test 6 (`archetype_override_partial`) to assert override-wins-against-fully-blacklisted-base. Document in `kit/quickref.md` that override expresses operator authority over the automatic-selection path.
- **Remove root `package.json` sweep edit step.** Drop the Round-1 "the `package.json` test script must include this leaf's harness in its sweep" wording from Risk framing and from the verification clauses. Document the explicit local test command (`bun test .claude/skills/arch-define-entity/test`) in `kit/quickref.md` and the implementation log instead. The implementation phase inspects existing `package.json` first; if a global sweep already picks up skill tests, this leaf is picked up automatically with no edit; if not, no global edit is added by this leaf.
- **Drop hand-rolled JSON Schema validator option.** Recommended Direction B.6 schema-validator decision: pin `ajv` as the canonical choice if no existing validator is in `package.json`. Drop option (b) entirely.

After Round 2, the implementation disagreement surface is essentially closed. All five Round-2 deltas above are corrections to my Round-1 position, prompted by Codex's rebuttal. Codex's executable-script + Bash + script-driven core remain accepted from my Round 1. Synthesis has no remaining real fork — every Round-1 fork has either resolved by mutual agreement or by my concession to Codex's tighter framing. The phase is ready to advance to `I-synth` once both rebuttal addendums are substantive (mine now is; Codex's, written before this Round-2, is also substantive).

## Addendum Log

- 2026-05-05: Initial independent implementation position written from `implementation/plan.md` (placeholder), `planning/plan.md` (synthesized binding decisions), `SERIES.md` (Skill Creation Standard contract), `meta-create-skill/SKILL.md` (handoff envelope contract), and live repo state. `implementation/codex.md` was not read.
- 2026-05-05: Rebuttal addendum written against Codex's independent implementation position in `implementation/codex.md`. Codex's then-pending rebuttal addendum was not read.
- 2026-05-05: Round-2 rebuttal-of-rebuttal written at user request, responding to Codex's now-present rebuttal addendum in `implementation/codex.md`. Four substantive concessions (Tier-2 stub out of default sweep, business_name as display name, partial override bypasses blacklist, no root package.json edit), one Codex-prompted refinement (drop hand-rolled validator option), zero counter-push-backs. Disagreement surface closed; phase ready for synthesis.
