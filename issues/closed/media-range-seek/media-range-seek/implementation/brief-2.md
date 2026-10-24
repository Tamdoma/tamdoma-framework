# Brief U2 — media-range-seek: two-range `checkMediaRange` + full-vs-commit check

## 1. Goal

Change `checkMediaRange` in `scripts/deploy-core.ts` so deploy verification requests a bounded middle window and a suffix window per media file, requires the full GET to equal the committed file, and halts `MEDIA_RANGE_FAILED` on any mismatch (plan decisions D2, D7). Update the stale doc line in `kit/quickref.md`.

## 2. Numbered acceptance criteria

1. `test/media-checker.test.ts` — already committed red at HEAD — is fully green: 8 tests, 0 failures. The red cases at HEAD are "checker records one row per requested range" (expects 4 rows for 2 files), "checker halts MEDIA_RANGE_FAILED on bad-suffix", and "checker halts when the full GET differs from the committed file outside both windows".
2. `test/deploy-core.test.ts` media tests stay green against the already-committed two-row `stubCheckedMedia`.
3. `checkMediaRange(projectRoot, commitSha, baseUrl, phase, fetchImpl)` signature, `MediaCheckResult`, `MediaCheckEvidence`, `$defs.mediaCheck` unchanged; no `bytes=1-` request remains.
4. `kit/quickref.md:10` no longer claims an exact `bytes=1-` window.

You write and edit no test. A planned test that stays red once your code is correct is a mismatch returned to me, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1357-1418` — `checkMediaRange`, `mediaLiveHalt`, `mediaGit`.
- `.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts` — the committed red tests; read `parseRequestRange`, the mode table, and the two new/red tests.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:485-500` — `MediaCheckResult`/`MediaCheckEvidence` shapes to emit unchanged.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md:10` — the stale sentence.
- `implement-issue` skill folder `ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`checkMediaRange` body only), `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`.

`checkMediaRange` per plan D2:

- Keep `mediaGit`, the `ls-tree`/`isMediaPath` file discovery, the early `{ status: "none", commit_sha }` return, and the `results`/`MediaCheckResult` shape unchanged.
- Per file, after `expected = mediaGit(["show", ...])` and the 200-status halt on the full GET: compare `fullBody` to `expected` — halt `mediaLiveHalt` when `fullBody.length !== expected.length` or any byte differs. This check runs before any range request.
- Then request two ranges in order and push one `MediaCheckResult` per request:
  - mid: `S = Math.floor(length / 2)`, `E = Math.min(length - 1, S + 1023)`, header `bytes=${S}-${E}`, expected `content-range` `bytes ${S}-${E}/${length}`, slice `fullBody`/`expected` at `[S, E]` (so `bytes_equal` compares `rangeBody` element i to `fullBody[S + i]` and `expected[S + i]`).
  - suffix: `L = Math.min(1024, length)`, header `bytes=-${L}`, expected `content-range` `bytes ${length - L}-${length - 1}/${length}`, slice `[length - L, length - 1]`.
- Per range: push the row (`path`, `url`, `range`, `status`, `content_range`, `bytes`, `bytes_equal`, `length`, `commit_sha`), then halt `mediaLiveHalt` on `status !== 206 || contentRange !== expectedContentRange || !bytesEqual`, same shape as today.
- No `bytes=1-`, no new empty-file branch (a zero-byte file's `bytes=0--1` is malformed and fails through the existing status/Content-Range halt).

`kit/quickref.md:10`: replace "verify every committed media file serves an exact `bytes=1-` window" with the mid-window-and-suffix phrasing, one line, keeping the halt sentence.

Must land first: nothing (tests and the `stubCheckedMedia` fixture are already committed at HEAD). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `kit/media-range.mjs` or any file under `test/` — the kit repair is another unit and the tests are locked. Exception: a revised brief from A.
- Do not change `MediaCheckResult`, `MediaCheckEvidence`, `deploy-log.schema.json`, or the function signature — consumers and schema are pinned. Exception: none.
- Do not reorder or widen the file's other exports/functions — smallest diff. Exception: none.
- A planned test that is wrong or red after your correct code: return a mismatch naming the test and evidence; do not edit it.

Restated: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `checkMediaRange` and the red tests (criteria 1-3).
2. Rewrite the per-file loop per section 4 (criterion 1, 3).
3. Edit `quickref.md:10` (criterion 4).
4. `bun install --frozen-lockfile --backend=copyfile` in the worktree root, then run both commands in section 7. media-checker fully green and deploy-core media tests green = criteria met.
5. Commit the two files on the detached HEAD. Message: `fix: checkMediaRange verifies mid and suffix windows plus full-vs-commit bytes` — product and doc only, no Test-Change trailer needed (test files already committed earlier).

Advisory size: 2 files, under 12 turns.

## 7. Commands

From the worktree root:

```
akrogon run-check --name media-checker -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts
akrogon run-check --name deploy-core-media -- bun test --timeout=30000 -t "media" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

## 8. Done-when, evidence and report

Done when both commands above are green and the commit is in place. Report with the cited `check <label>: <exit> <path>` lines, the commit ID, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
