# Brief 1: provider exclusion in build-providers.ts (unit U1)

## 1. Goal

Make `build-providers.ts` read a repo-level `excluded-providers.json`, drop listed businesses before the `min_providers` count and the ranking, halt when an entry matches the client, halt on an unparsable website when a domain entry exists, and route an exclusion-caused shortfall under `--check` to exit 3. Plan decisions D1-D10 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/provider-exclusion-list/provider-exclusion-list/plan.md`.

## 2. Acceptance criteria

All paths below are relative to the worker worktree. Skill dir `S=.claude/skills/arch-discover-providers`.

1. All 11 cases in `$S/test/provider-exclusion.test.ts` pass (they are committed; you do not edit them).
2. All cases in `$S/test/build-providers.test.ts` still pass (main behavior unchanged without a list).
3. `bun run skills:typecheck` passes.
4. Deliberate break: with the client check removed from `excludedObservations`, the two `criterion 4` client cases fail. Run it, keep the log, restore the code. Do not commit the break.

## 3. Read first

- `$S/scripts/build-providers.ts` (whole file, ~600 lines).
- `$S/test/provider-exclusion.test.ts` (the contract: exact stdout lines, halt codes, layout).
- `$S/schemas/provider-observations.schema.json` (schema style to copy: draft 2020-12, `$id` under `https://tamdoma.local/schemas/skills/arch-discover-providers/`, `additionalProperties: false`).
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: `$S/scripts/build-providers.ts`, new `$S/schemas/excluded-providers.schema.json`. Nothing else. No shared test resource (tmpdir only). No prerequisite unit. Worktree created at commit: `85292e20fb81798f193759e32f2cfda5c51568f6`.

New schema `excluded-providers.schema.json`: object, required `entries`, `additionalProperties: false`; `entries` array of objects with `additionalProperties: false`, properties `domain` (string, minLength 1), `name` (string, minLength 1), `reason` (string); each item `anyOf: [{"required":["domain"]},{"required":["name"]}]`. Compile it with the module's existing `ajv` like the other two schemas.

In `build-providers.ts` (export the new types and functions):

- `export interface ExcludedProvider { domain?: string; name?: string; reason?: string }`
- `export interface ExclusionDrop { target_city: string; name: string; website: string; entry: ExcludedProvider }`
- `BuildOptions` gains `excluded?: readonly ExcludedProvider[]`.
- D1 `export function exclusionListPath(configPath: string, config: NetworkConfig): string | null`: returns `join(dirname(dirname(configPath)), 'excluded-providers.json')` only when `basename(configPath) === 'satellite-network-config.json'` and `basename(dirname(configPath)) === config.network_id`; else `null`.
- D2 CLI-side reader `readExclusionList(configPath, config): ExcludedProvider[]`: path `null` or file absent gives `[]`; otherwise `readJsonFile` then schema-validate; failure halts `PROVIDERS_SCHEMA_INVALID` naming the path and ajv errors. Returns `entries`.
- D3 matching. Domain: entry `trim().toLowerCase()`, strip one leading `www.`; provider host `new URL(value).hostname.toLowerCase()`, strip one leading `www.`; match when `host === d || host.endsWith('.' + d)`. Never `includes`. Name: `trim()`, replace `/\s+/g` with one space, `toLowerCase()`, then `===`. An entry matches when either of its present fields matches.
- D4/D5/D6 `export function excludedObservations(observations: unknown, config: unknown, opts: BuildOptions): ExclusionDrop[]`:
  1. `validateObservations`, `validateConfig`.
  2. Let `excluded = opts.excluded ?? []`. When any entry has `domain`: parse `config.client.primary_site` and every observation `website.value` with `new URL`; a failure halts `PROVIDERS_SCHEMA_INVALID` with detail `client <client.name>: primary_site <value> does not parse as a URL` or `<target_city>: <name>: website <value> does not parse as a URL`. With no domain entry, nothing is parsed.
  3. Client halt: an entry whose name matches `config.client.name` or whose domain matches the `primary_site` host throws `new HaltError('EXCLUDED_PROVIDER_IS_CLIENT', \`entry ${JSON.stringify(entry)} matches client ${config.client.name}\`)`. The test checks stderr contains the entry's raw field text (e.g. `acme  PLUMBING`), which `JSON.stringify` keeps.
  4. Return one `ExclusionDrop` per matching observation, observation order, with the first matching entry.
  Order of steps 2 and 3 is free; both run before any city logic.
