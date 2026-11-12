# Territory map, chart domain-lane, slot D

Read 2026-11-12 at HEAD 1ade05db39. `S` = `.claude/skills/dev-cf-domain-purchase`. No Cloudflare call made, no `.env` read.

## 1. Verified at HEAD

- V1 (#582) true. `S/libraries/purchase-approval.ts:243-261` `parseAvailabilityResult` returns `[]` unless `result` is an array, and turns a string price into `0`. `:301` the poll reads `result.status`. The real reply has `result.domains[]`, string prices and `state`.
- V2 (#582, worse than reported) a string price parsed as `0` passes every cap (`domain-purchase-core.ts:621-628`). Fixing only the array shape would let any price through.
- V3 (#507, closed unfixed, same file) `:308` a poll that never finishes returns `ok: true, terminal_status: 'timeout'`, and `runRendererPurchase` records it as `registered`.
- V4 (#613) true. `S/scripts/` holds only `register-legacy-domain.ts`. `runRendererPurchase` (`:192-241`) has no `site_id` and no caller outside tests. `S/subroutines/phases/per-site.md:29-45` names no command and no function. The blueprint dispatches `route: per-site` (`satellite-network-v2.md:81-84`).
- V5 (new, money) the spend total `selections` is a local of one run (`:203`). Ten one-site runs each start at zero, so `max_network_spend` and `max_account_spend` are never enforced across the network on the route the blueprint uses.
- V6 (new) no checked-in code writes the purchase log or the ledger `domain.status` on the 0.4.0 lane. `writeTerminalPurchaseState` is imported only by `S/test/run-fixtures.ts`. Workers call it by hand (cosmediclasermd log `2026-11-07-site-7.md:28`).
- V7 (#602) true. `arch-plan-satellite-network/scripts/init.ts:317-324` copies `api_token_env` into `cf_hosting_pool` and never resolves it. `admin-satellite-approve/scripts/resolve-gate.ts:196-212` checks neither tokens nor availability. The readiness report in `preflight.md:31` maps to `buildOperatorReadinessReport` (core `:301`), which only tests call and which reads `token_env`, a field the pool entry does not have (`api_token_env`).
- V8 (#606) true. No phase calls `dry-run-availability`. The name is fixed in the ledger at init (`init.ts:365`) and baked into `02-schema/schema.json` at `network-plan.ts:1490`.
- V9 (#506/#508 closure) no commit references either. Chart `renderer-purchase-lane` settled the lane contract on 2026-11-01, then waited on a proof token and was dropped by the operator on 2026-11-05 (its CHART.md, Autopilot). Its fork `forks/lane-contract.md` "Taken" is reusable.
- V10 fixtures. `S/test/fixtures/empirical/docs-fixture-2026-05-09/domain-check.json` is self-described "documentation-shaped only" (`S/data/empirical-verification-decisions.json:34`) and no test reads it. Test stubs are inline with array `result`, numeric prices and `status` (`S/test/purchase-approval.test.ts:124-145`).
- V11 the consumer patch was overwritten 8 minutes after commit by a framework update (cosmediclasermd 47cb83af9, then d919aefe0).

## 2. Mechanism

- M1 Outside replies are cast with `as` and filled with success-shaped defaults (`[]`, price `0`, `'USD'`, `ok: true` on timeout). The code, the fixture and the test stub were all written from the same guess, so they agree with each other and nothing compares them to a real reply. A shape change shows up as a wrong business answer ("taken", "free"), not as "reply unreadable".
- M2 The lane's real behavior lives in prose (five routes, one of them with code and that one legacy) plus library pieces with no command. Each worker assembles the billable sequence, the record writes and the spend total by hand, so every run is a different program and per-run state (caps, reconcile) is lost.
- M3 The outside prerequisites (token present and valid, name free, price) are only reachable through that lane, which the blueprint places after the gate. The facts needed to check them (name, account, token variable name) exist at the end of phase 1.

## 3. Forks

- K1 How replies are read.
  - K1a (pick) One parser per reply, live shape only (`result.domains[]`, string cost through `Number`, `state`). A reply that does not match halts with a new code naming the endpoint and the keys seen. Tests load recorded real replies. Carries lane-contract Q2 and Q3 (`succeeded` is the only success, exhaustion halts `CF_REGISTRATION_PENDING`).
  - K1b Accept both old and live shapes (the consumer patch). Keeps a shape no live account returns and keeps the silent defaults.
  - Risk of K1a: the next API change halts every purchase until the parser is updated. That is the intended signal, and the early check (K3) sees it before any build work.
- K2 What the command is.
  - K2a (pick) One script, `scripts/purchase-domain.ts <handoff>`, that buys the sites named in `inputs.site_ids` and nothing else, and owns the whole sequence: approval check, token, status read, domain-check, caps, POST, poll, purchase log, ledger write. The per-site function is the unit and the network run is that function over a list. Prior spend comes from the recorded purchase logs of the approval, which closes V5. `runRendererPurchase` goes.
  - K2b One-site script, blueprint keeps ten forked dispatches. Works, but ten model sessions run one deterministic command, and V5 still needs the recorded-spend read.
  - K2c Network-only script with no site list. Breaks the scope ("touches only the named sites") and repair of one site.
  - With K2a the blueprint can dispatch once with all pending sites, as `network-deploy` does with `run-network.ts`. That is A's call (K5).
- K3 Where the early check runs.
  - K3a (pick) A second script over the same per-site function stopped before the POST, `scripts/check-domains.ts <handoff>`, run as a phase right after `foundation-init`. Per site it resolves the assigned account's token and calls domain-check for `new` or the zone read for `existing`. It reports every missing variable and every taken name in one halt, and prints prices. One free call proves token present, token valid, Registrar access and name free.
  - K3b Inside `init.ts`. Fewer blueprint rows, but init runs only on the fresh path, so a rerun after the operator adds tokens would skip it.
  - K3c Token presence only at init, availability later. Leaves #606.
  - K3d Buy before build (move purchase to phase 2). Removes staleness and the late halt entirely, but spends before the operator has reviewed anything and splits the gate. Operator-only, not my pick.
- K4 Stale early result. The late domain-check right before the POST stays (same function), so a name taken in between still halts without charge. I would not add a recheck at the gate: it adds network I/O to approval for a rare event. The operator can rerun `check-domains.ts` at any time.
- K5 Blueprint phase 16: one dispatch with all pending sites (pick, fewer parts) or keep per-site fan-out. Either works on K2a.
- K6 Legacy 0.3.0 lane. Remove (pick) if no consumer ledger on 0.3.0 still has a planned, unbought domain. The runbook calls 0.3.0 frozen (`runbook.md:118`) and no route loaded by the blueprint reaches it. If one is pending, keep it and record it off route. Needs a read of consumer ledgers before the leaf is cut.
- K7 Gate shows prices. The gate records caps without any price (`resolve-gate.ts:205`). With K3a the check's prices could be printed at approval. Small, optional, and a change to what the operator sees. Leave out unless A wants it.

## 4. Practitioner questions and pitfalls

- P1 The Registrar API is a first beta, last doc update 2026-09-16. Check and Search return `result.domains[]` with string costs. Workflow status carries `state` (`pending`, `in_progress`, `action_required`, `blocked`, `succeeded`, `failed`) and `completed`. Expect more drift. Tier 1, https://developers.cloudflare.com/registrar/registrar-api/ and https://developers.cloudflare.com/api/resources/registrar/, read 2026-11-12.
- P2 Registration waits up to 10 s then answers 201 or 202. The docs say not to retry a registration after a 202 and name no idempotency key. Registrations are non-refundable. So a rerun must read registration-status before any POST (lane-contract Q3). Same source.
- P3 Check accepts up to 20 names and "queries the registry directly". The docs do not say it is free or how long a result holds. Free is an inference from 30 real checks with no charge reported (#602, #606). Confirm under N2.
- P4 Domain-check reports a name the account already owns as not registrable (mdcny-website `issues/open/domain-handoff-contract.md:19-20`, tier 3, unverified). Without the status read, a rerun after a crash says "taken" about its own domain.
- P5 `auto_renew` defaults to false in the API and the code sends `true` (`:287`). Keep as is, and record it in the purchase log as today.
- P6 Prerequisites beyond the token that only the first paid call proves: default payment method, registrant contact, registration agreement (P1 source). The early check cannot see them. Keep them as a named operator confirmation, not as code.
- P7 Token setup has no home in the docs. `.claude/docs/secret-env-operator-setup.md` never mentions `CF_<acct8>_API_TOKEN` (the name is built at `_shared/libraries/hosting-ledger/index.ts:256-261`). The check's halt should name the variables and the doc gets one section.
- P8 Premium names cannot be bought through the API (P1 source). The existing premium halt stays.

## 5. Proposed split

- L1 live-replies: K1a plus V3. Parsers, poll states, recorded fixtures, docs-shaped fixture replaced. Checkable alone: the recorded replies parse to the expected values, and an unknown shape halts.
- L2 purchase-command: K2a, V5, V6, status read before POST, `per-site.md` and the blueprint row point at the command. Depends on L1 (same functions, and a billable command on the wrong parser is the #582 state).
- L3 early-check: K3a, blueprint phase after `foundation-init`, P7 doc section, N4 item. Depends on L2 for the shared per-site function. If A wants it sooner, L3 can depend on L1 only and L2 then reuses its function.
- L4 lane-cleanup: section 7 removals. Depends on L2 and L3 (they replace what goes). K6 decided before cut.
- File overlap with review-records leaf status-facts in `purchase-approval.ts` (the planned-sites function). L2 and L3 call that function and do not redefine it.

## 6. Outside operations and smallest proof

- X1 domain-check, registrable. Recorded real reply exists: `MDConsultingNY/cosmediclasermd`, `.spec/workspaces/seo/logs/development/dev-cf-domain-purchase/2026-11-07-site-1.md:43` (checked by me through `gh api`). Pasted into a log, so it may be trimmed. Anonymize per N6.
- X2 domain-check, taken name. No raw reply recorded, only prose (`registrable: false`, `reason: domain_unavailable`, #606). One free call under N2 on any registered name.
- X3 registration-status. No raw reply recorded. Derived evidence only: cosmediclasermd `.../deployed/site-2/revisions/d4f8a4bd.../tree/08-domain/purchase_log.json:105-119` (`state: succeeded`, `completed: true`). A free GET under N2 on a domain bought on 2026-11-07 gives the raw succeeded shape, and a GET on an unowned name gives the no-workflow shape. No purchase needed.
- X4 registration POST reply (201 or 202 body). Not recorded anywhere. The command does not need its body if it always reads status after the POST. Stays unproven without a purchase, and I would not ask for one.
- X5 token missing. No outside call: unset variable, run the check, read the halt.
- X6 zone read for `existing`. `zones-list.json` fixture is docs-shaped. One free GET under N2.

## 7. Redundant, can go with the fix

- G1 `runRendererPurchase`, `RendererPurchaseDeps` and `registrarPurchaseDeps` (replaced by the per-site function, tests inject the fetcher).
- G2 Routes with prose and no code: `default`/per-network renderer steps, `dry-run-availability` prose, and the flags in `S/kit/quickref.md:73-79` that no script parses. `account-status-report` and `rollback` have no code either, and removing them is A's call on scope.
- G3 `buildOperatorReadinessReport`, `buildSmokeTestGate`, `buildBrowserCoreAutomationPlan`, `aggregatePreflight`, `AccountSemaphore`, slug generation and `prefilterAvailability` in the core, all imported only by `run-fixtures.ts`. The 0.4.0 lane never generates candidates (`per-network.md:40`).
- G4 `lookupExisting` and the registrations-list fixture, once the status read does the reconcile (lane-contract Q2).
- G5 The docs-shaped "empirical" folder and `empirical-verification-decisions.json` claims, replaced by recorded replies.
- G6 Legacy lane (K6): `legacy-purchase-approval.ts`, `register-legacy-domain.ts`, its schema, the legacy branch of `per-network.md`, tests `:433-641`.
- G7 Not for this chart: the core's own `cfApiRequest` and error classifier duplicate `_shared/libraries/cf-transport` `requestCf`. Real duplicate, but swapping transports under a billable path widens L2. Record off route.

Most important: V2 and V5 are money defects the four reports do not name. The parser fix must land with the price fix, and caps must read recorded spend, or the one-site command ships without a working network cap.
