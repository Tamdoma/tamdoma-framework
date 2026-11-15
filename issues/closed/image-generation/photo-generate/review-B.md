# Review B: photo-generate

Date: 2026-11-13
Phase: check.review, initial blind review
Base: `81ee7dd9203a1c1cb77481f9f3072b0585428012`
Reviewed head: `362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527`
Verdict: **fix**

## Findings

### F1 — Fix: a disconnect after the POST is sent is retried as pre-send

Location: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:315-322`, consumed by the `presend` retry branch at lines 550-572.

Realistic source: the approved Images API POST reaches the provider, which starts work, but the connection closes before response headers arrive. Bun rejects `fetch()` in this situation, rather than returning a Response whose `.text()` later fails. The report acknowledges this exact misclassification.

Trace: `sendOnce` labels every rejected fetch other than AbortError/TimeoutError `presend`; the caller records `failed` and sends another POST. The local HTTP reproduction reads each complete POST body before destroying its socket. It received **2 complete POSTs**, recorded `["failed", "failed"]`, and never reported "possibly charged". This is a transport-level reproduction with real Bun fetch, not an injected error chosen to match a branch.

Consequence today: a possibly charged generation is repeated without a new approval and recorded as definitively failed. This violates brief criterion 3 and design D5's uncertain/no-retry rule. Only failures established to occur before send may use the pre-send retry. Treat ambiguous disconnects as uncertain and retain the existing known-pre-send retry behavior. Add the fail-first regression at the actual transport boundary. The current socket test only replaces `Response.text()` and misses a disconnect before response headers.

Evidence: `check pg-review-B-socket: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-review-B-socket-1794580484541-1606873.log` (diagnostic command succeeds while demonstrating the defect).

### F2 — Fix: mismatched approval does not print the required summary

Location: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:379-388`.

Realistic source: an operator submits an approval hash from an earlier version of the plan. The actual CLI exits 1 with both hashes, but stdout is empty and stderr contains only `HALT PHOTO_APPROVAL_MISMATCH`. It never prints the job count, settings or request limit.

Consequence today: the mismatch path omits the plan information explicitly required by brief criterion 2. Print the same plan summary before rejecting the unequal approval, preserving the zero-call behavior. The current criterion-2 mismatch test catches an exported-function exception and checks only hashes and fetch count, so it cannot catch this omission. Add a fail-first assertion at the CLI output boundary.

Evidence: `check pg-review-B-mismatch: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-review-B-mismatch-1794580493641-1607727.log`.

### F3 — Fix: the CLI discards the final error's request details and full body

