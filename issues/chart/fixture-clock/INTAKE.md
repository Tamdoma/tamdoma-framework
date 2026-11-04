# Intake: fixture-clock

## Scope

Merge-gate fixtures reach the branch each test asserts on any calendar date: the admin-satellite-discard approval fixtures carry audit evidence that is fresh when the fixture is created, so the merge gate no longer turns red as time passes.

One leaf. The fixture writes its audit readiness timestamp at fixture creation; historical timestamps keep FIXTURE_NOW; the per-test readiness refresh workaround goes.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#521
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#521

# admin-satellite-discard fixtures time-bomb: FIXTURE_NOW audit timestamp exceeds 30-day TTL (SATELLITE_APPROVAL_STALE_AUDIT)

Source: Tamdoma/tamdoma-framework#521
URL: https://github.com/Tamdoma/tamdoma-framework/issues/521

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The merge-scoped command `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` (check name `test:satellite-update-discard`) fails 4 tests with `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`. The same narrow reproduction `bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts` fails identically (12 pass / 4 fail / 89 expects) on leaf head `90d239b1a5282c241110eacd81cf777c6309db11` and on compared base `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`; the head run was retried once and stayed red. Failing tests: discard-envelope invalidation (discard-update.test.ts); intent approval success, failing re-review refusal expecting SATELLITE_APPROVAL_REVIEW_FAILING, and missing-caps refusal expecting PURCHASE_CAPS_MISSING (intent-approve.test.ts). Each case expected a later gate check but dies first on the TTL throw.

## Location

- `.claude/skills/admin-satellite-discard/test/fixture.ts` (fixture seeds `network_audit_completed_at` from `FIXTURE_NOW`, line 31/418)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (~line 179-183, `nowIso` is the real clock)

## Reproduction

`bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts` — deterministic since 2026-10-31, when wall-clock crossed `FIXTURE_NOW + 30 days`.

## Expected behavior

The discard/intent fixtures stay inside the configured `audit_evidence_ttl_days` so the approval path reaches the branch each test asserts (envelope invalidation, REVIEW_FAILING, PURCHASE_CAPS_MISSING, successful approval).

## Urgency

Blocks `akrogon verify --scope merge` (required merge gate) for every leaf until the fixture is made TTL-safe; observed blocking leaf gate-approval-skill's merge pass. No workaround inside the leaf; test isolation is intact, only the seed timestamp is stale.

## Suspected cause

`FIXTURE_NOW = '2026-10-01T12:00:00.000Z'` is a fixed wall-clock date while `resolve-gate.ts` compares `readiness.network_audit_completed_at` (seeded from it) to the real current time (`nowIso`) under `ttl_days=30`. The fixture aged past the TTL between 2026-10-31 and 2026-11-01, so every fixture-derived approval now throws STALE_AUDIT before reaching the asserted branch.
Whose view: agent
Files read: `.claude/skills/admin-satellite-discard/test/fixture.ts`, `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (both in the leaf worktree, unmodified between base and head — identical failure on both confirms base red)
Not inspected: whether other skills share the fixture or TTL field; whether `FIXTURE_NOW` has other clock-sensitive consumers.
Related reports: none found (`gh issue list -R Tamdoma/tamdoma-framework --search "SATELLITE_APPROVAL_STALE_AUDIT" --state all` → `[]`; author last-two-days search → `[]`)

Kept evidence (leaf `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/`):
- head red run 1: `check-satellite-discard-approval-tests-1793520213405-3384667.log`
- head red retry: `check-satellite-discard-approval-tests-1793520220398-3398847.log`
- base red run at 4256d3ca73: `check-satellite-discard-approval-tests-base-1793520280410-3473932.log`
- merge scope red: `check-verify-1793520033990-3131469.log` (merge run 159b84c0-2ed4-43d0-afa2-1fecaed57ab7)

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
