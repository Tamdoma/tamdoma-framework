# Implementation report: upload-deploy-record

Serial-solo run (plan waves each hold one unit). Base: `ea6b297e` (origin/main, unchanged at refresh). Head: `d3bc440b7`.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — optional `uploads: { bucket_name }` on `ProjectDeployConfig["worker"]` and `uploads` entry in `PROJECT_DEPLOY_OWNED_REGIONS` (path `["worker","uploads"]`, optional, owner/writers `prep`).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — optional `uploads` object under `worker`; `_schema_version` stays 4.0.0.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `UPLOAD_KIT_MISMATCH`, `UPLOAD_DECLARATION_MISSING` beside `REVIEW_WRAPPER_MISMATCH`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — same two codes in the `error_code` enum.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — halt list gains both codes.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` —
  - `readUploadDeclaration`/`formsYamlPathFor`: forms.yaml at `.spec/workspaces/<workspace>/deliverables/development/forms/forms.yaml`; ENOENT → no declaration, YAMLException/non-list `forms` → `INVALID_CONFIG`, declaration = any entry with a non-empty-string `file_upload_field`.
  - `runPrep` reads the declaration and `readProjectDeployOwnedProjection` before the `public/_headers` write; static branch halts `UPLOAD_DECLARATION_MISSING` (names bucket + both causes) on a recorded `worker.uploads` without a declaration.
  - `projectConfigFromPrep` takes `uploadsDeclared`; `worker.uploads` = `preserved.uploads ?? (declared ? { bucket_name: <name>-uploads } : absent)`.
  - `UPLOAD_KIT_FILES`/`uploadInstalledFiles` inventory; `installUploadKit` copy+byte-check (repairs drift); `assertUploadKitWorkingBytes` and `assertUploadKitHeadBytes` (`git show HEAD:<file>`; non-zero exit → `uncommitted`) halting `UPLOAD_KIT_MISMATCH` with `{file, state}`.
  - Checks gated on `projectHasUploads` (`worker.uploads` set and static runtime): working bytes in `runJoinPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`; HEAD bytes in `runBringUp`, `expectedReviewCommit`, `persistReviewOffSource`, `runJoinBringUp` (entry). Kit files join the review-deploy and review-off exact-file commit lists for upload sites.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `uploads record and kit` describe block (13 tests, committed red-first in `659dbe430`); owned-region manifest literal gains `uploads`; uncommitted-kit fixture corrected (`git reset` before commit so the file is truly uncommitted).

## Commands run

- `akrogon run-check --name upload-tests -- bun test --timeout=30000 -t "upload" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on `db1142884`+test fix → **0** (13 pass) — `check-upload-tests-1792103611838-744236.log`.
- `akrogon run-check --name owned-region-manifest -- bun test --timeout=30000 -t "owned-region manifest" ...` → **0** — `check-owned-region-manifest-1792103703179-972159.log`.
- `akrogon run-check --name deploy-core-suite -- bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` on `d3bc440b7` → **0** (293 pass, 0 fail, 73.92s) — `check-deploy-core-suite-1792103785468-1014893.log`.
- `akrogon verify` on `d3bc440b7` → **green** (`verify leaf d3bc440b766377d2f2bcb6f757dae077492a4deb: green`).

## Done-criterion proofs

- **C1** record/copy/preserve: `prep records worker.uploads ...` — green; records `bucket_name: fixture-site-uploads`, kit files byte-identical, rerun preserves `custom-bucket-9`.
- **C2** stale-record halt + cleared rerun: `prep halts UPLOAD_DECLARATION_MISSING ... (field-removed|forms-absent)` — green; halts name bucket + both causes, `public/_headers` and `deploy.yaml` untouched, no `wrangler.jsonc`/kit files, error record matches. `prep passes without worker.uploads ...` — green; output byte-identical to `static-baseline/deploy.yaml`.
- **C3** repair + phase halts: prep repair, bring-up working/uncommitted, review_deploy working/HEAD, go-live working, review-off HEAD, join prep working, join bring-up HEAD — all green, each proving the mutation after the check never ran (no wrangler spawn, no push/commit events, no DNS deletes, no evidence).
- **C4** commit lists: injected `commitExactFiles` inputs in review_deploy and review-off contain both kit files — green.
- **C5** plain project byte-identical: existing `static parity` tests and `review_deploy config-only` commit-list pin stayed green (293 total); cleared-record test adds a direct byte compare.

## Notes

- One in-branch fix: `git add -A` staged the kit file the "uncommitted" test needed untracked; corrected with `git reset -q` before commit (separate `Test-Change` commit `d3bc440b7`).
- One planned test correction: owned-region manifest expected literal needed the new `uploads` region (brief requires the owned region).
- No credential blockers, no worker delegation, no doc drift beyond `quickref.md`.

## 2026-10-16 — check.fix (repeated red merge check repair)

Failure: `akrogon verify --attempt` (receipt `bun run framework:verify`) was red twice on the restacked head `d8c7ae098` — `test:factory-update` → `root-meta.fixtures.ts:43`, "root .gitignore last line is not the end marker". The leaf's diff touches neither `.gitignore` nor factory-update.

Root cause: incoming base commit `8fd92bd89` ("chore: ignore open, parked and chart direct check logs") appends `issues/open/**/*.log`, `issues/parked/**/*.log`, `issues/chart/*/direct/**/*.log` after the `# <<< tamdoma-framework <<<` end marker. That tail region is legal project text under the shared-root policy (`move project text outside the markers`); the fixture pinned the end marker as the last line and scanned `lines.slice(1, -2)` — which would also falsely flag tail lines as in-block markers. Wrong expectation exposed by the rebase, not by this leaf's diff.

Fix (commit `8b3f62fb9`, Test-Change trailer citing the policy and `8fd92bd89`): `root-meta.fixtures.ts` now pins a single well-ordered marker pair (`indexOf`/`lastIndexOf` on both markers) and scans only `lines.slice(1, endIndex)`; tail ignores are untouched.

Evidence:
```text
check factory-update-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-factory-update-red-1792105302625-3996178.log
check factory-update-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-factory-update-fix-1792105414980-219335.log
check framework-verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-framework-verify-1792105734113-432507.log
```

- Reproduced red before edit: `bun run test:factory-update` → `root-meta.fixtures.ts:43` fail.
- After fix: all 47 fixture files pass.
- Reproducing merge command `bun run framework:verify` green on `8b3f62fb9` (`verify-stage framework:verify:core exit_code=0`).

No caller, runtime behavior, or diff-surface edits. Ready for B's `merged` verify rerun on `8b3f62fb9`.
