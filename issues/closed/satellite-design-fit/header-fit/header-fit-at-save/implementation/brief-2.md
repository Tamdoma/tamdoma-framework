# Brief 2 — header-fit-at-save U2: SITE_PACKAGE_HEADER_FIT rules line

Worktree: `/home/ivan/.akrogon/worktrees/framework/header-fit-at-save-u2` (detached HEAD, creation commit `7227dadc81`).
Install dependencies there first: `bun install --frozen-lockfile --backend=copyfile`.

## 1. Goal

Plan decision D7: `SITE_PACKAGE_RULES` gains exactly one `SITE_PACKAGE_HEADER_FIT` line so the designer reads what the save check enforces.

## 2. Acceptance criteria

1. `sitePackageRules()` in `.claude/skills/_shared/libraries/site-design.ts` returns one new line starting `SITE_PACKAGE_HEADER_FIT:` — placed after the `SITE_PACKAGE_HEADER:` line (it is the same rule family) or wherever the list reads naturally.
2. The line says: the save check measures the prepared preview's home header at the rendered review's widths (360, 390, 1024, 1440) and refuses a clipped or overflowing phone header and a wrapped, broken-label or overflowing desktop header; `SATELLITE_REVIEW_CAPTURE_STUB=1` skips the measure for suite runs that have no browser. Keep it one line, same register as the other rules.
3. Exactly one `SITE_PACKAGE_HEADER_FIT` occurrence in `SITE_PACKAGE_RULES`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.ts` — `sitePackageRules()` ~line 167 inside the `// --- site-package-rules begin ---`/`end ---` markers; add the literal inside that marked region (a sweep test scans literals only outside it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns: `.claude/skills/_shared/libraries/site-design.ts` (the `sitePackageRules` array only). Chunks that must land first: none. Shared test resource: none. Consumed output: none. Commit created at: `7227dadc81`.

One-element addition to the rules array. No signature changes, no other edits in the file.

## 5. Do-not

- Do not touch validators, `validateSitePackage`, or any other line of the file.
- Do not add the literal outside the marked region.
- Do not write or edit tests. Existing rules-context tests (`design-instructions.test.ts`, `site-package-rules-context.test.ts`) must stay green; a red one is a mismatch to return.
- Never run `git stash`; WIP-commit then `git reset --soft 7227dadc81` and make one commit before returning.
- A conflicting requirement returns as a mismatch with evidence.

## 6. Ordered steps

Advisory: 1 file, under 8 turns.

1. Add the `SITE_PACKAGE_HEADER_FIT` line to the rules array.
2. Run the commands in section 7.

## 7. Commands

From the worktree, via `akrogon run-check --name <label> -- <cmd>`:

- `bun test --timeout=30000 ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`

## 8. Done-when, evidence, report

Both test files green; one commit `feat(header-fit-at-save): SITE_PACKAGE_HEADER_FIT rule line in package rules` (no `Test-Change:` trailer needed — no existing test file touched). Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
