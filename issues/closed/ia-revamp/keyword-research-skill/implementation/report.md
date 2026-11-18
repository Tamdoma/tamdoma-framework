# Implementation report: keyword-research-skill

Slot A, implement, 2026-11-15. Mode: delegated (`implement: subagents`; wave 1 holds U1 and U2).

## Refresh

- 2026-11-15 start: `git fetch origin` and `git rebase origin/main`. The branch was already on `origin/main` `8939bc9980`, so the branch did not move. Head `fcbaeb6550` (test commit).

## Grant count lines

Prior use in earlier artifacts: `plan.md` records DataForSEO $0.00 and 0 requests, and 0 recorded skill runs.

## Wave 1 (U1, U2)

- U1 worker commit `62fedc9e9e`, landed as `49a43f5dbf` by cherry-pick. Scripts, settings, `regions` key, `readLocationRows`. Worker checks: `check u1-stage1: 0` (10 pass), `check u1-national: 0` (2 pass), `check u1-typecheck: 0`, `check u1-lint: 0`, plus `business-facts-check` and `business-record-lane` tests 40 pass. Dry pipeline on Buffalo in `$TMPDIR` (deleted): area `New York,United States 21167`, 12 offerings, towns 15/4/5, `Buffalo Niagara` refused, `North Buffalo (Buffalo)` unresolved, 73 pages, merge refusals byte-identical.
- U2 worker commit `a06f09bde6`, landed as `bb76c8d6f7`. SKILL.md, 8 subroutines (the routes name 8 distinct files; brief-2 said 9 by miscount), orchestrator row, domain-routing row, regenerated deps and coverage. `check u2-contracts: 0`, `check u2-scan: 0`.
- After each pick: `check w1-u1-pick: 1 .../check-w1-u1-pick-1794778033988-401031.log` and `check w1-u2-pick: 1 .../check-w1-u2-pick-1794778035200-401778.log`, both 14 pass and 9 fail. The 9 reds are the 8 recording-replay cases (`ENOENT phrases/<case>/run/...`, recordings come in U4) and C7 (blueprints, U3).
- Worker choices recorded for review:
  - U1-L1 (D4): a GBP secondary category seeds an offering when its stripped name contains the offering name or an alias as a whole word. D4 said "match". Exact equality would only repeat an existing seed.
  - U1-L2 (D4): an industry with no solution record exits `MISSING_BUSINESS_DATA` instead of seeding the bare industry name.
  - U1-L3 (D12): `merge-office` takes only the entries' `city/<city>/` and `town/<office>/` pages and ignores the rest, since a targeted `phrases.yaml` also carries `home`.
  - U2-L1: `halt.md` has no recovery steps for `PLACE_NOT_IN_LIST`. Stage 1's record lane refuses a `read_place` missing from the lists, so the code is reachable only through a hand edit.
  - U2-L2: on route `targeted`, the returned `phrases_path` is the merged `<deliverable_dir>/phrases.yaml`.

## Wave 2 (U3)

- U3 worker commit `fbc0b333a9`, landed as `c4b161b03c`. The `keyword-research` phase is in all three blueprints with body sections. Worker: `check u3-c7: 0`, `check u3-contracts: 0`, `check u3-blueprints: 0` (92 tests across the 7 suites).
- A's follow-up `79e2d627e3`: the worker noted each blueprint's Required Skills table did not list the new skill, which the diff made stale. A added the row in all three.
- After the pick: `check w2-pick: 1 .../check-w2-pick-1794778185997-468978.log`, 39 pass and 8 fail. Only the 8 recording replays are red.

## Cheap proof before the slow runs (head `79e2d627e3`)

- `check cheap: 0 .../check-cheap-1794778219230-476700.log` (wall 21 s)
- `check verify-libraries: 0 .../check-verify-libraries-1794778222524-493887.log`

## Wave 3 (U4)

