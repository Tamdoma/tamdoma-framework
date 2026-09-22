# Brief 1: deterministic boundary (schemas, script, fixtures, tests)

## 1. Goal

Build the deterministic boundary of `arch-discover-providers`: two JSON schemas plus `scripts/build-providers.ts` with library exports and a CLI, proven by a `bun:test` suite over named fixtures. Plan D3, D4, D5, D9, D10.

## 2. Numbered acceptance criteria

1. `schemas/providers.schema.json` validates the design.md `providers.json` shape with `_schema_version` const `"1.0.0"` and rejects each item-2 violation.
2. `schemas/provider-observations.schema.json` validates the design.md observations shape.
3. `scripts/build-providers.ts` exports `buildProviders(observations, config, opts)` and CLI `main(argv, stdout, stderr)`; writes byte-identical output on repeat via `stableJsonForHash`.
4. Two-city fixture: one `Geography` per city, client strictly first in each `order`, repeat run byte-identical.
5. Trailing-client fixture halts `CLIENT_NOT_RANKABLE` with the comparison table on stdout.
6. Valid `operator_ranking` writes the file with that criterion and direction; losing one halts `CLIENT_NOT_RANKABLE`; null client value under the chosen criterion halts.
7. Under-`min_providers` geography halts `PROVIDER_SEARCH_INSUFFICIENT` naming city and count found.
8. No-review-site config writes `{active:false, geographies:[]}`.
9. Every halt prints `HALT: <CODE>: <detail>` to stderr and the CLI exits 1.

## 3. Read-first list

- `W/.claude/hooks/infrastructure/hash-canonical.ts` (`stableJsonForHash`, `sortValue`)
- `W/.claude/skills/arch-define-entity/scripts/generate-persona.ts` (skill script importing hooks infra: copy this import pattern)
- `W/.claude/workflow/scripts/test-satellite-network-blueprint.ts` (Ajv 2020-12 + `ajv-formats` usage to copy)
- `W/.claude/skills/_shared/scripts/check-batch-reads.ts` (TS script style)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`. Skill dir `S` = `W/.claude/skills/arch-discover-providers`.

## 4. Change list and needed interfaces

Create under `S/`: `schemas/providers.schema.json`, `schemas/provider-observations.schema.json`, `scripts/build-providers.ts`, `test/build-providers.test.ts`, `test/fixtures/*.json` (8 files: observations-two-cities, observations-client-trails, operator-ranking-valid, operator-ranking-losing, observations-null-client, config-two-review-cities, config-no-review, observations-under-min).

Binding shapes (design.md, verbatim semantics):

- `Sourced<T> = {value: T, source_url: string, observed_at: "YYYY-MM-DD"}`; `Fact = {claim, source_url, observed_at}`.
- `Provider = {name, website: Sourced<string>, city: Sourced<string>, google_rating: Sourced<number>|null, google_review_count: Sourced<integer>|null, facts: Fact[]}`.
- `Geography = {target_city, providers: Provider[], ranking: Ranking}`; `Ranking = {criterion, direction: desc|asc, evidence: Evidence[], order: string[]}`; `Evidence = {provider, value: number, source_url, observed_at}`.
- `providers.json = {network_id, active, client: {name, website}, geographies: Geography[]}` plus `_schema_version: "1.0.0"`. Inactive: `geographies: []`.
- `Observation = {target_city, name, website, city, google_rating, google_review_count, facts}`; observations file `{network_id, observations: Observation[]}`.
- Invariants per geography: exactly one provider named `client.name`; names unique case-insensitively; `order` a duplicate-free permutation; `order[0]` is client; `evidence` one numeric entry per provider; `order` equals evidence sorted under `direction` with client strictly best. Null rating/count is unavailable data, never ranked or printed.
- `buildProviders(observations, config, opts)` with `opts = {minProviders: number; operatorRanking?: {criterion: string; direction: "desc"|"asc"; evidence: Evidence[]}}`; throws `HaltError(code, detail, table?)`.
- CLI: `bun scripts/build-providers.ts --network-config <path> --observations <path> --output-dir <path> [--min-providers N] [--operator-ranking <path>]`; manual stdlib arg parsing, no new deps. Config supplies `network_id`, `client`, `sites[]` (`site_type`, `target_city`); review cities are distinct `target_city` of `review_or_comparison` sites.
- Ranking: default `google_rating` desc, tiebreak `google_review_count` desc, null sorts last. With override: order from its evidence under `direction`; tie/missing/null-client halts. `min_providers` counts observations per city including the client.

## 5. Do-not, reasons and exceptions

- Do not write SKILL.md, subroutines, kit, blueprint, wrapper, or AREA changes; briefs 2-4 own them. Reason: one unit per worker. Exception: none.
- Do not change any locked ranking or halt semantic; return a mismatch with evidence instead. Reason: plan D3/D5 are locked. Exception: a revised brief from B.
- Do not add dependencies or cross-tree imports beyond hooks infra + Ajv. Reason: minimal diff. Exception: none.
- Do not write anything under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: scope stays inside `S/schemas`, `S/scripts`, `S/test`; locked semantics change only via B's revised brief; no new deps; no `issues/` writes.

## 6. Ordered steps

1. Schemas: write both schema files (criterion 1, 2).
2. Fixtures: write the 8 named fixtures; two-city fixture has 12+ observations per city incl. client with client strictly top on rating; under-min fixture has 3 (criterion 4-8).
3. Tests first: write `test/build-providers.test.ts` covering criteria 3-9; each case reads only its named fixture; run it red with `bun test ./S/test/build-providers.test.ts`.
4. Script: implement library + CLI + `HaltError`; validate with Ajv, write via `stableJsonForHash`; run tests green.
5. Rerun tests twice and diff outputs for byte-identity; run the section 7 command.

Advisory size: about 12 files, under 60 turns (fixtures are trivial writes). Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit red/green uses `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` from `W` (note `./`).

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted red then green runs plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
