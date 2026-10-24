# Brief 2 — init rewiring + hosting_network_key (U5)

## 1. Goal

Rewire `.claude/skills/arch-plan-satellite-network/scripts/init.ts`'s fresh-ledger path to assign hosting accounts through the injected `HostingLedger` instead of the local `cf_hosting_pool` selection loop, and persist `hosting_network_key` on the network ledger. Plan decisions D3, D4, D5, D8, D9, D11, D12.

## 2. Acceptance criteria

- `runInit(cli: InitCli, deps?: InitDeps): Promise<string>` where `InitDeps = { hosting?: HostingLedger; networkKey?: string }`.
- Order inside the fresh path (after the existing-ledger early return, unchanged): config validation (already) → effective-domain check for every site (currently at init.ts:214-220 — move it before the assign write) → pin resolution → one `assign` batch → write `infrastructure.cf_hosting_pool` from stored rows → merge labels into `per_site_overrides` → `assertValidSatelliteConfig` → `INIT_HOSTING_ACCOUNT_COLLISION` check (kept) → atomic `writeJsonAtomic` → `config_hash` over the labeled config → seeds → ledger create with `hosting_network_key`.
- Pin resolution: each `per_site_overrides[].overrides.cf_hosting_label` resolves to a ledger account label; an unknown or disabled account halts `HALT: INVALID_HOSTING_LABEL: <site_id>: <label>`; two sites pinning the same account halts naming both sites before any D1 write.
- Missing env on the fresh path without an injected client halts `HALT: INIT_HOSTING_LEDGER_ENV: TAMDOMA_LEDGER_CF_ACCOUNT_ID` (or the token name) before any origin or D1 work.
- `deps.networkKey` when absent is derived: `resolveConsumerOrigin()` at `repoRoot()` → `networkKeyForOrigin(origin, network_id)`; both come from `../../_shared/libraries/hosting-ledger/index`.
- The existing-ledger path returns before creating the client or deriving the key (no env needed, zero requests).
- `assign` inputs: sites in config order as `{site_id, pinnedAccountId}`; the stored `AssignmentRow`s become `infrastructure.cf_hosting_pool` entries `{cf_hosting_label: <account label>, account_id, account_id_env, api_token_env}` (label/env names come from the ledger account rows — add a `listAccounts()` read to map them).
- `hosting_network_key` written into the created `NetworkLedger`; `NetworkLedger` interface and `schemas/ledger.schema.json` get the optional top-level field.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execNetworkInit` (~:209-216) passes `{ hosting: <seeded memory ledger>, networkKey: 'fixture/repo/' + NETWORK_ID }` so the fixture run makes zero real requests; seed it from the fixture config's `cf_hosting_pool` entries.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (whole file; the pool-local loop is :155-215)
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` (committed tests — the contract; do not edit)
- `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` (spawn seam)
- `.claude/skills/_shared/libraries/hosting-ledger/index.ts` (the landed U4 library — read its exports)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`NetworkLedger`, `assertValidSatelliteConfig`, `createNetworkLedger`, `newLedgerHeader`)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (top-level properties — add `hosting_network_key` optional string)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execNetworkInit`, `REPO`, `NETWORK_ID`)
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- EDIT `init.ts`: signature + fresh path order + pin resolution + pool/label write + `hosting_network_key` on the created ledger. The `HostingAssignment` interface keeps its shape (site_id, cf_hosting_label, account_id).
- EDIT `satellite-ledger.ts`: `hosting_network_key?: string` on `NetworkLedger`.
- EDIT `schemas/ledger.schema.json`: optional `hosting_network_key` string property.
- EDIT `run-fixture-network.ts` `execNetworkInit`: seeded memory client + `networkKey` dep.
- You own exactly these paths. `InitDeps` exported from `init.ts`.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or the preload — a wrong/red planned test is a mismatch, return it.
- Do NOT touch the existing-ledger early return or the `INIT_HOSTING_SHARING` diagnostic.
- Do NOT remove `assertValidSatelliteConfig`, `writeJsonAtomic`, the hash semantics, the collision check or the seeds order.
- Do NOT add a CLI flag for deps — `deps` is an injected parameter only; the spawned CLI gets the real `createHostingLedger` (tests mock it through the preload).
- Do NOT write `.env` or read/print env values.
- Return a mismatch with evidence rather than change scope/interface; the exception is a revised brief from A.

## 6. Ordered steps

~4 files, under 16 turns.

1. Read `index.ts` exports (U4) and `init.ts` fully. Move the effective-domain site loop before the assign call.
2. Resolve `networkKey` and the `HostingLedger` (deps or production `createHostingLedger()`), inside the fresh path only.
3. Resolve pins to account ids via `listAccounts()` (unknown/disabled → `INVALID_HOSTING_LABEL`; duplicate pinned account → halt naming both sites).
4. Call `assign(networkKey, sites)`; on the adoption path the same flow applies (assign itself adopts).
5. Map stored rows → `cf_hosting_pool` entries + label merge into `per_site_overrides`; keep schema validation, collision check, atomic write, hash, seeds, ledger-with-`hosting_network_key`.
6. Update `satellite-ledger.ts` + schema. Update `execNetworkInit` in run-fixture-network.ts.
7. Run `bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` — all tests green required (the file includes the old non-hosting tests).

## 7. Commands

Targeted: `akrogon run-check --name u5-init -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts`. If `run-fixture-network.ts` changed, also `akrogon run-check --name u5-fixture -- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (fixture run, offline). No other suites.

## 8. Done-when, evidence and report

`init.test.ts` green including the criteria 4/5 cases; fixture network run green when execNetworkInit was touched. Commit on HEAD with `git add -A && git commit -m "feat(init): assign hosting through the injected HostingLedger and record hosting_network_key"`. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
