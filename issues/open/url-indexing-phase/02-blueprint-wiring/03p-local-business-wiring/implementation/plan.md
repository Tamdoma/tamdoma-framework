# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/`

Status: Blocked
Blocked by: Planning not approved (leaf at `P-draft`); also gated by the phase-02 dependency barrier (leaf 01 skill must exist and pass the skill-shape scan).
Unblocks when: planning is approved AND leaf 01 is complete enough for the `subroutines: [phases/index-from-sitemap]` reference to validate.

## Inherited Intent Snapshot

**Requested change.** Insert and wire the hard-gated `url-indexing` phase into `local-business-website.md` after go-live, before seo-offer.

**Execution outcome sought.** The blueprint validates green with the new phase, re-pointed handoffs, and two blocking handoff-schema PCC rows.

**Why this implementation matters now.** One of three parallel wirings behind the leaf-01 barrier.

**Constraints and exclusions.** Edit only `local-business-website.md`; no `validate-handoff-schema.ts` change; no other blueprint; no indexer-skill edit.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Planning approval + `I-ready` plan + leaf-01 barrier satisfied.

## Implementation Scope

Per planning `plan.md` Detailed Checklist (phase insert, handoff re-point, PCC rows, surface sync, verify).

## Non-Goals

Per inherited constraints above.

## Deliverables

The wired `local-business-website.md` validating green.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Partial surface update; PCC id collision; mis-modeled gate; renumber drift.

## Ordered Execution Structure

To be defined after planning approval.

## Review Addendum

Pending.

## Regression Checklist

- [ ] `bun run hooks:verify` green for this blueprint.
- [ ] Handoff-schema validation green for the new transitions.
- [ ] SEO excursion tail and its contracts preserved.

## Rollout Notes

No runtime rollout; documentation/blueprint change. Requires leaf-01 skill present for the pinned subroutine reference to validate.

## Done Means

To be finalized during implementation planning.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and the leaf-01 barrier.
