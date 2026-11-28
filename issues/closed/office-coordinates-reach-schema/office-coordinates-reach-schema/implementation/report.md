# Implementation report: office-coordinates-reach-schema

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Committed head `42446eb8e892d3de7889eb6bf940dd73d1bbbf1d`. Refresh at implement start and end: `origin/main` equal to base, branch not moved. Mode: delegated, wave 1 U1 and U2 in parallel, wave 2 U3. Briefs `brief-1.md` to `brief-3.md`.

## Commits

| Commit | Unit | What |
|---|---|---|
| `49a2113267` | planning | Criterion tests, fixtures, capture staging (plan.synthesis) |
| `8163cffb05` | U1 | Coordinates record, writer, parser, local check, docs |
| `3916f0ab4c` | U2 | Planner rule, kit no-geo variant and SAB template, rendering doc |
| `a3798bccbe` | U3 | producer-local re-record (one real run) |
| `17a17cbb5c` | U3 | worker re-record (one real run on the producer-local plan) |
| `aba5754e94` | U3 | Buffalo seo-planning re-record (one real run) |
| `42446eb8e8` | A | Trailer-only commit: 38 `Test-Change:` lines, one per re-recorded file |

The worker squashed U3 into one commit (`018d6637fa`). A landed the three WIP capture commits instead, fast-forwarding the lane onto the same tree (tree equality checked), because worker `meta.json` names `framework_revision: a3798bccbe` and Buffalo `meta.json` names `source_revision: 17a17cbb5c`. Those revisions now stay on the branch, as D14 intends. The trailers were copied from `018d6637fa` into the empty commit, the allowed exception.

## Changed files and reasons

- `admin-add-business-records/scripts/build-gbp-profiles.ts`: `Listing` reads latitude/longitude, exports `BuildError`, `Built`, `CheckedBuild`, `buildCheckedProfiles` (D2). Stdout unchanged.
- `admin-add-business-records/scripts/build-office-coordinates.ts` (new): prints the record, exit 1 with empty stdout on any stop (D3, D4).
- `admin-add-business-records/scripts/business-facts.ts`: `parseOfficeCoordinates` and constants (D5).
- `admin-add-business-records/scripts/check-business-facts.ts`: `localMissing`, coordinates check last, required on local (D6).
- `admin-add-business-records/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/skills/AREA.md`: record shape, records step, halt recovery, script list (D12). AREA.md stays at 40 lines.
- `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` (1.0.4): office geo rule, `-NO-GEO` variant, SERVICE-AREA types without geo (D9).
- `test-audit-technical-seo/kit/schema-recommendations-template.md`: SERVICE-AREA example without geo, `-NO-GEO` defined, note 6 (D10).
- `dev-build-astro/libraries/schema-graph-rendering.md`: `[LAT]`/`[LONG]` come from plan route tokens (D11).
- Recordings: `schema-spine/recordings/producer-local/`, `schema-spine/recordings/worker/`, `ia-spine/seo-planning/buffalo/` (D13, D14).

## Proof per criterion

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 | `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 1: records'` | `3916f0ab4c` | `check occ-c1: 0 implementation/check-occ-c1-1795539345772-2450822.log`, 17 pass |
| C1 (stages 2–6 never read the file) | `sh -c "! git grep -n 'office-coordinates' -- <stage 2-6 skills and ia-spine scripts, minus capture-seo-planning.ts>"` | `3916f0ab4c` | `check occ-stages-2-6-grep-impl: 0 implementation/check-occ-stages-2-6-grep-impl-1795539348131-2452775.log` |
| C2 | `bun test ./.claude/hooks/tests/business-facts-check.test.ts ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/trust-facts.test.ts` | `3916f0ab4c` | `check occ-c2: 0 implementation/check-occ-c2-1795539348033-2451215.log`, 89 pass |
| C3 | `bun test ./.claude/hooks/tests/schema-spine.test.ts -t 'office coordinates'` | `3916f0ab4c` | `check occ-land-u2: 1 implementation/check-occ-land-u2-1795539334740-2450040.log`: storefront case pass. The one fail was the C4 producer-local case before its re-record |
| C4 recordings | the three run-check captures below | `3916f0ab4c` → `aba5754e94` | all exit 0 |
| C1–C4 final | `bun test ./.claude/hooks/tests/ia-spine.test.ts ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/business-facts-check.test.ts ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/trust-facts.test.ts` | `42446eb8e8` | `check occ-final-replays: 0 implementation/check-occ-final-replays-1795540497038-2606785.log`, 313 pass, 0 fail, 31.8 s |
| checks | `akrogon verify` | `42446eb8e8` | `verify cheap: 0 implementation/check-cheap-1795540523471-2619887.log`, `verify leaf 42446eb8e8...: green`, 24 s |

The final run includes ia-spine stage 7 "office coordinates in the recorded Buffalo plan", `[seo-c1]`, the stage 9 joined-run cases, and schema-spine "the recorded producer-local plan binds no geo on any route" and `:515` (page graph equals injection).

Planning-time reds and deliberate breaks are in plan.md beside each criterion.

## Paid runs (slow runs)

