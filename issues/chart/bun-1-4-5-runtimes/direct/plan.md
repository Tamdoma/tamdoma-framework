# Direct plan: bun-1-4-5-runtimes

1. In the worktree on Bun 1.4.5, run `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`. Any `expectation mismatch` stops the attempt and is reported as renderer drift.
2. Keep only the runtimes.json appends the script writes. No hand edits.
3. Rerun the script: it must exit 0 with no further change.
4. Run `bun run test:satellite-fixture-network`: it must exit 0.
5. Commit, B review, land per direct-route.md.
