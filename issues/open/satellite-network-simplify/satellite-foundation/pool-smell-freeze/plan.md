# Plan: pool-smell-freeze (slot B synthesis, debate off)

Direct synthesis from brief.md + design.md (debate: no). No positions or rebuttals exist.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/_shared/scripts/pool-smell.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts`
- `learnings/LESSONS.md` (2026-09-27 grep-absence self-match; 2026-09-13 bun-test `./` prefix)

## Decisions

- D1: One helper `assertPoolsSmellClean(files)` in `build-pools.ts`, called on staged files after the count checks and before the mkdir/write loop, and in `runCheck` over disk-read files before `OK`. Single validity definition: `--check` green means the build would freeze these bytes.
- D2: Reuse, no copy. `build-pools.ts` imports from `_shared/scripts/pool-smell.ts`. Add two exports there without changing CLI or caller results: `loadPoolSmellBans()` (reads the existing `bansPath`) and `poolCopyGroupsFromData(data)` (extract `copyGroups` body to take parsed JSON; `copyGroups(filePath)` becomes parse plus delegate). Ban-file path and rules live in exactly one place.
- D3: Halt code `POOL_SMELL_FAILED` via `HaltError` (exit 1), same code as the content-prep gate. Detail format `<pools-relative path>: <field>: <rule>`, e.g. `pools/slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-...`. Gate runs before any write, so a halt writes nothing; `--check` never writes.
- D4: Every staged file passes through the helper, including `citations.json` (zero copy groups, always clean). No per-kind exemption list.
- D5: Subroutine states rules by file reference only. `search-pools-citations.md` gains a ban-obedience section naming the `llm-tic-bans.json` path (banned tokens, phrase patterns, repetition threshold) plus a self-check step before writing observations. Zero literal ban values in the markdown.
- D6: Re-record replaces only `fixture-network/00-network/pool-observations.json`, by one real subscription session on `fixture-network/control/satellite-network-config.json`. Committed `00-network/citations.json` is untouched (grep-verified: zero readers; runtime citations come from `execPoolBuild`). Provider observations and operator ranking untouched.
- D7: Criterion-5 test lives in `pools-test.ts` `runPhase` as `assertPoolSmell`, spawning the real `pool-smell.ts` CLI per distinct site geo (prepare-briefs dedup: city|region|country) over artifact pools plus `00-network/providers.json`, failing on nonzero exit or any `POOL_SMELL_FAILED` line. It runs inside `test:satellite-fixture-network`, which is in `framework:verify:core`.
- D8: `build-pools-file.md` documents `POOL_SMELL_FAILED` in both the build and `--check` sections. No other doc carries halt-code or ban-value claims (verified by grep).

## Needed interfaces

- `pool-smell.ts`: `export interface BanFile`, `export function loadPoolSmellBans(): BanFile`, `export function poolCopyGroupsFromData(data: unknown): Array<{field: string; values: string[]}>`. Existing `smellPoolValues`, `scanPools`, CLI unchanged.
- `build-pools.ts`: internal `assertPoolsSmellClean(files: PoolFile[]): void` using D2 imports plus `relative(outputDir, file.path)` labels.

## Acceptance criteria

- AC1 (criterion 1): staged pool with `top-5-...` slug, banned token, or above-threshold repetition each halt with `HALT: POOL_SMELL_FAILED: <path>: <field>: <rule>` and zero bytes written (tree hash unchanged).
- AC2 (criterion 2): three negatives in `build-pools.test.ts` covering the AC1 cases.
- AC3 (criterion 3): subroutine markdown names the ban-file path and the three rule kinds; parsing it yields zero literal banned tokens, patterns, or threshold values.
- AC4 (criterion 4): new `pool-observations.json` from one subscription session; report records session id, transcript path, sha256; `ANTHROPIC_API_KEY` absent during the session.
- AC5 (criterion 5): `pool-smell.ts` CLI over the fixture artifact pools exits 0; `pools-test.ts` asserts it.
- AC6 (criterion 6): `test:satellite-fixture-network`, arch-discover-providers tests, `hooks:typecheck`, `framework:verify` all green.

## Checklist (ordered)

1. `pool-smell.ts`: add D2 exports; existing `pool-smell.test.ts` stays green. (AC1)
2. `build-pools.ts`: add D1/D3/D4 gate on build path and `--check` path. (AC1)
3. `build-pools.test.ts`: three D7-style negatives via `structuredClone` mutation of `observations-pools.json` fixtures, each asserting code 1, `POOL_SMELL_FAILED`, named path/field/rule, and unchanged tree hash. (AC2)
4. `search-pools-citations.md`: ban-obedience section per D5; verify zero literals by scoped read (not a repo-wide grep that self-matches the guarding test). (AC3)
5. `build-pools-file.md`: document `POOL_SMELL_FAILED` in build + check sections. (D8)
6. Re-record session: `ANTHROPIC_API_KEY` unset (print `absent`), subscription only, fixture control config; iterate on `POOL_COUNT_INSUFFICIENT` output per subroutine step 4 until build passes; write `pool-observations.json`; record session id, transcript path, sha256 in `implementation/report.md`. (AC4)
7. `pools-test.ts`: add `assertPoolSmell` per D7; fail code `POOLS_C5`. (AC5)
8. Run AC6 suite; fix only this leaf's regressions. (AC6)

## Docs affected (one line each)

- `search-pools-citations.md`: gains ban-obedience section referencing the ban file (agent instructions).
- `build-pools-file.md`: gains `POOL_SMELL_FAILED` in build and `--check` halt documentation (agent instructions).
- No human-facing doc is affected: no SKILL.md, runbook, README, or schema carries halt-code or ban-value claims (grep-verified).

## Verification (concrete)

- `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` (`./` prefix required).
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts`.
- `bun run test:satellite-fixture-network` (runs build real on the new recording plus `pools-test.ts` smell assertion).
- Manual criterion-5 recipe: after the fixture run, take the artifact root from `.temp/fixture-network-runs/report.json`, write per-geo pool-paths JSON via `networkPoolPaths`, run `bun .claude/skills/_shared/scripts/pool-smell.ts <paths> <artifact>/00-network/providers.json`, expect exit 0.
- `bun run hooks:typecheck` and `bun run framework:verify`.

