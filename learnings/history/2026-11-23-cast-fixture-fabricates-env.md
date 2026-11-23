# A cast fixture can carry a state the builder never produces

Date: 2026-11-23
Case: seed-test-caller-env implement (#851)

## Evidence

`backlink-capture-seeds.test.ts` built a `ReplayConsumer` literal with `env: {}` and cast it `as ReplayConsumer`. `createReplayConsumer` never returns that state: it copies `process.env`, strips four keys, and keeps `PATH`. Downstream, `seedTechPack` spawns `bun` under `scriptEnv(consumer)`, which is `consumer.env` plus `BUN_OPTIONS` — so the test's env, not the caller's, decides whether `bun` resolves. On a host with `bun` outside every default search folder (`Tamdoma/tamdoma-framework#851`) the spawn got no `PATH`, failed to launch, and surfaced one hop later as `TypeError: undefined is not an object (evaluating 'build.stderr.trim')` at `capture-audit.ts`. The test passed on every host where `bun` sits in a default folder, so the fabricated state stayed hidden until that machine.

Report: `Tamdoma/tamdoma-framework#851`. Red proof: the leaf's P-851-head-2 run (`bwrap` masking `/usr/bin/bun`, bun only in a scratch dir on `PATH`) failed 0 pass / 1 fail on the base and passed 1 pass / 0 fail after `env: { ...process.env }`.

## Learning

A hand-built object cast to a producer's interface can carry states the producer never emits, and the cast silences the check that would say so. When the downstream consumer reads those fields as real (here the spawn env), the fixture tests a state no caller can reach and misses the state every caller reaches. Build fixtures through the real builder, or copy the builder's construction — here `env: { ...process.env }`, what `createReplayConsumer` produces — so the tested state is a reachable one.
