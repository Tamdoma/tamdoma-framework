# Brief 1: the domain-ready command (unit U1)

## 1. Goal

Build `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts`. It takes every planned satellite site that is purchased (new mode) or adoptable (existing mode) but not ready to `current_state: domain_ready`. Plan decisions D1, D3-D9 and D11 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/domain-ready-command/domain-ready-command/plan.md` are binding. Read that file's `## Decisions` and `## Criteria → observation` first.

## 2. Acceptance criteria

The planned tests are already committed. Make them pass without editing them:

1. `test/domain-ready.test.ts`: all 9 cases green (criteria C1-C5).
2. `test/purchase-domains.test.ts` and `test/check-domains.test.ts` keep every test green except the two that depend on U2's docs: `C6: route texts …` and `every markdown launch line of the seven token readers …`. Those two stay red in your worktree and are not yours.
3. `bun run skills:typecheck` and `bun run hooks:typecheck` are clean for the files you touch.
4. Each deliberate break in plan.md is run once after the tests are green and then reverted. Run them for C1(a), C1(b), C2, C3, C4(a), C4(b), C4(c), C5(a), C5(b) and C5(c). Paste the failing test name and the first assertion line for each into your report.

## 3. Read first

- `scripts/purchase-domains.ts`. It is the pattern to copy: handoff parse :540-555, config/ledger load and legacy check :256-269, lock :321-341, site loop with `SiteOutcome` and `NETWORK_INCOMPLETE` :343-526, CLI with `writeLogFacts` :557-597.
- `libraries/domain-purchase-core.ts`: `adoptExistingZone`, `buildAdoptionPurchaseLog`, `validateTerminalPurchaseLog`, `readLivePurchaseLog`, `writeLivePurchaseLog`, `acquirePurchaseLock`/`releasePurchaseLock`, `rebuildPurchaseIndex`, `DomainPurchaseHalt`, `SiteOutcome`, `ResolveNs`, `resolveNsDefault`.
- `libraries/purchase-approval.ts`: `DOMAIN_READY_STATES`, `sitesNeedingPurchase`, `assignedHostingAccounts`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `writeSiteState` :422, `writeSiteDomain` :443, `updateNetworkLedger`. Also `lib/site-state.ts` `canTransitionSiteState`.
- `test/domain-ready.test.ts`: the contract.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

Owned paths: `scripts/domain-ready.ts` (new), `satellite-ledger.ts` (D5 split only), `package.json` (one script line). Nothing must land first. There is no shared test resource. The worktree was created at `0b5ee44b1`.

- **satellite-ledger.ts:**
  - Move the bodies into `export async function writeSiteStateAt(ledgerPath: string, siteId: string, state: SiteState, nowIso = new Date().toISOString())` and `writeSiteDomainAt(ledgerPath, siteId, domain: SiteDomainRecord, nowIso)`.
  - `writeSiteState(networkId, …)` and `writeSiteDomain(networkId, …)` keep their signatures and call the `At` versions with `networkLedgerPath(networkId)`.
  - The illegal-transition message uses `ledger.network_id` where it used `networkId`. Keep the message's form.
- **domain-ready.ts:**
  - Exports `runDomainReady(options: { configPath: string; ledgerPath: string; networkRoot: string; siteId?: string; fetcher?: FetchLike; resolveToken?: (account: CfHostingPoolEntry) => Promise<string>; resolveNs?: ResolveNs; now?: () => string }): Promise<{ ok: true; site_outcomes: SiteOutcome[] }>`.
  - It throws `DomainPurchaseHalt('NETWORK_INCOMPLETE', …)` with `site_outcomes` set when any site failed. The message names each `site_id: CODE`, the same form as purchase-domains.ts:516-525.
  - Defaults: `cloudflareTransport().fetch as unknown as FetchLike`, `resolveSecret(account.api_token_env)` and `resolveNsDefault`.
  - CLI: `import.meta.main` with the same handoff parse and `writeLogFacts` DONE/FAILED as purchase-domains.ts. The summary text names domain-ready.
