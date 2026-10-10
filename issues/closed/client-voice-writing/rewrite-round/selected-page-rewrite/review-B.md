# Review B: selected-page-rewrite

Date: 2026-10-09. Phase: check.review. Verdict: **fix**.

Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`.
Reviewed head: `04ebac06bdf34d864e3c3426c2349853c7864e83`.

## Scope and grounding

Read the brief, design, complete plan, implementation report, check-issue skill and ponytail reference before reviewing the diff. The authoritative open tree contains one leaf with this slug. Debate is off, so positions-B and rebuttal-B are absent as expected. No peer review was read.

Reviewed the lane/item-builder changes, prep and worker prompts, schema provenance normalization, extraction procedure, capture driver, replay assertions, spine addition and recorded handoffs/logs/artifacts. Followed docs/reference-index.md into the skills/workflow area entries and parallel.md, then the live extraction-finalize route, completion-check, media-asset-integration and image-prop-wiring contracts. No AREA.md is changed in this diff.

## Fixes

### F1: Extraction sync prevents finalize on an already wired site

Location: `.claude/workflow/orchestrator/parallel.md:105-106`, also reached by the new pointer in `write-content/subroutines/targeted/apply-change.md`.

Realistic source: an operator follows Selected-page rewrite on a finished Astro site with an untouched page whose JSON was changed by the site's original `data-extraction-finalize`. The existing route runs media integration, image-prop-wiring and team integration after extraction. In particular, image-prop-wiring Step 5 writes `entry.images` and `entry.image` into extracted page JSON (`phases/image-prop-wiring.md:138-139`). Media integration Step 4B also writes hero/gallery fields into JSON. These are normal finished-site integrations, not attacker input or an invented unsupported state. The new procedure itself acknowledges that finalize voids extraction records (`parallel.md:109`).

Trace: the extraction worker records the pre-finalize artifact bytes. `unit-outcomes.ts:565-569` rejects a record whose artifact hashes differ from disk, and `unitStatus` at :625-631 returns pending for that record. Re-extracting only selected pages refreshes only their records. Step 3 of the new procedure then runs `batch-lane.ts sync`, which applies `unitStatus` to every manifest row (:620-633). Untouched wired pages therefore become pending. Step 4 invokes `data-extraction-finalize`, whose first subroutine is `finalize/completion-check` (`dev-build-astro/SKILL.md`, route definition). That subroutine explicitly halts with `BATCH_INCOMPLETE` on any pending row (:44-47).

Consequence today: the documented selected rewrite and post-extraction apply-change path stops before media/team reintegration, approved-data save and build on this normal finished-site state. Choosing `rewrite` instead of `create` avoids rewriting untouched pages but does not avoid invalidating their manifest status during sync.

Criterion/gap: brief's existing-project rewrite behavior, criterion 5's chain to rendered values with untouched pages unchanged, and plan D8's JSON sync procedure. Plan N4 is material here: the capture intentionally skips finalize both before and after rewriting, so it never creates the stale untouched records that break the published procedure. Existing replay tests check only that unfinalized state.

Verification: copied the committed recording, input files and business fixture into a TemporaryDirectory under the session temp root, using the real batch-lane CLI with CLAUDE_PROJECT_DIR and TAMDOMA_TEST_SPEC_ROOT pointed at the copy. The recorded baseline `sync /website/hollow-brook-site/manifest.yaml` exited 0 with `6 complete`. Applied the image-prop-wiring Step 5 data shape (`hero.images` and its single-image alias) to the untouched pelvic-floor page. The same sync exited 0 with `5 complete` and `1 pending`, and the manifest contained `status: pending`. This small probe verifies the evaluator/status link. The realistic source and finalize halt are established by the live integration contracts above, not by the handcrafted probe alone. The temporary consumer was removed and absence confirmed. No live Claude run or external mutation was performed.

Required repair: make the selected extraction/finalize procedure work after the original finalize has changed untouched page data, preserving those pages and validating selected extraction completion. Add proof at this actual finalized-state boundary. Do not disable artifact drift checks globally or claim unchanged pending rows are current without evidence. Any change to the locked plan/design belongs to A under the repair handoff rule.

## Verification evidence

- Implementation's final-head selftest log: `/tmp/akrogon-1000/selected-page-rewrit-b7cf9233b6a5/sprw/selftest.log`, 3121 pass, 4 todo, 0 fail. Final test log in the same directory records parity and `contracts: ok`. These cover the parity/contracts commands used by test and test_changed. The report records exit 0 for hooks:typecheck and fail-first lane/provenance runs, plus the deliberate spine break. No code changed during review, so the full checks were not repeated.
- Live recording meta names source revision `d0022bc7ec52b1ae0b6b3858b9330cc7b549d7b2`, capture command, date, six sessions, pins and costs. The only later commit adds the recording. The capture log records successful cleanup and zero trust entries. The recording shows saved-source edits reaching the selected specs, worker logs, JSON and scaffold render, with unchanged sibling hashes.
- Missing plan-checklist evidence was run in review after the configured locked install: `bun run hooks:verify-libraries`, `bun run skills:scan`, and `bun run sections:scan`, all exit 0. Libraries classified 95 skills, skill shape reported zero failures/regressions/orphans, and section scan reported zero violations/errors. Its one legacy fixture finding is informational.
- F1 probe: both CLI calls completed with exit 0. It is a behavior defect despite green checks because the existing recording omits the original finalize and its subsequent completion gate.
- Working tree remained clean. No code edits or commits were made.

## Test-Change trailers

Inspected `git log d112fde3ade107402c0655d4e1670fa62ac36ae1..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Four existing test/fixture files changed, and all have trailers:

