# Brief 1: U1 checker G1

## 1. Goal

Implement plan D1 (G1) in `.claude/skills/test-verify/scripts/check-writing-pages.ts`: the hero H1 is checked against `inputs.seo.h1` when the spec's first section id matches `^hero(-|$)`.

## 2. Numbered acceptance criteria

1. `readSpec` also returns `h1: string | null`: `inputs.seo.h1` when it is a string, else `null`. It never throws for h1 (missing `seo`, missing `h1`, a number: all `null`).
2. `structureIssues(source, route, sections, h1)` gives exactly one `structure('<detail>')` finding when `sections[0]` matches `/^hero(-|$)/`, that id has a marker on the page, and either `h1 === null` or the first `^# (.+)$` line in that section's body, trimmed, is not `=== h1` (verbatim, no case folding). No `# ` line also counts as differing. Detail names the hero id and either `inputs.seo.h1 is missing` or the found and expected H1.
3. The old line `...(markers.includes('hero') && !/^# \S/m.test(bodies.get('hero') ?? '') ? [structure('hero section has no # H1')] : [])` is replaced, not kept beside the new check.
4. A spec whose first section is not a hero gets no H1 check. A missing hero marker stays only the existing `section-missing` finding.
5. The planned tests pass: `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` (58 tests). They are committed already and are red today on 9 cases.

## 3. Read-first list

- `.claude/skills/test-verify/scripts/check-writing-pages.ts`: `UnitSpecYaml` type (line ~46), `WritingSpec` type, `manifestFindings` call at ~124, `structureIssues` ~266, `readSpec` ~316.
- `.claude/hooks/tests/check-writing-pages.test.ts` describe `hero H1 against inputs.seo.h1` and the CLI test.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Extend `UnitSpecYaml.inputs` with `seo?: { h1?: unknown }` (or the narrowest typed shape that compiles), `WritingSpec` with `h1: string | null`, pass `spec.h1` into `structureIssues`.
- Prerequisites: the test commit (on the lane). Owns only `check-writing-pages.ts`. No shared test resource.
- Worktree created at: 710c1323ff394ca286a4f705a4e010ea9bd00973.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture: tests are locked after planning. A planned test that is wrong or stays red with correct code is a mismatch returned to A with evidence.
- Do not throw for a missing or non-string h1: one legacy spec would stop findings for every page (design rejected that).
- Do not touch other checks in the file: scope is G1 only.
- Never run any `git stash` subcommand: all worktrees share one stash. To set work aside, make a WIP commit, and before returning `git reset --soft <creation commit>` and make one unit commit.
- Reasons and exceptions restated: tests locked (exception: none for workers, return a mismatch); never-throw is locked by criterion 4; scope locked by the plan (exception: a revised brief from A); stash shared across worktrees (no exception).

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the checker (criteria 1-4).
3. Run the commands in section 7 until green. Run `bun run hooks:typecheck` too.
4. Commit once: `fix(check-writing-pages): compare the hero H1 with inputs.seo.h1 [G1]`. No co-author line.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-check-writing-pages -- bun test ./.claude/hooks/tests/check-writing-pages.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Both commands exit 0; cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
