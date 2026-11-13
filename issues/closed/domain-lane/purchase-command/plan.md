# Plan: purchase-command

One serial unit. Every wave would hold exactly one unit (the command, the core
split and the deletions all land in the same files), so this is a serial-solo
plan: A implements it directly under implement-issue's rule.

## Read first

- `brief.md`, `design.md` (leaf folder; binding Q1-C7 corrections).
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
  (`HALT_CODES`, `cfApiRequest{,WithRetry}`, `DomainPurchaseHalt`, `TerminalPurchaseLog`,
  `writeAtomic`, `stableJson`, `validateTerminalPurchaseLog`, `writeTerminalPurchaseState`,
  `writePurchaseIndex`, `adoptExistingZone`, `resolveZoneBranch` (kept),
  deletions: `lookupExisting`, `registrationRequestWithLookupRetry`, `haltWithRename`,
  `generateSlugCandidates`, `slugify`, `validateCandidateFormat`, `prefilterAvailability`,
  `plannedDomainCandidate`, `assertAvailabilityStillRegistrable`, `parseAvailabilityResult`-era code).
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`
  (`sitesNeedingPurchase`, `siteDomainReady`, `DOMAIN_READY_STATES`, `assignedHostingAccounts`,
  `purchaseApprovalFor`, `checkPurchaseApproval`, `assertPlannedDomainPurchasable`;
  deletions: `runRendererPurchase`, `RendererPurchaseDeps`, `registrarPurchaseDeps`,
  `parseAvailabilityResult`, `checkAvailabilityRequest`, `registerDomainRequest`).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
  (`updateNetworkLedger`, `writeSiteDomain`, `assertLedgerSchemaValid`, `PurchaseApproval`,
  `SiteLedgerDomain`) and `lib/site-state.ts` (`canTransitionSiteState`).
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (`siteRootFor` =
  `path.join(network_root, siteId)`; `resolveRepoPathField`; `writeLogFacts`).
- Recorded reply shapes (fixtures to commit, anonymized):
  `MDConsultingNY/ankle-and-foot-surgery-llc@dde45289f9` site-1/site-4
  `08-domain/purchase_log.dry-run-availability.json` (`raw_result.domains[]`,
  string prices, `tier: "standard"`, taken entry has no `pricing`);
  site-1..10 `08-domain/purchase_log.json` `registration_response.attempts[]`
  `source: "registration-status"` (`{"success":true,"result":{"state":"succeeded",
  "completed":true,"context":{"domain_name":"<requested>"}}}`); cosmediclasermd
  `.spec/workspaces/seo/logs/development/dev-cf-domain-purchase/2026-11-07-site-1.md`
  full domain-check envelope `{"result":{"domains":[...]},"success":true}`.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (~L1513 and ~1834
  purchase sessions lack `network_root`; answer to the design's open question:
  yes, both need it added to `inputs` and `verifiedInputs`).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` phase
  `per-site-domain-purchase` (`route: per-site` becomes `route: default` so the
  injected doc is `phases/per-network.md`).
- `learnings/LESSONS.md` applicable: leaf artifacts stay in the registered
  checkout's `issues/` tree; `bun test <file>` needs a `./` prefix; grep-absence
  checks must not self-match (build banned literals by concatenation); leaf
  worktree needs `bun install` before compiled checks (already installed).

## Decisions

