# Sub-brief 2 — plan: per-site effective client target

## 2. Numbered acceptance criteria

(plan D3) — `planSites` in `network-plan.ts` routes each site's link plan to its own effective client target.

1. In `planSites` (`network-plan.ts`), the single `clientUrl = config.client.primary_site` stays for `schemaClient.primary_site`. Inside the per-site loop where `allocateSiteLinks` is called (around L912), compute `const effectiveTarget = (configSite.client_target_url ?? clientUrl)` and pass `clientUrl: effectiveTarget` to `allocateSiteLinks`.
2. The committed tests in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` turn green:
   - `ten-site config with five client_target_url values routes every site to its own target`
   - `sites omitting client_target_url fall back to primary_site and identity stays on primary_site`
   - `adding client_target_url to a copy of a bound config refuses CONFIG_HASH_MISMATCH`
3. Every pre-existing `network-plan.test.ts` test stays green (no regression).

## 1. Goal

Per D3: each site's link plan `client_url` and `pages[].client_link[].url` equals `site.client_target_url ?? client.primary_site`; identity tokens (`schemaClient`) remain on `primary_site`.

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/site-client-target/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` at L591; `const clientUrl = config.client.primary_site;` at L605; `allocateSiteLinks({... clientUrl ...})` at L912.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `clientUrl` arg at L34, `client_url` at L359.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — committed tests near `localQaConfig`/`questionDetailAuthors`.
- `.claude/skills/implement-issue/ponytail.md` — smallest-diff discipline.

## 4. Change list and needed interfaces

Owns: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` only.

Interface already present: `config.sites[i].client_target_url` is added to `SatelliteNetworkConfig` by sibling worker 1 — your worktree does NOT have it. The `PlanConfigFull` type may not carry the field until U1 lands; use `(configSite as { client_target_url?: string }).client_target_url ?? clientUrl` so this unit compiles and tests on its own. Do not touch `satellite-ledger.ts` — that is worker 1's file.

## 5. Do-not, reasons and exceptions

- Do NOT edit `satellite-ledger.ts` or the schema — worker 1 owns them; your tests will be red at `runInit` until their commit is cherry-picked, which is expected: run only your targeted tests and, for them, judge the plan-side behavior on a schema that accepts the field (see section 7 note).
- Do NOT edit tests — a wrong planned test is a mismatch to return.
- Do NOT change `schemaClient`, `identityPool`, `allocateSiteLinks` signature, or anything beyond the per-site target wiring.
- Exceptions: none beyond a revised brief.

Important: this unit cannot fully verify green alone because `runInit`/`assertValidSatelliteConfig` reject `client_target_url` until worker 1 lands. Your acceptance on your own worktree is: the diff is minimal and correct by inspection, and `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` shows all pre-existing tests still green (new tests may stay red at `runInit` — that is the expected partial state, not a failure of your change).

## 6. Ordered steps

1. Read `planSites`, make the per-site `effectiveTarget` wiring.
2. Install deps if needed: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
3. Run the whole `network-plan.test.ts` file; confirm pre-existing tests pass and record the new tests' red reason (`SATELLITE_CONFIG_INVALID ... additional properties`) as the expected pending state.
4. Commit only `network-plan.ts`.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — pre-existing tests must be green; the three new tests will still be red at `runInit` until worker 1 lands (record that reason).

Keep output you cite via `akrogon run-check --name client-target-u2 -- <cmd>`.

## 8. Done-when, evidence and report

`network-plan.ts` diff adds only the per-site effective-target resolution and passes it to `allocateSiteLinks`; pre-existing tests green; new tests red only at schema rejection; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
