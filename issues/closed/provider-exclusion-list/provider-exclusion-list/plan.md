# Plan: provider-exclusion-list

Slot A, plan.synthesis, 2026-11-19. Worktree `/home/ivan/.akrogon/worktrees/framework/provider-exclusion-list`, base `main` (f491e9678). Criterion tests committed at 85292e20f.

## Read first

- `docs/reference-index.md` → `.claude/skills/AREA.md` (skill layout).
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (whole file: `buildProviders` 389-446, `runCheck` 510-555, `main` 557-590, `readJsonFile` 495-504, `HaltError` 100-112).
- `.claude/skills/arch-discover-providers/SKILL.md` Process step 2 (line 125) and checklist line 162.
- `.claude/skills/arch-discover-providers/kit/quickref.md` Flow (line 16), Halts table, Quick checks `Preflight` row.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `subroutines/finalize/build-providers-file.md`.
- `.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts` (the criterion tests, committed).
- `.claude/hooks/tests/repair-rule-text.test.ts:162-175` (pins on build-providers-file.md; additions are safe, removals are not).
- `learnings/LESSONS.md`: line 100 (substring exemption over-matches; match host with `=== d || endsWith('.' + d)` and names by equality, never `includes`). No lesson covers provider exclusion. No grounding gap.

## Decisions

- D1 File and path. `excluded-providers.json` at `<root>/excluded-providers.json` where the config path is `<root>/<network_id>/satellite-network-config.json`. New exported pure function `exclusionListPath(configPath: string, config: NetworkConfig): string | null` returns the path only when `basename(configPath) === 'satellite-network-config.json'` and `basename(dirname(configPath)) === config.network_id`, else `null`. A `null` path or an absent file gives an empty list.
- D2 Schema. New `schemas/excluded-providers.schema.json`, draft 2020-12, closed: `{ entries: [ { domain?: string(minLength 1), name?: string(minLength 1), reason?: string } ] }`, `additionalProperties: false` at both levels, each item `anyOf: [{required:[domain]},{required:[name]}]`, `entries` required. Compiled with the module's existing `ajv`. A list file that does not parse or fails the schema halts `PROVIDERS_SCHEMA_INVALID` naming the path and ajv errors. Parsed once in the CLI (`readExclusionList(configPath, config): ExcludedProvider[]`, reusing `readJsonFile`).
- D3 Matching (one-right-answer literal comparison, not a model choice).
  - Domain: entry normalized `trim().toLowerCase()` with one leading `www.` stripped. Provider host is `new URL(website.value).hostname.toLowerCase()` with one leading `www.` stripped. Match when `host === d || host.endsWith('.' + d)`.
  - Name: `trim()`, collapse `\s+` to one space, `toLowerCase()`, then equality.
  - An entry with both fields matches when either matches.
