# Review B: backup-real-layouts

Verdict: fix
Base: ef896529d494a25c03fc4b2c5e1a80b7c2b2e6d8
Reviewed head: 1e975d8d5c1eeedd77881535a2a899cdc4859f61
Date: 2026-10-17 UTC

Initial blind review. Read brief, design, plan, readiness, implementation/report.md and implementation/implementation.md. Debate is disabled, so positions-B.md and rebuttal-B.md are absent. No peer review read. No code changed, commits made or live resources created.

## Fixes

### F1: Search target selection reads Portable Text metadata as indexed prose

Location: `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:207-220`, with the edit at line 244.

Real source: a published entry saved through EmDash's editor with a searchable portableText field. The installed pinned converter, `node_modules/emdash/src/content/converters/prosemirror-to-portable-text.ts`, converts ordinary paragraphs into JSON with generated block/span keys. The actual FTS implementation, `node_modules/emdash/src/search/fts-manager.ts:123-153`, extracts only text/alt/caption/code string values for this field type and excludes structural keys.

Trace: searchTarget reads field slugs without types and selects the longest alphanumeric token from raw stored JSON. Running the real converter on a paragraph containing `Hello world` produced key `fklw4poyn`. The drill's selection expression chose that key, whereas the FTS extraction expression returned only `Hello world`. A Portable Text body can also outrank a plain title because selection spans all searchable fields.

Consequence today: a correctly restored searchable site fails DRILL_SEARCH_FAILED before the edit. If a Portable Text field reaches the edit, appending a word outside its JSON also invalidates that field's stored representation in the drill database.

Hits brief criterion 4: choose a word from searchable content and prove the edited field remains searchable. Handle selection and editing using the field type and EmDash's indexing semantics. Add a reproduction using actual converter output. This is a product defect, not missing live machinery or a locked design change.

Evidence:

- `check review-portable-flow: 0` implementation/check-review-portable-flow-1792258665468-2512936.log traces the converter.
- `check review-cleanup-evidence: 0` implementation/check-review-cleanup-evidence-1792258653732-2512132.log contains the actual FTS extraction code and numbered drill source.
- `check review-portable-repro: 0` implementation/check-review-portable-repro-1792258673809-2513515.log asserts the selected token is absent from indexed prose. Read back with akrogon log. This uses real converter output, not a handcrafted Portable Text object.

The current criterion tests supply only plain text searchable fields and pass despite this defect.

### F2: Live proof accepts unproven D1 cleanup

Location: `.claude/skills/admin-emdash-fleet/test/live-probe.ts:232-248`.

Real source: the proof's Cloudflare D1 delete/list integration. Delete failures are caught and execution continues. An authenticated `d1 list --json` failure is caught as null, then `(listed ?? [])` becomes an empty list and the report says `read-back leftovers: none`. Even a successful list containing a retained probe database only causes a note, followed by a successful exit after an otherwise successful proof. Neither outcome is rejected. This is the outside-tool cleanup risk that the binding design addresses by requiring authenticated absence instead of trusting delete status.

Consequence today: the criterion-7 command can return 0 while a granted database remains or when no authenticated absence proof was obtained. Its green log cannot distinguish an empty list from a swallowed list error. This makes the cleanup part of current live evidence unreliable. The report also keeps names without the created IDs required by the design's live evidence contract.

Hits brief criterion 7 and readiness.grants[0].bounds/absence_check: every throwaway D1 must be deleted and read back absent, and leftovers are blockers identified by name and ID. Preserve cleanup diagnostics and IDs, propagate failed read-back, and fail for remaining matching resources. Still attempt all cleanup and preserve the primary failure. Do not convert API errors into empty success results.

Evidence: source in `check review-search: 0` implementation/check-review-search-1792258572119-2504613.log, grant in `check review-contracts: 0` implementation/check-review-contracts-1792258614328-2508461.log, and saved `check live-probe-4: 0` implementation/check-live-probe-4-1792258468068-2485202.log, read through akrogon log. No claim is made that a database currently remains. Repair must establish actual authenticated absence without this swallowed-error path. No new live mutation was performed during review.

## Verification

