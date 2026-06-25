# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/`

## User Intent Snapshot

**Requested change.** Add a terminal `url-indexing` phase to `local-business-website.md`, immediately after `deployment-go-live` and before `seo-audit-offer`, hard-gated, sourcing URLs from the live canonical sitemap via the `dev-index-urls` skill.

**Outcome sought.** A freshly gone-live local-business site submits its canonical URLs for indexing before the build lifecycle ends, blocking at a checkpoint until indexing succeeds or the operator waives.

**Why this matters now.** This is one of three identical wirings; it can run in parallel with the other two once the skill (leaf 01) exists.

**Constraints and exclusions.** Edit only `local-business-website.md`. No edit to `validate-handoff-schema.ts` (the generic validator already enforces the new handoff-schema rows). No other blueprint touched. No indexer-skill edits.

**Decision trigger.** Operator approval; "done" when the phase, handoffs, PCC rows, and all index/assignment/checkpoint surfaces are consistent and validate.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **PCC enforcement = standard handoff-schema row, no `.ts` change.** The PCC rows live in the blueprint's Phase Contracts table; `validate-handoff-schema.ts` is the generic handoff-v1 validator and is not edited.
2. **Hard gate = `checkpoint: true` + blocking handoff-schema PCC row(s).** The "indexing actually succeeded" guarantee comes from the skill's all-accepted HALT plus the checkpoint, not from the PCC row (which only proves the handoff JSON is well-formed).
3. **Waiver = phase checkpoint approval.**

## Observed Symptom

`local-business-website.md` ends at `deployment-go-live (29) -> seo-audit-offer (30) -> seo-audit-call (31) -> seo-fix-call (32)` with no URL-indexing step. The go-live -> seo-offer transition is `local-business-golive-seo-offer-handoff` (PCC-LBW-912).

## Expected Behavior

A `url-indexing` phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) runs after `deployment-go-live` and before `seo-audit-offer`. The go-live -> seo-offer handoff is re-pointed through it (go-live -> url-indexing -> seo-offer), each transition carrying a blocking handoff-schema PCC row. On any rejected/invalid URL, missing/wrong-host sitemap, or transport error, the skill HALTs and the phase parks at its checkpoint until the operator fixes or waives.

## Scope Of The Leaf

`local-business-website.md` only:
- `phases:` frontmatter — insert `url-indexing` between `deployment-go-live` and `seo-audit-offer`.
- Phase Index table — insert the row; renumber 30-32 onward.
- Skill Assignments table — add the `url-indexing` / `dev-index-urls` row.
- Handoffs section — re-point go-live -> url-indexing -> seo-offer.
- Phase Contracts (Blocking) — re-point `local-business-golive-seo-offer-handoff` (PCC-LBW-912) to go-live -> url-indexing and add a new `local-business-indexing-seo-offer-handoff` (`PCC-LBW-915` — 912/913/914 are used, 915 is next-free, confirmed in the blueprint).
- User Checkpoints — add the url-indexing checkpoint.
- Metadata phase count ("33 phases" -> "34") and workflow diagram if it shows a count.
- User Checkpoint entries with hardcoded phase numbers (seo-audit-offer / seo-fix-return) renumber +1.

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro.

## Non-Goals

- No edit to the shared `validate-handoff-schema.ts` beyond nothing (no change required).
- No other blueprint file.
- No new behavior beyond inserting and wiring the phase.

## Deliverables

