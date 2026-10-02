# Brief 9 (R3): check.fix repairs for review F1 to F4

## 1. Goal
Plan I11 to I14. Repair four defects found in review of head `cec453027`. One unit because all four edit `scripts/add-offer.ts`. Wave: repair, no prerequisites.

## 2. Numbered acceptance criteria
1. (I11, review-A F1) `bun add-offer.ts check` and `schema` require `--deploy-evidence-dir <dir>`. `runAddOfferCheck` reads `hub-check.json` and `workers-prep.json` from that dir (the dir the join prep wrote to: `dirname(handoff.outputs.log_path)`), writes `add-offer-check.json` to `--evidence-dir`, and records the deploy-dir `hub-check.json` path as `hub_check_path`. Missing flag is `USAGE` (exit 2). `runAddOfferSchema` passes it through. `routes` and `publish` do not take it.
2. (I11) `test/helpers/offer-hub.ts` `writeJoinEvidence` writes `hub-check.json` and `workers-prep.json` into a separate folder `<root>/.spec/workspaces/<workspace>/logs/development/dev-cf-workers-deploy/` and returns both dirs. No file of those names is in the evidence dir. Existing refusal tests pass the deploy dir. A new fail-first test: the two files exist only in the evidence dir, and `check` throws `HUB_CHECK_NOT_PASSED`.
3. (I11) The docs match: `subroutines/add-offer/add-offer-check.md` and `add-offer-schema.md` list input `deploy_evidence_dir` (type path, "directory the join prep wrote hub-check.json to, the dirname of the deployment-prep handoff log_path") and the new flag in their commands. The `SKILL.md` Subroutines table inputs column for those two routes lists it. Grep the whole of each changed doc for any other claim about where `hub-check.json` lives.
4. (I12, review-B F2) `EmDashApi.getMedia(id): Promise<MediaResult>` calls `GET /media/{id}`. `verifyReceipt` reads each recorded `media` step id (`public/<path>=<media id>`, the id after the last `=`) back with it. A 404 is `RECEIPT_DRIFT` naming the media id, before anything is created. Other errors propagate. Unit test for `getMedia` in `test/unit/emdash-api.test.ts` (path, GET, no body) and a real-fixture test in `test/add-offer.test.ts`: run schema, delete one uploaded media item through the site's real `DELETE /media/{id}` in test setup, resume, expect `RECEIPT_DRIFT` and zero create requests.
5. (I13, review-B F3) `createDraftEntry` with `draft_entry` done and `entry_id` missing records `entry_id` (same id and rev as `draft_entry`) and makes no `POST /content` and no listing call. With both done it returns unchanged. Test on the real fixture: a receipt holding `draft_entry` without `entry_id` (the state a crash between the two saves leaves) resumes to a receipt with `entry_id` and the request log holds no `POST /content/...`.
6. (I14, review-B F4) `captureExistingOffers` adds, for each running offer collection of the group, its variant routes `/<slug>/v/<variant>`, with the slug from the `urlPattern` (`/<slug>`) and names from `src/offers/<slug>/variants.ts` of the project (`loadVariantNames`). A missing `variants.ts` throws (no fallback). `captures_before.routes` then holds `/spring-sale/v/alt` on the fixture. Tests: the before capture keys include the running variant route, and a served-checks case where only the running variant's page changes after the before capture fails with `SERVED_CHECK_FAILED` naming that route (the main route unchanged).
Tests: extend `test/add-offer.test.ts`, `test/add-offer-publish.test.ts`, `test/unit/emdash-api.test.ts` and `test/helpers/offer-hub*.ts`. Real EmDash only, no mock of the unit under test. A fail-first run (test red on the current head, green after) per criterion 1, 4, 5 and 6.

## 3. Read-first list
- `implementation/../review-A.md` (F1) and `review-B.md` (F2, F3, F4) in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-landing/emdash-offer-join/`, `plan.md` I11 to I14.
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` (`runAddOfferCheck`, `verifyReceipt`, `createDraftEntry`, `captureExistingOffers`, `existingOfferRoutes`, `loadVariantNames`, CLI), `scripts/lib/emdash-api.ts`, `test/helpers/offer-hub.ts`, `test/helpers/offer-hub-publish.ts`, `test/add-offer.test.ts`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 1548-1660 (where hub-check and prep evidence are written).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
- `scripts/add-offer.ts`, `scripts/lib/emdash-api.ts`, `test/add-offer.test.ts`, `test/add-offer-publish.test.ts`, `test/unit/emdash-api.test.ts`, `test/helpers/offer-hub.ts`, `test/helpers/offer-hub-publish.ts` (only if needed), the two subroutine docs and `SKILL.md` named in criterion 3.
- `AddOfferInput`-style input for `runAddOfferCheck` gains `deployEvidenceDir: string`. `end-offer.ts` imports `createHubApi` and `deployConfigPath` from `add-offer.ts`: do not change those signatures.
- Owned paths: the files above only. No other unit runs at the same time.

## 5. Do-not, reasons and exceptions
- Do not read, print or edit any `.env` or `.env.*` file: secrets rule. Exception: none.
- Do not add fallbacks (no default for a missing `--deploy-evidence-dir`, no skip for a missing `variants.ts`): the design forbids success-shaped errors.
- Do not touch `end-offer.ts`, `offer-content.ts`, `offer-routes.ts`, `offer-registry.ts`, `dev-cf-workers-deploy` or `emdash-launch` code: out of scope.
- Do not add a co-author or attribution line to the commit message: project rule.
- Return a mismatch with evidence instead of changing scope or an interface.

## 6. Ordered steps
1. `bun install --frozen-lockfile` in your worktree.
2. Write the tests for criteria 1, 4, 5 and 6 first and run them red on the current code.
3. Implement, then green.
4. Update the docs (criterion 3).
5. Run the commands below.

## 7. Commands
`bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts`, `bun run hooks:typecheck`, then `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`. Use `$TMPDIR` for logs. The fixture tests take minutes: wait on exit status, never sleep.

## 8. Done-when, evidence and report
All six criteria proven by the tests, pasted output (red before, green after for 1, 4, 5, 6). Commit only your chunk and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
