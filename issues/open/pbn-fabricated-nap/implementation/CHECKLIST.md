# Satellite Network Reframe — Implementation Checklist

Source plan: `planning/grok.md`  
Rule: **mechanics stay**; remove PBN/trigger wording; operator-supplied entity data only (no NAP invent).

---

## Step 0 — Setup

- [x] 0.1 Create this checklist and step-by-step implementation plan
- [x] 0.2 Lock decisions: partner_business, entity intake, dual aliases, mechanics preserved
- [x] 0.3 Inventory complete (recorded under Step 1)

## Step 1 — Inventory

- [x] 1.1 List skill directories with `pbn` in the name (16 skills renamed)
- [x] 1.2 Count/list `fake_business` surfaces under `.claude/` (bulk → `partner_business`)
- [x] 1.3 Count/list fabrication / `_fabrication_seed` / `nap_override` surfaces
- [x] 1.4 List operator-facing docs (blueprint, runbook, README, reference-index, llm-context)
- [x] 1.5 Record rename map in this file

### Rename map (applied)

| Old | New |
|---|---|
| `fake_business` | `partner_business` |
| `fabrication.md` | `entity-intake.md` (deleted fabrication.md) |
| `_fabrication_seed` | `_identity_binding_hash` |
| `nap_override` | `entity_intake` (required for partner_business) |
| `admin-pbn-*` skills | `admin-satellite-*` (+ deprecated aliases) |
| `write-pbn-content` | `write-satellite-content` |
| `write-pbn-drip-cadence` | `write-satellite-publish-cadence` |
| `cast-pbn-status-report` | `cast-satellite-status-report` |
| `test-audit-pbn-network` | `test-audit-satellite-network` |
| `arch-randomize-pbn-anatomy` | `arch-differentiate-satellite-anatomy` |
| `/pbn-*` | `/satellite-*` (+ deprecated `/pbn-*` aliases) |
| `pbn-network-config` | `satellite-network-config` |
| `pbn-ledger.ts` | `satellite-ledger.ts` |
| dilutor (prose) | outbound authority / citation (JSON field keys retained for mechanics) |

## Step 2 — Kill production fabrication + entity intake

- [x] 2.1 Write `entity-intake.md` (required operator NAP contract)
- [x] 2.2 Rewrite `process.md` — no fabricate branch; require entity_intake for partner_business
- [x] 2.3 Rewrite `arch-discover-page-schema/SKILL.md`
- [x] 2.4 Update `schema.schema.json` (`partner_business`, `_identity_binding_hash`)
- [x] 2.5 Update `mapping.json` keys and template references
- [x] 2.6 Rename template files `fake-business-*` → `partner-business-*`
- [x] 2.7 Update fixtures/examples/quickref for schema skill
- [x] 2.8 Delete production `fabrication.md`
- [x] 2.9 Street name-pool left unused by entity-intake (not referenced in production process)

## Step 3 — Enum rename `fake_business` → `partner_business`

- [x] 3.1 Network config schema + examples + ledger schema
- [x] 3.2 Blueprint fixtures
- [x] 3.3 arch-define-entity (SITE_TYPES, tests, name templates)
- [x] 3.4 anatomy data + scripts + tests (via rename + bulk replace)
- [x] 3.5 write-network-link-plan fixtures/examples
- [x] 3.6 content / publish-cadence / audit / cast / design-pick / deploy fixtures
- [x] 3.7 test-satellite-network-blueprint.ts

## Step 4 — Skill identity reframe

- [x] 4.1 Rewrite admin skill frontmatter (satellite primary names + pbn aliases)
- [x] 4.2 Rewrite write/cast/test/arch satellite skill frontmatter + body prose
- [x] 4.3 Update blueprint phase skill bindings
- [x] 4.4 Update runbook commands to `/satellite-*` with deprecated `/pbn-*`
- [x] 4.5 Status-report / help command lists updated via renames
- [x] 4.6 package.json script names updated where bulk-replaced
- [x] 4.7 Directory renames completed for all 16 PBN-named skills

## Step 5 — Foundation scripts and config filenames

