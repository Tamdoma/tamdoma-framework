# Design: design-attempt-identity

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q2 (A's pick).** Site ids become `homepage-design-<net>-<site>-c<cycle>-r<revision>`, so a legacy-to-package site at revision 1 never meets a legacy log. The plan id becomes `homepage-design-<net>-plan-<generation>`, with `generation` stored in the existing network-plan spec yaml design-prep already writes; design-prep raises it only when it admits a plan (directions absent or invalid per Q3) and the current generation's own log path already holds a DONE log. Repeated prep for one outstanding plan reuses its id. log-collision stays unchanged and old logs are never moved. Reason: smallest change that gives new work new ids and keeps outstanding work idempotent (B's rebuttal on replacement work adopted; A's input-fingerprint id dropped because identical inputs can still need a replacement). Rejected: fixed plan-1, revision-only site ids, timestamp ids, deleting logs, weakening the guard, a global attempt ledger. Dissent: B preferred a fingerprint of semantic inputs inside the binding; A keeps a plain generation counter because the only admission event is "directions absent or invalid", which Q3 makes explicit.
**Q2 correction (A's pick).** The noncolliding-identity proof is a sequence: prep admits a plan against an existing DONE plan-1 log with a new log path; then, with valid directions, prep admits site designs against legacy DONE site logs with new log paths.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q1, Q3-Q6; locks B-frozen, B-built, B-contact.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs design-prep.ts on a temporary fixture network seeded with real-format DONE logs, then the real pretool admission function for the log-collision decision. No machinery.

## Leaf architecture

Owned: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (`planHandoff`, `siteHandoff`, the network-plan spec writer, the plan admission branch), its tests.

- Site id: `homepage-design-<net>-<site>-c<cycle>-r<revision>`; log path derives from the id as today.
- Plan id: `homepage-design-<net>-plan-<generation>`; `generation` is a field of `00-network/homepage-design-specs/network-plan.yaml`. design-prep raises it by one only when it admits a plan and the log path of the current generation holds a DONE log; otherwise it reuses it. A missing spec starts at 1.
- Consumers relying on ids: `record-design-step.ts`, `record-homepage-chain.ts`, unit-outcomes request ids, `pretool-skill.ts` log-collision. Open for the plan: confirm none parses the old id format (grep `-plan-1` and the id regex).
- `pretool-skill.ts` is not changed.
- Excluded: path coordinates (unit-path-authority); when a plan is admitted for invalid directions (directions-revalidation owns the validation; this leaf only owns the identity once admitted).
