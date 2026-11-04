# Intake: renderer-purchase-lane

## Scope

The renderer (ledger 0.4.0) domain purchase lane reads live Cloudflare registrar replies correctly and runs from a checked-in script. Split from the shared opening map of chart satellite-walk-unblock (issues/chart/satellite-walk-unblock/forks/scope-split.md), because its read-only Cloudflare proof needs an operator-supplied token.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#506
- GitHub: Tamdoma/tamdoma-framework#507
- GitHub: Tamdoma/tamdoma-framework#508
- Operator: door pane wA:pMT, 2026-11-01T05:55:35Z (autopilot switch-on)

## Source: Tamdoma/tamdoma-framework#506

# dev-cf-domain-purchase parseAvailabilityResult returns [] for every live registrar domain-check reply, so the renderer purchase lane sees every approved domain as unavailable

Source: Tamdoma/tamdoma-framework#506
URL: https://github.com/Tamdoma/tamdoma-framework/issues/506

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

`parseAvailabilityResult` (`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:243`) returned `[]` for all 5 live Cloudflare `POST /accounts/{id}/registrar/domain-check` replies observed on 2026-10-29 and 2026-10-30 (5 hosting accounts, network `sbb-scarsdale-ny-2026-q4`). The live reply carries the domains under `result.domains[]` with string prices:

```json
{"result":{"domains":[{"name":"westchesterglowguide.com","registrable":true,"tier":"standard","pricing":{"currency":"USD","registration_cost":"10.46","renewal_cost":"10.46"}}]}}
```

The function reads `result` as an array and accepts only numeric `registration_cost` / `renewal_cost`. The dry-run purchase logs record `library_parseAvailabilityResult_count: 0` beside the raw reply above.

## Location

`dev-cf-domain-purchase`, renderer contract (ledger 0.4.0): `checkAvailabilityRequest` -> `parseAvailabilityResult` in `libraries/purchase-approval.ts`; consumed by the availability recheck before each registration POST in `phases/per-network`.

## Reproduction

1. Run the `dry-run-availability` route (or the per-network purchase) against any real hosting account with Registrar Read.
2. Compare the raw `domain-check` reply with `parseAvailabilityResult(reply)`.

Seen on 5 of 5 accounts, every call.

## Expected behavior

The parser returns one `AvailabilityResult` per domain in the live reply, with numeric pricing.

## Urgency

Blocks every real purchase on the renderer lane: each approved name reads as unavailable (`PLANNED_DOMAIN_UNAVAILABLE`) and nothing is bought. Workaround used: operator repo patched locally to read `result.domains` and convert string prices with `Number()`, plus the matching fixture and test stub; 32 skill tests and `test/run-fixtures.ts` pass, and the 5 domains were then bought.

## Suspected cause

The parser and its tests were written against an assumed reply shape. The docs fixture `test/fixtures/empirical/docs-fixture-2026-05-09/domain-check.json` (`result: [ … ]`, numeric prices) and the `registrarFetcher` stub in `test/purchase-approval.test.ts` use the same assumed shape, so tests pass while live calls fail.
Whose view: both.
Files read: `libraries/purchase-approval.ts` (parser and `checkAvailabilityRequest`), `test/purchase-approval.test.ts`, the fixture above, `data/empirical-verification-decisions.json` (names that fixture as the empirical source). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the Cloudflare API reference for this endpoint; whether the legacy lane (`libraries/legacy-purchase-approval.ts`) has the same parse path.
Related reports: none found (Tamdoma/tamdoma-framework, states all, searches "domain-check pricing" limit 8 and author @me since 2026-10-28 limit 30).

## Source: Tamdoma/tamdoma-framework#507

# dev-cf-domain-purchase registerDomainRequest reads result.status from registration-status, but the live API returns result.state, so successful registrations report "timeout" and failures are never detected

Source: Tamdoma/tamdoma-framework#507
URL: https://github.com/Tamdoma/tamdoma-framework/issues/507

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30, 5 real registrations on network `sbb-scarsdale-ny-2026-q4` (5 hosting accounts) succeeded, but `registerDomainRequest` reported `terminal_status: "timeout"` for each. The live `GET /accounts/{id}/registrar/registrations/{domain}/registration-status` reply carries the outcome as `result.state` (`"succeeded"`, with `completed: true`). The poll loop reads `result.status`, which is absent.

## Location

