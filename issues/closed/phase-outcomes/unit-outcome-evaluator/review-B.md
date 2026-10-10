# Slot B review: unit-outcome-evaluator

Date: 2026-10-08. Initial blind check.review. Verdict: **fix**.
Base/target: `90b1701f7b0f3c46e2dcb9b060424bf42c877716` (AKROGON_BASE, including log-facts-reader).
Reviewed head: `466dd06cea170482e010dc22c4639e1ef9320e37`.
No code edits, commits, or peer review reads. Debate is disabled, so B's debate artifacts are absent as expected.

## Findings

### F1. Fix: outcome freshness never reads live compared-peer captures

Location: `.claude/skills/_shared/scripts/unit-outcomes.ts:226-264,530-547`.

Real source: the rendered worker reads sibling capture manifests and records their hashes in `p2[].compared_with[]` (worker SKILL.md, Peer captures; `rendered-satellite-review.md:98,129`). A later peer capture changes those files without changing the dependent review.

Trace: `revisionsMatch` reparses the dependent review. `inputRevisionFor` hashes the peer hash strings stored in that review, without reading the live peer manifests. The separate `reviewFreshness*` library correctly reports stale, but prep/retry consume the evaluator.

Evidence: materialized the committed rendered-review snapshot under TMPDIR, removed its preseeded store, and evaluated its actual recorded handoff/log. Appending whitespace to the peer capture manifest produced:

```text
peer before fresh complete
peer after stale complete
peer unfinished []
```

The two status columns come from real `reviewFreshnessSync` and `unitStatus`; unfinished uses the recorded request manifest. Consequence today: prep omits a dependent review whose comparison input changed. Violates criterion 6 and design Q2-2a. Existing freshness tests exercise only the separate library. Repair must check live peer bytes through the shared outcome rule and test the consumer result.

### F2. Fix: rendered prep forgets units outside its last dispatch manifest

Location: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:312-369`.

Real source: the two-site resume flow in `test/run-fixtures.ts:2899-2997`, followed by an operator or later worker editing the earlier completed review. Site 1 completes in round 1 and site 2 in round 2.

Trace: round 2 writes `_dispatch-manifest.yaml` containing only site 2. Later prep asks `unfinishedUnits` about that subset, even though the preserved request and planned site set contain both sites. Narrowing also files later outcomes under a different request id. An edited site 1 becomes pending in the evaluator but is never queried by prep.

Evidence: a temporary script reused the existing fixture helpers with a temporary git root, capture stub, and real `prepareRenderedReview`/`evaluateAttempt`. No production artifacts were touched:

```text
prep1 units=2, handoffs=[rendered-review-r1-b1.json]
prep2 units=1, handoffs=[rendered-review-r2-b1.json]
prep3 units=0, handoffs=[]
prep4 after site-1 artifact drift units=0, handoffs=[]
```

A separate probe confirmed site 1 is pending and returned by the full manifest's unfinished set, but excluded by the narrow manifest. Consequence today: stale earlier-round outcomes never re-dispatch. Violates criteria 4/5 and D1's stable request identity. The existing resume test ends at prep3. Keep the full request identity/obligation set stable while filtering emitted work.

### F3. Fix: concurrent completions lose persisted outcomes and history

Location: `.claude/skills/_shared/scripts/unit-outcomes.ts:353-358,508-527`.

Real source: parallel background batch workers (`write-content/SKILL.md:183,277`; rendered worker `background: true`). Separate SubagentStop processes call `completeDispatch` and the new evaluator call for different batches sharing one manifest. `subagentstop-skill.ts:79` holds no lock over evaluation. Dispatch claiming protects individual dispatches, not the shared outcomes file.

Trace: each evaluator reads the full store, modifies a private copy, then renames it over the file. Atomic rename prevents torn JSON but does not protect the read/modify/write transaction. Overlapping completions overwrite each other's additions.

Evidence: five separate Bun processes invoked the unchanged evaluator for five distinct one-unit batches of one manifest, with approximately 5 KB nonempty inputs/outputs. A start barrier allowed their calls to overlap. Every process exited 0 and returned complete:

```text
page-0 complete
page-1 complete
page-2 complete
page-3 complete
page-4 complete
stored units [ "page-3" ]
```

Consequence today: completed units and attempt histories disappear, forcing duplicate work. Violates D1's persisted per-unit/history contract and criteria 1/8's combined outcomes. Existing tests call attempts sequentially. Protect the whole store transaction using the repository locking pattern and add a concurrent-process regression.

### F4. Fix: performed negative rendered judgments count as unfinished

Location: `.claude/skills/_shared/scripts/unit-outcomes.ts:299-303`; `.claude/hooks/tests/unit-outcomes.test.ts:489-520`; plan D2's `result === pass` condition.

Real source: `rendered-satellite-review.md:112` writes `result: fail` when P1/P2 judgment fails. Binding design Result meanings says a negative judgment is `done` with findings handed to triage. Performing the review and accepting its judgment are separate facts.

Evidence: used the committed rendered snapshot/recorded handoff, a schema-valid negative P1 judgment, and a reader-accepted done log with a finding:

```text
negative artifact schema fail
negative judgment unresolved [ "page failed judgment" ]
```

`parseSiteReviewValue` accepted the artifact. Consequence today: a performed negative judgment retries instead of becoming complete with its findings available for triage. Violates criterion 2 and binding design Q1-1a/Result meanings. The new unit test explicitly asserts the wrong outcome. Correct its expectation and adapter using that cited design source. Plan D2 also conflicts with the design and needs A's reconciliation. B must not edit the plan.

### F5. Fix: content prep fingerprints its own pending ledger mutations

Location: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:719-766`.

