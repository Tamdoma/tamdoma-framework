# Brief-1: init.ts frozen hosting assignment + sharing diagnostic

## 1. Goal

Implement plan decisions D1-D6 in `.claude/skills/arch-plan-satellite-network/scripts/init.ts`: on a fresh ledger, `runInit` freezes one `cf_hosting_label` per site into the config file (distinct by `account_id`) before hashing, and on an existing ledger it prints a non-blocking sharing diagnostic on stderr. Nothing else changes.

## 2. Numbered acceptance criteria

1. Fresh-ledger `runInit` writes the config file at `cli.config` with `per_site_overrides[].overrides.cf_hosting_label` set for every config site, each resolving to a distinct pool `account_id`; `ledger.config_hash`, `phase_log[0].input_hash` and the persona-seeds `seed` equal `sha256(stableJsonForHash(<written config>))`. A second `runInit` writes nothing.
2. Explicit `per_site_overrides[].overrides.cf_hosting_label` values are kept; a label merges into an existing override object without replacing other `overrides` fields (e.g. `domain`); sites without a label get the first pool entry (pool order) whose `account_id` is not already reserved, in `config.sites` order.
3. Fresh-path halts throw before any write (config byte-identical, no ledger, no seeds):
   - `HALT: INIT_HOSTING_POOL_EXHAUSTED: ...` when the pool's distinct `account_id` count < site count, or an assignment would leave a site without a label;
   - `HALT: INIT_HOSTING_ACCOUNT_COLLISION: ...` when two sites resolve to one `account_id`, including under different labels (message names the sites, labels and the shared account);
   - `HALT: INVALID_HOSTING_LABEL: ...` when an explicit override label is absent from `infrastructure.cf_hosting_pool` (message names the label).
4. Existing-ledger branch is unchanged except: after the `CONFIG_HASH_MISMATCH` check and before the terminal/cycle checks, for every `account_id` shared by >=2 ledger sites it writes `INIT_HOSTING_SHARING: account <account_id>: <site_id,...>` to stderr via `process.stderr.write`. Per site: account = pool `account_id` of `site.cf_hosting_label` when that label resolves in `config.infrastructure.cf_hosting_pool`, else `site.cf_account_id`; sites with neither are skipped. stdout stays exactly the ledger path.
5. Planned tests (already committed on HEAD, do not edit): all 24 tests in `init.test.ts` pass, 7 currently red go green.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — the file under change; `runInit` lines ~95-186.
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` — committed planned tests (red now); read to match behavior, never edit.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `SiteLedger` (~53-62), `SatelliteHostingPoolEntry` (~83-88), `SatelliteNetworkConfig` (~90-135), `assertValidSatelliteConfig` (~263).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns: `.claude/skills/arch-plan-satellite-network/scripts/init.ts` only. Shared test resource: `init.test.ts` fixtures (read-only). Lands first: none.

Changes inside `runInit`:

- Existing-ledger branch (inside `if (existsSync(ledgerPath))`): keep hashing the parsed input bytes exactly as today (`configHash` computed earlier stays). After the `CONFIG_HASH_MISMATCH` throw and before the terminal/cycle checks, add the sharing scan per criterion 4. Keep the `NO_UPDATE_TARGET` throw and `return ledgerPath` unchanged.
- Fresh-ledger path (after `existsSync` returns false, before building `sites`):
  1. Resolve labels over `config.sites` in config order: explicit override label → pool `account_id` (missing label → `INVALID_HOSTING_LABEL`); reserve each resolved `account_id`. `per_site_overrides` entries whose `site_id` is not in `config.sites` are ignored. If `config.infrastructure?.cf_hosting_pool` is missing or empty while any site lacks a label → `INIT_HOSTING_POOL_EXHAUSTED`. Pre-check: if the pool's distinct `account_id` count < `config.sites.length` → `INIT_HOSTING_POOL_EXHAUSTED` before resolving.
  2. Each unlabeled site takes the first pool entry (pool order) with an unreserved `account_id`; a site left without a label → `INIT_HOSTING_POOL_EXHAUSTED`. If two sites resolve to one `account_id` → `INIT_HOSTING_ACCOUNT_COLLISION` naming both sites, their labels and the account. (Only explicit labels can collide, since auto-assignment takes unreserved accounts.)
  3. Merge labels into a candidate config: clone the parsed config (structuredClone or `JSON.parse(JSON.stringify(...))` — it is plain JSON), set/merge each site's `cf_hosting_label` into its `per_site_overrides` entry preserving other `overrides` fields, or append `{site_id, overrides: {cf_hosting_label}}` in site order. Keep all other fields.
  4. Validate: `assertValidSatelliteConfig(candidate, cli.config)`, then coverage check (every site labeled) and pairwise-distinct `account_id` check.
  5. `await writeJsonAtomic(cli.config, candidate)` then `configHash = sha256(stableJsonForHash(candidate))`. Everything downstream (sites map, `initEntry.input_hash`, `ledger.config_hash`, seeds `seed`) already uses `configHash` — now it hashes the labeled config.
- All new throws follow the existing `'HALT: <CODE>: <detail>'` string style; messages name site ids, labels and account ids, never `*_env` values.

Interfaces (existing, no new exports needed): `SatelliteNetworkConfig.per_site_overrides[].overrides.cf_hosting_label`, `infrastructure.cf_hosting_pool[].{cf_hosting_label,account_id}`, `SiteLedger.{cf_hosting_label,cf_account_id}`.

## 5. Do-not, reasons and exceptions

- Do NOT edit `init.test.ts` or any test file — planned tests are locked; a red test after correct code is a mismatch returned to A.
- Do NOT write `cf_hosting_label`/`cf_account_id` onto ledger `sites` entries — D7: config labels alone drive the consumers.
- Do NOT change the existing-ledger hash checks, the `NO_UPDATE_TARGET` logic, seed writing order, `assertControlRoot`, CLI/stdout contract — brief requires unchanged behavior.
- Do NOT touch picker, purchase-approval, schema, or docs files — other units/none own them; doc freeze text must match behavior but is a sibling unit's file.
- Do NOT add `cf_hosting_label` fields beyond schema (`per_site_overrides[].overrides.cf_hosting_label` only) — schema `additionalProperties` will reject others at candidate validation.
- Any conflict between this brief and actual code/interfaces → return a mismatch with evidence; the exception is a revised brief from A.

Restated: return a mismatch with evidence instead of changing scope, interfaces, or locked behavior; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read `init.ts`, `init.test.ts` (new tests T1-T7) and the ledger types. (criteria 1-4)
2. Add the fresh-path label resolution + candidate build + validation + `writeJsonAtomic` publish + hash reordering. (criteria 1-3)
3. Add the existing-ledger stderr sharing diagnostic. (criterion 4)
4. Run the targeted command in section 7; all tests green. (criterion 5)

Advisory size: 1 file, ~80 lines added, under 12 turns.

## 7. Commands

Targeted test command (run inside your worktree after `bun install` if needed — deps are already installed in the leaf worktree, your worktree may need `bun install --frozen-lockfile --backend=copyfile` once):

```bash
akrogon run-check --name 'init.test.ts' -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts
```

## 8. Done-when, evidence and report

Done when: `runInit` freezes labels + hashes the written config on the fresh path, emits `INIT_HOSTING_SHARING` on the existing path, all 24 init tests pass, and you committed the diff on your detached HEAD (commit message `feat(plan-satellite-network): freeze one distinct hosting account per site on init`; no Test-Change trailer needed — you touch no test files). Report the commit ID and pasted check line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
