# Plan: content-prep-forecast

Read-only content redo for a changed plan. One computation shared by the forecast call and `prepare-briefs.ts` `main`: the same units, briefs, keep-sets and unfinished evaluation; the forecast reads the projected plan inputs and the real outcome store, and writes nothing.

## Read first

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `main` order: smell gate → ranked-window inventory → `link-rank-windows.json` write → topic facts → per-site `siteInputs`/`resolveSiteIdeas` → request id + fingerprint → ledger ops → `pruneSiteContent` → resume-gated choice/brief/request writes → manifest render → `unfinishedUnits` → batches → `fitRegroup` → `batchLaneMain` create.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `unfinishedUnits(manifestDir, manifest)` is `pending` unless a `complete` record under `requestIdFor(manifest)` survives `revisionsMatch` on current bytes. `liveRequestIds` fingerprints each stored request's `manifest_path`; `inputRevisionFor` hashes `spec_path`/`context_paths` bytes per unit.
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` — `pageBrief` is the one brief construction.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (config order; open sites only when cycles exist), `openCycleSite`, `CycleSite.state`.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `makeRepo`/`writeSite`/`runPrep`/`recordOutcomes`/`allItems`; the `content-forecast` describe added by this leaf's test commit.
- `.claude/skills/write-satellite-content/test/run-in-process.ts` — `runMain` binds repo/spec roots in-process.
- `.claude/skills/AREA.md` (scripts conventions), `docs/reference-index.md` (grounding index).
- `learnings/LESSONS.md` — 2026-10-18 outcome-store idempotency history (records are never deleted; a `complete` only counts while `current`).

## Decisions

D1. One run plan, computed before any write — `prepare-briefs.ts` gains an exported pure `planRun(networkId, opts?: { planRoot?: string }): Promise<PlannedRun>` holding everything `main` computes before its first write: `affected`, `covered` (site → sitemap-driven), `units`, `briefWrites` (`{specPath, absPath, content}`), `keepSets`, `choiceDeletes`, `ledgerOps`, `requestUnits`, `requestId`, `fingerprint`, `smellFailures`, and the `link-rank-windows` doc object. `main` becomes arg-parse → `planRun` → apply: writes `link-rank-windows.json`, runs ledger ops, `pruneSiteContent`, resume-gated choice/brief/request writes, manifest render, `unfinishedUnits`, `fitRegroup`, `batchLaneMain` create — the same write order and bytes as today. `planRun` performs no write and no `rmSync`; the audit doc carries no `generated_at` (apply stamps it at write time).

D2. Prune enumeration is shared — `pruneSiteContent`'s scan becomes an exported `pruneTargets(siteRootAbs, keepSet): string[]` returning the absolute paths it would delete; `pruneSiteContent` reduces to `rmSync` over `pruneTargets`. The forecast's `delete` lists come from `pruneTargets`; no second copy of the five-dir scan.

D3. Plan files are named by one override root — `planRoot` is an optional directory mirroring the network layout (`<planRoot>/<siteId>/...`); every plan-input read resolves through `planFile(planRoot, abs) = existsSync(join(planRoot, rel(abs))) ? override : abs`. Covered reads: per-site `03-ia/sitemap.json`, `04-content/link-plan.json`, `04-content/dilutors.json`, `01-persona/persona.json`, `04-content/editorial-direction.json` (all uses: `siteInputs`, the ranked-window inventory, `windowsBySite`), plus `00-network/citations.json` and `00-network/<FACTS_FILENAME>` (topic facts). Everything else stays real: `providers.json`, pools, ledger/config, page bodies/evidence/weave-manifest, the outcome store, briefs/pages. Answers design question "how the caller names the plan files' location".

D4. The outcome evaluation accepts projected input bytes — `unfinishedUnits(manifestDir, manifest, opts?: { inputBytes?: ReadonlyMap<string, Buffer> })` forwards to `readOutcomes(manifestDir, projected?: { request, inputBytes? })`. When `projected` is passed, its `request` object counts as a live request (id from `requestIdFor(request)`) and its unit index feeds `revisionsMatch`, whose input-path hashing reads `inputBytes` first and falls back to disk; artifact paths always hash disk bytes. Without `opts` both functions keep today's behavior for `prepare-briefs`, `prepare-rendered-review` and `advance-phase` (each loads `unit-outcomes` lazily; the optional parameter changes no call). `unitStatus` unchanged.

D5. Emit = the real run's unfinished set — the forecast computes `unfinishedUnits(artifactRoot, requestManifest, { inputBytes })` where `inputBytes` maps each `briefWrites[].specPath` to its projected content. A fields-only plan change keeps the request id and emits only pages whose brief bytes drift (the `current`/`revisionsMatch` rule); a unit-list change moves the request id and emits every unit of every site, which is exactly criterion 3's sibling arm. The forecast's `emit` is `unit_id` + `unit.path` per unfinished unit, grouped by `group`.

D6. Read-only entry — `.claude/skills/write-satellite-content/scripts/forecast-content.ts` exports `forecastContent(networkId, opts?: { planRoot?: string }): Promise<ContentForecast>` and a `main(args)` (`forecast-content.ts <network_id> [--plan-root <dir>]`) printing the forecast JSON, exit 0/1/2 like `prepare-briefs.ts`. The first consumer is `predeploy-replan-route`'s preview, which imports the function or shells the script. Answers design question "name and shape of the read-only entry".

D7. Forecast shape —
```ts
interface ForecastSite { site_id: string; covered: boolean; emit: { unit_id: string; path: string }[] | null; delete: string[] | null }
interface ContentForecast { network_id: string; request_id: string; sites: ForecastSite[]; refusal?: { kind: 'pool-smell'; failures: string[] } }
```
`sites` lists every `config.sites` entry in config order. `covered` is `cycle === null || firstBuild` (sitemap-driven); an open-cycle site reports `covered: false` with `emit`/`delete` null — the "says so" — while its `resolveSiteIdeas` units still enter `requestUnits` because the request is network-scoped. A pool-smell refusal reports `refusal` and `emit`/`delete` null for every site, mirroring the real run's early return 1.

D8. A site whose ledger cycle is `open` with zero ideas and no weave-manifest (`firstBuild`) is sitemap-driven like a no-cycle site and counts as covered — same code path, same answer.

D9. `requestUnits`/`requestId`/`fingerprint` stay computed inside `planRun` so both consumers hash the identical manifest object; the forecast ignores `fingerprint` (resume bookkeeping only). `emit`/`delete` order: `emit` in `requestUnits` order, `delete` sorted — deterministic for the preview.

D10. Tests live in the existing `prepare-briefs.test.ts` under a `content-forecast` describe plus the recorded fixture `test/fixtures/content-run-baseline/` (50 files, recorded at base `5450d748cf` under `setSystemTime(2026-11-11T00:00:00Z)` and a fixed repo path because handoff/outcome files embed absolute paths). No helpers leave the test file's scope; the new describe carries local `writeBodyDraft`/`writeRepairBrief`/`treeFiles` copies (file already carries this pattern).

D11. No doc change — `.claude/skills/write-satellite-content/SKILL.md` describes routes and gates, not a script inventory; `scripts/` has no index. `predeploy-replan-route` owns documenting the preview call.

D12. No env, grant or producer involvement — `env_names` empty, `grants`/`produces` empty; the forecast is a local read.

Brief vs design: no conflict. Open limitations kept: the forecast reports only sitemap-driven sites (open-cycle sites are named `covered: false`), and pool-smell refusals name the gate, not a projected emit set.

## Conditions checked per decision

| Decision | Done-criterion condition it can break | Case that fails on the violation |
|---|---|---|
| D1 apply order | C1: same files byte-for-byte | Baseline test fails on any write-content drift — shown red at planning by `UNITS_PER_BATCH 8→9` (`check baseline-drift-red`, exit 1: `request.json` `requirements_fingerprint` differs) |
| D1 no-write | C4: read-only call leaves every file byte-identical, no file anywhere | `forecast leaves` — shown red by the stub writing one file under `TMPDIR` (`check forecast-stub-red-nowrite`, exit 1: `forecast wrote under the temp dir`) |
| D2 shared prune | C2: delete list equals the real run's deletions | `forecast answers` arm 2 asserts `site-1.delete` equals the five stale `page-02` paths and post-run disk absence |
| D3 plan root | C5: plan files outside the network; outcomes/bodies real | `forecast answers` stages inputs under `planRoot` only; emit/delete equality to the real run proves the outcome store was read from `artifactRoot` and bodies from real site dirs |
| D4 projected inputs | C2/C3: emit equals `unfinishedUnits` post-write | `forecast answers` arm 1 (title-only → surgical emit, the `inputBytes`/`revisionsMatch` arm) and arm 2 (list change → full re-emit + sibling, the request-id arm); arm-1 request-id check shown red by the stub's `sha256:wrong` answer (`check forecast-stub-red-answers`, exit 1); the locked added-page break shown red in check.fix by omitting `site-1/page-new` from emit (`check fix-omit-added-red`, exit 1 at the arm-2 emit assertion; `check fix-omit-added-green`, exit 0 after restore) |
| D7 covered flag | Design: answer says so for open-cycle sites | `forecast says so` — shown red by the stub (`check forecast-stub-red`, exit 1: `Expected: false, Received: true`) |
| D9 shared request object | C2: forecast request id equals the real run's | `forecast answers` equality of emit sets across arms; a divergent manifest shape shifts the id and fails arm 2 |

All criterion tests are also red at planning for the missing module: `check forecast-tests-red` (exit 1, `Cannot find module '../scripts/forecast-content'`). Deliberate-break cases for not-yet-existing behavior are demonstrated through the stub violations above, per the planned-red rule.

## Criterion → proof

| Criterion | Observation | Test + command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Unchanged run produces base bytes | Whole repo tree after a settled run vs the recorded 50-file snapshot (fixed path + frozen clock) | `content run baseline` via `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'content run baseline'` | seconds | Any edit to `prepare-briefs.ts`, `unit-outcomes.ts`, `page-brief.ts` |
| 2. Changed plan: emit/delete lists equal the real run's | Forecast JSON vs `allItems` of round-2/3 handoffs and post-run disk absence | `forecast answers` via `bun test ... -t 'forecast answers'` | seconds | Any edit to the three surfaces |
| 3. Pages re-emitted on list change, incl. unchanged sibling | Arm-2 `emit` lists every site-1 and site-2 unit; real run emits the same set | same command as C2 (same test) | seconds | same |
| 4. Read-only leaves every file byte-identical, no file anywhere | `treeFiles` snapshot equality over repo root, plan root, and a pinned `TMPDIR` scratch | `forecast leaves` via `bun test ... -t 'forecast leaves'` | seconds | same |
| 5. Plan files outside the network; outcomes/bodies/evidence from real folders | `planRoot` under `os.tmpdir()` feeds all plan inputs; outcome store never exists outside `artifactRoot` | same command as C2 (same test) + `forecast says so` for the no-plan-root call | seconds | same |
| Design: says so for open-cycle sites | `covered: false` + null emit/delete on the cycle site | `forecast says so` via `bun test ... -t 'forecast says so'` | seconds | `resolveSiteIdeas`/`covered` edits |

Existing `checks` (`bun run framework:verify:cheap`) runs at merge per repo config; the plan adds no merge_checks requirement. The full new-test selector once code lands: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t <name>` per test (bun honors one `-t` per invocation).