Real source: a normal open cycle with a pending new_article idea lacking planned_slug, matching the existing authored-slug fixture. First prep records that slug in the ledger.

Trace: the fingerprint includes ledgerOps and brief content before applying those operations. On the unchanged second prep, the planned-slug operation disappears and the brief's idea entry contains the planned slug. The fingerprint differs despite unchanged operator requirements.

Evidence: a temporary test reused the existing makeRepo/config/site/pool/ledger helpers and real prep CLI. Ran prep twice without a worker or external change:

```text
unchanged request id true
unchanged requirements fingerprint false
prepared brief kept false
```

Consequence today: an unchanged rerun regenerates prepared inputs and can void input-bound outcomes. Violates criterion 5 and D3. The added resume test covers no-cycle generation, not the update lane. Fingerprint stable request requirements after accounting for prep's own mutations, and retain prepared briefs on resume.

## Verification

Read plan, design, brief, implementation report, the leaf diff, reference index, affected area documents, worker contracts, extraction assignment instructions, rendered prep/judgment instructions, and sync instructions. Excluded close/triage/retirement implementation remains outside this review.

Reran targeted tests for the evaluator/consumer concerns:

```bash
bun test --isolate ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
```

Exit 0: **48 pass, 4 todo, 0 fail**. The todos are excluded stages 5-8. An initial invocation without `./` matched no files and was corrected. No failing repository test/check requires a base comparison. The green tests miss F1-F3/F5 and explicitly enforce F4's wrong expectation.

The implementation report records selftest 2341 pass/4 todo, parity 23 pass, contracts verification and hooks typecheck clean. No additional broad-check rerun trigger exists. Merge checks remain for merge. Recorded runs were inspected/replayed, not rerun live. Criteria 4-6 remain blocked by F1/F2/F5, and F3/F4 compromise persistence and completed-with-findings semantics despite the positive existing tests.

## Documentation and path evidence

Opened the unchanged rendered judgment contract and changed retry/prep/sync documents. They establish F1/F4's real inputs and F2/F5's promised resume behavior.

One repository-root listing command checked the changed skills/AREA.md's fixed references, including adjacent scripts. All exist: workflow/skill-dependencies.yaml; skills/_template/SKILL.md; skills/_principles/principles-dev.md; skills/_shared/subroutines/README.md; libraries/repo-paths/index.ts; libraries/secret-env/; scripts/inject-context.ts; scripts/replay-injection.sh; scripts/batch-lane.ts; scripts/unit-outcomes.ts; scripts/check-batch-reads.ts; workflow/skill-shape-contract.md; skills/arch-discover-providers/; skills/_shared/subroutines/validation/fixtures/formspark/; guides/creating-skills.md; hooks/AREA.md; workflow/AREA.md; package.json. Paths are under .claude except package.json; library/script names resolve under skills/_shared. The provider JSON names, pools/ and 00-network/ describe generated network artifacts. Fixture filenames are skill-relative patterns. No newly introduced dead static pointer was found.

## Test-Change trailers

Target range: authoritative leaf base `90b1701f..HEAD`, which includes the merged dependency, rather than this worktree's older local main ref. Commit 466dd06ce carries:

