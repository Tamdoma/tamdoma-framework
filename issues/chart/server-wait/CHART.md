# Chart: server-wait

## Destination

The framework's local EmDash server start returns only when the server listens and fails loudly when it cannot, so no test or script polls for startup and a broken request fails at once instead of after a 3-minute deadline. Repo: framework. Source: operator note 2026-10-27T15:05Z (A1, A4).

Route: lifecycle

## Forks taken

- [Server ready event](forks/server-ready.md): A's pick `1a 2a 3a 4b`: the launcher awaits `astro dev --background`; every startup wait after it is deleted; one launcher with an optional host; end-offer pages written before start; A4 deferred.

## Open forks

none

## Fog

none

## Off route

- A2 test isolation: held, owned by open chart `../bun-test-isolation/` (door pane wA:pMT, Tamdoma/tamdoma-framework#446).
- A3 known-red intake: akrogon work, filed as Tamdoma/akrogon#121.
- A4 `test:emdash-conversion` as a configured check: deferred until this leaf and `bun-test-isolation` land, one isolated run is measured, and the six per-file base reds are resolved or routed (forks/server-ready.md Q4).
- Running `test/live/*` and `admin-emdash-fleet/test/live-probe.ts`: they deploy remotely; their change here is deletion only.

## Pending steps

none

## Mode record

- mode 2026-10-27T15:05:00Z w8:pNP d99762e2-7b52-4b37-8f95-4f54bef4d6f4: on handed [A1 server wait, A4 emdash suite as a check]; consultants B w8:pX4 (codex), C w8:pX9 (claude claude-fable-5-1 high)
- mode 2026-10-27T15:08:00Z w8:pNP d99762e2-7b52-4b37-8f95-4f54bef4d6f4: changed list: A3 to akrogon as an issue (filed Tamdoma/akrogon#121); others charted in framework
- mode 2026-10-27T15:30:43Z w8:pNP d99762e2-7b52-4b37-8f95-4f54bef4d6f4: off every handed chart handed off

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-27T15:05Z`
- consultant: B w8:pX4 codex, restarted 2026-10-27T15:10Z; C w8:pX9 claude fable 5.1 high, created 2026-10-27T15:10Z with the configured claude harness flags (`--dangerously-skip-permissions`)
- route: lifecycle (direct refused: autopilot)
- handed off: server-wait/launcher-ready (no sources), `akrogon status` valid 2026-10-27
- main step: none
- recorded only: seed Tamdoma/tamdoma-framework#446 matches the symptom but belongs to chart `bun-test-isolation` (shown as conflict, not reassigned)
- friction: none
- usage: [USAGE.md](USAGE.md)
- recorded only: A2 held (another door's open chart `bun-test-isolation` owns it)

Handed off 2026-10-27
