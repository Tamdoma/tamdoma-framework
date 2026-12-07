# Review B

2026-12-07, check.review, implement: inline. Verdict: **fix**.

Base: `6d6d14c107b41d32a6f3597e40fb9c8248e8972d`.
Reviewed head: `85126f39d4230abdb2e651ef355484d32e741dcd`.

Read the brief, design, plan including the door's heavy-out waiver, implementation report, affected test diff, cited plant evidence, hooks AREA and the installed standing design. The release-specific standing-design path in the plan has expired; the installed `skills/chart-issues/assets/standing-design.md` was read instead. No product behavior or documented command changed. No AREA.md changed. No source edits or commits in this review.

## Verification

- The configured cheap check is green in receipt `fe17629b-6175-4bee-a317-3e7594d31839`, log `implementation/check-cheap-1796604837291-4150211.log`, read with `akrogon log`. Its tested head `2cf8cc86aa` and reviewed head have the same tree, `17cb8358dcf0a64f8e4d644f7055d64b1292699f`. The later commit adds trailers only. No rerun needed for that receipt.
- `check review-B-audit-record: 0 implementation/check-review-B-audit-record-1796605198192-437427.log`, read back with `akrogon log`, records the tree comparison, report/inventory counts, trailer coverage and unchanged exclusions. All eight exclusion paths have an empty diff. There are 77 changed paths, including 32 deleted fixture files. This is a read-only record audit, not a criterion-proof replacement.
- An earlier `review-B-audit` command launched Python through stdin that run-check did not forward. It completed with an empty log and proves nothing. The audit-record command uses `python3 -c` and contains the actual output. Neither command launched a live operation or created fixtures.
- The saved plant controls for the two secret-field-registry deletes are non-vacuous and their named catchers fail under the planted defects. Their use of title filters does not conceal a zero-test pass, although it differs from plan D6. These logs do not establish plants for the other risk-area deletes in F3.
- No fresh paid/live operation, full suite, merge check or code mutation was run. Existing runner/helpers suffice for the missing records below. This is not a missing-proof-machinery stop.

## Fixes

### F1 — Protected refusing and allowing cases were deleted

Brief criterion 2 says the P1-P11 protections keep **every refusing and allowing case**. The design names partner-identity as P5 and worker bounds as P8. The diff removes, among others:

- `validate-partner-identity.test.ts`: `non-map document blocks naming the field`.
- `validate-parallel-execution.test.ts`: `write-content allowed prep/init-manifest is ALLOWED`, both technical-SEO redirect-inventory allowing/refusing cases, and `isAllowedPrepSubroutine reads explicit allowed_prep from write-content frontmatter`.
- `effort-guard.test.ts`: `equal slot pin allows`, `env override matching pin allows`, and `managed list applies alone and allows`.

These are real validator inputs for partner registry writes, named skill dispatches and worker settings, not prose pins. For example, `hooks/index.ts` calls `validatePartnerIdentity` on registry writes, and the deleted scalar-content case takes the document-type branch absent from the surviving map-without-name case. The report labels the corresponding surviving cases protection-negative but calls the removed cases ordinary redundancy. That classification cannot override the explicit preservation requirement. The consequence today is a trim outside the approved protection boundary. Restore the protected cases and correct their recorded dispositions. This finding does not ask for new tests. The mandatory salvage commits are not rejected by this finding.

### F2 — Named redundancy choices contradict the kept evidence or the actual catcher

These are factual contradictions in the choices' recorded evidence, not alternate preferences about how many cases to keep:

| Recorded deletion | Contradicting fact |
|---|---|
| `halt-signal`: `a halt signal on a later line still matches` is covered by the status/precedence cases | `check-plant-halt-signal-first-line-only-1796583688010-511138.log` is green, 12 pass, under the named first-line-only defect. The precedence case returns the earlier status before inspecting the later HALT. It never proves a later HALT is recognized. |
| `effort-guard`: `equal versions compare 0` is covered by `cap equal to pin allows` | `check-plant-effort-guard-eq-nonzero-1796582259572-2755888.log` fails only the two subsequently deleted version-equality/padding cases. The claimed cap catcher stays green. `evaluateDispatch` compares effort ranks and does not call `compareVersions`. |
| `contracts-verify`: T46 inline model without effort is covered by T45 | T45 supplies an effort pin and expects a finding. Deleted T46 supplies no effort and expects a clean result. `contracts-verify.ts:320` branches on the presence of effort. A positive refusal does not exercise the exemption. |
| `video-intake-recordings`: role-run integrity/role-record and transcript/meta binding cases are covered by the acceptable replay | The replay reads `quality-acceptable/verdict.json` over generated media. It reads no role-run record, transcript, session or meta. The role-run fixture was actually deleted while that claimed catcher remains green. |
| `writer-proof`: recording metadata/dispatch/log integrity and the deliverable metadata-boundary case are covered by the output-structure cases | The surviving `writerInventory` reads output Markdown only and explicitly removes frontmatter and everything after `<!-- METADATA -->`. It does not inspect session, meta, transcript or worker log. |

