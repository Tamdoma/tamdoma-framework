# Brief: parallel-test-isolation

## What

Three tests stop failing under full parallel `framework:verify` load, and each keeps its guarantee:
- the dev_source liveness case in the dev-render-satellite dilutor pre-pass tests,
- the form-delivery WebSocket-blocked case,
- the satellite network-plan unit.

The two request-counting cases count only requests to the path under test. The network-plan unit runs with a per-test timeout like its peer units.

## Why

Merge verify for competition-read-skill went red three times on an unchanged head, each time on one of these tests and never on the leaf's own code. Each red costs about 30 minutes and blocks ia-skill-revamp and the serp-wireframing chain. The cause is in the tests:
- Stray loopback traffic from parallel processes reaches a reused ephemeral port, and the tests count it as their own.
- One unit has no timeout and falls back to bun's 5 s default.

Facts and logs: issues/chart/verify-flakes/INTAKE.md F1 to F4.

## Done-criteria

1. In the dilutor pre-pass tests, extra requests to any other path on the dilutor loopback server no longer fail "dev_source sends no liveness request". A request to the dilutor path itself still fails it. Shown once with a temporary stray `/` request (green) and a temporary `/challenge` request (red), then removed. Proof: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` green.
2. In the form-delivery tests, requests to other paths on the receiver no longer fail "WebSockets are blocked ... without contacting their server". A handshake to the probe path still fails it. Shown once with a temporary stray `/` request (green) and a temporary probe-path request (red), then removed. Proof: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` green.
3. The satellite network-plan unit's script runs with an explicit per-test timeout of at least 30000 ms, the same as its peer units in `framework:verify:core`. A case slowed by parallel load is no longer cut at 5 s. Proof: `bun run test:satellite-network-plan` green.