- D4 Types and API. Export `interface ExcludedProvider { domain?: string; name?: string; reason?: string }` and `interface ExclusionDrop { target_city: string; name: string; website: string; entry: ExcludedProvider }`. `BuildOptions` gains `excluded?: readonly ExcludedProvider[]`. New exported pure sibling `excludedObservations(observations: unknown, config: unknown, opts: BuildOptions): ExclusionDrop[]`. It validates observations and config, runs the client halt (D5) and the URL halt (D6), then returns every observation that matches an entry, in observation order. `buildProviders` keeps its `ProvidersFile` return and filters `observations.observations` through these drops before grouping by city. Callers passing no `excluded` (27 call sites, `record-topic-ownership.ts`, `run-fixture-network.ts`) get the empty list and main's behavior.
- D5 Client-listed halt. New code `EXCLUDED_PROVIDER_IS_CLIENT`. An entry matches the client when its name matches `config.client.name` (D3 name rule) or its domain matches the host of `config.client.primary_site` (D3 domain rule). Detail: `entry <JSON of the entry as written> matches client <client.name>`. Order in `buildProviders`: validateObservations, validateConfig, operator label check, then `excludedObservations` (client halt, URL halt, drops), then the no-review-city early return (409-412), then the city counts and ranking. The halt therefore runs on a no-review network.
- D6 URL halt. Only when the list holds at least one domain entry: a provider `website.value` or the client `primary_site` that `new URL()` rejects halts `PROVIDERS_SCHEMA_INVALID` with `<target_city>: <name>: website <value> does not parse as a URL` (client: `client <name>: primary_site <value> ...`). With a name-only or empty list, websites are not parsed, as on main.
- D7 Under-minimum count. Shared pure helper `shortCity(observations, config, opts): { city: string; found: number; excluded: number } | null` returns the first review city in config order whose kept count is below `opts.minProviders`, or `null` (also `null` when `minProviders` is undefined). `buildProviders` uses it for the existing `PROVIDER_SEARCH_INSUFFICIENT` halt. Detail stays `${city}: ${found} providers found, below min_providers ${min}` and gains ` (${excluded} excluded by excluded-providers.json)` only when `excluded > 0`, so a no-list halt text is unchanged.
- D8 `runCheck`. Reads the list by D1/D2 after `validateConfig` and passes it into `buildProviders`. Before the rebuild it calls `shortCity`. When the city is non-null and its `excluded > 0`, it prints `MISSING providers <city>\n` and returns 3. A short city with `excluded === 0` falls through to the rebuild, which halts exit 1 as on main. One verdict line only; drops are never printed under `--check`. STALE on a late addition comes from the existing rebuild comparison (549-552). `validateProviders` is unchanged.
- D9 Build output. `main` (build path) reads the list, calls `excludedObservations` and prints one line per drop before `wrote`: `excluded <target_city>: <name> (<website>) by <domain <d>|name <n>>` plus ` reason <r>` when present. No list or no drop prints nothing extra.
- D10 Single-city verdict. `MISSING providers <city>` names one city, the first short one in config order, the same city the build would halt on. A second short city surfaces on the next `--check` after the top-up. Reason: the design fixes the literal `MISSING providers <city>` and a single verdict line.
- D11 Docs.
  - `search-providers.md`: new step before step 4 (before any WebSearch or Maps read): read `<root>/excluded-providers.json` where `network_config_path` is `<root>/<network_id>/satellite-network-config.json`, only when the config file is named `satellite-network-config.json` and its folder name equals `network_id`; otherwise or when absent the list is empty. Never record a business matching an entry (D3 rule in words). New top-up rule: on a `MISSING providers <city>` verdict, keep every recorded observation and add providers for the named city only. Output section names `EXCLUDED_PROVIDER_IS_CLIENT` as a build halt.
  - `build-providers-file.md`: the list is read by the script from the config path (no flag); exit-1 code list adds `EXCLUDED_PROVIDER_IS_CLIENT` (operator repair of the list; it stops, not a skill-written record); success prints the `excluded ...` lines.
  - SKILL.md step 2: exit `3` adds `MISSING providers <city>` routing to `discovery/search-providers` (top-up of the named city) then `finalize/build-providers-file`. Checklist line 162 names the same. Input Rules gains one sentence naming the list file as a provider-build input read by the script.
  - `kit/quickref.md`: Flow exit-3 parenthetical adds `MISSING providers <city>`; Halts table adds `EXCLUDED_PROVIDER_IS_CLIENT`; Preflight quick-check row unchanged in substance.
- D12 Open-for-the-plan answer: cadence and update replays. `run-satellite-update-replay.ts:426` and `run-satellite-cadence-capture.ts` (via `consumerPaths`) build a canonical config path inside a scratch consumer, seeded from `.claude/workspaces/seo/satellite-network/test/fixture-network/` or restored from `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/`. `find . -name excluded-providers.json` over the worktree returns nothing, so both see an empty list. A future snapshot that adds the file would be read; that is the intended behavior for a canonical consumer. `run-satellite-live-replay.ts:352` likewise. No change.
- D13 Brief/design conflicts: none.

## Units and waves