- **Per-site order (D4):**
  1. `current_state` is in `DOMAIN_READY_STATES`: outcome done, no read, no call.
  2. `canTransitionSiteState(current_state, 'domain_ready')` is false: site-scoped `SATELLITE_ILLEGAL_SITE_TRANSITION`.
  3. `readLivePurchaseLog`. A log whose `domain` differs from `site.domain.name`, or an existing-mode log carrying `approval`, gives site-scoped `PURCHASE_LOG_OCCUPIED`.
  4. New mode:
     - log `domain_ready`: state write only.
     - log `registered` or `zone_ready`:
       - Account = the pool entry whose `account_id === log.cf_assigned_hosting_account_id`. If none, `PURCHASE_ACCOUNT_UNASSIGNED`.
       - Get the token, then `adoptExistingZone(fetcher, token, account_id, domain, resolveNs)`. Throw its error when not ok.
       - Terminal log = `{...log, status: 'domain_ready', zone: {branch: 'explicit', id: zone.id, name_servers: zone.name_servers}, propagation_check: propagation, phase_log: [...log.phase_log, {phase: 'domain-ready', status: 'completed', timestamp: now()}]}`.
       - Check it with `validateTerminalPurchaseLog`, write it with `writeLivePurchaseLog`, then do the state write.
     - no log: `PURCHASE_LOG_MISSING`, with a message telling the operator to run scripts/purchase-domains.ts first.
     - `failed`: `CF_REGISTRATION_REJECTED`.
     - `planned`, `approved` or `registering`: `CF_REGISTRATION_PENDING`.
  5. Existing mode:
     - Account = `assignedHostingAccounts(config, ledger, needing ids).get(site_id)`, computed lazily as in purchase-domains.
     - `adoptExistingZone`, then `buildAdoptionPurchaseLog` with `purchase_run_id: 'domain-ready-<base36 time>-<4 random bytes hex>'` and `phase_log: [{phase: 'domain-ready', status: 'completed', timestamp: now()}]`.
     - Validate and write the log, then `writeSiteDomainAt(ledgerPath, id, {mode: 'existing', name, status: 'configured'}, now())`, then the state write.
  6. The state write is `writeSiteStateAt(ledgerPath, id, 'domain_ready', now())`.
- **After the loop**, in `finally` after a successful lock acquire: `releasePurchaseLock`, then `rebuildPurchaseIndex(networkRoot, ledger.network_id, all ledger site ids, <networkRoot>/09-network/purchase-index.json)`.
- **Then validate (D6)** every site that reached its writes this run:
  - the log re-read passes `validateTerminalPurchaseLog` with status `domain_ready`,
  - the ledger row is `current_state: domain_ready` and `domain.status` is `purchased` (new) or `configured` (existing),
  - the index has its row with `domain_ready`.

  A failure turns that site's outcome into failed `POST_PURCHASE_VALIDATION_FAILED`.
- **Run-scoped before the loop (D7):** legacy contract (copy :261-269), config validation, `SATELLITE_SITE_NOT_FOUND` for an empty scoped work set, and `PURCHASE_LOCK_HELD`. `acquirePurchaseLock` is called outside the `try` so a refused run never deletes the holder's lock (D8).
- **package.json:** append ` ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` to the `test:cf-domain-purchase:unit` command.

## 5. Do-not, reasons and exceptions

- Do not edit `purchase-domains.ts`. The design keeps its behavior and stop point.
- Do not edit `domain-purchase-core.ts` unless a helper is missing. Return a mismatch first.
- Make no POST/PUT/PATCH/DELETE and no Registrar call. Hard limit: no live mutating call.
- Do not create zones or poll. Design 2a and 3a.
- Write and edit no test. A planned test that is wrong, or red once your code is correct, is a mismatch returned to A with evidence.
- Do not touch docs (`*.md`). Unit U2 owns them.
- Never run any `git stash` subcommand, because all worktrees share one stash. Set work aside with a WIP commit. Before returning, run `git reset --soft 0b5ee44b1` and make one commit for the unit.
- Do not stop processes by pattern (`pkill -f`, `killall`).

Reasons and exceptions: the scope and interfaces are locked by plan.md. The exception is a revised brief from A after your mismatch return.

## 6. Ordered steps

1. Split the satellite-ledger.ts writers. Run `bun run skills:typecheck`.
2. Write domain-ready.ts: options/defaults, then the loop, then the CLI. This covers criterion 1.
3. Make the package.json line change.
4. Run the targeted tests until green, then run the deliberate breaks one at a time and revert each (criterion 4).
5. Run the typechecks and commit one commit: `feat(domain-ready-command): domain-ready command finishes purchased and adoptable sites`. No co-author line.

Advisory size: 3 files, under 25 turns.

## 7. Commands

Run from your worktree. Install first with `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u1-domain-ready -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`
- `akrogon run-check --name u1-purchase-unit -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` (only the two doc tests may be red)
- `akrogon run-check --name u1-typecheck -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and one commit is made. Cite every `check <label>: <exit> <path>` line. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with the deliberate-break table>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
