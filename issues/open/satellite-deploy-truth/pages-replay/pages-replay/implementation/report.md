# Implement report — pages-replay (slot A)

Serial-solo: every plan wave holds one unit, so A implemented U1 → U2 → U3 with no workers.

## Commits

- `e4b129ca1` — U1 + U2 + U3: `test/_helpers/wrangler-replay.ts` (new `answerWrangler` dispatcher), generated-bin rewire + `OfflineControls.wrangler_answers` in `offline-cloudflare/index.ts`, `wrangler-shim.mjs` reduced to a thin stateless caller, `site-fixture.ts` replay-case wrappers, `readActiveDeployment` 10007 fix in `deploy-core.ts`.
- `177a03434` — `missing` re-declared as a `function` so `tsc` treats it as never-returning (strict narrowing fix; no behavior change).

`plan.md` gained dated implementation notes: exact-argv-shape dispatch (probe argv must match the production pattern) and `${VAR:-default}` for `WRANGLER_REPLAY_CASE`.

## Criterion proof

| Criterion | Proof |
|---|---|
| 1 every production argv replays a recording | `wrangler-replay.test.ts` 21/21 green (check-ts-fix-recheck) |
| 2 no argv without a production caller | recording-missing tests green both binaries, incl. `d1` |
| 3 pending first deploy reconciles through 10007 | new reconcile test green; non-10007 failure still halts |
| 4 replayed statuses are world-owned | status/view substitutions asserted in new tests + self-test tag round-trip |
| 5 faults derive in-test | `wrangler_answers` overrides, env faults, token probe tests green |
| 6 AC8 runner unchanged | `check-sat-update-replay` 17/17 green; no fixture edits |
| 7 no invented answers | recorded-literal + override-purity tests green |

## Checks (all through akrogon run-check)

- `check-full-suite`: 140 pass / 0 fail / 1 skip (real-Cloudflare smoke) across 11 files
- `check-u1u2-rest`, `check-u3-reconcile`, `check-ts-fix-recheck`: green
- `check-sat-update-replay` (fixture suite): 17/17 green
- `check-sat-replay-run`: FAILED at stage `first-build` — session-trace precondition: the replay's claude session made a Skill call without a dispatch receipt. Unrelated to this leaf (no wrangler stage reached; nothing in the diff touches session tracing); environment-bound, recorded for visibility.
- `bun run hooks:typecheck`: clean after 177a03434

## check.fix (2026-10-18)

Input: `Handed to A` from B's check.repair — B F2 only. B repaired F1 (world mutation keyed on the emitted exit code) on `30013be61`; the leaf was then rebased onto current `origin/main` `8ce4ac0ff` (prior base `dc1c6286a`, prior head `9c7ba5f19`, rebased head `a1c94cc66`).

- F2 repair commit `4004b5d2b` — `self-test.test.ts` kill probe: parses the emitted `Worker Version ID:` with the production `\S+` pattern (world ids are `ver-N`), sends the full production `versions deploy` argv with `--message`, and asserts the `versions deploy` call reached the stub via `calls.jsonl` so an unrelated helper crash can no longer pass the kill proof. `Test-Change:` cites review-B F2.
- Proof on repaired head: `check f2-kill: 0` (self-test 6/6, real kill observed), `check fix-suite: 0` (141 pass / 0 fail / 1 skip), `check fix-sat-fixtures: 0` (17/17), `akrogon verify` leaf `4004b5d2b` green.

## Deliberate gaps

- `run-satellite-update-replay.ts` end-to-end proof is environment-blocked (above); the committed fixture suite is the green AC8 evidence.
- `versions deploy` substitutes the recorded prior-id slot with the world prior id, falling back to the recorded literal only when a worker has zero deployments — an edge no test exercises.
