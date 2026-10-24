# Implementation report: pool-parity

Base: `07c25cf8a` (AKROGON_BASE = origin/main). Head: `f8ab4705c`. Refresh: fetch clean, branch already up to date on the remote tip — no rebase moved.

## What landed

`build-pools.ts` now fails exactly when `network-plan`'s draws would fail on the same pools. One `parityGate` runs `previewSiteDraws` then the `dilutor-eligibility.json` gate. Build mode validates candidate bytes materialized under a `mkdtempSync` scratch `00-network` (plus `providers.json` copied from the real dir when present) before any write. `--check` runs the same gate over the frozen files: draw failures halt `POOL_DRAWS_FAILED` (`<site_id>: <CODE> <detail> [need <n>] [have <n>]`, `<site_id>: independent: ...`, `<site_id>: blocked`), uncertified previews halt `POOL_DRAWS_UNCERTIFIED`, fit evidence verdicts print `MISSING|STALE|INVALID` on stdout with exit 4, and bound-artifact shortages halt `POOL_FIT_SHORTAGE` (`<site_id>/<slug>: subject <s> need <n> candidates <m>`). Update-mode ledgers skip the fit gate. `main` is async; EMPTY (3), usage (2), `OK` (0) unchanged.

## Changed files and reasons

- `dc48ed8f4` `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — parity gate, async main (U1).
- `a265484cd` `subroutines/finalize/build-pools-file.md`, `SKILL.md` — exit-4 verdicts route to `finalize/dilutor-fit`; new halt codes documented (U3).
- `64e431c5e` 11 test/fixture files — await async `main`, seed eligibility before `--check` (real pipeline order), `observations-pools.json` question groups aligned to `qa_topics` so the fixture actually draws, `dilutor-fit.ts` `boundFitInput` defaults the two preview fields (D2 normalization at the sibling loader), `run-satellite-live-replay.ts` treats check exit 0/4 as pools-good (U2).
- `e347b2149` `build-pools.ts` — plan correction: unbound-artifact shortage bound is per-page need vs citation supply, not the preview's aggregate `dilutor_shortage` (which is stricter than the plan's failure because eligible URLs are reused across pages).
- `f8ab4705c` `readable-outbound-links` e2e test + 3 fixtures — 8-provider dossier for the `review_or_comparison` draw, providers written before pools, eligibility seeded before `--check`, 2 article records + 2 citations added so the sandbox's draws satisfy group capacity and the per-page supply bound (U2b; 4th file authorized after worker mismatch B1/B2).
- `5eaef4f4` `pool-parity.test.ts` — criterion tests committed at plan.synthesis (unchanged by implementation).

## Commands run

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` (planned proofs) | f8ab4705c | 5 pass 0 fail | worker: `check-pool-parity-u1-final-1792352813826-272541.log`; mine: `check-parity-after-d6-1792353553242-586527.log`, `check-criteria-all-1792353793218-662544.log` |
| `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | f8ab4705c | 29 pass 0 fail | `check-criteria-all-1792353793218-662544.log` (34 across both files) |
| `bun test` dilutor-fit ×2, page-records-e2e, appended-page-records-e2e, run-fixture-network | 88b1eda43 | all green | worker logs `check-u2-*` in implementation/ |
| `bun test` readable-outbound-links-e2e | 5145f4b06 | 10 pass 0 fail | `check-u2b-rol-e2e-1792353776314-657136.log` |
| `akrogon verify` (checks.cheap) | f8ab4705c | `verify leaf f8ab4705c…: green` | `check-cheap-1792353824073-663166.log` |

Red evidence at plan.synthesis: 4/5 criterion tests failed (`check-pool-parity-tests-1792352593496-203768.log`) — check exited 0 on pools network-plan refused; build wrote candidates that failed the draw.

## Done-criteria coverage

1. Pools the plan accepts pass the check — criterion-1 test: build → eligibility seeded → `--check` exits 0 → `runPlan` resolves. Green.
2. Group-capacity refusal fails naming site/need/have, later sites blocked — criterion-2 test: corrupted comparison groups → `POOL_DRAWS_FAILED` names `site-2` `PAGE_RECORD_GROUP_CAPACITY` with need/have, `site-3`/`site-4` `blocked`; plan rejects same draw. Green.
3. Page fit shortage names page/subject/need/candidates, every shortage listed — criterion-3 test: two short eligible sets → `POOL_FIT_SHORTAGE` lists both `site/slug` + subject + need + `candidates 1`. Green.
4. Exit agrees with plan — embedded in 1–3: `planError()` asserted `PAGE_RECORD_GROUP_CAPACITY`/`INSUFFICIENT_AUTHORITIES` before each check run; exits 0↔success, 1↔refuse. Green.
5. Candidate failing in build mode writes nothing — criterion-5 test: 2-citation observations → build exits 1, no `pools/`/`citations.json`. Green.
6. EMPTY/no-write stay — criterion-6 test exits 3 `EMPTY\n`; `build-pools.test.ts` no-write assertions green. Green.

## Known limitations

- `POOL_DRAWS_UNCERTIFIED` (update-mode missing peer inputs) is implemented but not exercised — no done-criterion covers update mode; the preview's certified/uncertified split is sibling-tested.
- Build mode with an already-bound eligibility artifact enforces the per-page gate; that branch is untested (artifact binding to uncommitted candidate bytes is not a pipeline shape).
- No claude-backed run was needed or run: every proof is deterministic local tests.

## Unverified criteria

None.

## check.fix (2026-10-19): red-merge repair

Rejected merge run: attempt `5ac8ccb4-eb05-41af-96ac-1d3f5a71155a`, base `66e7b4c04`, head `fc125f70b`. Reproducing command (red on the rejected head): `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `NEGATIVE_STEP: schema-violation-in-real-step-output: failing step network-pool-build != network-plan` (`check-merge-B-fixture-repro-1792369005646-2857976.log`).

