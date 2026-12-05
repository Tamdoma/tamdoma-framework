# Repair brief F1: reply-first resolution through stop completion

Worktree: `/home/ivan/.akrogon/worktrees/framework/stop-refusal-uf1` (creation commit `ab3c82d487`, dependencies installed).

## 1. Goal

Review finding F1 (read `review-B.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/review-B.md`, section F1): the exit refusal resolves a handoff worker's log reply-first, but actual completion in `posttool/skill-completion.ts` line ~280 resolves handoff logs from `ctx.toolOutput`, which fork completions never carry — so a worker escaping refusal through a fresh reply-selected log still completes blocked NO_LOG. The strengthened test in `stop-refusal.test.ts` (`c1: a reply whose Log: line names a fresh file…`) is red on your checkout proving exactly this (`completion_outcome` is `blocked` where `passed` is required).

## 2. Numbered acceptance criteria

1. The red test `c1: a reply whose Log: line names a fresh file completes without refusal though the declared path is absent` turns green: after the completing stop, the dispatch's `completion_outcome` is `passed`.
2. No other test in `stop-refusal.test.ts` or `handback-refusal.test.ts` changes state: both files fully green.
3. No regression in the completion-path suites: `subagent-stop-completion.test.ts`, `subagent-stop-handler.test.ts`, `fork-terminal-stop.test.ts`, `batch-scratch-completion.test.ts`, `completion-result-notice.test.ts` all green.
4. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` lines 213–300 (`toolOutput`/`evidence` derivation and the resolution call), everything `evidence` and `toolOutput` feed downstream — trace before editing
- `.claude/hooks/posttool/subagentstop-skill.ts` (what the stop path passes: `terminalEvidence`, never `toolOutput`)
- `.claude/hooks/posttool/posttool-skill.ts` (the sync path passes `toolOutput`; fork paths pass `terminalEvidence`)
- `.claude/hooks/tests/stop-refusal.test.ts` — frozen; never edit
- `review-B.md` section F1 in the leaf folder
- ponytail rules: smallest correct diff.

## 4. Change list and needed interfaces

Files you own: `.claude/hooks/posttool/skill-completion.ts` only. Chunks that must land first: none (creation commit carries the red tests). Shared test resource: none. Creation commit: `ab3c82d487`.

The intended repair shape (verify against the consumers before committing to it): at the resolution call, handoff completions must resolve from the same reply text the refusal reads — `evidence` — exactly as positional already does, so the line collapses to `resolveSkillLogPath(handoff, evidence)`. Check every downstream consumer of `toolOutput` and `evidence` first: HALT analysis, residue, verification gates. If `evidence` differs from `toolOutput` on the sync path only in precedence, confirm no sync-path regression in the completion suites. If you find a consumer that must keep `toolOutput` for handoff, return a mismatch with the evidence rather than widening scope.

## 5. Do-not, reasons and exceptions

- Never edit any file under `.claude/hooks/tests/` — the red tests are the acceptance proof. Exception: none.
- Do not touch `exit-refusal.ts`, `subagentstop-skill.ts`, `pretool-handback.ts` — F2's worker owns the first, the others are not this defect. Exception: none.
- Do not change HALT/status/residue handling or the handed-back exclusion. Exception: none.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside: WIP commit, then `git reset --soft ab3c82d487` and one final commit. Exception: none.
- Run commands unattended: no prompts, no poll or sleep loops; slow commands once in the foreground with the timeout above expected run. Re-express harness denials inside the same grant; return a mismatch with the denial verbatim when nothing works. Never name an env file path on a command line. Exception: none.
- A mismatch is returned with evidence and the smallest brief correction. Exception: a revised brief from me.

## 6. Ordered steps

1. Read the resolution consumers end to end; confirm or challenge the repair shape.
2. Make the minimal change.
3. Run both leaf test files until green, then the regression list, then typecheck.
4. ONE commit on top of `ab3c82d487`, message starting `stop-refusal F1:`.

Advisory size: 1 file, under 20 turns.

## 7. Commands

Run each through `akrogon run-check --name f1-<label> -- <cmd>` from the worktree, citing the printed `check f1-<label>: <exit> <path>` line:

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts ./.claude/hooks/tests/handback-refusal.test.ts` — all green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/subagent-stop-handler.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` — green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/batch-scratch-completion.test.ts ./.claude/hooks/tests/completion-result-notice.test.ts` — green.
- `bun run hooks:typecheck` — clean.

## 8. Done-when, evidence and report

Acceptance: criteria 1–4 with pasted check lines. ONE commit; report the commit id. Report back whole:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