Sources and present consequences: the HALT matcher consumes real worker replies and whole declared logs (`skill-completion.ts`, `batch-lane.ts`, `satellite-trial-ledger.ts`), so the removed later-line case leaves an explicitly important terminal-signal failure without its claimed catcher. The version and inline-contract rows remove objective boundary proofs on a false premise. The recording rows claim coverage of artifacts their catcher never reads, so criterion 1's deletion reasons are not supported. Re-evaluate these named choices with this evidence. A genuine no-keep verdict may still justify a recording pin's deletion. Do not retain a false redundancy claim or add tests merely to prove a model choice.

### F3 — Destructive migration deletes have no required plant record

The report says the only risk-area deletes are the two secret-field-registry rows, but `ensure-spec-exists.test.ts` also deletes `migrate-patch-archive > removes an empty legacy archive` and `migrate-patch-archive > is idempotent after a completed migration`, both with `risk: no` and no plant. The latter explicitly checks that saved patch bytes survive a second migration.

The real source is `ensureSpecExists()` invoking `migratePatchArchive()` on an existing checkout. That function copies operator patch content and recursively removes the legacy directory (`ensure-spec-exists.ts:137-178`). These cases touch data loss and destructive cleanup under brief criterion 2 and plan D5, regardless of whether a surviving case makes them redundant. The current deletion lacks the required named-catcher plant record. Correct the risk choice and supply the existing-runner proof for any deletion retained, or restore it. No new test file is requested.

### F4 — Final criterion-proof runs are missing

The report claims every owned file was rerun at close for 575 passing cases. The kept aggregate after-inventory log instead records **555**. Its per-file output is stale for restored cases: effort-guard 22 versus declared 24, paths 14 versus 18, contracts-verify 35 versus 38, admission catalog 1 versus 2, engine 8 versus 10, page-line-contract 1 versus 3, section-shape-alignment 6 versus 7. The final JSON is an inventory assertion, not a current test-run record. The cheap receipt typechecks hooks but does not execute this owned-file suite.

Criterion 1's D12 structure/forge proof is also described only as `python3 /tmp/d12-structure-check.py` with success claims. No kept structure or forge log is present or cited. Criterion 5's final video reader results likewise lack cited kept before/after runs for the last fixture deletion. These gaps prevent acceptance of the planned final proof, independently of whether the code would pass.

Record the missing current owned-file runs using the planned exact `bun test --isolate ./<path>` commands, excluding the heavy-out file. Record D12's final validation and forge outcomes and the required reader comparisons through run-check, cite the resulting check lines and read their logs. Reuse valid current logs where they exist. No full-suite rerun or new machinery is requested.

### F5 — The fixture/runner/script sweep lacks its item decisions

Criterion 5 requires a disposition for every owned fixture/test-data item, runner and script line, including the other fixture folders the owned files read. The report gives summary paragraphs for context-delivery and video-intake but no complete sweep inventory or per-item decisions. It says the writer recording fixture is judged below, but no such judgment follows. For example, writer `recordings/writer/{handoff.json,session.json,meta.json,transcript-child.jsonl,output/log.md}` remain tracked after their consuming cases were deleted. The surviving writer cases read only the two output pages. Likewise video quality recording session/handoff/judgment-record files remain after their reading cases were removed.

The present consequence is an unfinished area sweep: neither a surviving reader nor an explicit applicable reason for retaining each such artifact is recorded, and the review cannot establish the required removal of unread data. Finish the scoped sweep, distinguishing needed recording provenance from unused data, and record all runner/script dispositions. Use the existing tracked-reader/stamp searches and record the required comparisons for actual cuts. Do not delete provenance merely because no executable test reads it without weighing the standing replay rule.

### F6 — Required regression and yield data are absent or inconsistent

Criterion 4 requires unmatched regression titles listed for the reviewer. The report explicitly withholds 1,544 unmatched titles, reasoning that exact non-matches must belong outside the area. Plan D10 instead requires that evidence to remain available for interpolated/partially recoverable titles, and N2 acknowledges incomplete retained logs. Omitting it prevents the promised regression-catcher review. Include the titles in the report or a preserved linked scan artifact and assess any recoverable owned-file matches.

Criterion 7's final yield also needs reconciliation. The record has 750 verdict rows, 575 keep and 175 delete, while the stated 743 baseline comes from the post-salvage inventory and excludes the seven retrospective deletions. The quoted `743 - 188 + 20 = 575` is not a complete base-to-head yield. Report the two baselines explicitly and the corresponding totals, plus fixture and script-line kept/deleted/trimmed counts. The actual diff deletes 32 fixture files. File states are 23 kept, 42 trimmed, four deleted. This requests missing numeric content, not a specific prose/table format.

