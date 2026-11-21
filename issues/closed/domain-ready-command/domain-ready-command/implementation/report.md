# Report: domain-ready-command (implement)

Base `23039a695` (AKROGON_BASE, equal to origin/main at both refreshes, so the branch did not move). Committed head `c18fc4dcb`.

Run mode: delegated, one wave with two units (brief-1.md U1, brief-2.md U2). Each worker ran in its own worktree created at `0b5ee44b1`. A cherry-picked them serially and removed both worktrees.

## Commits

| Commit | What |
|---|---|
| `0b5ee44b1` | planned tests (plan.synthesis) |
| `fed2eecb0` | U1, worker commit `320aaf6ea`: `scripts/domain-ready.ts`, the satellite-ledger.ts `writeSiteStateAt`/`writeSiteDomainAt` split, and the package.json unit script line |
| `59d05c3d2` | U2, worker commit `b752fa504`: route docs |
| `c18fc4dcb` | A: post-purchase.md no longer claims "error verbatim" (the code names site and expected status), and the per-network halt list gains `PURCHASE_ACCOUNT_UNASSIGNED` |

## Changed files and reasons

- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` (new): implements D1 and D3-D9.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: D5. The writers take a path, and the old signatures delegate to them.
- `package.json`: D11. `test:cf-domain-purchase:unit` now runs `domain-ready.test.ts`.
- The route docs, as listed in the D2, D10 and D12 sections of plan.md: per-network.md, per-site.md, adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md, post-purchase.md and SKILL.md.

## Proof

Every result below ran on commit `c18fc4dcb` unless stated otherwise.

| Criterion | Test | Command | Result |
|---|---|---|---|
| C1-C5 | `test/domain-ready.test.ts` (9 cases) | `akrogon run-check --name proof-unit -- bun run test:cf-domain-purchase:unit` | `check proof-unit: 0 …/implementation/check-proof-unit-1795173400411-3589683.log`, 76 pass, 0 fail |
| C6 | `C6: route texts …` in purchase-domains.test.ts; `every markdown launch line of the seven token readers …` in check-domains.test.ts | same run | green |

Worker runs (U1, on `320aaf6ea`):
- `check u1-domain-ready: 0 …/check-u1-domain-ready-1795173266260-3563517.log`
- `check u1-typecheck: 0 …/check-u1-typecheck-1795173286025-3564876.log`

Worker run (U2, on `b752fa504`):
- `check u2-doc-pins: 0 …/check-u2-doc-pins-1795173215599-3487824.log`

### Deliberate breaks per plan condition

U1 ran each break once and reverted it. The green rerun after the reverts is `check u1-domain-ready-after-breaks: 0 …/check-u1-domain-ready-after-breaks-1795173350181-3585310.log`.

| Condition | Break | Red log | Red output |
|---|---|---|---|
| C1(a) approval and attempts kept | terminal log built without `...log` | `check-u1-break-c1a-1795173321338-3581799.log` | `expect(log.approval).toEqual(APPROVAL)` |
| C1(b) index holds every site | index rebuilt over the sites written this run | `check-u1-break-c1b-1795173321875-3581935.log` | index rows `[site-1, site-2]` expected |
| C2 no outside call | `domain_ready` logs sent through the lookup | `check-u1-break-c2-1795173322442-3582085.log` | `expect(stub.calls).toEqual([])` |
| C3 domain write lands | domain write skipped | `check-u1-break-c3-1795173322990-3582243.log` | `NETWORK_INCOMPLETE (site-1: POST_PURCHASE_VALIDATION_FAILED)` |
| C4(a) no write before halt | log written before the lookup | `check-u1-break-c4a-1795173323536-3582375.log` | log bytes differ |
| C4(b) ready sites not called | ready skip removed | `check-u1-break-c4b-1795173324075-3582573.log` | `site-2: SATELLITE_ILLEGAL_SITE_TRANSITION` |
| C4(c) other sites continue | first site halt rethrown | `check-u1-break-c4c-1795173324496-3582705.log` | expected `NETWORK_INCOMPLETE`, got `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT` |
| C5(a) lock before any call | lock taken after the lookup | `check-u1-break-c5a-1795173325057-3582814.log` | expected `PURCHASE_LOCK_HELD`, got `NETWORK_INCOMPLETE` |
| C5(b) transition before lookup | check moved after the lookup | `check-u1-break-c5b-1795173325619-3582939.log` | the lookup list contains site-1 |
| C5(c) refused run keeps lock | acquire inside `try` | `check-u1-break-c5c-1795173326174-3583144.log` | `existsSync(lock)` false |

All logs are under `implementation/`.

Deviation, C1(b): the planned break "rebuild over the work set only" cannot go red. `sitesNeedingPurchase` keeps ready sites in the work set, so skipped site-2 is a member. The break used instead is "rebuild over the sites written this run", which shows the same failure: the skipped site's row is missing.

C3 and C4(b) go red through the run's own halt (the D6 check and the transition rule) before the test's own assertion.

## akrogon verify

`akrogon verify` on `c18fc4dcb`: `verify leaf c18fc4dcb…: red`, wall time 18s. The red check is `checks.cheap` (log `check-cheap-1795173419884-3590314.log`). The only failing script is `test:satellite-fixture-network`:

```
STEP_FAIL chain-per-site-design-check: CHAIN_DESIGN_CHECK_FAILED: site-2 exit 1: RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)
```

The leaf's diff touches no renderer, chain or fixture-network file (`git diff 23039a695...HEAD` lists only dev-cf-domain-purchase files, satellite-ledger.ts and package.json). The host Bun is 1.4.5, while `renderers/1.18.1/runtimes.json` lists only 1.4.4.

- Retry with the same command through run-check: `check cheap-retry: 1 …/check-cheap-retry-1795173453670-3604360.log`. Same failure.
- `akrogon verify --known-red`: `verify leaf 23039a695…: red` and `verify known-red c18fc4dcb…: pass`, wall time 18s. Base log: `check-cheap-1795173474205-3615093.log`.
- Judgment: agree. The red is not a real test title (`(script)` output), so I read both logs whole. Both end by the runner's own verdict (`framework:verify:cheap exited with code 1`) and were not killed. In both, the only script that exits non-zero is `test:satellite-fixture-network`, with the same STEP_FAIL. Every other script passes on both. The head shows no failure the base lacks, and the leaf's diff has no plausible cause. The base log's `lint` lines are warnings, not a failing script.
- Filed per seed-issue Lifecycle filing: https://github.com/Tamdoma/tamdoma-framework/issues/768

The leaf's own criterion proofs pass on their own (table above).

## Implementation notes

None beyond plan.md.

## Known limitations

- An interruption can leave the confirmed registration log ahead of the purchase ledger. As of the F2 repair, the finishing command refuses to advance that site until purchase-domains.ts reconciles the ledger. The same confirmed log remains available for reconciliation. See the repair proof in review-B.md.
- An existing-mode site that crashed between its log write and its state write repeats the lookup and overwrites its own adoption log on the next run. No spend is lost, because a log with `approval` is refused.
- `writeSiteStateAt` throws a plain Error on an illegal transition. The command checks the transition first, so this is only reachable if a concurrent writer changes the state mid-run, and then it stops the run.
- These carry over from plan.md: the D10 `auto` branch has no implementation, TTLs are null, there is no poll bound, `test:e2e:satellite-update-replay` was not rerun (paid), and existing networks are not migrated.

## Unverified criteria

C6's prose meaning is not checked by a string test: the rerun loop, one check per run and "complete only on DONE". B judges these by reading the docs.

No grant was used. No paid or live call was made.

## check.fix 2026-11-20 (red merge handoff)

Input: review-B.md "merge handoff". Attempt `d3c95dd1-1f70-4129-82aa-8e57fcf02f0c`, rejected head `2fb67fd26`, rebase target `23039a695`. Recorded failing output: `test:satellite-fixture-network` in `framework:verify:cheap`, `STEP_FAIL chain-per-site-design-check: … RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)`. Merge `--known-red` failed because the merge-scope base holds an earlier green receipt `c1275897-…`.

Refresh: fetched origin. origin/main is still `23039a695`, so the branch did not move. Head `2fb67fd26`.

Reproducing command: `akrogon run-check --name merge-red-fixture-network -- bun run test:satellite-fixture-network`.
- Rejected head `2fb67fd26`: `check merge-red-fixture-network: 1 …/implementation/check-merge-red-fixture-network-1795174498378-48480.log`, with the same STEP_FAIL.
- Base `23039a695` (temporary detached worktree, removed after): `check merge-red-fixture-network-base: 1 …/check-merge-red-fixture-network-base-1795174512635-52509.log`, with the same STEP_FAIL.

Cause: the host Bun is 1.4.5, and `.claude/skills/dev-render-satellite/renderers/1.18.1/runtimes.json` lists only `1.4.4`. The leaf's diff touches no renderer, runtime table, fixture runner or stage runner. The base receipt `c1275897` predates the host's Bun 1.4.5, so it no longer describes the base on this host.

No repair. Making the check pass needs either renderer 1.18.1 expectations proven on Bun 1.4.5, or a Bun 1.4.4 host. Both are outside this leaf's owned surfaces. Editing `runtimes.json` by hand would bypass a runtime function check without the proof it guards. This is tracked as Tamdoma/tamdoma-framework#768 (open).

Blocker:
- Input: `test:satellite-fixture-network` (merge check `framework:verify`).
- Attempted: `akrogon verify --attempt d3c95dd1-…` (B), then the reproducing command above (A).
- Identity: local host, Bun 1.4.5.
- Error: `RENDERER_RUNTIME_UNTESTED`.
- Owner: the operator, or the leaf that fixes #768.
- Operator action: land the #768 fix on main (record renderer 1.18.1 expectations on Bun 1.4.5), or run the merge on a Bun 1.4.4 host, then re-dispatch this leaf to merge.

The leaf's own proofs still stand on `2fb67fd26`: `check domain-ready: 0` (12 cases) and `check c6: 0` (59 cases) from B's repair, and the purchase-skill suite passed with 79 unit tests.
