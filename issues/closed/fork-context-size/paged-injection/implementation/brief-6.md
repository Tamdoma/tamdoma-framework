# Sub-brief U6: pager unit tests (`context-pages.test.ts`)

## 1. Goal

Prove the pager contract with the smallest test set at the real boundary: in-process for `paginate`/`checkFit`, CLI spawn for refusal behavior. Plan decisions D10, D12; done-criteria 1, 2, 3. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/paged-injection-u6`.

## 2. Acceptance criteria

1. New file `.claude/hooks/tests/context-pages.test.ts`, runnable by `bun test --isolate ./.claude/hooks/tests/context-pages.test.ts`.
2. Join round-trip: for a synthetic multi-page build, `paginate` returns pages where joining `pageBody(page)` for pages 1..N equals the input exactly (byte-exact, no gap/overlap/reorder); each page is at most `PAGE_SIZE` JS chars; every page's last line matches `FINGERPRINT_PATTERN` and names its page number, the full length, and the same sha256 across pages.
3. Cut at line breaks: a build where a `PAGE_USABLE`-boundary line would be bisected instead cuts at the last earlier `\n`.
4. Page past the end: a short build's pages beyond its content contain only the fingerprint line.
5. Refusals: `checkFit` emits `handoff-over-limit` (handoffText > 280,000), `line-over-page` (a line > PAGE_USABLE), `context-over-limit` (>10 pages needed), in that order where several apply; `formatRefusal` output contains `reason=`, `skill=`, `route=` or `batch=`, `size=`, `pages_needed=`, `max_pages=10`.
6. CLI: spawn `bun inject-context.ts <skill> <handoff> --page N` on a synthetic >280,000-char handoff (write to `$TMPDIR`, pass `TAMDOMA_TEST_SPEC_ROOT`): exit 1, empty stdout, exactly one stderr line starting `inject-context: reason=`. Also assert `--page 11` exits 2.
7. Deliberate-break (D12): one assertion that off-by-one-ing the join (drop the first char of page 2's body) makes the joined text differ — proving the join assertion itself can fail.
8. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/_shared/scripts/context-pages.ts` — the API under test (`paginate`, `pageBody`, `checkFit`, `formatRefusal`, `PAGE_SIZE`, `PAGE_USABLE`, `PAGE_COUNT`, `FINGERPRINT_PATTERN`, `fingerprintLine`).
- `.claude/hooks/tests/inject-context.test.ts` — copy its `run()` spawn helper and `writeHandoff`/`mkSpecRoot` shape; import the pager directly (relative path `../../skills/_shared/scripts/context-pages`) rather than reimplementing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/context-pages.test.ts` (new). Nothing else.

Synthetic builds stay under a few hundred KB; generate them in test code (`'x'.repeat`, section strings), not fixture files. One spawn test at the CLI boundary; the rest in-process.

## 5. Do-not / reasons / exceptions

- Do not edit `context-pages.ts`, `context-build.ts`, `inject-context.ts`, or any existing test — owned elsewhere; a red surface here returns as a mismatch with evidence.
- Do not use real SKILL.md routes or handoffs — this file proves pure pager logic on synthetic text; the walk test (another unit) covers real routes.
- Do not test `EXPECTED_WORKER_PAGE_LINES` — it is mid-transition (value 1; the rewrite unit flips it).
- The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Read `context-pages.ts` fully and the inject-context test helper; write the file with the test set above.
2. Run `bun test --isolate ./.claude/hooks/tests/context-pages.test.ts` — all green.
3. Flip one expected value (e.g., assert a page may exceed PAGE_SIZE) to see the test fail, revert — deliberate-break evidence.
4. Run the changed-test command; commit once. New file, so no `Test-Change:` trailer.

Advisory size: 1 file, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5`, plus `bun test --isolate ./.claude/hooks/tests/context-pages.test.ts`.

## 8. Done-when, evidence, report

Criteria green, checks pass, one commit on the worktree HEAD. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
