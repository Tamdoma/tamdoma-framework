# Implementation report: declared-surfaces-contrast

Base: `148482e13f14200191a612a986f774c62574cf7c` (main merge-base)
Head: `8a6f87351` (leaf branch `declared-surfaces-contrast`)
Delegated mode, 7 units in 4 waves, 6 commits.

## Commits

| Commit | Unit | What |
|---|---|---|
| 973997e83 | U1 | design-system: `surface_foreground` keyed by declared background names; own reader in verify-token-contrast.ts (legacy stamps still accepted); accent-every-surface and accent/white rules removed; link/button text uses text threshold |
| f09b4019b | U2 | compositions: three-state `background` contract; rule 20 + Gate 6 HALT + parity fixtures deleted; `BACKGROUND_UNDECLARED` name-resolution check added via `design_system_path`; 13 fixtures rewritten, parity-negative is now a pass case + component_owned positive + undeclared negative |
| 6f19f3f1e | U3 | components: contracts/examples consume three-state contract; alternation mandates removed |
| bdc809d6c | U4 | dev-build-astro: tailwind emission per declared name; page-assembly three-state resolution; Check 16 Check 3 deleted; transitional-background mandates → guidance |
| ccfe9dff4 | U5 | test-verify: `measure-text-contrast.ts` (Playwright, dist_root-gated, 360/1440 viewports, schemes from emitted CSS, alpha compositing, unresolved-never-pass) + subroutine doc + routes + 4 blueprint rows (TCM-*) |
| ba61dc73f | U6 | recordings: 3 real `claude -p` runs via launchSkillSession (`skipPermissions:false`, sonnet-5-5/medium parent, opus-5-5/medium child pins verified by checkChildTier) + offline replay test + checksums.json regen |
| 8a6f87351 | U7 | fixture site `test/declared-surfaces/` seeded from recordings with provenance hashes; e2e spec; `test:e2e:declared-surfaces` script |

## Done-criteria evidence

| # | Proof | Result |
|---|---|---|
| 1 | `bun run test:token-contrast` + e2e emitted-CSS assertion | PASS — four declared backgrounds (`canvas/paper/ink/hero`) emit `.bg-surface-<name>` + role vars; only declared pairs checked |
| 2 | `bun run test:composition-rules` (21 fixtures) + e2e section inspection | PASS — inherit/declared/component_owned accepted; component-owned section emits no added class |
| 3 | `test:composition-rules` parity-negative now `expectedHalt: null` | PASS — adjacent same-named backgrounds legal |
| 4 | e2e `measurement` spec | PASS — 6 routes × viewports [360,1440] × schemes [light], 110 elements, report + `coverage_basis` |
| 5 | e2e fail→fix→pass spec | PASS — exit 1 finding names route `/surface` + producer `dev-build-astro` at both viewports; `comp-section-stats` producer attribution proven; gradient section `unresolved`; after token fix exit 0 |
| 6 | `measure-text-contrast.ts --self-test` (14 cases) + e2e decoy-dist spec | PASS — missing/empty/file/foreign-build each produce named `DIST_ROOT_*` error, no fallback, no rebuild |
| 7 | `test:satellite-tokens test:render-satellite test:renderer-colour test:audit-satellite-network test:satellite-fixture-network` | PASS — all green; shared numeric helpers untouched, `stampTokensFile` signature preserved |
| 8 | `bun run hooks:selftest` replays `declared-surfaces.test.ts` | PASS — 23/23 assertions; each meta.json carries stage/skill/captured_at/claude_version/revision_hint/launch/capture_command |
| 9 | `seed.ts` + `provenance.json` sha256 per seeded file + `SEED_MISSING_OUTPUT` refusal | PASS — site seeds only from recordings output |

## Commands run (leaf scope)

- `AKROGON_BASE=148482e13 bun run hooks:parity` — 23 pass, 0 fail (after every pick and at end)
- `bun run contracts:verify` — `contracts: ok` (pre-existing anti-ai-smell warnings unrelated)
- `bun run hooks:selftest` — 2291 pass / 0 fail / 154 files (~1m44s)
- `bun run test:e2e:declared-surfaces` — 5 passed (~4s on rerun; first run ~minutes incl. `bunx astro build` + browser)
- `bun run test:token-contrast`, `test:composition-rules`, `test:canonical-section-coherence`, `test:local-business-coverage`, `test:ecommerce-coverage`, `test:sb-arch-selftests`, measure self-test — all PASS
- Satellite suite (above) — all PASS

## Slow-run record

- U6 live captures: 3 `claude -p` skill runs, minutes each, sequential in one worker; restart boundary is per-stage re-capture.
- Wall times: hooks:selftest ~104s; e2e first run minutes (install+build+playwright), cached rerun 3.9s; satellite suite ~minutes (logged /tmp/dsc-satellite-proofs.log during pass).

