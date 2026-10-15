# Repair timing proof

Head: `33d6a1932`, run `97ce9e94-a074-4f25-9b30-9b37f02ae87b`.

Command:

```sh
akrogon run-check --name repair-timing -- bun run -- bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/hook-replays/implementation/repair-junit.xml ./.claude/hooks/tests
```

Exit 0, 3715 pass, 0 fail, 263 files, 28.10s wall. 1-minute load before 4.1665, after 7.9043. Owned sum (including all three new suites): **29.926600391s**, cap 40s, brief baseline 104s.

| File | Seconds |
|---|---|
| `.claude/hooks/tests/apply-change-proof.test.ts` | 0.13318862 |
| `.claude/hooks/tests/capture-failure-layouts.test.ts` | 0.051972123 |
| `.claude/hooks/tests/capture-failure-mode.test.ts` | 11.273047997 |
| `.claude/hooks/tests/check-satellite-live-replay.test.ts` | 1.01208137 |
| `.claude/hooks/tests/client-voice-spine.test.ts` | 3.238906415 |
| `.claude/hooks/tests/composition-spine.test.ts` | 0.717126791 |
| `.claude/hooks/tests/docs-identity-proof.test.ts` | 0.006573216 |
| `.claude/hooks/tests/extract-worker-reads-proof.test.ts` | 0.045098 |
| `.claude/hooks/tests/gate-receipts-live-replay.test.ts` | 0.731523179 |
| `.claude/hooks/tests/gate-route-binding-replay.test.ts` | 0.005858719 |
| `.claude/hooks/tests/media-intake-spine.test.ts` | 2.516469705 |
| `.claude/hooks/tests/phase-advance-decisions.test.ts` | 0.161698498 |
| `.claude/hooks/tests/phase-advance-replays.test.ts` | 6.953088472 |
| `.claude/hooks/tests/session-lease-replay.test.ts` | 0.833630003 |
| `.claude/hooks/tests/subagent-stop-completion.test.ts` | 1.469556725 |
| `.claude/hooks/tests/subagent-stop-handler.test.ts` | 0.272355872 |
| `.claude/hooks/tests/writer-proof.test.ts` | 0.504424686 |
