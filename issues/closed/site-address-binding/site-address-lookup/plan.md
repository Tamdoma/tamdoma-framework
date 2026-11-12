# Plan: site-address-lookup

Brief + design read from disk; `akrogon config` read (AKROGON_BASE 5450d748cf). `akrogon status` shows no `Missing:` env lines and `env_names` is empty — no credential check applies. Design/brief agree; no conflicts to note.

## Decisions

- **D1 — Function: `siteAddress(config: SatelliteNetworkConfig, ledger: NetworkLedger, siteId: string): string`** (answers "exact name and return shape"). Returns the bare domain name: `ledger.sites[].domain.name` verbatim when recorded, else `effectiveSiteDomain(config, siteId).preferred_name` (per_site_overrides applied inside that helper, unchanged). String, not the domain record: the planner prefixes `https://` at the `siteBaseUrl` call; the renderer leaf builds `site_url` itself. Missing `domain` record or missing `name` → config path. This is the fallback the criteria describe, not an invalid-record case.
- **D2 — Validity rule: `canonicalHostname(name) === null` is invalid** (answers "which existing rule"). `canonicalHostname` is the library's existing domain check (parses `https://<name>`, lowercases, strips `www.`, preserves non-default ports; returns `null` on any unparseable value, including non-strings caught by its try). It is the only rule that tolerates the scheme/slash forms the update-run test records; `validateCandidateFormat` is purchase-generation-only (rejects `www.` and bare labels) and the ledger schema's `name` rule is only `minLength: 1`. On invalid: `throw new DomainPurchaseHalt('LEDGER_DOMAIN_NAME_INVALID', '<siteId>: recorded ledger domain name "<name>" is not a valid domain name', { site_id, name })`. Message and context name the site and the value, per criterion 3. `LEDGER_DOMAIN_NAME_INVALID` joins `HALT_CODES`.
- **D3 — Return the recorded name canonicalized via `canonicalHostname`.** Corrected at implement (see Implementation notes): the verbatim reading broke criterion 5 — `checkDrift` refuses an update rerun whose recorded name carries a scheme/trailing slash because `https://` + verbatim name doubles the scheme. The canonical form is the address the ledger name denotes; the update-run compare already treats canonical forms as equal.
- **D4 — Location: `domain-purchase-core.ts`, beside `effectiveSiteDomain`** (answers the bundle question). Bundlability verified at 5450d748cf: `bun build .claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts --target=bun` succeeds — its transitive imports are node builtins plus `cf-transport` (node:dns behind a call-time delegate) and `secret-env` (export-only module, no side effects). No second module needed; `renderer-address-binding` imports from here and the freeze step bundles it.
- **D5 — `effectiveSite` takes the ledger and resolves `domain_name` through `siteAddress`.** Signature `effectiveSite(config: PlanConfigFull, ledger: NetworkLedger, siteId: string)`. Four call sites in `planSites` updated (the business_name_override read for kept personas, the pool-paths pre-scan, the update-run binding derivation, the per-site draw loop); `siteBaseUrl: 'https://' + site.domain_name` is the only `domain_name` consumer — traced: `site-draws.ts`, `generate-persona.ts` and the slot planner take no domain input (answers "whether any draw or seed takes the address": none do). `init.ts` keeps `effectiveSiteDomain` — outside this leaf per design.
- **D6 — One validity pre-scan over every `config.sites` at the top of `planSites`**, before the peer pre-scan, kept-persona staging, pool pre-scan and pass-1 persona `.plan-tmp` writes. `for (const site of config.sites) siteAddress(config, ledger, site.site_id)` — covers peers, which `effectiveSite` only reaches later in `placementInputs`. Criterion 3's "before any plan file is written" holds against `.plan-tmp` files too. The per-site `effectiveSite` calls re-run the same lookup, so no resolution path bypasses validation.
- **D7 — Update-run refusal unchanged** (bound in design): keeps comparing `effectiveSiteDomain(config, siteId).preferred_name` against the ledger name via `canonicalHostname`, halting `PLAN_UPDATE_INPUT_REFUSED`. It does not go through `siteAddress`.
- **D8 — Criterion-2 arm writes through the real CLI subprocess** (`bun satellite-ledger-cli.ts write-site-domain --network --site --mode --name --status`, the `spawnSync(process.execPath, …)` shape this suite already uses); the criterion-3/4 arms use `writeSiteDomain` and a raw ledger JSON write, matching the existing canonical-domain arm. `write-site-domain` runs under `CLAUDE_PROJECT_DIR` = the temp project, landing in the same `ledger.json` `runPlan` reads.