The implementation report's unlogged 281-test summary does not replace the plan's named commands. B ran those exact commands on the reviewed head after the latest test/helper changes:

- `check c1: 0` implementation/check-c1-1792258595847-2506107.log: 34 pass, 0 fail.
- `check c3c4c6c9: 0` implementation/check-c3c4c6c9-1792258597751-2506106.log: 37 pass, 0 fail.
- `check exporttool: 0` implementation/check-exporttool-1792258595074-2506105.log: 13 pass, 0 fail.

All three logs were read with akrogon log. Dependency setup ran first under the configured install lock: `check review-setup: 0` implementation/check-review-setup-1792258589993-2505591.log.

Read the implementation's saved `check cheap: 0` log, implementation/check-cheap-1792258519728-2493577.log, through akrogon log. Existing akrogon verify evidence covers this unchanged head, so the full checks were not repeated. The saved live run proves remote export/load/compare and local search outcomes subject to F2. Earlier failed live-probe attempts were corrected before its final green run and are not passing proof.

The 14 recording files match the door captures byte-for-byte: `check review-recordings: 0` implementation/check-review-recordings-1792258694162-2517682.log. No planned test or runner configuration was removed, filtered or disabled. The old export fixture remains and comparison rejects a real data difference. No AREA.md changed and no lesson line was removed.

## Documentation and scope

Opened the backup and restore-drill phase pages describing changed behavior, docs/reference-index.md, .claude/skills/AREA.md and the fixture README. Phase docs describe by-name export, named halts, subfolder paths and search evidence. No additional blocking documentation finding. Production runners use appRoot and the drill uses appDir for install/config/build/deploy, retaining root behavior for `/`.

No Nits held. No operator-only action identified. Account for the existing grant's run limit before replaying live mutations.

## Test-Change trailers

Checked the changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Its test path segments cover these test, helper and fixture paths. Changed existing tests cite criterion outcomes or observed harness/live failures. The README-only trailer is harmless. Exact trailers follow below.

- Test-Change: .claude/skills/admin-emdash-fleet/test/fixtures/README.md plan D14: documents the new export-by-name.sql fixture and the fleet-dump helpers; no test content changed
- Test-Change: .claude/skills/admin-emdash-fleet/test/live-probe.ts live run check-live-probe/2/3 logs: local whole export and explicit shadow DDL are impossible on real D1, seeding reworked per the chart's own probe notes
- Test-Change: .claude/skills/admin-emdash-fleet/test/backup-site.test.ts mismatch fix, worker M1 (check c1-backup log + report): the three inline c2 runners gained the r2 object get branch writeRunRecord's read-back needs; dispatch and expectations unchanged
- Test-Change: .claude/skills/admin-emdash-fleet/test/restore-drill.test.ts mismatch fix, worker M1/M2 (report): fake export no longer doubles the production append, the leaky test dispatches on --table, and c9 re-exports RAW_EXPORT since canonicalization sits in sorted-equal
- Test-Change: .claude/skills/admin-emdash-fleet/test/helpers/fleet-dump.ts mismatch fix, worker M1 (report): canonicalizeDump removed, dead once the c9 knob feeds RAW_EXPORT
- Test-Change: .claude/skills/admin-emdash-fleet/test/backup-site.test.ts criteria 1-2 and 5 cases added; export_sha256/stored-dump and the export-call assertions updated for appended index/trigger SQL per brief criterion 1, no existing expectation weakened
- Test-Change: .claude/skills/admin-emdash-fleet/test/restore-drill.test.ts criteria 3,4,6,9 cases added; seeded backup becomes the by-name world per the recorded fts export, the export-call and sorted_equal assertions updated for it, no existing expectation weakened
- Test-Change: .claude/skills/admin-emdash-fleet/test/export-tool.test.ts criterion 9 canonicalization cases added, no existing expectation changed

## check.repair — 2026-10-17 UTC — slot B

Input head: 1e975d8d5c1eeedd77881535a2a899cdc4859f61.
Repaired head: 6f6db0b729a97d9ff8b4954936a1206cbe405374.
Read both initial reviews. A has no Fixes. B's F1 is repaired, F2 is handed to A below. No operator-only action identified and no live mutations performed in this pass.

