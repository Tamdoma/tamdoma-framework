# Slot B review — schema-capture

Verdict: **fix**
Base: `e4a0ce85414b1ff966860d174b7196e634d655ab`
Reviewed head: `6ecc295942e55839fa0df2241c0d20d67bcd7206`
Phase: initial `check.review`, 2026-10-14. Reviewed independently, without peer review input. Debate is disabled, so positions/rebuttal artifacts are not expected.

## Fixes

### F1 — The live-found profile-directory bug has no regression test or red/green proof

Location: `integrations/tests/seo-spider.test.ts:1025–1027`; fix in `integrations/seo-spider/shared.ts:985` / commit `62c1dda2e`.

Real source: the actual authorized mdconsultingny pull `2026-10-13T22-02-22Z-c3310400`. `implementation/evidence/md-pull.log` records the vendor rejecting the missing `profile\technical-audit-v1.seospiderconfig` path. `implementation/evidence/README.md`, Attempt 1, explains that scp wrote a file named `profile` because the upload destination directory did not exist. This is the production `pull --config technical-audit-v1` path, not a handcrafted failure.

Consequence today: the existing approved-upload test permits the exact failed behavior. Its mkdir assertions only require `New-Item`, the run id, and absence of `--crawl`; they never require creation of the upload destination `profile` directory, and separate SSH/upload arrays do not assert mkdir-before-upload ordering. The fix changed only the mkdir target from `remoteRunRoot` to its `profile` child. `git diff a9098f214..62c1dda2e -- integrations/tests/seo-spider.test.ts` is empty. The report records 58 green tests at the pre-fix implementation as well as after the fix. Reintroducing the known failure remains green under these assertions.

Criterion/gap: C2 requires a successful upload to the run profile path. The review rules require a regression test for a proven realistic defect and fail-before/pass-after evidence for bug fixes. The live fix currently lacks that proof.

Required correction: extend the existing fake-runtime boundary test to assert that the precise run `profile` directory is created before scp uploads into it. Show the regression test red against the pre-fix mkdir behavior and green against the fixed behavior, then rerun the planned test command on the final test version. No additional live crawl is needed to establish the already-recorded source. A correction to this existing test expectation belongs to A under the repair handoff rule.

## Verification

V1. Read brief, plan, design, implementation report, grant/proof inventory, affected integration documentation, ingest/triage/crawl subroutines and reference-index entry points. Diff contains no AREA.md edits, lesson removals, changed merge-check scripts, or changes to the August fixture folder. README and spider-config describe the implemented binding/state behavior. No additional documentation defect found.

V2. Independently checked the committed profile SHA-256 against config: `1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511`. Config has one approved entry. Verified all 17 controlled-recording SHA256SUMS, with no byte changes.

V3. Independently compared both replay findings outputs to all 34 CSV report rows using multiset equality over address, name, format, original severity, validation type and message. All rows match. All 8 Error rows classify as error and all 26 Warning rows as info in findings-triaged.json. Inspected the retained remediation output and replay assertions.

V4. Independently checked retained live ingest outputs: md has 27 structured-data summaries including Organization and no structured-data gap; example has its confirmed-zero note and no gap; the negative copy has exactly two gated gaps and no summaries. Successful pull logs, committed manifest/provenance and live verification artifact support C3/C7/C8. Cleanup artifact names the two run folders, both instance UUIDs, authenticated Test-Path False results and lock release, supporting C9. No new remote mutation performed in this review.

V5. Required checks have completed green records on `62c1dda2e`: `check-test_changed-1791949159499-1487026.log`, `check-selftest-1791950348936-3553101.log` (3744 pass / 0 fail), and `check-cheap-1791950817703-1784827.log`. `git diff 62c1dda2e..HEAD --stat` is empty: the two later commits add citations only. No planned test or runner was skipped, filtered or disabled. The relevant test/helper/fixture bytes predate these check runs.

V6. Ran the printed setup under the installation lock, then the exact planned three-file test command on the reviewed head: 58 pass / 0 fail, exit 0. Evidence: `implementation/review-B-targeted.log`. This confirms current green execution but does not resolve F1. No merge_checks run. Worktree remains clean.

## Test-Change trailers

Read the path rule in the installed akrogon repository's `src/test-files.ts`. The listed trailers below cover the three test files, fixture pointer/provenance changes, and later fixture/replay citations. Existing-test changes cite the real emitted command, full-tier report availability and actual Saved Reports selector ambiguity. These sources support those corrections. The fixture pointer change cites the new real run, and replay/live-fixture citations match plan D10/D11. The final two citation commits change no file bytes. No unsupported old assertion or fixture deletion found. F1 concerns a missing regression assertion, not an unsupported trailer.