## Checklist by wave

Wave 1 (independent, ≤3 units):

- U1 `planRun` extraction — owns `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`. Steps: add `planFile` resolver + `opts.planRoot` threading (D3); extract `planRun` returning `PlannedRun` (D1, D9); export `pruneTargets`, shrink `pruneSiteContent` (D2); `main` applies the plan in today's order. Criterion: baseline test green, whole `prepare-briefs.test.ts` suite green.
- U2 projected-input evaluation — owns `.claude/skills/_shared/scripts/unit-outcomes.ts`. Steps: `revisionsMatch`/`inputRevisionFor`/`readOutcomes`/`unfinishedUnits` take the optional `projected`/`inputBytes` path (D4). Criterion: unchanged call sites keep passing (`test:satellite-content`, `run-fixtures` of test-audit-satellite-network compile-clean — `prepare-rendered-review.ts` imports `unfinishedUnits`).

Wave 2 (needs wave-1 interfaces):

- U3 forecast entry — owns `.claude/skills/write-satellite-content/scripts/forecast-content.ts` (new) and the `content-forecast` describe already in `prepare-briefs.test.ts` (test commit landed; only fixes if the interface demands). Steps: `forecastContent` = `planRun` (no apply) → `requestManifest`/`unfinishedUnits` with `inputBytes` → per-site emit/delete via `pruneTargets` → `main` printing JSON (D6–D8). Criteria: all four new tests green.