A `local-business-website.md` carrying the `url-indexing` phase, re-pointed handoffs, two blocking handoff-schema PCC rows, and updated Phase Index, Skill Assignments, Handoffs, and User Checkpoints surfaces, validating green.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/local-business-website.md` (full structure, phase index, handoffs, Phase Contracts incl. PCC-LBW-912).
- `.claude/hooks/validation/validate-handoff-schema.ts` (generic validator; no per-blueprint row data lives here).
- Leaf 01 planning brief (the `dev-index-urls` skill + `phases/index-from-sitemap` contract this phase depends on).

## Findings

- **F1.** The terminal tail and the exact re-point target (`local-business-golive-seo-offer-handoff`, PCC-LBW-912) are confirmed in the blueprint.
- **F2.** The generic validator reads handoff JSON, not blueprint rows; a standard handoff-schema PCC row needs zero `.ts` change. The seed's "wired to validate-handoff-schema.ts / do not modify beyond data rows" conflates the blueprint table with the validator.
- **F3.** Dependency barrier: this leaf needs leaf 01's skill + `phases/index-from-sitemap` to exist and pass the skill-shape scan before the phase's `subroutines:` reference validates (handoff continuity check in the validator).

## Decision Framing

1. **One re-pointed handoff + one new, or two new?** Option (a): rename/re-point `local-business-golive-seo-offer-handoff` to go-live -> url-indexing and add `local-business-indexing-seo-offer-handoff`. Option (b): keep ids stable and add only the new transition. Prefer (a) for accurate produced_by/consumed_by.
2. **New PCC id number.** `PCC-LBW-915` (912/913/914 used; 915 confirmed next-free in the blueprint).
3. **Checkpoint actor/type.** `url-indexing` is a skill phase with `checkpoint: true`; confirm the checkpoint row shape matches sibling skill-phase checkpoints (not a manual/user phase).

## Detailed Checklist

- [ ] Insert `url-indexing` phase in `phases:` (skill `dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) between go-live and seo-offer.
- [ ] Phase Index: insert row, renumber 30-32 -> 31-33; keep names stable.
- [ ] Skill Assignments: add the `url-indexing` / `dev-index-urls` (go-live-sourced) row.
- [ ] Handoffs: re-point go-live -> url-indexing -> seo-offer with context/validation criteria.
- [ ] Phase Contracts (Blocking): re-point PCC-LBW-912 to go-live -> url-indexing; add `local-business-indexing-seo-offer-handoff` (PCC-LBW-915).
- [ ] User Checkpoints: add the url-indexing checkpoint entry AND update existing entries that carry hardcoded phase numbers (the "After Phase 30 (SEO Audit Offer)" and "After Phase 32 (SEO Fix Return)" entries shift to 31 and 33).
- [ ] Update the stated phase count (Metadata "33 phases" -> "34 phases") and the workflow diagram if it shows a count.
- [ ] Validate: `bun run hooks:verify`, handoff-schema validation, and any blueprint Phase Contract validation green for this blueprint.

### Preservation constraints
- [ ] Edit only `local-business-website.md`.
- [ ] Do not modify `validate-handoff-schema.ts` or any other blueprint.
- [ ] Preserve the existing SEO excursion tail (seo-audit-offer/call, seo-fix-call) and its contracts.

## Acceptance Criteria

- The `url-indexing` phase is present and correctly ordered (after go-live, before seo-offer).
- The go-live -> url-indexing -> seo-offer handoffs validate; two blocking handoff-schema PCC rows exist.
- Phase Index, Skill Assignments, Handoffs, User Checkpoints all reflect the new phase consistently.
- Framework verify is green for this blueprint.

## Constraints And Exclusions

- Edit only this blueprint file; do not modify the shared validator beyond nothing; no other blueprint touched.
- Hard gate realized via checkpoint + blocking contract + the skill's all-accepted HALT.

## Done Means

`local-business-website.md` runs a hard-gated `url-indexing` phase after go-live, validating green, with all index/assignment/handoff/checkpoint surfaces consistent.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "wired to validate-handoff-schema.ts."** Resolved: the PCC row is a blueprint-table data row enforced by the generic validator; no `.ts` change. Recorded so this leaf does not absorb validator work.
- **PCC namespace.** LBW namespace is `PCC-LBW` (confirmed). New id `PCC-LBW-915` (912/913/914 used; 915 confirmed next-free).

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Locked: standard handoff-schema PCC row (no `.ts` change); checkpoint+contract+skill-HALT hard gate; checkpoint waiver. Re-point target PCC-LBW-912 confirmed in the blueprint.