- U4 worker commit `1090af5b20`, landed by cherry-pick. Driver `capture-phrases.ts` and README stage 2 section. `check u4-lint: 0`. The typecheck had no errors in the new file (`check u4-typecheck: 2`, 502 errors that already exist elsewhere in `tsconfig.tests.json`). A stubbed-session run reached a RESOLVED draft and a valid handoff for all three cases with no launch.

## Captures (A, IN10)

Grant check before each launch: the operation (`keyword-ideas`, `search-volume` via `integrations/dataforseo`, inside the recorded `arch-research-keywords` run), the target `api.dataforseo.com`, the identity (framework `.env` names via `--env-file`, values not read) and the fixtures (Buffalo, national, e-commerce) match `grants[0]` and `grants[1]`. `akrogon status` prints no `Missing:` line.

- Count line 1, before launch: grants[1] recorded skill runs, bound 3, 0 used so far, unit run. grants[0] DataForSEO, bound $3.00 / 100 requests, $0.00 / 0 used so far. Case `buffalo`. Command: `akrogon run-check --name capture-buffalo -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo`
  - After launch: exit 0 (`check capture-buffalo: 0 .../check-capture-buffalo-1794778749339-698153.log`, run `7716658a-d407-4824-9a4a-4fdaf6a003b7`, wall 158 s). Session `4066b29e-858f-486e-8fa8-a11f52489c8e`, model cost $0.79 (Sonnet parent and Opus child). DataForSEO: 4 requests, $0.36 (3 keyword-ideas, 1 search-volume, from the manifests). Running totals: 1 of 3 runs, $0.36 and 4 of $3.00 and 100 requests. The first keyword-ideas call failed with ENOENT before any request ($0, not a request).
  - Replay on that recording: `check replay-buffalo: 0 .../check-replay-buffalo-1794778769549-773065.log`, all 9 Buffalo and stage 1 cases pass.
  - Bug B1 found by this run: `discovery/keyword-volume` passed `/.spec/...` to the integration runner, which reads it as a filesystem path, so the first call failed and the model retried with a relative path. Fixed in `15618c20f4`: run from the project root with the leading `/` removed. The fix changes a model-facing input, so the Buffalo case is re-recorded after the other two (run 4, a warning past the 3-run repeat bound; its saved answers are reused at $0). No reproduction test: the defect is in subroutine text, and the recorded transcript is its evidence.
  - Log note N-L1: the model wrote "Route `default` carries no entries" although the four route subroutines were injected and run in order. The SKILL.md planning wording is the repo's standard block (`arch-create-wireframe:209-211`). Not changed.
- Count line 2, before launch: grants[1] bound 3, 1 used, unit run. grants[0] bound $3.00 / 100, $0.36 / 4 used. Case `national`. Command: `akrogon run-check --name capture-national -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case national`
  - Launch 2 attempt 1: `check capture-national: 1 .../check-capture-national-1794778839120-799115.log` (run `b5879f0a-d845-440e-b826-03957896b4df`, 1 s). `createReplayConsumer` refused the dirty tree (untracked `phrases/`) before any session or DataForSEO call, so no paid stage was reached and no use is counted. A committed the Buffalo recording as `5140fea45e` and relaunched with the same count line.
  - Launch 2 attempt 2, after launch: exit 0 (`check capture-national: 0 .../check-capture-national-1794779016675-812749.log`, run `6ecd6040-3368-4c3a-8dd2-122b209389d4`). Session `a3684e07-452d-43b4-b029-a0a43a8e4951`, wall 126 s, model cost $0.70. DataForSEO: 1 request, $0.09 (keyword-ideas only; `volume-tasks.json` was `[]`). Running totals: 2 of 3 runs, $0.45 and 5 of $3.00 and 100 requests. Replay: `check replay-national: 0 .../check-replay-national-1794779027664-832238.log`, 5 pass. The log again says the route "carried no subroutine entries" (N-L1). Its grouping took two check rounds: after reading the build output, the model moved three broad or garbled terms to unfit.