1. `00cd1c565`: `.claude/hooks/tests/validate-handoff-schema.test.ts` cites the real prep handoff `website/happy/01-prep/handoff.json` for changing the placeholder spec_output_path to a unit-spec directory. Confirmed the production prep shape. No existing assertion was changed or deleted.
2. `d0022bc7e`: `.claude/hooks/tests/client-voice-spine.test.ts` cites this leaf's new blocking four-link stage and removal from the outstanding-owner todo. Brief criterion 6 and plan D12 support this change.
3. `d0022bc7e`: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` cites the new rewrite capture and preserved arguments for existing cases. Plan D10 supports the addition. Reviewed the existing-case call sites.
4. `d0022bc7e`: `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` cites the rewrite recapture command/input documentation. Plan D10 supports it.

New tests and recording files require no old-test-change trailer. None of these changes deletes a real regression assertion or adds a prose-wording gate beyond fixed paths, references and source tokens required by the plan.

## Nits and operator actions

No separate Nits held. No operator actions. The scaffold-render and unrun prompt-halt limitations remain explicit in the plan/report and do not establish additional defects. F1 is the material finalize limitation.

## 2026-10-09 check.repair

Reviewed both initial reviews at head `04ebac06bdf34d864e3c3426c2349853c7864e83`. A has no Fixes. B's F1 is the sole blocking finding. There are no operator actions or independent doable Fixes.

### Handed to A

- **B F1:** The repair requires changing plan D8's prescribed whole-manifest extraction sync followed by finalize, and replacing D10/N4's omitted-finalize proof with a required live finalized-site run. The check-issue skill assigns plan/design changes and required live runs to A. Hand off the entire finding so the completion contract, procedure and proof are changed together. Preserve artifact-drift checks and untouched page bytes, and verify selected extraction completion before integrations. The proof must begin with page JSON changed by the original finalize, then carry a selected rewrite through finalize, approved-data save and render without re-extracting untouched pages.

No code or plan edits, commits, or live runs were made in this repair pass. The worktree remains clean at the reviewed head. Existing final-head checks and review probes remain applicable to unchanged code, but they do not resolve F1. No checks were repeated because there was no repair diff. No separate reusable Nit is held by B.

Requested destination: `check.fix` for A's repair and live proof, followed by B's re-check of the repair diff.

## 2026-10-09 check.review after check.fix round 1

Verdict: **ready**. Prior reviewed head: `04ebac06bdf34d864e3c3426c2349853c7864e83`. Re-check head: `9f9136e6e9cbff45ac077c13b639c0c12e1379fc`. Original base remains `d112fde3ade107402c0655d4e1670fa62ac36ae1`.

Reviewed only the repair diff, plan notes I5/I6 and the appended implementation report. Followed the updated parallel.md procedure into the unchanged finalize/completion-check contract. No AREA.md changed. No code edits or commits made by B.

### F1 resolved

`sync <manifest> --units <ids>` validates the selection before writing and evaluates only the selected rows. Other rows retain their previously recorded completion status. The full sync and artifact/input revision checks remain unchanged. Both documented rewrite syncs now use this selection, and the procedure requires selected writer and extraction units to be complete before finalize.

The new recording starts the rewrite with a driver-applied image-prop-wiring-shaped write-back on all six pages. Re-extraction refreshes only the selected two. Test 7 reproduces the original failure with a real whole sync (`2 complete`, `4 pending`), and shows scoped sync restoring the selected statuses while preserving the manifest (`6 complete`). Test 8 rejects empty, duplicate and unmatched ids before any manifest change. Replay c6 verifies the recorded extraction sync's selection and six complete rows. The unchanged completion-check reads these manifest statuses, so F1's specific BATCH_INCOMPLETE trigger is removed. Sibling JSON and HTML hashes remain identical.

The real `data-extraction-finalize` route still does not run. A's plan I6 explicitly uses a FIXTURE write-back to establish the artifact-drift state, followed by live rewrite/extraction/save/render sessions. This does not prove media/team reintegration or real component rendering. It does prove the evaluator/status defect raised in F1, including the completion-check's stated precondition. No remaining concrete failure of that contract was found, so the previously requested real-finalize proof is no longer treated as blocking on uncertainty alone.

### Verification

- Review rerun after the configured locked install: `bun test --isolate ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/batch-lane-rewrite.test.ts` exited 0 with **66 pass, 4 todo, 0 fail**, 520 assertions. This includes a real Astro render and all four spine rewrite links. An initial invocation without the `./` prefixes matched no files and exited 1 before running tests. The corrected invocation above completed normally, so no base-defect comparison applies.
- A's final-head selftest log (`/tmp/akrogon-1000/selected-page-rewrit-b7cf9233b6a5/sprw/selftest-fix.log`) confirms **3125 pass, 4 todo, 0 fail**. The final test log in the same directory ends in `contracts: ok`. The report records passing hooks:typecheck and the scoped-sync fail-before/pass-after evidence. No broader repeat was needed after the focused rerun passed.
- Capture 4 metadata names command, date, pins, costs and source revision `bac744867fcaf2e2c444fe9df66ae46e04f173b2`. The later commit adds its recording and adapts test 7 to that recorded output. Capture log ends with completed rendering, consumer/evidence-root absent and zero trust entries. No live run was launched by B.
- Route-based selection in the capture and spine/replay tests follows the same two fixed fixture routes and accepts the unit ids generated by real prep. It preserves selection size, source tokens, input parity and untouched-file assertions.
- Removed the review-generated `.temp/batch-lane-rewrite-test` fixture and confirmed absence. Test harness temporary consumers were cleaned by their own cleanup hooks. The tracked worktree is clean.

### Repair Test-Change trailers

Inspected all trailers in `04ebac06b..9f9136e6e` and their cited sources:

- `5097b3414`: batch-lane-rewrite.test.ts adds scoped-sync tests, website-rewrite.test.ts adds finalize-state assertions, and capture-website.ts applies the Step 5 write-back and scoped sync. Sources are B F1 and image-prop-wiring Step 5. No old assertion changed in that commit.
- `4c8b110b3`: full-path trailers for capture-website.ts and website-rewrite.test.ts cite capture 2's actual custom-page section-map shape. The current recorded custom-page JSON confirms `sections.hero`; assertions were not weakened.
- `bac744867`: trailers for capture-website.ts, website-rewrite.test.ts and client-voice-spine.test.ts cite capture 3's generated unit ids. The current recording confirms these ids at the same fixture routes. These A-authored trailers use basenames. The skill's exact-path rule for B-authored repair commits does not apply. Their sources and actual changed paths are identifiable.
- `9f9136e6e`: full-path trailer for batch-lane-rewrite.test.ts cites capture 4's four finalized untouched JSON files as the reason to replace the old handcrafted whole-sync expectation. The new expectation agrees with the real recorded state and strengthens F1's replay. Re-recorded fixture changes are supported by the capture metadata and source revision rather than hand edits.

No new blocking finding or separate reusable Nit held by B. No operator actions. Requested destination: merge.

## 2026-10-09 merge attempt 6fef3ef6-0c81-4f72-a443-81e2d614aa12

Applied stack top: `a2d8f77d69f72178701335a893c92bb77eef6e0b`. Refreshed AKROGON_BASE / stack target: `ed068f8c382c58cba7269cf1ee4504d22aa54ae9` (`origin/main`). No carried members. HEAD equals the prompted top. No fetch, rebase, code edit or commit by B. Range-diff from the reviewed `d112fde3a..9f9136e6e` to `ed068f8c..a2d8f77d` shows all eight commits unchanged (`=`).

All configured checks ran on this top, with the configured locked install before each command and AKROGON_BASE exported to the refreshed value. merge_covers and advisory are empty.

| Check | Exit | Evidence |
|---|---|---|
| parity | 0 | 23 pass, 0 fail |
| contracts | 0 | contracts: ok |
| test | 0 | parity and contracts completed |
| test_changed | 0 | required AKROGON_BASE set, parity and contracts completed |
| selftest | 0 | 3154 pass, 4 todo, 0 fail, 3158 tests across 219 files |
| merge_checks.verify | 0 | framework:verify fast/core completed, including browser and integration fixtures |

Logs and exact command/exit records: `/tmp/akrogon-1000/selected-page-rewrit-b7cf9233b6a5/selected-page-rewrite-merge-xa36nh8w/`, with `results.json` and one log per table row (`merge_verify.log` for verify). Core verification completed in 441.49 seconds. The apparent reduced-motion visibility failure in its output belongs to the expected-failure fixture `fail-reduced-motion-hidden`; verified the fixture expectation and selfTest's pass/fail accounting in verify-variant-parity.ts. It is not a failed check. Contract warnings concern unrelated backlink-audit output declarations already present in the prior check logs. No advisory failure.

Removed the verification-created untracked Python __pycache__ and batch-lane test fixture, confirming absence. The tracked worktree remains clean and HEAD unchanged. No live model session or grant-bound external fixture was created in merge checks.

Completion context: rewrite-round's only leaf is selected-page-rewrite, but it belongs to the still-open client-voice-writing epic. Read its ISSUE.md and this leaf's brief. Other epic branches remain open. Any completion/broadcast decision follows the command's actual completion lines.

Merge result: `akrogon phase selected-page-rewrite merged --slot B --check --attempt 6fef3ef6-0c81-4f72-a443-81e2d614aa12` returned `ok`, recording the tested top and accepting the Test-Change citations. The subsequent `merged` call with the same attempt returned `moved merged` (exit 0). No `issue complete` or `epic complete` line was emitted, so no broadcast was sent. No restack or check rerun was requested.
