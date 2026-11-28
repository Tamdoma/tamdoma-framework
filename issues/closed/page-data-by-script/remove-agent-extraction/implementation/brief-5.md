# Implementation brief 5: delete the website extraction replay proofs (U5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u6` (all reads/edits here only). Leaf branch base commit: `d9da60ecf9302a6c71e1114d068d124574b6cb16`.

## 1. Goal

Delete every proof that replays the removed website lane's `dev-extract-batch` recordings, and strip extraction stages out of the voice-spine website rewrite recording and its capture script (leaf plan decision D7, criterion 7). The website extraction lane is deleted; proofs replaying its recordings prove a removed behavior and must go, while every proof of surviving behavior (writer lane, satellite lane, review lane, prep/rewrite machinery) keeps its shape.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/writer-proof.test.ts` is deleted (its whole purpose: replay write-batch then dev-extract-batch recordings and run the checker over the pair — criterion text in its own header). `.claude/hooks/tests/fixtures/writer-proof/` is deleted entirely, including `scripts/capture-writer-proof.ts`.
2. `.claude/hooks/tests/recording-driver-cleanup.test.ts` line ~17: the `'writer-proof/scripts/capture-writer-proof.ts'` entry is removed; every other entry stays.
3. `.claude/hooks/tests/extract-worker-reads-proof.test.ts` is deleted (the matching driver `run-extract-worker-reads-proof.ts` is deleted by unit 3a — do not touch that file, it is another unit's path). NOTE: `approved-render-coverage.test.ts` is already deleted on the lane HEAD (unit 1 did it); `page-map-data-pairing.test.ts` is NOT deleted — it was migrated off the mirror layout by unit 1 and stays (corrected pin). Verify both states, delete nothing there.
4. (criterion withdrawn — see criterion 3's note: neither file exists as a deletion target anymore.)
5. `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/03-extract-1` and `07-extract-rewrite-1` recording dirs are deleted, plus any `_approved` tree anywhere under `fixtures/client-voice-spine/website/` (find with `fd _approved` / `find -name _approved`).
6. `.claude/hooks/tests/client-voice-spine.test.ts` is trimmed of exactly the extraction-replay surface: assertions reading the "recorded extraction manifest" rows, the "recorded extracted JSON carries the token" link tests (two occurrences, around lines 1392 and the parallel one in the earlier rewrite block ~line 104 region), the render-of-approved-JSON chain links that depend on extraction output, and any reference to the deleted recording dirs. The surviving rewrite proof must keep: the prep replay, the batch-lane rewrite emission links, the token-through-spec links, review/sync hash assertions. Where a chain of "link N" tests loses a middle link, renumber or re-scope so the remaining assertions still execute (never leave a test that errors on a missing file). Read the whole spec region (lines ~1280-1500 and the parallel earlier block) before editing.
7. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` no longer seeds or captures extraction lanes: `EXTRACT_LOG_DIR_REL`, `extractionInputs`/`EXTRACT_MANIFEST_REL`/`EXTRACT_ASSIGNMENTS_REL` seeding (~lines 171, 358-360), and the extraction stage capture for the rewrite case. The capture script is a recording utility, not a test-runner path — trim it so a future recapture produces a recording consistent with the trimmed test. Also check `capture-writer-proof.ts` references inside `fixtures/client-voice-spine` scripts — if none, fine.
8. `.claude/hooks/selftest-timings.json`: remove the entries for `writer-proof.test.ts` and `extract-worker-reads-proof.test.ts` (writer-proof ~line 94, extract-worker-reads ~line 199) plus any entry for `approved-render-coverage.test.ts` if still present. Keep the `extracted-entries-regressions.test.ts` timing entries — that file is another unit's concern; do not touch it or its timing entry.
9. `batch-lane-rewrite.test.ts` and `capture-*.test.ts` files are NOT yours: do not edit them. `batch-lane-rewrite.test.ts` tests 7-8 are migrated by unit 3a; the capture tests consume `client-voice-spine` scripts for OTHER lanes (ecommerce, local staging, review) — after your trim of capture-website.ts they must still pass. Run them.
10. The removal-pins criterion-7 pins flip green: `proofs replaying website extraction recordings are deleted`, `client-voice-spine website rewrite carries no extraction stage dirs`, `writer-proof extraction recording must be deleted`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-outcomes-proofs.md` and `scout-detail-2.md` (read-only).
- `.claude/hooks/tests/client-voice-spine.test.ts` header (stage table) and the rewrite spec region lines ~1280-1500 plus the earlier block around lines 900-1100.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (whole file).
- `.claude/hooks/tests/writer-proof.test.ts` header.
- `.claude/hooks/tests/removal-pins.test.ts` criterion-7 block (read-only green target).

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/tests/writer-proof.test.ts`, `extract-worker-reads-proof.test.ts`, `approved-render-coverage.test.ts`, `page-map-data-pairing.test.ts`, `client-voice-spine.test.ts`, `recording-driver-cleanup.test.ts`, `.claude/hooks/tests/fixtures/writer-proof/`, `.claude/hooks/tests/fixtures/client-voice-spine/` (website recording dirs + scripts/capture-website.ts only), `.claude/hooks/selftest-timings.json` (the four entries). Do NOT edit: `batch-lane-rewrite.test.ts`, `unit-outcome*` tests, `extracted-entries-regressions.test.ts`, `run-unit-outcome-proof.ts`, `run-extract-worker-reads-proof.ts` (unit 3a's), anything under skills/ or blueprints/, `package.json`.

Chunks that must land first: unit 3a's migration of batch-lane-rewrite tests 7-8 (so nothing else consumes the website/rewrite recording extraction dirs). Shared test resources: none.

Commit granularity: 1-3 commits. Every commit changing an existing test file carries `Test-Change: <exact path> <source and reason>` per file in the final trailer block; for deletions cite "leaf remove-agent-extraction criterion 7: proof replays deleted website extraction lane".

## 5. Do-not, reasons and exceptions

- Do not trim surviving-behavior coverage: the writer/satellite/review/pitch lanes of client-voice-spine.test.ts stay byte-equivalent except where they reference extraction output. Exception: assertions whose subject IS the extraction output go with it.
- Do not delete the whole `website/rewrite` recording — only the extraction stage dirs; prep/write/review stages stay. Exception: none.
- Do not edit other units' files (see owned list) even when a red import references them — that is a mismatch return. Exception: none.
- Do not run `git stash`; WIP-commit then `git reset --soft d9da60ecf9302a6c71e1114d068d124574b6cb16` and recommit before returning. Exception: none.
- Return a mismatch with evidence instead of changing scope or weakening surviving tests. Exception: a revised brief from A.

Restating: exclusions protect parallel work and surviving coverage; only A authorizes deviations.

## 6. Ordered steps

1. Read the scout inventories and the target files fully; map every extraction reference in client-voice-spine.test.ts and capture-website.ts.
2. Delete the four test files and writer-proof fixtures (criteria 1, 3, 4); update recording-driver-cleanup and selftest-timings (criteria 2, 8).
3. Delete the extraction recording dirs and `_approved` trees under client-voice-spine/website (criterion 5).
4. Trim client-voice-spine.test.ts (criterion 6) — the careful step; keep surviving links executable.
5. Trim capture-website.ts (criterion 7).
6. Run targeted commands; iterate to green.
7. Commit(s) with trailers, squash if needed, report.

Advisory size: about 10 files plus large fixture deletions, under 60 turns. Beyond that, mismatch with evidence.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`, citing printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u5-voice-spine -- bun test --isolate .claude/hooks/tests/client-voice-spine.test.ts
akrogon run-check --name u5-capture-cleanup -- bun test --isolate .claude/hooks/tests/recording-driver-cleanup.test.ts
akrogon run-check --name u5-captures -- bun test --isolate .claude/hooks/tests/capture-review.test.ts .claude/hooks/tests/capture-local-staging.test.ts .claude/hooks/tests/capture-ecommerce.test.ts
akrogon run-check --name u5-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
```

Note client-voice-spine.test.ts is slow (real local verification runs, minutes). Run it once near the end; use targeted greps for iteration. If `client-voice-spine-adaptations.test.ts` consumes the website recording (grep it), run it too.

## 8. Done-when, evidence and report

Done when criteria 1-10 hold and targeted commands are green. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
