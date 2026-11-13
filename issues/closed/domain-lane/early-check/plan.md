# Plan: early-check

Two waves: unit U1 (the check library, the `check-domains.ts` entry and every
deletion) and unit U2 (the init call point and its harness seams) land together
— disjoint owned paths, no shared test resource, no dependency. Unit U3 (doc
launch lines, route texts and the operator doc) is the same wave-1 scope but
splits off for reviewability; its only ordering need is none. All three units
have disjoint owned paths and no cross-unit prerequisite, so they share one
wave of up to 3 workers. The criterion tests are already committed at
`b5230e598e` red; each unit verifies the cases its product code turns green.

## Read first

- `brief.md`, `design.md` (leaf folder; binding Taken answers and corrections).
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`
  (`sitesNeedingPurchase`, `DOMAIN_READY_STATES`, `DOMAIN_READY_STATUSES`,
  `assignedHostingAccounts`, `PurchaseConfigView`/`PurchaseLedgerView`).
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
  (`cfApiRequest`, `parseDomainCheckDomains`, `ParsedDomainCheckEntry`,
  `assertPlannedDomainRegistrable`, `DomainPurchaseHalt`, `FetchLike`,
  deletion targets in D7; `HALT_CODES`).
- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts`
  (handoff parse, `resolveRepoPathField`, `writeLogFacts`, CLI boundary shape).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`runInit`
  fresh path: assign → labeledConfig → `assertValidSatelliteConfig` →
  `writeJsonAtomic` publishes; `InitDeps`).
- `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` (the
  existing `mock.module` + `HOSTING_LEDGER_SEED` seam the replays reuse).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
  (`offlineLedgerInitSpawn` — the one env point all three replay init spawns share).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (`execNetworkInit` — the in-process `runInit` caller).
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`readSecret`,
  `SecretRead`), `.claude/skills/_shared/libraries/cf-transport/index.ts`.
- `.claude/skills/_shared/libraries/hosting-ledger/index.ts`
  (`memoryHostingLedger`, `assignmentsFor`).
- Recorded reply shapes: `test/fixtures/recorded/{domain-check-available,
  domain-check-taken}.json` (provenance in `README.md`).
- `learnings/LESSONS.md` applicable: leaf artifacts live in the registered
  checkout's `issues/` tree; `bun test` needs the `./` prefix; grep-absence
  checks concatenate banned literals; `Test-Change:` trailers one line each
  covering every test-matched path; `bun install` already run in the worktree.

## Decisions

