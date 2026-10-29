# Review A: context-page-cut

Base: `9f6eb1ee34a7f15fc285dd464e53d9fca52ecb26`. Reviewed head: `680c5b30d`.
Diff: 2 files — `context-pages.ts` (+15/−6), `context-pages.test.ts` (+43). Matches plan's owned surfaces exactly; no out-of-scope edits.

## Judged against plan and criteria

- D1 cut rule: `pageBodies` accepts `nl` only when `text[nl+1] !== '\n'`, re-seeking `lastIndexOf('\n', nl - 1)`; strictly decreasing, `nl < start` exits to the unchanged fail path. Slices still partition contiguously (`start = nl + 1`), so bodies re-join byte-exact. Verified the accept-test `text[nl+1]` can never read past end: candidates come from `lastIndexOf('\n', end-1)` with `end < text.length`, so `nl+1 < text.length`.
- D2 fail size: `lineEnd` = end of the newline run starting at `next` (or `text.length` when no newline). Invariant holds: any `\n` in `[start, end)` not followed by `\n` would have been accepted, so `next` is either absent or inside/at `end` and its `+1`-extended value matches the old size for plain long lines. `lineIndex = bodies.length` unchanged.
- D3: `line-over-page` reused; `checkFit` failure order and `formatRefusal` untouched; `inject-context` refuses via `checkFit` before `paginate`; `batch-size-fit` consumes the same result type. Design's open question resolved as agreed (no new reason).
- D4: `context-delivery.ts` zero-diff; recordings under `fixtures/context-delivery/recordings/` untouched, per standing design.
- D5: doc comment states the run rule and the run-inclusive length.
- Exclusions honored: no `PAGE_SIZE`/`PAGE_COUNT`/`PAGE_USABLE` change, no fingerprint change, no slot-skill edits, no tolerant comparison.

## Criteria

- C1: new test paginates `'top\n' + x*(PAGE_USABLE-5) + '\n\n' + 'tail\n'`, asserts no post-1 body starts `\n`, re-join byte-exact, and `classifyDelivery` ok on `replace(/^\n+/,'')`-transformed pages (the reported host transform, stated intake-tier in design). Red on base recorded (`body 2 starts with a newline`).
- C2: unchanged existing tests (`missing page`, `swapped pages`, `body corruption`, `zero fingerprints`) still classify `incomplete`/`pages-differ` — 31 pass on head.
- C3: run-initial-only input returns exactly `[line-over-page]` from `checkFit` with `size = PAGE_USABLE+1`, and `pageBodies`/`paginate` return `fail`. Red on base recorded (`got: []`).

## Checks and evidence

- `check c1-straddle-paginate: 0 check-c1-straddle-paginate-1793227471976-1427449.log` — 10 pass on head.
- `check c2-delivery-incomplete: 0 check-c2-delivery-incomplete-1793227473664-1428501.log` — 31 pass on head.
- `check paging-walk: 0 check-paging-walk-1793227474581-1428578.log` — every real route/blueprint/extension/batch build still paginates; CLI pages join both delivery builds.
- `akrogon verify` green on `680c5b30d` (receipt printed by the command).
- Report matches: files, commits, refresh record, proofs, limitations accurate.
- Test-Change trailer present on the test commit.
- No `AREA.md` in diff; no documented behavior text changed beyond the in-file comment — no doc/index pointer went stale (`line-over-page` name and meaning kept).
- No slow runs; no env/grants needed (`env_names: []`).

## Findings

None at the fix bar. No nits held.

Verdict: ready.
