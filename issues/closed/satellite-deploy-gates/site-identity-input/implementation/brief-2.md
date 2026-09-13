# Brief 2: satellite wrapper, ledger typing, runbook, tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/site-identity-input`. All paths below are relative to it. brief-1 has landed: `kit/pattern-site-url.cjs` exists exporting `resolveSiteUrl(processEnv, fileEnv)`, and `whole-skill-default` requires `site_url`.

## 1. Goal

Source `site_url` from the ledger domain record into the satellite build handoff (plan D2, D3, D8), document the resolve command and the foundation-init seeding (plan step 10), and prove criteria 1 and 3 of the leaf: handoff validation fails without `site_url`; with it the built sitemap carries the real host.

## 2. Acceptance criteria

1. `SiteLedger` in `scripts/satellite-ledger.ts` has typed `domain: { mode: 'new'|'existing'|'deferred'; name: string; status: 'planned'|'purchased'|'configured'|'deferred' } | null` matching `schemas/ledger.schema.json` `domain_state`.
2. `DevBuildAstroHandoffInputs` gains `site_url: string`. `buildDevBuildAstroHandoffInputs(ledger, siteId, siteRoot)` throws `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]` when the site is absent and `HALT: SATELLITE_SITE_DOMAIN_MISSING: [siteId]` when `domain` is null, `domain.name` empty, or `domain.mode === 'deferred'`; otherwise `site_url` = `https://${domain.name}`.
3. `resolveDevBuildAstroHandoffInputs(networkId, siteId, siteRoot)` reads the ledger via `readNetworkLedger` and composes the builder; CLI branch `dev-build-astro-handoff-inputs <network-id> <site-id> <site-root>` prints the JSON.
4. `runbook.md` phase-11 row carries the resolve instruction (mirror row 8's wording); `foundation-init` row/notes state the initial ledger seeds `sites[].domain` from `config.sites[].domain` with `status: 'planned'`.
5. `hooks/tests/orchestrator-wrapper.test.ts`: updated builder call; asserts `site_url === 'https://site-1.example'`, resolver parity, CLI output, both halt messages.
6. `hooks/tests/handoff-resolver.test.ts`: the direct-mode `dev-build-astro` handoff (~line 1100) gains `site_url` so it stays valid; a new assertion shows the same handoff without `site_url` fails `validateHandoffSchema` (default route resolves `phases/whole-skill-default`, which now requires it).
7. Fixture-build chain test (in `orchestrator-wrapper.test.ts`): resolved inputs → write `.env` with `SITE=<site_url>` in a temp project dir → `require('.../kit/pattern-site-url.cjs').resolveSiteUrl({}, dotenv-loaded .env)` returns `https://site-1.example` → write a minimal `sitemap.xml` whose `<loc>` uses that host → assert locs carry the host. `dotenv` is a repo dependency; use it to parse the written `.env` rather than reimplementing.

## 3. Read-first

- `scripts/orchestrator-wrapper.ts` — `buildImageBootstrapHandoffInputs`/`resolveImageBootstrapHandoffInputs`/`main()` are the exact pattern to mirror
- `scripts/satellite-ledger.ts` — `SiteLedger`, `readNetworkLedger`
- `schemas/ledger.schema.json` — `domain_state` (~line 376), `site_ledger.domain` (~line 196)
- `hooks/tests/orchestrator-wrapper.test.ts` — `writeFixture` ledger write (~line 36), existing builder test (~line 132), CLI `spawnSync` pattern (~line 145)
- `hooks/tests/handoff-resolver.test.ts` ~lines 1100-1130 — the fixture handoff to extend
- `runbook.md` rows 1, 8, 11
- `kit/pattern-site-url.cjs` (landed by brief-1) — confirm its export shape before writing the chain test
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `satellite-ledger.ts`: add `domain` field to `SiteLedger` (index signature already allows it; make it explicit).
- `orchestrator-wrapper.ts`: `DevBuildAstroHandoffInputs.site_url: string`; builder signature `(ledger: NetworkLedger, siteId: string, siteRoot: string)`; new resolver; `main()` gains the `dev-build-astro-handoff-inputs` branch alongside the existing one (update the usage error to name both commands).
- `runbook.md`: two line edits.
- Tests per criteria 5-7. `writeFixture` ledger gains `domain: { mode: 'new', name: 'site-1.example', status: 'planned' }` on site-1.

## 5. Do-not

- Do not add `ledger.json` to `phase-input-map.json` — plan D7: `phase_log` mutates every run and would defeat skip hashing.
- Do not source `site_url` from `satellite-network-config.json` `preferred_name` — the brief names the ledger domain record.
- Do not accept `mode: 'deferred'` or empty `name` — those halt.
- Do not change the image-bootstrap builder/resolver/CLI branch.
- Do not write any file under `issues/` in the worktree — leaf artifacts live only in the registered checkout.
- Mismatch → return evidence, don't change scope.

Reasons: the ledger is the declared source of truth for domain identity; skip-hashing depends on stable declared inputs; scope is the build handoff only. Exception: revised brief from B.

## 6. Ordered steps

1. `satellite-ledger.ts` domain typing (criterion 1).
2. `orchestrator-wrapper.ts` builder + resolver + CLI (criteria 2, 3).
3. `orchestrator-wrapper.test.ts` updates + new assertions (criterion 5). Red first: run `bun test .claude/hooks/tests/orchestrator-wrapper.test.ts` before the wrapper change to watch the new assertions fail, then green after.
4. `handoff-resolver.test.ts` fixture + negative assertion (criterion 6). Run `bun test .claude/hooks/tests/handoff-resolver.test.ts`.
5. Fixture-build chain test (criterion 7).
6. `runbook.md` edits (criterion 4).
7. Run the changed-test command (section 7).

Advisory size: ~5 files, under 35 turns.

## 7. Commands

Blocking changed-tests: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6`.
Targeted evidence: `bun test .claude/hooks/tests/orchestrator-wrapper.test.ts` and `bun test .claude/hooks/tests/handoff-resolver.test.ts`.

## 8. Done-when, evidence and report

All criteria verified; red-then-green on the new assertions; commands pasted. Report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