### F1 repaired

- Reproduction commit `90bf61e90`: one new runDrill boundary test uses real EmDash converter output, a SQLite FTS5 index with EmDash's indexed-leaf expression, and the actual SQL edit emitted by the drill. It rejects metadata-only queries and invalid JSON after editing. The fixture gains the real `_emdash_fields.type` column, whose contract is present in the unchanged real export fixture and installed FtsManager.getFieldTypes. Existing test expectations are unchanged. Both changed old test paths have separate Test-Change trailers citing F1's source.
- Fix commit `6f6db0b72`: selects searchable prose according to field type, retaining the selected JSON leaf path. The edit updates that leaf with SQLite json_set instead of appending outside the JSON document. Plain-text and legacy scalar/string field values keep EmDash's existing raw indexing behavior.
- The plan's Implementation notes records the brief-criterion-4 requirement to use indexed Portable Text leaves and preserve the document. No brief or design changes.

Red before product repair: `check repair-f1-red: 1` implementation/check-repair-f1-red-1792258883414-2672150.log, 37 pass and the single new regression failed DRILL_SEARCH_FAILED while searching a generated block key. This is an expected defect reproduction, not an unrelated red check.

Green on the committed repaired head: the plan's exact `akrogon run-check --name c3c4c6c9 -- bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` produced `check c3c4c6c9: 0` implementation/check-c3c4c6c9-1792258960772-2700821.log, 38 pass, 0 fail. Both the new regression and the existing planned proofs B did not write pass, including per-collection search and edit, subfolder paths, shared re-export and old-format restore/comparison.

Read both kept red and green logs through akrogon log. Full `akrogon verify` passed on 6f6db0b729a97d9ff8b4954936a1206cbe405374: `verify cheap: 0` implementation/check-cheap-1792258969325-2692844.log and receipt `verify leaf 6f6db0b729a97d9ff8b4954936a1206cbe405374: green`. Read the cheap log through akrogon log. No merge_checks run.

Criterion proof dependency review: only run-restore-drill.ts, restore-drill.test.ts and its by-name fixture changed. The fixture's only executable consumer is restore-drill.test.ts (searched in `check repair-scope`, whose exit 1 is the expected absent Implementation-notes heading before it was added). Criteria 3/4/6/9 were rerun. Criteria 1/2/5 proofs use backup-site.ts and their own inline dump and remain unchanged. Export-tool and its raw fixture are unchanged. Criteria 7/8's live probe exercises exportD1ByName and the local kit, none of whose inputs changed in F1, so its existing functional outcomes are retained subject to unresolved F2 cleanup evidence. No grant run was consumed. The leaf's earlier two runs creating remote resources leave at most one remote-mutating run under the existing three-run bound.

Final diff inspection: `check repair-final-diff: 0` implementation/check-repair-final-diff-1792258986003-2712072.log, clean worktree, correct trailers and only F1 paths changed. No temporary helpers retained, no Nits held.

### Handed to A

- **F2:** correction of a test/proof expectation. The existing `test/live-probe.ts` is the planner's criterion-7/8 proof, whose cleanup accepts both failed authenticated list and nonempty leftovers. Changing those accepted outcomes to failures corrects that proof's expectation. The check-issue skill's check.repair split explicitly reserves “any correction of a test expectation” for A. Existing machinery is sufficient: the live probe, fleet runner and d1 list read-back already exist. A must enforce authenticated absence, preserve diagnostic failures and resource IDs, and supply current criterion-7 cleanup evidence under the existing grant. This is not missing proof machinery and requires no widened authorization. Keep the prior and new live evidence apart when recording the rerun. Phase-doc authorship stays with A, including describing a JSON-leaf edit for a Portable Text field.

Requested destination: check.fix, because F2 remains with A. Merge is not requested.

## check.review re-check — 2026-10-17 UTC — slot B

Verdict: fix.
Prior reviewed base: ef896529d494a25c03fc4b2c5e1a80b7c2b2e6d8.
Prior reviewed head: 1e975d8d5c1eeedd77881535a2a899cdc4859f61.
B repair handoff head: 6f6db0b729a97d9ff8b4954936a1206cbe405374.
Reviewed head: 93fefed037e54d21b7c11357781d159e18f3a669.