```text
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts file-presence seeds replaced by evaluator-recorded outcomes (design: output-file presence alone never makes a unit complete)
Test-Change: .claude/hooks/tests/batch-scripts.test.ts file-presence seeds replaced by evaluator-recorded outcomes (same design rule)
Test-Change: .claude/skills/_shared/libraries/satellite-review-records.test.ts added peer capture-manifest drift/missing freshness cases (design Q2-2a compared-peer freshness)
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts added resume case and request.json/round-scoped expectations (criterion 5 resume + dispatch manifest)
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts added resume test, re-seeded AC4.4/F1.1/F1.2 through real evaluateAttempt (criterion 5 + file-presence rule removal)
```

Judgments: the first two cite the binding file-presence rule, and their changed assertions match it. The third cites the real peer-capture input/Q2-2a, supporting the added cases and removal of a nonexistent peer from a single-site fixture. The fourth's round expectations follow criterion 5; its changed stale-gate expectation and rewritten peer review follow the real peer-hash contract. The fifth's outcome seeds/resume assertion follow the file-presence rule and criterion 5. Citations justify these changes, although F1/F2/F5 expose missing consumer coverage. Paths match src/test-files.ts's test/fixture segment or test basename rule.

## Operator actions and nits

No operator-only actions. No separate Nits. Temporary probes and fixture roots were removed after recording their evidence. Reviewed code head remains unchanged.

Requested destination: check.repair, verdict fix. Actual phase result follows after command execution.

Phase command: `akrogon phase unit-outcome-evaluator check.repair --slot B --verdict fix` returned `recorded` (exit 0). B's verdict is stored. The command is waiting for the other initial verdict, so no phase movement is claimed.


## 2026-10-08 check.repair — slot B

Starting head: 466dd06cea170482e010dc22c4639e1ef9320e37. A has no Fix findings or operator actions. B repairs F1-F5 inline.

- F4 behavior repaired: test commit 7553ed1b2, fix 9d024fb31. `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t 'pass and negative judgments'` failed before with expected complete / received unresolved (exit 1), then passed 1/0 with findings preserved (exit 0). Existing assertion changed using binding design Result meanings and criterion 2, cited in Test-Change.
- F1 repaired: test 377e9ce32, fix 96c0c203e. `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t 'evaluator freshness'` failed both changed/missing peer cases before (expected pending / received complete, exit 1). Full unit-outcomes file then passed 15/0 (exit 0), including refusing to certify a review against stale peer bytes.
- F3 repaired: test 3addee5ac, fix 505da2ab2. `bun test ./.claude/hooks/tests/unit-outcomes.test.ts -t 'parallel batch completions'` failed before: five successful processes retained only page-4 (exit 1). After the kernel flock transaction it passed 1/0, all five units and histories retained (exit 0). Uses the existing consumer mutex's libc/flock pattern. Descriptor closure releases the lock, including kernel cleanup on process death.
- F5 repaired: test 36bf1d27d, fix d77a265a4. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'new_article brief'` failed before because rerun changed planned_slug and regenerated the brief (exit 1). After stable effective planned slug, excluding pending mutations, and canonicalizing generated brief content in the fingerprint, it passed 1/0 (exit 0), retaining both bytes and mtime.

### Handed to A

- F4 plan reconciliation only: plan D2 still requires a passing rendered judgment, contradicting the binding design's performed-negative-review rule. B repaired the behavior and its incorrect test but does not edit plan.md. A must reconcile D2 with the design and the repaired adapter. No behavior work remains for this item.

- F2 repaired: test ec1fcaf5d, fix commit recorded in the final commit list below. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` failed before with the extended resume case (exit 1), then passed 143/0 (exit 0). Logs: `$TMPDIR/f2-before.log`, `$TMPDIR/f2-after.log`. The regression checks re-dispatch after editing an earlier completed artifact and one request id retaining the later-round outcome. Dispatch manifests now point to the unchanged full request, and prep queries that full set.
- Required mixed existing-file scenarios now have direct permanent proof: all three worker kinds return complete/failed/unresolved for done/failed/not_run, preserve done findings, emit only failed/not_run from createBatchItems, and report the same prep statuses. Three cases pass (exit 0). An initial in-memory manifest omitted the fixture's unit_type and was corrected to load the actual manifest before claiming this proof.
- Targeted evaluator/consumer/spine/recording/content-prep/peer-freshness suite: 108 pass, 4 todo, 0 fail, exit 0 (`$TMPDIR/repair-targeted.log`). The later three mixed-kind cases also pass separately.
- Hooks parity: 23 pass, exit 0. Contracts: ok, exit 0 (existing backlink contract warnings). Hooks typecheck: exit 0. Logs: `$TMPDIR/repair-parity.log`, `$TMPDIR/repair-contracts.log`, `$TMPDIR/repair-typecheck.log`.