```text
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/manifest.json live pull manifest filtered to shipped raw files, written per plan D11 fixture-copy step
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/provenance.json live pull provenance copied per plan D11 fixture-copy step
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/raw/internal_all.csv live crawl export copied per plan D11 raw filter
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/raw/structured_data_all.csv live structured-data export copied per plan D11 raw filter
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026-10-13T22-03-40Z-7c409a23/raw/structured_data_error_report.csv live validation report copied per plan D11 raw filter
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/assertions.md U3 replay ingest and triage assertions recorded per plan criterion-9 evidence
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/findings-triaged.json U3 triage output on the recorded run per plan criterion-6 evidence
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/findings.json U3 ingest output with merged page inventory per plan criterion-9 evidence
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/deliverable/remediation-plan.md U3 triage document per plan criterion-7 evidence
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/manifest.json U3 replay manifest declaring enabled state and the approved uppercase digest per plan D10
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/provenance.json U3 replay provenance with matching digest per plan D10
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/raw/internal_all.csv recorded export copied per plan D10 replay fixture layout
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/raw/structured_data_all.csv recorded structured-data export copied per plan D10 replay fixture layout
Test-Change: integrations/tests/fixtures/seo-spider/sd-controlled/replay/raw/structured_data_error_report.csv recorded validation report copied per plan D10 replay fixture layout
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/PROVENANCE.md documented the second committed run 2026-10-13T22-03-40Z-7c409a23 and its raw/ filter
Test-Change: .claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/latest.json advanced to the new run's crawl_end so fixture consumers resolve the structured-data crawl
Test-Change: integrations/tests/seo-spider.test.ts T1 corrected --config expectation to the full run-profile path and added --export-tier full so the save-report assertion can hold; real emitted command showed '--config <abs path>' and 'extended' save-report without the new entry
Test-Change: integrations/tests/seo-spider-subroutines.test.ts T11 narrowed the detail-row selector to the Saved Reports table line after the gate paragraph also matched the handler name; real doc structure: 'If a structured-data ... not_captured' paragraph + Saved Reports table
Test-Change: integrations/tests/seo-spider.test.ts seven cases added under 'pull and resolve' (approved-profile upload path and enabled manifest state, digest mismatch refusal before SSH, missing profile refusal before SSH, unapproved profile keeps remote config-dir behavior, two not_captured negatives, --skip-crawl state recompute); no existing expectation changed
Test-Change: integrations/tests/seo-spider-shared.test.ts settings test gains the approvedProfiles default assertion, new cases pin approved_profiles parsing and malformed-entry rejection, buildScreamingFrogCommand gains a configPath case, and the full-tier save-report assertion gains 'Structured Data:Validation Errors & Warnings'
Test-Change: integrations/tests/seo-spider-subroutines.test.ts four cases added for the --config audit crawl step, the recorded structured_data_error_report.csv header vs the structured-data-detail handler row, the confirmed-zero gate, and case-insensitive triage severity matching
```

## Operator actions

None.

## Nits

None retained.

## check.repair — 2026-10-14

Reviewed both initial reviews for head `6ecc295942e55839fa0df2241c0d20d67bcd7206`. A has no Fixes; B has F1. No operator actions are open. Worktree is clean and remains at the reviewed head.

### Handed to A

- **F1 — upload-directory regression proof:** requires correction of the existing approved-upload test expectation in `integrations/tests/seo-spider.test.ts`; check.repair explicitly reserves corrections of test expectations for A. Assert creation of the exact run profile directory before scp upload, demonstrate red with the pre-fix mkdir behavior and green with the fixed behavior, then run the planned three-file test command on the final test bytes. Source remains the real failed mdconsultingny pull recorded in `implementation/evidence/md-pull.log`. No new live run is needed.

No Fix is eligible for repair by B. No code changes or commits were made, so no repair verification commands were run. Existing verification remains recorded above. A's N1 is a deferred Nit, not repair scope. Moving to `check.fix` for the sole handoff.

## Re-check after check.fix — 2026-10-14

Verdict: **ready**
Prior reviewed base: `e4a0ce85414b1ff966860d174b7196e634d655ab`
Prior reviewed head: `6ecc295942e55839fa0df2241c0d20d67bcd7206`
Handed-off base: `e4a0ce85414b1ff966860d174b7196e634d655ab`
Reviewed repair head: `6021f5637f7346fcb7f0e72fe976021b726a3839`

Scope: reviewed only `6ecc29594..6021f5637`. Computed `git range-diff e4a0ce854..6ecc29594 e4a0ce854..6021f5637` after the report's branch-refresh note: all seven original commits unchanged, one added repair commit, no rebase or conflict resolutions. Worktree is clean.