Read current brief, design, plan including implementation notes, report.md and implementation.md. This is a re-check of A's repair after B's F1 fix. A made one subsequent commit, 93fefed03, changing only live-probe.ts and restore-drill.md. No branch refresh or rejected merge is reported, so no range-diff or merge-failure rerun disposition applies. No code edited, commits made or live operations performed by B during this re-check.

### Earlier findings

- **F1 closed:** B's product fix and reproduction are unchanged. The repair updates restore-drill.md step 10 to describe indexed Portable Text leaves and the json_set edit. The previous 38-test green result remains current for these unchanged product/test/fixture inputs.
- **F2 code addressed, proof remains open:** live-probe now records create-output UUIDs, collects delete/list failures, records remaining databases with UUIDs, and rejects cleanup errors after writing its report. Moving the throw after finally preserves an already-thrown primary failure. There is no remaining path that converts failed authenticated D1 listing into a successful run. However, the latest changed version of this proof has not been run, as detailed below.

### Verification evidence

- `check recheck-context: 0` implementation/check-recheck-context-1792259599812-3720810.log records the clean worktree, repaired head and only subsequent commit.
- `check recheck-diff: 0` implementation/check-recheck-diff-1792259604685-3721158.log contains the repair diff, current implementation report and the affected restore-drill page. Its updated description matches the F1 implementation. No AREA.md, index pointer, planned check or test-runner configuration changed.
- Read `check live-probe-rerun3: 0` implementation/check-live-probe-rerun3-1792259347504-2799780.log with akrogon log. It proves export, both restore comparisons, and local search/edit outcomes at run head 4a299e5e8. Its authenticated cleanup result records source UUID 3630c841-783d-46a9-9ca1-49a99cf02e25, restore UUID 223d40ea-5bdc-40b4-b578-ceb120348cef and old-restore UUID 6eaba851-885f-4792-9537-2e8b572e15a6, with no leftovers or errors.
- Read the earlier rerun and rerun2 logs as well: the first is a parse failure before any resource creation, while rerun2 completed with IDs recorded as id-unknown. Those do not provide current-head proof.
- Read the final saved `check cheap: 0` implementation/check-cheap-1792259562564-3637685.log through akrogon log. A records akrogon verify green on 93fefed03. No full checks were repeated because no new code change or check failure requires them.
- `check recheck-proof-head: 0` implementation/check-recheck-proof-head-1792259632200-3722985.log independently compares the live-run head 4a299e5e8 with reviewed head 93fefed03. It confirms that live-probe.ts changed after the cited live run: cleanup failure handling moved from a throw inside finally to the cleanupFailure path after finally, and FTS SQL access was also edited. This is the proof itself, including the error propagation F2 requires. The prior green run is retained evidence for its own head, not a current run of the final changed proof.

No new product defect is asserted. F2 remains blocked on current proof evidence and the exhausted live grant. The check-issue rule rejects a changed test's run taken before its latest change. A current cheap-check result does not run live-probe.ts and cannot replace that evidence.

### Test-Change trailer judgment

The sole new trailer is:

`Test-Change: .claude/skills/admin-emdash-fleet/test/live-probe.ts review F2 (review-B.md): cleanup now enforces authenticated absence, preserves IDs and propagates failures`

Accepted source and scope: it cites the actual F2 D1 cleanup integration and strengthens its failed-list/leftover outcome, rather than weakening a prior product assertion. The test directory matches src/test-files.ts. No other existing test changed in A's repair.

### Operator actions

**OA1 — Authorize one additional final-head live proof run and record the run-limit exception.** Owner: operator. In readiness.yaml, grants[0].bounds currently permits at most three runs. A's implementation.md explicitly accounts for four remote-mutating invocations: live-probe-3, live-probe-4, live-probe-rerun2 and live-probe-rerun3. The fourth invocation occurred during this repair without a recorded grant extension. Its resources were read back absent, so no leftover is alleged. B did not attempt a fifth invocation because it falls outside the grant, and no API error was produced or credential used by B in this re-check.

