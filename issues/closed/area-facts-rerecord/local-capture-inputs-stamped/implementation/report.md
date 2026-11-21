# Implementation report: local-capture-inputs-stamped

Mode: serial-solo (one unit, U1), A implemented with no workers. No grant used, no paid or live run.

Base `c3a9d037044af255f02cc7c906550208203c0798` (origin/main, unchanged at both fetches, so no refresh moved the branch). Head `04540baacc85c79c985fe69a48752df4f65462ba`.

## Commits

- `4d5bb126ca` (plan.synthesis): exports `localPrepHandoff` and `localRewritePrepHandoff` in `capture-local.ts`, and adds the local case to `recording-driver-inputs.test.ts`.
- `04540baacc` (U1):
  - `local/inputs/wireframes/`: deletes the old `home.md`, `service.md`, `location.md` and `contact.md`, and copies in the rewrite set from base (`overrides.yaml`, four section-source maps, four stems, four stem briefs, three service page briefs).
  - Adds `local-context` after `what-to-expect` in the service stem, the stem brief, all three page briefs and the service source map. It uses `client_fact` `facts/local.md` with the brief "Tie the service to a nearby town in one short paragraph, from the page's assigned area facts." and `word_ceiling: 90` (plan D5).
  - Changes the location brief and the location source map `areas-served` brief to "Name the nearby towns patients come from, using the page's assigned area facts." (plan D6, flagged for review).
  - `local/README.md` describes the new set and adds `rewrite/page-plan.yaml` to the reused inputs (plan D7).
  - One `Test-Change` trailer per path.

Docs: `local/README.md` only. No other doc is stale.

## Proof (all on head `04540baacc`)

| Criterion | Command | Result |
|---|---|---|
| 1, 2 | `akrogon run-check --name c1c2-c3file -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` | `check c1c2-c3file: 0 .../implementation/check-c1c2-c3file-1795177685422-1927932.log`, 7 pass 0 fail, including `local capture inputs pass the scripted prep steps for the S4 create and S7 rewrite handoffs` |
| 3 (test) | same run | `website capture inputs pass the scripted prep steps for every capture-website prep case` passes |
| 3 (diff) | `akrogon run-check --name c3-diff -- sh -c 'test -z "$(git diff --name-only "$AKROGON_BASE"...HEAD -- .../client-voice-spine/website/ .../client-voice-spine/local/recording/)"'` | `check c3-diff: 0 .../implementation/check-c3-diff-1795177700749-1929174.log` |
| checks | `akrogon verify` | `verify leaf 04540baacc85c79c985fe69a48752df4f65462ba: green`, wall 23s |

Red evidence from plan.synthesis is in `plan.md` (`c1-red-base`, `c2-red-no-local-context`, `c2-red-one-page-missing`).

The model-choice part of criterion 2 is for the reviewing seat. It reads `resolution_brief` of `local-context` in `local/inputs/wireframes/wireframes/briefs/service/services/{sports-injury,pelvic-floor,post-surgical-rehab}.yaml` and of `areas-served` in `local/inputs/wireframes/wireframes/briefs/location.yaml`.

## Limitations

- Unverified here: whether S4 Step 5b and S5 writers use these briefs as intended. That is local-recording-tie-rerecord's paid run.
- `local/sab-inputs/` keeps the old shape (design Off route).
- The D6 `areas-served` wording change is open to B against the design line "adjusts that brief only if the reviewing seat's reading needs it".
- Test removals: none. Test edits after planning: none.

## check.fix 2026-11-20

Input: review-B `Handed to A` F1. The criterion 1 test took S7's file paths but ignored the S7 handoff's own `rewrite_unit_ids` and did not run Step 4 on S7's page plan.

Refresh: origin/main is still `c3a9d03704`, so no branch move. Prior reviewed base and head: `c3a9d03704`, `04540baacc`. Handed-off base and head: `c3a9d03704`, `b130ccd36b`.

Repair commit `b130ccd36b` (test only, check.fix exception for a case B handed over, with a `Test-Change` trailer citing criterion 1 and F1). The local case now:
- reads `rewrite_unit_ids` from `localRewritePrepHandoff(...)` and asserts it equals the one sports-injury id;
- passes those ids to the Step 5c rewrite carry;
- runs `map-unit-types.ts` on the S7 `page_plan_path`, asserting exit 0 and output equal to the S4 mapping.

| Run | Commit / tree | Result |
|---|---|---|
| `akrogon run-check --name c1-break-no-rewrite-ids -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts -t 'local capture inputs'` | temporary break: builder sends `rewrite_unit_ids: []` | `check c1-break-no-rewrite-ids: 1 .../implementation/check-c1-break-no-rewrite-ids-1795177974403-1974261.log`, Expected `["sports-injury"]`, Received `[]` |
| same, `--name c1-break-s7-plan` | temporary break: S7 `page_plan_path` set to `website/inputs/page-plan.yaml` | `check c1-break-s7-plan: 1 .../implementation/check-c1-break-s7-plan-1795177974780-1974387.log`, fails at the S7 plan equality (`:292`) |
| same, `--name c1-fix-red-base` | base `local/inputs/wireframes` restored from `c3a9d03704` | `check c1-fix-red-base: 1 .../implementation/check-c1-fix-red-base-1795177981087-1975030.log`. S7 map 0, both carries 1 |
| same, `--name c1-fix-head` | committed set | `check c1-fix-head: 0` |
| `akrogon run-check --name c1c2-c3file-fix -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` | `b130ccd36b` | `check c1c2-c3file-fix: 0 .../implementation/check-c1c2-c3file-fix-1795177990595-1976250.log`, 7 pass 0 fail |
| c3 diff command (as planned), `--name c3-diff-fix` | `b130ccd36b` | `check c3-diff-fix: 0 .../implementation/check-c3-diff-fix-1795177990746-1976653.log` |
| `akrogon verify` | `b130ccd36b` | `verify leaf b130ccd36b7ac199fd71fd5d4d2e94d54ab8ba17: green`, wall 23s |

All temporary breaks were reverted before the commit. Product files are unchanged in this pass.