## Gap decisions and scope

- D1/D4/D11/D15 correctly identify the protected scope, four scans, reserved ledger case and cause-fix-only unit-verdict file. F1 concerns their implementation, not a new scope. Accept D15's no-trim/no-slow-sweep resolution.
- D2/D8 correctly require salvage and R-tier first. Both salvage commits precede trimming. Accept reuse of the unchanged carried git-ops cause-fix proof and the already-main unit-verdict fix. Incremental commits exist.
- D3/D10/D12-D14 are reasonable record/scan/proof choices. F4-F6 name missing results, not a demand for permanent tests. The heavy-out waiver is explicit operator steering and the page-data-annotations file ends byte-unchanged.
- D5-D7/D9 correctly require plants in risk areas, current narrow runs, reader/stamp checks and surviving catchers. F2-F5 identify concrete breaches. No new test file was added, so no added-file proof-order exception is needed.

## Repair routing

F1, F2, F3 and F5 involve recorded model dispositions and are **Handed to A**. F1 also enforces a locked protection decision. A must redo the named choices using the contradictory/missing evidence, with no change to brief or design.

F4 and F6 are B's missing recording/report corrections using existing tools and unchanged product code. Therefore at least one Fix is B's own and the requested route is **check.repair**, not a direct check.fix move. B completes its doable work before handing the recorded choices to A. No operator actions or missing-machinery blocker.

## Nits

None held separately from the blocking findings.

## Test-Change trailers

All 77 final diff paths have explicit trailers. Trailer-only commits cover the original trim and fixture sweep omissions. The aggregate `.claude/hooks/tests/fixtures` trailers alone are not path/glob coverage, but the final explicit file trailers close that gap. Trailers for fully restored hash-canonical and page-data-annotations describe intermediate commits and do not authorize a final change to those files.

Salvage/fix trailers cite the retired audit's named verdicts and cause evidence. The remaining trim/delete trailers cite this leaf's report. Their source is present, but its protection, redundancy and risk decisions remain unacceptable where F1-F3 apply, and its sweep evidence is incomplete under F5. Restoration trailers cite concrete uncovered branches or plant counterevidence and restore original cases. Listing below is verbatim from the reviewed range.

