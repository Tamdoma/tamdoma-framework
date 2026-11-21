# Charting proofs: local-recording-tie-rerecord

Free observations run 2026-11-20 by door seat A (t1xr) on this host, no credential, framework 23039a695 (holds area-facts-tied-to-topic, 9197799f2), bun 1.4.5, Claude Code 2.1.329. No paid session was launched.

## P1 capture CLI accepts the leaf's case

- command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --help`, then `... --case local --from S9`
- result: `--help` exit 0, usage lists case local as seed plus S1 to S7; `--from S9` exit 2 with usage and no consumer built (capture-local.ts:680-689 validates the case and step before any session)
- cleanup: none needed, nothing launched
- limits: launches no `claude -p` session; does not prove this host's permission classifier allows the paid launch, S1's live web research, the writer's or reviewer's choices, or the replays passing on the new recording

## P2 existing replays of local/recording on main

- command: `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/local-area-facts.test.ts ./.claude/hooks/tests/area-facts-allocation.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`
- result: 209 pass, 0 fail, 1772 expect() calls
- cleanup: none needed
- limits: replays the 2026-10-09 recording; passing on the new recording stays criterion 2

## P3 model-facing inputs on main

- read: commits 4e938c367 and 6031fe1b6 (write-content writer brief and location-intro tie rule) and 9197799f2 (write-review-copy website lane tie or remove) are ancestors of HEAD; area-facts-tied-to-topic is `merged` in issues/closed/area-facts-tied
- limits: a read, not a run