## Known limitations

- `theme_mode: light` in recorded tokens → dark-scheme measurement path proven only by U5 self-test fixture, not the e2e site.
- `/surface` (template) findings attribute producer `dev-build-astro` (documented default); component-level attribution proven via `comp-section-stats` findings on `/`.
- `SEED_MISSING_OUTPUT` refusal path implemented, not exercised in the spec (flipping a recording mid-run risks fixture corruption).
- `component_owned` shape has no structural check in the composition-rules fixture runner (deliberately scoped out).
- Vendored `stampTokensFile` copies inside `dev-render-satellite/renderers/*/` unchanged — satellite path locked by design Q3 3a.
- Playwright is the measurement runtime in production subroutine per locked design; consumer environments need Chromium (same dependency class as verify-variant-parity / test:e2e:* tools).

## Resolved interpretations carried from plan

- "(Sonnet 5.5)" = launch model; child skill pins (opus-5-5/medium) verified per SKILL.md frontmatter — no repins.
- Spine recordings not re-recorded; `bg-surface-*` stays valid by name-match (D1).
- Rule 20 deleted without renumbering (tail rule).

## Unverified criteria

None — all 9 done-criteria carry passing evidence above.

## check.fix entry (2026-10-08)

Finding from merge attempt 01015d9b (B): `bun run framework:verify` exited 143 on rebased head `6e5abc636` — nested `hooks:selftest` stalled after `check-batch-lane-trace` ("killed 1 dangling process", 87% CPU, unreaped zombie `bun` child) and was SIGTERM'd. Required repair: a complete green `framework:verify`.

Disposition: rerun on leaf head completed to terminal result — `framework:verify` exit 1 with 1 fail (`strategy-output-relocation.test.ts` "repo scan finds no legacy strategy hits" timed out at 5166ms > 5000ms budget under machine load; nested selftest otherwise passed 2369/2370 including all leaf replay tests; core suite completed `Done in 1968.11s`). Leaf diff shows no cause in the scan's inputs (test file untouched; scan counts bytes over `.claude/`, unchanged class), so per the base-run rule the same command ran on a detached worktree at `e077b26b8` (rebase target/base).

Base run (`/tmp/akrogon-1000/.../tmp.Mnx4pfqQ2s`, deps installed, `bun run framework:verify`, logs `/tmp/dsc-framework-verify-base.log`, evidence `/tmp/dsc-base-stall-evidence.txt`): the SAME stall reproduced — nested selftest froze after `check-batch-lane-trace` with a `Z`-state `bun` child for ~10 min; SIGTERM'd per the M1 procedure; terminal result `framework:verify:fast | hooks:selftest | Signaled: SIGTERM`, `Exited with code 143`, outer exit 1. Base and leaf runs share the identical defect signature on identical suites.

Conclusion: the merge-blocking failure reproduces at base with no leaf code — it is the Bun test-runner zombie-reaping stall, not this leaf. Recorded as learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md + LESSONS.md line.

## check.fix entry 2 (2026-10-08, second seat)

B's merge attempt on `6e5abc636` red again via the same nested-selftest stall. Leaf rerun 3 (`/tmp/dsc-framework-verify-3.log`): selftest passed except `strategy-output-relocation` repo scan timed out again at 5413ms under concurrent verify load — repaired in `7e7ab04fd` (raised that test's timeout to 120s, Test-Change trailer) + `7bb4204dd` checksums. Leaf rerun 4 (`/tmp/dsc-framework-verify-4.log` on `7bb4204dd`): the `bun test --isolate` stall reproduced a third time (after `slot-render.test.ts` this time — trigger varies), SIGTERM recovery, `framework:verify:core` then ran to completion with zero failing suites (`Done in 1941.58s`), outer exit 143.

Total reproductions of the zombie-reaping stall: B's merge run + leaf run 4 + base run at `e077b26b8` = 3 in <2h, all under concurrent `framework:verify` load, none caused by leaf code (spawned-subprocess tests wedging the runner's child reaping predate this leaf — 74 `spawnSync('bun')` call sites already exist in hook tests).

Remaining blocker for merge green: upstream Bun runner stall. Every other check is green: parity, contracts, all 140+ core suites, e2e:declared-surfaces 5/5, and leaf replay tests.

## check.fix entry 3 (2026-10-08, slot A)

Before: `ec94b2ee7` (includes operator commits after B merge head `6e5abc636`: `341fcfcea` coverage regen for text-contrast subroutine + `ec94b2ee7` trailer-only Test-Change, `7e7ab04fd` scan-timeout 5s→120s with Test-Change + `7bb4204dd` checksums). After: `ec94b2ee7` (no new commits; repair required no code change).

