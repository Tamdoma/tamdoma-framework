# Brief 3 (unit U2): the early check at the init boundary

Worktree: `/home/ivan/.akrogon/worktrees/framework/early-check-u2`
Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Plan decision D4: fresh `runInit` runs `checkEarlyDomains` after the
labeled config is validated in memory and before any publish, halting
`EARLY_CHECK_FAILED` with the full problem list; the harness seams
(`InitDeps.earlyCheck`, `INIT_CHECK_FIXTURE`) are already wired in the lane
— this unit owns only `scripts/init.ts`.

## 2. Acceptance criteria

1. `InitDeps` gains an optional `earlyCheck` field with the signature in
   section 4; absent → the production default binds `checkEarlyDomains`.
2. In the fresh path, after `assertValidSatelliteConfig(labeledConfig,
   cli.config)` and before `writeJsonAtomic(cli.config, labeledConfig)`:
   the in-memory `sites` (`SiteLedger[]` view, `domain` from
   `effectiveSiteDomain(config, site.site_id)`, `current_state 'planned'`,
   `status 'planned'`) is built, `earlyCheck({ledger: {network_id:
   networkId, sites}, config: labeledConfig, liveLogSiteIds: new Set()})`
   runs, and a `!ok` result throws
   `new Error('HALT: EARLY_CHECK_FAILED: ' + lines)` where `lines` =
   `earlyCheckProblemLines(result.problems, 'init')` joined. Nothing is
   written before the throw (the write order already follows the call).
3. The existing `const sites` construction later in the function is moved
   up for the check — build the view once and reuse it for the `ledger`
   object; do not construct it twice.
4. `init.ts` imports `checkEarlyDomains`, `earlyCheckProblemLines` and the
   `EarlyCheckInput`/`EarlyCheckResult` types from
   `../../dev-cf-domain-purchase/libraries/early-check` (verify the
   relative path at write time).

## 3. Read-first list

- `scripts/init.ts` lines 55-58 (`InitDeps`), 300-360 (labeled config →
  validation → first write), 357-370 (`const sites`), 380-395 (ledger
  object).
- `../../dev-cf-domain-purchase/libraries/early-check.ts` — landed in the
  previous wave; read its exported signatures verbatim.
- `../../dev-cf-domain-purchase/libraries/purchase-approval.ts` — the
  `PurchaseLedgerView`/`PurchaseConfigView` the check reads
  (`{network_id, sites[]}`; sites carry `site_id`, `current_state`,
  `domain`, `cf_hosting_label?`, `cf_account_id?`).
- `test/init-early-check.test.ts` — the contract; do not edit.
- `test/init-preload.ts` — already mocks `early-check` (`ok`) or
  `cf-transport` (`replies:<path>`) via `INIT_CHECK_FIXTURE`; read it.
- `ponytail.md` in this skill folder.

## 4. Change list

Owned path: `.claude/skills/arch-plan-satellite-network/scripts/init.ts` only.

```ts
export interface InitDeps {
  hosting?: HostingLedger;
  networkKey?: string;
  // The fresh-path domain+token gate; production binds the real check, test
  // harnesses inject a stub or a replies-map binding.
  earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>;
}
```

Call shape (adapt to the landed signatures — if `EarlyCheckInput` differs,
match it; if `checkEarlyDomains` takes `(input, deps)`, the default is
`(input) => checkEarlyDomains(input)`):

```ts
const sites: SiteLedger[] = config.sites.map((site) => { ...existing body... });
const earlyCheck = deps?.earlyCheck ?? ((input: EarlyCheckInput) => checkEarlyDomains(input));
const early = await earlyCheck({ ledger: { network_id: networkId, sites }, config: labeledConfig, liveLogSiteIds: new Set<string>() });
if (!early.ok) throw new Error('HALT: EARLY_CHECK_FAILED: ' + earlyCheckProblemLines(early.problems, 'init').join(' '));
```

Insert after the `INIT_HOSTING_ACCOUNT_COLLISION` post-write check (the
`groupByAccount(resolvedHosting)` loop) and before
`await writeJsonAtomic(cli.config, labeledConfig)`. The `sites` map moves
up from its current position; the `const sites` there is deleted.

One commit.

## 5. Do-not, reasons and exceptions

- Do not edit anything under `test/` — harness seams are already wired in
  the lane (`depsFor` stubs, preload `INIT_CHECK_FIXTURE`, replay stubs).
- Do not move the `writeJsonAtomic(cli.config)` or `networkConfigPath`
  writes earlier, and do not pass `config` (unlabeled) to the check — the
  assignment lives in `labeledConfig`'s pool/labels.
- Do not add retry, a bypass flag, or a warning path: one halt, full list.
- Do not touch `early-check.ts` — if its interface differs from section 4,
  return a mismatch with the landed signatures.
- Reasons restated: the check runs on labeled-config values before any
  publish; interface conflicts come back to A, not into the diff.

## 6. Ordered steps

1. Import block + `InitDeps` field.
2. Move `const sites` construction up before the labeled-config validation
   tail; wire the call and the throw.
3. Run section 7 commands; commit.

Advisory size: 1 file, ~15 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` — all green (stubs already wired).
- `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts` — all green.
- `akrogon run-check --name u2-<label> -- <cmd>` for each kept output.

## 8. Done-when, evidence and report

Done when both test files are green and one commit holds the `init.ts`
diff.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