Exact operator action: explicitly approve the recorded four-run history and one additional run, increasing only the existing grant's total run bound to five, with all target, identity, resource-count and cleanup limits unchanged. Record that approval in readiness.yaml. The executing repair seat then runs from this worktree:

`akrogon run-check --name live-probe-final -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/admin-emdash-fleet/test/live-probe.ts /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-fleet-snapshot/backup-real-layouts/implementation/report-final-head.md`

Identity: tamdoma-primary via TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN and TAMDOMA_CF_ACCOUNT_ID, holder framework. Target: only the existing probe-<YYYYMMDD>-fleet-{src,restore,restore-old} throwaway D1 names, at most four databases per run. Use the existing createFixtureRoot fleet-runner pin, exact cleanup deletes and authenticated d1 list absence check. Record the executed head, UTC times, IDs and outcome. Do not run until the operator extends the grant. This gates F2's criterion-7/8 proof and therefore merge.

No doable code Fix remains and no Nit is held. OA1 is an operator action, not a Fix assigned to B or a Handed-to-A item. Following the review rule, request check.repair with verdict fix rather than ending the leaf during review. The repair seat must make the operator-only stop if OA1 is still unresolved.

## check.repair — OA1 disposition — 2026-10-17 UTC

Re-read the skill, brief, design, plan, current report, latest re-check findings and readiness grant. OA1 remains unresolved: readiness.yaml still limits grants[0] to three runs and records no extension. The phase prompt provides no explicit approval to extend that limit. Head remains 93fefed037e54d21b7c11357781d159e18f3a669 with a clean worktree. No doable code Fix or Handed-to-A item remains.

Attempted operation: checked whether the final-head live-probe invocation is authorized before invoking it. Intended identity: tamdoma-primary via TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN and TAMDOMA_CF_ACCOUNT_ID, holder framework. Observed blocker: four prior remote-mutating runs are recorded against a three-run grant, with no authorization for another. No live command was attempted, no credential used, no API error observed, no resource created, and no test or code change made in this pass.

Owner and next action: operator must resolve OA1 by explicitly extending the existing grant to permit the additional final-head run, as specified above. The check-issue Shared context rule says “with no doable Fix it stops at once.” Applying that operator-only stop now, without rerunning unrelated checks or widening the grant.

## check.repair — final-head proof — 2026-10-17 UTC

OA1 authorization is now recorded in readiness.yaml grants[0].bounds: the operator raised the total run limit from three to five, expressly covering the four previous remote-mutating invocations and live-probe-final. All other grant limits are unchanged. Before mutation, B compared the planned invocation with that grant: fleet runner pinned at wrangler 4.143.1 in a createFixtureRoot kit copy, tamdoma-primary identity via TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN and TAMDOMA_CF_ACCOUNT_ID (holder framework), only probe-<YYYYMMDD>-fleet-{src,restore,restore-old} databases, three databases within the four-per-run maximum, cleanup deletes and authenticated list absence. This is the fifth and final authorized remote-mutating run. No credential values are read or recorded.

Run head: 93fefed037e54d21b7c11357781d159e18f3a669. The planned live proof is unchanged from the reviewed final code. Its report is written separately to implementation/report-final-head.md, retaining all earlier evidence. Results and created IDs will be recorded below before phase movement.

### Final results

`check live-probe-final: 0` implementation/check-live-probe-final-1792260073608-145536.log. Read back with akrogon log. The exact authorized command recorded under OA1 ran on 93fefed037e54d21b7c11357781d159e18f3a669. Its UTC evidence is in implementation/report-final-head.md, from 2026-10-17T17:59:55.313Z through cleanup at 18:01:13.109Z.

- Criterion 7: real search-enabled source exported through exportD1ByName, no FTS statements, literal content retained, restored and re-exported with sorted-equal a=235 b=235.
- Criterion 9 live: older whole export restored and compared with the by-name re-export, a=235 b=235.
- Criterion 8: the restored local kit found the known entry by probetermgn5dm2au, then by probeeditgcciez4h after the SQL edit, with the old word absent.

Created resources, all deleted under the same tamdoma-primary identity and proven absent by the authenticated d1 list read-back:

| Name | UUID |
| --- | --- |
| probe-20261017-fleet-src | ce2247b7-ce8e-40cc-bcfd-c95664e89569 |
| probe-20261017-fleet-restore | 05c61b7c-d82a-42f7-9877-e3ee7f8c84a2 |
| probe-20261017-fleet-restore-old | e081e268-df53-42e9-b8f2-fb17b7e52cb5 |

Cleanup recorded no leftovers and no errors. No retained resource. The local servers were stopped and the fixture/scratch disposed by the proof. The fifth authorized remote-mutating invocation is now consumed, with no further live run authorized by this bound.

`akrogon verify` exited 0 on the unchanged head, reusing receipt 2297fddf-cf33-4dad-8027-2f371c666992 for tree e4491cc77869e61c3b1a4ad58e35ddfc7b80284b. This is the command's current verification acceptance, not a claimed new cheap-check run. Earlier criterion 1–6/9 offline proofs remain current because their code, fixtures and inputs did not change in this pass. No merge_checks run. `check final-proof-report: 0` implementation/check-final-proof-report-1792260078021-410606.log verifies the saved current report and unchanged clean head.

F1 remains closed. F2 is now closed by a successful current-head run of the planned proof B did not write. OA1 is resolved by its recorded authorization and completed run. No code changes or new commits were necessary in this pass. No Handed-to-A item, operator action or Nit remains. Ready for merge.

## merge — 2026-10-17 UTC — slot B

Attempt: 3cfe42f1-b4ee-4c5b-bd15-a592b57f9763.
Applied top/tested head: 34ade9b67da4fa09ee9102c43c65642c10d4dcb7.
Rebase target/built-on base: e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e (origin/main).
Prior reviewed head: 93fefed037e54d21b7c11357781d159e18f3a669.
Prompt supplied an already-applied memberless top; B did not fetch, rebase or commit. Worktree was clean and HEAD matched the supplied top. Read current skill, brief, design, plan, reports and reviews. Completion owner is emdash-fleet-snapshot, whose ISSUE.md lists only this leaf; its brief was gathered before the push stage.

### F3: Merge check rejects the three new recordings because its census still expects 49

Real source: the required full framework verification runs `.claude/skills/_shared/scripts/recording-replay.test.ts`. Its first test walks every canonical recording across the three pins, verifies each pin and version, then asserts `expect(seen.length).toBe(49)` at line 39. This leaf adds fts-discover-schema, fts-export-by-name and fts-execute-restore, as required by plan D9. The real census is now 52. The unchanged hardcoded 49 expectation rejects these legitimate additions and blocks the merge check today.

`akrogon verify --attempt 3cfe42f1-b4ee-4c5b-bd15-a592b57f9763` ran the configured merge check and exited 1:

`verify verify: 1` implementation/check-verify-1792260869286-602313.log.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the saved log through akrogon log. It names the real failing test, `criterion 1: every case resolves to its pin file and the pin content equals every case version`, with `Expected: 49`, `Received: 52`, at recording-replay.test.ts:39. The full framework command reports core and overall exit 1. No push or merged --check was attempted.

Small reproducing command on the same rejected head:

```sh
akrogon run-check --name recording-count-red -- bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts
```

`check recording-count-red: 1` implementation/check-recording-count-red-1792260904257-1447064.log, 8 pass, 1 fail, same Expected 49 / Received 52. Read back with akrogon log. `check merge-red-cause: 0` implementation/check-merge-red-cause-1792260893927-1446239.log traces the three case additions against the built-on base and shows that the census test itself is unchanged. The failure has a direct cause in this leaf's recording additions, so the unrelated-red retry/known-red path does not apply.

This needs a correction to an existing test expectation. The merge-issue skill explicitly says “B corrects no test expectation at merge.” Route F3 to A through check.fix, retaining the per-recording pin/version checks and citing the actual three new case files as the source for the old census becoming false. Do not remove or weaken the real recording validations. A's report must record the command and reproducing command, rejected base/head above, repaired base/head and green rerun evidence required after a red merge ending.

