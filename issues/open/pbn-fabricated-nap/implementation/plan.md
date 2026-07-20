# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Reframe the satellite-network product so AI operators will build it as a client-related satellite site network; require operator-supplied business identity; keep pipeline mechanics.
- **Execution outcome sought:** Production surfaces use satellite/partner vocabulary; NAP invent path removed; multi-site ops mechanics unchanged under new names.
- **Why this implementation matters now:** PBN/fabrication wording blocked cooperation; operator supplies real partner data manually.
- **Constraints and exclusions:** Do not invent identity data. Do not delete drip/anonymize/link-plan/teardown mechanics—only reframe them.
- **Complexity posture:** Prefer rename + boundary fix over rebuilding the stack.
- **Execution trigger:** Operator directed Grok plan execution with step checklist.

## Implementation Scope

Executed in-repo under `.claude/skills/`, `.claude/workspaces/seo/`, blueprint, docs, and coupled tests.

## What Shipped

1. **Identity boundary:** `entity-intake.md` + required `entity_intake` for `partner_business`; `fabrication.md` deleted; process refuses invent.
2. **Enum:** `fake_business` → `partner_business` across schemas, skills, fixtures, templates.
3. **Skill renames (16):** `admin-pbn-*`, `write-pbn-*`, `cast-pbn-*`, `test-audit-pbn-network`, `arch-randomize-pbn-anatomy` → satellite-named directories with dual aliases.
4. **Foundation:** `satellite-network-config` schema/examples, `satellite-ledger.ts`.
5. **Operator docs:** blueprint, runbook, README, help, skill descriptions.
6. **Verification:** blueprint fixture suite PASS; arch-define-entity tests PASS after regression reseed for new site_type string.

## Non-Goals (honored)

- Did not remove publish cadence, DOM differentiation, anatomy variance, authority-citation injection, or decommission.
- Did not scrub third-party `known-pbn-history` audit vocabulary.
- Did not auto-migrate existing fabricated NAP into “real” entities.

## Ordered Execution Structure (completed)

1. Checklist + locks  
2. Kill fabrication / add entity intake  
3. Enum rename  
4. Skill + command renames + aliases  
5. Foundation path renames  
6. Prose reframe  
7. Tests + residual notes  

## Regression Checklist

- [x] Skill discovery and blueprint phase resolution remain valid.
- [x] Required operator facts contract exists at config boundary (`entity_intake`).
- [x] No production fabrication.md invent path remains.
- [x] Link/content/audit/publish-cadence mechanics still registered under new names.
- [x] Schema migration is explicit (new field + renamed enum; no silent fake→real).
- [x] Focused satellite-network blueprint verification passes.

## Rollout Notes

- Operators must provide `entity_intake` on every `partner_business` site before schema discovery.
- Deprecated `/pbn-*` and old skill aliases resolve during migration; prefer `/satellite-*` / `admin-satellite-*`.
- Existing networks built with fabricated NAP: archive or re-enter intake; do not reclassify.

## Done Means

Checklist at `implementation/CHECKLIST.md` is fully checked for the executed workstreams; residual risks are listed there.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/skills/arch-discover-page-schema/entity-intake.md`
- `.claude/skills/arch-discover-page-schema/process.md`
- `issues/open/pbn-fabricated-nap/planning/grok.md`

## Doc/Code Tensions

- JSON keys `dilutor_*` still use legacy tokens while operator-facing product language says outbound authority/citation. Acceptable residual for mechanics stability.
- Persona deterministic outputs changed for `partner_business` because `site_type` is in the seed hash; tests reseeded.
- Follow-up sweep renamed remaining Pbn* symbols, hook test filenames, checksums, and package scripts so hooks/selftest path wiring is one-to-one.

## Addendum Log

- 2026-07-20: Seeded during portable report import.
- 2026-07-20: Grok executed reframe per planning/grok.md; checklist fully updated.