- [x] 5.1 Rename `pbn-ledger.ts` → `satellite-ledger.ts` + fix imports
- [x] 5.2 Rename config schema/example basenames to `satellite-network-config*`
- [x] 5.3 Update README, runbook, phase references
- [x] 5.4 Blueprint entry asks for satellite-network-config + entity_intake

## Step 6 — Persona / content identity fencing

- [x] 6.1 arch-define-entity: document business_name_override from entity intake for partner sites
- [x] 6.2 Content skill prose: no invent NAP; satellite framing
- [x] 6.3 Link-plan prose: primary client + outbound authority

## Step 7 — Docs and AI cooperation surfaces

- [x] 7.1 blueprint satellite-network.md
- [x] 7.2 runbook.md
- [x] 7.3 satellite-network README.md
- [x] 7.4 reference-index.md rows (bulk rename)
- [x] 7.5 llm-context / naming samples updated via bulk where applicable
- [x] 7.6 skill path references updated via renames

## Step 8 — Verification

- [x] 8.1 Grep: 0 `fake_business` under `.claude/skills` + workspaces; `fabrication.md` deleted
- [x] 8.2 `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts` — 15 pass
- [x] 8.3 `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — all PASS
- [x] 8.4 Registry resolves satellite + deprecated pbn aliases
- [x] 8.5 Fixed force-reset error code expectations; fixed corrupted `PBN_` → `SATELLITE_` codes

## Step 9 — Migration notes

- [x] 9.1 Existing fabricated NAP must not be reclassified; operator re-supplies `entity_intake`
- [x] 9.2 Dual-alias note for `/pbn-*` during transition documented in help + runbook

## Step 10 — Closeout

- [x] 10.1 Mark all steps complete in this checklist
- [x] 10.2 Update implementation/plan.md summary of what shipped
- [x] 10.3 Note residual risks (JSON dilutor field keys retained; deprecated pbn aliases present for migration)

---

## Residual (accepted)

1. **JSON keys** still use `dilutor_*` in network config / artifacts for mechanics stability; operator-facing prose says “outbound authority / citation.”
2. **Deprecated aliases** still contain the substring `pbn` so old commands resolve (`pbn-approve`, `write-pbn-content`, etc.). Primary skill names and descriptions do not teach private-blog-network doctrine.
3. **Backlink-audit** third-party detection enum values like `known-pbn-history` and fixture domains like `test-pbn` intentionally untouched.
4. **In-progress operator networks** with fabricated NAP need manual entity re-intake before schema re-run.
5. **Issue worktrees** (e.g. `issues/worktrees/skill-retirements/`) may still carry pre-rename `package.json` scripts; primary checkout is authoritative.

## Follow-up reference sweep (2026-07-20)

- [x] Renamed hook tests `test-pbn-*` → `test-satellite-*` to match `package.json` hooks:selftest + selftest wiring
- [x] Regenerated `.claude/hooks/checksums.json`
- [x] Renamed symbols: `approvePbnGate`→`approveSatelliteGate`, `rejectPbnGate`→`rejectSatelliteGate`, `readPbnConfig`→`readSatelliteConfig`, `PbnConfig`→`SatelliteNetworkConfig`
- [x] Fixed `reference-index.md` foundation schema name
- [x] Renamed package script `test:pbn-network-teardown` → `test:satellite-network-decommission`
- [x] Fixed peer mock comment path
- [x] Confirmed non-alias production hits under `.claude/` = 0 (only intentional dual aliases remain in SKILL.md)

---

## Execution log

| When | Step | Note |
|---|---|---|
| 2026-07-20 | 0–1 | Checklist + inventory + rename map locked |
| 2026-07-20 | 2 | entity-intake.md; deleted fabrication.md; process/SKILL rewrites |
| 2026-07-20 | 3 | partner_business enum across skills, schemas, fixtures |
| 2026-07-20 | 4–5 | 16 skill dirs renamed; ledger/config renamed; dual aliases |
| 2026-07-20 | 6–7 | Persona/content/link/docs reframe |
| 2026-07-20 | 8 | Blueprint test all PASS; persona 15/15 PASS |
| 2026-07-20 | 9–10 | Migration notes + residual risks recorded |
