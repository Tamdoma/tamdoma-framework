# Brief 1: `page-sections` shared module (plan D1, unit W1-U1)

## 1. Goal

Create `.claude/skills/_shared/libraries/page-sections/index.ts` — the single owner of the website-writer section split and the section body predicate (plan decision D1). Two later units import it: `check-writing-pages.ts` `structureIssues` and `check-review-edit.ts`.

## 2. Numbered acceptance criteria

1. `splitSections(text)` returns `{ id: string; body: string }[]` in page order: one entry per line matching the section-start pattern in `_shared/constants/section-markers.json` (`pattern_regex`, today `^<!-- section: ([a-z0-9-]+) -->$`, applied per line), each `body` spanning the lines after the marker up to the next section-start marker or a line that is exactly `<!-- METADATA -->` (from `_shared/constants/metadata-boundary.json` `delimiter`), whichever first.
2. `hasSectionBody(body)` returns `true` when the body holds any content beyond: heading lines (`^#{1,6}\s`), lines that are exactly `---` after trim, blank lines, and all HTML comments including `<!-- /section -->` and multi-line `<!-- ... -->` spans. A heading-only section returns `false`; a section with one prose line returns `true`.
3. The module reads both constants files by absolute path derived from `import.meta.dir` (same pattern `check-review-edit.ts` uses for `CONSTANTS_DIR`), never hard-coding the regex or delimiter text.
4. Exported API is typed: `splitSections(text: string): PageSection[]`, `hasSectionBody(body: string): boolean`, `type PageSection = { id: string; body: string }`. No classes, no state.
5. `bun run hooks:typecheck` is clean for this file.

## 3. Read-first list

- `.claude/skills/_shared/constants/section-markers.json` — pattern and id format.
- `.claude/skills/_shared/constants/metadata-boundary.json` — delimiter field name.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` lines ~30-40 — how `CONSTANTS_DIR` is derived and `pattern_regex` loaded (`import.meta.dir`, `join`).
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` `sectionBody` (~line 320) — the boundary semantics the split must reproduce exactly.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — sibling library folder style (flat `index.ts`, named exports, doc comments on non-obvious lines only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — lazy-senior rules; minimum working diff.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/libraries/page-sections/index.ts` (new file, sole owner).
- Consumers land in the next wave; nothing else is touched here.
- Interfaces consumed: none from other units. Interfaces provided: `PageSection`, `splitSections`, `hasSectionBody`.
- Commits that must land first: none (this is wave 1).
- Shared test resource: none.
- Worktree created at commit `cf1205e34f12894eafa96e0947629a766991bae3` — base for this unit's single returned commit.

## 5. Do-not, reasons and exceptions

- Do not touch `check-writing-pages.ts`, `check-review-edit.ts`, any test, or any other file: later units own them. A missing interface returns a mismatch with evidence, not a scope change; the exception is a revised brief from A.
- Do not add a `package.json`, `index.ts` barrel elsewhere, README, or a unit test file — the leaf's planned tests prove the predicate through the two checkers, and library folders here are imported by path.
- Do not normalize `body`: return it raw so callers can match `# ` headings (hero H1 check) or strip; `hasSectionBody` is the only stripping.
- Never run `git stash` — stashes are shared across worktrees; set work aside as a WIP commit, and before returning `git reset --soft cf1205e34f12894eafa96e0947629a766991bae3` so exactly one commit carries the unit.
- No `pkill`/`killall`/`pgrep|kill` — stop runs only via `akrogon stop-run <run-id>`.
- `<!-- /section -->` end markers must not be treated as section starts and must drop out of `hasSectionBody` as comments — that is why the writer page body does not make a heading-only section look non-blank.
- Multi-line comments: a naive per-line `<!--` strip misses a comment spanning lines; handle a comment-open state or equivalent so `<!-- a\nspanning comment -->` contributes no body.

Restating: own only the new module, reuse the constants files for the pattern and delimiter, return a mismatch instead of widening scope, and keep exactly one commit.

## 6. Ordered steps

1. Create `.claude/skills/_shared/libraries/page-sections/index.ts` implementing `PageSection`, `splitSections`, `hasSectionBody` per criteria 1-4.
2. Run the typecheck command in §7.
3. Commit only that file with a `feat:` or `add:` message in repo style.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun run hooks:typecheck` (from the worktree root; run `bun install --frozen-lockfile --backend=copyfile` once first if `node_modules` is absent).
- Quick self-check allowed: `bun -e 'import {splitSections,hasSectionBody} from "./.claude/skills/_shared/libraries/page-sections/index.ts"; ...'` — optional sanity, not a kept proof.

Keep every command's output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: the module exists, exports the typed API, splits on the constants' pattern with METADATA bounds, and `hasSectionBody` is false for heading-only/comment/`---` bodies and true for a prose line; typecheck is clean; one commit holds the file.

Worker report fill-in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