- Wave 1
  - U1 product code. Owns `scripts/build-providers.ts`, `schemas/excluded-providers.schema.json`. Shared test resource: none (tmpdir only). Prerequisite: tests at 85292e20f.
  - U2 docs. Owns `subroutines/discovery/search-providers.md`, `subroutines/finalize/build-providers-file.md`, `SKILL.md`, `kit/quickref.md` (all under `.claude/skills/arch-discover-providers/`). No shared test resource. Uses the literal strings fixed here (`MISSING providers <city>`, `EXCLUDED_PROVIDER_IS_CLIENT`, path rule). No dependency on U1.
- Not serial-solo: one wave, two units.

Doc checklist:
- search-providers.md: list path rule, skip rule, top-up rule (U2).
- build-providers-file.md: list read, new halt code, drop lines (U2).
- SKILL.md: step 2 exit 3, checklist line, Input Rules (U2).
- kit/quickref.md: Flow exit 3, Halts row (U2).
- No other agent or human doc is affected. `providers.schema.json` and `provider-observations.schema.json` unchanged.

## Criteria, observations and proofs

Test file: `.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts`. Command for every criterion: `akrogon run-check --name pel-tests -- bun test ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts` (size: seconds; rerun trigger: any change to `build-providers.ts`, the new schema or the test file). Boundary: the real `main()` CLI entry over a tmpdir consumer laid out as `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json`, with real `providers.json` and observations files. No model stage, no live call, no time-dependent expectation.

Base red: `check pel-tests-red-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-exclusion-list/provider-exclusion-list/implementation/check-pel-tests-red-base-1795117707364-3355946.log` (7 fail, 4 pass). The 4 passing cases are main-behavior locks; their red is shown under a temporary break (below).

### C1 dropped before count and ranking, drops printed
- Before: list holds `WWW.Capital-City-Plumbing.example.com` and `  hill   country ROOTER `; Austin has `Capital City Plumbing` on `booking.capital-city-plumbing.example.com` and `Hill Country Rooter`. After: providers.json (providers, order, evidence) holds neither; Austin has 10 providers; stdout names both. Catches: a client's rival ranked on a network (#730).
- Conditions:
  - Subdomain match with `www.` and case on the entry (D3): case is C1's main test. Red on base: `Expected to not contain: "Capital City Plumbing"`.
  - No suffix-text over-match (D3, LESSONS:100): `www.xcapital-city-plumbing.example.com` stays (`Wash Park Plumbing`). Same test asserts it present and absent from stdout.
  - No substring name match: `Hill Country Rooter Pros` stays. Same test.
  - Before the count (D4/D7): min 10 passes only because the count is over kept providers; the before-count violation is proven by C3's fresh-build case.
- Test: `criterion 1 ...`.

### C2 late addition → STALE exit 4, rebuild drops it, observations untouched
- Before: frozen providers.json built with no list; `--check` prints `OK providers.json`. Add `{name: "Lone Star Plumbing Co"}`. After: `--check` exit 4 stdout exactly `STALE providers.json\n`; rebuild exit 0 without the business; observations bytes equal; `--check` back to OK. Catches: a late addition silently passing preflight.
- Conditions: `--check` single verdict line, no drop lines (D8): asserted by exact stdout equality. Observations not rewritten (no new research): byte equality. Red on base: `Expected: 4 Received: 0`.
- Test: `criterion 2 ...`.

### C3 exclusion under min_providers
- `--check` with min 12 after a late Austin exclusion: exit 3, stdout exactly `MISSING providers Austin\n`. Red on base: `Expected: 3 Received: 0`.
- Fresh build with the list at min 12: exit 1, `HALT: PROVIDER_SEARCH_INSUFFICIENT:` with `Austin` and `1 excluded`. Red on base: `Expected: 1 Received: 0`. This is the before-count condition: counting before the filter gives 12 and builds.
- Condition: a short city with no exclusion keeps main's exit 1 (D8). Case `a city short with no exclusion in it still halts exit 1 under --check`. Green on base (lock). Red under the temporary break that routes every insufficiency to exit 3: `Expected: 1 Received: 3` in `check pel-locks-red-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-exclusion-list/provider-exclusion-list/implementation/check-pel-locks-red-break-1795117721208-3359476.log`.
- Test: `criterion 3 ...` (3 cases).

