# implement report — predeploy-replan-route (slot A, serial-solo)

Base: `46f03ccc3a` (origin/main at refresh). Head: `1d3e01ab8b` — `feat(predeploy-replan-route): one replan route on the plan run`, on top of `cdd2673241` (committed criterion tests).

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — new `networkLiveStatus(networkId, config, ledger, artifactRoot)`: the single liveness test (D1/D2). `deployed` = `deployedSiteIds` (completed `09-deploy` entry or current snapshot; `SNAPSHOT_INVALID` propagates); `pendingDeploys` = config sites holding `09-deploy/deploy_pending.json` by presence only; `live` = either non-empty.
- `.claude/skills/_shared/scripts/site-draws.ts` — `PreviewArgs.live?: boolean`; absent, computed through the same `networkLiveStatus`. The simulated ledger drops `update_cycles` when not live so every downstream read (`effectiveIdeas`, `openCycleSite`, site-cap tally) sees the fresh path (D10). Callers that do not pass `live` keep working via the computed default.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `planRun` gains `opts.ledger`; a caller may bind the staged/proposed ledger; the schema check still binds it (U2).
- `.claude/skills/write-satellite-content/scripts/forecast-content.ts` — `forecastContent` passes the `ledger` opt through to `planRun` (U2).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — the route and commit split (D2–D12, D16):
  - `runPlan` reads the ledger, computes `networkLiveStatus`, refuses `PLAN_NETWORK_LIVE` naming the pending holders (or deployed sites) before any write — no scratch, no failed entry. Live + cycles keeps the update path.
  - Fresh route: `proposedLedger = {...ledger, update_cycles: []}` binds every read (hash checks, `affectedSites`, `effectiveIdeas`, site-cap tally, input_hash); `withdrawn_dilutors` is filtered out of every slug's eligible set before `allocateEligibleDilutors`.
  - `planSites` is compute-then-commit: personas stage under a `mkdtemp` stage dir (removed in `finally`), idea decisions apply through the injected `onLedger` (real `updateNetworkLedger` on a run, in-memory proposed copy on preview), stale eligibility axis is collected for preview instead of thrown, and it returns `{ stagedBySite, deliverables, outputHash, nameDraws, fitStaleAxis }`.
  - Commit order: `cycle-drop` ledger mutation → `rename:<siteId>` `.plan-tmp` renames → `choices-delete` (`04-content/update-choices/` per affected site) → `phase-entries`. Each boundary is a `planKillPoint`; `setPlanKillProbe` is the test hook (D9).
  - `--preview` (valueless flag in `parseFlags`) returns a plain-text report: `route:`, per-site `name:`/`address:`/`pages:` diffs (masked JSON compare), `content redo:` emit/delete lists from `forecastContent` bound to the staged plan files (`planRoot = stageDir`) and the proposed ledger, `links waiting:` on a stale axis, `dropped records:` for the early records a fresh run removes, `withdrawn_dilutors kept: <n>`, and `result: no change` when nothing would move. No `$` anywhere.
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — after publishing the labeled config, init now writes the same bytes to the canonical `networkConfigPath(networkId)` (`<control>/satellite-network-config.json`) that `planRun`, the swap opener and the preview's content redo resolve through `lib/network-paths`. Production gap found while wiring the forecast.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — route, commit order, `--preview` report and refusal documented (D13).
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — c5 renamed a drawn record (the original appended-clone fixture was luck-dependent: a larger pool doesn't guarantee the new record lands in a picked combination). Committed in `1d3e01ab8b` with `Test-Change:`.
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`, `appended-page-records-e2e.test.ts` — `09-deploy` completed entries anchor the cycle fixtures' update route under the new liveness gate; same semantics as the test commit's `markDeployed`. Committed in `1d3e01ab8b` with `Test-Change:`.

## Commands run and results

All output kept under `<leaf>/implementation/`:

- `akrogon run-check --name cheap` — `check cheap: 0` (`check-cheap-1794418563697-2973897.log`): install, `akrogon guard own-modules`, `framework:verify:cheap` all green on `1d3e01ab8b`.
- `akrogon verify` — `verify leaf 1d3e01ab8bdc3d6186dcce2db699e1fee07b8d45: green`.
- Criterion proofs, each `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan c<N>:'` on `1d3e01ab8b`, all exit 0:
  - `check replan-c1: 0` … `check replan-c11: 0` (`check-replan-c1-1794418608041-3073405.log` … `check-replan-c11-1794418617557-3083824.log`).
- Targeted regressions on `1d3e01ab8b`: `bun test .claude/skills/arch-plan-satellite-network/test/` — 254 pass / 0 fail; `bun test .claude/skills/write-satellite-content/test/` — 833 pass / 0 fail; `bun test .claude/workspaces/seo/satellite-network/test/` — 192 pass / 1 fail (`font gate at the browser boundary`, flaky on this host: same test red on the base commit and green on a standalone rerun; unrelated to this leaf's surfaces).
- Refresh: branch rebased from `8f33da9f14` to `46f03ccc3a` before commit; prior head `60c0d37eb` → `cdd2673241`, no conflicts.

## Known limitations / unverified criteria

- None. Every c1–c11 proof is green on the committed head; c8 is the live-update guard and stays on the update path unchanged.
- The preview's `content redo:` reports `refused (pool-smell)` when the sandbox lacks page bodies the smell check reads; that is the real forecast answer, not a plan defect.

## check.fix (2026-11-11) — B's Handed-to-A proof repairs

Base before pass: `46f03ccc3a`. Refresh: rebased onto `origin/main` `c4c0a819c9`; prior head `71096f7259` → `0e1f85a2f2`, no conflicts. AKROGON_BASE now `c4c0a819c9`. Prior reviewed base/head for B's re-check: base `46f03ccc3a`, head `71096f7259`; handed-off base `c4c0a819c9`, head `0e1f85a2f2`.

Repairs (review-B `Handed to A` list; plan notes appended in `plan.md` 2026-11-11):

- **B-F7 (c10)** — `e7a562abd2`: `network-plan.ts` gains `rename-file:<siteId>:<relPath>` (inside the rename loop) and `ledger-write` (inside `appendPlanEntries`) kill points; new `test/replan-kill-child.ts` runs the same `runPlan` in a real bun child and self-SIGKILLs at the named point; c10 replaces thrown-error arms with six real-kill arms and keeps the masked comparison. Red evidence: `check fix-c10-break: 1` (`check-fix-c10-break-1794420661891-2123204.log`) with `planKillPoint('choices-delete')` removed — arm expects SIGKILL, gets exit 0. Green: `check fix-c10: 0` (`check-fix-c10-1794420652067-2093010.log`).
- **B-F9 (c5)** — `3c6f0fb748`: c5 retains per-site page sets, parses the preview's `+`/`-` lists per site, and compares both with the writing run's actual sitemap delta plus the recomposed set. Red: `check fix-c5-break: 1` (`check-fix-c5-break-1794420683770-2178386.log`) with the report's dropped-page loop removed. Green: `check fix-c5-green: 0` (`check-fix-c5-green-1794420687644-2183812.log`), rerun `check fix-c5: 0` (`check-fix-c5-1794420756966-2303323.log`).
- **B-F3 proof + B-F8 (c2)** — `0e1f85a2f2`: `seedEarlyRecords` gains `viaFinalize` — pending ideas resolve through the real `finalize-network` main on written choice files (AC6.3/AC6.4 recipes: swapped body, valid null choice, generation-stamped evidence, content manifest); c2 uses `setupForecastNetwork` and compares each site's emit/delete paths in the report against `forecastContent` after the proposed plan lands. Red: `check fix-c2-break: 1` (`check-fix-c2-break-1794420842192-2414263.log`) with the report's emit/delete line loops removed. Green: `check fix-c2: 0` (`check-fix-c2-1794420836907-2406861.log`), rerun `check fix-c2-green: 0` (`check-fix-c2-green-1794420845353-2419008.log`).

Proofs on the committed head `0e1f85a2f2`:

- `check fix-planner: 0` (`check-fix-planner-1794421129579-2749347.log`) — `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/`: **259 pass, 0 fail**.
- `check fix-types: 0` (`check-fix-types-1794420929973-2525582.log`) — `bun run skills:typecheck`.
- `akrogon verify` — `verify` receipt reuse on the identical tree `40e50a2f` (same file contents as verified head `1bdc721174`; receipt `8a2dd8b4-d69f-4f7e-805f-28dc5313f0bc`) (includes `test:satellite-fixture-network` and `test:browser-owner`, both green).

## check.fix (2026-11-11, second pass) — remaining F7 coverage

Re-check finding: c10's six samples missed most write steps. Repaired in `19b123cb09` on the same base `c4c0a819c9`; head now `19b123cb09`.

- `network-plan.ts` adds `rename-tmp:<siteId>:<relPath>` (between the temp write and its rename) and `ledger-mutation:cycle-drop` / `ledger-mutation:phase-entries` (inside `updateNetworkLedger`'s mutate callback, lock held).
- c10's arm list covers every staged file boundary plus the tmp gap on both configured sites (33 arms including the mixed `link-plan`/`dilutors` pair), and kills inside both locked mutations leave the stale `ledger.json.lock`; the arm asserts the writer is dead, performs the documented `rm` cleanup, reruns, then masked-compares.
- Red evidence: `check fix-c10-full-break: 1` (`check-fix-c10-full-break-1794421548054-3555673.log`) with `planKillPoint('rename-tmp:…')` removed — arm gets exit 0 instead of SIGKILL.
- Green: `check fix-c10-full: 0` (`check-fix-c10-full-1794421537651-3489848.log`) and rerun `check fix-c10-final: 0` (`check-fix-c10-final-1794421587115-3568748.log`), 2555 expects each.
- Suite: `check fix-planner2: 0` (`check-fix-planner2-1794421842248-3881293.log`) — 259 pass / 0 fail on `19b123cb09`.
- `akrogon verify` — `verify leaf 19b123cb0937d9f6e3b3f0c888ee6c6f7c409aed: green`.

## check.fix (2026-11-11, merge-red pass) — attempt 97c8128e failures M1–M3

Rebased head `a95f2d1bac` (merge's applied rebase, top supplied); repairs land on head `9844951c8`, base `f754f69c54`.

- **M1 (satellite-anatomy/page-records-e2e)**: repro `check m1-repro: 1` (`check-m1-repro-1794423247186-2002768.log`) — `PLAN_FIT_STALE`, fresh route replanned the unanchored peer. Repair `854edb69c2`: completed 09-deploy entries anchor the four cycle sites. Green: `check m1-fix: 0` (`check-m1-fix-1794423590191-2353049.log`), 1896 expects.
- **M2 (entity-identity/editorial-identity-e2e)**: repro `check m2-repro: 1` (`check-m2-repro-1794423250784-2007045.log`) — `PERSONA_INVALID`, legacy peer read as fresh. Repair `9844951c89`: 09-deploy anchors for all five sites. Green: `check m2-fix: 0` (`check-m2-fix-1794423604502-2366507.log`), 574 expects.
- **M3 (hooks:selftest/fixture-weave-recorder-repair)**: repro `check m3-repro: 1` (`check-m3-repro-1794423276606-2010802.log`). Diagnosed leaf-caused, not base-red: base `f754f69c54` runs `check m3-base: 0` (`check-m3-base-1794423314445-2050342.log`). Cause: network-plan → forecast-content → prepare-briefs puts prepare-briefs's eager `ajv.compile` (ignored `uri` format, no ajv-formats) on the recorder child's stderr. Repair `7f9dd1ca03`: validator compiles on first call; first validation is byte-identical. Green: `check m3-fix: 0` (`check-m3-fix-1794423547173-2287156.log`), 11/11.
- `akrogon verify` — `verify leaf 9844951c892c14fa96bb97c34b779f97b15747b6: green`.


## B review evidence supplement — 2026-11-11, M1–M3 exact reproductions

These are B's additional runs, not inferred arguments for A's earlier logs. Original rejected merge: `akrogon verify --attempt 97c8128e-a451-4a1c-a317-0e3e94c80fee`, running `bun run framework:verify`; exit 1, `check-verify-1794423048965-1249566.log`. Rejected base `f754f69c54aa31453fb02f5f576787cc4e747573`, head `a95f2d1bac2ed9bce290981ffff8bd1fd13d1919`. Repaired base is unchanged, head `9844951c892c14fa96bb97c34b779f97b15747b6`.

For the following exact command templates, `ROOT` is `/var/tmp/akr-1000/6855/f5f1033e/replan-review-hi7_6ppr/rejected` for red, and `/home/ivan/.akrogon/worktrees/framework/predeploy-replan-route` for green. Each template was expanded with that literal directory in `sh -c`; `COLOR` was replaced with `red` or `green` in the check name. The rejected checkout was detached at the rejected head. Setup there ran under the printed install lock with `bun install --frozen-lockfile --backend=copyfile`, exit 0 (`check-rereview-red-setup-1794423891515-2666709.log`). The repaired checkout had the same setup completed before the planner run. The temporary rejected checkout was removed after collecting the evidence.

```sh
akrogon run-check --name rereview-m1-COLOR -- sh -c 'cd ROOT && bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts'
akrogon run-check --name rereview-m2-COLOR -- sh -c 'cd ROOT && bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts'
akrogon run-check --name rereview-m3-COLOR -- sh -c 'cd ROOT && bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts'
```

All logs below are under `implementation/`, read back using `akrogon log`.

- **M1:** rejected `check-rereview-m1-red-1794423893020-2669354.log`, exit 1, 6 pass / 1 fail. The real-chain test fails with `HALT: PLAN_FIT_STALE: page-records-e2e-2026-q1/dilutor-eligibility.json: pages differs`. Repaired `check-rereview-m1-green-1794423890962-2666780.log`, exit 0, 7 pass / 0 fail, 1,896 assertions.
- **M2:** rejected `check-rereview-m2-red-1794423894644-2670992.log`, exit 1, 1 pass / 1 fail. The mixed-peer real-chain test fails with `PERSONA_INVALID` on the legacy peer's missing editorial identity and old schema version. Repaired `check-rereview-m2-green-1794423893157-2668712.log`, exit 0, 2 pass / 0 fail, 574 assertions.
- **M3:** rejected `check-rereview-m3-red-1794423920542-2672926.log`, exit 1, 9 pass / 2 fail. Both named recorder tests receive the two ignored `uri` format warnings instead of empty stderr. Repaired `check-rereview-m3-green-1794423918238-2671215.log`, exit 0, 11 pass / 0 fail, 307 assertions. The guarded hooks runner and its arguments are preserved, narrowed only to the failing file. No stderr assertion was changed.

Additional checks on the repaired head:

```sh
akrogon run-check --name rereview-planner -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/
akrogon run-check --name rereview-schema -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'prep rejects a composed brief the page schema refuses'
```

Planner: `check-rereview-planner-1794423836278-2532684.log`, exit 0, 259 pass / 0 fail, 7,578 assertions, including all c1–c11 outcomes. Schema refusal: `check-rereview-schema-1794423782677-2560725.log`, exit 0, 1 pass / 0 fail, 4 assertions. The latter confirms first-use compilation still rejects an invalid composed brief. Required leaf checks retain current green receipt `48a4eea5-5855-4b6d-b9b1-b9bee4673f9e` on the repaired head and same base (`check-cheap-1794423640523-2391712.log`). These narrow reproductions clear the four reported failures; the aggregate merge suite remains for the next merge attempt.
