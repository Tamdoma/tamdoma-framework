# Seeded Issue

## User Intent Snapshot

While driving a satellite-network build to its `per-site-image-bootstrap` phase, the operator expected to dispatch the `design-bootstrap-image-slots` skill against the artifacts the blueprint's earlier phases actually produced. Instead the phase cannot run: the skill's real input contract does not match what the blueprint feeds it. The operator wants the systemic seam — not this one network's data — repaired so the phase runs on every future satellite network without a hand-built bridge.

## Observed Symptom

`per-site-image-bootstrap` (skill `design-bootstrap-image-slots`) cannot consume the outputs of the phases that precede it in the `satellite-network` blueprint. Three concrete failures surface when the skill's model loader runs against real upstream deliverables:

1. **Design tokens wrong type and shape.** The skill reads its design-system input with a JSON parser and requires an object exposing `chosen_ds_slug` plus `tokens.colors.{primary,secondary,accent,surface}`. The blueprint's design phase emits a YAML token file with none of that top-level shape, so the shape assertion halts.
2. **Design tokens are not even internally uniform.** The design phase emits at least three structurally different token layouts across its own skill versions and site types (a "SLIM" primitive/semantic split; an explicit `base:`-anchor layout; a quoted-numeric-scale layout). The anchor brand colors and the surface color live in a different location in each, so no single field-path read can extract them.
3. **Anatomy is the wrong container and carries out-of-enum page kinds.** The skill maps over an anatomy `pages` array whose every element must carry a `page_kind` drawn from a fixed page-kind enum. The blueprint's schema-discovery phase emits `pages` as an object keyed by slug (not an array), and for some site types it emits page kinds the image skill's slot-rules enum does not contain — so the model builder dereferences an undefined slot rule and throws.

## Expected Behavior

Each phase in a blueprint hands the next phase artifacts that satisfy the next skill's declared input contract. A consumer skill's runtime input requirements, the blueprint's phase-input map, and the producer skill's actual output shape must agree. `per-site-image-bootstrap` should load its persona, anatomy, and design-token inputs and produce image slots for any site the blueprint legitimately supports, with no per-run manual adapter.

## Violated Intent

The framework's core promise is that a blueprint is a deterministic pipeline whose phases compose: an upstream phase's output *is* a valid downstream input, enforced by handoff and phase-input contracts. That promise is broken here. The consumer skill was authored against a *different* upstream than the one this blueprint wires into it, the phase-input map documents inputs that the consumer's code does not actually accept, and no schema pins the producer's output — so the "outputs compose into inputs" invariant silently does not hold at this seam.

## Why This Is Systemic

- The defect lives in shared, reusable surfaces — a skill's input contract, a blueprint's phase-input map, and a producer skill's (un-pinned) output shape — not in one network's data. Every satellite-network run reaches this same seam and breaks the same way.
- It is not operator-caused. The operator authored no token file and typed no page-kind string; the upstream *skills* generated all of it from config. A legitimate site-type choice (e.g. a Q&A/topic-cluster site) is enough to trigger the page-kind failure, which means the pipeline fails on inputs it advertises as supported.
- The individual upstream deliverables are each valid against their own producer. The failure is purely in the contract *between* phases, which is the definition of a systemic contract gap rather than a local artifact error.

## Broken Systemic Contract

Three coupled contract breaks form one seam:

1. **Consumer-input vs. blueprint-wiring mismatch.** The image-bootstrap skill's runtime requires a "chosen design system" object (the output shape of a *pool-picker* design skill) and a page-kind-bearing anatomy array. The satellite-network blueprint instead feeds it a *generative* design skill's YAML tokens and a schema-discovery object. The phase-input map names inputs (an IA site-tree file plus the YAML tokens file) that the consumer's code does not accept.
2. **Unpinned producer output schema.** The generative design skill has no enforced output schema, so its token file drifts in structure across versions and site types. Any consumer is left guessing where the anchor colors and surface color live.
3. **Page-kind vocabulary drift.** The schema-discovery producer and the image-bootstrap consumer do not share one page-kind taxonomy. The producer can emit kinds the consumer's slot-rules enum has never heard of.

## Scope Of The Problem

In scope (systemic):
- Reconcile the image-bootstrap skill's declared/real input contract with the satellite-network blueprint's phase-input map and the actual upstream producers.
- Pin the generative design skill's token output with an enforced schema (or define a canonical adapter/contract the consumer can rely on).
- Establish one shared page-kind taxonomy (or an enforced mapping) spanning schema-discovery and image-bootstrap, so a supported site type never yields an out-of-enum kind downstream.

Out of scope (explicitly excluded local cleanup):
- The run-local, deterministic input adapter currently bridging this one network's ten sites. It is a temporary workaround, not part of the systemic fix, and must not be mistaken for the durable contract repair.
- Any hand-normalization of this network's existing token or schema deliverables.