```text
63563ea005 fix(hook-guard-test-audit): R1 A5 cause fix — git add outran the 1 ms kill
.claude/hooks/tests/git-ops.test.ts — hook-guard-test-audit R1: A5 cause fix: git add of 300 files outran Bun's late 1 ms kill; an fsmonitor hook now blocks git add so the deadline always fires first

dccd89c13a test(lean-tests): hook-guard-test-audit X1 — delete audit-verdicted cases
.claude/hooks/tests/git-ops.test.ts DUP — hook-guard-test-audit X1 verdicts, 1 cases removed
.claude/hooks/tests/handoff-inputs-checked.test.ts TEXT — hook-guard-test-audit X1 verdicts, 3 cases removed
.claude/hooks/tests/path-security.test.ts DUP — hook-guard-test-audit X1 verdicts, 2 cases removed
.claude/hooks/tests/scan-section-shape-alignment.test.ts DUP — hook-guard-test-audit X1 verdicts, 1 cases removed

3621978208 test(lean-tests): hook-guard-trim-area — delete 188 no-keep or redundant cases, 4 whole files

53136e0352 test(lean-tests): fixture sweep — drop unread recordings

3c36e1e619 temp: restore fixture recordings for plant controls — re-deleted at trim close

ad815c33c5 test(lean-tests): restore 3 cases — plant evidence disproved their redundancy claims
.claude/hooks/tests/effort-guard.test.ts RESTORE — hook-guard-trim-area: 1 case restored, plant evidence disproved the redundancy claim (check-plant-effort-guard-* logs in the leaf implementation folder)
.claude/hooks/tests/page-line-contract.test.ts RESTORE — hook-guard-trim-area: 2 cases restored, plant evidence disproved the redundancy claims (leaf implementation/report.md)

8169626650 test(lean-tests): restore page-data-annotations-dispatch — heavy-out waiver, file left to its cut-heavy leaf
.claude/hooks/tests/page-data-annotations-dispatch.test.ts RESTORE — hook-guard-trim-area: heavy-out waiver, the file is left to its cut-heavy leaf byte-unchanged (door note cut-order.md Taken Q1)

290a937874 test(lean-tests): restore 4 shared-deliverables cases — marker read path has no other coverage
.claude/hooks/tests/paths.test.ts RESTORE — hook-guard-trim-area: 4 shared-deliverables cases restored, the marker-following read path has no surviving catcher

8c4ce0f5d8 test(lean-tests): restore real-tree catalog parity — fixture-only coverage leaves live-tree edge cases blind
.claude/hooks/tests/admission-skill-catalog.test.ts RESTORE — hook-guard-trim-area: real-tree parity case restored, the deleted no-body-scan and template/symlink cases stay redundant with the surviving depth-filtered equality

a844cd3034 test(lean-tests): restore 2 engine cases — fail-open integration proof and scan anti-vacuity
.claude/hooks/tests/engine.test.ts RESTORE — hook-guard-trim-area: 2 cases restored, no surviving catcher for either behavior

5a2b2f1230 test(lean-tests): restore 4 hash-canonical cases — YAML path and mutation legs have no redundant coverage
.claude/hooks/tests/hash-canonical.test.ts RESTORE — hook-guard-trim-area: 4 cases restored, distinct code paths with no surviving catcher

27b935bb2c test(lean-tests): restore effort-guard exact-id inclusion — distinct matching family
.claude/hooks/tests/effort-guard.test.ts RESTORE — hook-guard-trim-area: 1 case restored, exact-id matching family uncovered

d064ce09ec test(lean-tests): restore 3 contracts-verify cases — empty-record branch and extension.yaml scan source
.claude/hooks/tests/contracts-verify.test.ts RESTORE — hook-guard-trim-area: 3 cases restored, distinct branches and scan sources uncovered

eefba5acd8 test(lean-tests): restore T01c required_fields scan — anti-vacuity witness
.claude/hooks/tests/scan-section-shape-alignment.test.ts RESTORE — hook-guard-trim-area: 1 case restored, vacuity witness with no surviving catcher

d69afd6043 test(lean-tests): re-delete temp-restored fixture recordings — unread by surviving tests
.claude/hooks/tests/fixtures DELETE — hook-guard-trim-area: unread fixture recordings removed, no test references them

6c486ae4d2 test(lean-tests): Test-Change trailers for the trim commit files
.claude/hooks/tests/landing-writer-contract.test.ts DELETE — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/motion-probe-judgment.test.ts DELETE — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts DELETE — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/secret-field-registry.test.ts DELETE — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/analytics-preflight-election.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/apply-change-routes.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/backlink-run-identity.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/browser-default-chain.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/browser-policy.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/context-delivery.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/context-pages.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/custom-page-registration.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/default-browser-policy.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/ensure-spec-exists.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/halt-signal.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/handoff.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/hooks-selftest-hermeticity.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/log-facts-contract.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/pack-registry.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/posttool-read.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/registry-path-normalization.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/rule-path.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/satellite-config-gate.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/skill-invocation-guard.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/skill-registry.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/spec-sandbox-paths.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/strategy-output-relocation.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/typed-entry.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/unit-execution-lanes.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/validate-handoff-schema-landing.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/validate-parallel-execution.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/validate-partner-identity.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/video-intake-recordings.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md
.claude/hooks/tests/writer-proof.test.ts TRIM — hook-guard-trim-area: no-keep or redundant cases removed under the 2026-12-05 keep rule, verdicts recorded in implementation/report.md

2cf8cc86aa test(lean-tests): sweep oversized unread video-intake transcripts — 512 KB audit
.claude/hooks/tests/fixtures DELETE — hook-guard-trim-area: oversized unread fixture recordings removed, no test reads them

85126f39d4 test(lean-tests): Test-Change trailers for swept fixture files
.claude/hooks/tests/fixtures/context-delivery/host-reminder-entry.md DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/child-ab543ea9c4d26e805.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/child-ab8db315a1812517c.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/child-ac70108f985fada48.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/child-adb8ff3fa575a9716.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/combined/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/heaviest-route/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/heaviest-route/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/near-limit/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/near-limit/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/new-site/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/new-site/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/over-limit/failure.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/over-limit/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/oversize-handoff/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/oversize-handoff/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/page-failure/failure.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/page-failure/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/persisted/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/persisted/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/recordings.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/shell-disabled/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/context-delivery/recordings/shell-disabled/transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/quality-acceptable/child-transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/quality-degraded/child-transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/README.md DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/child-transcript.jsonl DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/handoff.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/meta.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/role-record.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md
.claude/hooks/tests/fixtures/video-intake/recordings/role-run/session.json DELETE — hook-guard-trim-area: unread or oversized fixture recording removed under the area sweep, reader proof in implementation/report.md

```

## check.repair — 2026-12-07

Starting head: `85126f39d4230abdb2e651ef355484d32e741dcd`, unchanged since review. B will repair F4's missing recordings and F6's missing numeric/scan records using existing Bun, Git and Python commands. No product or test edits are needed for those corrections. The report's model decisions remain A's.

