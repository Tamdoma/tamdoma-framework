# Implementation report: seo-planning-narrow

## Refresh

- 2026-11-17 before the first unit: fetched origin and rebased onto `origin/main` 5de547004a. The branch was already current, and head stayed 7f5a06dab0. No move. `AKROGON_BASE` is 5de547004ae11e9d9c14f08fffc2536994e33b2a.
- 2026-11-17 at implement end: fetched origin. `origin/main` is still 5de547004a and is an ancestor of the head. No move.

Base 5de547004ae11e9d9c14f08fffc2536994e33b2a. Committed head 651f59213c. It adds one trailer-only commit to 28831087106e79a91939cc8ad68da2fa2af1b20f, where every proof and `akrogon verify` ran, so the tree is the same.

## Waves

- W1 U1 (brief-1): worker commit d6b41dfed6, landed as cc6263ad48.
- W1 U3 (brief-2): worker commits b274deecc4 and 2c63f702d1, landed as 7f3d9014be and cf0eb1b6fb.
  - The first U3 commit broke `validate-handoff-schema.test.ts` "live subroutine manifests carry no unlisted required-vs-optional conflicts". Five subroutines still required `ia_path` after the skill dropped it.
  - A revised the brief to fix it on the product side, so no test changed:
    - `prep/compute-audit-batches.md` (planning batch prep) now reads the page plan and wireframes
    - `audit-merge.md` drops `ia_path`
    - the three validation subroutines' copied planning variants list the three new paths
  - The same revision removed the stale blueprint lines that named the planning cluster map.
- W2 U2 (brief-3): landed as 1064fb46f7.
- W2 U4 (brief-4): landed as a6f26e9fa1.
- W3, paid captures run by A (count lines below): ia-spine stage 7 recordings e9407e9926, 6f1db41a56, d60fa60fef. Schema-spine recordings a7a0150fe7, 7c36561c36, 2105d6267c, 966e3a22ee.
- 2883108710: trailer-only commit. a6f26e9fa1 cited the family plan folder, not each file, and rename detection hid four replaced hook-capture files from the recording commits. It names each of the 48 paths exactly. A rerun of the trailer rule's path check over 5de547004a..HEAD found no uncited test-matched path.
- 651f59213c: trailer-only commit naming `test-meta-content-coverage-cases.ts`. cc6263ad48 changed its `assertPlanCorrespondence` (D10) without a trailer, and the phase move refused it.
- A direct edits:
  - 6ff661cb05 drops FAQ from the national blueprint's Phase 2c JSON-LD list (D8).
  - ceb8393152 corrects one wrong expectation (below).

## Changed files and reasons

153 files against the base. 42 are the new schema-spine family plan inputs, and 21 are the new ia-spine stage 7 recordings. The rest are re-recorded schema-spine producer and worker files. The other files:

- `_shared/libraries/meta-slice/meta-mapping.js`: reads the H1 column by header and throws `MetaMappingError` `META_MAPPING_H1_MISSING` when it is missing (D3, D4). `meta-slice.md` documents it.
- `test-verify/scripts/meta-plan-summary.js`: turns that error into exit 2 `META_PLAN_UNREADABLE`.
- `test-verify/scripts/test-meta-content-coverage-cases.ts`: `META_PLAN_MISMATCH:<route>:h1` (D10). `verify/meta-content-coverage.md` gets the same step, FAIL code and repairs row.
- `test-audit-technical-seo/scripts/check-seo-plan.ts` (new): the planning check (D6, D7, IN2).
- `test-audit-technical-seo/SKILL.md`, `phases/whole-skill-planning.md`, the six `planning/*` subroutines and both kit templates: planning reads the page plan, the wireframes through the reader and the business folder. It writes the H1 and the `schema-sources:v1` block, and writes no FAQPage and no cluster map (D1-D3, D5, D6, D8, D9).
- `planning/content-cluster-mapping.md` deleted, and `finalize/audit-merge.md` Step 4 removed (D9).
- `validation/content-cluster-validation.md`: the hub map comes from page-plan parents and navigation.
- `prep/compute-audit-batches.md`, `validation/ecommerce-seo-validation.md`, `validation/security-audit.md`: their copied planning variants list the three new inputs. Without this the handoff-schema test went red.
- `.claude/workspaces/website/blueprints/national-brand-website.md`: cluster map lines removed, FAQ dropped from the Phase 2c JSON-LD list.
- `fixtures/ia-spine/scripts/capture-seo-planning.ts` (new, D11), `fixtures/schema-spine/scripts/capture.ts` (D12), both READMEs, `context-loading-coverage.md` regenerated (IN4).
- Planning-commit tests (7f5a06dab0): `ia-spine.test.ts`, `stages.json`, `schema-spine.test.ts`, `validate-handoff-schema.test.ts`, `meta-content-coverage.test.ts`. A's later corrections to `keyword-intent.test.ts` and `ia-spine.test.ts` are listed below.

