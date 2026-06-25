# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/02p-astro-sitemap-canonical/`

Status: Blocked
Blocked by: Planning phase not yet approved (leaf at `P-draft`).
Unblocks when: `planning/plan.md` is synthesized and approved, then implementation planning runs in this folder.

## Inherited Intent Snapshot

**Requested change.** Ensure the go-live production Astro build resolves `site` to the canonical custom domain so the deployed `sitemap.xml` carries canonical-host absolute URLs, and verify it.

**Execution outcome sought.** A gone-live site whose sitemap host equals the canonical domain, with a verification that fails on `workers.dev`, placeholder, or relative hosts.

**Why this implementation matters now.** Without it, leaf-01's host-match guard HALTs every first go-live at the indexing checkpoint.

**Constraints and exclusions.** No new sitemap dependency; no change to local/staging `site` resolution; no blueprint or indexer-skill edits.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Feed the canonical host value; do not add machinery.

**Execution trigger.** Planning approval plus an `I-ready` implementation plan; the go-live build/rebuild open item must be resolved first.

## Implementation Scope

To be detailed during implementation planning. Anchored on planning `plan.md` Workstreams A-C and open item #1 (go-live build/rebuild point).

## Non-Goals

Per inherited constraints above.

## Deliverables

Canonical `SITE` at go-live; sitemap host verification with fixtures; documentation of the go-live `SITE` expectation.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Stale `dist/` reuse; placeholder leak; disturbing local/staging; cross-leaf canonical-host definition agreement with leaf 01.

## Ordered Execution Structure

To be defined after planning approval (resolve go-live build/rebuild point first).

## Review Addendum

Pending.

## Regression Checklist

- [ ] Local-dev/staging `site` resolution unchanged.
- [ ] Sitemap host verification fixtures (canonical pass; workers.dev / placeholder / relative fail).
- [ ] `bun run hooks:typecheck` green for any new `.ts`.

## Rollout Notes

Go-live must set `SITE = canonical_host` for the production build; document for operators (no secret values).

## Done Means

To be finalized during implementation planning.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval.