### Final repair evidence

Final repaired head: `8ab40fa4a` (working tree clean).

| Finding | Failing regression commit | Fix commit | Result |
|---|---|---|---|
| F1 live peer captures | 377e9ce32 | 96c0c203e | Changed/missing peer bytes void the outcome and prevent stale certification. |
| F2 earlier-round obligations | ec1fcaf5d | b558fe50b | Earlier completed artifact edits re-dispatch, and both rounds retain one full request identity. |
| F3 concurrent persistence | 3addee5ac | 505da2ab2 | Five concurrent completion processes retain five outcomes and their attempt histories. |
| F4 negative performed judgments | 7553ed1b2 | 9d024fb31 | Performed negative judgments complete with findings. Plan-only reconciliation remains with A. |
| F5 prep's own ledger changes | 36bf1d27d | d77a265a4 | Unchanged new_article rerun retains prepared brief bytes and mtime. |

Acceptance coverage commit: `8ab40fa4a` (three mixed existing-file worker kinds).

Required checks/proofs:

- `AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:selftest`: exit 0, 2347 pass, 4 todo, 0 fail (159 files, 107.67 seconds). Log: `$TMPDIR/repair-selftest.log`.
- Configured parity/contracts checks: exit 0, parity 23 pass and contracts ok. Their combined test/test_changed command also passed with the AKROGON_BASE guard. No merge_checks were run.
- `bun run hooks:typecheck`: exit 0.
- Direct strict TypeScript check of the three changed source modules, using the existing render ambient declarations: exit 0 (`$TMPDIR/repair-source-typecheck.log`).
- Rendered-review fixtures: 143 pass, 0 fail, exit 0 (`$TMPDIR/f2-after.log`).
- Targeted evaluator/consumer/spine/recording/content/peer suite: 108 pass, 4 todo, exit 0, followed by three added mixed-kind cases passing. The full selftest includes those additions.
- `git diff --check 466dd06ce..HEAD`: exit 0. No temporary helper scripts were introduced in the worktree. Tests use their existing cleanup harnesses.

Done-criterion proofs: 1 uses the three mixed-kind cases plus real createBatchItems/unitStatus; 2 uses done-with-findings and negative-judgment tests; 3 uses the consumer sync/later-attempt test; 4 uses correction/external-artifact/input/request-change tests plus the extended rendered resume case; 5 uses initial content resume, unchanged new_article update resume and real rendered prep with capture mtimes/next rounds; 6 uses changed/missing live peers through unitStatus/unfinishedUnits and existing library peer-freshness cases; 7 uses family representative/sampled_scope tests and extraction recording evidence; 8 uses two ordinary attempts, missing/refused logs and output-presence negative cases; 9 replays the three unchanged worker recordings; 10 runs real reader/evaluator/retry/status spine stages in the selftest. Stages 5-8 remain the design's deferred placeholders.

No operator actions or B Nits remain. A's N1 is the binding reader refusal rule, not a defect to repair. A's N2 has no live dispatch source. A's N3 is covered by the real recording replay in the selftest spine. B does not adopt them as reusable Nits.

All doable behavior repairs are complete. Requested next phase: check.fix, solely for A to reconcile F4's plan D2 with the binding design and repaired behavior.

Actual phase result: `akrogon phase unit-outcome-evaluator check.fix --slot B` returned `moved check.fix` (exit 0). Next owner: implement-issue slot A for the plan-only F4 reconciliation.


## 2026-10-08 check.review re-check — slot B

Prior verified repair head and current reviewed head: `8ab40fa4abf6563bd49e37d9eccd8fc84e5da3d4`. `git diff --stat 8ab40fa4a..HEAD` is empty, `git status --short` is empty, and the repair range has no commits or Test-Change trailers. A changed only the external leaf plan.

F4 is closed: plan D2 now requires a schema-valid rendered judgment with compared-peer hashes matching live capture bytes, permits a performed negative judgment to complete with findings, and binds freshness to live peer hashes. This matches the design result meanings and repaired adapter. The appended check.fix note records the same reconciliation.