No other defect is asserted from expected negative-fixture messages in the full log. No live resources created and no grant run consumed. F1/F2/OA1 remain resolved. No completion line or broadcast is due because nothing merged. Broadcast dependencies were prepared but no message was sent.

Ending: request check.fix under the same attempt ID. Record the actual command result below if it differs from the memberless handoff.

## check.review — F3 re-check — 2026-10-17 UTC

Verdict: ready.
Review base: e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e.
Prior reviewed/rejected merge head: 34ade9b67da4fa09ee9102c43c65642c10d4dcb7.
Reviewed repaired head: 84e675a6421667c32ae90a73c806ca05d4597c1d.

Reviewed only 34ade9b67..84e675a64: one commit changes the recording-replay census from 49 to 52 and updates its comment. All actual per-recording pin/version assertions, hidden capture-directory exclusions and success/failure replay tests remain unchanged. Plan D9's three additional canonical case files are the real source proving the old 49 expectation false. No production behavior or documented user behavior changed in this repair. No AREA.md, runner configuration, fixture or recording bytes changed. No branch refresh reported or present; 34ade9b67 remains the repair's direct ancestor, so range-diff is unnecessary.

Evidence: `check f3-recheck-context: 0` implementation/check-f3-recheck-context-1792261017759-1460781.log contains the clean worktree, full diff, commit and A's repair report. Read `check recording-count-green: 0` implementation/check-recording-count-green-1792260964954-1453413.log with akrogon log: 9 pass, 0 fail, including the formerly red census. Read the saved current cheap log implementation/check-cheap-1792261000146-1453807.log through akrogon log; A's akrogon verify on the repaired head is green. Those runs cover the latest changed test contents. Existing leaf criterion proofs remain current because this repair touches none of their inputs.

A's red-merge rerun evidence is in implementation/implementation.md, check.fix pass 2. B reconciled its verified command, rejected/repaired base and head, red reproduction and green rerun references into implementation/report.md so the primary report also carries the required evidence. The full rejected command remains quoted in this review's merge entry. The reproducing command's `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts` arguments match across red and green. Full merge verification is still required at the next applied top; the targeted rerun and cheap result are not represented as a new green full merge run.

New Test-Change trailer:

`Test-Change: .claude/skills/_shared/scripts/recording-replay.test.ts merge F3 (review-B.md merge section, check recording-count-red log): the three new canonical emdash case files make 52 the true count`

Accepted: the path matches src/test-files.ts, and the cited actual three new canonical cases explain the necessary expectation correction. No regression assertion was removed. F3 is closed. F1, F2 and OA1 remain closed. No new Fix, Nit or operator action. No code changes, commits, live operations or test reruns by B were needed in this re-check. Request merge with verdict ready.

## merge — repaired top — 2026-10-17 UTC

Attempt: 8f502f1e-a361-4d1a-aa8f-c28e8ee2c263.
Tested top: 84e675a6421667c32ae90a73c806ca05d4597c1d.
Built-on base: e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e.

Read current merge skill, brief, design, plan, reports and reviews. The command supplied a memberless applied top; B made no fetch, rebase or commit. Clean worktree and matching HEAD confirmed by `check merge-retry-context: 0` implementation/check-merge-retry-context-1792261084844-1467538.log. Completion owner emdash-fleet-snapshot has only this leaf, and its ISSUE.md and leaf brief have been gathered.

`akrogon verify --attempt 8f502f1e-a361-4d1a-aa8f-c28e8ee2c263` passed on the supplied top: `verify verify: 0` implementation/check-verify-1792261783283-1467775.log and `verify merge 84e675a6421667c32ae90a73c806ca05d4597c1d: green`. The configured full framework verification ran, including browser capture coverage. Read the kept log with akrogon log and confirmed the formerly red recording census now passes, 9 recording-replay tests pass and none fail. No advisory failure, code repair or additional live-grant run.

Proceeding through merged --check under this attempt, followed by the command-owned push. No manual git push.

`akrogon phase backup-real-layouts merged --slot B --check --attempt 8f502f1e-a361-4d1a-aa8f-c28e8ee2c263` returned `ok`: the receipt, tested top and Test-Change trailers passed the final gate. Completion owner brief is available in this session for the required post-merge broadcast.