Grant: `readiness.yaml` `grants[0]` (`by: standing`, 2026-11-23, bounds none). Each operation ran once through `akrogon run-check` in worktree `-u3`. Operation, target, identity and bounds match the grant. No DataForSEO or other paid API call was made. Budget: the drivers take no session or minute parameter, so none was passed.

| Label | Log | Wall | Cost | Session |
|---|---|---|---|---|
| occ-rec-producer-local | `implementation/check-occ-rec-producer-local-1795539752242-2467991.log`, exit 0 | 348 s | not recorded by the driver | `60495479-b908-4029-bf31-e04aeacae9f5` |
| occ-rec-worker | `implementation/check-occ-rec-worker-1795539942750-2515756.log`, exit 0 | 157 s | not recorded by the driver | `e5dce6d7-1774-48b4-a405-e41e4e83a46b` |
| occ-rec-buffalo | `implementation/check-occ-rec-buffalo-1795540354510-2529457.log`, exit 0, recorded `check-seo-plan exited 0: SEO_PLAN_OK pages=42` | 390 s | 2.31 USD | `ba42d651-ac8f-41ef-817d-7696695598b3` |

- In-branch fixes during the slow runs: none.
- Reused stages: `seo-planning/national`, `seo-planning/ecommerce`, `producer-national`, `producer-ecommerce` keep their recordings from base `5351fc6f3f` (D15). The edit changes only office routes, the SAB template and the no-geo rule, and those cases plan no office. The grant names none of them.
- What changed and what it feeds: the planner and kit feed all three re-records. The family coordinates record feeds producer-local. The producer-local plan feeds the worker's injected `schema_facts`. The staged Buffalo record feeds seo-planning Buffalo.
- Blocked checks: none.

## Model-choice reading (read by the reviewing seat)

Buffalo plan `routes["/"]`: `HOME`, tokens `lat 42.8754464`, `long -78.8559144` (buffalo-ny). `/locations/buffalo-ny`: `LOCATION`, same numbers. The 16 SERVICE-AREA routes stamp no lat/long. The plan emits no `-NO-GEO` template, since the scope has no route for niagara-falls-ny's location and HOME took buffalo-ny. The choice of buffalo-ny for HOME is the planner's choice and is not tested. Paths: `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/schema-recommendations.md` and `output/log.md`.

## Known limitations

- The schema-spine capture driver writes no cost to `meta.json` or `session.json`, so the producer-local and worker run costs are not on record.
- `build-gbp-profiles.ts` now runs the office list check inside `buildCheckedProfiles`. When an office has a stop and the list check also refuses, stderr shows only the refusal, without the stop lines first. Stdout and the exit code are unchanged (from the D2 interface).
- The worker recording now holds `output/site/src/utils/section-content.ts` and `build-origin.cjs`, written by the recorded session. The test replays only `src/pages/**`.
- Design 7's stated limit stands: in a real project the IA model sees one more file name in its listing, and no recording covers that.

## Unverified criteria

None. The planner's prose is read by the reviewing seat, not tested.

## Removals under the model-choice exception

None.

## 2026-11-24 check.fix (A)

Input: review-B.md `check.repair` entry, `Handed to A`: F1 only. B repaired F2 (`6f8111f187`) and F3 (`4db74eb3d7`).

- Prior reviewed base and head: `5351fc6f3f`, `42446eb8e8`. Repair starting head: `4db74eb3d7`. Handed-off base and head: `5351fc6f3f`, `3578d4e6fe`. Refresh: `origin/main` still equal to the base, branch not moved.
- F1 reproduction, commit `957ae31ea0`: one case added to `business-facts-check.test.ts`, a single row whose name is `"buffalo-ny\nsanborn-ny"` against two gbp offices. Red on `4db74eb3d7` before the fix: `check occ-f1-repro-red: 1 implementation/check-occ-f1-repro-red-1795541028947-2682268.log` (the check printed `ok`, 15 pass, 1 fail). Source: review-B F1, a coordinates record supplied verbatim or rendered by admin-add-business-records and checked after Write (`implementation/check-occ-review-row-count-1795540720628-2648260.log`).
- F1 fix, commit `3578d4e6fe`: `parseOfficeCoordinates` requires the same row count and each `row.name` strictly equal to the gbp office at its position. Green: `check occ-f1-fix-green: 0 implementation/check-occ-f1-fix-green-1795541042137-2683628.log` (90 pass), typecheck `check occ-f1-typecheck: 0 implementation/check-occ-f1-typecheck-1795541050264-2685214.log`.
- Criterion proofs on `3578d4e6fe` (`business-facts.ts` feeds C1 stage 1, C2 and the lane, so all five files reran): `check occ-fix-replays: 0 implementation/check-occ-fix-replays-1795541085874-2687465.log`, 314 pass, 0 fail, 29.4 s. This includes B's corrected F2 assertion.
- `akrogon verify` on `3578d4e6fe`: `verify leaf 3578d4e6fe...: green` (`implementation/check-cheap-1795541110279-2702366.log`).
- No model-facing input changed, so the three recordings keep their evidence. No paid run.
