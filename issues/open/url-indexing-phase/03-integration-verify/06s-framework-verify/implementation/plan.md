# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `03-integration-verify`
Issue root: `issues/open/url-indexing-phase/03-integration-verify/06s-framework-verify/`

Status: Blocked
Blocked by: Planning not approved (leaf at `P-draft`); also gated by completion of phases 01 and 02 (this is the sequential integration phase).
Unblocks when: planning is approved AND all phase-01/02 leaves are complete.

## Inherited Intent Snapshot

**Requested change.** Run one framework-wide verification across the new skill, the sitemap canonicalization, and all three wired blueprints; fix only integration-surfaced defects.

**Execution outcome sought.** `hooks:verify`, `skills:scan`, handoff-schema/Phase-Contract validation, the sitemap host check, and the skill test suite all green together.

**Why this implementation matters now.** It is the single end-to-end proof the per-leaf passes cannot provide.

**Constraints and exclusions.** No new behavior; integration-surfaced fixes only; no scope beyond phases 01-02 deliverables.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Planning approval + `I-ready` plan + phases 01-02 complete.

## Implementation Scope

Per planning `plan.md` Detailed Checklist (run the verification suite; route fixes to owning leaves).

## Non-Goals

Per inherited constraints above.

## Deliverables

A green framework verification run with any integration-surfaced fixes recorded.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Scope creep; hidden cross-leaf desync; in-file PCC id collision.

## Ordered Execution Structure

To be defined after planning approval (verification ordering per planning `plan.md`).

## Review Addendum

Pending.

## Regression Checklist

- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan` green.
- [ ] Handoff-schema + Phase-Contract validation green for all three blueprints.
- [ ] Sitemap host check + `dev-index-urls` test suite green.

## Rollout Notes

No runtime rollout; verification pass.

## Done Means

To be finalized during implementation planning.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and completion of phases 01-02.