## Criterion proofs on the committed head 2883108710

| Criterion | Proof | Result | Wall |
|---|---|---|---|
| 1, 2, 4, 5, 6 | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (full, includes `[seo-c1]`, `[seo-c2]`, `[seo-c4]`, `[seo-c6]`) | `check final-ia-spine-full: 0 implementation/check-final-ia-spine-full-1794930713547-752811.log`, 118 pass | 15s |
| 3a | `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | `check final-schema-spine-final: 0 implementation/check-final-schema-spine-final-1794930715163-758578.log`, 33 pass | 2s |
| 3 | `bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts` | `check final-meta-coverage: 0 implementation/check-final-meta-coverage-1794930715475-759021.log`, 9 pass | under 1s |
| 3 | `bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` | `check final-meta-cases: 0 implementation/check-final-meta-cases-1794930715984-759144.log`, `PASS meta-content-coverage spec-cases` | under 1s |
| 3 (anchor consumer) | `bun test --isolate ./.claude/skills/test-verify/test/meta-discovery-runner.test.ts` | `check final-meta-runner: 0 implementation/check-final-meta-runner-1794930716142-759275.log`, 1 pass | 1s |
| 3a consumers | `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts` | `check final-keyword: 0 implementation/check-final-keyword-1794930716388-759352.log`, 24 pass | under 1s |
| D1 manifests | `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check final-handoff: 0 implementation/check-final-handoff-1794930718221-759512.log`, 298 pass | 2s |
| checks.cheap | the configured cheap command | `check final-cheap: 0 implementation/check-final-cheap-1794930698512-742806.log` | 21s |
| all checks | `akrogon verify` | `verify leaf 28831087106e79a91939cc8ad68da2fa2af1b20f: green` | 24s |

The planning check on each recording also ran by hand: Buffalo `SEO_PLAN_OK pages=42`, national `pages=2`, e-commerce `pages=1`, schema-spine producers `pages=4` each (see the count lines). The breaks for T1-T6 are below. Model choices (MC1) have no expected-value test. The reviewing seat reads `.claude/hooks/tests/fixtures/ia-spine/seo-planning/<case>/output/*` and `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-*/output/*` (MC2).

## Limitations

- Buffalo's business records declare no schema type. The ia-spine driver passes `business_schema_type: HomeAndConstructionBusiness` as an operator value for the Buffalo case.
- `whole-skill-planning.md` P0 falls back to `business_scope` when the route is the default `planning` route, not a scoped one.
- The schema subroutine version fields were not bumped.
- The schema-spine capture driver records no cost, so cases 4-7 have no cost figure.
- Stage 7 on national and e-commerce covers only 2 and 1 pages, because their committed page plans (`ia-spine/evidence/<case>/scope.yaml`) hold that many routes. The schema-spine family plans hold 4 routes each.

## Unverified criteria

None. Each criterion has a green proof on 2883108710. Whether a title or cited section is a good choice stays unproven by design (MC2).

## Expectation corrections

- ceb8393152 `.claude/hooks/tests/keyword-intent.test.ts`, test "criterion 3: e-commerce meta planning ...".
  - The old expectation required `ia_keyword` in the subroutine's Input section and a route back to the IA targeted route.
  - Brief What and plan D5 make the page brief `evidence.read.query` the Target Keyword source, so planning reads no IA keyword. The two assertions are replaced by one read-query assertion, and the old-format assertions are unchanged.
  - Planning D14 missed this test. Red before: `check lane-w1: 1 implementation/check-lane-w1-1794927660533-638631.log`. Green after: `check keyword-intent-corrected: 0 implementation/check-keyword-intent-corrected-1794927692096-639790.log`.

- a0e697e7fa `.claude/hooks/tests/ia-spine.test.ts` `[seo-c2]`.
  - The section fault assumed the first plan route has a section id that only another stem holds.
  - The real national wireframes refute it: the home stem lists every solution section. `check stage7-national: 1 implementation/check-stage7-national-1794929057492-692568.log` failed with "a section of another stem than /'s".
  - `seoForeignSection` now returns the first plan route that has such a section, and the combined case blanks the H1 on a different route, so T2 and T6 still hold. Green after: `check stage7-bn-corrected: 0 implementation/check-stage7-bn-corrected-1794929099134-693660.log`.

- 5d20c3b71e `.claude/hooks/tests/ia-spine.test.ts` `[seo-c2]` follow-up.
  - a0e697e7fa left the combined case with no second route on the one-route e-commerce plan: `check stage7-full: 1 implementation/check-stage7-full-1794929365245-701404.log`, TypeError in `seoEditRow`.
  - With one route, both faults go on that page, as before a0e697e7fa. Green after: `check stage7-after-fix: 0 implementation/check-stage7-after-fix-1794929384212-702561.log`.

## Deliberate breaks T1-T6

Each break was applied to `check-seo-plan.ts` in a throwaway detached worktree at d60fa60fef, then discarded. Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t seo-c2`, launched from the lane through run-check. Each break turned all 3 cases red at its own sub-case line in `ia-spine.test.ts`.

| Trace | Break | Failing line (sub-case) | Log |
|---|---|---|---|
| T1 | `SEO_PLAN_PAGE_MISSING` never emitted | 4475 (row removed) | `check break-T1: 1 implementation/check-break-T1-1794929623718-713113.log` |
| T2 | section checked against every stem, not the route's own | 4459 (foreign section) | `check break-T2: 1 implementation/check-break-T2-1794929624416-713578.log` |
| T3 | `#key.path` ignored, file presence only | 4467 (missing key) | `check break-T3: 1 implementation/check-break-T3-1794929625282-713854.log` |
| T4 | entity with no source passes | 4483 (source deleted) | `check break-T4: 1 implementation/check-break-T4-1794929626411-714209.log` |
| T5 | FAQPage never flagged | 4497 (FAQPage added) | `check break-T5: 1 implementation/check-break-T5-1794929627657-714685.log` |
| T6 | stop after the first fault | 4503-4504 (combined faults) | `check break-T6: 1 implementation/check-break-T6-1794929628969-715243.log` |

Control without a break: `check break-control: 0 implementation/check-break-control-1794929636744-716310.log`, 3 pass.

## Grant count lines

Grant: readiness grants[0], unit "recorded capture case", bound 14 (n11.md "yes 27" with seo-planning-narrow 7, doubled by limits-x2.md), prior use 0, planned 7.

- Case 1, ia-spine buffalo: prior use 0, this launch 1, bound 14, planned 7. Command `akrogon run-check --name seo-rec-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo` on head a6f26e9fa1. Outcome: exit 0, session 9c063568-671f-4d43-9dd1-74372c319810, cost $2.78, wall 450s, `SEO_PLAN_OK pages=42`, `check seo-rec-buffalo: 0 implementation/check-seo-rec-buffalo-1794928770268-672167.log`. Committed e9407e9926.
- Case 2, ia-spine national: prior use 1, this launch 2, bound 14, planned 7. Command `akrogon run-check --name seo-rec-national -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case national` on head e9407e9926. Outcome: exit 0, session 16a660ae-86ee-48a6-a115-20d244acabe4, cost $1.73, wall 249s, `SEO_PLAN_OK pages=2`, `check seo-rec-national: 0 implementation/check-seo-rec-national-1794929052321-686289.log`. Committed 6f1db41a56.
- Case 3, ia-spine ecommerce: prior use 2, this launch 3, bound 14, planned 7. Command `akrogon run-check --name seo-rec-ecommerce -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case ecommerce` on head 6f1db41a56. Outcome: exit 0, session e315b93b-03a2-472f-b5f8-cd3fd6469174, cost $1.60, wall 242s, `SEO_PLAN_OK pages=1`, `check seo-rec-ecommerce: 0 implementation/check-seo-rec-ecommerce-1794929358274-694788.log`. Committed d60fa60fef.
- Case 4, schema-spine producer-local: prior use 3, this launch 4, bound 14, planned 7. Command `akrogon run-check --name schema-rec-producer-local -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-local` on head d60fa60fef. Outcome: exit 0, session 666db83f-0a17-46e4-9e41-ee26aa4982bc, wall 331s, cost not recorded (this driver's meta.json has no cost field), `check schema-rec-producer-local: 0 implementation/check-schema-rec-producer-local-1794929748719-707670.log`. The planning check on the family inputs prints `SEO_PLAN_OK pages=4`. Schema-spine stages 4-10 pass on the new local plan (`implementation/check-schema-spine-after-local-1794929761731-719324.log`, red only on the two producers not yet re-recorded).
- Case 5, schema-spine producer-national: prior use 4, this launch 5, bound 14, planned 7. Command `akrogon run-check --name schema-rec-producer-national -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-national` on head a7a0150fe7. Outcome: exit 0, session 95a1f3d9-bcc1-4356-919f-5418eb18f486, wall 331s, cost not recorded by this driver, `check schema-rec-producer-national: 0 implementation/check-schema-rec-producer-national-1794930115724-720740.log`, the planning check on the family inputs prints `SEO_PLAN_OK pages=4`, and the old `content-cluster-map.md` is gone from the output.
- Case 6, schema-spine producer-ecommerce: prior use 5, this launch 6, bound 14, planned 7. Command `akrogon run-check --name schema-rec-producer-ecommerce -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-ecommerce` on head 7c36561c36. Outcome: exit 0, session 9abebbb8-9a97-4cb0-83ad-253a308a9d2f, wall 333s, cost not recorded by this driver, `check schema-rec-producer-ecommerce: 0 implementation/check-schema-rec-producer-ecommerce-1794930464351-726378.log`, and the planning check on the family inputs prints `SEO_PLAN_OK pages=4`.
- Case 7, schema-spine worker: prior use 6, this launch 7, bound 14, planned 7. Command `akrogon run-check --name schema-rec-worker -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker` on head 2105d6267c. Outcome: exit 0, session 086c212a-fe10-4104-a59e-4bdb477b0e1d, wall 130s, cost not recorded by this driver, `check schema-rec-worker: 0 implementation/check-schema-rec-worker-1794930610414-738029.log`. Full schema-spine replay: `check schema-spine-full: 0 implementation/check-schema-spine-full-1794930620435-740485.log`, 33 pass.

Total: 7 of 14 used, no reruns. Recorded cost: the ia-spine cases came to $6.11. The schema-spine driver records no cost.

## check.fix 2026-11-17

Prior reviewed base 5de547004a and head 651f59213c. B's check.repair head 72eb4b8c5e moved the planning check into SKILL.md Final Verification (F1). Refresh at the start of this pass: fetched, `origin/main` is still 5de547004a, no move.

Handed to A:
- F2: e3244e3148 adds one rule to the Machine Plan section of `planning/schema-recommendation.md`. Every `@type` must be a literal Schema.org type, and `[Business_Schema_Type]` becomes the handoff's `business_schema_type`. The reader requires each top-level `@type` literally (`schema-plan/index.js:33`), so the old token failed the gate after injection.
- Recording refresh: both instruction changes (72eb4b8c5e, e3244e3148) are model-facing, so all 7 recordings are captured again on head e3244e3148, in plan order.

Grant count lines, check.fix (same grant, bound 14, prior use 7, planned 7 more):

- Case 8, ia-spine buffalo: prior use 7, this launch 8, bound 14, planned 14. Command `akrogon run-check --name seo-rec-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo` on head e3244e3148. Outcome: exit 0, session bde283d5-9323-4575-9c60-0150e66710b5, cost $3.03, wall 491s, `SEO_PLAN_OK pages=42`, `check seo-rec-buffalo: 0 implementation/check-seo-rec-buffalo-1794932358931-819112.log`. The session ran the check itself (log.md lines 24-25). Every template's required entities from `parseSchemaPlan` are literal (HOME `HomeAndConstructionBusiness,WebPage`), and none holds a bracket token. Stage 7 Buffalo replay: `check fix-stage7-buffalo: 0 implementation/check-fix-stage7-buffalo-1794932373494-840727.log`, 3 pass. Committed 6b3bf54a74.
- Case 9, ia-spine national: prior use 8, this launch 9, bound 14, planned 14. Command `akrogon run-check --name seo-rec-national -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case national` on head 6b3bf54a74. Outcome: exit 0, session 1143c03c-5f06-400f-9ca0-f7244fc82b8f, cost $2.05, wall 308s, `SEO_PLAN_OK pages=2`, `check seo-rec-national: 0 implementation/check-seo-rec-national-1794932691473-841399.log`. The session ran the check itself (log.md line 16), and no required entity holds a bracket token. Replay filtered on `national`: `check fix-stage7-national: 0 implementation/check-fix-stage7-national-1794932699009-851082.log`, 15 pass. Committed 600d090b5e.
- Case 10, ia-spine ecommerce: prior use 9, this launch 10, bound 14, planned 14. Command `akrogon run-check --name seo-rec-ecommerce -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case ecommerce` on head 600d090b5e. Outcome: exit 0, session da99b14c-f869-4007-8785-32269c510779, cost $2.68, wall 417s, `SEO_PLAN_OK pages=1`, `check seo-rec-ecommerce: 0 implementation/check-seo-rec-ecommerce-1794933125912-852183.log`. The session ran the check itself (log.md lines 21 and 41), and no required entity holds a bracket token. Full ia-spine after all three re-records: `check fix-stage7-full: 0 implementation/check-fix-stage7-full-1794933145464-880955.log`, 118 pass. Committed f8387a831e.
- Case 11, schema-spine producer-local: prior use 10, this launch 11, bound 14, planned 14. Command `akrogon run-check --name schema-rec-producer-local -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-local` on head f8387a831e. Outcome: exit 0, session d9c23e33-dcd0-4e33-8d30-cb2c9b44d0d8, wall 288s, cost not recorded by this driver, `check schema-rec-producer-local: 0 implementation/check-schema-rec-producer-local-1794933441812-887317.log`. The planning check on the family inputs prints `SEO_PLAN_OK pages=4`, the session's log records its own check, and no required entity holds a bracket token. Committed 837468cb9b.
- Case 12, schema-spine producer-national: prior use 11, this launch 12, bound 14, planned 14. Command `akrogon run-check --name schema-rec-producer-national -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-national` on head 837468cb9b. Outcome: exit 0, session 2dec808f-7f56-457d-904c-4de79c999249, wall 305s, cost not recorded by this driver, `check schema-rec-producer-national: 0 implementation/check-schema-rec-producer-national-1794933759195-896014.log`. The planning check on the family inputs prints `SEO_PLAN_OK pages=4`, the session's log records its own check, and no required entity holds a bracket token. Committed fe007f52f9.
- Case 13, schema-spine producer-ecommerce: prior use 12, this launch 13, bound 14, planned 14. Command `akrogon run-check --name schema-rec-producer-ecommerce -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-ecommerce` on head fe007f52f9. Outcome: exit 0, session abc472a0-6639-4a4e-a5dc-08448ccba8ef, wall 352s, cost not recorded by this driver, `check schema-rec-producer-ecommerce: 0 implementation/check-schema-rec-producer-ecommerce-1794934123075-915858.log`. The planning check on the family inputs prints `SEO_PLAN_OK pages=4`, the session's log records its own check, and no required entity holds a bracket token. Committed a081d69ecc.
- Case 14, schema-spine worker: prior use 13, this launch 14, bound 14, planned 14. Command `akrogon run-check --name schema-rec-worker -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker` on head a081d69ecc. Outcome: exit 0, session aae6e42f-01e1-4f41-a351-0378c1533c8a, wall 115s, cost not recorded by this driver, `check schema-rec-worker: 0 implementation/check-schema-rec-worker-1794934250676-934436.log`. Schema-spine replay on the four new recordings: `check fix-schema-spine: 0 implementation/check-fix-schema-spine-1794934256057-938133.log`, 33 pass. Committed 5bdbcccb62.

Total: 14 of 14 used, no reruns, no overrun. Recorded ia-spine cost this pass: $7.76 (cases 8-10). The grant is now spent, so no further capture can run under it.

Refresh at the end of this pass: fetched, and `origin/main` had moved from 5de547004a to bd7136c98c (lesson retirements and issue files, no path shared with the leaf). Rebased cleanly. Prior base 5de547004a and head 5bdbcccb62. New base bd7136c98cf00dd5f0e85a76f84e7d5054e4ed8e and head c241d046b732f66d98b8042cebe0a98c9ffdcbe1. `AKROGON_BASE` is now bd7136c98c.

Commit IDs above are from before the rebase. Rebased IDs: 72eb4b8c5e is 5e88703913 (B's F1 repair), e3244e3148 is 666482902d (F2), 6b3bf54a74 is fb884727e2, 600d090b5e is eca3f28805, f8387a831e is 566b83d2d7, 837468cb9b is 174c0dc81f, fe007f52f9 is a62e44e979, a081d69ecc is 33bfea3ec2, 5bdbcccb62 is c241d046b7.

F2 evidence: in every new local-scope recording (Buffalo and schema-spine producer-local), each template's required entities from `parseSchemaPlan` are literal Schema.org types, and none holds a bracket token. Buffalo HOME requires `HomeAndConstructionBusiness,WebPage`, which is the type the injector writes. B's full injector-plus-conformance diagnostic was not kept as a file, so it was not rerun. The reader check covers the defect B named, which was the reader requiring the bracket token literally.

F1 evidence: each of the 7 new sessions ran `check-seo-plan.ts` itself, as recorded in its `output/log.md`. Before, only the capture driver ran it.

### Proofs on the rebased head c241d046b7

| Criterion | Command | Result | Wall |
|---|---|---|---|
| 1, 2, 4, 5, 6 | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check fix-final-ia-spine: 0 implementation/check-fix-final-ia-spine-1794934309018-949672.log`, 118 pass | 14s |
| 3a | `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | `check fix-final-schema-spine: 0 implementation/check-fix-final-schema-spine-1794934310459-955331.log`, 33 pass | 1s |
| 3 | `bun test --isolate ./.claude/skills/test-verify/test/meta-content-coverage.test.ts` | `check fix-final-meta-coverage: 0 implementation/check-fix-final-meta-coverage-1794934310748-955780.log`, 9 pass | under 1s |
| 3 | `bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` | `check fix-final-meta-cases: 0 implementation/check-fix-final-meta-cases-1794934311193-955904.log`, `PASS meta-content-coverage spec-cases` | 1s |
| 3 (anchor consumer) | `bun test --isolate ./.claude/skills/test-verify/test/meta-discovery-runner.test.ts` | `check fix-final-meta-runner: 0 implementation/check-fix-final-meta-runner-1794934311333-956036.log`, 1 pass | under 1s |
| 3a consumers | `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts` | `check fix-final-keyword: 0 implementation/check-fix-final-keyword-1794934311542-956112.log`, 24 pass | under 1s |
| D1 manifests | `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check fix-final-handoff: 0 implementation/check-fix-final-handoff-1794934313170-956258.log`, 298 pass | 2s |
| skill shape | `bun run skills:scan` | `check fix-final-skills-scan: 0 implementation/check-fix-final-skills-scan-1794934313405-956393.log` | under 1s |
| checks.cheap | the configured cheap command | `check fix-final-cheap: 0 implementation/check-fix-final-cheap-1794934295676-939768.log` | 19s |
| all checks | `akrogon verify` | `verify leaf c241d046b732f66d98b8042cebe0a98c9ffdcbe1: green` | 21s |

Repair before and after: reviewed head 651f59213c, handed-off head c241d046b7.

## check.fix after merge red, 2026-11-17

The rejected merge attempt was f28c053a-a6bd-439b-a0f0-e3f9cb5bc365, run f443d587-87f9-4d58-8c22-7a19c6ad8f75. It ran on base bd7136c98cf00dd5f0e85a76f84e7d5054e4ed8e and head c241d046b732f66d98b8042cebe0a98c9ffdcbe1.
- Recorded command: `bun run framework:verify`, exit 1, one failing test: `parallel-execution-mandate.test.ts` "shipped unit-execution catalog remains 74 lane-shaped entries". Failing output: `Expected: 74`, `Received: 73` (`implementation/check-verify-1794935390122-975261.log`).

Refresh at the start of this pass: fetched, and `origin/main` is still bd7136c98c. No move.

Reproducing command on the rejected head c241d046b7: `bun test --isolate ./.claude/hooks/tests/parallel-execution-mandate.test.ts -t 'shipped unit-execution catalog remains 74 lane-shaped entries'`. Result: red, `check fix-catalog-red: 1 implementation/check-fix-catalog-red-1794935612018-1294518.log`, Expected 74, Received 73.

Cause: brief criterion 4 and plan D9 delete `test-audit-technical-seo/subroutines/planning/content-cluster-mapping.md`, which was one discovered catalog entry. The live catalog correctly holds 73 entries.

Expectation correction (review-B F3), d2c4373532:
- The fixed totals 74 and 57 are removed.
- The lane-shaped and no-evidence admit counts now compare with `catalog.entries.length` and `nonUnitEntries.length`. Every entry is still checked as admitted, and the units 17 and batch 0 assertions are unchanged.
- The test is renamed to "every shipped unit-execution catalog entry is lane-shaped", since its title held the old count.
- The file's last earlier change (f2a96bed7c) was also a hand-bumped count, so deriving the totals removes that repeat edit.

Rerun on the repaired head d2c4373532. The title changed, so I ran the full file, not the old `-t` filter:
- `bun test --isolate ./.claude/hooks/tests/parallel-execution-mandate.test.ts`: `check fix-catalog-after: 0 implementation/check-fix-catalog-after-1794935626921-1294917.log`, 17 pass.

Refresh after the repair: `origin/main` is still bd7136c98c. No move.

`akrogon verify` on d2c437353271cb3e507d7afa52b1795417d43d36: green, wall 22s.

No criterion proof input changed, since only this test file changed. The criterion proofs on c241d046b7 stand. `merge_checks` run only at merge.