B's merge rebase moved the branch to base `66e7b4c04`/head `fc125f70b` (prior reviewed `07c25cf8a`/`294e69a14`); range-diff cited in `review-B.md` merge entry.

Repair `5c1b9685c`: `negative-suite.ts` `schema-violation-in-real-step-output` now expects `network-pool-build` — the leaf's parity gate is the first consumer of `providers.json`, refusing `PROVIDERS_SCHEMA_INVALID` before `network-plan` (the earlier-validation outcome this leaf shipped). Refusal reason assertion unchanged; neighboring `nonexistent-pool-path-in-handoff` keeps `network-plan` since it deletes a pool file after the build step.

Refresh: `git fetch` showed `origin/main` already at `66e7b4c04`; rebase no-op.

Proof on repaired head `5c1b9685c`:
- Rerun of the reproducing command: `check checkfix-fixture-repro: 0 …/check-checkfix-fixture-repro-1792369080107-2872251.log` — `NEGATIVE_SUITE PASS`, determinism 328 files 0 mismatches, `schema-violation-in-real-step-output=network-pool-build`.
- `akrogon verify`: `verify leaf 5c1b9685c…: green` (`check-cheap-1792369112520-2881307.log`). Merge reruns its own verify; the merge command was the same verify line plus install/guard — the reproducing unit is green above.
- Earlier B repair commits `2592cec2e`/`674076c92` (print-plan providers ordering) and `d3334e638`/`855b4f63a` + `fc125f70b` (scratch peer context) recorded in `review-B.md`.

## check.fix 2 (2026-10-19): second red-merge repair

Rejected merge run: attempt `8fc5a881-c742-4ea3-88ac-a1f1799ab6f0`, base `3b9cd9595`, head `e06b2e8a7`. Failing unit `test:satellite-content`: `readable-outbound-links e2e > AC5.1` exit 1, `POOL_DRAWS_FAILED: site-2: PAGE_RECORD_GROUP_CAPACITY need 10 have 8` (`check-verify-1792376391555-1317470.log`; focused repro red at `check merge2-B-content-repro: 1 …-1650821.log`, plus A's baseline `check-checkfix2-baseline-1792376500275-1657717.log`).

Repair `040376af1`: `pool-observations.json` gains 4 labelled article records — Thermostat Care 3→5, Refrigerant Care 3→5 (AC Coil Care and Ductwork Care stay 4). The joint draw picks `sectionNeed` topic_hub groups and counts only their exact-group children: best-pair coverage was 8, now ≥10. Content/link assertions untouched; additions only.

Proof on repaired head `040376af1`:
- Focused reproducing command `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`: 10 pass 0 fail (`check checkfix2-rol-green2: 0 …-1674698.log`).
- Rejected unit rerun `bun test --isolate ./.claude/skills/write-satellite-content/test/`: 289 pass 0 fail (`check checkfix2-satellite-content: 0 …-1681849.log`).
- `akrogon verify` on `040376af1`: `verify leaf 040376af1…: green` (`check-cheap-1792376579246-1693189.log`); the merge command's verify segment passed at this head.