`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: `RegistrationStatusPayload` and the poll loop in `registerDomainRequest` (`const terminal = status.value.result?.status;`).

## Reproduction

Register any domain through the renderer purchase lane and inspect `terminal_status`. Seen on 5 of 5 registrations.

## Expected behavior

`succeeded` returns success, and `failed`, `action_required` or `blocked` halts with `CF_REGISTRATION_REJECTED`.

## Urgency

Every successful purchase is recorded as a timeout. A real failed or blocked registration would also poll to `timeout` instead of halting. Workaround used: the purchase worker corrected the 5 purchase logs from the live state, and the operator repo patched the loop locally to read `result.state` and updated the stub; tests pass.

## Suspected cause

The payload type and the test stub (`test/purchase-approval.test.ts` returns `{ result: { status: 'succeeded' } }`) assume a `status` field the live endpoint does not use, so tests pass while live polling never sees a terminal value.
Whose view: both.
Files read: `libraries/purchase-approval.ts` (`registerDomainRequest`, `RegistrationStatusPayload`), `test/purchase-approval.test.ts`. Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the Cloudflare API reference for this endpoint; the legacy lane `scripts/register-legacy-domain.ts`.
Related reports: none found (Tamdoma/tamdoma-framework, states all, search "registration-status" limit 8 and author @me since 2026-10-28 limit 30).

## Source: Tamdoma/tamdoma-framework#508

# dev-cf-domain-purchase has no checked-in entry point for the renderer (ledger 0.4.0) purchase lane, so the worker hand-wrote a scratch driver to buy real domains

Source: Tamdoma/tamdoma-framework#508
URL: https://github.com/Tamdoma/tamdoma-framework/issues/508

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30 the forked `dev-cf-domain-purchase` worker for `satellite-network-v2` phase `per-site-domain-purchase` (network `sbb-scarsdale-ny-2026-q4`, route `default` -> `phases/per-network`) bought 5 real domains by writing a temporary driver in its scratchpad that imports and calls `runRendererPurchase` from `libraries/purchase-approval.ts`. Its report: "There is no script for the 0.4.0 purchase path." `scripts/` holds only `register-legacy-domain.ts` (the 0.3.0 lane).

## Location

`.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` (renderer contract steps) and `.claude/skills/dev-cf-domain-purchase/scripts/`.

## Reproduction

Dispatch `dev-cf-domain-purchase` on a 0.4.0 ledger network past the human gate. The route describes library functions but names no command to run. Seen once, on the first real renderer-lane purchase.

## Expected behavior

The renderer purchase lane runs through a checked-in script, as the legacy lane does and as `dev-cf-pages-deploy` does with `scripts/run-network.ts`.

## Urgency

A billable path is re-scripted by each worker, so it is not reproducible or reviewable, and spend caps, locks and recheck order depend on the worker's driver. No workaround beyond reviewing the scratch driver per run.

## Suspected cause

`phases/per-network` documents the renderer lane as library calls (`sitesNeedingPurchase`, `checkPurchaseApproval`, `assertPlannedDomainPurchasable`, `runRendererPurchase`) with no CLI wrapper, while the 0.3.0 lane has `scripts/register-legacy-domain.ts`.
Whose view: both.
Files read: `subroutines/phases/per-network.md`, `subroutines/connectors/cf-registrar-register.md`, the `scripts/` listing, `libraries/purchase-approval.ts` (exports). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the scratch driver itself (outside the repo); whether a renderer script exists in a newer framework release.
Related reports: none found (Tamdoma/tamdoma-framework, states all, search "runRendererPurchase" limit 8 and author @me since 2026-10-28 limit 30).

## Source: operator door pane wA:pMT 2026-11-01T05:55:35Z

I've pulled all new issues. Consolidate them and chart them out. Think about it from the systems perspective. How can we do the least to fix the most without breaking anything else? Analze stocks and flows, and analyze all reinforcing and balancing loops. Use slot b (codex) and slot c (pi) consultants in the same tab as separate panes. Do it on autopilot mode.

## Source: operator door pane wA:pMT, mid-turn message 2026-11-01

when you're done, nudge watch-framework tab agent (watcher).

## Agent findings

Shared opening map: issues/chart/satellite-walk-unblock/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md (rows renderer-purchase, forks list). Verified at HEAD 9699844869: parseAvailabilityResult reads result only as an array and coerces string prices to 0 (purchase-approval.ts:243-256); the poll reads result.status and exhaustion returns ok:true timeout (:274-310); scripts/ holds only register-legacy-domain.ts, which shares the parser (:12,:44); fixture and stub use the assumed shapes (test/fixtures/empirical/docs-fixture-2026-05-09/domain-check.json, test/purchase-approval.test.ts:128-153). B cites Cloudflare docs showing result.domains with decimal-string prices and result.state. The proofs needed are read-only POST /accounts/{id}/registrar/domain-check and GET /accounts/{id}/registrar/registrations/{domain}/registration-status, using a token with Registrar Read. The door may not look up credentials itself (harness refusal), so the token is an operator need.
