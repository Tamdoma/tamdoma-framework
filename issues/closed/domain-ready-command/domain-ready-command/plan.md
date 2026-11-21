# Plan: domain-ready-command

Slot A, plan.synthesis, 2026-11-20. Worktree `/home/ivan/.akrogon/worktrees/framework/domain-ready-command`, base `23039a695`.

## Read first

- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (handoff parse :540-555, lock :321-341, site loop and `NETWORK_INCOMPLETE` :343-526, CLI log facts :557-597). The new command copies this shape.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`adoptExistingZone` :426-465, `buildAdoptionPurchaseLog` :467, `validateTerminalPurchaseLog` :540, `writeTerminalPurchaseState` :549, `readLivePurchaseLog`/`writeLivePurchaseLog` :708-729, lock :789-806, `rebuildPurchaseIndex` :817).
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`DOMAIN_READY_STATES`, `sitesNeedingPurchase`, `assignedHostingAccounts`).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`updateNetworkLedger` :307, `writeSiteState` :422, `writeSiteDomain` :443) and `.claude/workspaces/seo/satellite-network/lib/site-state.ts`.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`, `phases/per-site.md`, `prep/adopt-existing-zone.md`, `connectors/cf-zone-resolve.md`, `validation/verify-activation.md`, `validation/post-purchase.md`, `SKILL.md`.
- Tests: `test/purchase-domains.test.ts` (fixture network builder, F11 managed-CLI pattern), `test/check-domains.test.ts` (env-file launch list), `test/fixtures/recorded/README.md`.
- Grounding: `docs/reference-index.md` → `.claude/skills/AREA.md`. `learnings/LESSONS.md` has no lesson on this route. Line 109 (a record written under one condition and demanded under a wider one) is close: here the route demands `domain_ready` for every planned site, and this command is the one producer.

## Decisions

- **D1 Name and entry.** `scripts/domain-ready.ts` exports `runDomainReady(options): Promise<{ ok: true; site_outcomes: SiteOutcome[] }>` and has a CLI `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts <handoff.json>`. It takes the same handoff as purchase-domains.ts (`network_config_path`, `ledger_path`, `network_root`, optional `site_id`, `outputs.log_path`) and writes log facts DONE or FAILED with `site_outcomes`, the same way as purchase-domains.ts:571-595. Options: `configPath, ledgerPath, networkRoot, siteId?, fetcher?, resolveToken?, resolveNs?, now?`. The defaults are the skill transport, `resolveSecret(api_token_env)` and `resolveNsDefault`. `parseHandoff` is copied by shape. Exporting it from purchase-domains.ts would change that file, which the design excludes.
- **D2 Open for the plan: which command owns the route's log.** The dispatched handoff's `outputs.log_path` belongs to domain-ready.ts. per-network.md and per-site.md tell the route to launch purchase-domains.ts with its own handoff whose `log_path` is a separate file beside the route log (`<route log stem>.purchase.md`). The route is complete only when domain-ready.ts's log reads DONE. purchase-domains.ts code is unchanged.
- **D3 Work set.** `sitesNeedingPurchase(ledger, config)`, narrowed by `site_id` (`SATELLITE_SITE_NOT_FOUND` when the scope is empty, as purchase-domains does). The legacy-contract check and config validation are copied from purchase-domains.ts:256-269. No approval is read because this command never spends.
- **D4 Order per site.** For each site:
  1. `current_state` is in `DOMAIN_READY_STATES`: outcome done, no read, no call.
  2. `canTransitionSiteState(current_state, 'domain_ready')` is false: site-scoped `SATELLITE_ILLEGAL_SITE_TRANSITION`. This happens before the log read and the lookup.
  3. Read the live log. A log naming another domain, or an existing-mode log that carries `approval`, is site-scoped `PURCHASE_LOG_OCCUPIED`. Overwriting it would drop counted spend, which breaks `sumPriorSpend`.
  4. New mode:
     - log `domain_ready`: ledger state write only.
     - log `registered` or `zone_ready`: lookup, active check and NS check through `adoptExistingZone` on the log's `cf_assigned_hosting_account_id`, with the token from that pool entry. Then the terminal log `{...log, status: 'domain_ready', zone: {branch: 'explicit', id, name_servers}, propagation_check, phase_log: [...log.phase_log, {phase: 'domain-ready', status: 'completed', timestamp: now()}]}`, which keeps `approval`, `registration_response` and `_purchase_run_id`. Then the state write.
     - no log: site-scoped `PURCHASE_LOG_MISSING`, step "run scripts/purchase-domains.ts first".
     - `failed`: `CF_REGISTRATION_REJECTED`.
     - `planned`, `approved` or `registering`: `CF_REGISTRATION_PENDING`, step "run scripts/purchase-domains.ts".
  5. Existing mode: `adoptExistingZone` on the assigned account (`assignedHostingAccounts`), then `buildAdoptionPurchaseLog` with run id `domain-ready-<base36>-<hex>`, then the domain write `{mode: 'existing', name, status: 'configured'}`, then the state write.
- **D5 Writes.** The terminal log is checked by `validateTerminalPurchaseLog` and written by `writeLivePurchaseLog`. `writeTerminalPurchaseState` is not used because it writes the index from its caller's array. The index is rebuilt by `rebuildPurchaseIndex` over every ledger site id after the loop, inside `finally`, as purchase-domains.ts:513 does. Ledger writes go to the handoff's `ledger_path`. To do that, split the two satellite-ledger.ts writers into path-taking bodies, `writeSiteStateAt(ledgerPath, siteId, state, nowIso)` and `writeSiteDomainAt(ledgerPath, siteId, domain, nowIso)`. `writeSiteState` and `writeSiteDomain` keep their signatures and call them with `networkLedgerPath(networkId)`. One copy of the transition rule stays, and the command cannot write a ledger other than the one it read. Design note for review: the design names `writeSiteDomain`. Its body is the one used, only reached by path.
- **D6 Validation (post-purchase).** After the index rebuild, every site that reached its writes in this run is checked:
  - its log re-read passes `validateTerminalPurchaseLog` with `status: domain_ready`,
  - its ledger row reads `current_state: domain_ready` and `domain.status` `purchased` (new mode) or `configured` (existing),
  - the index holds its row with `domain_ready`.

  A failure is site-scoped `POST_PURCHASE_VALIDATION_FAILED`.
- **D7 Outcomes.** Every per-site halt is site-scoped. The run ends `NETWORK_INCOMPLETE` naming each failed site and code, with `site_outcomes` on the halt, matching the message form of purchase-domains.ts:516-525. Run-scoped halts are only those before the loop: `PURCHASE_LEGACY_CONTRACT`, `INVALID_HANDOFF`, `SATELLITE_SITE_NOT_FOUND` and `PURCHASE_LOCK_HELD`. `PURCHASE_LOG_INVALID` from the final index rebuild also stops the run, as in purchase-domains.
- **D8 Lock.** `acquirePurchaseLock(join(dirname(ledgerPath), 'purchase-domains.lock'))` runs after the config and ledger reads and before the loop. Release and index rebuild sit in `finally` after a successful acquire. A held lock throws before any fetch, NS read or write.
- **D9 Outside calls.** The only outside calls are `GET /zones?account.id&name` (inside `adoptExistingZone`) and `resolveNs`. One lookup and one NS read per site per run, with no poll. There is no POST, PUT, PATCH or DELETE, and no Registrar call.
- **D10 Zone branch.** A looked-up zone records `explicit`. cf-zone-resolve.md redefines `explicit` as lookup with no creation and keeps `auto` (registration reply's zone, gated by `auto_zone_branch`, currently `blocked_pending_smoke_test`). domain-ready.ts does not read `auto_zone_branch` and implements only the lookup. **Open limitation:** if `auto_zone_branch` is ever enabled, `auto` still has no implementation, and the doc says so.
- **D11 Proof runner.** `checks.cheap` (`framework:verify:cheap`) does not run the skill's tests. `test:cf-domain-purchase:unit` runs inside `framework:verify:core` (via a `framework:verify:rest-*` group). The brief says "in the destination's `checks`". The real runner is `bun run test:cf-domain-purchase:unit`. Note for review: the design wins, and the proof commands below use that runner. U1 adds `test/domain-ready.test.ts` to that package.json script so the full suite runs it.
- **D12 Prose pin form.** The updated pin checks only what runs literally:
  - per-network.md names `scripts/purchase-domains.ts`, then `scripts/domain-ready.ts`, `DONE` and `current_state`;
  - the other five docs and SKILL.md name `scripts/domain-ready.ts`;
  - cf-zone-resolve.md has no word `create`/`creates`;
  - post-purchase.md names `configured`;
  - verify-activation.md names `null`.

  The rerun loop, "one check per run" and the meaning of each text are judged by B reading the docs, not by more string checks.

## Units and waves

| Unit | Owns | Shared test resource | Needs |
|---|---|---|---|
| U1 command | `scripts/domain-ready.ts`, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (D5 split only), `package.json` (`test:cf-domain-purchase:unit` gains the new file) | none (tmp fixture networks) | tests commit |
| U2 docs | `subroutines/phases/per-network.md`, `phases/per-site.md`, `prep/adopt-existing-zone.md`, `connectors/cf-zone-resolve.md`, `validation/verify-activation.md`, `validation/post-purchase.md`, `SKILL.md` | none | tests commit |

Wave 1: U1 and U2. Their paths are disjoint and neither depends on the other. The run is not serial-solo.

U2 content:
- per-network.md: replace "Route order per newly registered site" with the D2 two-launch order and a launch line carrying the three `--env-file` flags. List what domain-ready.ts does: D4, one check per run, a pending site halts with its code, then rerun until the log reads DONE, and no zone creation.
- per-site.md: the same, scoped by `site_id`.
- adopt-existing-zone.md: name domain-ready.ts as the runner of adoption, and drop the hand CLI steps and `writeTerminalPurchaseState`.
- cf-zone-resolve.md: `explicit` = lookup by domain-ready.ts with no creation; keep the `auto` line plus the D10 limitation.
- verify-activation.md: one OS-resolver read per run, TTLs recorded `null`, no poll, rerun on mismatch.
- post-purchase.md: `purchased` for new mode, `configured` for existing mode; run inside domain-ready.ts.
- SKILL.md: route catalog rows for cf-zone-resolve, verify-activation and post-purchase name domain-ready.ts, and the description drops "or create".

Docs affected (one line each):
- per-network.md, per-site.md, adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md, post-purchase.md and SKILL.md: as above.
- kit/quickref.md: no change. It names no route steps.
- test/fixtures/recorded/README.md: new row, done in the tests commit.
- No human doc outside the skill is affected.

## Criteria → observation

All new tests are in `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`. The boundary is `runDomainReady`, plus the managed CLI for the log outcome. The proof command for C1-C5 is `akrogon run-check --name domain-ready -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`, and after U1 also `bun run test:cf-domain-purchase:unit`. Size: seconds. Rerun trigger: any change to domain-ready.ts, domain-purchase-core.ts, purchase-approval.ts, satellite-ledger.ts or site-state.ts. Outside stage: the zones reply is the recording `test/fixtures/recorded/zones-active.json` (proof P2, 2026-11-20). Re-record only on a Cloudflare zones envelope change, by the operator's read-only P2 command. Its consumer is `adoptExistingZone`'s `parseZonesList`, replayed by every C1-C5 case. No model stage is involved.

**C1.** Tests: `C1: a registered new-mode site ends domain_ready through the recorded zones reply` and `C1: a zone_ready new-mode site …`.
- Before: the log is `registered`/`zone_ready` with `approval` and attempts, the ledger state is `approved`/`audited`, and there is no index.
- After: the log is `domain_ready` with `zone.branch: explicit`, the recorded zone id and NS, `approval` and attempts equal to the input, null TTLs and schema-valid. The ledger is `domain_ready`/`purchased`. The index has rows for site-1 and the skipped ready site-2.
- Catches: dropped spend record, index cut to the work set, wrong branch, ready site looked up.
- Conditions:
  - (a) `approval` and attempts are kept. Decision D4 spreads the live log. The case compares against the input values. Deliberate break: build the log without `...log`.
  - (b) The index holds every site. D5 rebuilds over all ledger ids. Case: site-2 is skipped but its row is present. Break: rebuild over the work set only.

**C2.** Test: `C2: a domain_ready log with an unready state gets only the ledger write and validation`.
- Before: log `domain_ready`, state `approved`.
- After: log bytes unchanged, zero fetch calls, zero NS reads, state `domain_ready`, index row present.
- Catches: repeated lookup or log rewrite.
- Condition: no outside call. D4 branches on log status before any lookup. Break: route `domain_ready` logs through the lookup branch.

**C3.** Test: `C3: an existing-mode site with an active delegated zone is adopted`.
- After: lookup on the assigned account `acct-a`, adoption log `domain_ready` with branch `adopted` and schema-valid, ledger domain `{existing, name, configured}` and `domain_ready`.
- Catches: existing mode written `purchased` (purchase-domains.ts:380-381 does that today), no adoption.
- Condition: the domain write lands. Break: skip the domain write, and the status stays `planned`.

**C4.** Tests: `C4: absent, inactive and undelegated zones halt their site unchanged while the others finish`, `C4: a new-mode site not yet registered counts toward NETWORK_INCOMPLETE with no lookup` and `C4: the managed CLI log reads FAILED while a site is pending and DONE once every site is ready`.
- After the first run: sites 1-3 keep identical log bytes and state `approved`, with codes NOT_FOUND, NOT_ACTIVE and DELEGATION_MISMATCH. Site-4 finishes. The run throws `NETWORK_INCOMPLETE` naming sites 1-3.
- After the rerun: lookups only for sites 1-3 and none for ready site-4, and all four are `domain_ready`.
- CLI: exit 1 with FAILED, then exit 0 with DONE.
- Catches: a partial write before the halt, the halt stopping other sites, re-lookup of ready sites, an unpurchased site hidden as done, the route reading DONE while a site is unready.
- Conditions:
  - (a) Nothing is written between lookup and halt. D4 writes only after `adoptExistingZone` returns ok. Break: write the log before the check.
  - (b) Ready sites are not called on rerun. D4 step 1 skips them. Break: remove the skip.
  - (c) The other sites continue. D7 makes the halts site-scoped. Break: rethrow the first site halt.

**C5.** Tests: `C5: a held purchase lock refuses before any outside call and changes nothing` and `C5: a site whose state cannot reach domain_ready is refused before its lookup while the others finish`.
- The lock case: zero fetch calls and NS reads, log and ledger bytes unchanged, and the lock file still present (not removed by the refused run).
- The transition case: `building` (new) and `built` (existing) are refused, no lookup for either, no log written for the existing site, states unchanged. Site-2 finishes with `NETWORK_INCOMPLETE`.
- GET-only is checked in every stub: `onlyGets` and a 405 on any other method.
- Catches: a lookup or write under someone else's lock, a lock release by a refused run, an illegal-state site touched, any mutating call.
- Conditions:
  - (a) The lock is taken before any call. D8. Break: acquire after the loop starts.
  - (b) The transition is checked before the lookup. D4 step 2. Break: move the check after `adoptExistingZone`. The lookup call for site-1 then appears.
  - (c) The refused run keeps the lock. D8 has the acquire outside `try`. Break: put the acquire inside the `try`, and `finally` deletes the holder's lock.

**C6.** Proof command: `akrogon run-check --name c6 -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` (both are inside `bun run test:cf-domain-purchase:unit`).
- Tests: `C6: route texts and blueprint name scripts/purchase-domains.ts then scripts/domain-ready.ts` (D12) and `every markdown launch line of the seven token readers carries the env-file launch rule` (domain-ready.ts added).
- Catches: docs not naming the command, zone creation left in the text, a launch line without env files.
- Not proven by a string check: the meaning of the rerun loop and of "complete only on DONE". B reads the docs for these.

Freshness traced: the ledger is read once at the start for the work set. Every write goes through `updateNetworkLedger`, which re-reads under the ledger lock. `writeSiteStateAt` re-checks the transition inside the lock. `purchase-domains.lock` keeps purchase-domains.ts from writing logs during the run. No value goes stale between the D4 check and the write that a test could reach.

## Red at planning

- `check c1-c5-domain-ready-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-ready-command/domain-ready-command/implementation/check-c1-c5-domain-ready-red-1795172980226-3363307.log`: `Cannot find module '../scripts/domain-ready'`, 0 pass, 1 fail. All C1-C5 cases are red because the command is absent. An earlier run, `check-c1-c5-domain-ready-red-1795172974867-3357097.log`, was red for missing dependencies (`js-yaml`) before `bun install` in the worktree. It is not evidence.
- `check c6-pins-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-ready-command/domain-ready-command/implementation/check-c6-pins-red-1795172985076-3367221.log`: 57 pass, 2 fail. The prose pin fails because per-network.md does not name domain-ready.ts. The env-file test fails with `uncovered: dev-cf-domain-purchase/scripts/domain-ready.ts`.
- **Deviation from the skill's condition-red rule:** the deliberate-break reds listed per condition above cannot be shown at planning, because no decision code exists at base for a temporary edit to break. U1 runs each listed break once after the command is green, records the red output beside the condition in `implementation/report.md`, then discards it.

## Credentials and grants

`akrogon status domain-ready-command` prints no `Missing:` lines. The tests need no credential: tokens come from `resolveToken`, and the CLI case uses fake `CF_A_TOKEN`. `grants: []`. There is no paid or live launch in this leaf. Hard limit: no live Cloudflare call. The only live proofs (P1, P2) were run earlier by the operator and are recorded in `readiness.yaml`.

## Limitations kept

- The D10 `auto` branch has no implementation.
- DoH TTL collection is excluded, so TTLs are null.
- No poll bound. A pending zone needs an operator rerun.
- `test:e2e:satellite-update-replay` drives the per-network route by model and is not rerun here (paid). Its next run reads the new route text.
- Existing networks with purchase-domains logs at `domain_ready` and existing-mode ledgers already written `purchased` by purchase-domains.ts:380-381 are not migrated (signpost 6a). This command writes `configured` only when it adopts.

## Implementation notes

- 2026-11-20. Enclose the readiness snapshot, purchase-index rebuild and post-purchase validation in the purchase lock as required by the design's full-run lock and C4's ready-site skip.
- 2026-11-20. Check D6's purchased-ledger prerequisite before advancing a new-mode site so a failed validation cannot leave a site that C6 reports as ready on rerun.
- 2026-11-20. Route existing-only adoption directly to the finishing command as required by the brief's existing-mode adoption outcome. Launch purchase-domains.ts first for new-mode purchase or reconciliation work.