### C4 client-listed halt and URL halt
- Domain entry `acme-plumbing.example.com` vs client `https://www.acme-plumbing.example.com`: exit 1 `HALT: EXCLUDED_PROVIDER_IS_CLIENT:` naming the entry. Red on base: `Expected: 1 Received: 0`.
- Name entry `acme  PLUMBING` on `config-no-review.json` (no review city): same halt naming the entry. This is the condition "before the no-review early return" (D5). Red on base: `Expected: 1 Received: 0`.
- Domain entry present, Austin `Zilker Drain and Pipe` website `zilker drain and pipe`: exit 1 `HALT: PROVIDERS_SCHEMA_INVALID:` naming the provider. Red on base: `Expected: 1 Received: 0`.
- Deliberate break owed by U1 at implement: remove the client check in `excludedObservations`; the two client cases must turn red. Record the log in `implementation/report.md`.
- Test: `criterion 4 ...` (3 cases).

### C5 no list / outside the canonical layout builds as main
- Canonical layout, no list file: providers.json bytes equal `stableJsonForHash(buildProviders(obs, config, {minProviders: 12}))` and stdout is exactly `wrote <path>\n`. Lock, green on base; red under the break (extra stdout line on a missing file): `- Expected - 1 + Received + 2`.
- `control/` config with a list at its parent: list ignored, bytes equal. Red under the break (unconditional derivation): `Expected: 0 Received: 1`.
- Config not named `satellite-network-config.json` in a `<network_id>` folder: list ignored. Red under the same break: `Expected: 0 Received: 1`.
- Break used: temporary edit to `build-providers.ts` `main` (derive `<dirname(dirname(config))>/excluded-providers.json` unconditionally, filter by name, print a line when absent) and `runCheck` (any `PROVIDER_SEARCH_INSUFFICIENT` → exit 3). Reverted with `git checkout`; never committed.
- Fixture network part: the destination's `checks` (`cheap`, which runs `test:satellite-fixture-network` → `run-fixture-network.ts`, which calls `buildProviders` with no list at `run-fixture-network.ts:196`; the brief names this check as the proof). Command: the configured `cheap` check as printed in `akrogon config`. Size: minutes. Rerun trigger: any change to `build-providers.ts`.

### C6 docs
- Proof: the reviewing seat reads `search-providers.md` (path rule with both conditions verbatim, never record a listed business, top-up only the named city), SKILL.md step 2 and checklist line, and `kit/quickref.md` (exit 3 `MISSING providers <city>`).
- Model-choice reading: the search session's compliance is unproven. No search recorder exists and no fixture list is non-empty in a recorded run. The build filter (C1-C3) is the guarantee. No test holds an expected value for what the model records.
- Function check kept: `repair-rule-text.test.ts` criterion 9 still passes (pins remain). Command: `akrogon run-check --name pel-repair-text -- bun test ./.claude/hooks/tests/repair-rule-text.test.ts`. Size: seconds.

## Verification at implement end

1. `pel-tests` (above): 11 pass.
2. C4 deliberate break red, then restored green.
3. `akrogon run-check --name pel-build-providers -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`: existing behavior.
4. `pel-repair-text` (above).
5. `cheap` check (includes `skills:typecheck`, `skills:scan`, `test:satellite-fixture-network`).

## Credentials and grants

No credential named by the design. `akrogon status provider-exclusion-list` shows no `Missing:` lines. No grant, paid or live operation. Setup note: the worktree needed `bun install --frozen-lockfile --backend=copyfile` (the configured `setup`) before tests ran.

## Limitations kept

- Search-session compliance with the skip and top-up rules is unproven (C6).
- `MISSING providers <city>` names one city per check (D10).
- A list added to a deployed network takes effect only on its next provider build; no migration (signpost 6a).
