# Brief: seed-test-caller-env

## What

In `.claude/hooks/tests/backlink-capture-seeds.test.ts`, the hand-built consumer's `env: {}` becomes `env: { ...process.env } as Record<string, string>`, the env a real replay consumer carries. No spawn changes.

## Why

#851: the test fails on a machine where bun is not in a default system folder. Its consumer is cast `as ReplayConsumer` with an empty env, a state `createReplayConsumer` never builds (it copies `process.env` and strips four keys, `PATH` kept). `seedTechPack` spawns `bun` by name under that env, finds none and throws `TypeError ... build.stderr.trim`. Every later hop spawns `bun` by name too, so fixing the one illegal state removes the whole class.

## Done-criteria

1. The test passes with bun only in a folder outside every default search path and that folder on `PATH` (the #851 reproduction), and fails on the base. Proof, in the leaf report: `bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun env PATH=<scratch>/bin:/usr/bin:/bin <scratch>/bin/bun test ./.claude/hooks/tests/backlink-capture-seeds.test.ts` from the leaf worktree, bun copied only into `<scratch>/bin`: 1 pass after the change, 0 pass 1 fail on the base.
