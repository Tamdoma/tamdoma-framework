# Brief 1 (unit U1): the early-check library, check-domains.ts entry, and the deleted surface

Worktree: `/home/ivan/.akrogon/worktrees/framework/early-check-u1`
Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement the leaf's check core and its deletions: plan decisions D1, D2, D3,
D7, and this unit's part of D6/D8. `checkEarlyDomains` in
`dev-cf-domain-purchase/libraries/early-check.ts` is the shared check;
`scripts/check-domains.ts` is its thin CLI; `domain-purchase-core.ts` loses
the test-only helpers and gains `EARLY_CHECK_FAILED`; the purchase skill's
docs drop the readiness surface and its launch lines gain the env-file rule.

## 2. Acceptance criteria

1. `checkEarlyDomains` and `earlyCheckProblemLines` exist with the exact
   shapes in section 4, and every behavior rule in section 4 holds.
2. `scripts/check-domains.ts` parses `handoff-v1` JSON, loads ledger/config
   and the live-log set from disk, runs the check, prints verified + problem
   lines, sets `process.exitCode` 0/1, and writes nothing else.
3. `domain-purchase-core.ts` no longer exports `buildOperatorReadinessReport`
   (or its `OperatorReadiness*`/`HostingAccountInput`/`ManualConfirmation*`
   types), `buildSmokeTestGate` (`SmokeTestGate*` types), `AccountSemaphore`,
   `aggregatePreflight` (and `AccountPreflightResult` — verify by grep it has
   no other caller first), `deriveIdempotencyKey`;
   `BrowserCoreAutomation*` types go too; `HALT_CODES` gains
   `'EARLY_CHECK_FAILED'`. `data/operator-readiness.schema.json` and
   `subroutines/prep/check-availability.md` are deleted.
4. `SKILL.md`, `kit/quickref.md`, `subroutines/validation/preflight.md`,
   `subroutines/phases/dry-run-availability.md`, and
   `.claude/skills/_shared/subroutines/validation/form-integration.md` no
   longer reference any deleted name or file (the readiness report, the
   schema, `check-availability`, or a `domain-purchase-core.ts` pointer in
   form-integration); preflight keeps its manual confirmations (payment
   method, default contact, agreement, write permission, privacy).
5. `dry-run-availability.md` runs `scripts/check-domains.ts`, names the
   `inputs` fields the script reads, drops `purchase_log.dry-run-availability.json`,
   and carries a documented `check-domains.ts` launch line with all three
   env flags.
6. Every `bun` launch line of `purchase-domains.ts` in
   `subroutines/phases/per-network.md` and `per-site.md`, and every
   `check-domains.ts` launch line you write, reads
   `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <script> ...`.
7. `persistIdempotencyKey` stays (not on the taken list);
   `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` stays in `HALT_CODES`
   (preflight.md prose still names it).

## 3. Read-first list

- `scripts/purchase-domains.ts` — copy its CLI shape (flag parse, `handoff-v1`
  check, `resolveRepoPathField`, `writeLogFacts`, `import.meta.main`).
- `libraries/purchase-approval.ts` — `sitesNeedingPurchase`,
  `DOMAIN_READY_STATES`, `DOMAIN_READY_STATUSES`, `assignedHostingAccounts`,
  `PurchaseLedgerView`, `PurchaseConfigView`.
- `libraries/domain-purchase-core.ts` — `cfApiRequest`, `FetchLike`,
  `parseDomainCheckDomains`, `ParsedDomainCheckEntry`,
  `assertPlannedDomainRegistrable`, `DomainPurchaseHalt`, `HALT_CODES`, the
  deletion targets (lines ~77-160 types, ~296-440 functions).
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `readSecret`,
  `SecretRead`; `.claude/skills/_shared/libraries/cf-transport/index.ts` —
  `cloudflareTransport`.
- `test/check-domains.test.ts` — the contract this code must satisfy (read
  every assertion; do not edit the file).
- `test/check-preload.ts`, `test/replies-stub.ts` — how the transport is
  stubbed (mock replaces `cloudflareTransport().fetch` in cf-transport).
- `test/fixtures/recorded/domain-check-{available,taken}.json`.
- `ponytail.md` in this skill folder.

## 4. Interfaces and behavior

```ts
// libraries/early-check.ts
export interface EarlyCheckInput {
  ledger: PurchaseLedgerView;
  config: PurchaseConfigView;
  liveLogSiteIds: Set<string>;
  siteId?: string;
}
export interface EarlyCheckProblem {
  kind: 'missing_token' | 'domain_rejected' | 'could_not_verify';
  site_ids: string[];
  account_label?: string;
  env_var?: string;
  domain?: string;
  code?: string;   // DomainPurchaseHalt code, e.g. 'CF_BILLING_CURRENCY_MISMATCH'
  detail: string;  // human-readable reason; rejected names carry the registrable reason
}
export interface VerifiedName { site_ids: string[]; name: string; price: string; currency: string; }
export type EarlyCheckResult =
  | { ok: true; verified: VerifiedName[]; problems: [] }
  | { ok: false; verified: VerifiedName[]; problems: EarlyCheckProblem[] };
export interface EarlyCheckDeps {
  fetcher?: FetchLike;                                        // default cloudflareTransport().fetch
  readToken?: (envVar: string) => SecretRead;                 // default readSecret
  expectedCurrency?: string;                                  // default 'USD'
}
export function checkEarlyDomains(input: EarlyCheckInput, deps?: EarlyCheckDeps): Promise<EarlyCheckResult>;
export function earlyCheckProblemLines(problems: EarlyCheckProblem[], context: 'init' | 'manual'): string[];
```

Behavior (the tests pin every one of these):

