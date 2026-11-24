# Sub-brief U4: leak-walker blockquote rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/inline-markdown-refuses-blocks-u4` (detached at `11ffa8d841`).
Commit only the files this unit owns, in one commit.

## 1. Goal

Add the `blockquote-leak` rule to the shared markdown leak walker and document it (plan decision D6; done-criterion 3). Consumers (`dev-build-astro` and `dev-create-pitch` `verify-markdown-leak.js`) pick it up automatically — no edits there.

## 2. Acceptance criteria

1. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` `LEAK_PATTERNS` gains `{ name: 'blockquote-leak', pattern: /> ["“]/g }` — `>` + one space + ASCII `"` or curly `“`. No other quote characters (no `'`, `‘`, `’`), no line-start `> ` rule (fails linked breadcrumbs, locked design).
2. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` contract gains one clause for the rule: match `>` + space + an opening quote mark in visible text or scanned writer-content attributes; negatives are breadcrumb/comparison text ("Home > Services", `->`, `=>`, `> 50%`) and `>` inside attributes without a following opening quote.
3. The existing committed test `blockquote-markers.test.js` passes; the `test:sb-markdown-leak` self-test stays green (its pass/fail fixtures already carry the new shapes, committed `11ffa8d841`).

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — `LEAK_PATTERNS` array (~line 8) and how `collectPatternFindings` iterates it.
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — contract bullet style to extend.
- `.claude/skills/_shared/libraries/markdown-leak-walker/blockquote-markers.test.js` — the committed proof.

## 4. Change list and interfaces

Owns (touch nothing else):
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (LEAK_PATTERNS entry only)
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` (one contract clause)

Interface: rule objects `{name, pattern}` are iterated by `collectPatternFindings` for text segments and `scanAttributes` for `alt`/`title`/`aria-label` attributes. The `g` flag is required (patterns are `exec`'d with `lastIndex` reset).

This unit is wave 1 with U1 (kit module) — disjoint paths, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file or fixture — they are committed proof; a still-red planned test after your change is a mismatch returned to A.
- Do not reorder or touch other `LEAK_PATTERNS` entries, `shouldStripBlock`, or scanning functions; the change is one pattern entry plus one doc clause.
- Do not extend the rule to `'`, `’`, `«`, or line-start detection — locked exclusions (crumb and comparison false-positives).
- Never run any `git stash` subcommand (worktrees share one stash). To set work aside: commit as WIP, then before returning `git reset --soft 11ffa8d841` and make the unit's single returned commit.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A.

Reasons restated: the locked design bounds this rule to `> "` and `> “`; wider patterns break real breadcrumbs; mismatches go back to A.

## 6. Ordered steps

1. Add the `blockquote-leak` entry to `LEAK_PATTERNS` (place it after `table-leak`, before `html-comment-leak`, matching list order by concern).
2. Add the contract clause to `markdown-leak-walker.md`.
3. Run the commands below; both must pass.
4. Commit owned files: `feat(inline-markdown-refuses-blocks): leak walker blockquote rule`.

Advisory size: 2 files, under 10 turns.

## 7. Commands

From your worktree root:

```
akrogon run-check --name u4-walker-test -- bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/
akrogon run-check --name u4-sb-leak -- node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test
```

Expect: walker 32 tests pass; self-test exits 0 `[PASS] markdown leak fixtures verified`. Paste both `check` lines in your report.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
