# 2026-10-01: forwards for legacy entrypoints must be tested with the real legacy call

## Case

Consumer Stopsol crossed from the legacy fetchmerge updater to the snapshot updater (Tamdoma/tamdoma-framework#107). The legacy skill called the connector with two SHAs. The forward passed both to a runner that accepts one positional and exited "Too many positionals". The crossover halted before its merge completed, so the new updater then saw an old tree and printed 614 unmatched-overlap lines (307 refusals on two streams).

## Evidence

- Forward: `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts:8-10` passes argv through. Runner: `run-factory-update.ts` parseArgs rejects a second positional.
- The transition fixture calls the forward with zero arguments (`.claude/skills/admin-factory-update/test/transition-five.fixtures.ts:125,136-138`).
- Throwaway-clone probes 2026-10-01 (issues/chart/legacy-update-adoption/slots/first-adoption-A.md P1-P7): the paused-merge consumer reproduced the crash; committing that merge then running the updater adopted with zero refusals. A corporate-site legacy wrapper also calls the removed `run-delta-scan.ts`.

## Learning

When a script that older consumer skills call is replaced or removed, test the forward with the exact argument shape and repo state each shipped skill version produces. A zero-argument smoke call does not prove a legacy route.