- Count line 3, before launch: grants[1] bound 3, 2 used, unit run. grants[0] bound $3.00 / 100, $0.45 / 5 used. Case `ecommerce`. Command: `akrogon run-check --name capture-ecommerce -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case ecommerce`
  - After launch: exit 0 (`check capture-ecommerce: 0 .../check-capture-ecommerce-1794779170051-834993.log`, run `084e0b2c-e9df-48b9-ae6a-99040b0adcd7`). Session `e1504416-de1d-4e0b-b5c5-063c74552cad`, wall 123 s, model cost $0.68. DataForSEO: 1 request, $0.09 (no search-volume call). Running totals: 3 of 3 runs, $0.54 and 6 of $3.00 and 100 requests. Replay: `check replay-ecommerce: 0 .../check-replay-ecommerce-1794779183580-842393.log`, 3 pass. One grouping round.
- Count line 4, before launch: grants[1] bound 3, 3 used, unit run. This run passes the 3-run repeat bound: warning recorded, continuing under the lifecycle rule because B1's fix made the Buffalo recording stale. grants[0] bound $3.00 / 100, $0.54 / 6 used, and this run is expected to reuse the 4 saved Buffalo answers at $0. Case `buffalo` (re-record). Command: `akrogon run-check --name capture-buffalo-2 -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo`
  - After launch: exit 0 (`check capture-buffalo-2: 0 .../check-capture-buffalo-2-1794779344547-843029.log`, run `62f8ae55-568e-4f60-a3c8-1029e3416c14`). Session `2140ae5b-b2e6-44ae-9d50-37714a1101bb`, wall 139 s, model cost $0.82. DataForSEO: 0 new requests, $0 (log: keyword-ideas reused 3, search-volume reused 1). `meta.json` `dataforseo` shows $0.36 / 4 because it sums every manifest in `answers/`, and those include the first run's seeded manifests. No ENOENT this time, so B1's fix holds. Committed as `89fd5b3cac`.
  - Final totals: 4 model runs (bound 3, one past it with a warning, $3.02 model cost total). DataForSEO $0.54 and 6 requests (bound $3.00 / 100).

## Spine (criterion 9) on `89fd5b3cac`

