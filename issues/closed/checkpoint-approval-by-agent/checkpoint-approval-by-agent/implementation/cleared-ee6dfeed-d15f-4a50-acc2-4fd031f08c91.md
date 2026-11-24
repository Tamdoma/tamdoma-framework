# Cleared abandoned capture: run-check u4-files-2

Run `u4-files-2` (bun test across 10 owned test files) hit my 120s shell timeout mid-run; the process was killed by the shell, leaving the capture pair. No stray `bun test`/`run-check` processes remain (verified via `ps`), and the lane worktree is clean (`git status` empty).

Discovery: the pair shows 251 passing lines across manual-gate-entry, phase-advance-decisions, phase-advance-replays, validate-photo-intake, validate-video-intake, progression-field-write and promotion-recheck before the kill; zero `(fail)` lines.

Cleanup: the full 10-file command was re-run (`check-u4-files-2-1795363417501-2359680.log`, 320 pass / 4 fail — all four failures were `beforeEach`/hook timeouts in `step-commit-*` under load-average ~60–80 from concurrent lanes). Both step-commit files were then re-run serially: `check-step-commit-baseline-iso` 15 pass / 0 fail, `check-step-commit-retry-iso` 13 pass / 0 fail. Absence read: every file in the killed command is covered green by the rerun or the serial retries.
