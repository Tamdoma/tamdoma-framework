# Implementation report: emdash-prep-refusal

Base `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2` (AKROGON_BASE). Lane head `977c5a856` on `emdash-prep-refusal`, two commits cherry-picked from worker U1 (`d045a716a` tests-first, `e8c107421` implementation). Worker worktree `emdash-prep-refusal-u1` removed.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `RouteCapture` gains `documentStatus: number | null` recorded from the first-width `page.goto` response; `GateResult` gains `uncompared?: string[]`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `gateResultSchema` gains optional `uncompared`; `runJoinPrep` hoists live/candidate captures, computes `uncompared` = `joinRoutesFor(...).required` minus joining offer's `entry.routes` (normalized) lacking a 2xx `documentStatus` on either side; on `worker.runtime === "emdash"` with `uncompared` non-empty writes `{...gate, pass: false, uncompared}` then halts `UNCHANGED_OUTPUT_NOT_COMPARED` with `gate_result_path` + comma-joined `uncompared_routes`. Order: artifact write → `UNCHANGED_OUTPUT_FAILED` → new halt. Static artifact shape unchanged.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `UNCHANGED_OUTPUT_NOT_COMPARED` after `UNCHANGED_OUTPUT_FAILED`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — same in `error_code` enum.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — same in the code list (the doc the plan names).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `materializeJoinRepo` gains `liveFiles`/`candidateFiles`/`candidateSameAsLive`; four new emdash join-prep tests (C1, C2, C3, C5; C1 also asserts `deployErrorSchema` on the written error record, covering C6's second half). No existing test edited.

## Done-criteria → evidence

1. C1 fail-first: on unmodified code `join prep refuses an emdash hub with uncompared protected routes` failed — `expect(thrown).toBeInstanceOf(DeployHalt) Received value: undefined` (prep resolved). After fix: halt `UNCHANGED_OUTPUT_NOT_COMPARED`, `uncompared_routes` = `/emdash-hub,/offer-a`, `unchanged-output.json` `pass: false` with `uncompared`, `workers-deploy-error.json` schema-valid, no `workers-prep.json`, no DONE in `prep.log`.
2. C2: `...listing only the uncompared protected route` — halt lists `/emdash-hub` only with `/offer-a` captured 200 both sides.
3. C3: `...passes when every protected route is compared` — identical dists + `/offer-a` page both sides, joining routes absent; `pass: true`, `uncompared` absent from artifact, prep evidence + DONE written.
4. C4: `join prep keeps wrangler.jsonc...`, `join prep records an unbuilt liveness route as notBuilt`, `join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped` pass unedited.
5. C5: `...refuses ... the dist server answers 404` — `release/v1.0/index.html` in both dists 404s (dotted segment); halt lists `/release/v1.0`; direct `captureSite` asserts `documentStatus === 404`.
6. C6: `deploy error schema halt enum matches runtime halt codes` pass (enum + quickref agree with `HALT_CODES`); C1's `validateWithSchema(deployErrorSchema, deployError)` proves the written record.
7. C7: every `checks` command green on the lane (below).

## Commands run on lane head `977c5a856` (logs in $TMPDIR/epr-logs/, system temp)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 264 pass, 0 fail, 271.52s wall (~4.5 min). Full file, including all join-prep, gate-wiring fixture, capture and enum tests.
- `bun test ./.claude/skills/dev-build-emdash/test/{add-offer,end-offer,add-offer-publish}.test.ts` — 113 pass, 0 fail, 487.48s wall (~8.1 min). Affected consumers of `unchanged-output` (`captureRoutes`, `compareSites`, `serveDistDir`).
- `bun run hooks:parity` — 17 pass, 0 fail (~1.2s). `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on unrelated `test-audit-backlink-portfolio` files). `bun run hooks:selftest` — 2066 pass, 0 fail (~99s). These three cover `checks.parity/contracts/test/test_changed/selftest` (test and test_changed are parity+contracts compositions; `AKROGON_BASE` satisfied in env).
- `bun run test:migrate-deploy-workers:typecheck` — exit 0 (supporting, catches what `bun test` cannot typecheck).
- `merge_checks` (`bun run framework:verify`) not run — merge-stage only per protocol.

Worker's own runs in its worktree: `-t "emdash hub"` 5/0, `-t "join prep"` 9/0, `-t "emdash"` 19/0, fail-first red recorded.

## Known limitations

- Per design/plan D9: every Emdash join halts at prep until a later issue (1c) supplies a comparison runtime. Static joins unaffected; prerendered dist routes compare as today.
- `uncompared` is written into `unchanged-output.json` only on the refusal path; static and passing artifacts keep the prior shape.
- `-t "emdash"` matches 19 tests; the four new tests are targeted by `-t "emdash hub"`.

## Unverified criteria

None. All seven done-criteria proven above on lane head.

## Implementation notes

No deviations from plan.md. Design D8 confirmed: no test under `dev-build-emdash/test/` runs real emdash join prep, so no edits there. Upstream drift since base (14 commits, `test-cleanup-hooks` + `add issues`) touches no owned file.
