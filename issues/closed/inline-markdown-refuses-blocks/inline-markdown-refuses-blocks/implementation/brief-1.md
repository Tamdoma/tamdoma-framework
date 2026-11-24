# Sub-brief U1: kit markdown guard module + phase docs + package pins

Worktree: `/home/ivan/.akrogon/worktrees/framework/inline-markdown-refuses-blocks-u1` (detached at `11ffa8d841`).
Leaf repo repo root: the same worktree path. Commit only the files this unit owns, in one commit.

## 1. Goal

Create the framework kit module `inlineMarkdown` that refuses block markdown, point the site-building phase docs at it, and pin the package versions (plan decisions D1, D2, D7; done-criterion 1).

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.ts` exports `inlineMarkdown(input: string): string`: it calls `marked.lexer(input)` and throws an `Error` whose message includes the full `input` string when any token has `type` in {`blockquote`, `list`, `heading`, `code`, `table`, `hr`}; otherwise it returns `marked.parseInline(input)`. Tokens of type `space` are ignored; `paragraph`/`text`/`escape`/`html` are not block tokens and pass through.
2. `.claude/skills/dev-build-astro/kit/pattern-package.json` pins `"marked": "18.2.1"` and `"sanitize-html": "2.18.2"` inside `dependencies` (alphabetical placement consistent with the file).
3. `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md`: at the existing step that installs `marked`/`sanitize-html`, add the instruction to copy `kit/pattern-markdown-guard.ts` byte-unchanged to `src/utils/markdown-guard.ts`; in the `mdInline` code block, add `import { inlineMarkdown } from './markdown-guard';` and replace `marked.parseInline(input, { async: false })` with `inlineMarkdown(input)` (sanitizer and `md()` unchanged).
4. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` Step 3b (~lines 479-508): delete the "Required: Install markdown + sanitizer" block (including the `or isomorphic-dompurify` alternative line), the "Required: Create `src/utils/markdown.ts`" code block, and its sanitizer-choice guidance; replace with a pointer to `content-rendering-helpers.md` for the helper files. Keep the surrounding "Convert Markdown to HTML" explanation and the `md()` MUST-sanitize hard rule where it still applies — adjust wording minimally so the remaining text still reads correctly.
5. `.claude/skills/dev-build-astro/kit/README.md` and `.claude/skills/dev-build-astro/kit/quickref.md`: one usage line each for `pattern-markdown-guard.ts`, copying the `pattern-site-url.cjs`/`pattern-page-url.ts` entry style ("Copy byte-unchanged … architecture check enforces exact kit parity").

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff.
- `.claude/skills/dev-build-astro/kit/pattern-site-url.cjs` + its README entry (~line 65) — kit helper shape and doc style to copy.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/utils/markdown.ts` — the real site helper shape (md/mdInline, sanitize-html options).
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` lines ~84-113 — the mdInline block to change.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` lines ~479-508 — the block to delete.
- marked 18.2.1 is installed in the worktree's `node_modules` (root devDependency, commit `11ffa8d841`).

## 4. Change list and interfaces

Owns (touch nothing else):
- `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.ts` (new)
- `.claude/skills/dev-build-astro/kit/pattern-package.json`
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`

Interfaces: `marked.lexer(input)` → array of `{type}`; `marked.parseInline(input)` → string. Import style: `import { marked } from 'marked';` (matches `test/emdash-kit/site/src/utils/markdown.ts`).

This unit is wave 1 with U4 (markdown-leak-walker) — disjoint paths, no shared test resource. Wave-2 unit U3 depends on this unit's kit file landing.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. `kit/pattern-markdown-guard.test.ts` already exists (committed) and is the proof; if it stays red once your module is correct, return a mismatch with evidence instead of editing it.
- Do not add exports beyond `inlineMarkdown`, options, or config; the locked design names exactly this surface.
- Do not change `md()` behavior anywhere; `md()` block rendering stays.
- Do not add a `space`-token or paragraph rejection; multi-paragraph input is deliberately permitted (returns parseInline output) — recorded limitation.
- Do not touch `whole-skill-default.md` outside Step 3b's deleted region.
- Never run any `git stash` subcommand (worktrees share one stash). To set work aside: commit as WIP, then before returning `git reset --soft 11ffa8d841` and make the unit's single returned commit.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A.

Reasons restated: scope discipline keeps the byte-equal kit parity contract checkable; the recorded limitation matches locked design; mismatches go back to A, never silently widened.

## 6. Ordered steps

1. Write `kit/pattern-markdown-guard.ts` per criterion 1. Throw e.g. `new Error(\`inlineMarkdown received block markdown (${token.type}): ${JSON.stringify(input)}\`)` — any message containing the full input satisfies "naming the text".
2. Edit `pattern-package.json` pins.
3. Edit `content-rendering-helpers.md` (copy step + mdInline block).
4. Edit `whole-skill-default.md` Step 3b deletion + pointer.
5. Add the README/quickref usage lines.
6. Run the commands below; the kit test must pass.
7. `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent in your worktree.
8. Commit all owned files in one commit `feat(inline-markdown-refuses-blocks): kit markdown guard module, phase docs and package pins`.

Advisory size: ~6 files, under 30 turns.

## 7. Commands

Run through `akrogon run-check` from your worktree root:

```
akrogon run-check --name u1-kit-test -- bun test --isolate ./.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts
```

Expect: all 10 tests pass (7 throw cases + 3 pass cases). Paste the `check u1-kit-test: <exit> <path>` line and the bun summary in your report.

## 8. Done-when, evidence and report

All acceptance criteria met; the kit test green; one commit containing only owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