### Handed to A

- F1: protected-case dispositions. Exception: recorded model choice against a locked preservation requirement.
- F2: the named redundancy choices. Exception: recorded model choice, to be redone with the contradictory evidence named in F2.
- F3: migration risk/disposition choices. Exception: recorded model choice. Any retained deletion needs its existing-runner plant evidence.
- F5: fixture/runner/script sweep choices. Exception: recorded model choice. B can record current reader results but cannot choose the missing dispositions.

No operator action or missing proof machinery is involved. The final D12 green result depends on A supplying F5's missing sweep records and the final F1-F3 dispositions. B will record what validates now and the deliberately broken-record probes, leaving no false final-green claim.

### F4 current-run and fixture-record repair

Existing tool: Bun's configured test runner, unchanged test cases, one exact `bun test --isolate ./<path>` invocation per surviving non-heavy owned file. No product or test edit. At reviewed head, **64 files / 573 cases / zero failures** are now recorded. The heavy-out file's two cases are excluded under the door's waiver, rather than claimed as freshly run. `implementation/repair-B-current-inventory.json` preserves every command, check name, log, pass count and case title. The aggregate record is `check repair-B-current-record-fixed: 0 implementation/check-repair-B-current-record-fixed-1796605592683-486635.log`; all 64 component logs and this aggregate were read through `akrogon log`.

The first record extractor wrongly required Bun's `expect()` counter even for the hash-canonical cases, which use Node assertions. Its log `check-repair-B-current-record-1796605566251-484490.log` records that extraction error. The corrected extractor records an absent Bun counter as null, preserves all eleven hash-canonical cases, and changes no command, test, case or acceptance result.

A deliberate product break was made only in a fresh scratch worktree: `isPackSecretEnvReference` always returned false. The unchanged pack-manifest-shared file ran all eight cases and failed four, including `secret env guard accepts string and input forms`. Restoring the product source ran the same eight cases green (18 expect calls). Evidence: `check repair-B-current-break: 1 implementation/check-repair-B-current-break-1796605926988-532206.log`, then `check repair-B-current-break-restored: 0 implementation/check-repair-B-current-break-restored-1796605927586-532327.log`. This proves the added run recording can capture an actual product failure without changing the accepting tests.

Fixture comparison: the scratch worktree used current head code and restored all 32 deleted fixture files from the reviewed base, then removed exactly those files. Before/after commands used the same complete test files, with no title filter.

| Reader | Before and after pass | Before and after expect calls |
|---|---:|---:|
| context-delivery.test.ts | 30 | 79 |
| video-intake-recordings.test.ts | 2 | 13 |
| video-intake-optimizer.test.ts | 25 | 216 |

Commands and kept log paths are in `implementation/repair-B-reader-comparison.json`; all six successful logs were read with `akrogon log`. Media-intake-spine is heavy-out because it builds a fixture site. Plan Implementation notes and the heavy-out list already waive it. It was neither executed nor filtered to create a smaller substitute.

The first scratch attempt linked the checkout node_modules. The optimizer's binary containment fixtures correctly refused that layout (21 pass, four fail in `check-repair-B-reader-before-video-intake-optimizer-1796605649058-491191.log`). The scratch setup was corrected to the configured locked `bun install --frozen-lockfile --backend=copyfile`, recorded in `check repair-B-scratch-setup: 0 implementation/check-repair-B-scratch-setup-1796605702944-500078.log`. The complete optimizer file then ran 25 cases and 216 expect calls green before and after the fixture deletions. This is a proof-environment correction, not a product defect or a change to the tested cases. The synthetic dependency layout is the identified cause, so no unrelated-base-red claim is made.

### F4/F6 record corrections and final proof

The new function check runs on the actual 69-file inventory and current-run counts. Its first kept run identified three stale file states. B corrected the record from `handoff-inputs-checked: kept` to `kept-trimmed`, and from `hash-canonical: kept-trimmed` and `page-data-annotations-dispatch: kept-trimmed` to `kept`. The real diff and the mandatory salvage deletions are the source for those corrections (brief criteria 1 and 7). No case or source file changed.

- Before: `check repair-B-record-before: 1 implementation/check-repair-B-record-before-1796606322212-625064.log`, naming those three discrepancies. The initial run waited for satellite-chain-trim-area's land lock before starting.
- After: `check repair-B-record-after: 0 implementation/check-repair-B-record-after-1796606378317-807888.log`, 69 file records, 750 case records, 750 base cases, 743 post-salvage and 573 current non-heavy passes.
- Empty-record forge: `check repair-B-record-empty: 1 implementation/check-repair-B-record-empty-1796606394610-808713.log`, rejecting missing required file records.
- Dropped-row forge: `check repair-B-record-dropped: 1 implementation/check-repair-B-record-dropped-1796606394746-808790.log`, rejecting the missing activate-before-scaffold case with the other 749 rows unchanged.