- D1. New library `.claude/skills/dev-cf-domain-purchase/libraries/early-check.ts`.
  `checkEarlyDomains(input, deps?)`: input
  `{ledger, config, liveLogSiteIds: Set<string>, siteId?}`; deps
  `{fetcher?: FetchLike; readToken?: (envVar: string) => SecretRead;
  expectedCurrency?: string}` defaulting to
  `cloudflareTransport().fetch`, `readSecret`, `'USD'`.
  Result: `{ok: true; verified: VerifiedName[]}` or
  `{ok: false; problems: EarlyCheckProblem[]; verified: VerifiedName[]}` —
  one result listing every problem, never a first-failure throw.
  `EarlyCheckProblem` = `{kind, site_ids, account_label?, env_var?, domain?,
  code?, detail}`; `VerifiedName` = `{site_ids, name, price, currency}`.
  Work set: `sitesNeedingPurchase(ledger, config)` minus `DOMAIN_READY_STATES`
  `current_state`, minus `DOMAIN_READY_STATUSES` `domain.status`, minus
  `liveLogSiteIds`; `siteId` narrows it and a `siteId` outside the planned
  surface throws `DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND')`.
  Step 1 (before any call): `assignedHostingAccounts(config, ledger, workSet)`
  → per distinct account one `readToken(api_token_env)`; every miss records a
  `missing_token` problem carrying env var, label and site ids; accounts with
  a missing token are checked no further (design: one halt before any call —
  accounts that can't call are out of step 2 by necessity, noted for review).
  Step 2: per remaining account one `POST .../registrar/domain-check` through
  `cfApiRequest` (no retry layer) with that account's token, bodies capped at
  20 names. Each name reports: rejected by `assertPlannedDomainRegistrable`
  (its halt code + reason in `detail`), `could_not_verify` for a non-2xx /
  thrown / `CF_REPLY_UNREADABLE` / absent-from-reply outcome, else
  `verified` with price + currency.
- D2. `earlyCheckProblemLines(problems, context)` in the same library formats
  the human list. `context: 'init'` appends the recovery step
  `edit config preferred_name, rerun init` to rejected-name lines;
  `context: 'manual'` prints `no supported rename exists for an existing
  ledger; the Off route (admin-satellite-network-decommission) retires the
  network` — "Off route" names the network decommission skill (plan
  interpretation of the design's term, noted for review). Every
  `domain_unavailable` line adds `switch the site to existing mode if it is
  yours`. `missing_token` lines print `add the token, rerun`.
- D3. New script `scripts/check-domains.ts <handoff.json>` mirrors
  `purchase-domains.ts`'s CLI: `handoff-v1`, required
  `inputs.{network_config_path, ledger_path, network_root}` (each
  `resolveRepoPathField`ed), optional `inputs.site_id`, optional
  `outputs.log_path` (present → `writeLogFacts` DONE/FAILED; absent → stdout
  only, matching purchase's log contract at the route boundary). The live-log
  set is `<network_root>/<site_id>/08-domain/purchase_log.json` existence over
  the planned surface — existence, not parse (the purchase command owns log
  validity; an unreadable log still counts so the check never duplicates the
  command's site). `runCheckDomains(options)` is exported for the CLI and
  tests; `import.meta.main` prints verified + problem lines and exits
  `process.exitCode = ok ? 0 : 1`. Writes nothing.
- D4. `InitDeps` gains
  `earlyCheck?: (input: {ledger, config}) => Promise<EarlyCheckResult>`
  (init always passes the in-memory ledger and an empty log set, so its seam
  is the narrowed signature). Production default binds `checkEarlyDomains`
  with production deps. `init.ts` fresh path moves the in-memory `sites` /
  `ledger` construction before the publishes and calls the check between
  `assertValidSatelliteConfig(labeledConfig)` and
  `writeJsonAtomic(cli.config, labeledConfig)`; a failing result throws
  `Error('HALT: EARLY_CHECK_FAILED: ' + problem lines)`, and
  `EARLY_CHECK_FAILED` joins `HALT_CODES`. Nothing else moves.
- D5. Spawned-CLI seam: `init-preload.ts` reads `INIT_CHECK_FIXTURE`:
  `ok` → `mock.module` of `early-check.ts` returning
  `{ok: true, verified: [], problems: []}` (replays' deterministic value);
  `replies:<path>` → `mock.module` of `cf-transport/index.ts` whose
  `cloudflareTransport().fetch` is the test's `repliesMapFetcher` over the
  file (the real check code runs: real token step, real parser, real
  registrable step). `offlineLedgerInitSpawn` adds `INIT_CHECK_FIXTURE: 'ok'`
  to its returned env — covering `run-satellite-cadence-capture.ts`,
  `run-satellite-live-replay.ts` and `run-satellite-update-replay.ts` at one
  point (design's open question: all three get the deterministic stub through
  the shared spawn; tokens are not passed because the stub consumes none).
  `run-fixture-network.ts` `execNetworkInit` passes
  `earlyCheck: async () => ({ok: true, verified: [], problems: []})` in its
  `InitDeps` (the fixture network's fictional names must not reach a live
  reply; the check's own tests prove the real path). `init.test.ts` `depsFor`
  gains the same stub and `spawnInitCli` gains `INIT_CHECK_FIXTURE: 'ok'` so
  the existing suite keeps testing pre-check behavior.
- D6. Launch rule: every documented bun launch line of the six scripts
  (`init.ts`, `check-domains.ts`, `purchase-domains.ts`, `run-network.ts`,
  `run-per-site.ts`, `run-per-pitch.ts`) reads
  `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <script> ...`
  (later file wins; missing skipped). Edited files:
  `arch-plan-satellite-network/SKILL.md` (init line + env paragraph),
  `dev-cf-domain-purchase/subroutines/phases/{per-network,per-site,dry-run-availability}.md`,
  `dev-cf-pages-deploy/SKILL.md`,
  `dev-cf-pages-deploy/subroutines/phases/{per-network,per-site,per-pitch}.md`.
  `shutdown.md` and the replay/teardown scripts stay untouched per the
  design's recorded out-of-scope.
- D7. Deletions (the criterion-5 list, each verified by grep at plan time):
  from `domain-purchase-core.ts` — `buildOperatorReadinessReport` with
  `OperatorReadinessInput/Report`, `OperatorReadinessAccount`,
  `HostingAccountInput`, `ManualConfirmationInput`, `ManualConfirmationKey`,
  `manualConfirmationAction`; `buildSmokeTestGate` with `SmokeTestGate`,
  `SmokeTestGateInput`; `buildBrowserCoreAutomationPlan` with
  `BrowserCoreAutomationInput/Plan`; `aggregatePreflight`;
  `AccountSemaphore`; `deriveIdempotencyKey`. Files:
  `data/operator-readiness.schema.json`,
  `subroutines/prep/check-availability.md` (its behavior is the library now;
  SKILL.md's catalog row goes with it), plus the readiness paragraph of
  `subroutines/validation/preflight.md` (the manual confirmations stay as
  prose). `run-fixtures.ts` drops the cases and imports exercising deleted
  symbols. `run-fixtures-meta.test.mjs` repoints its two corruption anchors:
  the idempotency case is deleted with `deriveIdempotencyKey`, so anchor 1
  becomes `atomic purchase index writes parseable JSON`; anchor 2 keeps
  `spend caps enforce network and per-account limits`. `MULTI_ACCOUNT_...`
  stays in `HALT_CODES` (preflight.md's prose still names it; deleting the
  code is not in the Taken list). The `form-integration.md` mention keeps
  the `blocked_pending_operator_approval` posture sentence but drops the
  `domain-purchase-core.ts` file pointer (the design's named check).
- D8. `dev-cf-domain-purchase/SKILL.md`: Purpose + Step 1 drop the readiness
  report; the catalog loses `prep/check-availability`; the dry-run row says
  the route runs `scripts/check-domains.ts`; the checklist line gains the
  launch rule. `kit/quickref.md` loses the operator-readiness paragraph and
  gains the script in the Dry Run section. `preflight.md` keeps payment
  method, contact, agreement, write permission and privacy confirmations.
  `secret-env-operator-setup.md` gains one section: `CF_<acct8>_API_TOKEN`
  naming (the hosting ledger writes these names into the labeled config),
  the three files the launch line loads with precedence
  (`<framework>/.env`, then `.env`, then `.env.local`, later wins), and the
  Registrar read permission the check and the purchase command share.

## Interfaces consumed (existing)

`sitesNeedingPurchase`, `DOMAIN_READY_STATES`, `DOMAIN_READY_STATUSES`,
`assignedHostingAccounts` (purchase-approval.ts); `cfApiRequest`,
`parseDomainCheckDomains`, `assertPlannedDomainRegistrable`,
`DomainPurchaseHalt`, `FetchLike` (domain-purchase-core.ts); `readSecret`,
`SecretRead` (secret-env); `cloudflareTransport` (cf-transport);
`resolveRepoPathField` (paths.ts); `writeLogFacts` (log-facts.ts);
`readJsonFile` (dev-cf-pages-deploy libraries); `assertValidSatelliteConfig`,
`updateNetworkLedger`-adjacent types (satellite-ledger.ts);
`pickHostingAccount` chain for the assignment simulation.

## File checklist (three units, one wave)

U1 — the check, the entry and the deletions:

- `.claude/skills/dev-cf-domain-purchase/libraries/early-check.ts` (new)
- `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts` (new)
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
  (D7 deletions + `EARLY_CHECK_FAILED`)
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`, `kit/quickref.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/check-availability.md` (delete)
- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/dry-run-availability.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/{per-network,per-site}.md` (launch lines)
- `.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json` (delete)
- `.claude/skills/dev-cf-domain-purchase/test/{run-fixtures.ts,run-fixtures-meta.test.mjs}`
- `.claude/skills/_shared/subroutines/validation/form-integration.md`

U2 — the init call point and its seams:

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts`
- `.claude/skills/arch-plan-satellite-network/test/init-preload.ts`
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` (stub wiring only)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`offlineLedgerInitSpawn` env)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execNetworkInit` deps)

U3 — launch-rule and operator docs:

- `.claude/skills/arch-plan-satellite-network/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/{per-network,per-site,per-pitch}.md`
- `.claude/docs/secret-env-operator-setup.md`

Docs affected (one line each): `arch-plan-satellite-network/SKILL.md` (init
route halt list + launch line), `dev-cf-domain-purchase/SKILL.md`,
`kit/quickref.md`, `subroutines/phases/{per-network,per-site,dry-run-availability}.md`,
`subroutines/validation/preflight.md`, `dev-cf-pages-deploy/SKILL.md`,
`dev-cf-pages-deploy/subroutines/phases/{per-network,per-site,per-pitch}.md`,
`_shared/subroutines/validation/form-integration.md`,
`.claude/docs/secret-env-operator-setup.md`. No agent prompt and no
`.claude/workflow/` doc is affected (verified by grep at planning).

## Criterion proofs

All criterion tests are committed at `b5230e598e` and shown red at planning
through `akrogon run-check` (logs below); the same commands are rerun green
at implementation end. `checks.cheap` runs at merge; no whole-suite run is
added. Red output is recorded beside each criterion.

- C1 — boundary: `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts`.
  Observation: `runInit` and the spawned `init.ts` CLI over a temp fixture
  config; missing token → `EARLY_CHECK_FAILED` naming `CF_ACCT_A_API_TOKEN` /
  `acct-a` / `site-1`, zero fetch calls, byte-identical config, no ledger,
  no seeds, no published config; recorded taken reply → exit 1 naming the
  name + `domain_unavailable` + the owned-name hint; rename to the recorded
  available name → exit 0 with the same `assignmentsFor` rows (the D1 rows
  survive the halt and are adopted).
  Size: seconds. Rerun: on `init.ts`, `early-check.ts`, `init-preload.ts` or
  the hosting-ledger assign change.
  Condition checks: "leaves no labeled config, persona seeds or ledger" —
  D4's failure mode is a check placed after `writeJsonAtomic`; its violation
  is demonstrated by the planning-red runs (spawned init exits 0 and writes
  today, which is exactly the failure the no-write assertions catch); the
  landed code places the call before the publishes and `assertNothingWritten`
  fails on any write. "sends no Registrar call" — the missing-token step
  runs before step 2 builds calls; a violation (call before the token list)
  is caught by the stub fetcher's call log read after the halt. "same
  hosting accounts" — the second `assign` adoption is asserted on the same
  in-memory ledger, not a fresh seed (a violation would return different or
  missing rows).
  Red at planning: `Cannot find module '../../dev-cf-domain-purchase/libraries/early-check'`
  on the four runInit cases and spawned exit-0 on the two CLI cases —
  `check-plan-red-init-early-check-3-1794531248050-2864008.log`. Baseline:
  `init.test.ts` 45 pass — `check-plan-baseline-init-1794531249248-2865129.log`.
- C2 — boundary: same command, variants case + could-not-verify case; the
  registrable unit cases also run in `check-domains.test.ts`.
  Observation: hand-written `tier:"premium"`, missing `pricing` and
  `currency:"EUR"` replies each halt `EARLY_CHECK_FAILED` naming the
  rejection reason (`tier`, `unpriced`, `CF_BILLING_CURRENCY_MISMATCH`);
  `__status__:500` and a `domains`-less envelope report `could not verify`
  and never `taken`.
  Condition checks: "each a hand-written negative input" — the replies map
  mutates the recorded available envelope, so the test's own construction is
  the input and no recording is claimed; "never as taken" — the assertion
  greps the halt text for `taken`, so a misclassification (unreadable →
  taken line) fails the case.
  Red at planning: same missing-module output —
  `check-plan-red-init-early-check-3-1794531248050-2864008.log`.
- C3 — boundary: `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`
  (script cases 1-5).
  Observation: spawned `check-domains.ts` over a fixture network with a real
  ledger on disk; pending-site taken reply → exit 1 naming name + reason +
  the no-rename text and the owned-name hint, verified names still listed
  with `11.17 USD`; a site holding `08-domain/purchase_log.json` is skipped
  (its own token unset and a planted taken reply unqueried); missing token →
  exit 1 naming variable + label + site; `__status__`/`__error__`/unreadable →
  `could not verify`; `site_id` scope ignores the other site's missing token;
  the file tree is byte-identical after every run.
  Size: seconds. Rerun: on `check-domains.ts`, `early-check.ts` or the
  ledger/config surface.
  Condition checks: "without a live purchase log" — the work-set filter is
  the same `sitesNeedingPurchase` minus the log set; a violation that checks
  logged sites fails the skip test because site-1's missing token would halt;
  "writes no site, ledger or config file" — `treeFiles` diffs the whole
  fixture root, so a stray write (index, lock, log) fails; "exits non-zero
  on any" — every problem case asserts the code, so a warning-class leak
  (problem reported but exit 0) fails.
  Red at planning: exit-1 spawn errors and content assertions —
  `check-plan-red-check-domains-2-1794531278038-2896900.log`. Baseline:
  `test:cf-domain-purchase` all pass —
  `check-plan-baseline-cf-domain-1794531253519-2869203.log`.
- C4 — boundary: the `.env.local` and precedence cases of
  `check-domains.test.ts` plus the launch-line doc scan in the same file.
  Observation: real `bun --env-file=…` spawns with the token unset in the
  shell env — token in `.env.local` → exit 0; token in no loaded file →
  exit 1 naming `CF_ACCT_A_API_TOKEN`; earlier file empty value + later file
  value + absent middle file → exit 0 (later wins, missing skipped). The doc
  scan walks every `.claude/**/*.md` line naming one of the six scripts in a
  bun command and demands all three flags (`shutdown.md` exempt by design);
  each script must keep ≥1 documented line.
  Size: seconds. Rerun: on the six launch lines' docs or the script list.
  Condition checks: "with the token unset in the shell" — the spawn env
  deletes every `CF_*` name the test controls (`CLEAN_ENV`), so a shell-leak
  cannot fake presence; "every markdown launch line" — the scan is
  exhaustive over `.claude/`, so an edited-but-missed doc fails, and the
  coverage map catches a doc deleting the line entirely.
  Red at planning: launch lines lack the flags and `check-domains.ts` has no
  doc line — `check-plan-red-check-domains-2-1794531278038-2896900.log`.
- C5 — boundary: the banned-literal, dry-run-route and secret-env-doc cases
  of `check-domains.test.ts`.
  Observation: recursive scan of `.claude/` for the deleted symbols/files
  (literals concatenated per the self-match lesson) is empty;
  `dry-run-availability.md` names `check-domains.ts` and drops
  `purchase_log.dry-run-availability.json`; `quickref.md` drops readiness;
  `form-integration.md` drops the file pointer;
  `secret-env-operator-setup.md` names `CF_<acct8>_API_TOKEN`, `.env.local`
  and Registrar.
  Size: seconds. Rerun: on the deletion list or the named docs.
  Condition checks: "no file under .claude/" — the scan covers every `.ts`,
  `.mjs`, `.md`, `.json`, `.yaml`, `.yml` under `.claude/` including tests,
  so a surviving import or doc reference fails; literals are built by
  concatenation so the test file does not self-match.
  Red at planning: `run-fixtures.ts` + subroutine docs still reference the
  banned names — `check-plan-red-check-domains-2-1794531278038-2896900.log`.

## Notes for review

- Design vs brief: none found; the plan follows the design where it tightens
  the brief (script's halt text, hand-written negative inputs).
- Interpretation calls B may weigh: "Off route" resolved to
  `admin-satellite-network-decommission` (D2); `outputs.log_path` optional on
  `check-domains.ts` (D3) where `purchase-domains.ts` requires it —
  `writeLogFacts` writes only when present; the live-log set counts a file
  by existence, not schema validity (the purchase command owns validity);
  `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` keeps its `HALT_CODES` slot
  because `preflight.md` prose still names it.
- `persistIdempotencyKey` also has no non-test caller but is not in the
  Taken deletion list; it stays, and this note is the review flag.
- Operator blockers: none — `akrogon status early-check` lists no `Missing:`
  env names and the leaf makes no live Registrar call (recorded replies +
  hand-written negatives only, per the design's N2 correction).

## Implementation notes

- 2026-11-13: Collect all assigned-account token misses, then halt the entire check before any Registrar call, as brief C1 ("sends no Registrar call") and design Taken Q2 ("every missing name ... in one halt before any call") require.