## Read-first paths

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `effectiveSiteDomain` :701, `canonicalHostname`, `DomainPurchaseHalt`, `HALT_CODES`, `SiteLedgerDomain` import.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `effectiveSite` :193-208, `planSites` head (peer pre-scan :744, kept-persona scan :789, pool pre-scan :873), update-run refusal :856-875 (`effectiveSiteDomain` + `canonicalHostname` compare at :867-868), `siteBaseUrl` at :1084, staging/rename passes.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`, `writeAllEligible` refit-after-plan, `artifactBytes`, `readLedger`, `planError`, `writeJson`; update-refusal test at :2359 (assertHalt shape reused).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `SiteLedgerDomain`, `writeSiteDomain` (schema gate: `name` only `minLength: 1`, so 'not a domain' writes cleanly), `updateNetworkLedger`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts` — `write-site-domain` flag contract.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` :163-181 — `siteUrlFor`, the sibling leaf's consumer (read-only here; confirms bare-name return).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` :246, :355 — `effectiveSiteDomain` uses, unchanged.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounded; applied: `bun test` needs the `./` prefix (2026-09-13), leaf artifacts to the registered checkout not the worktree (2026-09-13), worktree needs `bun install` before imports resolve (2026-09-30/10-05 — done this pass), adding a case to an existing test file carries `Test-Change` (2026-09-13 trailer rule).

## Interfaces

