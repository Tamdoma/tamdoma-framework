# review-A: upload-deploy-record

Base: `ea6b297e367d05c0716bb3eed52eacdfd85238ee` · Reviewed head: `d3bc440b766377d2f2bcb6f757dae077492a4deb` · Range: 3 commits, 7 files (+486/−3).

## Verification evidence

- `akrogon verify` on `d3bc440b7`: `verify leaf d3bc440b766377d2f2bcb6f757dae077492a4deb: green` — `check-cheap-1792103823420-1141609.log`.
- `bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on `d3bc440b7`: 293 pass / 0 fail — `check-deploy-core-suite-1792103785468-1014893.log`.
- Targeted upload block: 13 pass — `check-upload-tests-1792103611838-744236.log`.

## Diff review against plan and design

All five done-criteria map to green tests at the real `run*` boundaries with injected commit/push probes and real-git fixtures. Confirmed in the diff:

- `runPrep` reads `readUploadDeclaration` + `readProjectDeployOwnedProjection` before the `public/_headers` write (deploy-core.ts:1977-1986); `UPLOAD_DECLARATION_MISSING` halts before any project write naming bucket and both causes, static branch only.
- `projectConfigFromPrep` records `<worker.name>-uploads` only when declared and preserves a recorded `bucket_name` verbatim; absent stays absent, keeping `static-baseline/deploy.yaml` byte-identical (parity tests green).
- `UPLOAD_KIT_FILES`/`uploadInstalledFiles` is the single inventory for prep copy+byte-check, working checks (`assertUploadKitWorkingBytes`), HEAD checks (`assertUploadKitHeadBytes` via `git show HEAD:<file>`, non-zero → `uncommitted`), and the review-deploy/review-off exact-file commit lists.
- Check placement matches plan D8: working at `runJoinPrep` top, `runReviewDeploy` beside `assertReviewWrapperMatchesKit`, `runBringUp` before `createWranglerRunner`, `runGoLive` after the unconfirmed/dry-run early return before `turnReviewModeOff`; HEAD between commit and push in `expectedReviewCommit` and `persistReviewOffSource`, at `runJoinBringUp` entry, and with the working check in `runBringUp`. All gated on `projectHasUploads` (recorded `worker.uploads` + static runtime).
- Schema: `worker.uploads` optional object, `additionalProperties: false`, `_schema_version` 4.0.0 unchanged; emdash `allOf` required list untouched. Both halt codes registered in `halt-codes.ts`, `deploy-error.schema.json`, `quickref.md`.
- Owned region `uploads` (`["worker","uploads"]`, prep-owned) resolves through the schema fragment; manifest test updated with `Test-Change` trailer.

Traced for defects: join paths check the hub's `worker.uploads` on the hub repo root; `runJoinPrep` check precedes `persistLiveCommit`/evidence writes; emdash runtime excluded from kit checks by `projectHasUploads` while the record still preserves; `readUploadDeclaration` treats ENOENT as no-declaration and malformed YAML/non-list `forms` as `INVALID_CONFIG`; Buffer equality via `Buffer.from(await new Response(proc.stdout).arrayBuffer())`.

Doc check: only `kit/quickref.md` changed; added lines verified present. No AREA.md in the diff.

## Findings

**Nit 1 — SKILL.md/quickref "only ... declared `affected_files`" phrasing.** The invariant says `review_deploy` stages "only rendered `wrangler.jsonc` and handoff-declared project-relative `affected_files`"; the commit list now also names the two upload-kit files for upload sites — though the pre-existing Lens wrapper files were already committed under the same sentence. Deferred: the doc's intent (exact declared files, never ambient) still holds and kit files are the same framework-owned class as the wrapper. Promotes if a doc-consistency check flags the list.

**Nit 2 — `uploadInstalledFiles(projectRoot)` takes an unused parameter** (mirrors `reviewInstalledFiles`' signature style). Cosmetic.

## Verdict

`ready` — all done-criteria proven green at real boundaries; diff matches plan D1–D11 with no unowned surfaces.
