# Plan: frozen-assignment

Debate off (`debate: "no"`); synthesis direct from brief + locked design.

## Decisions

- D1: Assignment runs only on the fresh-ledger path, inside `runInit` after input validation, binding check and `assertControlRoot`, and only after `existsSync(ledgerPath)` returns false. Sequence: resolve labels → build candidate config → validate candidate → atomic publish to `--config` path → `configHash = sha256(stableJsonForHash(candidate))` → existing sites/ledger/seeds flow unchanged. The existing-ledger branch keeps hashing the parsed input bytes exactly as today.
- D2: Label resolution walks `config.sites` in config order. A site's explicit `per_site_overrides[].overrides.cf_hosting_label` resolves first through `infrastructure.cf_hosting_pool`; its `account_id` is reserved. Each unlabeled site then takes the first pool entry (pool order) whose `account_id` is unreserved. The label merges into the site's existing override object — same array element, other `overrides` fields untouched — or creates `{site_id, overrides: {cf_hosting_label}}` appended in site order. `per_site_overrides` entries for ids outside `config.sites` are ignored.
- D3: Candidate validation re-runs `assertValidSatelliteConfig` on the candidate, then checks: every site carries a resolved label, and resolved `account_id`s are pairwise distinct across sites.
- D4: Halt codes (answers the design's open question). All non-blocking-free, thrown before any write, message names sites, labels, account IDs, never token values:
  - `INIT_HOSTING_POOL_EXHAUSTED` — pool's distinct `account_id` count < site count, or assignment leaves a site without a label (same failure: not enough distinct accounts).
  - `INIT_HOSTING_ACCOUNT_COLLISION` — two sites resolve to one `account_id`, including under two different labels.
  - `INVALID_HOSTING_LABEL` — an override names a `cf_hosting_label` absent from the pool; same code `pick-hosting-account` already halts for a stale label.
- D5: Fresh-path config publish reuses `writeJsonAtomic` (temp file + rename beside the config path). Hash is taken of the validated in-memory candidate, not re-read from disk — `stableJsonForHash` is deterministic so the values are equal.
- D6: Existing-ledger diagnostic lives inside the `existsSync(ledgerPath)` branch after the `CONFIG_HASH_MISMATCH` check, before the terminal/cycle checks, so it prints on both the no-op return and the `NO_UPDATE_TARGET` halt. For each ledger site, account = pool `account_id` of `site.cf_hosting_label` when it resolves, else `site.cf_account_id`. Sites with neither are skipped. For every `account_id` shared by ≥2 sites: `process.stderr.write('INIT_HOSTING_SHARING: account <account_id>: <site_id,...>' + '\n')`. Nothing else goes to stdout; the existing `return ledgerPath` / stdout print is untouched.
- D7: No ledger-site label write. `SiteLedger` already carries optional `cf_hosting_label`/`cf_account_id`; picker precedence is ledger label → config override → round robin, so the config-override labels alone produce the frozen account. Criterion 2 proves this for both consumers.
- D8: Tests live in `.claude/skills/arch-plan-satellite-network/test/init.test.ts` (the brief's named file), extending the existing fixture helpers. Existing assertions comparing `config_hash`/`input_hash`/`seeds.seed` to `defaultConfigHash` are updated to hash the post-init written config, which is the same assertion at the new boundary.

## Read-first paths

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — the file under change; `runInit` lines ~95-186.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `SiteLedger` (57-58), `SatelliteHostingPoolEntry` (83-88), `SatelliteNetworkConfig.per_site_overrides` (118-135), `assertValidSatelliteConfig` (263).
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `cf_hosting_pool` (460-498), `per_site_overrides.overrides.cf_hosting_label` (1146-1149).
- `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts` (31-52) — label precedence; no change.
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (87-112) — `assignedHostingAccounts`; no change.
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` — fixture helpers `testConfig`, `existingLedger`, `writeJson`, `haltMessage`, `resetRoots`.
- `.claude/hooks/tests/harness/satellite-config-fixture.ts` — fixture pool has 2 accounts; tests needing more entries mutate `config.infrastructure.cf_hosting_pool`.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` Route init (~line 68) and `.claude/workspaces/seo/satellite-network/runbook.md` Prerequisites (~line 13) — doc surfaces; runbook has no dedicated pool section, the freeze sentence goes on the network-config prerequisite bullet.
- `learnings/LESSONS.md` — no lesson changes the approach; 2026-09-29 (integration deferred) supports criterion 2's cross-surface proof in this leaf.

## Interfaces

- Read: `SatelliteNetworkConfig.infrastructure.cf_hosting_pool[].{cf_hosting_label,account_id}`, `per_site_overrides[].overrides.cf_hosting_label`, `NetworkLedger.sites[].{cf_hosting_label,cf_account_id}`.
- Write: same `per_site_overrides` shape (schema fields only); stderr line `INIT_HOSTING_SHARING: account <id>: <sites>`; `runInit` signature, stdout contract and ledger shape unchanged.
- Consumers: `pickHostingAccount` and `assignedHostingAccounts` — unchanged, verified by criterion 2.

## Checklist (waves)

### Wave 1

- U1 — `scripts/init.ts`: fresh-ledger label assignment + candidate validation + atomic config publish + post-write hashing (D1-D5); existing-ledger `INIT_HOSTING_SHARING` diagnostic (D6). Owns `.claude/skills/arch-plan-satellite-network/scripts/init.ts`. Uses shared test resource: `init.test.ts` fixtures (read-only). Lands first: none.
- U2 — docs: SKILL.md Route init gains the freeze sentence ("on a fresh ledger init writes one distinct `cf_hosting_label` per site from `cf_hosting_pool`, distinct by `account_id`, before hashing; exhausted pools, account collisions and stale labels halt with no write"); runbook Prerequisites network-config bullet gains the same freeze statement. Owns `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`. Shared test resource: none. Lands first: none.

Docs describe locked behavior, so U1/U2 are independent and share wave 1.

## Criterion → observation map

- C1 (fresh freeze + idempotent rerun): boundary `runInit` + config file. Before: config without labels, no ledger. After: written config carries one label per site on distinct accounts, `config_hash` = hash of written bytes; second run changes zero bytes. Catches: assignment skipped, collision-prone picks, hash-before-write. Command: `akrogon run-check --name 'init.test.ts' -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` (new tests T1, T2). Size: seconds. Rerun: any init.ts or schema change.
- C2 (consumers see frozen account): boundary `pickHostingAccount` and `assignedHostingAccounts` against the emitted config + ledger pair. After: each site's picked `account_id` equals the account its written label resolves to. Catches: override shape wrong for the picker's precedence. Command: same run-check (new test T3). Size: seconds. Rerun: picker or override-shape change.
- C3 (fresh-path halts write nothing): boundary `runInit` thrown code + file bytes. Before: byte snapshot of input config. After: identical bytes, no ledger, no seeds; codes `INIT_HOSTING_POOL_EXHAUSTED`, `INIT_HOSTING_ACCOUNT_COLLISION`, `INVALID_HOSTING_LABEL`. Catches: partial writes, wrong precedence. Command: same run-check (tests T4-T6). Size: seconds. Rerun: assignment or halt change.
- C4 (existing network untouched, diagnostic only): boundary CLI stdout/stderr + file bytes. After: config and ledger bytes unchanged, seeds absent, stdout is only the ledger path, stderr names the sharing groups. Catches: accidental write on existing path, stdout pollution. Command: same run-check (test T7) plus `akrogon run-check --name 'test:cf-pages-deploy' -- bun run test:cf-pages-deploy` for the ten-site picker test (`pick-hosting-account.test.ts:52-75`). Size: seconds / minutes. Rerun: existing-ledger branch or picker change.
- C5 (suites pass): `akrogon run-check --name 'test:satellite-network-plan' -- bun run test:satellite-network-plan`, `test:cf-pages-deploy`, `test:cf-domain-purchase`. Size: minutes. Rerun: any owned-path change.
- C6 (deliberate breaks): mutation verification during implement — remove the distinct-account check → T4-T6 red; move hashing before label write → T1 red. Same run-checks. Rerun: implement-phase only.

## Planned tests (this pass)

In `init.test.ts`:

- T1 `fresh init freezes one distinct label per site before hashing`: 3 sites, 4-account pool → written `per_site_overrides` labels resolve to 3 distinct `account_id`s; `config_hash`/`seeds.seed`/`input_hash` equal hash of the written file; second `runInit` leaves ledger, seeds and config bytes identical.
- T2 `explicit label is kept and unlabeled sites take unreserved accounts`: sites [site-1, site-2], pool [A,B], explicit site-2→A plus a domain override on site-2 → site-1→B, site-2 keeps A and its domain override.
- T3 `picker and purchase resolver return the frozen account per site`: reads back the T1 pair; `pickHostingAccount(config, ledger, id).account_id` and `assignedHostingAccounts(config, ledger, ids)` equal the written label's account per site.
- T4 `pool smaller than the site count halts with no writes`: 2-account pool, 3 sites → `INIT_HOSTING_POOL_EXHAUSTED`, config byte-identical, no ledger/seeds.
- T5 `two labels on one account halt with no writes`: pool [label-a→acct-1, label-b→acct-1], explicit site-1→a, site-2→b → `INIT_HOSTING_ACCOUNT_COLLISION`, no writes.
- T6 `an override naming a label absent from the pool halts`: → `INVALID_HOSTING_LABEL`, no writes.
- T7 `existing ledger prints the sharing diagnostic and writes nothing`: 10-site config, fixture ledger alternating accounts A/B via `cf_hosting_label`/`cf_account_id` → in-process no-op with bytes unchanged; CLI `spawnSync` run → stdout is only the ledger path, stderr contains `INIT_HOSTING_SHARING` naming shared account/site ids.
- Fixture updates: `FixtureLedgerSite` gains optional `cf_hosting_label`/`cf_account_id`; `defaultConfigHash`-based assertions (fresh-ledger test, hash-mismatch test) recompute against the post-init config file.

## Environment

`env_names` is empty; no credential the design names is required. Config `account_id_env`/`api_token_env` values are names only and tests never resolve them.

## Docs affected

- `.claude/skills/arch-plan-satellite-network/SKILL.md` — Route init sentence (U2).
- `.claude/workspaces/seo/satellite-network/runbook.md` — Prerequisites network-config bullet (U2).
- No agent doc affected.

## Not in scope

Cross-network balancing, account inventory, reservations, decommission release (held leaf hosting-inventory); picker algorithm; existing-network rebalancing; ledger-site label writes.

## Implementation notes

2026-10-18 — Two implementation-only constraints the plan did not name, both consequences of D1 (hash moves onto the written labeled config):

- Any fixture config whose tests run a real fresh `runInit` must carry a `cf_hosting_pool` with at least as many distinct `account_id`s as `sites`; the shared example grew to six entries and the page-records control config gained five.
- Any seed probe or pool sizer that mirrors the plan's `siteSeed(config_hash, site_id)` must hash the post-init config bytes, since init rewrites the config before hashing: `setupNetwork` runs init before sized pools, the 21-site oversized test extends its pool, and the e2e runner hashes the labeled config and keeps the control-root copy in sync for `runPlan`.
- `PLANNED_DOMAIN_UNBUILDABLE` still fires after the atomic config publish (frozen labels persist on that halt; a rerun is idempotent). The brief's byte-identical halts name only the three hosting codes, so this ordering is kept.

## Red evidence

`akrogon run-check --name 'init.test.ts' -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` → `check init.test.ts: 1 implementation/check-init.test.ts-1792284764281-3725334.log` — 17 pass, 7 fail; every pre-existing test stayed green and each planned test fails on the missing behavior:

- T1 `(fail) fresh init freezes one distinct label per site before hashing` — "init must rewrite the config with frozen labels" (config never written). Proves C1 and the hash-before-write break (C6).
- T2 `(fail) an explicit label is kept and unlabeled sites take unreserved accounts` — "site-1 takes the first unreserved account, got: undefined". Proves C1 explicit-label half.
- T3 `(fail) the picker and purchase resolver return the frozen account per site` — "the picker should return the frozen account for site-1". Proves C2.
- T4 `(fail) a pool smaller than the site count halts with no writes` — "an undersized pool should halt, got: (empty)". Proves C3 exhausted branch; red on the skipped distinct-account break (C6).
- T5 `(fail) two labels on one account halt with no writes` — "two sites resolving to one account should halt, got: (empty)". Proves C3 collision branch (C6).
- T6 `(fail) an override naming a label absent from the pool halts with no writes` — "an unknown label should halt, got: (empty)". Proves C3 stale-label branch (C6).
- T7 `(fail) an existing ledger prints the sharing diagnostic on stderr and writes nothing` — "stderr should carry the sharing diagnostic, got: (empty)". Proves C4 diagnostic half; byte-preservation half already holds.
