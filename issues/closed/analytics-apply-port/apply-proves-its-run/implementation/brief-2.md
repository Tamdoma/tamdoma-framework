# Sub-brief 2: delete the prose-only desired-state rule and its paid runner

Worktree: /home/ivan/.akrogon/worktrees/framework/apply-proves-its-run-u2
Creation commit: fba993dc9c (leaf HEAD at wave-1 launch)
Unit owns:
- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md` (edits)
- `.claude/workflow/scripts/run-execute-branch-live.ts` (delete)
- `.claude/workflow/scripts/fixtures/execute-branch/` (delete whole dir: `apply/receipt.json`, `apply/session.jsonl`, `declined/receipt.json`, `declined/session.jsonl`)
Shared test resource: none. Prerequisites: none (wave 1).

## 1. Goal

Implement plan decisions D3 and D4 (leaf apply-proves-its-run). The prose-only `DESIRED_STATE_MISMATCH`/`DESIRED_STATE_UNREADABLE` guard is deleted because `declined-import.md` Step 4 rebuilds `gtm-desired-state.json` from the branch measurement ID and `google-targets.ts` `resolveTargets` halts `STREAM_NOT_FOUND` on a wrong one. The paid-session runner and its two recordings proved only that deleted rule and are deleted with it.

## 2. Acceptance criteria

1. In `execute-run.md`, removed and nowhere else in the file: the whole `#### Step 3a: Desired-State Guard (before any credential, token, or API step)` block (including its fenced code and the prose paragraph under it, through the line before `#### Step 3b`), the two Error-table rows `DESIRED_STATE_UNREADABLE` and `DESIRED_STATE_MISMATCH`, and the two Validation checklist rows `Desired-state guard runs before any credential, token, or API step` and `Mismatch HALTs `DESIRED_STATE_MISMATCH` naming both measurement IDs`.
2. Steps `3b` and `3c` keep their current labels (lettering has no live consumer); no other text changes.
3. `.claude/workflow/scripts/run-execute-branch-live.ts` deleted; `.claude/workflow/scripts/fixtures/execute-branch/` absent.
4. After the edit: `grep -rn "DESIRED_STATE_MISMATCH\|DESIRED_STATE_UNREADABLE\|run-execute-branch-live" .claude/` outside `*.jsonl` returns nothing.

## 3. Read-first

- `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md` — Step 3a (~line 111), Error table (~line 207), Validation (~line 218).
- `.claude/workflow/scripts/run-execute-branch-live.ts` and the fixtures dir (to delete).
- `ponytail.md` in this skill folder (read it).

## 4. Change list

Delete the named regions with `git rm` for the file and directory; edit `execute-run.md`. When Step 3a's prose paragraph ("This is the first step of the arm...") goes, nothing else references it; do not renumber Step 3b/3c.

## 5. Do-not, reasons and exceptions

- Do not touch `declined-import.md`, `google-targets.ts`, the apply script, or any other file — owned paths only.
- Do not edit any test file; if a check fails because of your diff, report the output as a mismatch, never fix the check.
- Do not run `git stash`; set work aside only via a WIP commit plus `git reset --soft fba993dc9c` before the final commit.
- Do not stop processes by command-line pattern; `akrogon stop-run <run-id>` only.
- A conflicting requirement is a mismatch with evidence. Exception: revised brief from A.

Restated: owned paths only, no test edits, mismatches come back with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed for lint/typecheck).
2. Edit `execute-run.md` (criteria 1–2).
3. `git rm .claude/workflow/scripts/run-execute-branch-live.ts` and `git rm -r .claude/workflow/scripts/fixtures/execute-branch`.
4. Run the grep (criterion 4) — must print nothing outside `.jsonl`.
5. Commit ONE commit. Because `git rm` removes files under `fixtures/`, the commit needs `Test-Change:` trailers — one line per removed fixture path, in the final trailer block:

```
Test-Change: .claude/workflow/scripts/fixtures/execute-branch/apply/receipt.json deleted: fixture of the removed paid runner for the deleted DESIRED_STATE_MISMATCH prose rule
Test-Change: .claude/workflow/scripts/fixtures/execute-branch/apply/session.jsonl deleted: fixture of the removed paid runner for the deleted DESIRED_STATE_MISMATCH prose rule
Test-Change: .claude/workflow/scripts/fixtures/execute-branch/declined/receipt.json deleted: fixture of the removed paid runner for the deleted DESIRED_STATE_MISMATCH prose rule
Test-Change: .claude/workflow/scripts/fixtures/execute-branch/declined/session.jsonl deleted: fixture of the removed paid runner for the deleted DESIRED_STATE_MISMATCH prose rule
```

Advisory size: 1 edited file + 5 removals, under 8 turns.

## 7. Commands

- `grep -rn "DESIRED_STATE_MISMATCH\|DESIRED_STATE_UNREADABLE\|run-execute-branch-live" .claude/ | grep -v '\.jsonl'` → must be empty
- `test ! -d .claude/workflow/scripts/fixtures/execute-branch` → exit 0
- Optional self-check: `bun run hooks:typecheck` (covers `.claude/workflow/**/*.ts`; the deleted file leaves no references)
- Keep output through `akrogon run-check --name u2-deletion -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

One commit on the detached HEAD touching only the owned paths, with the four `Test-Change:` trailers. Report the commit hash and the fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
