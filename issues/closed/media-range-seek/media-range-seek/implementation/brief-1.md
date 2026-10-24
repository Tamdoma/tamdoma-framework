# Brief U1 — media-range-seek: repair `windowStream` pull loop

## 1. Goal

Repair `windowStream` in `kit/media-range.mjs` so a ranged GET whose start lies past the first source chunk streams exactly the requested bytes instead of hanging (plan decision D1). Streaming preserved: no whole-file buffering.

## 2. Numbered acceptance criteria

1. The file `test/media-range.test.ts` — already committed red at HEAD — is fully green: 22 tests, 0 failures. The three per-boot cases "ranges starting past the first source chunk stream the exact window" (review wrapper, upload worker, media entry) and "serveMediaRange streams a late window and cancels the source before it ends" are the proof; all pre-existing cases must stay green unchanged.
2. `pull` still streams: chunks arriving before the window are discarded without allocation of a second buffer; the source reader is cancelled once the window is fully emitted (`finish`/`cancel` semantics unchanged).
3. No other function in the file changes behavior: `cancel`, `finish`, `parseRange`, `countLength`, `serveMediaRange`, `fullAssetRequest`, `passthrough` keep their contracts byte-for-byte in logic.

You write and edit no test. A planned test that stays red once your code is correct is a mismatch returned to me, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` — the whole file; the bug is `pull`'s `if (chunkEnd <= start) return;` (~:71).
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — the committed red tests you must turn green; read `assertWindow`, `fetchLong`, and the socket-backed test.
- `implement-issue` skill folder `ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` only.

The repair (plan D1): replace the body of `pull` so it reads in a loop until it enqueues a slice or closes the stream. Shape:

```js
async pull(controller) {
  for (;;) {
    if (closed) return;
    const { done, value } = await reader.read();
    if (done) {
      closed = true;
      controller.close();
      return;
    }
    const chunkStart = offset;
    const chunkEnd = offset + value.byteLength;
    offset = chunkEnd;
    if (chunkEnd <= start) continue;
    if (chunkStart > end) {
      await finish(controller);
      return;
    }
    const sliceStart = Math.max(start - chunkStart, 0);
    const sliceEnd = Math.min(end - chunkStart + 1, value.byteLength);
    controller.enqueue(value.subarray(sliceStart, sliceEnd));
    if (chunkEnd > end) await finish(controller);
    return;
  }
},
```

Every path either enqueues or exits; only a fully discarded pre-window chunk iterates. The overlap case `chunkStart <= end && chunkEnd > start` always enqueues a non-empty slice, so `pull` can never return having neither enqueued nor closed.

Must land first: nothing (tests already committed at HEAD). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not buffer the file or accumulate chunks — the streaming lock (issues/chart/video-range) forecloses whole-file buffering; worker memory dies with it. Exception: none.
- Do not touch `media-worker.mjs`, `upload-worker.mjs`, `lens-review-worker.mjs`, or any test file — owned by the test commit already on HEAD. Exception: a revised brief from A.
- Do not change `parseRange`, `serveMediaRange`, or response headers — criterion 3 requires their behavior unchanged. Exception: none.
- A planned test that is wrong or red after your correct code: return a mismatch naming the test and evidence; do not edit it.

Restated: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `kit/media-range.mjs` and the new tests in `test/media-range.test.ts` (criteria 1-3).
2. Replace `pull` per section 4 (criterion 1, 2).
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree root, then run the command in section 7. All 22 tests green = criteria met.
4. Commit only `kit/media-range.mjs` on the detached HEAD. Message: `fix: windowStream pull loops until it enqueues or closes` (no test files touched, no Test-Change trailer needed).

Advisory size: 1 file, under 10 turns.

## 7. Commands

From the worktree root:

```
akrogon run-check --name media-range -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts
```

## 8. Done-when, evidence and report

Done when the file above is green and the commit is in place. Report with the cited `check <label>: <exit> <path>` line, the commit ID, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