These checks validate record function only. They do not grade reasons, select keep/delete outcomes, or claim the missing sweep decisions exist. The temporary validator's source and results are preserved in `implementation/repair-B-structure-evidence.json`; the temporary executable and forge inputs are removed at cleanup. **Full D12 acceptance remains dependent on A supplying F5's sweep records and the final F1-F3 dispositions.** No new suite check or runner was added.

F6's old `743 base` claim is corrected to `750 pre-salvage -> 743 post-salvage -> 575 final`, with 175 total deletions. The final file states are 24 kept, 41 trimmed and four deleted. The two assigned fixture folders have 52 base files, 20 retained, 32 deleted and zero trimmed. All four package script lines directly referencing owned files or the scanners are unchanged. The narrower scope is explicit in the report and `repair-B-yield-record.json`. F5 still owns the other fixture/runner sweep decisions and their complete yield.

The repaired regression record includes red command rows **and** the red rerun fields of subsequently successful records: 588 red command records, 359 distinct logs read through `akrogon log`, and 229 unavailable command logs, each listed with its reason. Seven exact owned titles across five files still exist in the current inventory. All 826 unmatched titles are preserved in `repair-B-regression-titles.md`, with source references and 46 non-case names in `repair-B-regression-scan.json`. Historical log loss stays explicit. Adjacent headers from interleaved output are not reliable file attribution. The original unsaved 1,544-title claim is withdrawn, not relabelled as a clean scan.

Evidence: `check repair-B-regression-complete: 0 implementation/check-repair-B-regression-complete-1796605901808-529160.log`, and `check repair-B-yield-and-scan-check: 0 implementation/check-repair-B-yield-and-scan-check-1796606422857-810850.log`. The latter recomputes case totals from the recorded inventories and salvage diff, confirms assigned-folder arithmetic and unchanged package lines, checks every unmatched title is retained, and confirms all seven matched titles survive. Both logs were read back.

The first regression extraction attempted a watch log outside akrogon's supported owner boundary and stopped with the recorded `LogError`. The corrected extraction explicitly records unsupported or unavailable log sources and reads owner archives via `akrogon log`. A first complete-pass extraction omitted nested rerun records; its result was superseded by `repair-B-regression-complete`, which includes them and recovers T-H and the git timeout catcher. Neither intermediate extraction is final proof.

### Repair disposition

B has completed the independently doable F4 recordings and F6 data corrections. No branch code, test, fixture, config or dependency file changed, and there is no repair commit. The remaining full-sweep yield and final D12 green result require A's missing F5 decisions, not additional B machinery or an operator action.

F1, F2, F3 and F5 remain handed to A under the recorded-model-choice exception listed above. A must update affected verdicts, fill the sweep, update its final yield and rerun D12 after those inputs change. Rerun only the non-heavy proofs whose inputs A changes. This pass does not request or run a merge check or another configured verify receipt because the destination is check.fix.

Cleanup: `check repair-B-cleanup: 0 implementation/check-repair-B-cleanup-1796606512444-814164.log` confirms the scratch worktree, dependencies, temporary validator and forge files were removed and their absence checked. The log was read back. All four program terminals created by B were removed after exit. Final branch head remains `85126f39d4230abdb2e651ef355484d32e741dcd`, with a clean worktree. Only lifecycle artifacts changed.

## Re-check after check.fix — 2026-12-07

Verdict: **fix**. Prior reviewed base/head: `6d6d14c107b41d32a6f3597e40fb9c8248e8972d` / `85126f39d4230abdb2e651ef355484d32e741dcd`. Repaired head: `398f872c04e80e47094b741706b0168772dbf114`. A did not refresh or rebase the branch. This review covers the four appended repair commits only, not a new review of the untouched initial diff.

The repair restores 20 original cases in eight existing files and deletes one unread writer transcript. No product, dependency, runner, package script, AREA or other documentation changed. No new test file. Worktree clean. No covered operation, test rerun, commit or code edit in this re-check.

### Evidence

