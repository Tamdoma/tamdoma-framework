# Rebuttal C: effort-guard-false-blocks

Disagreements only. Everything else in map-merged stands.

1. Root cause, measurement wording (merged line 10). The comparison is inverted. What I measured: while the tool ran, the transcript file's mtime (14:50:01Z) was earlier than the assistant entry's own `timestamp` (14:50:47Z), and the entry was absent. After return the entry was present. The point is that `timestamp` is message time, not write time, so an entry can be "older" than the block that failed to find it. Source: this session's transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon/0de76d06-….jsonl`, nonce `NONCE_7f3a9c_ZQ`, host 2.1.280.

2. Sync fork, "the 5 s wait still ends in unverified" (merged line 12). Not verified. The wait on the early-stop drain landed in 9381facec on 2026-09-26T22:20+02:00, after #85 was filed (2026-09-26T15:18Z), so the reporter's runs never had it. Whether the wait fixes item 1 is untested. My reading stays: it is expected to fail for the same reason as #67 (child transcript lags past the hook), but that is inference, not evidence. Keep the Q2 fix independent of the wait.

3. Q2, (B) "a confirmed mismatch affects only its own result" (merged line 34). Out of scope. The intake is false blocks. A confirmed mismatch blocking new spawns is the taken decision N2-A/N3-A (`issues/open/opus-effort-tiers/effort-dispatch-guard/design.md:91-92`) and none of #67, #71 or #85 reports a false block from a real mismatch. Changing it widens the chart; it needs its own operator decision, not a rider on Q2.

4. `logs/dev/` "handoff source gets fixed where it is found" (merged line 42). There is nothing to find on origin/main: `git grep logs/dev/` over `.claude/skills`, `.claude/workflow` and the README returns no hit. The producer is the consumer-side handoff author. Off route here, as (A) says, with no action left in this chart.