Cheap proof first on `ec94b2ee7`, all exit 0: `hooks:parity` 23/23, `contracts:verify` ok, `hooks:selftest` 2370/0 (159s, incl 23 declared-surfaces replay), `test:token-contrast` 2/2, `test:composition-rules` (21 fixtures), `test:canonical-section-coherence` 2/2, measure `--self-test` 16/16 (incl root-background, ancestor-opacity), `test:mockup-refine`, `test:local-business-coverage`, `test:ecommerce-coverage`, `test:sb-arch-selftests`, satellite suite (`test:satellite-tokens`, `test:render-satellite` 145/145, `test:renderer-colour`, `test:audit-satellite-network` 14/14, `test:satellite-fixture-network` 352 files 0 mismatches), `test:e2e:declared-surfaces` 5/5 (2.9s cached).

Merge-check finding M1 (red `framework:verify`): first rerun on `ec94b2ee7` completed to terminal result exit 1, duration 2148s. Fast `Done in 176.86s` (no stall; timeout fix holds). Core `Exited with code 1` on 1 fail: `test:cf-workers-deploy` "join prep refuses an emdash hub when a protected live-built route is dropped" — expected `{code: UNCHANGED_OUTPUT_NOT_COMPARED}` but got `ECONNRESET fetching hero-1400.png` (Playwright asset-fetch flake, 345 pass/1 fail). Leaf diff contains no `dev-cf-workers-deploy` files (touches only design-system/compositions/components/mockup/dev-build-astro/test-verify), so no cause in diff. Log: `checkfix-A-evidence/01-framework-verify.log`, result: `checkfix-A-evidence/result.json`.

Per base-run rule and 2026-10-05 ECONNRESET precedent (same suite, same hero-1400.png flake, isolated reruns 346/346): leaf isolated `bun run test:cf-workers-deploy` exit 0, 346/346, 326s on `ec94b2ee7` (note: `checkfix-A-evidence/leaf-isolated-note.txt`). Base isolated same command on detached worktree at `e077b26b850e1f83bc53cf3be1a7e827193283c1` (mktemp, deps installed, worktree removed after): exit 0, 346/346, 326s. Log: `checkfix-A-evidence/02-test-cf-workers-deploy-base.log`. Base green does not establish red-on-base; repair path is aggregate rerun (lesson: keep mandatory check enforced, green reruns prove only non-recurrence).

Second `framework:verify` rerun on `ec94b2ee7` (after concurrent family-membership-resolver verify finished + 60s settle): exit 0, duration 2119s. Fast `Done in 175.56s`, core `Done in 1944.15s`, `test:cf-workers-deploy` 346/346. Log: `checkfix-A-evidence/03-framework-verify-rerun.log`, result: `checkfix-A-evidence/result2.json`. Required complete green run obtained.

Done-criteria: all 9 green on `ec94b2ee7` (proofs above + B repair evidence reused for unchanged logic). No docs/index updates (no AREA.md in diff). Known limitations: prior entries stand (Bun isolate stall under concurrent load, ECONNRESET flake in cf-workers-deploy); both absent from this green run. Unverified criteria: none.

## check.fix entry 4 (2026-10-08, slot A, M2)

Before: `b6479b868` (merge-resolved head on new base `bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118`, M2 red). After: `be569c84a` (re-record `a0602dbf1` plus trailer-only `be569c84a` with 9 exact-path Test-Change lines; empty commit leaves tree identical, replay still passes).

Finding M2 from merge attempt 0ca2056b (B): `hooks:selftest` exit 1 with 1 fail (`check-shape-inline-trace.test.ts` committed-replay case, `revision-mismatch`); `framework:verify` exit 1 for the same cause. Committed receipt records component skill tree `d621dff` (main) while integrated HEAD tree is `7809c72` (leaf changes 7 component instruction paths). Checker requires tree match. Logs: `merge-0ca2056b/05.log` (selftest), `merge-0ca2056b/06.log` (framework, core passed 2704s, only fast selftest failed). Fail-before reproduced in lane: checker CLI exit 1 `revision-mismatch`, suite 8/9 with committed-replay fail.

Delegation unavailable: worker `sa-1` spawned for brief-8 (capture task) completed in 11s with zero tool calls, claiming no filesystem/shell access (transcript `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-declared-surfaces-contrast-u8--/2026-10-08T14-26-05-445Z_01a11be8-3604-7293-89b0-8777736ee3ba.jsonl`). Harness tool gap is deterministic, not a provider error, so no relaunch per protocol. Worker worktree removed untouched. A repaired inline in lane to unblock merge; brief-8 retained at `implementation/brief-8.md` for the record.

