# Plan: context-page-cut

## Decisions

- D1 — Cut rule. In `pageBodies`, a candidate cut newline at `nl` is accepted only when `text[nl+1] !== '\n'` (last newline of its run). The picker stays "last accepted newline at or before `end - 1`": on rejection it re-seeks `text.lastIndexOf('\n', nl - 1)` and repeats; `nl < start` (or `-1`) keeps the existing `line-over-page` fail path. Consecutive bodies still concatenate byte-exact because the slice still ends at `nl + 1`. `paginate`, `checkFit`, `formatRefusal`, the fingerprint line, `PAGE_SIZE`/`PAGE_COUNT`/`PAGE_USABLE` are unchanged. Page 1 still starts at byte 0; a build whose text starts with `\n` is out of scope per design.
- D2 — Failure size. On the fail path, `lineLength` is `next_run_end - start` where `next` is the first `'\n'` at or after `start` and `next_run_end` is `next + run length` (or `text.length` when no newline exists). This reports the distance from the page start to the end of the following newline run (design leaf architecture) and is identical to the old value for a plain over-budget line (`next + 1 - start`).
- D3 — No new reason (answers the design's open question). The criterion-3 refusal reuses `line-over-page`; `checkFit` keeps emitting it in the same slot of its ordered failure list, so `inject-context` prints the refusal and exits before `paginate`, `batch-size-fit` maps it through `fitSlot` unchanged, and every caller/doc that names `line-over-page` stays correct. No `FitReason` addition, no decoder change.
- D4 — Checker untouched. `context-delivery.ts` and its fixtures/recordings get zero edits. Criterion 1's delivery assertion calls `classifyDelivery` read-only on pages produced by the real `paginate` after applying the reported host transform `p.replace(/^\n+/, '')` to each page.
- D5 — Comment sync. The `pageBodies` doc comment in `context-pages.ts` is updated to state the run rule in the same commit; code is the primary documentation for the cut contract.

## Read-first

- `.claude/skills/_shared/scripts/context-pages.ts` — `pageBodies`, `paginate`, `checkFit`, `formatRefusal` (edit target)
- `.claude/hooks/infrastructure/context-delivery.ts` — `joinBodies`/`classifyDelivery` reconstruction contract (read-only)
- `.claude/hooks/tests/context-pages.test.ts` — pager test conventions (edit target)
- `.claude/hooks/tests/context-delivery.test.ts` — existing criterion-2 proofs (read-only)
- `.claude/skills/_shared/scripts/inject-context.ts` — checkFit-before-paginate dispatch order (read-only)
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `fitSlot` consumes `pageBodies`/`checkFit` (read-only)
- `.claude/hooks/tests/context-paging-walk.test.ts` — gate that paginates every real build (read-only)
- `issues/chart/pipeline-plumbing/forks/plumbing-rules.md` — Q3 3a binding decision
- `learnings/LESSONS.md` — reviewed; no lesson changes this plan

## Waves

Serial-solo: every wave holds one unit, so A implements the plan itself.

### Wave 1 — U1: cut rule

- Owns: `.claude/skills/_shared/scripts/context-pages.ts` (`pageBodies` body and its doc comment only)
- Tests: `.claude/hooks/tests/context-pages.test.ts` (two new tests, committed first on the leaf branch)
- Shared test resources: none
- Prerequisites: none

## Docs

No agent or human doc is affected. `line-over-page` keeps its name and meaning; the only doc that spells it out for callers (`.claude/skills/AREA.md` line 21, `compute-content-batch-assignments.md`, `init-manifest.md`) stays true. The `pageBodies` comment inside the edited file is updated under D5.

## Criterion proofs

Runner for every proof: `bun test <file>` (the toolkit's configured runner; `hooks:selftest` is `bun test` over the same directory).

### C1 — blank line straddling a page cut paginates cleanly and re-delivers under the host transform

- Observation: `paginate` returns `ok` on a build with `\n\n` straddling the first page boundary; no body after the first starts with `'\n'`; `pageBody`-joined bodies equal the input byte-exact; `classifyDelivery` on the host-transformed prompt (`each page.replace(/^\n+/, '')` joined under `pagedPrompt`-style framing) returns `{ status: 'ok' }`.
- Product failure it catches: the #457 `joined-body mismatch` — a page body beginning with `\n` loses bytes to the host strip and the byte-exact checker refuses re-dispatch.
- Command: `akrogon run-check --name c1-straddle-paginate -- bun test .claude/hooks/tests/context-pages.test.ts`
- Test: new test in `context-pages.test.ts` — build `'top\n' + 'x'.repeat(PAGE_USABLE - 5) + '\n\n' + 'tail\n'`; old cutter puts the second `\n` at index `PAGE_USABLE` (start of body 2), new cutter moves the cut back to the `top\n` newline.
- Size: seconds. Rerun trigger: any edit to `context-pages.ts` or `context-delivery.ts`.
- Red on base: yes — old `pageBodies` returns `ok` with `bodies[1]` starting `'\n'` (assertion fails before delivery).

### C2 — altered body bytes or a missing page still classify incomplete

- Observation: `classifyDelivery`/`checkContextDelivery` return `incomplete` (`joined-body mismatch`, `expected 10, found 9`) for corrupted bodies and dropped pages.
- Product failure it catches: a tolerant or weakened join would accept truncated delivery.
- Command: `akrogon run-check --name c2-delivery-incomplete -- bun test .claude/hooks/tests/context-delivery.test.ts`
- Test: none new — existing `missing page returns incomplete with the count`, `swapped pages return incomplete naming the order`, `body corruption under equal fingerprints returns joined-body mismatch`, `prompt with zero fingerprint lines returns incomplete` cover it unchanged (they generate pages through the real `paginate`, so they also re-verify the new cutter on the full-build fixture).
- Size: seconds. Rerun trigger: any edit to `context-pages.ts` or `context-delivery.ts`.
- Red on base: no — criterion already holds; this is a stay-true check the leaf must keep green.

### C3 — a cut that would leave a page body starting with `\n` is refused at fit time

- Observation: `checkFit` emits a single `line-over-page` failure with `size` equal to the distance to the end of the newline run, and `pageBodies`/`paginate` return `{ status: 'fail', reason: 'line-over-page' }` — no paginated result is produced. Refusal happens at the same boundary where dispatch already refuses (`inject-context` runs `checkFit` before `paginate`).
- Product failure it catches: silently paginating an undeliverable page, or reporting a misleading size/reason.
- Command: `akrogon run-check --name c3-run-refusal -- bun test .claude/hooks/tests/context-pages.test.ts`
- Test: new test in `context-pages.test.ts` — build `'x'.repeat(PAGE_USABLE - 2) + '\n\n\n' + 'tail\n'`; the only in-budget newlines are run-initial (`PAGE_USABLE-2`, `PAGE_USABLE-1`), the run's last newline sits at `PAGE_USABLE` (past `end - 1`), so `lineLength === PAGE_USABLE + 1`.
- Size: seconds. Rerun trigger: any edit to `context-pages.ts`.
- Red on base: yes — old `pageBodies` returns `ok` with `bodies[1]` starting `'\n'`; the `checkFit` failure assertion fails.

## Decision-to-condition trace

- D1 vs "no body after page 1 starts with `\n`": the only writer of bodies is `pageBodies`' slice ending `nl + 1`; for `nl >= start` acceptance requires `text[nl+1] !== '\n'`, so every body after the first starts non-newline by construction. Case: C1's test asserts it on a straddling build; red on base shown by the same test (old code accepts the run-initial `\n` at `PAGE_USABLE - 1`).
- D1 vs "bodies re-join byte-exact": slices still partition `[start, text.length)` contiguously (`start = nl + 1`); case: `bodies.join('') === build` in C1's test plus the unchanged `pages join byte-exact` and `dropping one char` tests in the same file.
- D1 vs "no infinite re-seek": `lastIndexOf('\n', nl - 1)` strictly decreases `nl`; `nl < start` or `-1` exits to the fail path. Traced reason: the loop terminates on a strictly decreasing index bounded below by `start`.
- D2 vs "size names the whole run": `next` in the fail path is either absent (`text.length`) or inside/at `end` — proof: any `\n` in `[start, end)` not followed by `\n` would have been accepted, so all in-budget candidates are run-initial with runs ending at `end` or beyond; `next + run - next` is the designed distance. Case: C3 asserts `size === PAGE_USABLE + 1` and `lineLength === PAGE_USABLE + 1`.
- D3 vs "refusal before dispatch": `checkFit` is invoked before `paginate` in `inject-context.emit` and inside `batch-size-fit.fitSlot`; D1 keeps the fail status so `checkFit`'s second failure slot still fires. Case: C3 asserts `checkFit` returns exactly `[line-over-page]` and `pageBodies`/`paginate` return `fail`; `formatRefusal` coverage is the unchanged existing test.
- D4 vs "checker stays byte-exact": zero edits to `context-delivery.ts`; the transformed prompt in C1 exercises `classifyDelivery` end-to-end and C2's existing negative cases stay green. Traced reason: `joinBodies` assumes one host separator per body, which the untouched `pagedPrompt` framing still provides.
- Regression surface: `context-paging-walk.test.ts` paginates every real build through the new rule — kept green by running the file in implement; the accepted cost (a build at the page limit can become `context-over-limit`) matches the design's recorded acceptance.

## Red evidence

Recorded beside each criterion after running the planned tests on the base (commit `a54eb2717` holds the tests):

- C1 `c1-straddle-paginate`: RED on base — `check c1-straddle-paginate: 1 .../check-c1-straddle-paginate-1793227428957-1412180.log`, `error: body 2 starts with a newline`.
- C3 `c3-run-refusal`: RED on base — `check c3-run-refusal: 1 .../check-c3-run-refusal-1793227431071-1413024.log`, `expected a single line-over-page refusal, got: []`.
- C2 `c2-delivery-incomplete`: GREEN stay-true baseline — `check c2-delivery-incomplete: 0 .../check-c2-delivery-incomplete-1793227433300-1413334.log`, 31 pass including `missing page returns incomplete with the count` and `body corruption under equal fingerprints returns joined-body mismatch`.
