# Slot B leaf review: satellite-deploy-truth

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sdt/`. Source references were checked against commit `162fa4a30`, the requested baseline. `origin/main` has since advanced to `a050863d7`.

## F1: url-serving's live criterion cannot use the stated production entry point

**Evidence:** `url-serving/url-serving/brief.md:11` requires a workers.dev-only Worker deployed “through the satellite deploy path.” That path reads a domain-purchase log (`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:158`) and unconditionally writes `customDomains: [run.domain]`, `isWorkersDev: false` at `:537`. Shutdown likewise writes a custom domain with workers.dev disabled (`scripts/shutdown-core.ts:209`). Account-access does not change this. The held grant alone cannot make this invocation possible.

**Exact fix:** keep the live proof narrow: deploy real renderer output using the real shared config writer, the satellite `html_handling` value and Wrangler 4.54.0, with `customDomains: []` and `workersDev: true`. Describe this as a routing/config proof, not a run of the full satellite entry point. Prove the satellite callers' actual config output and smoke integration locally. Record that division and its limits in readiness when the held proof runs. Do not add a production workers.dev mode solely for this test.

## F2: url-serving lacks a check that the smoke actually gates deployment

**Evidence:** `url-serving/url-serving/design.md:26` proves criteria 3 and 4 by calling the smoke against a local server. That still passes if production never invokes it. Existing success paths differ: ordinary per-site deployment calls liveness at `scripts/deploy-core.ts:557`, network first deploy and redeploy use `finishActivatedDeploy` at `:438`, and skipped-liveness follow-up uses `finishLivenessFollowUp` at `:372`. `finishActivatedDeploy` can also reuse a receipt at `:445` without running liveness again. The draft's “beside liveness” ownership does not settle when a saved receipt proves the new smoke.

**Exact fix:** add a criterion that a failing URL smoke prevents the real satellite entry points from reaching `live` or successful completion, including redeploy, reconcile and liveness follow-up. Name the receipt/reuse rule so a receipt containing only the old home-page check cannot count as URL-smoke evidence. Use the existing offline deployment harness with the real smoke and local HTTP responses. Disconnecting the production smoke call must turn this integration test red. Add the receipt schema/type surfaces only if the selected evidence rule changes them.

## F3: dilutor verdicts overlap and leave the challenge detector undefined

**Evidence:** `dilutor-liveness/dilutor-liveness/brief.md:11` says 2xx passes, while `:13` says a challenge page halts. Neither the design nor the Taken decision defines how a challenge is recognized or which rule wins for a 200 challenge. The only challenge test is a 403 with a challenge body (`design.md:26`), which passes even if the body is never inspected. The proof explicitly observed no challenge (`readiness.yaml:14`). Non-listed final statuses and exhausted/broken redirects also have no verdict.

**Exact fix:** state challenge detection's supported response signals and limits in the contract, give a detected challenge precedence over 2xx, and add a 200 challenge case plus an ordinary 200 case through the real HTTP consumer. Make the remaining verdicts total: only an accepted 2xx may pass, and every other final status or redirect failure must halt with its observed reason. Keep “unverified” distinct from “dead.” Do not claim universal bot-wall detection from the present 403 fixture or the redirect/404 proof.

## F4: “exactly once” conflicts with retries and redirects

**Evidence:** `dilutor-liveness/dilutor-liveness/brief.md:10` requires each distinct URL to be requested exactly once. `:4` requires redirects and a retry, and `design.md:26` explicitly needs two requests for the persistent-500 case. These cannot satisfy a literal request-count assertion together.

**Exact fix:** require one logical probe and one final evidence record per distinct manifest URL, preserving all citing pages. Specify one initial attempt and at most one retry, with redirect hops bounded separately. State which failures retry. Assert one request for a direct successful URL repeated across manifest pages, and assert the allowed attempt/hop counts for retry and redirect cases. Keep expected coverage separate from the number of HTTP requests.

## F5: the dilutor loader's failures do not enter the audit failure-report path

**Evidence:** `dilutor-liveness/dilutor-liveness/brief.md:14` requires missing/invalid manifests to halt, and `design.md:35` makes the audit report and readiness consumers of the evidence. `loadDilutors` throws `ArtifactLoadStop` through `.claude/skills/_shared/libraries/artifact-contract.ts:35,39,45`. The audit catches only `AuditHalt` at `scripts/audit-core.ts:411`, so directly adopting the loader can throw without writing failed readiness. A plain `AuditHalt` also loses structured check evidence: `failureChecks` retains it only for `CheckResultHalt` (`:523`).

**Exact fix:** name the narrow adapter from `ArtifactLoadStop` to the audit's existing failure mechanism, preserving code, file and field. Return or throw a `CheckResultHalt` carrying the dilutor result and evidence for probe failures. Require missing/invalid input and a mixed successful/failed URL run to produce failed readiness and an audit report through the real per-site failure path. Check that evidence remains readable after the failure directory rename (`audit-core.ts:508`). Do not change the shared loader or add a catch-all.

## F6: account-access attributes response bodies to a report that does not contain them

**Evidence:** `account-access/account-access/design.md:25` says the 200 and 401 response shapes are taken from the capture report. `issues/chart/shared-contracts/slots/capture-run-report.md:31,37` records only HTTP 200 and HTTP 401/code 10000. It contains no successful envelope or denied response body. Those facts cannot supply a replayable envelope for the new boundary parser. The readiness limit at `readiness.yaml:14` correctly says the old run does not prove that parser, but the test interpretation overstates its source.

**Exact fix:** label the existing REST preload's valid envelopes and the constructed denial/malformed cases as synthetic contract fixtures. State that the historical capture proves operation/identity feasibility and the observed status/code only. If the leaf claims recorded-response parser proof, name an actual sanitized response artifact and command instead. Do not reconstruct a body from the table and call it captured evidence.

## F7: replay must account for the production-generated attempt tag, not only version IDs

**Evidence:** `pages-replay/pages-replay/design.md:55` delegates correlation to recording-replay's rule. That rule returns streams verbatim and maps fake state to recorded IDs (`issues/closed/shared-contracts/recording-replay/plan.md:12`, `_shared/scripts/recording-replay.ts:177`). But production generates `attempt_id` with `crypto.randomUUID()` (`dev-cf-pages-deploy/scripts/deploy-core.ts:517`), while the recorded `p1-versions-view/stdout.txt:13` has a fixed `workers/tag`. Reconcile compares that returned tag with the persisted attempt at `deploy-core.ts:675`. Mapping the fake's version IDs cannot change the already-written production pending record. The existing kill-after-activation regression (`test/redeploy-reconcile.test.ts:182`) therefore needs more than the stated ID mapping.

**Exact fix:** explicitly include deterministic attempt-tag and timestamp inputs in the test-side correlation contract, alongside version/deployment IDs, while preserving verbatim successful recorded streams and real pending-record writes. Own the needed existing test setup and preserve the kill-after-activation case: rerun must finish without a second upload/deploy. Also preserve the unrelated-active-version refusal, so correlation cannot make every returned tag match the current attempt. Do not patch production to recognize captured IDs or silently rewrite successful replay streams.
