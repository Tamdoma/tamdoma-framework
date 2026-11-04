# Lane contract: blind notes (slot C)

Evidence tiers used below: `code` = current source at HEAD, read 2026-11-01. `live` = operator-repo observations in INTAKE.md (#506/#507/#508, unverified intake). `docs` = Cloudflare Registrar API guide, fetched 2026-11-01, https://developers.cloudflare.com/registrar/registrar-api/ . No proof calls were run by me: the Registrar Read token is an operator need per the brief lock.

## Q1. What the checked-in renderer script owns, handoff to ledger write (#508)

### Pick

Add `scripts/run-renderer-purchase.ts` beside the legacy script, same calling shape: one input JSON path as argv (`{config_path, ledger_path, network_root, log_path}`), exit 0 on complete, non-zero on halt or incomplete. The script owns every deterministic step:

1. Load and validate config and ledger, confirm the renderer contract (0.4.0), resolve each account token with `resolveSecret(account.api_token_env)`, build the fetcher with `cloudflareTransport().fetch`, wire `registrarPurchaseDeps`. This is what the legacy script already does for its lane (.claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts:26).
2. Call `runRendererPurchase` (.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:192). It already owns approval check, availability recheck, caps, POST and per-site halt capture. The script adds no purchase logic of its own.
3. Persist each outcome as it happens, not after the run returns. This needs one small library change: an optional outcome callback on `RendererPurchaseOptions`, called where outcomes are pushed today (purchase-approval.ts:235). In the callback the script does one locked `updateNetworkLedger(ledger_path, ...)` write (.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:244) plus the terminal purchase log and index write through `writeTerminalPurchaseState` (.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:869).
4. Ledger writes differ by outcome because the outcomes carry different proof. `registered` carries no zone or propagation (purchase-approval.ts:55), so the script writes only `domain.status: 'purchased'` and a purchase log with status `registered`. `adopted` carries a verified active zone and propagation, so the script writes `domain.status: 'configured'` and `current_state: 'domain_ready'`, using the existing `buildAdoptionPurchaseLog` (domain-purchase-core.ts:787). A small registered-log builder sits beside it. `halted` writes nothing to the ledger.
5. At the end, run `assertNetworkPurchaseComplete` and write the network log to `log_path` in the legacy `DONE` / `HALT: <code>` shape (register-legacy-domain.ts:69), or through the shared log-facts writer from chart satellite-walk-unblock if that leaf has landed. Incomplete exits non-zero naming pending sites.

Stays worker prose: the human gate and approval recording (upstream, already scripted elsewhere), operator readiness and preflight manual confirmations, per-account locks, `08-domain.failed.*` rename on halt (per-network.md steps 1 and 8), zone resolution and activation verification for new domains (per-network.md step 6, still unwritten code and the auto-zone branch is unverified), the `domain_ready` state write for new domains via the ledger CLI as post-purchase.md already prescribes, post-purchase validation reading, and rollback decisions. The worker's remaining mechanical duty is writing the 4-field input JSON and running one command.

Reason: the money-safety value is per-site persistence at the moment of proof. Today `runRendererPurchase` only returns outcomes in memory. A crash after a paid POST and before the worker writes the ledger leaves the site `planned`, so a rerun treats a bought domain as unpurchased. Writing `purchased` in the callback closes that window, and reruns already skip such sites because `siteDomainReady` accepts the `purchased` status alone (purchase-approval.ts:70). Cost: one new script, one optional callback, one log builder. No change to purchase logic, approval, or the legacy lane.

### Rejected options

- Script only wraps `runRendererPurchase` and writes the network log, ledger writes stay prose (exact legacy precedent). Rejected: keeps the crash window above and keeps 2 ledger CLI calls plus log and index writes per site in worker hands. That is the class that produced #508's hand-written driver and #507's hand-corrected logs.
- Script also owns zone resolution, activation and `domain_ready` for new domains. Rejected for this lane: no checked-in code exists for the new-domain zone branch, and `data/empirical-verification-decisions.json` records `auto_zone_branch: blocked_pending_smoke_test`. Writing `domain_ready` without zone proof overclaims. This can move into the script later behind the same callback.
- Parse a handoff-v1 file directly, like dev-cf-pages-deploy `run-network.ts:25`. Rejected: this skill's existing script takes a plain input JSON. One convention per skill is cheaper than handoff schema validation here.
- Shell out to `satellite-ledger-cli.ts write-site-domain` and `write-site-state` per site from the script. Rejected: two subprocesses and two locked writes per site where one in-process `updateNetworkLedger` mutate does the job. The CLI stays the worker's tool for the prose-owned `domain_ready` step.

### Evidence

- `code` 2026-11-01: `scripts/` holds only `register-legacy-domain.ts`. The renderer route is described as library calls with no command (subroutines/phases/per-network.md, Renderer contract steps 2 to 7). The connector says the renderer lane is `runRendererPurchase` with no invocation (subroutines/connectors/cf-registrar-register.md:9).
- `code` 2026-11-01: `runRendererPurchase` returns `{approval, outcomes}` and writes nothing (purchase-approval.ts:192). The legacy library likewise only returns an outcome (.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts:180), and its script writes only the `DONE`/`HALT` log (register-legacy-domain.ts:69).
- `code` 2026-11-01: the skill table already promises per-network outputs "purchase logs, purchase index, domain_ready ledger entries" (.claude/skills/dev-cf-domain-purchase/SKILL.md:76). Nothing checked in produces them for the renderer lane.
- `code` 2026-11-01: adopt-existing-zone.md steps 1 to 3 prescribe exactly the log build, `configured` domain write and `domain_ready` state write as worker prose with CLI commands. Those steps are deterministic given an `adopted` outcome.
- `live` 2026-10-30 (#508): the worker bought 5 real domains through a scratch driver importing `runRendererPurchase`, reporting "There is no script for the 0.4.0 purchase path."
- `code` 2026-11-01: `writeSiteDomain` and `writeSiteState` resolve the ledger path from `network_id` internally (satellite-ledger.ts:357, satellite-ledger.ts:378), while `updateNetworkLedger` takes the input `ledger_path` directly (satellite-ledger.ts:244).

### Pitfalls, and what removes each

- State transition legality: writing `current_state` directly bypasses `canTransitionSiteState` in `writeSiteState`. Removed by the mutate checking the same transition, or by using `writeSiteState` once `ledger_path` and `networkLedgerPath(network_id)` are confirmed to be the same file in production runs.
- Purchase-index path is not named in the prose I read. Removed by the leaf taking the index path from an existing completed run's layout, not inventing a second location.
- `network_root` plus `site_id` must yield the same `08-domain/` folder the prose phases use. Removed by deriving site roots the same way `run-network.ts:61` does (`network_root/<site_id>`) and naming that in the input contract.
- Two runs against one account at once: locks stay prose, so the script does not remove this. Named here so the leaf does not claim it. The per-account lock step in per-network.md step 1 remains the worker's duty until a separate leaf moves it.
- Callback persistence failure mid-run (disk error after a paid POST). Removed by the callback throwing, which stops the run before the next site's POST. The already-paid site is then covered by the Q3 reconcile rule on rerun.

### Question the fork does not ask

Who owns shrinking the prose around the script afterwards: per-network.md steps 1, 6 and 8, adopt-existing-zone.md steps 1 to 3, and post-purchase.md all describe work this pick partly absorbs. If the prose is not rewritten in the same leaf, the next worker gets two sources for the same writes.

## Q2. How the lane reads registrar replies, and what replaces the fixture and stub (#506, #507)

### Pick

One reader per reply, one shape each, no dual-shape fallbacks:

1. domain-check: `parseAvailabilityResult` reads `result.domains[]`. Prices parse from decimal strings with `Number()`. A pricing block whose costs do not parse to finite numbers above zero becomes `pricing: null`, never `0`. The rest of the mapping (`name`, `registrable`, `reason`, `tier === 'premium'`) is unchanged. Making bad pricing `null` routes it into existing halts: `assertPlannedDomainPurchasable` halts unpriced names, and the legacy lane halts on `pricing === null` (legacy-purchase-approval.ts:149).
2. registration-status: read `result.state`. `succeeded` is success. `failed`, `action_required`, `blocked` halt `CF_REGISTRATION_REJECTED` carrying the state and, when present, the reply's error code and message. Any other value, including `in_progress` and a missing state, means keep polling. `RegistrationStatusPayload` (purchase-approval.ts:274) is retyped to `{state, completed}`. The POST reply's own state is ignored: the poll is the single reader of the outcome.
3. Registrations list after an ambiguous POST: stop using the list in this lane. `registerDomainRequest` and `runLegacyRegistration` share one path, so both lanes get this together. On a network-error POST, read the registration-status endpoint for that domain on that account: a state means the POST landed, then poll to terminal as in point 2. The proof-captured not-found reply (expected 404) means it did not land, then the existing retry count applies. This deletes this lane's use of `lookupExisting` (domain-purchase-core.ts:403), which reads only the first list page.
4. Fixture and stub: the read-only proof calls (operator token, Registrar Read) capture three real replies: one domain-check, one registration-status for an already-owned domain, one registration-status for a name the account does not own. These replace `test/fixtures/empirical/docs-fixture-2026-05-09/domain-check.json` in place and add the two status fixtures beside it. `data/empirical-verification-decisions.json` updates in the same change: its `registration_status_endpoint.clienthold_field_name` currently says `context.registration.status`, and its notes say the fixture is "documentation-shaped only". The test stub in test/purchase-approval.test.ts stops hand-building reply shapes: `registrarFetcher` loads the fixture files and overrides only `name`, `registrable`, `tier` and the price strings per test case, and returns the status fixture's shape for the poll. Fixture and stub then share one source, so they cannot drift together away from a captured reply again. Add direct parser tests: fixture parses to one result with numeric price, unparseable price gives `pricing: null`, each non-success terminal state halts.

Reason: the bug class is code, fixture and stub all agreeing on an invented shape. Fixing only the parser leaves the class intact. Captured replies plus a stub built from them remove it. Cost: three proof calls and fixture swaps, about 20 lines of parser change, stub rework in one test file. Both lanes benefit because the legacy lane imports the same two functions (register-legacy-domain.ts:12).

### Rejected options

- Accept both `result[]` and `result.domains[]`, both numeric and string prices. Rejected: no evidence the array shape exists live. Keeping it lets tests pass on the invented shape forever and hides the next shape drift.
- Keep `0` for unparseable prices. Rejected: this is the partial-fix trap named in Carries. A `0` price passes spend caps and, on the legacy lane, would be recorded as the approved price. `null` fails closed through halts that already exist.
- Parse prices as integer cents. Rejected: every consumer (caps, legacy recorded price equality at legacy-purchase-approval.ts:155, approval matrix) uses `number`. Fresh and recorded prices parse through the same function, so equality holds. A money-type refactor is out of proportion here.
- Keep the registrations list and add pagination over `result_info`. Rejected: more code to keep a second reply shape alive for a question the status endpoint already answers for one domain. Pagination also still misses a registration that lands between pages.
- Treat list presence as `succeeded`, as purchase-approval.ts:291 does today. Rejected: presence does not prove terminal success. The workflow can still be `in_progress` or end `failed`.
- Branch on the POST reply's `state` to skip polling on `201`. Rejected for least change: the poll loop exists and one extra GET per purchase is cheap. One outcome reader beats two.

### Evidence

- `docs` 2026-11-01: the guide's domain-check example returns `result.domains[]` with `"registration_cost": "10.11"` as a string, and its registration examples return `result.state` (`succeeded`, `in_progress`) with `completed`. It lists workflow states `in_progress`, `succeeded`, `failed`, `action_required`, `blocked`, says stop polling on `action_required` and inspect `error.code` and `error.message` on `failed`. https://developers.cloudflare.com/registrar/registrar-api/
- `live` 2026-10-29 and 2026-10-30 (#506): 5 of 5 domain-check replies carried `result.domains[]` with string prices. `live` 2026-10-30 (#507): 5 of 5 registrations succeeded while the poll reported `timeout`, and the live status reply carried `result.state: "succeeded"`.
- `code` 2026-11-01: the parser returns `[]` unless `result` is an array and coerces non-number prices to `0` (purchase-approval.ts:243, purchase-approval.ts:255). The poll reads `result?.status` (purchase-approval.ts:301).
- `code` 2026-11-01: fixture, stub and parser share the invented shapes. `domain-check.json` has `result: [...]` with numeric prices. The stub builds the same at test/purchase-approval.test.ts:128 and returns `{result: {status: 'succeeded'}}` at test/purchase-approval.test.ts:144.
- `code` 2026-11-01: `registrar-registrations-list.json` carries `result_info` with `per_page: 50`. `lookupExisting` reads one page and matches on `domain_name` or `name` (domain-purchase-core.ts:403).
- `code` 2026-11-01: `data/empirical-verification-decisions.json` names the docs fixture as the empirical source and states live verification was deferred for lack of an operator account.

### Pitfalls, and what removes each

- The not-found status reply is assumed, not known. Removed by the third proof capture before the code maps it. If it is not 404, map the exact captured status and nothing else.
- Captured fixtures could carry account-identifying data. Removed by capturing only reply bodies (account id lives in the URL, not the body, in the docs examples) and reviewing the diff before commit.
- `completed` and `state` could disagree. Removed by reading `state` only and ignoring `completed`, so there is one source per reply.
- An unregistrable entry may omit `pricing` (docs example shows `reason` with no pricing). Already handled: the parser maps absent pricing to `null`, and unregistrable entries never reach the price checks.
- The legacy lane's recorded price was written by the old parser for any in-flight approval files. Removed by noting that a stale recorded `0` now mismatches fresh pricing and halts `PURCHASE_APPROVAL_STALE`, which is the correct closed failure. No in-flight legacy purchase should span this change.

### Question the fork does not ask

What does domain-check return for a premium name and for a taken name on a real account: is `tier` the only premium signal, and does a taken name carry pricing? The proof step can capture both with the same token at no extra cost, and the premium halt depends on it.

## Q3. Poll exhaustion and reruns over a maybe-registered site (#507 tail)

### Pick

Exhaustion is a halt, not a success. After the existing 10 attempts, `registerDomainRequest` returns `ok: false` with a new halt code `CF_REGISTRATION_STATE_UNKNOWN`, carrying account, domain, attempt count and the last state seen. Add the code to `HALT_CODES` (domain-purchase-core.ts:174). The site outcome becomes `halted` through the existing catch in `runRendererPurchase`, other sites continue, the network ends `NETWORK_INCOMPLETE`, and per Q1 nothing is written to the ledger for that site. The script's per-site log for a halted site records the code and last state, in a non-terminal log the rerun can overwrite.

Reruns reconcile before they spend. For every pending new-mode site, before the availability recheck and any POST, the lane reads registration-status once for the planned name on the assigned account:

- `succeeded`: the domain was already bought. Emit a `registered` outcome with `terminal_status: 'succeeded'` and write `purchased` per Q1. No POST, no caps check: the money was spent under the prior run's caps.
- `in_progress` or any other non-terminal state: resume the same poll loop without a POST, then apply the terminal rules.
- `failed`, `action_required`, `blocked`: halt `CF_REGISTRATION_REJECTED` as in Q2. No POST.
- Not-found (the Q2 captured reply): no prior POST landed. Run the normal path: availability, caps, POST, poll.

This makes the first run pay one extra read per site and makes every rerun safe without depending on any local record of the prior POST. The ambiguous-POST path inside `registerDomainRequest` uses the same read, per Q2 point 3, so there is one reconcile mechanism. Poll length stays 10 attempts at 2 seconds: a slow registration is recovered by the next run's reconcile, so a longer window buys nothing.

Reason: today exhaustion returns `ok: true` with `terminal_status: 'timeout'` (purchase-approval.ts:308), which `runRendererPurchase` records as a `registered` outcome (purchase-approval.ts:235), and `pendingNetworkDomains` counts `registered` as success (purchase-approval.ts:169). An unknown outcome is written down as done. The pick makes unknown mean halted-and-reconcilable, which is the only honest state. Cost: one halt code, the poll extracted into a helper both paths call, one status read per pending site per run.

### Rejected options

- Keep `ok: true, timeout` and let the worker correct logs afterwards. Rejected: that is #507's workaround. It also hides real `failed` and `blocked` outcomes behind the same word.
- Reuse `CF_REGISTRATION_REJECTED` for exhaustion. Rejected: rejected means the registrar said no. Exhaustion means nobody knows. An operator reading `REJECTED` could reasonably re-approve a fresh purchase attempt and double-spend if the first POST later completes.
- Write `purchased` on exhaustion, optimistically. Rejected: a registration that later ends `failed` would be marked bought, and deploy would proceed against a domain the account does not own.
- Rerun does nothing special and relies on the availability recheck. Rejected: a completed prior registration makes the name unregistrable, so the rerun halts `PLANNED_DOMAIN_UNAVAILABLE` on a domain the account owns. Safe from double-spend, stuck forever, wrong diagnosis.
- Gate reconcile on a local timeout marker from the prior run. Rejected: a crash between POST and log write leaves no marker. Always-read costs one GET and removes the dependency on local state entirely.
- Halt the whole network on exhaustion. Rejected: sites bill different accounts independently and per-site halt with continue is the lane's existing pattern. One slow registration should not block four unrelated purchases.
- Lengthen the poll (more attempts or longer sleeps). Rejected: no evidence for any specific duration. The docs give no maximum workflow time. Reconcile-on-rerun covers slow completions at any length.

### Evidence

- `code` 2026-11-01: exhaustion returns success-shaped timeout (purchase-approval.ts:308). `TerminalPurchaseLog` even allows `'timeout'` as a terminal status (domain-purchase-core.ts:239).
- `code` 2026-11-01: the in-run ambiguous-POST guard already exists in weaker form: `registrationRequestWithLookupRetry` looks the domain up after a network-error POST instead of re-POSTing (domain-purchase-core.ts:516), and the caller treats found as `succeeded` without polling (purchase-approval.ts:291).
- `code` 2026-11-01: reruns skip only `siteDomainReady` sites (purchase-approval.ts:206). A site left `planned` after a paid POST goes straight to the availability recheck and a possible second POST decision with no registrar-state read.
- `docs` 2026-11-01: `202` with `state: in_progress` is an expected POST outcome, and the guidance is to poll the status endpoint to a terminal state and not retry the registration just because the first reply was `202`. https://developers.cloudflare.com/registrar/registrar-api/
- `live` 2026-10-30 (#507): all 5 registrations had in fact succeeded while the lane recorded `timeout`. Under the current rerun path those sites, if corrected logs had not intervened, would re-enter as `planned` purchases of owned domains.

### Pitfalls, and what removes each

- Reconciled `registered` outcome has no price: the outcome type requires `registration_cost` (purchase-approval.ts:55) and domain-check will not price an owned name. Removed by taking the cost from the prior run's non-terminal log when present, and otherwise adding a `reconciled` outcome variant without cost that `pendingNetworkDomains` counts as success. Inventing `0` would repeat the Q2 trap in the purchase log.
- Status read immediately after a `202` POST could return not-found briefly if the workflow is not yet visible. Removed by the proof step checking this if it can, and by the in-run path treating a not-found first poll reply as keep-polling rather than an error. The rerun reconcile path is minutes later, so this only affects the in-run poll.
- A site reconciles to `succeeded` but the approval has since gone stale (plan changed). Current order already covers this: `checkPurchaseApproval` runs before any site work (purchase-approval.ts:200), so reconcile never runs under a stale approval.
- The new halt code must pass vocabulary checks wherever halt codes are enumerated. Removed by adding it to `HALT_CODES` and letting the repo's existing checks name any other list that needs it.
- Reconcile reads the wrong account if assignment changed between runs. Removed by the same staleness check: a changed assignment halts `PURCHASE_APPROVAL_STALE` before reconcile.

### Question the fork does not ask

What should happen to the 5 already-bought domains from 2026-10-30 whose purchase logs were hand-corrected: does the first rerun under the new lane reconcile them cleanly from ledger state alone, or do their ledgers need a one-time repair before the new script ever runs? That decides whether the leaf needs a data check on the `sbb-scarsdale-ny-2026-q4` ledger or only code.
