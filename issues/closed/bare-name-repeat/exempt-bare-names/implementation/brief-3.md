# Brief U3 — rule doc line for bare business names

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/exempt-bare-names-u3`
Created at commit: `8734387aae32381a7a94b72a517c5eb06bd40493` (leaf HEAD; no chunks must land first, wave 1 of 1, no shared test resource, no consumed worker output)
Paths this unit owns: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` only

## 1. Goal

Implement plan decision D5: `cross-site-copy-rule.md` § Exempt matches gains one bullet naming a text unit that is only a recorded business name.

## 2. Numbered acceptance criteria

1. The `## Exempt matches` section of the rule file carries exactly one new bullet, verbatim:
   `- A text unit (table cell, sentence or bullet lead-in) that is only a recorded business name — the client name or a dossier provider name — is never a repeat on any page kind.`
2. `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` passes (it injects every exemption bullet into the writer context and forbids restating bullets in `subroutines/phases/verify.md` — both are self-consistent for a bullet addition, but the run is the proof).
3. No other line of the file changes; no other file changes. You write and edit no test file.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — the file; place the bullet inside `## Exempt matches` (before or after the existing bullets; do not place it under `## Rule` or `## Marking`).
- The ponytail rules at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, one added line, one commit. The bullet text is fixed verbatim above — do not reword it: the plan locked it and the review reads it against criterion 5.

## 5. Do-not, reasons and exceptions

- Do not edit any other file or reword any existing line — return a mismatch with evidence instead; the exception is a revised brief authorizing it.
- Do not restate the rule or the exemption anywhere else (`verify.md`, `quickref.md`, SKILL.md) — the file is the single source and the propagation test forbids restatement.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 8734387aae32381a7a94b72a517c5eb06bd40493` and make the unit's one returned commit.
- Restated: one verbatim line in one file, nothing else — scope discipline keeps the review readable; the only exception is a revised brief from the plan author.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
2. Add the bullet.
3. Run the test command — green.
4. Commit with message `docs(copy-rule): exempt a text unit that is only a recorded business name` (or equivalent), no Test-Change trailer needed.
5. Reread section 8 and fill the report.

Advisory size: 1 file, under 5 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`

Keep output through `akrogon run-check --name u3-rule-doc -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run nothing else.

## 8. Done-when, evidence and report

Done when the bullet is in place verbatim, the test is green, and the diff is one added line in one file. Paste the command result with its `check <label>: <exit> <path>` citation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
