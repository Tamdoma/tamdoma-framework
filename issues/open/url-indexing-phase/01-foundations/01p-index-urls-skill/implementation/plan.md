# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/`

Status: Blocked
Blocked by: Planning phase not yet approved (leaf at `P-draft`).
Unblocks when: `planning/plan.md` is synthesized and approved, then implementation planning (consultant positions + rebuttals) runs in this folder.

## Inherited Intent Snapshot

**Requested change.** Create the `dev-index-urls` skill (Bun runner + REST library + mocked test) backed by Monkey Indexer API v1, with a Direct Mode any-source path and a blueprint-pinned `phases/index-from-sitemap` subroutine, env-name-only credential binding.

**Execution outcome sought.** A skill that passes `skills:scan`, runs in Direct Mode, exposes the guarded sitemap subroutine, and submits with all-accepted gate semantics through a redacted credential boundary.

**Why this implementation matters now.** It is the dependency barrier for all three blueprint-wiring leaves.

**Constraints and exclusions.** No blueprint edits; no `validate-handoff-schema.ts` edit; no dev-build-astro edit (leaf 02); no committed `.env.example`; no `/submissions` polling wired into a lifecycle.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Clone the Ahrefs credentialed-leaf shape rather than inventing one.

**Execution trigger.** Planning approval plus an `I-ready` implementation plan.

## Implementation Scope

To be detailed during implementation planning. Anchored on planning `plan.md` Workstreams A-E (scaffold/shape, reference doc, executable credential boundary, subroutines, credential/logging).

## Non-Goals

Per inherited constraints above.

## Deliverables

Per planning `plan.md` Deliverables (skill, reference doc, runner + REST lib + test, two subroutines, credential binding).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be enumerated during implementation planning; planning `plan.md` Risks carry forward (host-mismatch, 402 partial-submit, token expiry, rate-limit thrash).

## Ordered Execution Structure

To be defined after planning approval.

## Review Addendum

Pending.

## Regression Checklist

- [ ] `bun run skills:scan` green.
- [ ] `scripts/test/` suite green.
- [ ] `bun run hooks:typecheck` green for new `.ts`.

## Rollout Notes

Operator must expose `MONKEY_INDEXER_API_KEY` in `process.env` (local `.env` auto-loaded by Bun) before any live submit.

## Done Means

To be finalized during implementation planning.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval.