- `buildProviders`: after the existing operator-label check, call `excludedObservations(observations, config, opts)`; this must run before the `reviewCities.length === 0` early return. Group cities from the kept observations only (observations not in the drop list; compare by object identity). Keep `assertGbpValid`/`assertMapsReads` over all observations as now. Return type stays `ProvidersFile`.
- D7 helper `shortCity(observations, config, opts): { city: string; found: number; excluded: number } | null` (pure, may be module-private but `runCheck` and `buildProviders` both use it): first review city in `reviewCitiesOf(config)` order whose kept count is below `opts.minProviders`; `null` when `minProviders` is undefined or none is short. `buildProviders` uses it for the existing halt: detail `${city}: ${found} providers found, below min_providers ${min}` plus ` (${excluded} excluded by excluded-providers.json)` only when `excluded > 0`. The no-list message must stay byte-identical to main.
- D8 `runCheck`: after `validateConfig`, `const excluded = readExclusionList(args.networkConfig, config)`. After the `MISSING maps_read` branch and before the rebuild: `const short = shortCity(observations, config, {minProviders: args.minProviders, excluded})`; if `short !== null && short.excluded > 0` print `MISSING providers ${short.city}\n` and return 3. Pass `excluded` into the rebuild's `buildProviders` options. Print nothing else under `--check`.
- D9 `main` build path: read the list after reading the config (`readExclusionList(args.networkConfig, config)`, config already parsed JSON; validate before use is done inside the build — call `excludedObservations` then `buildProviders` with the same `excluded`; or compute drops after the build succeeds). Before the `wrote` line print, per drop: `excluded <target_city>: <name> (<website>) by domain <d>` or `by name <n>` (the field that matched; domain first if both), plus ` reason <r>` when present, then `\n`. No list or no drop prints nothing extra. Do not print drops when the build halts.
- Update the usage string only if needed; no new CLI flag.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Planned tests are A's. A wrong or still-red planned test is a mismatch you return with evidence. Exception: none.
- Do not change `validateProviders`, the providers or observations schemas, or any other skill. Reason: one-argument callers and locked design. Exception: a revised brief from A.
- Do not edit SKILL.md, kit, or subroutine docs. Another worker owns them in parallel. Exception: none.
- Do not add a CLI flag or config field. Reason: config is hash-locked; the path is derived. Exception: none.
- Never run any `git stash` subcommand. Reason: all worktrees share one stash. To set work aside, commit a WIP commit; before returning, `git reset --soft <creation commit>` and make the unit's single returned commit.
- Do not change scope or an interface on your own; return a mismatch to A with the conflicting requirement, the actual code evidence and the smallest brief correction. Exception: a revised brief from A.
- No commit co-author lines.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Add the schema file (criterion 1, 3).
3. Edit `build-providers.ts` per section 4 (criteria 1-3).
4. Run the commands in section 7; fix until green.
5. Deliberate break (criterion 4): comment out the client halt, run the criterion 4 command, keep the log, restore, confirm green.
6. Make one commit with message `feat(provider-exclusion-list): drop repo-listed providers in build-providers`.

Advisory size: 2 files, under 15 turns.

## 7. Commands

Run each through run-check from the worktree root:

- `akrogon run-check --name u1-exclusion -- bun test ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts`
- `akrogon run-check --name u1-build-providers -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`
- Break: `akrogon run-check --name u1-break-client -- bun test ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts -t "criterion 4"`

## 8. Done-when, evidence and report

Done when criteria 1-3 are green on your commit and criterion 4's break log shows the two client cases failing. Cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
