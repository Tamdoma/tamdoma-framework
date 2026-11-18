# Brief U1 — verifier deletions and verdict trims

## 1. Goal

Remove every sourceless check from `verify-astro-architecture.js` and `verify-astro-data-granularity.js`, trim check 17 to its contract-named markup arms, and drop check 7's 80% floor while keeping the ratio printed. Plan decisions D1, D2, D7, D8.

## 2. Numbered acceptance criteria

1. `node scripts/verify-astro-architecture.js --self-test-source-checks` exits 0 with every case `[PASS]` except `404-emitted-passes` (that case needs unit U2's generator change; it may stay `[FAIL]` here — report it).
2. `node scripts/verify-astro-architecture.js --self-test-markdown-fields` exits 0.
3. `node scripts/verify-astro-data-granularity.js --self-test` exits 0.
4. `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` passes.
5. `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts` passes (its `breakArch` now injects `import RichBlocks`; kept check 9 must still fire).
6. Checks 1, 4, 9, 17 (trimmed), 7 (no floor) still appear as `--- Check N ---` headers with the same numbers; removed checks 10, 11, 12, 13, 24 leave gaps — never renumber survivors.
7. `git grep` finds no live reference to `checkInlineUrlSynthesis`, `checkContentTruncation`, `checkBlockTypeFiltering`, `checkContentAreaClasses`, `checkBareProseInterpolation`, `checkOverflow`, `INLINE_URL_SYNTHESIS`, `verify-route-source-fixtures` outside deleted files and report text.

## 3. Read-first list

- `scripts/verify-astro-architecture.js` — dispatch ~:909-1358, summary ~:1360, `module.exports` tail, `runMarkdownFieldSelfTest` :89-160, `runSourceChecksSelfTest` (new, near `runRasterGateSelfTest`), flag table `runArchitectureSelfTest` ~:1070.
- `scripts/lib/architecture/rendering-checks.js` — delete `checkContentTruncation` :76, `checkBlockTypeFiltering` :123, `checkContentAreaClasses` :165, `checkBareProseInterpolation` :447; keep `checkNestedParagraphSetHtml` :10 and `checkRichBlocksRemoved` :47. Now-unused private helpers may go with them — keep any still referenced.
- `scripts/lib/architecture/structure-checks.js` — `checkComponentCoverage` :269: remove `minRequired`/`0.8`/`passed` floor; `ok: true` always when it runs; `isWarning` goes away (message carries the ratio); keep `mockupSections`/`componentCount`/`coveragePercent` fields and the no-mockup skip return.
- `scripts/lib/architecture/composition-checks.js` — `checkOverflowCompliance` :226: delete the `hasSplit` violation (~:344-351), keep accordion `<details>/<summary>` and readmore `aria-expanded`/`aria-controls` arms, delete the `overflowHtml`/`overflowContent` sanitization arm (~:370-380); the `'subsection'` default resolves to no checks.
- `scripts/lib/architecture/url-synthesis-check.js`, `scripts/verify-route-source-fixtures.js`, `test/route-source-fixtures/` — delete all three.
- `scripts/verify-astro-data-granularity.js` — delete `--max-json-kb` parsing and the `maxJsonKb` param/budget text/`[OVER BUDGET]`/FAIL arm; keep `--dist-root`, bad-bundle list, `index.ts` warn, largest-files print.
- `verification-gates.json` — `data-granularity` args drop `--max-json-kb 200`; `architecture-compliance` and `data-granularity` descriptions reword to drop truncation/coverage/budget claims (keep `raster` and `site-media-map` tokens in the arch description — a self-test asserts them).
- `test/markdown-field-fixtures/` — delete fixture dirs `pass`, `fail`, `fail-missing-map`, `check12-fail`, `check12-legacy-pass`, `check12-pass`; keep `fail-nested-md`, `fail-nested-mdinline`.
- Ponytail: `.claude/skills/dev-build-astro/` is the skill root for script paths below.
- Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` before editing.

## 4. Change list and needed interfaces

Owns (touch nothing else): the files above plus `scripts/lib/architecture/` helpers only if now-dead. `verify-astro-architecture.js` edits: remove the check-10/11/12/13/24 `console.log`/call/verdict blocks in `main()`, their imports, their `if (!x.ok)` summary lines, and `checkInlineUrlSynthesis` from `module.exports`. `runMarkdownFieldSelfTest` keeps only the `fail-nested-md`/`fail-nested-mdinline` cases — delete the pass/fail/missing-map/check12 blocks and their `failures` bookkeeping accordingly. `checkOverflowCompliance`'s summary line in `main()` loses "missing partitioning, strategy markup, or sanitization" wording → e.g. "strategy markup". Check-7 block in `main()`: drop the `isWarning`/`Required:` print and `(Use --strict...)` line; `[PASS]` line shows the ratio message.

Lands after: nothing (T1 is committed). Shares nothing with U2 (`generate-status-pages.mjs`, `page-assembly-finalize.md`) or U3 (`.md` files, `SKILL.md`). Note: `verification-gates.json` is yours entirely — U3 does not touch it.

## 5. Do-not, reasons and exceptions

- Do not renumber surviving checks or rename `--- Check N ---` headers — tests and gate parsing pin the numbers.
- Do not touch `test/composition-page-map.test.ts`, `deferred-gates-enable.test.ts`, `package.json`, `generate-status-pages.mjs`, or any `.md` file — other units own them.
- Do not delete `module.exports` entries other than `checkInlineUrlSynthesis` — other scripts import the rest.
- Do not write or edit tests. A planned test staying red after correct code is a mismatch — return it, never patch the test.
- Restating: scope changes or interface changes return to A as a mismatch with evidence, never edited around; the only exception is a revised brief.

## 6. Ordered steps

1. `structure-checks.js`: remove the floor from `checkComponentCoverage`; keep fields and message.
2. `rendering-checks.js`: delete the four functions + dead private helpers.
3. `composition-checks.js`: delete the three removed arms of `checkOverflowCompliance`.
4. Delete `url-synthesis-check.js`, `verify-route-source-fixtures.js`, `test/route-source-fixtures/`, the five markdown-field fixture dirs.
5. `verify-astro-data-granularity.js`: remove flag + budget + FAIL arm.
6. `verify-astro-architecture.js`: dispatch/summary/exports/`runMarkdownFieldSelfTest` edits.
7. `verification-gates.json`: args + two descriptions.
8. `node --check` every edited `.js`; run the criterion commands.

Advisory: ~8 files + 2 deletions; under 40 turns.

## 7. Commands

From the worktree root (`bun install --frozen-lockfile --backend=copyfile` first via `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`):

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js --self-test`
- `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`
- `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts`

Keep each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria green except the allowed `404-emitted-passes` red (U2's job). Commit on the detached HEAD with message `feat: architecture-source-checks verifier deletions and verdict trims (U1)` and one `Test-Change: <exact path> <reason>` trailer per deleted/changed old test file: `test/route-source-fixtures/` deletion (citing check-24 removal), `verify-route-source-fixtures.js` deletion, each deleted `test/markdown-field-fixtures/<dir>` (citing checks 12/13 removal).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
