# Sub-brief U3: architecture markdown-guard check (Check 30)

Worktree: `/home/ivan/.akrogon/worktrees/framework/inline-markdown-refuses-blocks-u3` (detached at `be4ed0cd36`).
Commit only the files this unit owns, in one commit.

## 1. Goal

`verify-astro-architecture.js` fails a project whose `src/utils/markdown-guard.ts` differs from the kit file or is absent, and one whose `src/utils/markdown.ts` does not import `inlineMarkdown` from it — but only when `src/utils/markdown.ts` exists (plan D3, D4, D5, D7; done-criterion 2).

## 2. Acceptance criteria

1. New `scripts/lib/architecture/markdown-guard-check.js` exports `checkMarkdownGuard(projectPath)` returning `{ok, files: [{file, line, detail}], message}` (same shape as `site-url-check.js`). Boundary: if `projectPath/src/utils/markdown.ts` does not exist → `{ok: true, files: [], message: 'no src/utils/markdown.ts — markdown guard check not applicable'}` (or equivalent pass message).
2. When `src/utils/markdown.ts` exists: `src/utils/markdown-guard.ts` missing or byte-different from `kit/pattern-markdown-guard.ts` (Buffer `.equals` read of both files, template path via `path.join(__dirname, '..', '..', '..', 'kit', 'pattern-markdown-guard.ts')` like `site-url-check.js`'s `templatePath`) → a finding naming `src/utils/markdown-guard.ts`.
3. `markdown.ts` is parsed with `loadTypeScript(projectPath)` from `./typescript-resolve.js` (sibling file). An import declaration counts when BOTH: its `moduleSpecifier` text, resolved with `path.resolve(path.dirname(markdownTsAbs), specifier)` and `fs.existsSync` tried first as-is then with `+'.ts'` appended, equals `src/utils/markdown-guard.ts`; AND its import clause binds `inlineMarkdown` — a named specifier `import { inlineMarkdown }` or `import { inlineMarkdown as X }`, or a namespace import `import * as G`. `isTypeOnly` clauses and `isTypeOnly` specifiers never count (mirror `pageImports.localsOf` in `composition-page-map-resolver.js`). No qualifying import → a finding naming `src/utils/markdown.ts`.
4. `verify-astro-architecture.js`: Check 30 "Markdown Guard Contract Pair" runs inside `main()` after Check 29's block and before the Summary, same `[PASS]`/`[FAIL]` + per-finding `   - file:line - detail` print shape as `reportSiteUrlCheck`; `failures++` on `!ok`. The summary "Violations found" list gains one line: `if (!markdownGuardCheck.ok) console.log('   - Markdown guard config/helper pair is missing or stale');` — declared after Check 29's `rasterCheck` line. The header comment's check list gains a Check-30 line in the BLOCKING group, e.g. ` * 30. src/utils/markdown-guard.ts must match the kit guard byte-for-byte and src/utils/markdown.ts must import inlineMarkdown from it (when markdown.ts exists)`.
5. Self-test cases inside `runSourceChecksSelfTest` (before its `for (const root of roots)` cleanup): reuse `materialize`, `write`, `runCli`, `report`. The kit guard file to copy: `path.join(kitDir, 'pattern-markdown-guard.ts')` (kitDir already in scope).
   - `markdown-guard-absent`: materialize only → `run.status === 0`, no `[FAIL]` in output.
   - `markdown-guard-kit-shaped`: copy kit file to `src/utils/markdown-guard.ts`, write `src/utils/markdown.ts` as `import { marked } from 'marked';\nimport { inlineMarkdown } from './markdown-guard';\nexport function md(i) { return marked.parse(i); }\nexport function mdInline(i) { return inlineMarkdown(i); }` → `run.status === 0` AND `blockOf('Check 30')` contains `[PASS]`.
   - `markdown-guard-differs`: same `markdown.ts` but guard file written as `// stale\n` (not the kit bytes) → `run.status === 1` AND block `[FAIL]`.
   - `markdown-guard-missing`: `markdown.ts` present, no guard file → exit 1, `[FAIL]`.
   - `markdown-guard-no-import`: guard file present byte-equal, `markdown.ts` written as `import { marked } from 'marked';\nexport function mdInline(i) { return marked.parseInline(i); }` → exit 1, `[FAIL]`.
   Pass each temp `projectPath` to `runCli` as-is (fixture carries `dist/`, so no extra flags).
6. Root `package.json`: add script `"test:markdown-guard": "bun test --isolate ./.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts"` next to `test:sb-pattern-page-url`, and append `test:markdown-guard` inside `framework:verify:rest-c` beside `test:markdown-leak-walker`.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js` — check shape, `finding()`, `files`/`message` contract, `templatePath`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/typescript-resolve.js` — `loadTypeScript(projectPath)`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` lines ~128-174 — the named-binding scan to mirror (`localsOf`, `isImportDeclaration`, `isStringLiteral`).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `runSourceChecksSelfTest` (~757, harness + cleanup loop), Check-26/27/28 report functions (~1146-1189), runner blocks (~1560-1600), summary violation list, header check list (~7-38).
- `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.ts` — the template the byte-compare reads.

## 4. Change list and interfaces

Owns (touch nothing else):
- `.claude/skills/dev-build-astro/scripts/lib/architecture/markdown-guard-check.js` (new)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `package.json` (two spots only, per criterion 6)

Interfaces: `checkMarkdownGuard(projectPath) -> {ok, files, message}`; `loadTypeScript(projectPath) -> ts` namespace; `materialize(name)`, `write(root, rel, content)`, `runCli(project, extra)` → `{status, output, blockOf(header)}`, `report(name, pass, detail)` — all already in `runSourceChecksSelfTest` scope. `ts.createSourceFile(path, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)`; iterate `source.statements` for `ts.isImportDeclaration`.

Prerequisite landed: U1's `kit/pattern-markdown-guard.ts` exists at your HEAD (`be4ed0cd36`).

## 5. Do-not, reasons and exceptions

- Do not write or edit test files; the self-test cases you add inside `runSourceChecksSelfTest` are product code (the checker exercises itself). No new `test/*.test.ts`.
- Do not gate the check on `astro.config.mjs` or other pair members; the boundary is `src/utils/markdown.ts` existence only (locked design).
- Do not add a flag, skip mode, or `--self-test-markdown-guard` — cases ride `runSourceChecksSelfTest` (existing `test:sb-arch-source-checks` covers them).
- Do not renumber or alter other checks.
- Never run any `git stash` subcommand (worktrees share one stash). To set work aside: commit as WIP, then before returning `git reset --soft be4ed0cd36` and make the unit's single returned commit.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A.

Reasons restated: boundary and exclusions are locked design; scope discipline keeps A's criterion proof meaningful; mismatches go back to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent (typescript must resolve for `loadTypeScript`).
2. Write `markdown-guard-check.js` per criteria 1-3.
3. Wire Check 30 into `verify-astro-architecture.js`: require line beside the `checkSiteUrl` require, runner block after Check 29, summary line, header comment line.
4. Add the five self-test cases inside `runSourceChecksSelfTest` before the `roots` cleanup loop.
5. `package.json` script + `rest-c` membership.
6. Run commands below; all must pass.
7. Commit owned files: `feat(inline-markdown-refuses-blocks): architecture markdown guard check`.

Advisory size: ~3 files (one large consumer file), under 30 turns.

## 7. Commands

From your worktree root:

```
akrogon run-check --name u3-arch-source -- node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks
akrogon run-check --name u3-arch-selftests -- bun run test:sb-arch-selftests
```

Expect: all `[PASS]`, exit 0 both. Paste the `check` lines and the new `markdown-guard-*` [PASS] lines in your report.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