### F1 — closed

The approved-upload boundary test now requires the precise `New-Item -ItemType Directory -Force -Path '<run>\profile'` command. The former mkdir of only `<run>` cannot satisfy that assertion. The implementation report records this test failing against `a9098f214`'s pre-fix mkdir behavior (1 fail, expected profile child versus received run root), then passing against the fixed behavior. It also records the planned three-file command at the final test bytes: 58 pass / 0 fail.

Inspected the actual runtime sequence: the mkdir sshExec is awaited and its exit checked before the awaited scpUpload; the crawl follows upload. The added ordering assertion compares SSH scripts (mkdir versus crawl), not an scp event, but the precise mkdir assertion guards the actual live-found defect and the implementation still performs the required upload ordering. No further blocking coverage gap remains for the recorded failure.

### Verification

V7. `check-test_changed-1791955775816-1382499.log` contains the repaired approved-upload case passing and integration suite 0 fail. Report identifies run `4ab2d29f`, exit 0, on repair head `6021f5637`.

V8. Current required check evidence also records selftest run `a5d81e5a`, exit 0, 3744 pass / 0 fail (`check-selftest-1791954828835-1382495.log`), and cheap run `ff3e39ae`, exit 0 (`check-cheap-1791954847759-1382494.log`), whose head_ref is the reviewed repair SHA. The repaired test bytes predate the recorded final runs. No planned tests or runners were removed, skipped or filtered. No rerun was needed because current evidence resolves the finding.

V9. Repair changes only the existing boundary test and its explanatory regression comment. No product, doc, AREA.md, fixture or runner changes, and no newly introduced defect found. Prior criterion evidence remains applicable. No red merge replay applies to this pass.

Repair Test-Change trailer:

```text
Test-Change: integrations/tests/seo-spider.test.ts extended the approved-upload test with the exact <run>\profile mkdir assertion and ordering, citing the real failed pull as source
```

Accepted: the cited failed live pull is the same real source recorded in F1, and the new expectation directly distinguishes its broken mkdir target from the repaired target. No unsupported expectation deletion.

No open Fixes, operator actions, or Nits retained by B. Ready for merge.

## Merge attempt — 2026-10-14

Attempt: `3f9851ac-d087-4d2f-85da-8c98315ea93b`
Batch base: `adee5774a722a3e95ffc48cd08021b114ba41fa3`
Assigned/tested top: `63fab20bf284f605d62bbf037aae9fdb8f789a55`
Members: none. Worktree matches assigned top and is clean; no commits, fetch or rebase performed by B.

All configured checks are covered by merge verify (`merge_covers`: test_changed, selftest, cheap), so the required merge command is the sole verify command below. No advisory checks configured.

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `implementation/merge-3f9851ac-verify.log`. Started in the assigned leaf worktree; session 53423. Result pending admission/execution.

First verify run completed exit 1 (run `8d38f964-9cfc-4ba9-af6a-b14e58b6fb4f`, 432289 ms). Full log: `implementation/check-verify-1791956997234-3643626.log`. Failing unit: `test:playback-probe` / `pause persistence observes the page re-entry callback inside the window`, `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts:155`: `click did not pause the video`, expected true, received false. The stack diff touches no playback code, browser helper or runner configuration and offers no plausible cause for this browser interaction failure.

Created `compare-merge-3f9851ac-verify.md` before retry, preserving command, cwd, scope, revisions, completeness, output and logs. Started one identical full-command retry (session 59051); log `implementation/merge-3f9851ac-verify-retry.log`. No code changes, narrowing or filters. Retry result pending.

Full identical verify retry completed exit 0 (run `57447038-c240-44ed-90f6-bc6065a5da34`, 487275 ms), log `implementation/check-verify-1791957567918-857853.log`, including the previously red playback case passing. Comparison record updated: playback failure **inconsistent**, no base run. HEAD remains the assigned top `63fab20bf284f605d62bbf037aae9fdb8f789a55`, worktree clean. Required merge verification is green.

Completion context inspected: batch members are empty. `structured-data-evidence/ISSUE.md` lists schema-capture and still-open schema-value-flags, so this leaf alone does not complete that issue or the containing epic. The schema-capture brief and completion evidence were read before requesting the push.

`akrogon phase schema-capture merged --slot B --check --attempt 3f9851ac-d087-4d2f-85da-8c98315ea93b` returned `ok`, exit 0. The subsequent same-attempt `merged` call completed exit 0 and printed:

```text
moved merged
deployed adee5774a722..63fab20bf284
```

No restack or push refusal occurred. No issue-complete or epic-complete line was printed, so no completion broadcast applies. Leaf merged successfully at the tested top.
