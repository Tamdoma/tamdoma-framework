# Repair brief F2: refusal names the stale selected file

Worktree: `/home/ivan/.akrogon/worktrees/framework/stop-refusal-uf2` (creation commit `ab3c82d487`, dependencies installed).

## 1. Goal

Review finding F2 (read `review-B.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/review-B.md`, section F2): when the reply's `Log:` line selects an existing stale file, the refusal instruction must name that file — today `checkExitObligations` always reports the declared path, so the worker is told to fix a different, possibly already-fresh file, burning cap refusals without clearing the obligation. The two new cases (`c1:`/`c2: a stale reply-selected log…`) in the leaf test files are red on your checkout proving exactly this: the refusal names the declared path where the stale selected file is required.

## 2. Numbered acceptance criteria

1. Both new cases green: the refusal/denial names the stale reply-selected file, and refreshing the named file clears the obligation at both exits.
2. Every other case in both files unchanged: `stop-refusal.test.ts` and `handback-refusal.test.ts` fully green.
3. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/infrastructure/exit-refusal.ts` — `checkExitObligations`, the one file you change
- `.claude/hooks/infrastructure/skill-log-resolution.ts` — the shared resolution chain
- `.claude/hooks/tests/stop-refusal.test.ts` / `handback-refusal.test.ts` — frozen; never edit
- `review-B.md` section F2 in the leaf folder
- ponytail rules: smallest correct diff.

## 4. Change list and needed interfaces

Files you own: `.claude/hooks/infrastructure/exit-refusal.ts` only. Chunks that must land first: none. Shared test resource: none. Creation commit: `ab3c82d487`.

The repair: inside `checkExitObligations`, when resolution selects an existing file and it is stale, `unmetLogPath` is the normalized selected file; when no file exists at all, it stays the normalized declared path. Nothing else changes — delivery gating, shell logic, freshness passes, `refusalReason` all untouched. Verify: refreshing the file the refusal names clears the obligation by the same resolution chain (it does — the reply line selects it again, now fresh).

## 5. Do-not, reasons and exceptions

- Never edit any file under `.claude/hooks/tests/` — the red tests are the acceptance proof. Exception: none.
- Do not touch `skill-completion.ts` (F1's worker), the hooks, or any other infrastructure file. Exception: none.
- No new abstraction, no configurability: this is a three-line repair. Exception: none.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside: WIP commit, then `git reset --soft ab3c82d487` and one final commit. Exception: none.
- Run commands unattended: no prompts, no poll or sleep loops; slow commands once in the foreground with the timeout above expected run. Re-express harness denials inside the same grant; return a mismatch with the denial verbatim when nothing works. Never name an env file path on a command line. Exception: none.
- A mismatch is returned with evidence and the smallest brief correction. Exception: a revised brief from me.

## 6. Ordered steps

1. Make the minimal change in `checkExitObligations`.
2. Run both leaf test files until green, then typecheck.
3. ONE commit on top of `ab3c82d487`, message starting `stop-refusal F2:`.

Advisory size: 1 file, under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name f2-<label> -- <cmd>` from the worktree, citing the printed `check f2-<label>: <exit> <path>` line:

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts ./.claude/hooks/tests/handback-refusal.test.ts` — all green.
- `bun run hooks:typecheck` — clean.

## 8. Done-when, evidence and report

Acceptance: criteria 1–3 with pasted check lines. ONE commit; report the commit id. Report back whole:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