## Credentials

None. Design names no variable; nothing goes in `.env`. Criterion 4 requires `ANTHROPIC_API_KEY` absent, checked by presence print at session start.

## Open limitation

Subroutine ban obedience is instruction-level; enforcement happens only at freeze. A session can still produce failing observations, in which case the build halts and the remedy is more or cleaner sourced entries, never a hand edit.

## Dependencies

None. research-pools, fixture-network, content-batch are merged.

## Implementation notes (2026-09-28, implement pass)

Refinements only; no locked decision changes.

- N1 (refines checklist 6, serves AC6): replacing `pool-observations.json` moves every planned slug and persona name, so recorded `04-content`, `07-build` and `07-project` bytes stop cohering with real plan output and `contract-test.ts` fails. After the new observations build clean, reseed a run root through `network-plan` (phase-lib `freshCtx` + `runSteps`) and re-run the repo tool `bun fixture-network/tools/record-model-artifacts.ts --artifact-root <dir> --control-root <dir>`. The tool is the only writer of those trees; no hand edits. Grounded in design ownership ("anything the fixture regenerates from it").
- N2 (refines D6/AC4): the re-record session runs as `claude -p` (subscription, non-interactive) with `ANTHROPIC_API_KEY` verified absent first. Follow-up passes use `--resume <session-id>` so the evidence stays one session. The report records session id, transcript path (machine-persistent under `~/.claude`), and observations sha256.
- N3 (refines checklist 1-3, serves AC1/AC2/AC6): the valid test fixture `arch-discover-providers/test/fixtures/observations-pools.json` is smelly under live rules (`poolPhraseKey` strips numerics, so numbered slugs share one key) and stale after plan-script merge `a96cd9eaf` (live derivation draws `family_owned`/`editorial`/`field_veteran`, not `local_expert`/`clinical`; `build-pools.test.ts` is 6 pass 8 fail on main). D1/D4 run the gate over every staged file, so U1 realigns the fixture to live needs (route renames + added entries, all de-smelled) and updates the test's expected paths/counts; no live derivation file changes. Grounded in D4 "every staged file passes through the helper" and AC6 "arch-discover-providers tests green".