Location: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:595-607,639-642`; failure-body provenance truncation at line 545.

Realistic source: an approved CLI invocation receives a non-retryable Images API 400, including the invalid-request/moderation failures named in the design. `runPhotoGenerate` throws an error containing `params` and `body`, but `main` prints only `.message`, whose body excerpt is limited to 600 characters. The request URL, model, prompt and settings never reach the CLI error output. Provenance also truncates error bodies to 2000 characters.

Consequence today: the operator loses the request parameters required by brief criterion 4 on every such CLI failure. A longer provider response also loses its diagnostic tail in both stderr and provenance, contrary to the failure-body record in criterion 1 and the full-context error contract. Preserve the redacted final parameters, status and body at the CLI boundary and retain the redacted failure body in provenance. The current test serializes the exported function's Error and therefore passes despite `main` discarding its fields.

The actual CLI reproduction uses an injected negative 400 response and a synthetic key, not a paid call. It exits 1 with `prints_model=false`, `prints_prompt=false`, `prints_full_body=false`, and `provenance_keeps_full_body=false`. The extended body is a negative criterion input, not a claim that a captured production response had that length. Missing request parameters occur even for a short response.

Evidence: `check pg-review-B-error: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-review-B-error-1794580493643-1607729.log`.

## Verification and scope

Read the brief, design, plan, implementation report, standing design, review references, grounding index and relevant skill area. Reviewed the whole nine-file diff and traced the generated file through `buildPhotosDoc` and `validatePhotoEntries`. No AREA.md changed. Opened the operative `photo-gate.md` page and its parent SKILL.md. The changed instructions include approval inside the same dispatch, plan coverage, landmark skips, retained placements and the generated-only recognizable-face rule. No separate doc/index defect found. No lesson removal is in the diff. The lifecycle prohibition on reading `.env`/`.env.*` was respected.

The report's final criterion runs were read back with `akrogon log`:

- CLI: `implementation/check-pg-cli-tests-final-1794580281594-1589334.log`, 14 pass, 0 fail.
- Gate: `implementation/check-pg-gate-file-final-1794580294983-1589442.log`, 28 pass, 0 fail, including the new gate-half case. The earlier planned filtered gate-half command also has its own green log. The later whole-file command includes that case.
- Configured checks: `implementation/check-cheap-1794580322897-1590886.log`; the verify pass `24324041-e510-4692-a1ce-b13eaa0df4c1` records this exact reviewed head and base, completes with status 0 and includes `skills:typecheck`. No check/runner was skipped, filtered or disabled by the diff. `package.json` only adds the new script to the typecheck list.

Tests and their recordings/helpers were unchanged after the test commit `3475126aa569ae6aab1e37ecb3ce1cba149f2b47`, so these final runs postdate their latest changes. No proof-command correction is claimed. The extra `bunx tsc` invocation does not replace the configured check, which ran separately. No whole check set was rerun in review because current green evidence exists; the three targeted diagnostic runs resolve specific concerns.

Compared both committed successful-response fixtures to `HEAD:issues/chart/image-generation-lane/slots/p3/site-{01,02}-response.json`: both are byte-identical. Reviewed the P3 capture source against the fixed request settings and treatment constraint block. The non-treatment variant remains explicitly unproven, as the locked design permits.

Evidence: `check pg-review-B-recordings-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-review-B-recordings-current-1794580520220-1608305.log`. The earlier `pg-review-B-recordings` command produced no comparison output because its stdin program was not delivered through run-check; it is not comparison evidence and was replaced by the explicit `python3 -c` command above. Every review run printed its completed `check` line.

The reproducible diagnostic source is preserved as `review-B-reproduction.ts` beside this review. Run from the worktree using `akrogon run-check --name <label> -- bun <leaf>/review-B-reproduction.ts socket|mismatch|error` (choose one literal mode). Each mode removes its temporary artifact root in `finally`; the socket mode closes its local listener. Product files were not edited and no commits were made.

## Test-Change trailers

Target range: `81ee7dd9203a1c1cb77481f9f3072b0585428012..362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527`.

Only trailer, in `3475126aa569ae6aab1e37ecb3ce1cba149f2b47`:

> Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts gains the photo-generate criterion-1 gate-half case; the CLI module is imported dynamically inside that case so the planned red stays scoped to it while every existing gate test keeps running.

Judgment: accepted against brief criterion 1 and design's gate-half placement. The diff adds one case and does not change an existing assertion, fixture or recorded output. The other three test/fixture files are new. Using the path rule in akrogon's `src/test-files.ts`, there are no other changed existing test files requiring a trailer.

## Operator actions, grants and counts

No operator actions. `readiness.yaml` has no grants and the pass made no covered operation. All implementation evidence uses recorded responses or negative inputs; the new diagnostics use only localhost transport or a synthetic response and synthetic key. No paid launch, no external live proof, no grant count or cost. The chart's historical P2/P3 paid calls are outside this leaf and were not repeated.

No Nits held. No peer review was read and no peer contact was made.

## check.repair — 2026-11-13

Starting head: `362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527`.
Handed-off base: `81ee7dd9203a1c1cb77481f9f3072b0585428012` (unchanged, no branch refresh).
Handed-off head: `e9efb1a78dedbed4656aef10f1345ed7b049c641`.
Read both initial reviews. A F1 and B F1 name the same unresolved transport defect. B F2 and B F3 are repaired below. No locked decision or model-facing input changed.

### F2 repaired

- Reproduction commit: `b05898c4e35fab22c3a14db18cd1aa7e9a8736b7`.
- Product fix: `530e8979cdada3e6c0ff7279487e16a940d84122`.
- The actual CLI now emits the plan summary before rejecting a mismatched hash. It still exits 1 and never reaches key resolution or fetch. The added regression spawns the CLI and checks the returned summary values and both hashes.
- Before: `check pg-repair-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-F2-red-1794580752268-1614402.log` — missing stdout summary produces a JSON parse failure.
- After: `check pg-repair-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-F2-green-1794580760404-1614700.log` — 1 pass.

### F3 repaired

- Reproduction commit: `2ce7f7e1494e00a7a4cbd2fd2a8fe16768800097`.
- Product fix: `e9efb1a78dedbed4656aef10f1345ed7b049c641`.
- Failed CLI runs keep the existing HALT summary and also print the redacted request parameters, status and full body as one JSON object on stderr. Removed error truncation from all three truncated provenance-record paths. The existing shortened human summary no longer loses diagnostic data because the full body is printed separately.
- The one added regression spawns the actual CLI with a synthetic 400 response and key. It checks parameters/status/full body in stderr, complete error persistence, and key redaction. The temporary preload lives under the existing test's temporary root and is removed by its existing `afterAll` on success or failure.
- Before (final test source): `check pg-repair-F3-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-F3-red-final-1794580811133-1615637.log` — CLI error omits the prompt. An earlier `pg-repair-F3-red` run demonstrated the same defect before simplifying the new test's type annotation; the final red above supersedes it.
- After: `check pg-repair-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-F3-green-1794580811427-1615797.log` — 1 pass.

### Planned proofs on the committed repair head

The changed producer and test file invalidate the earlier CLI and gate-half proofs, so both exact plan commands were rerun after the final product commit. These planned tests were authored by A and pass on B's repaired head:

- `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts`: 16 pass, 0 fail, including all 14 original cases and the two new reproductions. `check pg-repair-cli-planned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-cli-planned-1794580826774-1616102.log`.
- `bun test -t "photo-generate gate half" ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`: 1 pass, 27 filtered as planned. `check pg-repair-gate-planned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-repair-gate-planned-1794580827740-1616103.log`.

All cited logs were read back with `akrogon log`. Each run completed with its own `check` line. The planned green suite does not resolve F1, whose disconnect-before-response-headers case is absent from that suite. No configured `checks` or `merge_checks` were run on this head because the destination is check.fix, not merge. The initial head's configured green receipt is historical, not claimed for the repair head.

Both reproduction commits carry a `Test-Change` trailer naming the exact existing test path and the finding's realistic source/brief criterion. Neither changes an existing assertion, fixture or recording. Product fixes are separate commits, one per finding. `git diff --check` passes and the worktree is clean. No docs changed because these repairs restore the documented contract. No paid/live external operation, no grants or counts, no operator actions. No reusable Nit held by B.

### Handed to A

- **F1 (A F1 and B F1)** — test-expectation correction exception. The existing planned case `a pre-send connection error is retried once; a post-send socket error is uncertain and never retried` constructs `new TypeError("fetch failed: ECONNREFUSED")` with no direct transport code and no cause, but expects it to be retried and saved. A safe classifier can establish a pre-send failure from a real connection/DNS code; a generic no-code rejection cannot establish that the POST was not sent. Correcting the test's expectation/input and the associated producer behavior belongs to A under check-issue's explicit exception for "any correction of a test expectation". The unchanged `sendOnce` currently still retries all non-timeout fetch rejections. Do not retain A's suggested no-cause → presend behavior merely to preserve that test. Use the existing Bun runner, injected fetch and local HTTP server pattern in `review-B-reproduction.ts socket` to add the missing after-send/before-headers regression, correct the pre-send case to represent an established connection failure, then repair the producer and show red-before/green-after with the planned CLI and gate proofs. No new proof machinery or paid capture is needed.

## check.review re-check — 2026-11-13

Prior reviewed base: `81ee7dd9203a1c1cb77481f9f3072b0585428012`.
Prior reviewed head: `362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527`.
B repair handoff head: `e9efb1a78dedbed4656aef10f1345ed7b049c641`.
Current base: `81ee7dd9203a1c1cb77481f9f3072b0585428012`.
Reviewed head: `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`.
Verdict: **ready**.

A records a fetch/rebase refresh that was already up to date. Independently ran `git range-diff` between the prior and current base/head ranges: the original three commits are unchanged, and the six added commits are exactly B's two reproduction/fix pairs and A's F1 reproduction/fix pair. No main commits or conflict resolutions entered the review. Reviewed only those repairs and the evidence resolving earlier findings. Range evidence, read back with `akrogon log`: `check pg-recheck-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/image-generation/photo-generate/implementation/check-pg-recheck-range-diff-1794581124758-1637138.log`.

### Earlier findings

- **F1 resolved:** `1c8a275b04d9ef4abcf2a03499ce850c49ef815d` replaces the ambiguous synthetic pre-send input with an actual closed-port refusal and adds a real server that reads the POST then destroys its socket before headers. `7f6b9be9a44e5cb0757e94de0d4749c81520c86e` only retries recognized connection-phase errors; socket resets and unidentified failures become uncertain. The new transport regression asserts one received request, one uncertain record, no retry warning and the possibly-charged report. The existing uncertain-resume case still proves no subsequent call under that plan hash. The corrected refusal case preserves the intended one-retry outcome with real transport evidence.
- **F2 resolved:** the mismatch path still prints the summary before rejecting approval. Its CLI reproduction passes on the current head.
- **F3 resolved:** the CLI still prints complete redacted parameters/status/body and keeps full redacted error data in provenance. Its CLI reproduction passes on the current head.

### Evidence checked

Read the current brief, design, plan, implementation report and review references. The current producer's successful-request shape, prompt, model, settings and recorded response fixtures are unchanged by repair. No new capture or paid action is required. Reopened `photo-gate.md`: repairs restore its existing behavior; no documented behavior changed and no AREA.md changed.

Read the following evidence with `akrogon log`:

- F1 red before its product repair: `implementation/check-pg-fix-F1-red-1794581002377-1622792.log`, 16 pass/1 fail. The actual post-send socket case fails because the error reports generation failed instead of possibly charged. The report ties this to the pre-fix product head `e9efb1a78d`.
- Current exact planned CLI command: `implementation/check-pg-cli-tests-final2-1794581022889-1623613.log`, 17 pass/0 fail. Includes the corrected refusal case, the new post-send disconnect, F2/F3 and the existing criteria 1–5 cases.
- Current exact planned gate-half command: `implementation/check-pg-gate-half-final2-1794581024129-1623717.log`, 1 pass/0 fail, 27 filtered as planned.
- Configured check output: `implementation/check-cheap-1794581062975-1625461.log`. Verify pass `c9dcd198-9f05-4f6e-a117-b15055674010` records the exact current base/head/tree, completed status 0 and `pending: false`. This is the configured green receipt on the reviewed head, including the typecheck. No known-red exception is needed.

The criterion proofs postdate the last test change (`1c8a275b04`) and final producer change (`7f6b9be9a4`). The planned commands still run the same required cases; no test or runner configuration was skipped, disabled or filtered beyond the plan's existing gate-half filter. There is no proof-command correction and no rejected merge run to reconcile. Current green evidence was sufficient, so review reran neither the criterion proofs nor configured checks. `git diff --check` passes and the worktree is clean.

### Additional Test-Change trailer

The original and B-repair trailers remain listed above. The only additional trailer in the current target-to-head range is on `1c8a275b04d9ef4abcf2a03499ce850c49ef815d`:

> Test-Change: .claude/skills/dev-render-satellite/test/photo-generate.test.ts review B F1 (realistic source: a live POST reaches the provider and the connection closes before response headers): replaces the ambiguous no-code TypeError case with a real transport post-send socket-destroy regression and an established closed-port connection-refusal case

Accepted against the recorded F1 transport reproduction, brief criteria 3/4 and design D5/D6. The replaced synthetic expectation could not establish the send boundary. Its intended connection-refusal behavior remains tested and green, while the newly added case catches the paid-retry defect. No other old test/fixture path changed in A's repair, using `src/test-files.ts`.

No new Fixes or Nits held. No operator action, paid launch, grant use or unexplained live activity. All earlier Fixes are resolved. Ready for merge.

## Merge attempt — 2026-11-13

Attempt: `a1171f4d-9f57-47f2-9e62-153551b2682d`, wake `red`.
Applied top/tested head: `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`.
Rebase target/batch built-on: `81ee7dd9203a1c1cb77481f9f3072b0585428012`.
The worktree matches the applied top and is clean. No fetch, rebase or code change made at this merge seat.

Initial rejected merge run: `da8e68d1-6816-46da-b48a-76fa00268254`.
Configured command exactly invoked: `bun run framework:verify` (merge label `verify`), launched by `akrogon verify --attempt a1171f4d-9f57-47f2-9e62-153551b2682d` in the automatic land run.
Kept log, read through `akrogon log`: `implementation/check-verify-1794581793562-1639941.log`.

The failing unit is `test:cf-workers-deploy`, test `capture fails its settle bound naming route, width and a load-blocking request` at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10290`. Expected the error to contain the local `/hang.img` URL, but it reported `capture did not settle for route "/" at 390px within 1000ms; unfinished requests: ` with no URL. The test runner ended normally with 608 pass, 1 fail; the full configured command ended with exit 1. Other `[FAIL]` strings from negative fixture scripts are not additional failed tests.

