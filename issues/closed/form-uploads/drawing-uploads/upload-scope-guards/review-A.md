# Review A: upload-scope-guards

Base: `84a74f148` (origin/main, AKROGON_BASE). Reviewed head: `d6231cde2` (`42aa33782` tests + `82577ae34` code + `d6231cde2` quickref).

## Verification evidence

- `check upload-scope-tests: 0 .../check-upload-scope-tests-1792107823728-212087.log` — all five planned tests green on the reviewed head.
- `check deploy-core-file: 0 .../check-deploy-core-file-1792107901907-216372.log` — 299 pass, 0 fail, whole `deploy-core.test.ts` on the reviewed head (covers plain joins, `join_stage: draft`, `HUB_CHECK_FAILED` no-fallback, stale-record halts).
- `akrogon verify` green on `d6231cde2` — receipt `verify cheap: 0 .../check-cheap-1792107935460-290607.log`.
- Red-at-plan evidence: `check upload-scope-tests-red: 1 .../check-upload-scope-tests-red-1792107231774-3161108.log` — four criteria red for missing behavior, one green guard.
- `Test-Change:` trailer present on `42aa33782` for the changed test file.

## Criterion-by-criterion

- **C1** (emdash prep declaration-only and recorded-bucket halt before any write; `_headers` unchanged under `dist_root`; launch-preflight undo text; `UPLOAD_SCOPE_UNSUPPORTED` not `UPLOAD_DECLARATION_MISSING`): verified in code — `assertUploadScope` runs at deploy-core.ts:2010 between the declaration/projection reads and the `_headers` write, ahead of the stale-record halt; both tests green and assert unchanged bytes, context `mode`/`bucket_name`, and the `workers-deploy-error.json` record.
- **C2** (emdash bring_up top-of-branch halt on recorded bucket before allocation/deploy): `assertUploadScope` is the first statement of `runEmdashBringUp`; test shows empty spawn/git calls, unchanged config, no bring-up evidence. Green.
- **C3** (join prep halts naming the offer): `runJoinPrep` first statement reads the bound offer's forms.yaml (`handoff.inputs.workspace` under `specRootForConfig`) and halts before `assertUploadKitWorkingBytes`; test asserts `mode: "join"`, `offer_slug`, `bucket_name`, unchanged `live_commit_sha`, absent gate result and prep evidence. Green.
- **C4** (static create with declaration + `offer_slug` + no hub succeeds; joins/draft/HUB_CHECK_FAILED unchanged): new test green (resolves, records `worker.uploads`, installs kit); 299-test file run green.
- **(C)** scope check precedes/supersedes stale-record halt on emdash and runs first in join prep: verified by test T2 (recorded bucket, `UPLOAD_SCOPE_UNSUPPORTED` not stale) and T4 (scope ahead of `UPLOAD_KIT_MISMATCH` with a drifted kit file present).
- **(A)** "any write": the check sits before `_headers`, `wrangler.jsonc`, `deploy.yaml`, kit copy and all wrangler calls; the join `hub-check.json` evidence write is exempt diagnostic per standing design.

## Design exclusions and registration

- `UPLOAD_SCOPE_UNSUPPORTED` registered in `halt-codes.ts` and `deploy-error.schema.json` between `UPLOAD_KIT_MISMATCH` and `UPLOAD_DECLARATION_MISSING`; quickref bullet added.
- No change to `project-deploy.schema.json`, owned regions, forms pipeline, EmDash kit or conversion paths — matches exclusions. `runJoinBringUp`/`runJoinGoLive` untouched per design.

## Docs

- `kit/quickref.md` gained the one-bullet halt line the plan names; no other doc in the diff. The plan's affected-docs list (quickref only) matches; no `AREA.md` touched. No documented behavior claim elsewhere references this surface.

## Findings

None. No Fix, no Nit: helper is minimal and matches the upload-kit guard pattern; ordering assertions are covered by the recorded-bucket and drifted-kit tests; the bring-up declaration-only gap is a recorded plan limitation (plan D6) reachable only outside the normal flow.

Verdict: **ready**
