---
version: "1.0.0"
skill: arch-define-entity
---

# Arch Define Entity Quick Reference

Default-loaded context for `arch-define-entity`. The skill produces one deterministic `01-persona/persona.json` artifact for one satellite-network site.

## Execution Contract

1. Read handoff JSON from `$ARGUMENTS`.
2. Require `handoff.inputs.niche`, `geography`, `site_type`, `seed`, `archetype_blacklist`, and `identity_blacklist`.
3. Require `handoff.outputs.persona_path` and `handoff.outputs.log_path`.
4. Invoke `scripts/generate-persona.ts` with the handoff path.
5. Verify output and log paths exist.
6. Return only `DONE` and the log path.

## Determinism Contract

The core seed is `sha256(niche|geography|site_type|seed|canonical_blacklist)`. The identity seed is `sha256(niche|geography|site_type|seed|canonical_identity_blacklist)` and draws one record from `data/editorial-identities.json` (20 records, `ed-NN` ids). The persona id is `sha256(niche|geography|site_type|seed|brand_archetype|temperament).slice(0,16)`, deliberately excluding both blacklists. Output is `_schema_version` 1.1.0; keys are written in fixed order through one object literal and `JSON.stringify(persona, null, 2)`, ending with the required `editorial_identity` record (`identity_id`, `site_reason`, `topic_focus`, `research_method`, `voice`).

## Override Semantics

`archetype_blacklist` is an array of `{brand_archetype, temperament}` cells. Automatic selection excludes blacklisted cells and halts with `all_cells_blacklisted` when no cell remains. `identity_blacklist` is an array of pool ids (`ed-NN`); the draw excludes blacklisted records and halts `identity_pool_exhausted` when none remain. A full or partial `archetype_override` bypasses the persona blacklist; partial override picks one of all three temperaments for that base archetype deterministically.

## Universal Bans

`data/voice-pools/universal-bans.json` is the network-level list with shape `{_schema_version, phrases}`. This skill prevents overlap between universal bans and per-site `voice_seed.banned_transitions`. Leaf 10 unions the two lists at prompt assembly time.

## Verification

Run the deterministic test suite with:

```bash
bun test ./.claude/skills/arch-define-entity/test
```

Run the Leaf 9 dependency check on demand with:

```bash
bun ./.claude/skills/arch-define-entity/scripts/check-leaf-9-dependency.ts
```

The dependency check is not part of default verification until Leaf 9 publishes the threshold, provider, and model fields.

## Business Name

`business_name` is a display name, not a slug. It validates against `^[A-Z][A-Za-z0-9 &',.\-]{2,63}$`; domain slugging belongs to the orchestrator or deployer.

## Failure Modes

- `invalid_handoff`: required handoff inputs or outputs are missing.
- `invalid_site_type`: the site type is outside the v1 enum.
- `invalid_archetype_override`: override values are outside the 8-by-3 taxonomy.
- `all_cells_blacklisted`: automatic selection has no remaining cell.
- `invalid_identity_blacklist`: an `identity_blacklist` entry is not a pool id.
- `identity_pool_exhausted`: every pool record is blacklisted, so no identity can be drawn.
- `transition_intersection_nonempty`: signature and banned transition choices overlap.
- `persona_schema_invalid`: generated output failed schema validation.

## Downstream Consumers

`arch-create-ia`, `design-bootstrap-image-slots`, `write-satellite-content`, `test-audit-satellite-network`, and `write-satellite-publish-cadence` consume this persona contract downstream.

## Reproducible Fixtures

Reference examples are generated from fixed fixtures:

- `persona.partner_business.json`: residential plumbing, Portland, `partner_business`, seed `fixture-partner-business`.
- `persona.review_or_comparison.json`: solar installers, Phoenix, `review_or_comparison`, seed `fixture-review`.
- `persona.info_or_blog.json`: indoor gardening, Madison, `info_or_blog`, seed `fixture-info`.
