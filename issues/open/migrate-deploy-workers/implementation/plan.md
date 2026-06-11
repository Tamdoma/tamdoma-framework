# Implementation Plan

Issue: `issues/open/migrate-deploy-workers/`
Seed: `issues/open/migrate-deploy-workers.md`

## Inherited Intent Snapshot

- **Requested change:** Migrate the satellite and pitch deployment lanes plus the satellite teardown path from Cloudflare Pages to Cloudflare Workers static assets, reusing the Workers primitives delivered by `automate-pages-deploy`.
- **Execution outcome sought:** `wrangler deploy` of built output with generated per-site Workers configuration, Workers custom-domains attach, Workers-host liveness, and a defined tested Workers teardown end-state — with unchanged evidence, ledger, halt-code, and redaction guarantees.
- **Why this implementation matters now:** Once the website lane ships on Workers, the deployment layer is split across two Cloudflare platforms with the higher-volume satellite fleet on the maintenance-direction one.
- **Constraints and exclusions:** Hard dependency barrier on `automate-pages-deploy`'s Workers connectors; direct upload stays the model (no git integration / Workers Builds); website lane excluded; domain purchase lane untouched beyond field compatibility; no forced migration before the operator's recorded fleet-policy decision.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — the host-agnostic deploy core stays intact; the migration is confined to connectors, schemas, fixtures, and the teardown end-state.
- **Execution trigger:** Implementation starts only after planning synthesis is approved and `automate-pages-deploy` has delivered the Workers connector primitives this issue consumes.

## Implementation Scope

To be synthesized at I-draft from the approved planning decision (`planning/plan.md`).

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`; refined at I-draft.

## Deliverables

To be synthesized at I-draft from the approved planning decision.

## Risks

To be synthesized at I-draft; the planning brief's fork consequences (fleet policy, teardown end-state, schema evolution, host exposure) seed this section.

## Ordered Execution Structure

To be synthesized at I-draft after the dependency barrier on `automate-pages-deploy` is checked.

## Review Addendum

None yet.

## Regression Checklist

To be synthesized at I-draft; the planning brief's Workstream 6 (fixtures, smoke, Pages-era coverage retention) is the inherited source.

## Rollout Notes

To be synthesized at I-draft; must carry the operator's recorded fleet-policy decision and its pacing consequences.

## Done Means

A new satellite site or pitch artifact deploys, serves, and tears down entirely on Workers primitives with unchanged evidence and ledger guarantees, the fleet policy for existing Pages sites is honored, and the affected schemas validate both platform generations.

## Addendum Log

- 2026-06-11: Scaffold created at issue import; awaiting planning approval before I-draft content.
