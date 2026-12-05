# Leaf review, slot B: deploy-edge-report

Read as the implementer, 2026-12-03, main 7277b65be1. Evidence is tier better-than-training, inspected 2026-12-03. Paths are under `.claude/skills/`.

## L1. Criterion 4's second half has no owned surface

Line: "`cast-satellite-status-report`'s deploy-log read accepts all of them. Proof: own tests."

Evidence: `cast-satellite-status-report/scripts/gather-network-state.ts` loads `dev-cf-pages-deploy/data/deploy-log.schema.json` by path (`deploySchemaPath`) and reads each log through `readOptionalArtifact<DeployLog>(..., deploySchema, ...)`. A test of that read lives in `cast-satellite-status-report/test/` (`run-fixtures.ts`). The design's owned surfaces list only `dev-cf-pages-deploy/` paths.

Consequence: the implementer either edits a test folder the leaf does not own, or leaves the clause proven only by the schema test in the first half.

Fix: add `cast-satellite-status-report/test/` to owned surfaces, or cut the clause and say in the design that the status report reads the same schema file, so the first half covers it.

## L2. Criterion 1 names a proof that cannot reach one of its clauses

Line: "... and the deploy still writes its log and ends `live`. ... Proof: own tests on the injected `doh` and `pinned` seams, failing before the change."

Evidence: `doh` and `pinned` are `LivenessDeps` of the check function (`subroutines/validation/liveness/index.ts`). `runSingleSiteDeploy` and `finishActivatedDeploy` call `checkLiveness` with no deps argument, so those seams are not reachable from a deploy. "Writes its log and ends `live`" is only observable through a whole deploy on `laneFetch` or the offline world.

Consequence: a unit test on the seams passes the criterion as written while a throw between the check and the log write stays possible. That is the defect "never blocks" is meant to rule out.

Fix: the criterion's proof names both levels: the request outcomes on the injected seams, and "still writes its log and ends `live`" on a full deploy through the test world with a failing edge.

## L3. "Failing before the change" is attached to clauses that already hold

Lines: criterion 2 "A pitch deploy log holds no `edge_check`"; criterion 3 "A site whose edge passes, a hash-identical redeploy ..., and a reconcile with `recorded` true add no edge line"; criterion 1 "ends `live`".

Evidence: on main no log holds `edge_check` and no reply holds an edge line, so each of these is true today.

Consequence: read literally, the proof line cannot be met for these clauses. An implementer or reviewer then either drops them or invents a red state.

Fix: say red-first applies to the clauses that add behaviour, and that the "no line" and "no field" clauses are guards that must hold after the change. For the hash-identical guard, state its setup (a stored log with a failing `edge_check`), which the brief already does.

## L4. Two consumers of changed state are missing from the design

- `dev-cf-pages-deploy/SKILL.md`: its subroutine table lists `validation/liveness`, `validation/url-smoke` and `validation/post-deploy` with what each does. If the plan picks a sibling module, the table lacks its row, and `post-deploy`'s row describes the log's contents. The design names only "the validation docs beside the code". Consequence: the skill's own index of deploy steps does not mention the check.
- The offline world's controls type: `test/offline-cloudflare/index.ts` `OfflineControls.liveness: Record<string, { status: number; html: string }>` is imported by `dev-cf-domain-purchase/test/domain-ready.test.ts` (`installOfflineCloudflare(..., { liveness: {}, ... })`) and by `test/_helpers/network-fixture.ts`. Consequence: a per-URL answer that changes the key or makes a field required breaks a test outside the leaf's owned surfaces. Fix: the design says the change is additive (hostname key and existing fields keep working), or lists `dev-cf-domain-purchase/test/domain-ready.test.ts` as a consumer.

## Everything else

none. Checked and confirmed: `makeDeployLog` is in `subroutines/validation/post-deploy/index.ts`; `preflight/index.ts` reads `liveness_check.skipped`; `subroutines/validation/liveness.md` exists; the schema is hand-maintained; no What, criterion or owned surface touches `issues/`; the outside operation has its recorded proof and no criterion rests only on that proof's limits.
