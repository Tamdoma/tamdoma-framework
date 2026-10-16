# wrangler 4.143.1 recordings (emdash pin)

Recorded Wrangler answers for the pin `dev-cf-workers-deploy/data/wrangler-emdash-version.txt` (4.143.1), captured 2026-10-16 on account tamdoma-primary (capture run: issues/chart/shared-contracts, fork capture-plan). Cases are selected by argv against the declared patterns in `cases.json` plus the case name as scenario selector.

Replay: `.claude/skills/_shared/scripts/recording-replay.ts` (`replayRecording`, or `bun recording-replay.ts --pin <pin-file> [--case <name>] -- <argv>`).

Re-capture: `.claude/skills/_shared/scripts/recording-capture.ts` — `bun --env-file=<framework>/.env recording-capture.ts --pin .claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt --list` prints declared cases and resources; a live run needs `--live --identity <label> --probe-prefix <prefix> --token-env <NAME> --account-env <NAME> --wrangler-bin <path>` replaces a recording only with `--replace`, and `--rediff <capture-dir>` rewrites a stored diff under current normalization with no network. Never imported by tests or CI.