## Recommended Direction

Treat this as one contract-reconciliation issue with three tightly-coupled facets that should be planned together because they share the same seam:

1. **Contract reconciliation.** Decide the single source of truth for the image-bootstrap inputs and make the three surfaces agree: the consumer skill's input manifest, the blueprint phase-input map, and the producer outputs. Either adapt the consumer to the generative design + schema-discovery outputs, or insert a sanctioned, schema-validated transform phase between them — but pick one and encode it so handoff validation enforces it.
2. **Producer output schema.** Define and enforce a token-output schema on the generative design skill so downstream consumers have a stable, versioned shape to read (anchor colors and surface color at known paths). Version drift must fail loudly at the producer, not silently at the consumer.
3. **Shared page-kind taxonomy.** Establish one authoritative page-kind enum (or an enforced producer→consumer mapping) so schema-discovery cannot emit a kind that image-bootstrap's slot rules lack. Adding a new supported site type should require extending the shared taxonomy in one place.

Sequencing note: facet 1 defines the target contract; facets 2 and 3 are the enforcement mechanisms that keep the contract true. Plan 1 first, then 2 and 3 against the contract it fixes.

## Acceptance Criteria

- `per-site-image-bootstrap` runs to completion for every site type the satellite-network blueprint advertises, with no per-run manual input adapter.
- The image-bootstrap consumer's declared inputs, the blueprint phase-input map, and the upstream producers' outputs are mutually consistent, and a mismatch is caught by handoff/phase-input validation rather than surfacing as a runtime throw.
- The generative design skill's token output validates against an enforced schema; a structurally divergent token file fails at the producer.
- Schema-discovery cannot emit a page kind that image-bootstrap's slot rules do not cover; the shared taxonomy (or mapping) is enforced.
- Re-running the same blueprint on a fresh network reaches and clears image-bootstrap without reintroducing a bridge.

## Constraints And Exclusions

- Do not encode the run-local adapter, or any one-network data fix, as part of the systemic remedy.
- Preserve the deterministic, offline nature of image-bootstrap (no raster generation, image APIs, external fonts, or model-emitted SVG).
- Do not silently widen the image slot-rules enum to swallow arbitrary kinds; the taxonomy must be a deliberate shared contract, not a catch-all.
- Keep the fix at the contract layer; avoid reshaping individual site deliverables to paper over the seam.

## Sanitized Evidence Summary

- During the image-bootstrap phase, the runtime required a pool-picker "chosen design system" object and a page-kind-bearing anatomy array, but the blueprint supplied a generative design skill's YAML tokens and a schema-discovery object keyed by slug — the consumer was built for a different upstream than the blueprint wires in.
- The blueprint's phase-input map documents design/anatomy inputs that the consumer skill's code does not actually accept.
- The generative design skill emits at least three structurally different token layouts across versions/site types, with anchor and surface colors in different locations — there is no enforced output schema.
- A legitimate site type produced page kinds outside the image skill's slot-rules enum, causing the model builder to dereference an undefined slot rule and throw.

## Grounding Anchors

- .claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs
- .claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs
- .claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs
- .claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json
- .claude/skills/design-bootstrap-image-slots/SKILL.md
- .claude/skills/design-pick-from-pool/schemas/chosen-ds.schema.json
- .claude/workspaces/seo/satellite-network/phase-input-map.json
- .claude/workspaces/seo/blueprints/satellite-network.md
- .spec/workspaces/seo/deliverables/seo/satellite-network/fredericksburg-hvac-2026-q3/site-*/04-design/tokens.yaml
- .spec/workspaces/seo/deliverables/seo/satellite-network/fredericksburg-hvac-2026-q3/site-*/02-schema/schema.json

## Doc/Code Tensions

- `phase-input-map.json` declares `per-site-image-bootstrap` inputs as `03-ia/site-tree.json` + `05-design-system/tokens.yaml`, but the skill code (`load-model.mjs`) reads a JSON "chosen design system" (shape of `design-pick-from-pool`'s `chosen-ds.schema.json`) plus a page-kind-bearing anatomy array. The documented inputs diverge from the enforced runtime contract.
- `SKILL.md` frontmatter names `anatomy_path` as "Leaf 4 site anatomy JSON with page slugs and kinds," but the schema-discovery deliverable (`02-schema/schema.json`) exposes `pages` as an object keyed by slug, not the array the code maps over; and its page kinds are not constrained to the consumer's `leaf4PageKinds` enum.
- `SKILL.md` names `chosen_design_system_path` as "Leaf 7 chosen-ds JSON," which matches `design-pick-from-pool`, but the satellite-network blueprint's design phase is `design-create-design-system` (YAML tokens), so the named producer and the wired producer disagree.