- `check spine: 0 .../check-spine-1794779361434-848897.log`: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`, 23 pass, 0 fail.

## Condition cases shown red (plan C1-C8), head `89fd5b3cac`

Each edit was applied, its case run through `akrogon run-check -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t <case>`, and the edit discarded with `git checkout`. The worktree was clean afterwards. Log names are `check-red-<name>-*.log` in this folder.

| Condition | Violation edit | Result | Failing assertion |
|---|---|---|---|
| C1 no phrase outside a record service | `buildPhrases` heads from every assigned term, not the group | `check red-C1-group: 1` | `buffalo-ny/ants head volume is the highest reported` (fires before the `inside its group` check) |
| C1 recorded model inputs current | `ideas_cap_per_area` 300 -> 299 | `check red-C1-cap: 1` | `recorded model candidates are current` |
| C2 all null -> record name | head rule returns the top term when all null | `check red-C2-null: 1` | `toMatchObject` |
| C2 within one bucket | bucket distance `< 1` | `check red-C2-bucket: 1` | `toMatchObject` |
| C3 refused region never read | office-city refusal removed | `check red-C3-refuse: 1` | `recorded plan is current` (the plan-equality gate fires before the `regions` check) |
| C3 highest wins, none -> bare | homepage always the bare term | `check red-C3-bare: 1` | `toEqual` on the reported-50 homepage |
| C4 town term is the business-type term | town term = `homepage.term`, recorded answers | `check red-C4-term-alone: 0` | green as traced in plan C4: region null, so `homepage.term` equals `main_term` |
| C4 (same, plan's implement check) | same edit, plus a temporary C4 test edit replaying the reported-50 answers | `check red-C4-term-reported50: 1` | `toBe` on `town.term` |
| C4 control | the temporary test edit only | `check red-C4-control-reported50: 0` | green, so the red above comes from the product edit |
| C5 halt writes nothing | `plan-keywords.ts` writes `ideas-tasks.json` before the area check | `check red-C5-write-first: 1` | `toEqual([])` on the out folder |
| C5 read_place wins | inference first | `check red-C5-infer-first: 1` | `toEqual` on the area |
| C6 products never seed | `products/sample-products/` added to the e-commerce folders | `check red-C6-products: 1` | `recorded plan is current` (plan gate before the slug list) |
| C8 only that office replaced | `offices` replaced wholesale | `check red-C8-wholesale: 1` | `toEqual` on the other offices |
| C8 refusal leaves file unchanged | `merge-office.ts` writes the entries before validating | `check red-C8-write-first: 1` | `toBe` byte equality |

Note N-R1: in C1-group, C3-refuse and C6-products an earlier assertion in the same case fails first. In C3 and C6 that is the recorded-plan equality, which compares the whole plan including `regions` and the offering slugs, so it catches the same violation.

## Refresh at implement end

- `git fetch origin` and `git rebase origin/main`. Base moved `8939bc9980` -> `c283301670` (trust-facts-record U1, U2 and its tests). Head moved `89fd5b3cac` -> `9133bcfb46`.
- Conflicts, each resolved by keeping both sides:
  - `stages.json`: main's longer records provenance plus this leaf's stage 2 row.
  - `ia-spine.test.ts`: header comment with main's trust lines plus this leaf's stage 2 lines.
  - `admin-add-business-records/SKILL.md`: the `facts/market.yaml` line with `regions` plus main's new `facts/trust.yaml` line.
  - `business-facts.ts`: main's trust types, keys and `readTrustFacts` plus this leaf's `LocationRow`, `regions`, `MAX_REGIONS` and `readLocationRows`. `readLocationNames` stays derived from `readLocationRows`.
  - `ia-spine/README.md`: main's trust fixture lines plus the stage 2 section.
- Re-record judgment: main added `facts/trust.yaml` to all three case business folders, and the business folder is a listed re-record trigger. No re-record was made. `arch-research-keywords` has no reference to `trust` (grep found none in its folder), the recorded child transcripts open only `business/info.md`, and the replay's recorded plan and candidates equality still holds (spine below).
- Test citations after the rebase: the rebased frozen paths `ia-spine.test.ts` and `stages.json` are last touched by `be1c6ffcd5`, which carries `Test-Change:` trailers for both.

## Proofs on the committed head `9133bcfb46` (base `c283301670`)

| Command | Result |
|---|---|
| `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check spine-rebased: 0 .../check-spine-rebased-1794779520871-858820.log`, 28 pass (23 of this leaf plus main's 5 trust cases) |
| blueprint suite (plan C7, 7 files) | `check blueprint-suite: 0 .../check-blueprint-suite-1794779534295-860058.log`, 92 pass |
| `bun run hooks:verify-libraries` | `check verify-libraries-rebased: 0 .../check-verify-libraries-rebased-1794779534604-861335.log` |
| `trust-facts`, `business-facts-check`, `business-record-lane` tests (the merged `business-facts.ts`) | `check business-facts-rebased: 0 .../check-business-facts-rebased-1794779536465-861412.log`, 66 pass |
| `akrogon verify` (every `checks` command on a fresh checkout, including `framework:verify:cheap` with `contracts:verify`, `skills:scan`, typecheck and lint) | `verify leaf 9133bcfb461a218d914df2949780bf2cbf816af0: green`, wall 21 s |

## Criteria

| # | Proof | Evidence |
|---|---|---|
| 1 | `Buffalo: one head term per record service ...` on the re-recorded Buffalo run (session `2140ae5b`) | spine green. Red: C1-group, C1-cap |
| 2 | `a service whose candidates all report null volume ...`, `a record name within one Ads bucket ...` | spine green. Red: C2-null, C2-bucket |
| 3 | `Buffalo homepage: refused office-city region ...` (run answers, the dataforseo-keyword-commands `search-volume-live.json`, and reported 50) | spine green. Red: C3-refuse, C3-bare |
| 4 | `each Buffalo office town gets the homepage head term ...` (15, 4 and 5 towns, North Buffalo unresolved) | spine green. Red with reported 50: C4-term-reported50. Green control. |
| 5 | three `national:` cases (recorded run `a3684e07`, several countries, market `read_place`) | spine green. Red: C5-write-first, C5-infer-first |
| 6 | `e-commerce: phrases seeded from its categories ...` (recorded run `e1504416`) | spine green. Red: C6-products |
| 7 | `the keyword-research phase sits after info-gathering-research ...` plus the blueprint suite and `contracts:verify` | spine, blueprint suite and verify green |
| 8 | `the targeted merge replaces only the named office entries ...` (no model run) | spine green. Red: C8-wholesale, C8-write-first |
| 9 | `stages.json lists the phrases stage as real` plus every stage 2 case on the three committed recordings | spine green |

Bug fix B1 (`1d526d88de` after the rebase, was `15618c20f4`): its evidence is the first Buffalo transcript (ENOENT, then a model retry) against the re-record (no ENOENT). It has no test, because the defect was in subroutine text.

## Changed files and reasons

- `.claude/skills/arch-research-keywords/`: new skill (U1 scripts and settings, U2 SKILL.md and 8 subroutines). B1 fix in `subroutines/discovery/keyword-volume.md`.
- `.claude/skills/admin-add-business-records/{SKILL.md,scripts/business-facts.ts}`: `facts/market.yaml` `regions` key (D6) and `readLocationRows` (U1).
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`: `keyword-research` phase, Phase 1k section and Required Skills row (U3, A).
- `.claude/workflow/orchestrator.md`, `orchestrator/domain-routing.md`, `skill-dependencies.yaml`, `.claude/hooks/tests/context-loading-coverage.md`: skill registration and regenerated indexes (U2).
- `.claude/hooks/tests/ia-spine.test.ts`, `fixtures/ia-spine/stages.json`, Buffalo `geo-areas.md` and `facts/market.yaml`: planning-time tests and inputs.
- `fixtures/ia-spine/scripts/capture-phrases.ts`, `fixtures/ia-spine/README.md`: capture driver and stage 2 docs (U4).
- `fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/`: the three recorded runs.