- Current-head cheap receipt `7c115800-7975-4a29-a3b5-b8fc497b012e` is green at `398f872c04`, tree `0161e83db3c2c815840b134d982f091057d1c16e`; its `check-cheap-1796608811299-2369150.log` was read through `akrogon log`, with no failed case. No rerun needed.
- Final owned-file record `check-leaf-files-final-inventory-1796608711453-2351742.log` was read back: 64 non-heavy files, 593 passes, zero non-green files. The restored families have current counts: partner identity 11, parallel execution 19, effort guard 30, contracts verifier 39, halt signal 16, ensure-spec-exists 12, pack registry 33 and writer proof 4. The two heavy-out cases are explicitly excluded. The run is after the last repair commit.
- D12 final and both forged-report logs were read back: `check-d12-structure-final-1796608716559-2355814.log` reports 750 rows, 595 keep, 155 delete and 69 files; empty report and dropped-row probes reject their damaged inputs in `check-d12-forge-empty-1796608731916-2356773.log` and `check-d12-forge-dropped-row-1796608732065-2356845.log`. These do not resolve missing choice evidence under F2/F5.
- Reader log `check-sweep-reader-comparison-final-1796608741393-2357139.log` was read back: writer 4/31 expect calls, video recording replay 2/13, video optimizer 25/216, context delivery 30/79, all green. Earlier valid comparisons still cover the original 32 fixture deletions. The heavy reader remains waived.
- Read-only audit: `check recheck-B-record: 0 implementation/check-recheck-B-record-1796609010022-2397029.log`, read back with `akrogon log`. It records the nine repair paths, twenty restored test declarations, complete repair trailer coverage, unchanged exclusions, the retained writer log and the actual recording reads.

### Confirmed findings

F1 is resolved for the named protected cases: the requested P5/P8 cases are restored, along with the additional allowing leg and P1 positive recognition. F3 is resolved by restoring both named migration cases, so those deletions no longer owe plants. F4's missing current-run evidence and F6's base/case arithmetic and unmatched-title record are now supplied. The remaining sweep outcome and its final yield stay with F5.

Most F2 decisions are repaired: HALT boundaries, version equality/padding, T46 and the writer deliverable-boundary case return. Recording integrity/provenance pins that now carry an explicit no-keep verdict no longer claim coverage from an unrelated replay. I raise no objection merely because that is a different acceptable disposition from restoring them. Two named judgment-record rows still have the original factual defect below.

### F2 remains: the two judgment-record catchers do not read judgment-record.json

The quality-acceptable and quality-degraded rows titled `judgment record binds source and output sha256 and echoes the verdict` still say redundant. The revised acceptable reason cites the survivor comparing `entry.quality_judgment.reasons` with **verdict.json**, and the degraded reason invokes the same echo coverage. Neither survivor opens **judgment-record.json**. The first loads verdict.json at `video-intake-recordings.test.ts:150` and reads it again at :203; the degraded case reads the same verdict input and checks its hold. The artifact-name list containing judgment-record.json is unused.

The actual source is this leaf's committed quality recording, and the present consequence is an unsupported deletion justification under criterion 1: the named catcher cannot catch drift in the artifact the deleted case checked. This is the same named F2 harm, not a new coverage demand or a preference about which tests deserve to stay. The row acknowledges that its hash-binding half has no reader, but still incorrectly attributes the judgment-record echo to a comparison between verdict.json and itself. Redo these two choices against their actual inputs. A supported no-keep decision is permitted. No new test, restoration or plant is demanded for the choice.

### F5 remains: writer output/log.md still has no sweep disposition

The live listing still contains `.claude/hooks/tests/fixtures/writer-proof/recordings/writer/output/log.md`. The repaired worker-log test row explicitly says the log is output baggage and no survivor reads it. The sweep paragraph explicitly retains session.json, handoff.json, meta.json and the output pages as provenance, but gives no disposition or keep reason for output/log.md. The writer reader loads only the two page Markdown files at :55 and :125. The other test mentioning writer-proof, batch-library-map, refers to it only in a historical comment and does not read that recording.

This is the item already named in initial F5, still missing from the completed-sweep claim. The actual source is the retained writer recording after its log-consuming test was deleted. Criterion 5 requires a disposition for that file and removal of unread data unless an applicable retained-recording obligation is weighed. The current report neither removes it nor records that decision. Complete this item and its affected fixture yield. The unread transcript deletion itself is accepted, and the recorded provenance exception for the retained stamp files is not challenged. This does not reopen other unchanged fixture choices.

### Handed to A

- F2: redo the two judgment-record redundancy decisions. Exception: recorded model choice contradicted by the named catcher's inputs.
- F5: decide the previously named writer output/log.md sweep item and update its yield. Exception: missing recorded model disposition.

No B-owned independent Fix, operator action or missing proof machinery remains. Since B is the sole reviewer under inline implementation and every remaining Fix is a recorded model choice, route directly to **check.fix** with verdict fix. No configured check or suite rerun is requested for this handoff.

### Repair Test-Change trailers

All nine changed/deleted repair paths have exact-path trailers. The eight restoration trailers cite the named protection/counterevidence findings and match the actual original cases restored. The transcript trailer cites the explicit unread-transcript cut rule, and the current source confirms its helper has no surviving caller. No added-file reason is required. Verbatim repair-range trailers follow.

