# Sub-brief 1 — media-identity U1: missing reviewed bytes fail by name at assign

Worktree: `/home/ivan/.akrogon/worktrees/framework/media-identity-u1`

## 1. Goal

Plan D3: a nonempty reviewed CUSTOM fill whose bytes are missing throws
`SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<media_path>` at
`assignImageSlots` instead of silently dropping the slot (Tamdoma/tamdoma-framework#286).

## 2. Numbered acceptance criteria

1. In `.claude/skills/_shared/scripts/image-slot-assignment.ts`, inside the reviewed CUSTOM-fill branch only (the block guarded by `decl.fill !== null && doc.templateType === null` in `assignImageSlots`), `bytes === null` throws `new Error('SITE_MEDIA_DERIVATIVE_MISSING:' + page + ':' + sectionId + ':' + decl.slot + ':' + decl.fill)` — in-scope variables `page`, `sectionId`, `decl`. No other branch changes.
2. Template placeholder fills, template unfilled slots, and custom unfilled slots keep their exact current behavior (pool pick / suggestion_only / missing / empty_pool / shared_identity paths untouched).
3. The planned test `a nonempty reviewed CUSTOM fill with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name` in `.claude/hooks/tests/image-slot-assignment.test.ts` goes green; every other test in that file stays green (none of your edits change tests).

## 3. Read-first list

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `resolveMediaBytes` (~:218), the reviewed CUSTOM fill branch (~:326-345), template inertness (~:294).
- `.claude/hooks/tests/image-slot-assignment.test.ts` — existing fixtures and the two new media-identity cases.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/image-slot-assignment.ts` only.
Change: replace `if (bytes === null) continue;` with the throw. Optionally one adjacent comment clause on the existing comment naming the named failure — keep it inside the diff minimum.
Must land first: none. Shared test resource: none.
Interface stays: `assignImageSlots(input: AssignInput): AssignmentManifest` — now throws instead of skipping.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A red or wrong planned test is a mismatch returned to A — the exception is a revised brief from A.
- Do not touch `checkImageSlots`, `checkComposition`, `checkWired` or the template paths — criterion 4 requires preserved behavior; the exception is none.
- Do not add error types, retries, logging or new exports — KISS; the exception is none.
- Do not commit test files or anything outside the owned path; the exception is none.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>` if a run must stop.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree once.
2. Confirm the red baseline: `akrogon run-check --name 'u1-red' -- bun test --test-name-pattern 'missing bytes' ./.claude/hooks/tests/image-slot-assignment.test.ts` — expect fail, silent drop.
3. Apply the change in `image-slot-assignment.ts`.
4. Run `akrogon run-check --name 'u1-green' -- bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` — expect all pass.
5. Commit `.claude/skills/_shared/scripts/image-slot-assignment.ts` with a `fix(image-slot-assignment):` subject; no `Test-Change:` trailer (no test file changed).

Advisory: 1 file, under 8 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted: `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` (through `akrogon run-check` as above)

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the commit is on the worktree's detached HEAD. Report the commit ID and paste the `check u1-green: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