F1, F2, F3 and F5 remain closed by the fail-before/pass-after evidence above. No code, documented product behavior, or index pointer changed in A's reconciliation. No new Fixes, Nits or operator actions were introduced. Verdict: ready.

Checks were not rerun: this is a plan-only reconciliation with unchanged code and complete verification evidence at the same head. Existing evidence remains 2347 selftests passing (4 deferred todos), 143 rendered fixtures passing, parity/contracts and both typechecks passing. Merge checks remain owned by merge.

Actual phase result: `akrogon phase unit-outcome-evaluator merge --slot B --verdict ready` returned `moved merge` (exit 0).


## 2026-10-08 merge — slot B, solo

Attempt: `cf92c575-a5ae-4cb1-ba6d-719123b81305`. Prior reviewed head: `8ab40fa4abf6563bd49e37d9eccd8fc84e5da3d4`. Fetched origin and rebased onto `origin/main` at `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57` without conflicts. Rebased head: `651535705d6a37b7fa685649fd98ec33fdfe3218`. Working tree clean; diff whitespace check passed. Refreshed AKROGON_BASE from config to the rebase target. No outstanding scoped changes or merge-resolution commits were needed.

Range-diff confirms all 26 patches unchanged:

```text
 1:  859a515e2 =  1:  e84d1b5fa feat: unit outcome evaluator core (U1)
 2:  ed53db9eb =  2:  8ee100a7e feat: unit results in worker log instructions (U4)
 3:  ea800f761 =  3:  0d2c750f4 docs: extraction review unit outcome semantics (U6)
 4:  3ec3d5dd1 =  4:  ba0a1c5d8 feat: evaluator consumers in batch lane (U2)
 5:  5f897a55e =  5:  36d52e52b feat: prepare-briefs disposition status + request resume (U3)
 6:  2c25b8105 =  6:  e141c0f2f feat: rendered-review resume + peer freshness (U5)
 7:  eb76eccd8 =  7:  9d6d8b947 refactor: drop redundant request manifest, request record beside manifest (A reconciliation)
 8:  ba6062283 =  8:  21c099eff feat: unit outcome proof driver + replay checker (U7)
 9:  5a8a37170 =  9:  5dd5dec69 fix: typecheck context-build section helper return (surfaced by workflow include)
10:  bd05a6a30 = 10:  08972b1df test: recorded worker-run evidence for the three existing-file kinds
11:  661ee1394 = 11:  8c68db9dc test: outcome chain spine stages 1-4 real (U8)
12:  5f7724b7f = 12:  81b58081b test: commit full recorded snapshots under the unit-outcome fixture
13:  f429ee652 = 13:  15d63de5f test: restore extraction-review spine stages from committed snapshot
14:  0721a8f29 = 14:  36ed6fb50 docs: sync status reads recorded outcomes, not file presence
15:  466dd06ce = 15:  82767e48b test: citations for changed existing test files
16:  7553ed1b2 = 16:  30ac37433 test: reproduce completed negative rendered judgments (F4)
17:  9d024fb31 = 17:  4dc5ad1e4 fix: keep performed negative rendered reviews complete (F4)
18:  377e9ce32 = 18:  32f9cadf8 test: reproduce stale peer outcome reuse (F1)
19:  96c0c203e = 19:  a20b59a54 fix: bind rendered outcomes to live peer captures (F1)
20:  3addee5ac = 20:  28507d430 test: reproduce lost concurrent batch outcomes (F3)
21:  505da2ab2 = 21:  488e01000 fix: serialize outcome store transactions with a kernel lock (F3)
22:  36bf1d27d = 22:  84c9eaea7 test: reproduce changed briefs on unchanged update prep (F5)
23:  d77a265a4 = 23:  cd0c8cf49 fix: keep update prep fingerprints stable across ledger writes (F5)
24:  ec1fcaf5d = 24:  c2f4e997b test: reproduce forgotten earlier-round rendered reviews (F2)
25:  b558fe50b = 25:  f44d6b1af fix: preserve full rendered request outcomes across retry manifests (F2)
26:  8ab40fa4a = 26:  651535705 test: verify mixed outcomes for every existing-file batch kind
```


### Merge checks and repair handoff

Every configured check ran with its frozen dependency-install prefix and AKROGON_BASE set to `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`:

- parity, contracts, test and test_changed: exit 0.
- selftest: exit 0, 2524 pass, 6 todo, 0 fail across 176 files. The added base's CSP spine accounts for two extra deferred stages.
- merge check verify (`bun run framework:verify`): exit 1. All commands completed; the deployment suite reported one failing test. Logs are saved in `merge-evidence/{parity,contracts,test,test_changed,selftest,verify}.log` under this leaf.

Tested head: `651535705d6a37b7fa685649fd98ec33fdfe3218`. Rebase target: `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`. No push or merged --check call was made.

F6 — configured merge check failure: the deployment suite's real join-prep dropped-route fixture at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6255` expected rejection with code UNCHANGED_OUTPUT_FAILED but received an asset-fetch EPIPE/broken-pipe error for local /offer-b. The required merge check is red and blocks merge. The cause is not established by this result. A must diagnose and repair the failing scenario, then provide green verification evidence. Do not weaken the expected dropped-route refusal without a cited brief outcome or real source.

Failing output:

```text
framework:verify:core | test:cf-workers-deploy                         | 6250 |   await gitInProject(fixture.projectRoot, ["add", "-A"]);
framework:verify:core | test:cf-workers-deploy                         | 6251 |   await gitInProject(fixture.projectRoot, ["commit", "-qm", "candidate drops about"]);
framework:verify:core | test:cf-workers-deploy                         | 6252 |   await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
framework:verify:core | test:cf-workers-deploy                         | 6253 |   installJoinFetch();
framework:verify:core | test:cf-workers-deploy                         | 6254 | 
framework:verify:core | test:cf-workers-deploy                         | 6255 |   await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
framework:verify:core | test:cf-workers-deploy                         |                                                                 ^
framework:verify:core | test:cf-workers-deploy                         | error: expect(received).toMatchObject(expected)
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         | - {
framework:verify:core | test:cf-workers-deploy                         | -   "code": "UNCHANGED_OUTPUT_FAILED",
framework:verify:core | test:cf-workers-deploy                         | - }
framework:verify:core | test:cf-workers-deploy                         | + [Error: asset fetch failed for http://127.0.0.1:40407/offer-b: fetch: EPIPE: broken pipe, read
framework:verify:core | test:cf-workers-deploy                         | + Call log:
framework:verify:core | test:cf-workers-deploy                         | + [2m  - → GET http://127.0.0.1:40407/offer-b[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - user-agent: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - accept-encoding: gzip,deflate,br[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - upgrade-insecure-requests: 1[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua: "HeadlessChrome";v="153", "Not_A Brand";v="8", "Chromium";v="153"[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua-mobile: ?0[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua-platform: "Linux"[22m
framework:verify:core | test:cf-workers-deploy                         | + ]
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         | - Expected  - 3
framework:verify:core | test:cf-workers-deploy                         | + Received  + 11
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator/.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6255:58)
framework:verify:core | test:cf-workers-deploy                         | (fail) join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped [90674.43ms]
```

Terminal result: `framework:verify:core | Exited with code 1`; `error: script "framework:verify" exited with code 1`. No advisory or operator-only failure. Requested next phase: check.fix under the current merge attempt.

The first check.fix call was refused because verification generated an untracked `scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` under test-audit-backlink-portfolio. Removed that generated cache, verified git status clean, and repeated the same call. Actual result: `akrogon phase unit-outcome-evaluator check.fix --slot B --attempt cf92c575-a5ae-4cb1-ba6d-719123b81305` returned `moved check.fix` (exit 0). No code changed during this merge pass.


## 2026-10-08 check.review re-check after merge repairs — slot B

Repair base: `651535705d6a37b7fa685649fd98ec33fdfe3218`. Reviewed head: `85d82b8fbab5514f9441de65603e5056feb0c1d6`. Two scoped commits change only `.gitignore` and `write-satellite-content/test/phase-close.test.ts`. Working tree and repair whitespace check are clean.

Correction to the earlier merge summary: the full saved merge log had three failing suites, not just deployment. Factory-update failed its gitignore end-marker check and satellite-content failed its stale file-presence completion expectation. A identified and repaired those as F8/F7. The earlier summary missed them; their full evidence was preserved in merge-evidence/verify.log.