Units: U1/U2 have disjoint owned paths and no ordering need → wave 1, up to 3 units. U3 imports both → wave 2. Not serial-solo (wave 1 holds 2).

Affected docs: none (D11). `skills:typecheck`/`skills:scan`/`sections:scan`/`lint` cover the new file at merge via `framework:verify:cheap`.

## Grant lines

No grants on this leaf (`grants: []`, `env_names: []`, `produces: []`). No paid or covered launches this pass; no count lines owed.

## Record of reds (kept logs)

- `check forecast-tests-red` → `implementation/check-forecast-tests-red-1794410106381-3001491.log`, exit 1, `Cannot find module '../scripts/forecast-content'` — planned red for all four new tests.
- `check forecast-stub-red` → `implementation/check-forecast-stub-red-1794410160405-3088998.log`, exit 1 — covered flag violation (stub answers `true`).
- `check forecast-stub-red-answers` → `implementation/check-forecast-stub-red-answers-1794410166918-3097062.log`, exit 1 — wrong answer violation (`sha256:wrong`).
- `check forecast-stub-red-nowrite` → `implementation/check-forecast-stub-red-nowrite-1794410190098-3126998.log`, exit 1 — stray temp write violation (`forecast wrote under the temp dir`).
- `check baseline-drift-red` → `implementation/check-baseline-drift-red-1794410194447-3133290.log`, exit 1 — write-content drift (`UNITS_PER_BATCH 8→9`) flips `requirements_fingerprint`.
- `check forecast-stub-red-nowrite` first attempt → `implementation/check-forecast-stub-red-nowrite-1794410169168-3099699.log`, exit 0 — exposed the weak case (write outside snapshot scope); case strengthened to pin `TMPDIR`, then re-shown red above. Temporary edits discarded before commit.

## Setup run this pass

`bun install --frozen-lockfile --backend=copyfile` (configured setup; worktree had no `node_modules`). 807 packages, exit 0.