## Known limitations

- K1: the recorded `answers/` hold the raw DataForSEO keyword-ideas bodies, about 36 MB of JSON in total (Buffalo 19 MB, e-commerce 12 MB, national 4.7 MB). They are kept whole because the replay rebuilds the plan and candidates from them.
- K2: `merge-office.ts` does not recompute `service/` hub pages. It prints `hub not recomputed` lines instead (plan N6).
- K3: worker choices U1-L1 to U1-L3 and U2-L1, U2-L2 (Wave 1 above).
- K4 (N-L1): both recorded logs say the resolved route "carried no entries" although the route's subroutines ran in order. This is the wording of the repo's standard planning block, unchanged.
- K5: model runs used: 4 against the grants[1] bound of 3. The 4th re-recorded Buffalo after B1, with a warning written before launch. Model cost $3.02 total. DataForSEO $0.54 and 6 requests of $3.00 and 100.

## Unverified criteria

None. Every criterion has a green proof on `9133bcfb46`.

## Handoff

- The first `akrogon phase ... check.review` was refused: `.claude/hooks/tests/context-loading-coverage.md` (a generated table under `tests/`, one new row from U2) had no `Test-Change:` citation. A trailer-only commit `20792bc3bd` cites it. The tree is the same as `9133bcfb46`, which the verify receipt covers.
- Handed-off base `c283301670`, head `20792bc3bd`. Moved to `check.review`.
