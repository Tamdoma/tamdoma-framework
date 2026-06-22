# Implementation Brief

Imported from seed: `issues/open/canonical-redirect-body.md`
Inherits planning decisions from: `../planning/plan.md`

> Scaffold only. Planning is not yet approved. The ordered execution structure below is provisional and will be finalized after planning synthesis advances to `I-draft`.

## Inherited Intent Snapshot

- **Requested change:** Correct the `createCanonicalRedirect` request body to match the Cloudflare dynamic-redirect phase-entrypoint update contract (drop `name`/`kind`/`phase`; send `rules`), and add a test asserting that body.
- **Execution outcome sought:** A populated-redirect-host go-live writes the 301 redirect at the platform without error; a regression test fails if any rejected top-level field is reintroduced.
- **Why this implementation matters now:** The helper fails on the common `www`↔apex redirect, forcing manual API calls outside the framework on real launches.
- **Constraints and exclusions:** Payload/contract fix only; preserve rule semantics and the skip short-circuit; do not pull in `issues/open/go-live-cutover.md` work.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Issue reaches `I-ready` after implementation planning + one rebuttal round + synthesis.

## Implementation Scope

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `createCanonicalRedirect` body (remove the three identity fields).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — add the populated-host body-assertion test; optionally harden the integration mock.

## Non-Goals

- Rule-semantics changes, endpoint/method changes, GET-then-merge (unless planning fork 1 selects it), occupied-zone handling, or any `go-live-cutover` work.

## Deliverables

- Corrected request body in `cf-rest.ts`.
- New populated-host body-assertion test; preserved skip-path test.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Pending implementation independent positions.

## Ordered Execution Structure

- Pending. To be finalized from the approved `../planning/plan.md` checklist (Workstreams A → C → D, with B resolved during planning).

## Review Addendum

- Pending implementation review.

## Regression Checklist

- Pending; will include: skip-path test still passes, typecheck clean, no other caller depends on the old body shape.

## Rollout Notes

- Pending.

## Done Means

The corrected body ships with a test that fails on any reintroduced rejected field, and the populated-host go-live path is exercised.

## Addendum Log

- 2026-06-22 — Implementation scaffold seeded from `issues/open/canonical-redirect-body.md` during planning import. Provisional until planning is approved.
