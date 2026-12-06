# seat-full-verify: slot B (read only, no runs)

## Q1: pick (a), with a different akrogon seed
- (a) is right as the rule. akrogon's implement skill already says it ("the full check set runs only through `akrogon verify`", implement-issue/SKILL.md:25). Both breaches came from brief criteria that ask for a full before/after run, so the fix belongs in the charts.
- The seed as written cannot be built. `run-check` matches three exact argv forms (akrogon src/run-check.ts:278-286). Two other spellings passed today: `sh -c 'exec bun run framework:verify'` (verify-area-lanes plan.md:90) and the expanded stage command `bun …run-with-root-state-guard.ts -- -- bun …run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core` (rejects-swap-landed report.md:82). `bun run framework:verify:core` alone is a third. No argv list closes this.
- Right owner, better ask, two exact changes in akrogon:
  - S1. `runSlice` honours `AKROGON_RUN_SLICE` from any caller (src/scope.ts:18-24, used at src/run-check.ts:435). That let a seat put its run in `akrogon-land.slice` at the land's weight. Seed: `run-check` refuses that variable from a seat. Then any seat run, whatever its spelling, stays in its leaf slice under the land.
  - S2. plan-issue/SKILL.md has no full-check-set line. Seed: copy the implement-issue line there, so a plan decision like D5 or D10 is refused at planning.
- Rejected: (b) needs a new lock and still doubles full runs. (c) is what broke.

## Q2: open leaves that ask for a full run, and the (a) reading
- L1. `verify-area-lanes` (check.fix): brief.md:15; plan.md:68-99 D5, :293-313. Already read this way by lanes-timing Taken Q1. D5's command is void; the seat runs only the changed serial script.
- L2. `rejects-swap-rest` (plan.synthesis): brief.md:16 ("from one full `framework:verify` before and after"). Reads: before is the last land before its first swap, after is its own land log, `verify-stage` lines, door step. It needs the note before planning, or it copies landed's D10.
- L3. `rejects-swap-landed` (merge): brief.md:16; plan.md:23 D10, :57. The run is already done (report.md:55, core 880.3 s). The record stands; nothing left to read.
- L4. `verify-area-collapse` (plan.synthesis): brief.md:37 ("from one full run, that every root executed at least one non-skipped case"). Reads: the leaf's own land log is that run, read by the door; before merge the seat runs each new root script alone. design.md:168 already makes merge wall time a door step.
- No full run asked: `verify-lane-ledger` (brief.md:55 "never from extra full verifies"); `emdash-shared-setup` (brief.md:28, the affected files' own `bun test`); the trim-area leaves and `hook-guard-trim-area` (brief.md:17, named reader runs); `slow-case-cut-*` (they read the land log).

## Wrong facts
- W1. Fork :5 blames only `verify-area-lanes`. `rejects-swap-landed`'s seat ran a full verify at 14:43Z, plus one discarded run (report.md:82), minutes before the lanes run (plan.md:309, "~14:47 UTC"). Its cheap retry was killed at 14:53Z, exit 137 (report.md:84).
- W2. Fork :5 "The door stopped that run": plan.md:309-310 says the watch stopped it, at load over 130.
- W3. Fork :8 calls this a lean-tests chart rule. L2 and L3 sit under chart `framework-speed-wins`, so that chart needs the same line.
- W4. Fork :8 names `issues/merge-attempts.jsonl` and `issues/verify-runs.jsonl` as the source of full-suite times. Neither holds a stage time (keys: attempt start and end; run, sha, path). The times are the `verify-stage` lines in each run's `check-verify-*.log`.
- W5. Fork :16 lists `rejects-swap-*` as open asks. Only `rejects-swap-rest` is still ahead (L3).