```text
d1d827074e test(lean-tests): check.fix F1/F2/F3 — restore 16 protection and contradicted cases
.claude/hooks/tests/validate-partner-identity.test.ts RESTORE — check.fix F1: P5 refusing case, locked protection boundary
.claude/hooks/tests/validate-parallel-execution.test.ts RESTORE — check.fix F1: P8 admission cases, locked protection boundary
.claude/hooks/tests/effort-guard.test.ts RESTORE — check.fix F1/F2: P8 allowing legs plus plant-contradicted compareVersions cases
.claude/hooks/tests/contracts-verify.test.ts RESTORE — check.fix F2: T46 distinct effort-presence branch, claimed catcher exercises nothing
.claude/hooks/tests/halt-signal.test.ts RESTORE — check.fix F2: 4 matcher-boundary cases, positive survivors cannot catch negative-space regressions
.claude/hooks/tests/ensure-spec-exists.test.ts RESTORE — check.fix F3: destructive-migration risk cases, no valid plant record existed

da8ee10877 test(lean-tests): check.fix F5 — fixture sweep dispositions: writer-proof transcript goes, provenance kept on reading
.claude/hooks/tests/fixtures/writer-proof/recordings/writer/transcript-child.jsonl DELETE — check.fix F5: unread transcript under the deep-trim rule, replay inputs and provenance kept

3c9effffe9 test(lean-tests): check.fix F1 — restore the pack-registry secret guard positive-recognition leg
.claude/hooks/tests/pack-registry.test.ts RESTORE — check.fix F1: P1 secret-env validator positive leg, locked protection boundary

398f872c04 test(lean-tests): check.fix F2 — restore writer-proof deliverable contract case
.claude/hooks/tests/writer-proof.test.ts RESTORE — check.fix F2: metadata-boundary coverage no survivor exercises

```

## Re-check round 2 after check.fix — 2026-12-07

Verdict: **ready**. Prior reviewed head: `398f872c04e80e47094b741706b0168772dbf114`. Repaired head: `a13792b79df0610ac5c0ce0e0d316780f38207ee`, whose parent is that prior head. No branch refresh or rebase. This review covers the single appended repair commit and the revised F2/F5 records only.

F2 is resolved. Both judgment-record rows now record an explicit no-keep decision based on the artifact being unread by survivors. They withdraw the false redundancy claims and name no catcher. This matches the actual inputs established in the previous review. There is no contradictory evidence or missing required input that makes the revised choice a Fix.

F5 is resolved. The only branch change deletes the previously named writer `output/log.md`. The report records its no-keep disposition separately from retained provenance and updates the writer fixture yield to two deletions: transcript and log. The surviving writer reads at `writer-proof.test.ts:55` and `:125` load named page Markdown files, not this log. The explicit unread-data sweep rule supports the deletion. No documented product behavior changed.

F1, F3, F4 and F6 remain resolved on their previously accepted evidence. No new defect, Nit, operator action or handoff remains. No reusable Nit is held, so no lesson entry is required. No source edit, commit, test rerun or covered operation was performed during this re-check. Worktree clean.

### Evidence

- Read-only audit `check recheck-B-round2-record: 0 implementation/check-recheck-B-round2-record-1796609505093-2438292.log`, read back with `akrogon log`, records the parent/head, sole deleted path, absent and untracked writer log, corrected judgment-record rows, exact trailer and clean worktree.
- Post-deletion reader proof `check-writer-proof-after-logmd-delete-1796609156602-2407488.log` was read through `akrogon log`: 4 tests, 0 failures, 31 expect calls. This refreshes the only reader whose fixture changed. Earlier accepted owned-file and other reader proofs retain their validity for unchanged inputs. Counts remain 595 live cases, including 593 non-heavy cases and the two waived heavy cases.
- Current-head green leaf receipt `21900358-bbed-4f63-b3e3-4d0f661ad20f` records head `a13792b79d`, tree `bd9106545938b0d2a9874cd9352ac53b547de5cb`, setup exit 0 and cheap exit 0. Its `check-cheap-1796609315702-2418693.log` was inspected through `akrogon log`. No missing check evidence or specific concern requires another run.
- The prior D12 structure and forged-input proof remain accepted. This repair changes two choice reasons without changing case identities, counts, states or the function-check machinery. The choices were read by B, not mechanically graded.

### Repair Test-Change trailer

The single changed path has the following exact-path trailer. It cites F5's unread output baggage, consistent with the brief's sweep outcome and the surviving readers. No added test file or new-file reason applies.

```text
a13792b79d test(lean-tests): check.fix F5 — delete writer output/log.md, sweep disposition recorded
.claude/hooks/tests/fixtures/writer-proof/recordings/writer/output/log.md DELETE — check.fix F5: output baggage unread by survivors, completion record carried by handoff.json
```

Route to **merge** with verdict ready. The command owns the merge run.
