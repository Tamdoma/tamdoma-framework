# Review A: admission-reads

Base `4561e7959c`, reviewed head `152c6e35eb` (commits `63cf9d2` tests, `152c6e3` product). Evidence: `akrogon verify` green on head; criterion proofs tail-reads 15/15, catalog 4/4, timing 5/5, scratch-479 2/2, adjacent 89/89 (logs cited in `implementation/report.md`); diff `4561e7959c...152c6e35eb` inspected in full.

## Verdict: fix

## Fixes

- F1 — `main()`'s outer catch (`pretool-skill-error` exitBlock) returns to the host without calling `timingWarn()`. Plan D5's revision states "emit on the outer catch too when it fires (elapsed is real) — every `main()` return path after stdin parse warns when crossed." Consequence today: an admission whose elapsed time crossed 75% of the timeout and then failed outside `runAdmission`'s own try (stdin-side `captureHookStdin` write failure, `normalizeInvocation`/lease teardown throwing inside `main()`'s try) emits no `admission-timing` warning — precisely the slow-admission evidence criterion 3 exists to capture. Realistic source: any real admission that is both slow and throws between the `admission` mark and a normal outcome (the exact #479 shape: giant transcript + giant state where a secondary failure aborts). Criterion hit: 3 (a returning admission ≥75% emits exactly one warning; this return emits none). Repair scope: call `timingWarn()` inside `main()`'s catch before `exitBlock`, and add the missing case to `admission-timing.test.ts` (slow + stdin that forces the outer catch) per the check.fix case exception.

## Nits

- N1 — `readTranscriptLinesBackward` ignores `fs.readSync`'s `bytesRead` and lets mid-iteration fs errors escape the generator. A short read (signal interrupt, or the transcript shrinking between `fstatSync` and `readSync`) leaves NUL padding inside `text`, corrupting a line that then skips JSON.parse; `latestVersionStamp` returns null → `host-version-unreadable` block, or `sessionTranscriptEnded` false → refused reclaim. A mid-read `fstatSync`/`readSync` throw propagates to `pretool-skill-error` where the base's `readFileSync` catch produced the cleaner `host-version-unreadable` block. Deferred because Linux regular-file reads almost never short-read and races need a transcript deleted mid-admission; promote with a real trace of either path (a `readSync` partial-read on a transcript-shaped regular file, or an escaped fs error reaching `pretool-skill-error`). Suggested direction: `buffer.subarray(0, bytesRead)` plus try/catch ending iteration, matching base null/false semantics.
- N2 — `readTranscriptLinesBackward` decodes each 64KB window independently, so a multi-byte UTF-8 character straddling a window seam becomes U+FFFD pairs (base `readFileSync('utf8')` decoded once). Both consumers read only ASCII fields (`type`, `version`), so no verdict changes today; a transcript whose last line had `}` or `"` as a multi-byte char (impossible in JSON syntax) would matter. Would promote if a consumer ever matches non-ASCII line content; fix direction is raw-byte boundary matching with decode-on-yield.
- N3 — Warning message hardcodes 'reached 75% of its 8s timeout' while `WARN_FRACTION`/`ADMISSION_TIMEOUT_MS` are constants; if the timeout is later tuned the message lies. Deferred as cosmetic; promote if a second consumer starts parsing the message text (fields already carry the values).

## Criteria map

- C1 tail reads: met — fs-spy assertions pin tail-window positions on both readers; named exception and unreadable/unstamped parity covered at the real `openDeclaredOutputWindow` boundary.
- C2 catalog set: met — replica-walk equality on fixture and real tree, no body descend, `_template`, symlinked dir.
- C3 timing: met except F1's uncovered return path; threshold/fields/exactly-one asserted on allow and block paths.
- C4 parity: met — recorded base verdict reproduced with reclaim evidence.
- Docs: none claim the touched internals at this level; `architecture.md`/`creating-components.md` registry lines stay true. No documented behavior changed.
- `Test-Change` trailers: none required — all test paths are additions ('A'), never M/D/T (`src/test-files.ts` rule).
- Checks/advisory: `akrogon verify` green; no advisory failures.
