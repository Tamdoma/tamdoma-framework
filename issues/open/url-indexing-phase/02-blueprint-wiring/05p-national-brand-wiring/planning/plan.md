# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/`

## User Intent Snapshot

**Requested change.** Add a terminal `url-indexing` phase to `national-brand-website.md`, immediately after `deployment-go-live` and before `seo-audit-offer`, hard-gated, sourcing URLs from the live canonical sitemap via `dev-index-urls`.

**Outcome sought.** A gone-live national-brand site submits its canonical URLs for indexing before the lifecycle ends, parking at a checkpoint until indexing succeeds or the operator waives.

**Why this matters now.** One of three identical wirings; runs in parallel once leaf 01 exists.

**Constraints and exclusions.** Edit only `national-brand-website.md`. No `validate-handoff-schema.ts` edit. No other blueprint. No indexer-skill edit.

**Decision trigger.** Operator approval; "done" when phase, handoffs, PCC rows, and all surfaces validate.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **PCC enforcement = standard handoff-schema row, no `.ts` change.**
2. **Hard gate = `checkpoint: true` + blocking PCC row + the skill's all-accepted HALT.**
3. **Waiver = phase checkpoint approval.**

## Observed Symptom

`national-brand-website.md` ends at `deployment-go-live (29) -> seo-audit-offer (30) -> seo-audit-call (31) -> seo-fix-call (32)` with no URL-indexing step. The blueprint uses the `PCC-NBW` namespace and `national-brand-*` handoff naming; the go-live -> seo-offer transition is `national-brand-golive-seo-offer-handoff` (PCC-NBW-034, confirmed in the blueprint).

## Expected Behavior

A `url-indexing` phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) runs after `deployment-go-live` and before `seo-audit-offer`, with the go-live -> seo-offer handoff re-pointed through it and blocking handoff-schema PCC rows on each transition. The skill HALTs (phase parks at its checkpoint) on any rejected/invalid URL, wrong-host/missing sitemap, or transport error.

## Scope Of The Leaf

`national-brand-website.md` only: `phases:` insert; Phase Index insert/renumber (30-32 -> 31-33); Skill Assignments row; Handoffs re-point; Phase Contracts (Blocking) re-point `national-brand-golive-seo-offer-handoff` (PCC-NBW-034) to go-live -> url-indexing and add `national-brand-indexing-seo-offer-handoff` (`PCC-NBW-037` — 034/035/036 are all used, 036 = `national-brand-seo-fix-return-gate`); User Checkpoints entry; metadata/diagram phase count.

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro.

## Non-Goals

- No `validate-handoff-schema.ts` change.
- No other blueprint file.
- No new behavior beyond inserting and wiring the phase.

## Deliverables

`national-brand-website.md` carrying the `url-indexing` phase, re-pointed handoffs, two blocking handoff-schema PCC rows, and updated Phase Index, Skill Assignments, Handoffs, and User Checkpoints, validating green.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/national-brand-website.md` (terminal tail; `PCC-NBW` namespace; `deployment-go-live` at phase index #29).
- `.claude/hooks/validation/validate-handoff-schema.ts` (generic validator).
- Leaf 01 planning brief (skill + `phases/index-from-sitemap`).

## Findings

- **F1.** National-brand uses the `PCC-NBW` namespace and `national-brand-*` handoff naming (confirmed). The tail band is fully occupied: PCC-NBW-034 (`national-brand-golive-seo-offer-handoff`, the re-point target), PCC-NBW-035 (seo-offer -> audit-call), PCC-NBW-036 (`national-brand-seo-fix-return-gate`). The new row therefore takes **PCC-NBW-037**.
- **F2.** Standard handoff-schema rows need no `.ts` change.
- **F3.** Dependency barrier: leaf 01 skill + `phases/index-from-sitemap` must exist for the pinned-subroutine reference to validate.

## Decision Framing

1. **Re-point vs add-only** (prefer re-point).
2. **Re-point target id + new id** — re-point `national-brand-golive-seo-offer-handoff` (PCC-NBW-034); new row is `PCC-NBW-037` (034/035/036 occupied; 036 = `national-brand-seo-fix-return-gate`).
3. **Checkpoint row shape** for a skill phase, matching sibling skill-phase checkpoints.

## Detailed Checklist

- [ ] Insert `url-indexing` phase in `phases:` between go-live and seo-offer (skill `dev-index-urls`, checkpoint true, subroutines pinned).
- [ ] Phase Index: insert row; renumber 30-32 -> 31-33 (names stable).
- [ ] Skill Assignments: add the url-indexing / dev-index-urls row.
- [ ] Handoffs: re-point go-live -> url-indexing -> seo-offer with context/validation/failure-action.
- [ ] Phase Contracts (Blocking): re-point `national-brand-golive-seo-offer-handoff` (PCC-NBW-034) to go-live -> url-indexing; add `national-brand-indexing-seo-offer-handoff` (PCC-NBW-037; 036 is taken by `national-brand-seo-fix-return-gate`).
- [ ] User Checkpoints: add the url-indexing entry AND renumber the hardcoded "After Phase 30 (SEO Audit Offer)" -> 31 and "After Phase 32 (SEO Fix Return)" -> 33.
- [ ] Metadata phase count: update the stated "33 phases" -> "34".
- [ ] Validate: `bun run hooks:verify` + handoff-schema validation green for this blueprint.

### Preservation constraints
- [ ] Edit only `national-brand-website.md`.
- [ ] Do not modify `validate-handoff-schema.ts` or any other blueprint.
- [ ] Preserve the SEO excursion tail and its contracts.

## Acceptance Criteria

- The `url-indexing` phase is present and correctly ordered (after go-live, before seo-offer).
- go-live -> url-indexing -> seo-offer handoffs validate; two blocking handoff-schema PCC rows exist (PCC-NBW-034 re-pointed + new PCC-NBW-037; no id collision).
- Phase Index, Skill Assignments, Handoffs, User Checkpoints reflect the new phase consistently.
- Framework verify is green for this blueprint.

## Constraints And Exclusions

- Edit only this blueprint; no validator change; no other blueprint touched.
- Hard gate via checkpoint + blocking contract + the skill's all-accepted HALT.

## Done Means

`national-brand-website.md` runs a hard-gated `url-indexing` phase after go-live, validating green, with all surfaces consistent.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "wired to validate-handoff-schema.ts."** Resolved: blueprint-table data row enforced by the generic validator; no `.ts` change.
- **NBW go-live PCC number + collision.** Now confirmed in the blueprint: re-point target is `national-brand-golive-seo-offer-handoff` (PCC-NBW-034); 035 and 036 (`national-brand-seo-fix-return-gate`) are occupied, so the new row is PCC-NBW-037. (Previously recorded as an open item to confirm.)

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Locked standard-row enforcement, checkpoint+contract+skill-HALT gate, checkpoint waiver. NBW namespace confirmed; re-point target PCC-NBW-034 and new id PCC-NBW-037 confirmed against the blueprint (036 = `national-brand-seo-fix-return-gate`).