- F7 closed: commit `85d82b8fb` seeds each unit through real evaluateAttempt with an explicit done log and existing output before sync. Existing close assertions remain. This follows the real batch-lane seed pattern and binding design's prohibition on file-presence completion. B reran phase-close.test.ts: 4 pass, 0 fail, exit 0. A recorded fail-before/pass-after and deliberately removing the seeds turned the same assertion red.
- F8 closed: commit `15af82242` moves unchanged proof-fixture unignore patterns inside the managed framework block, preserving ignore behavior and restoring the factory-update marker contract. B reran root-meta.fixtures.ts: four meta checks passed, exit 0. A also verified fixture evidence remains unignored and all 46 factory fixtures pass.
- F6 no persistent deployment defect established: A's saved single-test rerun has 1 pass, 266 filtered, 0 fail, exit 0 in 61.67 seconds. The prior EPIPE is no longer reproduced. An isolated passing rerun does not prove that the full merge check is green or establish the cause of the earlier failure. No deployment expectation was weakened; merge must rerun framework:verify.

Test-Change trailer in the repair range:

```text
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts file-presence seeds replaced by evaluator-recorded outcomes (design: output-file presence alone never makes a unit complete)
```

The cited binding design justifies changing the test setup to record completion. The test keeps its actual close checks and uses the real evaluator, not a mock. No other existing test file changed.

A reports green parity/contracts, full selftest (2524 pass, 6 deferred todos), typecheck, evaluator/consumer/spine/replay proofs, content/peer tests and 143 rendered fixtures at this repair head. B ran frozen dependency setup before its targeted proof. No product behavior or index pointers changed in these repairs. F1-F5 remain closed by the earlier evidence. No new Fixes, Nits or operator actions. Verdict: ready for the merge check rerun, not a claim of a completed merge or green framework:verify.

Actual phase result: `akrogon phase unit-outcome-evaluator merge --slot B --verdict ready` returned `moved merge` (exit 0).


## 2026-10-08 merge — applied stack attempt 2a360fd5

Attempt: `2a360fd5-1d83-4fb2-a298-59170b3b5b8b`. Stack base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Supplied and tested top: `bf2c10dd7a6f4df4c6029b5f3af7ec41a4f8e40a`. HEAD matched the top and the worktree was clean. No fetch, rebase, code changes or commits. Members: finished-site-review, candidate-binding-check, landing-writing-brief, csp-effective-policy-check, followed by the holder unit-outcome-evaluator.

Every check used its configured frozen-install prefix and the refreshed AKROGON_BASE. Parity, contracts, test and test_changed passed (exit 0). Selftest completed with exit 1: 2673 pass, 16 deferred todos, 1 fail, 184 files, 156.21 seconds. Merge verification was not started after the blocking configured selftest failure. No merged --check or push call occurred. Logs: `merge-evidence/2a360fd5/{parity,contracts,test,test_changed,selftest}.log`.

F9 — applied-stack integration failure: the real recorded finished-site-review replay invokes the producer repair lane for dev-assemble-batch and receives GATE_RECEIPT_UNBOUND rather than staging its repair units. This breaks the configured selftest check and blocks the stack. Failure at `.claude/hooks/tests/finished-site-review.test.ts:442`:

```text
error: dev-assemble-batch repair failed: batch-lane: GATE_RECEIPT_UNBOUND:<fixture>/run:<fixture>/gate/fsr-test-verify
Expected: 0
Received: 1
(fail) replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage
2673 pass
16 todo
1 fail
error: script "hooks:selftest" exited with code 1
```

The cause is not diagnosed in this merge pass. Route through check.fix under the current attempt per applied-stack red-check procedure, with no changes to the recorded top. The fixture must retain the real receipt-binding and producer-repair checks rather than weakening its successful repair assertion. No advisory or operator-only action.

Actual phase result: `akrogon phase unit-outcome-evaluator check.fix --slot B --attempt 2a360fd5-1d83-4fb2-a298-59170b3b5b8b` returned `batch split, holder keeps 2 of 4 members` (exit 0), not moved check.fix. The command left the holder in merge, rebuilt a reduced stack carrying finished-site-review and candidate-binding-check, and assigned attempt `c562e6c6-8344-4211-b385-b551227555c2`, top `eff03e999a44ee45353daacf017173d1c026914b`. Working tree clean. This pass ends on the observed split; the new stack needs fresh checks.


## 2026-10-08 merge — reduced stack attempt c562e6c6

Attempt: `c562e6c6-8344-4211-b385-b551227555c2`. Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Tested top: `eff03e999a44ee45353daacf017173d1c026914b`, matching the supplied top. Members: finished-site-review and candidate-binding-check, followed by holder unit-outcome-evaluator. Worktree clean. No fetch, rebase or commits.