- New export `siteAddress` in `domain-purchase-core.ts` (D1) + `LEDGER_DOMAIN_NAME_INVALID` in `HALT_CODES` (D2).
- `effectiveSite(config, ledger, siteId)` signature change — internal to `network-plan.ts`.
- Unchanged surfaces relied on: `SiteLedgerDomain.name: string`, `writeSiteDomain`, `satellite-ledger-cli.ts write-site-domain`, `canonicalHostname`, `effectiveSiteDomain`, `DomainPurchaseHalt`, `planError`/`planError`-shaped `HALT: …` messages (`runPlan`'s catch rethrows; `planSiteId` tag not required — the message carries the site).

## Checklist (serial-solo — every wave one unit, per implement-issue's rule A implements)

Tests committed at this pass, before product code (branch `site-address-lookup`, `Test-Change` trailer since they extend an existing file):
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — test 'a rerun binds the site base URL to the ledger-recorded domain' (criteria 1, 2, 4, 6; arm order fixed: baseline first) and test 'an invalid ledger-recorded domain name halts the run before any plan file write' (criterion 3 + 6).

Wave 1, U1:
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `siteAddress` beside `effectiveSiteDomain`; `LEDGER_DOMAIN_NAME_INVALID` in `HALT_CODES` (D1–D4).

Wave 2, U2 (needs U1's export):
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `effectiveSite` ledger param + `siteAddress` (D5); config-wide validity pre-scan at `planSites` head (D6); refusal untouched (D7).
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one clause in the `network-plan.ts` description: a populated-but-invalid recorded domain name halts the run before any write, naming site and value.

Docs: `arch-plan-satellite-network/SKILL.md` (line above). `dev-cf-domain-purchase` docs don't describe the lookup; `renderer-address-binding` owns renderer docs.

## Verification

| Criterion | Observation proven | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 unchanged → byte-identical (arm first) | new test arm 1: setup → plan → byte snapshot → plan → every artifact byte equal | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'binds the site base URL'` | seconds | `effectiveSite`, staging, schema producer |
| 2 ledger name binds | same test arm 2: real `write-site-domain` CLI → plan → `site-1/02-schema/schema.json` carries `moved-site-1.example`, `site-1.example` absent, every other artifact byte equal | same | seconds | `siteAddress`, `effectiveSite`, `siteBaseUrl` |
| 3 invalid recorded name | new test: `writeSiteDomain('not a domain')` → plan error contains `site-1` and `not a domain`; zero artifact bytes moved or added (`.plan-tmp` included — `artifactBytes` walks the whole root); only the `failed` phase entry appended | `bun test … -t 'invalid ledger-recorded domain'` | seconds | validity rule, pre-scan placement |
| 4 no record → config name | same test arm 3: `domain: null` → bytes return to the config-name baseline | same as c2 | seconds | fallback branch of `siteAddress` |
| 5 update refusal stays | existing test 'an update run refuses identity and domain edits before the first mutation' — `preferred_name` drift vs ledger halts `PLAN_UPDATE_INPUT_REFUSED` naming site and 'domain'; scheme-form recorded name passes canonically | `bun test … -t 'refuses identity and domain edits'` | seconds | refusal compare, `siteAddress` validation on the update path |
| 6 fixed bytes | `assertFixedInputs` in both new tests: config file bytes, `00-network/persona-seeds.json` bytes and ledger `config_hash` identical after each arm | same as c2/c3 | seconds | any new write path |

Decision-vs-condition check (per skill): D2's rule could reject the scheme-form name criterion 5's test records — traced: `canonicalHostname('https://site-1.example/')` = `site-1.example` ≠ null, and the c5 test exercises it. D6's scan could run after a write — its placement precedes every write site (`personaTmpPath` writes, staging, renames); the c3 test's zero-byte-move assertion would catch a late placement. D1's fallback could fire on a populated name — the c2 test shows the recorded name wins. Deliberate breaks at implement time (plant, never committed): (a) `effectiveSite` reads `effectiveSiteDomain` again → arm 2 red at the schema assertion; (b) pre-scan removed → c3 test shows 'plan completed'. No model or outside stage — nothing to record or replay. Restart boundaries: none; each test is one process, seconds.

Red evidence at synthesis (pre-change state is the violation — planner reads config, no validity check exists):
- `check crit1246-red: 1 …/check-crit1246-red-1794409782512-2508945.log` — 'the schema should carry the ledger-recorded host' after a real `write-site-domain` run; arm 1 and the CLI write passed, so red lands exactly on the missing binding.
- `check crit3-red: 1 …/check-crit3-red-1794409792179-2515391.log` — 'the plan run must halt' (plan completed) with 'not a domain' recorded.

## Implementation notes

- 2026-11-11 check.repair: refine D2/D3 to preserve the recorded hostname while removing only HTTP(S) scheme/trailing slashes, and reject URL components or an absent hostname before writes, as required by brief criteria 2/3 and the design's ledger-first/invalid-record bindings (review-B F1/F2 and review-A Fix).
- 2026-11-11: D3 refined. The verbatim return wrote `https://https://site-1.example/` as `siteBaseUrl` on the c5 test's canonical-name arm (`domain.name = 'https://site-1.example/'`), halting `PLAN_DRIFT` on the second update run (`check crit5: 1 check-crit5-1794409982257-2752572.log`). `siteAddress` returns `canonicalHostname(name)` — lowercase, `www.` stripped, non-default port kept. Fallback path unchanged: `preferred_name` verbatim, criterion 1 byte-identity needs it.

## Notes for review

- Criteria 1/2/4/6 share one network (setup cost dominated by pool sizing); criterion 3 uses a second `setupNetwork` since the refusal poisons the ledger row — each `setupNetwork` calls `resetRoots`, so tests stay independent.
- A deferred config domain (`preferred_name: ''`) is already refused at init (`PLANNED_DOMAIN_UNBUILDABLE`); `siteAddress`'s fallback inherits that.
- `site-2`'s `domain` stays `null` throughout — the fallback path is exercised on every rerun, not only arm 3.