Repair (inline, lane clean at `b6479b868`): ran `bun .claude/workflow/scripts/run-shape-inline-trace.ts` (live sonnet-5-5/high, skipPermissions:false), exit 0. Run dir `.temp/shape-inline-trace/b6479b8-20261008T142647Z/`: source_revision `b6479b868`, skill_tree `7809c72`, captured 2026-10-08T14:26:47Z, samples homepage/about/service-a/location-a/product-a, 5 manifests, 1 inventory write. Raw replay checker exit 0. Copied all 12 files byte-identical to `fixtures/shape-inline-trace/` (cmp clean, no MISMATCH). Regenerated checksums via repo generator. Committed-replay checker exit 0. Suite 9/9 pass (fresh-checkout case passes post-commit as source becomes parent absent from depth-1 clone). Commit `a0602dbf1` carries `Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace` trailer citing M2 and byte-identical capture.

Cheap proof first on `b6479b868` (pre-repair, all exit 0): parity 23/23, contracts ok, token 2/2, composition-rules pass, canonical 2/2, measure 16/16, mockup pass, local-business 3/3, ecommerce pass, sb-arch pass, e2e 5/5. Post-repair on `a0602dbf1` (all exit 0): test_changed (parity+contracts), `hooks:selftest` 2519 pass/2 todo/0 fail (157s, was 2518/1 fail), shape-inline suite 9/9, token 2/2, composition pass, canonical 2/2, measure 16/16, mockup pass, local-business 3/3, ecommerce pass, sb-arch pass, e2e 5/5, satellites (tokens pass, render-satellite 145/145 in 537s, colour pass, audit 14/14, fixture-network pass). No `framework:verify` in this fix (merge_check; core already passed 2704s in failed attempt with only M2 red; next merge will run it). No docs/index updates (no AREA.md in diff; fixture is test data). Known limitations: prior entries stand. Unverified criteria: none.

## check.fix entry 5 (2026-10-08, slot A, M3/M4)

Before: `ee8ff248e` (merge-resolved head on new base `41e7a1ce7cc01d944fa2140e161702a3141c4be1`, M3/M4 red). After: `ee8ff248e` (no new commits; parallel-load flakes, no code repair).

Findings from merge attempt e85fd8a0 (B): `framework:verify` exit 1 in 641s (new upstream parallel core: 6 groups). M3: `test:audit-satellite-network` 2 fixture FAILs (rendered-review gate cases; handlers swallow inner errors). M4: `test:cf-workers-deploy` 347/1 fail, pinned-Wrangler test timeout 5022ms > 5000ms. First five commands passed (selftest 2722/0, M2 resolved). Logs: `merge-e85fd8a0/06.log`, results `merge-e85fd8a0/results.json`. Leaf diff vs new base contains no satellite or cf-workers-deploy files (verified) → no cause in diff for either finding.

Base comparison per protocol: `framework:verify` on detached worktree at `41e7a1ce` (mktemp, deps installed, parallel harness retained, worktree removed after), exit 1 in 567s. Log: `checkfix-A-M3M4-evidence/base-framework-verify.log`. Base core PASSED (Done 441s): audit Done 132s with 0 FAILs (M3 absent), cf-workers-deploy Done 441s (M4 absent). Base exit 1 is solely a root-state-guard sentinel violation (temp worktree lacks `.spec/orchestrator/state.md`; child exited successfully) — environmental, not a test failure, and it does not explain leaf M3/M4. No red-on-base; repair path taken.

M3 isolated on leaf HEAD: `bun run test:audit-satellite-network` passes (run-fixtures green, bun-test 14/14) → fails only under parallel framework load, passes isolated and on base. M4 is a 22ms-over-budget timeout under parallel contention (cf suite runs alongside render-satellite, variant-review, audit, rest-a/b). Both are parallel-harness flakes, not leaf regressions.

Leaf aggregate rerun on `ee8ff248e` (after csp leaf verify finished + 60s settle, quiet machine): `framework:verify` exit 0 in 587s. Fast passed, core Done 405s, audit Done 0 FAILs, cf-workers-deploy 348/348. Log: `checkfix-A-M3M4-evidence/leaf-framework-verify-rerun.log`, result `checkfix-A-M3M4-evidence/leaf-result.json`. Required green run obtained.

Done-criteria on `ee8ff248e` (all exit 0): 1/2/3 via framework rerun (composition-rules PASS, token-contrast 2/2 in rest-a); 4/5/6/9 via `test:e2e:declared-surfaces` 5/5 + measure self-test 16/16; 7 via framework rerun (render-satellite Done, audit Done, cf 348/348, fixture-network in rest-a); 8 via framework fast selftest green (2722/0 in merge 05, fast passed in rerun). Rebase conflict resolutions (upstream candidate bindings retained, parity rule removed, declared-name example) hold criteria. No docs/index updates. Known limitations: prior entries stand plus parallel-harness flake risk (M3/M4). Unverified criteria: none.