Configured parity, contracts, test and test_changed passed with their frozen-install prefixes, exit 0. Selftest failed, exit 1: 2613 pass, 6 deferred todos, 1 fail across 180 files, 154.03 seconds. The same F9 producer-repair replay at finished-site-review.test.ts:442 fails: dev-assemble-batch repair returns GATE_RECEIPT_UNBOUND for the fixture run and gate instead of status 0. Full logs saved at `merge-evidence/c562e6c6/`. The smaller stack reproduces F9 without landing-writing-brief or csp-effective-policy-check. No attribution beyond this stack comparison is claimed.

Terminal output:

```text
(fail) replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage
2613 pass
6 todo
1 fail
error: script "hooks:selftest" exited with code 1
```

Merge verification was not started after the blocking configured selftest. No merged --check, push, operator action or code change. Requesting check.fix under this attempt so the command can route the reduced stack.

Actual phase result: `batch split, holder keeps 1 of 2 members` (exit 0). Holder remains in merge, carrying finished-site-review only. New attempt: `1b6f7132-f38a-43aa-91ff-88e6bb30eb4f`; new top: `5c2cffb1620d291a2da8b9a601edf411854e9b6e`. The new stack needs fresh checks. This pass stops on the split.


## 2026-10-08 merge — single-member stack attempt 1b6f7132

Attempt: `1b6f7132-f38a-43aa-91ff-88e6bb30eb4f`. Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Tested top: `5c2cffb1620d291a2da8b9a601edf411854e9b6e`, matching the supplied top. Only member: finished-site-review, followed by holder unit-outcome-evaluator. Worktree clean. No fetch, rebase or commits.

Configured parity, contracts, test and test_changed passed with frozen-install prefixes, exit 0. Selftest failed, exit 1: 2557 pass, 6 deferred todos, 1 fail across 179 files, 158.27 seconds. Same F9 at finished-site-review.test.ts:442: dev-assemble-batch producer-repair returns GATE_RECEIPT_UNBOUND for the fixture run and gate instead of status 0. Logs saved at `merge-evidence/1b6f7132/`. This stack reproduces F9 with finished-site-review as the sole carried member. No deeper cause or solo-holder result is claimed.

Terminal output:

```text
(fail) replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage
2557 pass
6 todo
1 fail
error: script "hooks:selftest" exited with code 1
```

Merge verification was not started after the blocking selftest. No merged --check or push. Requesting check.fix under this attempt for command-owned routing.

Actual phase result: `batch split, holder keeps 0 of 1 members` (exit 0). Holder remains in merge with no carried members. New attempt: `21819d30-4a78-499b-98b0-c64227191af0`; applied top: `af72f4f4e746dfa52c9b81c1da2358737ad86911`. This is a supplied-top stack with zero members, not a manual solo-rebase prompt. Fresh checks are required. This pass ends on the split.


## 2026-10-08 merge — holder-only applied top attempt 21819d30

Attempt: `21819d30-4a78-499b-98b0-c64227191af0`. Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Tested top: `af72f4f4e746dfa52c9b81c1da2358737ad86911`, matching the supplied top. No carried members. No fetch, rebase, code changes or commits.

All configured commands ran with their frozen-install prefixes and the refreshed AKROGON_BASE. Parity, contracts, test, test_changed, selftest and merge verify completed with exit 0. Selftest: 2535 pass, 6 deferred todos, 0 fail across 178 files, 156.47 seconds. Full framework:verify completed successfully, including the formerly red factory-update and satellite-content suites and the real dropped-route deployment case (passed in 100.30 seconds). F9 does not reproduce on the holder-only stack; its integration issue remains associated with the removed stack and is not claimed repaired here. All logs saved in `merge-evidence/21819d30/`.

The phase-outcomes owner's briefs were gathered earlier in this session; other leaves remain open, so this holder alone does not complete that parent issue. No advisory or operator-only action. Proceeding to merged --check for the exact tested top.

The first merged --check call was refused because verification generated the same untracked backlink-fixture Python cache as before. Removed only that generated __pycache__, verified clean status, and repeated the exact call. Result: `ok` (exit 0), recording tested top af72f4f4e746dfa52c9b81c1da2358737ad86911. No source or tracked file changed; green checks remain valid.

Actual completion: `akrogon phase unit-outcome-evaluator merged --slot B --attempt 21819d30-4a78-499b-98b0-c64227191af0` returned `moved merged` (exit 0). The command owns the push and recorded the leaf merged. No issue complete or epic complete line was printed, so no broadcast was triggered.
