# Review B: upload-scope-guards

Date: 2026-10-16. Phase: check.review. Verdict: ready.

Base: `84a74f148bb1b6ac6d2c117242866459f1cffd7d`.
Reviewed head: `d6231cde23025b19bb7af4926405ed6ec3cbe748`.

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole diff against brief criteria 1–4 and the locked design. Debate is off, so no positions-B.md or rebuttal-B.md was expected. No peer review was read.

- C1: both EmDash prep sources reach the shared guard after declaration/projection reads and before the stale-record branch, public/_headers copy, config writes, or kit installation. The tests supply dist_root and existing headers, assert their bytes survive, and distinguish the scope halt from the stale-record halt. Mode, recorded bucket, and launch-preflight local undo are present.
- C2: runEmdashBringUp starts with the guard before resource creation, Wrangler calls, or commits. Pre-dispatch registry/config/version reads do not mutate the project. The test checks unchanged config and empty spawn/git calls. The declaration-only bring-up limitation is the planned D6 boundary and does not omit criterion 2's recorded-bucket scenario.
- C3: join reads forms.yaml from the handoff's bound workspace and checks scope before the upload kit check and join writes. The test exercises runPrep dispatch, names offer-b and its bucket, and uses kit drift to prove precedence. Hub-check diagnostic evidence is explicitly excluded by the design.
- C4: create does not pass offer_slug to the scope helper, preserving static create with a declaration and no hub. Existing plain join, draft, and HUB_CHECK_FAILED cases pass in the full file. No join dispatch or fallback semantics changed.

Opened docs/reference-index.md, .claude/skills/AREA.md, the deploy skill's Join Mode/runtime behavior, and kit/quickref.md. Quickref registers the new halt. Its entry is only the code rather than plan D7's proposed explanatory line, but the actual halt supplies the required refusal and local undo, so this creates no concrete defect today. No AREA.md changed and no lesson was removed.

## Test changes

Trailer in base..HEAD:

`42aa337828b7cca4df3f1a95640e455d0e751b8e`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan.synthesis — adds the upload scope guards criterion tests; no existing expectation changed`

The path matches src/test-files.ts. Compared the diff with the cited plan: five new criterion tests and shared fixture helper hoisting, with no changed/deleted existing assertion or fixture output. The hoisted helper retains its behavior. Tests exercise real runPrep/runBringUp functions while stubbing external services. Four new refusal cases were red before implementation and green afterward. The fifth case protects unchanged create behavior.

## Verification evidence

Read back the following kept logs with akrogon log. Paths below are relative to this leaf's implementation/ directory.

- `check upload-scope-tests-red: 1 check-upload-scope-tests-red-1792107231774-3161108.log`: four expected pre-implementation failures, one unchanged-behavior pass.
- `check upload-scope-tests: 0 check-upload-scope-tests-1792107823728-212087.log`: five pass on the reviewed head. This focused run uses timeout 120000 rather than the plan's 30000. The full-file run below uses the planned timeout and includes all five cases.
- `check deploy-core-file: 0 check-deploy-core-file-1792107901907-216372.log`: exact planned full-file command, 299 pass, zero fail, including join/draft/HUB_CHECK_FAILED coverage.
- `check cheap: 0 check-cheap-1792107935460-290607.log`: required akrogon verify check green on the reviewed head, as recorded in implementation/report.md.
- `check review-b-diff: 0 check-review-b-diff-1792108038290-356316.log`: clean worktree, full diff, commit history, head and trailers.
- `check review-b-context: 0 check-review-b-context-1792108043576-360388.log`: shared helper, call sites, launch-preflight config write, quickref, test-file path rule.
- `check review-b-docs: 0 check-review-b-docs-1792108053979-365277.log`: affected docs and bring-up handoff contract.
- `check review-b-final-trace: 0 check-review-b-final-trace-1792108064067-371201.log`: documented join contract, deployModeFor, clean diff whitespace and worktree.

The full regression and verify runs postdate the final test/helper changes. No planned test or runner was skipped, disabled, or filtered in the required full-file run. Existing current evidence is sufficient, so no tests were repeated and no live mutations were performed. No reusable Nit remains to record.

## Merge pass: 2026-10-16

Attempt: `4da9df74-26a3-4132-9956-e025e439f389`, applied memberless top `d6231cde23025b19bb7af4926405ed6ec3cbe748`, built on `84a74f148bb1b6ac6d2c117242866459f1cffd7d`. Both initial reviews are ready. No rebase, code changes, repairs, or live fixtures were needed.

`akrogon verify --attempt 4da9df74-26a3-4132-9956-e025e439f389` exited 0: `verify merge d6231cde23025b19bb7af4926405ed6ec3cbe748: green`. Full merge command evidence: `check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-scope-guards/implementation/check-verify-1792108482311-642689.log`, read back with akrogon log. Configured merge coverage includes cheap checks. No advisory commands are configured.

`akrogon phase upload-scope-guards merged --slot B --check --attempt 4da9df74-26a3-4132-9956-e025e439f389` returned `ok`.

Gathered the drawing-uploads issue and form-uploads epic context and all seven leaf briefs before finalizing. No unresolved review items remain.
