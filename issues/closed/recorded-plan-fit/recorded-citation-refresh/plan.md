# Plan: recorded-citation-refresh

## Decisions

- D1: Recorded detection uses `isPlanRecorded(preLedger)` from `.claude/skills/_shared/scripts/site-draws.ts` — the marker recorded-fit-pages owns (ledger `phase_log` holds a completed `network-plan` entry). `main` reads it once after `validateConfig` and branches both `--check` and build before `planSites`/`expectedFiles` run. No second marker.
- D2: Recorded check runs in `build-pools.ts` beside `runCheck`: `readPoolFile` + `checkPoolFile(..., 'FROZEN_POOLS_INVALID')` + `assertPoolsSmellClean` on `citations.json` alone, then `parityGate` mode `check`. It never iterates `expectedFiles`, never computes pool needs, never inspects `pools/`, and skips the `EMPTY` branch (a recorded network missing `citations.json` is `FROZEN_POOLS_INVALID: file missing`, not EMPTY — EMPTY is the pre-plan signal). Success prints the existing `OK <n> files pass` shape.
- D3: `parityGate`'s `cycles.length > 0` early return is deleted. It was the update-cycle escape hatch; recorded selection (D1 marker inside `fitPageSelection`) already delivers recorded `sitemap`/counts, so the evidence verdict, facts verdict and `shortageLines` run on every recorded network, update cycles or not. `parityGate` and the unplanned path are otherwise untouched.
- D4: The `citations.json` body inside `buildFiles` is extracted to a module-level `citationsPoolFile(outputDir, citations)` returning the `{citations, sources, item_sources}` body; `buildFiles` and the recorded build share it (design's Open-for-the-plan answer).
- D5: Recorded build (`runRecordedBuild`): `readJsonFile` + `validateObservations` + `network_id` match + `checkObservationsNonEmpty`, unchanged. Then: read the frozen `citations.json` body via `readPoolFile`; `fresh` = `observations.citations` filtered to URLs absent case-insensitively from frozen `citations`; `assertCitationsAccepted({...observations, citations: fresh})`; build the new entries' file via `citationsPoolFile`; merged body = `{...frozen.body, citations: [...frozen.citations, ...new.citations], sources: [...new Set([...frozen.sources, ...new.sources])], item_sources: {...frozen.item_sources, ...new.item_sources}}`; `checkPoolFile(merged, 'POOLS_SCHEMA_INVALID')` + `assertPoolsSmellClean([merged])`; atomic write `citations.json` only (`tmp + rename`), print `wrote <path>`. When `fresh` is empty: print one line naming the no-op, write nothing — no byte-rewrite of an already-bound file. No `expectedFiles`, no `buildFiles`, no parity scratch copy, no `providers.json`/persona/sitemap reads. Frozen citations are never re-probed; `pools/` is never touched; non-citation observations arrays are ignored on this path.
- D6: `main`'s catch clause gains the same `HALT:`-prefixed `Error` translation `dilutor-fit.ts` uses (`error.message.startsWith('HALT: ')` → stderr, exit 1). `recordedFitSites` throws plain `HALT: ...` Errors on missing/unloadable sitemaps; without this they crash with a traceback instead of a halt line.
- D7: `pool-parity.test.ts` `'update rebuild previews candidate pools with the existing peer state'` is rewritten to the recorded contract with a comment naming recorded-citation-refresh as the reason: under an open cycle, `--check` must now report the evidence verdicts (not exit 0), and build must append citations rather than rebuild pools. Its old unplanned assertions live in the file's other tests.
- D8: `fit-helpers.ts` gains `writeEligibilityOnly(configPath, outputDir, ledgerPath, judgmentsOrNow, now?)`: the `writeEligibility` body minus `writeSeededFacts`. Needed to observe the fit-bound/facts-stale intermediate state criterion 4 names. `writeEligibility` becomes `writeEligibilityOnly` + `writeSeededFacts`.
- D9 (docs, criterion 7): `SKILL.md` subroutine-table `use when` and Process step 2/6 gains the recorded-refresh route: on a recorded network the exit-4 verdicts resume at `finalize/dilutor-fit`/`finalize/topic-facts`, a citation-pool widen runs `discovery/search-pools-citations` first (citations only — no EMPTY condition, no other pool kinds), then `finalize/build-pools-file` appends new citations, then fit, then facts. `search-pools-citations.md` gains the refresh mode: on a recorded network only `citations` entries are gathered (other arrays written empty), the build appends them instead of building `pools/`. `finalize/build-pools-file.md` exit-code paragraphs get the recorded-network reading (check validates `citations.json` only; build appends accepted new citations, writes nothing else). `kit/quickref.md` flow text gets the same one-line recorded reading. Runbook `rebalance_dilutors` widen-fit sentence and `predeploy_dilutor_swap` paragraph state the order: citations refresh → `finalize/dilutor-fit` → `finalize/topic-facts` → rerun the remedy. (`predeploy_dilutor_swap`'s `PREDEPLOY_NO_CANDIDATES` halt currently names no remedy; the same widen order is added.)

Design/brief conflict note (none blocking): design names `checkPoolFile`+`assertPoolsSmellClean` on citations then "evidence verdict, facts verdict and shortageLines on the recorded pages and counts" — implemented via the existing `parityGate` (D2/D3) rather than a second copy, so the verdict vocabulary, exit-4 lines and shortage gate stay single-sourced.

## Read-first

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `main`, `runCheck`, `parityGate`, `buildFiles` citations block, `checkPoolFile`, `assertCitationsAccepted`, `citationRejection`
- `.claude/skills/_shared/scripts/site-draws.ts` — `isPlanRecorded`, `recordedFitSites`, `fitPageSelection`, `drawSeedHash`, `readPlanCitations`, `dilutorDigestCount`
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `staleAxis` (axes order: config, citations, pages), `evidenceVerdict` inputs, `eligibleBySlug`, `fitInput`, `buildEligibilityFile`
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput`, `writeJsonFile`, HALT:-string error convention
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `boundFactsInput`, `factsStaleAxis` (config, pages, citations, captures)
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` + `fit-helpers.ts` — sandbox, `writeAllEligible`, `writeEligibility`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — `control/satellite-network-config.json`, `00-network/pool-observations.json` (219 citations), `00-network/citations.json` (fixture artifact; sandbox rebuilds pools)
- `.claude/skills/arch-discover-providers/schemas/citations.schema.json`, `pool-observations.schema.json`
- `.claude/skills/_shared/scripts/pool-smell.ts` — `copyFields` (citations untouched by smell groups; `citations` is not a copy field)

## Needed interfaces

- `isPlanRecorded(ledger)` — exists, `_shared/scripts/site-draws.ts`
- `fitPageSelection({config, config_hash, artifact_root, ledger})` — exists; recorded branch already binds sitemaps
- `readPoolFile`, `checkPoolFile`, `assertPoolsSmellClean`, `assertCitationsAccepted`, `itemSourcesOf`, `sourcesOf`, `stableJsonForHash` — all in-module or imported already
- `citationsPoolFile` — new extraction (D4)
- `writeEligibilityOnly` — new helper export (D8)

## Waves

### Wave 1 — U1: criterion tests (owns `test/pool-parity.test.ts`, `test/fit-helpers.ts`)

- New `'recorded network: undersized frozen pools pass --check on citations and evidence'` (C1): stage → build → init → `runPlan` → `writeAllEligible` → truncate `pools/name-topics.json` `topics` to `[]` → `checkPools()` expects code 0.
- New `'recorded build appends only new citations, then --check names fit then facts'` (C2+C4): observations file rewritten to empty pool arrays + one new probed citation + one case-duplicate of a frozen URL; `buildPools()` code 0; `citations.json` gains exactly one entry (frozen `item_sources` keys preserved, `observed_at`/`source_url` from the observation); every `pools/**` byte and every `01-persona`/`03-ia` artifact byte-identical (snapshot hashes before/after); then `checkPools()` = 4 `STALE citations` → `writeEligibilityOnly` → `checkPools()` = 4 `STALE citations` (facts now the only stale artifact; eligibility re-bound) → `writeAllEligible` → `checkPools()` = 0.
- New `'recorded build gates probes on new urls only and writes nothing on reject'` (C3): observations = one case-duplicate citation whose `probe` is broken (status 404) + one new citation with a failing probe (`bot-check`) → code 1 `POOLS_SOURCE_REJECTED` naming the new URL, `stderr` does not name the frozen URL; `citations.json` bytes unchanged. Then observations = frozen-bad-probe duplicate only → code 0, file unchanged.
- Rewrite (D7) `'update rebuild previews candidate pools with the existing peer state'` → `'recorded network under an open cycle reports the fit verdict and appends citations without touching pools or peers'` (C5, plus C2 byte-preservation under cycles): stage → build → init → `runPlan` → `writeAllEligible` → open `cycle-1` on site-1 → snapshot `pools/` + peers `01-persona/persona.json` + `03-ia/sitemap.json` → mutate `pool-observations.json` (empty pools + 1 new citation) → `buildPools()` = 0 → pools/peers byte-identical, citations +1 → `checkPools()` = 4 `STALE citations` (early return would print 0 — the red signal) → `rm dilutor-eligibility.json` → `checkPools()` = 4 `MISSING dilutor-eligibility.json` → `writeAllEligible` → `checkPools()` = 0.
- Shared test resource: the `pool-parity-` temp sandbox (fixture-network + memory hosting ledger). No other wave touches it.

### Wave 2 — U2: build-pools.ts recorded paths + U3: docs (parallel; disjoint paths, no shared resource)

U2 owns `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (D1–D6). Depends on U1 landed (tests committed first per the skill rule).

U3 owns `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/discovery/search-pools-citations.md`, `subroutines/finalize/build-pools-file.md`, `kit/quickref.md`, `.claude/workspaces/seo/satellite-network/runbook.md` (D9). Depends on U1 (locked test semantics) but not on U2's bytes — doc wording follows D9 text.

## Criterion → proof

| C | Observation | Command (via `akrogon run-check`) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `checkPools()` exit 0, no `FROZEN_POOLS_INVALID`/`POOL_DRAWS_FAILED` on a recorded sandbox whose `pools/name-topics.json` was truncated to `[]` post-plan | `bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'undersized frozen pools'` | minutes | any diff to `build-pools.ts` or `site-draws.ts` |
| 2 | `citations.json` +1 entry; `pools/**`, `01-persona`, `03-ia` bytes equal; case-duplicate skipped | `bun test --isolate .../pool-parity.test.ts -t 'appends only new citations'` | minutes | D4/D5 diff |
| 3 | exit 1 `POOLS_SOURCE_REJECTED` naming only the new URL; zero writes | `bun test --isolate .../pool-parity.test.ts -t 'gates probes on new urls'` | minutes | D5 diff |
| 4 | `checkPools()` exit 4 `STALE citations` (fit), still `STALE citations` after `writeEligibilityOnly` (facts), 0 after `writeAllEligible` | same test command as C2 | minutes | parityGate/verdict diff |
| 5 | open cycle: exit 4 `STALE citations` post-append, 4 `MISSING dilutor-eligibility.json` after delete — never early-0 | `bun test --isolate .../pool-parity.test.ts -t 'open cycle'` | minutes | D3 diff |
| 6 | existing unplanned tests stay green (criterion 1+4, 2+4, 3+4, 5, 6 in `pool-parity.test.ts`; `build-pools.test.ts` suite) | `bun test --isolate ./.claude/skills/arch-discover-providers/test/` | minutes | any script diff |
| 7 | doc diff review: the named files state citations→fit→facts→remedy order | `git --no-pager diff` on the D9 files | seconds | doc diff |
| all | blocking check | `bun run framework:verify:cheap` (wraps `test:satellite-fixture-network` etc.; `test:provider-discovery` runs in verify:rest-b) | minutes | final |

No `merge_checks` or whole-suite requirement is added beyond the brief; `framework:verify:cheap` is the configured blocking `checks` command the design names.

## Condition checks against the decisions (per the synthesis rule)

- C1 "below today's need must not be consulted": D1+D2 branch before `planSites`/`expectedFiles`; the T1 test truncates a file `checkPoolFile` would reject on size — a decision that still iterated `expected` fails the case. Red on main: recorded check does not exist, `FROZEN_POOLS_INVALID size 0 below need` exits 1. (Recorded in red-run output below.)
- C2 "skip URLs already frozen case-insensitively": T2's case-duplicate (frozen URL in different case) must not appear twice in `citations.json`; a decision that dedupes case-sensitively or not at all fails the merged `checkPoolFile` uniqueness case the test observes via the written file.
- C3 "probe gate on accepted-new only, writes nothing on reject": T3 asserts the frozen URL's broken probe is not named and the new one is; a gate-before-filter order names the frozen URL in the detail and fails the case. Byte-compare after halt proves no write.
- C4 "exit 4 names fit then facts through the existing vocabulary": T2's three-check chain (post-append `STALE citations` → eligibility-only reseed still `STALE citations` → full reseed 0) fails if `parityGate` skips the facts verdict or if build rewrites both artifacts bound.
- C5 "update cycles must not bypass the verdicts": T4 asserts 4/`STALE` and 4/`MISSING` where D3's deleted early return would print 0; that single deleted line is exactly what the red run shows on main.
- C2/C3 "write only citations.json": T2 snapshots `pools/**` + persona + sitemap bytes before/after; T3 compares `citations.json` bytes after the rejected run. A decision that runs `buildFiles` or the scratch parity copy fails on byte-diff or on the rewritten-observations `POOL_COUNT_INSUFFICIENT`.
- Time-sensitivity: none — no expectation depends on wall-clock; `observed_at` values are fixed strings.
- Human doc checklist: SKILL.md, search-pools-citations.md, build-pools-file.md, quickref.md, runbook.md (one line each in D9). No agent file is affected.

## Red-run evidence (recorded at plan time)

Command: `akrogon run-check --name 'recorded-tests-red' -- bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'recorded'` → `check recorded-tests-red: 1` (log `implementation/check-recorded-tests-red-1793657929629-1641544.log`). Four tests, all red on the unmodified script:

- T1 (C1): exit 1 `HALT: FROZEN_POOLS_INVALID: qa-questions.json: size 0 below need 38` — the issue's reproduction: a recorded network's check consults today's pool needs and halts.
- T2 (C2+C4): exit 1 `HALT: POOLS_SCHEMA_INVALID: name-topics.json: sources array is empty` — today's build requires every pool kind in the observations; the citations-only refresh input cannot build.
- T3 (C3): exit 1 at `expect(rejected.stderr).not.toContain(frozen.citations[0].url.toUpperCase())` — the probe gate rejected `HTTPS://WWW.NSF.ORG/... -> http-status-404`, i.e. gate-before-filter gates a URL already frozen; the case shows the forbidden ordering directly.
- T4 (C5+C2 under cycles): exit 1 on the same `name-topics.json: sources array is empty` halt — under an open cycle the recorded build path does not exist, so the verdict/append contract cannot run.

No other check ran or failed in this pass.