- D1. New script `scripts/purchase-domains.ts <handoff.json>` exports
  `runPurchase(options)` for tests; `import.meta.main` reads the handoff,
  validates `handoff-v1` + required `inputs.{network_config_path, ledger_path,
  network_root}` (each `resolveRepoPathField`ed) + `outputs.log_path`, optional
  `site_id`, writes `writeLogFacts` DONE/FAILED to `log_path`, exits non-zero on
  halt. Site folders are `path.join(network_root, site_id)` (same resolution as
  `siteRootFor` in `run-network.ts` — answers the design's open question).
  The config is read through `assertValidSatelliteConfig` like the deploy
  runner (`run-network.ts`); the ledger is read raw, branched on
  `ledgerBuildContract`, and validated on write by `updateNetworkLedger`.
- D2. `deps` injection (`fetcher`, `resolveToken`, `sleep`, `now`) is the repo's
  existing FetchLike/`RendererPurchaseDeps` pattern, not new machinery.
  Production defaults: `cloudflareTransport().fetch`,
  `resolveToken` = `resolveSecret(account.api_token_env)` via
  `_shared/libraries/secret-env`, `sleep` = setTimeout, `now` = real clock.
- D3. Lock = one network file `<dirname(ledger_path)>/purchase-domains.lock`
  (answers the design's open question: beside the ledger under the network
  control root). Exclusive create via `fs.openSync(path,'wx')` holding pid,
  host, start time; any pre-existing file halts `PURCHASE_LOCK_HELD` naming
  path and holder with the operator step; removed in `finally`. Acquired after
  the empty-work-set early exit so the no-op run needs none.
- D4. Planned set = `sitesNeedingPurchase(ledger, config)` (existing-mode
  sites included, gate surface unchanged), narrowed by optional `site_id`
  (an id outside it halts `SATELLITE_SITE_NOT_FOUND` before any call). Work set
  = planned sites whose `current_state` not in `DOMAIN_READY_STATES`
  (`domain_ready|deploying|live|handed_off`). Empty work set → DONE, exit 0,
  no approval read, no call, no lock. Existing-mode work-set sites are skipped
  by the command and stay with the route's `prep/adopt-existing-zone` step.
- D5. Ledger contract: `ledgerBuildContract(ledger)` `'0.3.0'`/legacy halts
  `PURCHASE_LEGACY_CONTRACT` (new code) naming the contract before any call.
- D6. Approval is read only when a work-set site fails `siteDomainReady`
  (unchanged gate rule): `checkPurchaseApproval` runs before any call
  (`PURCHASE_APPROVAL_MISSING`/`PURCHASE_APPROVAL_STALE` unchanged). Only
  work-set sites listed in `purchase_approval.sites` may POST; a work-set site
  missing from it is covered by the stale check's `PURCHASE_APPROVAL_STALE`.
- D7. Per-site precondition order (before any Registrar call for that site):
  `canTransitionSiteState(current_state,'domain_ready')` else
  `SATELLITE_ILLEGAL_SITE_TRANSITION`; then live-log read: schema-invalid log
  halts `PURCHASE_LOG_INVALID` naming the file; `log.domain !== site.domain.name`
  → `PURCHASE_LOG_OCCUPIED` (move to `superseded-<domain>-<utc>.json`, rerun);
  same domain, `log.cf_assigned_hosting_account_id !== assigned`, status not
  `failed` → `PURCHASE_LOG_OCCUPIED` (restore assignment to the log's account
  or re-approve); no live log + `domain.status` purchased/configured →
  `PURCHASE_LOG_MISSING`; `status: failed` → `CF_REGISTRATION_REJECTED` on
  every run until moved to `superseded-*`.
- D8. Resume map per live log status: none → domain-check → caps → write
  `registering` → POST → poll; `registering` → reconcile (D11);
  `registered`/`zone_ready` → bought (ledger write only, no call);
  `domain_ready` + ledger not ready → the same `domain.status: purchased`
  write if missing, `current_state` untouched (C3: `current_state
  domain_ready` is the route's `write-site-state` step per C7(c)), no
  call. A hand-edited `registered` log gets `domain.status: purchased` with
  no call; a `completed`/`context.domain_name` mismatch never writes
  `registered` (C1).
- D9. Spend record = live `purchase_log.json` + `08-domain/superseded-*.json`
  of every ledger site (design: "every site"), status not `failed`; sum `approval.registration_cost`
  by `cf_assigned_hosting_account_id`; missing cost counts 0 only when
  `status: domain_ready` + `zone.branch: adopted`, else `PURCHASE_COST_UNKNOWN`
  naming the file; `approval.currency !== approval currency` →
  `CF_BILLING_CURRENCY_MISMATCH`; unreadable file halts naming it;
  `08-domain.failed.*/` never read. Caps check (`enforceSpendCaps`,
  `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` for both network and account breach —
  the existing code) = prior spend + this site's quoted cost, before that
  site's POST. Other sites' unresolved `registering` logs count at quoted cost.
- D10. `registering` write: schema-validated non-terminal write through a new
  `writePurchaseLog`/`writeLivePurchaseLog` helper; `approval` =
  `{approved_at: purchase_approval.approved_at, approved_by: "gate:<gate_handoff_id>",
  registration_cost: <quoted cost>, currency: <approval currency>}`;
  `phase_log` gains a `register` started entry. Written before the POST.
- D11. Registration flow (C1/C2/C7e): POST reply stored as an `attempts` entry
  and always followed by the status-GET poll, whatever it says. Status GET
  success = `success:true && result.state:"succeeded" && result.completed===true
  && result.context.domain_name === requested` → write `registered`,
  `registration_response.terminal_status: "succeeded"`, then one
  `updateNetworkLedger` write `domain.status:"purchased"` preserving mode/name
  with `current_state` untouched. `state:"failed"` → log `failed`, site halts
  `CF_REGISTRATION_REJECTED`. `state:"action_required"` →
  `CF_REGISTRATION_ACTION_REQUIRED` (context `result.context`). In the run that
  sent the POST, waiting/unrecognized states and failed reads retry inside the
  poll bound; exhaustion → `CF_REGISTRATION_PENDING` with the last raw state,
  log kept `registering`. Reconcile (later run from a `registering` log): one
  status GET on the log's account; `succeeded` → `registered`, no POST;
  `failed` → log `failed` + `CF_REGISTRATION_REJECTED`; waiting → bounded poll
  then `CF_REGISTRATION_PENDING`; every other outcome (non-2xx including
  not-found, a fetch that throws, an unreadable body) → immediate
  `CF_REGISTRATION_PENDING`, mapped before `cloudflareErrorToHaltCode`, log
  kept `registering` and counted. Never a second POST for a site.
- D12. Poll bound: `maxAttempts 10`, 2 s interval, `cfApiRequestWithRetry`
  `maxRetries: 2`, backoff 2 s (existing values — answers the design's open
  question); `sleep` injected in tests.
- D13. Reply parsers (new in `domain-purchase-core.ts`, exported):
  `parseDomainCheckDomains(payload)` → reads `result.domains[]`, each
  `{name, registrable, tier, reason?, pricing?}` with `Number()` on the string
  costs, integer cents in memory, currency-unit cost returned for the log;
  envelope without `result.domains[]` → `CF_REPLY_UNREADABLE`.
  `parseRegistrationStatus(payload)` → `{state, completed, domain_name, context,
  error?, links}`; unreadable → `CF_REPLY_UNREADABLE` on reads that must succeed
  (domain-check), else "unreadable" outcome for the poll rules in D11.
- D14. `assertPlannedDomainPurchasable` split (design + early-check Taken):
  exported `assertPlannedDomainRegistrable(site_id, entry, expectedCurrency)`
  — registrable must be true, `tier === "standard"` required (C5), price finite
  and > 0 else unpriced halt, quoted currency must equal the expected currency
  else `CF_BILLING_CURRENCY_MISMATCH`; all failures halt `PLANNED_DOMAIN_UNAVAILABLE`
  except the currency mismatch. Exported `assertPurchaseWithinCaps` — the caps
  step over prior spend + current quote (existing code). Both used by the
  script; the registrable step is the early-check interface (expected currency
  as a parameter).
- D15. Ledger write per bought site: one `updateNetworkLedger(ledger_path)`
  mutation setting `site.domain.status = 'purchased'` (mode/name preserved);
  `current_state` unchanged (route owns `write-site-state`).
- D16. `purchase-index.json` at `<network_root>/09-network/purchase-index.json`
  rebuilt from live logs at end of each run: `registering`/`registered`/
  `zone_ready` → `pending`, `domain_ready` → `domain_ready`, `failed` → `failed`.
- D17. Exit rule: 0 when every new-mode work-set site has a live log at
  `registered` or later (`zone_ready`, `domain_ready`); else non-zero with
  `NETWORK_INCOMPLETE` naming the unready sites; a run-stopping halt propagates
  its own code. Per-site halts are recorded in outcomes and the next site runs;
  a failed record write stops the run.
- D18. Removals (criterion 6): `scripts/register-legacy-domain.ts`,
  `libraries/legacy-purchase-approval.ts`, `data/legacy-purchase-approval.schema.json`,
  `test/traceability-matrix.md`, `data/operator-supplied-candidates.schema.json`,
  `data/slug-template-rules.json`, `prep/generate-slug-candidates.md`,
  `test/fixtures/network/` (unreferenced), `test/fixtures/empirical/docs-fixture-2026-05-09/{domain-check,registrar-registrations-list}.json`
  (invented shapes; `zones-list.json` stays for `adoptExistingZone` tests);
  `test/fixtures/README.md` drops the deleted-fixture sections;
  from core: `runRendererPurchase`+deps types, `lookupExisting`,
  `registrationRequestWithLookupRetry`, `haltWithRename`, `generateSlugCandidates`,
  `slugify`, `validateCandidateFormat`, `prefilterAvailability`,
  `plannedDomainCandidate`, `assertAvailabilityStillRegistrable`,
  `parseAvailabilityResult`, `checkAvailabilityRequest`, `registerDomainRequest`,
  `registrarPurchaseDeps`; from `HALT_CODES`: `DOMAIN_REGISTRAR_HOLD_PERSISTS`,
  `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK`; additions: `CF_REGISTRATION_PENDING`,
  `CF_REGISTRATION_ACTION_REQUIRED`, `CF_REPLY_UNREADABLE`, `PURCHASE_LOG_OCCUPIED`,
  `PURCHASE_LOCK_HELD`, `PURCHASE_LOG_MISSING`, `PURCHASE_COST_UNKNOWN`,
  `PURCHASE_LEGACY_CONTRACT`, `PURCHASE_LOG_INVALID`, `SATELLITE_ILLEGAL_SITE_TRANSITION`.
  Kept (early-check owns their deletion): `buildOperatorReadinessReport`,
  `buildSmokeTestGate`, `buildBrowserCoreAutomationPlan`, `aggregatePreflight`,
  `AccountSemaphore`, `deriveIdempotencyKey`, `resolveZoneBranch`,
  `adoptExistingZone`, `inferAccountLabel`, `fetchPublicHomepage*` and the
  empirical-decisions data read by `cf-zone-resolve.md`.
- D19. Route/doc edits: `phases/per-network.md` renderer contract rewritten to
  C4/C7(b,c) (script once; per-site order zone resolve → NS check → terminal
  log write + index update → `write-site-state domain_ready` → post-purchase;
  `domain_ready`-log resume branch; run complete only when every planned site's
  `current_state` is ready; legacy contract section deleted; rename-on-halt
  step deleted); `phases/per-site.md` rewritten to the script + `site_id`;
  `phases/dry-run-availability.md` drops candidate-generation text;
  `connectors/cf-registrar-register.md` rewritten to the script's POST+poll;
  `prep/adopt-existing-zone.md` rename line removed;
  `prep/operator-approve.md` rewritten to the gate-recorded approval contract;
  `validation/verify-activation.md` clientHold/serverHold paragraph removed
  (NS poll kept); `validation/post-purchase.md` phrase per C7b;
  `validation/preflight.md` per-account lock sentences removed;
  `prep/check-availability.md` stays (early-check owns it);
  `kit/quickref.md` and `SKILL.md` edited (required `network_root` with
  `path_class: workspace-artifact-root`; `operator_candidates_path` removed;
  generate-slug-candidates row removed; description/validation lines updated);
  blueprint `per-site-domain-purchase` route `per-site` → `default`;
  `run-satellite-update-replay.ts` both purchase sessions gain
  `network_root: paths.networkOut` + `verifiedInputs`.
- D20. Fixtures: `test/fixtures/recorded/` — `domain-check-available.json`
  (site-1 shape, anonymized), `domain-check-taken.json` (site-4 shape),
  `registration-status-succeeded.json` (ankle envelope, anonymized); each with
  source repo/commit and date in a `README.md`. Negative inputs are
  hand-written in tests, labeled documented-from-OpenAPI (C6).
- D21. Existing test files: `purchase-approval.test.ts` keeps the
  approval/gate/assignment tests; legacy-lane tests and `runRendererPurchase`
  tests deleted or repointed at `runPurchase`; `run-fixtures.ts` drops the
  deleted-function cases (candidate generation/format, prefilter,
  lookup-retry, halt rename, `DOMAIN_REGISTRAR_HOLD_PERSISTS` and
  `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK` from the expected list);
  `run-fixtures-meta.test.mjs` corruption targets repointed to kept cases
  (early-check named this check for the deletion; this leaf does the repoint
  so the meta test still proves corruption detection).
- D22. `writeTerminalPurchaseState` accepts a `registered` log as input for
  the route's `domain_ready` move: confirmed — `validateTerminalPurchaseLog`
  treats `registered|zone_ready|domain_ready|failed` as terminal, so the route
  text keeps `writeTerminalPurchaseState` unchanged (design's open question).
- D23. A 0.3.0 ledger reaching the command halts `PURCHASE_LEGACY_CONTRACT`
  before any call (D5); the `approveSatelliteGate` 0.3.0 refusal stays.
  `validate-handoff-schema.test.ts` `LEAF_DECLARED_INPUTS` rows for
  dev-cf-domain-purchase are updated in the same commit: drop the
  `prep/generate-slug-candidates` row, drop `operator_candidates_path` from
  the `phases/dry-run-availability` row, and add `network_root` to
  `phases/per-network` and `phases/dry-run-availability` (both fronts gain
  the input).

## Interfaces the script/core consume (existing)

`sitesNeedingPurchase`, `siteDomainReady`, `assignedHostingAccounts`,
`checkPurchaseApproval`, `DOMAIN_READY_STATES` (purchase-approval.ts);
`updateNetworkLedger`, `assertLedgerSchemaValid` (satellite-ledger.ts);
`canTransitionSiteState` (site-state.ts); `ledgerBuildContract`
(build-record.ts); `cloudflareTransport` (cf-transport); `resolveSecret`,
`readSecret` (secret-env); `resolveRepoPathField`, `rootSpecDir` (paths.ts);
`writeLogFacts` (log-facts.ts); `readJsonFile` (deploy libraries/atomic-write);
`writeAtomic`, `stableJson`, `cfApiRequestWithRetry`, `classifyCloudflareError`,
`cloudflareErrorToHaltCode`, `DomainPurchaseHalt`, `enforceSpendCaps`,
`buildApprovalMatrix`, `validateAgainstSchemaBoundary`, `loadPurchaseLogSchema`,
`writePurchaseIndex` (domain-purchase-core.ts).

## File checklist (one serial unit — A implements)

Owned paths:

- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (new)
- `.claude/skills/dev-cf-domain-purchase/libraries/{domain-purchase-core,purchase-approval}.ts`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`, `kit/quickref.md`
- `subroutines/phases/{per-network,per-site,dry-run-availability}.md`
- `subroutines/connectors/cf-registrar-register.md`,
  `subroutines/prep/{adopt-existing-zone,operator-approve}.md`,
  `subroutines/validation/{verify-activation,post-purchase,preflight}.md`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
- `.claude/workflow/scripts/run-satellite-update-replay.ts`
- `test/{purchase-approval.test.ts,run-fixtures.ts,run-fixtures-meta.test.mjs}`,
  `test/purchase-domains.test.ts` (new), `test/fixtures/recorded/` (new)
- `package.json` (only the `test:cf-domain-purchase:unit` line gains
  `./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (only the
  `LEAF_DECLARED_INPUTS` dev-cf-domain-purchase rows, per D23)
- deletions: `scripts/register-legacy-domain.ts`,
  `libraries/legacy-purchase-approval.ts`, `data/legacy-purchase-approval.schema.json`,
  `data/operator-supplied-candidates.schema.json`, `data/slug-template-rules.json`,
  `prep/generate-slug-candidates.md`, `test/traceability-matrix.md`,
  `test/fixtures/network/`, the two invented-shape empirical fixtures.

Docs affected (one line each): SKILL.md, kit/quickref.md, the subroutine docs
above, `satellite-network-v2.md`, `run-satellite-update-replay.ts` comment;
no `.claude/docs/` file references the removed surface (verified by grep at
planning). `learn-issues` docs unaffected.

## Criterion proofs

Every criterion proof runs in the worktree through `bun test
./.claude/skills/dev-cf-domain-purchase/test/<file>` (the `./` prefix lesson).
New tests are written before product code and recorded red; the commands below
are rerun green at implementation end. `framework:verify:cheap` (configured
`checks.cheap`) runs at merge. Red recorded at plan time: all 27 tests in
`test/purchase-domains.test.ts` fail on missing product code, baseline 32
skill tests pass (`check-plan-red-purchase-domains-1794523203936-2314223.log`,
`check-plan-baseline-skill-tests-1794523068274-2187437.log`). Tests and
fixtures are committed before product code at `d02eb02fa8`; the commit
carries planning stubs (`runPurchase`, `parseDomainCheckDomains`,
`assertPlannedDomainRegistrable`) marked for replacement so each test fails
on its own assertion.

- C1 — boundary: `test/purchase-domains.test.ts` parser cases replay the two
  recorded domain-check fixtures through `parseDomainCheckDomains` +
  `assertPlannedDomainRegistrable`: available name yields 11.17 USD quote
  (1117 cents internally), taken name halts; malformed envelope →
  `CF_REPLY_UNREADABLE`; `"not-a-price"`/`"0"`/missing pricing → unpriced;
  `tier:"premium"`/`"other"`/missing → not purchasable; currency `"EUR"` →
  `CF_BILLING_CURRENCY_MISMATCH`. Observation: unit result/error codes, each
  before any POST (the fetcher in these tests counts calls: zero). Size:
  seconds. Rerun: on parser or export change.
  Condition check: "each before any POST" — the script's only POST sender is
  the registration step behind the registrable result; covered by the C2
  fetcher call-log assertion (no POST before the domain-check reply is read).
  Red at planning: parser doesn't exist (recorded).
- C2 — boundary: `runPurchase` over a temp fixture network (config + 0.4.0
  ledger + purchase_approval + site folders) with injected fetcher replaying
  recorded replies and a call log. Asserts: POSTs only for pending new-mode
  approved sites; inside the POST stub the site's `purchase_log.json` already
  reads `registering` with the quoted cost (violation-detection: the stub
  reads the real file at call time); a status GET follows every POST; end
  state log `registered` only for recorded-shape successes, ledger
  `domain.status:'purchased'` + `current_state` unchanged, index rebuilt.
  Negative set: already-`registered` site, existing-mode site, approval-excluded
  site (→ `PURCHASE_APPROVAL_STALE`) and no-pending network get no Registrar
  call; the last exits 0 without reading the approval. Observation: call log
  + file diffs. Size: seconds. Rerun: on script/core change.
  Condition checks: "POSTs only for approved pending new-mode sites" (the call
  log enumerates every call — any extra POST fails); "registering written
  before POST" (stub reads the file at call time, not after); "no call for
  skipped sites" (call log empty). Red at planning: script doesn't exist.
- C3 — boundary: second invocation over fixture logs. Live `registering` +
  `superseded-*.json` pushing the network/account total over cap →
  `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` before any POST; cost-less non-adoption
  log → `PURCHASE_COST_UNKNOWN` naming the file; quoted currency `"EUR"` →
  `CF_BILLING_CURRENCY_MISMATCH`. Observation: thrown halt code + zero POST
  calls. Size: seconds. Rerun: on spend-sum change.
  Condition check: the sum must include `superseded-*` and non-`failed`
  statuses — the fixture mixes statuses and asserts the halt fires only when
  the non-failed total breaches (a sum that skipped superseded or counted
  `failed` changes the outcome). Red at planning: no spend reader exists.
- C4 — boundary: fixture site at `registering`. Status `succeeded` →
  `registered`, no POST; status not-found/non-2xx/transport-throw/unreadable →
  `CF_REGISTRATION_PENDING`, log still `registering`; workflow `failed` → log
  `failed` + `CF_REGISTRATION_REJECTED`, rerun halts the same until moved to
  `superseded-*`; poll exhaustion never writes `registered` (injected
  `sleep`); `action_required` → `CF_REGISTRATION_ACTION_REQUIRED` naming the
  action, log kept `registering`; `completed:false`, a `context.domain_name`
  naming another domain and a `success:false` envelope each keep
  `registering` (C1's success condition); a `domain_ready` log ahead of the
  ledger writes `domain.status:'purchased'` with `current_state` unchanged
  (C7(c) gives `write-site-state` to the route); hand-edited `registered`
  log → `purchased` with zero calls; schema-broken log →
  `PURCHASE_LOG_INVALID` naming the file.
  No case sends a second POST (call log counted per case). Size: seconds.
  Rerun: on reconcile change.
- C5 — boundary: live log naming another domain → `PURCHASE_LOG_OCCUPIED`
  with the supersede step; planned domain on another account →
  `PURCHASE_LOG_OCCUPIED` with the restore-assignment step; new-mode ledger
  `purchased` with no live log → `PURCHASE_LOG_MISSING`; pre-seeded lock file
  → `PURCHASE_LOCK_HELD`; site at `building` (no `→domain_ready` edge) →
  `SATELLITE_ILLEGAL_SITE_TRANSITION`; 0.3.0 ledger → `PURCHASE_LEGACY_CONTRACT`.
  Each case asserts zero Registrar calls for that site. Size: seconds.
  Rerun: on precondition change.
- C6 — text test: `test/purchase-domains.test.ts` greps `.claude/` for the
  banned literals built by concatenation (`"run"+"RendererPurchase"`,
  `registrationRequestWithLookupRetry`, `lookupExisting`,
  `generateSlugCandidates`, `register-legacy-domain`, `legacy-purchase-approval`,
  `DOMAIN_REGISTRAR_HOLD_PERSISTS`, `haltWithRename`, `cf-account-<` lock prose,
  `clientHold|serverHold`, `operator_candidates_path`) expecting zero hits;
  asserts `per-network.md` + `cf-registrar-register.md` + blueprint name
  `scripts/purchase-domains.ts`; asserts `per-network.md` contains the ordered
  post-purchase chain (zone resolve → NS check → terminal write →
  `write-site-state` → post-purchase) and the ready-only completion line.
  Observation: grep counts zero, script named in the three surfaces. Size:
  seconds. Rerun: on doc edits.

Grant/credential check: readiness carries no `grants[]`, `env_names` is empty
and `akrogon status purchase-command` shows no `Missing:` lines; no paid,
live or credentialed operation runs in this leaf (design C6: no Registrar
call; every proof replays committed fixtures).

## Blockers

None.

## Implementation notes

- 2026-11-13, check.repair B: F8 applies the existing purchase-log schema reader to archived spend records as well as live records, as design C2 requires validation of every log read before a rerun trusts it.