- Work set: `sitesNeedingPurchase(ledger, config)` minus sites whose
  `current_state` is in `DOMAIN_READY_STATES` or `domain.status` in
  `DOMAIN_READY_STATUSES`, minus `liveLogSiteIds`; `siteId` narrows it, and a
  `siteId` outside the planned surface throws
  `DomainPurchaseHalt('SATELLITE_SITE_NOT_FOUND', ...)`.
- Step 1 before any call: `assignedHostingAccounts(config, ledger, ids)` →
  group ids by assigned pool entry; per distinct entry read
  `readToken(entry.api_token_env)`. Each miss pushes a `missing_token`
  problem carrying `env_var`, `account_label` (the `cf_hosting_label`), and
  that account's `site_ids`. Accounts with a missing token make no call;
  their sites' names are not reported as domain problems.
- Step 2 per remaining account: POST
  `/accounts/<account_id>/registrar/domain-check` via `cfApiRequest(fetcher,
  token, account_id, endpoint, 'domain-check', {method:'POST', body:
  JSON.stringify({domains: [...]})})`, bodies of at most 20 names, new-mode
  names only (existing-mode sites never enter the call). One `CfApiError`
  result, a thrown error, a `CF_REPLY_UNREADABLE` throw from
  `parseDomainCheckDomains`, or a requested name absent from the parsed list
  yields a `could_not_verify` problem for that name (all names in the call
  for request-level failure) with the name in `detail`/the line. Each parsed
  entry: `assertPlannedDomainRegistrable(site_id, entry, expectedCurrency)` —
  a rejection pushes `domain_rejected` with `code` = the halt's code and
  `detail` including the halt's `context.reason` (so `domain_unavailable`,
  `tier_premium`, `unpriced` surface); success pushes `verified` with the
  entry's name, `entry.pricing.registration_cost` verbatim (string `'11.17'`),
  and `entry.pricing.currency`.
- `earlyCheckProblemLines`: one line per problem naming domain/site(s) and
  detail. `domain_rejected`/`could_not_verify` lines: `context 'init'`
  appends `edit config preferred_name, rerun init`; `context 'manual'`
  appends `no supported rename exists for an existing ledger; the Off route
  (admin-satellite-network-decommission) retires the network`. Any problem
  whose `detail`/`code` derives from `domain_unavailable` also appends
  `switch the site to existing mode if it is yours` in both contexts.
  `missing_token` lines name env var, label, sites and append
  `add the token, rerun`.
- `check-domains.ts <handoff.json>`: read+parse JSON, `$schema === 'handoff-v1'`
  else `HALT: INVALID_HANDOFF` exit 1 (mirror purchase-domains); required
  `inputs.network_config_path`, `inputs.ledger_path`, `inputs.network_root`
  via `resolveRepoPathField`; optional `inputs.site_id`; optional
  `outputs.log_path` → `writeLogFacts` DONE/FAILED (absent → stdout only).
  `liveLogSiteIds` = site_ids from the work set where
  `<network_root>/<site_id>/08-domain/purchase_log.json` exists (existence,
  never parse). Print verified lines `<name> <price> <currency>` plus all
  `earlyCheckProblemLines(problems, 'manual')` (problems to stderr or
  stdout — tests read both), `process.exitCode = result.ok ? 0 : 1`.
  Export `runCheckDomains` for `import.meta.main` wiring.

## 5. Do-not, reasons and exceptions

- Do not edit anything under `test/`: the criterion tests are the contract;
  a red or wrong one is a mismatch returned to A, never fixed in place.
- Do not add retry, zone reads, approval reads, log writes or ledger writes:
  the check is read-only; `cfApiRequest` (no retry variant) is the wire.
- Do not call `cfApiRequestWithRetry`, `sumPriorSpend`, or `purchaseApprovalFor`:
  the check is caps-free and approval-free by design.
- Do not delete `persistIdempotencyKey` or `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE`
  (not on the taken list / still named in prose).
- Do not touch `shutdown.md`, `network-plan.ts`, any `dev-cf-pages-deploy` or
  `arch-plan-satellite-network` file, `secret-env-operator-setup.md`
  (other units own those).
- A planned test red or an interface conflict: return a mismatch with the
  failing output and the smallest correction — do not widen scope.
- Reasons and exceptions restated: read-only check, caps-free, no test edits;
  corrections come back to A as mismatches.

## 6. Ordered steps

1. Write `libraries/early-check.ts` (criterion 1, 4).
2. Write `scripts/check-domains.ts` (criterion 2).
3. Run the script cases + library cases (section 7) — expect the doc-scan
   tests to stay red in this worktree (U3's docs and U1's own doc edits are
   fine; flag anything else).
4. Apply the `domain-purchase-core.ts` deletions + `HALT_CODES` addition
   (criterion 3); grep `.claude/` for each deleted name afterwards.
5. Edit the four docs + delete the two files (criteria 4-6).
6. Re-run section 7 commands; commit the whole unit as one commit.

Advisory size: ~10 files, ~60 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`
  — expect green on all script + library cases; the "markdown launch line"
  and "secret-env-operator-setup" tests may stay red here (wave-1 sibling
  owns them) — report which stayed red.
- `bun run test:cf-domain-purchase:unit` — must stay green.
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — must
  stay green after deletions.
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs` — green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts`
  — library-level red expected here is fine ONLY where it waits on init.ts
  (this is another unit's file; do not touch it). Report what stays red.
- `akrogon run-check --name u1-<label> -- <cmd>` for each kept output.

## 8. Done-when, evidence and report

Done when the script+library cases of `check-domains.test.ts` pass, the unit
commands of section 7 are green or their red is the named wave-1 exceptions,
all banned names are absent outside `test/`, and one commit holds the unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
