# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/04p-ecommerce-wiring/`

## User Intent Snapshot

**Requested change.** Add a terminal `url-indexing` phase to `ecommerce-website.md`, immediately after `deployment-go-live` and before `seo-audit-offer`, hard-gated, sourcing URLs from the live canonical sitemap via `dev-index-urls`.

**Outcome sought.** A gone-live ecommerce site submits its canonical URLs for indexing before the lifecycle ends, parking at a checkpoint until indexing succeeds or the operator waives.

**Why this matters now.** One of three identical wirings; runs in parallel once leaf 01 exists.

**Constraints and exclusions.** Edit only `ecommerce-website.md`. No `validate-handoff-schema.ts` edit. No other blueprint. No indexer-skill edit.

**Decision trigger.** Operator approval; "done" when phase, handoffs, PCC rows, and all surfaces validate.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **PCC enforcement = standard handoff-schema row, no `.ts` change.**
2. **Hard gate = `checkpoint: true` + blocking PCC row + the skill's all-accepted HALT.**
3. **Waiver = phase checkpoint approval.**

## Observed Symptom

`ecommerce-website.md` ends at `deployment-go-live (6-go-live) -> seo-audit-offer (6c)` with no URL-indexing step. The go-live -> seo-offer transition is `ecommerce-golive-seo-offer-handoff` (PCC-ECOM-034).

## Expected Behavior

A `url-indexing` phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) runs after `deployment-go-live` and before `seo-audit-offer`, with the go-live -> seo-offer handoff re-pointed through it and blocking handoff-schema PCC rows on each transition. The skill HALTs (and the phase parks at its checkpoint) on any rejected/invalid URL, wrong-host/missing sitemap, or transport error.

## Scope Of The Leaf

`ecommerce-website.md` only: `phases:` insert (new id `6-index` between `6-go-live` and `6c`); Phase Index insert; Skill Assignments row; Handoffs re-point; Phase Contracts (Blocking) re-point `ecommerce-golive-seo-offer-handoff` (PCC-ECOM-034) to go-live -> url-indexing and add `ecommerce-indexing-seo-offer-handoff` (`PCC-ECOM-037` — 034/035/036 are all used, 036 = `ecommerce-seo-fix-return-gate`); User Checkpoints entry; metadata/diagram phase count.

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro.

## Non-Goals

- No `validate-handoff-schema.ts` change.
- No other blueprint file.
- No new behavior beyond inserting and wiring the phase.

## Deliverables

`ecommerce-website.md` carrying the `url-indexing` phase, re-pointed handoffs, two blocking handoff-schema PCC rows, and updated Phase Index, Skill Assignments, Handoffs, and User Checkpoints, validating green.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/ecommerce-website.md` (terminal tail, Phase Contracts incl. PCC-ECOM-034/035, `6-go-live`/`6c`).
- `.claude/hooks/validation/validate-handoff-schema.ts` (generic validator).
- Leaf 01 planning brief (skill + `phases/index-from-sitemap`).

## Findings

- **F1.** Ecommerce uses the `PCC-ECOM` namespace (NOT the seed's assumed `PCC-ECW`); re-point target is `ecommerce-golive-seo-offer-handoff` / PCC-ECOM-034. The tail band is fully occupied: PCC-ECOM-034 (go-live -> seo-offer), PCC-ECOM-035 (seo-offer -> audit-call), PCC-ECOM-036 (`ecommerce-seo-fix-return-gate`). The new row therefore takes **PCC-ECOM-037**.
- **F2.** Standard handoff-schema rows need no `.ts` change.
- **F3.** Dependency barrier: leaf 01 skill + `phases/index-from-sitemap` must exist for the pinned-subroutine reference to validate.

## Decision Framing

1. **Re-point vs add-only** (prefer re-point for accurate produced_by/consumed_by).
2. **New PCC id number** — `PCC-ECOM-037` (034/035/036 occupied; 036 = `ecommerce-seo-fix-return-gate`).
3. **New phase id = `6-index`** between `6-go-live` and `6c`. The letter-suffix scheme means `6c`/`6d`/`6e` (seo-audit-offer/call, seo-fix) do NOT renumber, so existing `6c`/`6e` checkpoint labels stay stable.

## Detailed Checklist

- [ ] Insert `url-indexing` phase in `phases:` as `6-index` between `6-go-live` and `6c` (skill `dev-index-urls`, checkpoint true, subroutines pinned).
- [ ] Phase Index: insert the `6-index` row (no renumber of `6c`/`6d`/`6e` under the letter-suffix scheme).
- [ ] Skill Assignments: add the url-indexing / dev-index-urls row.
- [ ] Handoffs: re-point go-live -> url-indexing -> seo-offer with context/validation/failure-action.
- [ ] Phase Contracts (Blocking): re-point PCC-ECOM-034 to go-live -> url-indexing; add `ecommerce-indexing-seo-offer-handoff` (PCC-ECOM-037; 036 is taken by `ecommerce-seo-fix-return-gate`).
- [ ] User Checkpoints: add the url-indexing entry (existing `6c`/`6e` labels stay stable — no renumber).
- [ ] Metadata phase count: update the stated "33 phases" -> "34".
- [ ] Validate: `bun run hooks:verify` + handoff-schema validation green for this blueprint.

### Preservation constraints
- [ ] Edit only `ecommerce-website.md`.
- [ ] Do not modify `validate-handoff-schema.ts` or any other blueprint.
- [ ] Preserve the SEO excursion tail and its contracts.

## Acceptance Criteria

- The `url-indexing` phase is present and correctly ordered (after go-live, before seo-offer).
- go-live -> url-indexing -> seo-offer handoffs validate; two blocking handoff-schema PCC rows exist (PCC-ECOM-034 re-pointed + new PCC-ECOM-037; no id collision).
- Phase Index, Skill Assignments, Handoffs, User Checkpoints reflect the new phase consistently.
- Framework verify is green for this blueprint.

## Constraints And Exclusions

- Edit only this blueprint; no validator change; no other blueprint touched.
- Hard gate via checkpoint + blocking contract + the skill's all-accepted HALT.

## Done Means

`ecommerce-website.md` runs a hard-gated `url-indexing` phase after go-live, validating green, with all surfaces consistent.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed assumed `PCC-ECW`; actual namespace is `PCC-ECOM`.** Resolved to `PCC-ECOM` (confirmed in the blueprint).
- **PCC-ECOM-036 collision.** An earlier draft suggested `PCC-ECOM-036` for the new row, but 036 is already `ecommerce-seo-fix-return-gate` (confirmed in the blueprint). Resolved to `PCC-ECOM-037`.
- **Seed "wired to validate-handoff-schema.ts."** Resolved: blueprint-table data row enforced by the generic validator; no `.ts` change.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Corrected the PCC namespace to `PCC-ECOM` (re-point target PCC-ECOM-034 confirmed). Locked standard-row enforcement, checkpoint+contract+skill-HALT gate, checkpoint waiver.
