# Sub-brief U1: pager core, build extraction, CLI `--page N`

## 1. Goal

Extract the inject-context builder into a pure module, add the paged-output machinery, and give the CLI a `--page N` flag. Plan decisions D1–D5. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u1`.

## 2. Acceptance criteria

1. `.claude/skills/_shared/scripts/context-pages.ts` is the only place `PAGE_SIZE = 28000`, `PAGE_COUNT = 10`, `PAGE_USABLE` and the fingerprint format `<!-- tamdoma-context page N of 10 length=<full> sha256=<hash> -->` are defined; all are exported.
2. `paginate(text)` cuts at the last `\n` at or under the per-page budget; joining pages 1..N minus fingerprint lines yields the input exactly (no gap, overlap, reorder); a page past the end contains only its fingerprint line; each page is at most `PAGE_SIZE` JS `string.length` chars including fingerprint.
3. `checkFit` returns failures in the order `handoff-over-limit` (handoff text > `PAGE_COUNT*PAGE_SIZE`) then `line-over-page` (any line > `PAGE_USABLE`) then `context-over-limit` (pages_needed > 10). `formatRefusal` emits exactly `reason=<word> skill=<skill> route=<route>|batch=<batch> size=<n> pages_needed=<n> max_pages=10`.
4. `bun inject-context.ts <skill> <handoff> --page 1` prints page 1 ending in the fingerprint line; `--page 11` and `--page x` exit 2 with a usage line; missing `--page` value exits 2. No `--page` flag = today's full-build behavior (backward compat).
5. `bun inject-context.ts --render <slot> <handoff> --page N` prints page N of the rendered slot. `--render` refuses (exit 1, `inject-context:` stderr) when the worker SKILL.md body's inject-line count differs from `EXPECTED_WORKER_PAGE_LINES` — an exported const you define in `context-pages.ts` with value `1` plus a `ponytail:` comment that the SKILL.md rewrite unit flips it to `10`. Replacement rule, valid at both counts: replace the first inject line with the worker context once and drop the remaining inject lines. When the count is 10, additionally verify `--page` numbers are ascending 1..10 and refuse otherwise. This keeps every commit green through the transition; no legacy branch survives the leaf.
6. Fit refusal on the CLI: exit 1, empty stdout, single stderr line `inject-context: reason=<word> skill=<skill> route=<route>|batch=<batch> size=<n> pages_needed=<n> max_pages=10`.
7. `bun run hooks:parity && bun run contracts:verify` and `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/slot-render.test.ts` pass in the worktree, both unchanged.

## 3. Read-first list

- `.claude/skills/_shared/scripts/inject-context.ts` — the whole file is your input; you are splitting it.
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (`deriveUnitMode`), `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/hooks/infrastructure/handoff-route.ts` (`resolveHandoffPhaseDetailed`) — existing imports to reuse, not to reimplement.
- `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/slot-render.test.ts` — behavior contract you keep green; you edit neither.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/scripts/context-pages.ts` (new), `.claude/skills/_shared/scripts/context-build.ts` (new), `.claude/skills/_shared/scripts/inject-context.ts`.

- `context-build.ts`: move `buildContext` here as an exported pure function returning `BuildResult` = `{status:'ok', text, routeName}` or `{status:'fail', reason}`; move `renderSlot`'s body work into `buildSlotRender(slotName, handoffPath)` returning `BuildResult`. Convert every `fail()` inside the builder to a returned failure; the CLI keeps prefixing `inject-context:` and exiting 1. No output shape changes: sections, separators, and batch behavior identical (existing tests prove it).
- `context-pages.ts`: constants, `EXPECTED_WORKER_PAGE_LINES`, `fingerprintLine(pageNo, fullLength, sha256)`, `FINGERPRINT_PATTERN`, `paginate`, `checkFit`, `formatRefusal`. Reserve `PAGE_USABLE` under the longest possible fingerprint line (comment derives the number; `PAGE_SIZE - reserved`).
- `inject-context.ts`: argv parsing only — `<skill> <handoff> [route] --page N`, `--render <slot> <handoff> --page N`; `--page` requires integer 1..10 else usage exit 2. Page output is the paginated body plus its fingerprint line as the page's last line; keep stdout byte-exact.

Downstream consumers (do not touch, keep signatures importable): `.claude/hooks/validation/validate-handoff-schema.ts` will import `buildContext`, `buildSlotRender`, `checkFit`, `formatRefusal` next wave via `../../skills/_shared/scripts/context-build` (matching `paths.ts`'s existing skills import style). `.claude/hooks/tests/slot-render.test.ts` is owned by the SKILL.md-rewrite unit, which flips `EXPECTED_WORKER_PAGE_LINES` to `10` and updates its fixtures.

## 5. Do-not / reasons / exceptions

- Do not edit any SKILL.md, `.claude/settings.json`, contract docs, or test files — owned by other units (you would collide).
- Do not add fit checking to the validator — that is the validator unit.
- Do not change section content, order, separators, or the `$ARGUMENTS` replacement rule — the join criterion requires byte-exact output.
- Do not add a `--pages`/`--full` flag or snapshot files — the design forbids them.
- Do not inline the fingerprint into body text; it is the page's last line.
- If `buildContext` cannot be made pure without breaking an existing caller, return a mismatch with evidence instead of inventing a parallel API.
- These exclusions exist because adjacent units own adjacent files and the order contract is criterion-level; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read `inject-context.ts` and both tests fully; write `context-pages.ts` (criterion 1–3).
2. Write `context-build.ts` as the extracted pure builder (criterion 4 precondition).
3. Rewire `inject-context.ts` argv handling + `--page` + render changes (criteria 4–6).
4. Deliberate-break check: off-by-one the page cut once by hand, confirm the join invariant would fail — the automated proof is the test unit.
5. Run the changed-test commands; commit in one commit. No `Test-Change:` trailer: you change no existing test file.

Advisory size: ~3 files (2 new, 1 rewritten), under 25 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/slot-render.test.ts`.

## 8. Done-when, evidence, report

All acceptance criteria green, changed-test commands pass, one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