Initial causal judgment: no cause found in this leaf's diff. The failing capture test and its browser-capture implementation are untouched. The leaf adds a standalone image producer and its tests, photo-gate instructions, a schema, a non-secret env template name and one typecheck-list entry. It changes no deployment/capture code or runner scheduling. The observed missing pending-request diagnostic is outside this leaf's done-criteria. Taking the required single retry of the same merge verify command, arguments and scope on the unchanged head; no repair or passing status is claimed yet.

Merge retry result: **inconsistent first run; retry green**. The required retry `akrogon verify --attempt a1171f4d-9f57-47f2-9e62-153551b2682d` completed with exit 0 on the unchanged head `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`. Verify run `b330d10a-1960-42ca-8da8-f339d5f3bf1f` ran the same `bun run framework:verify` command and scope. Kept output, read back through `akrogon log`: `implementation/check-verify-1794582447857-1942735.log`. The previously failing capture test passes in this run, the deployment suite has 0 failures, and the renderer suite has 0 failures. The wrapper reports `verify merge 7f6b9be9a44e5cb0757e94de0d4749c81520c86e: green`.

Judgment: the unchanged retry establishes an inconsistent check, not a product repair. Both initial red and retry green logs are preserved above. No code, test expectation, proof command or configuration changed. No known-red/base comparison or base-red filing is applicable after a green retry. All leaf done-criteria proofs remain green as recorded at re-check. Proceeding to the merge gates under this attempt.
