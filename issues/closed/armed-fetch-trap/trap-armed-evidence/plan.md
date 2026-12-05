# Plan: trap-armed-evidence

Leaf proof budget: no paid model or outside calls anywhere. Every proof spawns headless
`bun` processes with the preload against a scratch log path, runs the checker CLI on
synthetic evidence dirs, or runs the cadence driver with `--evidence-dir` in-process-free
mode. No `Missing:` lines in `akrogon status trap-armed-evidence` block any criterion (the
three GOOGLE_OAUTH names are not consumed by any proof here; no credential is needed).

## Read-first paths

- `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts` — the preload (owned)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `readTrapHits`, `scriptEnv`, `ReplayConsumer` (owned)
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — `checkTrap` (owned)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `spawnBun`/`bunPreloadFlag`/`applyConsumerEnv`, trap read at ~2144
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `scriptSpawnEnv`/`applyConsumerEnv`, trap read in `stageFinalChecks` at ~2399
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — `stageFinal` at ~1105, the resume/stage_error driver loop at ~1240
- `.claude/workflow/scripts/record-homepage-chain.ts` — trap read at ~1153
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — existing consumer/trap test shapes (extend)
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` — evidence builder + fixture kinds (extend)
- `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — the existing `--from-stage final` harness (extend)
- `.claude/workflow/scripts/fixtures/satellite-live-replay/` — negative checker fixtures
- `learnings/LESSONS.md` line 102 + `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` — retirement target
- `.claude/guides/testing.md` — cheaper-proof rule
- `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` — its scan skips `.claude/hooks/` entirely, so spawn-proving tests live in `.claude/hooks/tests/`

## Interface decisions

- `parseTrapLog(text: string): { armed: number; hits: { url: string; at: string }[] }` — exported from
  `satellite-replay-consumer.ts`. Skips empty lines. A line whose `event` is `'armed'` with a string `at`
  counts as armed; a line with no `event` key and string `url`/`at` is a hit; anything else throws
  `satellite-replay-consumer: malformed trap log line: <line>` naming the offending line.
- `readTrapHitsArmed(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]>` — the one exported
  trap-read function the four runners use. Empty `trap_log_path` (`''`) returns `[]` with no refusal.
  Otherwise parses the log; when `consumer.trap_preload_flag !== ''` and the armed count is zero (missing
  file included) it throws `satellite-replay-consumer: trap-not-armed: <path> has no armed line`; when the
  flag is empty it never refuses. Returns the hits.
- `readTrapHits(consumer)` keeps its signature; content parsing goes through `parseTrapLog`; empty
  `trap_log_path` and missing file return `[]` (unchanged for missing, new for empty-string path).

## Decisions

- D1: The preload appends `{"event":"armed","at":<ISO>}\n` with `appendFileSync` at module scope when
  `SATELLITE_REPLAY_TRAP_LOG` is set, before the fetch wrapper is installed, so even a process that crashes
  during setup leaves the line. No line and no throw when unset (locked design; B's throw-at-load dissent
  recorded in the design stands rejected). Hit lines keep `{url, at}` and gain no `event` key.
- D2: `parseTrapLog` as above; strictness is by key shape (`event` present ⇒ armed-shaped, else hit-shaped);
  extra keys are tolerated so the format can grow.
- D3: `checkTrap` rewrite: missing file → `fail('trap-not-armed')`; parse throw → `fail('shape-invalid')`;
  any hit → `fail('trap-hit')`; zero armed → `fail('trap-not-armed')`; else pass. The private line filter is
  deleted. Hits are judged before the armed count (D10).
- D4: `readTrapHitsArmed` as above. All four runners call it at their existing trap-read sites, replacing the
  direct `readTrapHits` call; nothing else in the runners changes. Cadence capture is the exception in D5.
- D5: `run-satellite-cadence-capture.ts` `stageFinal` calls `readTrapHitsArmed` only when
  `state.stage_error === undefined`; with a recorded stage error it uses `readTrapHits` directly (verdict hit
  counting unchanged, no refusal) so an early stage failure reports that error. The refusal throws inside
  `stageFinal` before any receipt is written, same failure shape as live-replay's trap refusal; the driver
  loop's catch records `final: trap-not-armed: ...` in `run-state.json` and the message reaches stderr.
- D6: Hit precedence: `trap-hit` is checked before the armed-zero refusal in `checkTrap` — a hit proves a paid
  call escaped and must not be masked as a setup failure. Pinned by the `trap-hit-no-armed` fixture.
- D7: Passing checker fixture writes one armed line into `trap.log` in `buildEvidence()`; new mutate kind
  `trap-log-rewrite` writes raw lines replacing the file (handles malformed, empty and no-armed rewrites;
  the existing `rm-file` kind covers the missing-log case).
- D8: Open-for-plan answer, fake-flag stubs: none of `phase-capture.test.ts`, `capture-local-staging.test.ts`
  or `capture-failure-layouts.test.ts` reaches a runner's trap read. Verified by grep: neither
  `lib/phase-capture.ts` nor the `client-voice-spine` capture scripts reference `readTrapHits` or any of the
  four runners, and the runners' trap reads live in unexported functions (`runReplay`, `stageFinalChecks`,
  `stageFinal`, inline in `main`) unreachable from those suites. They stay unchanged; criterion 4's armed-line
  clause is vacuous.
- D9: Open-for-plan answer, per-runner spawn confirmation: every path reaching a trap read with
  `trap_preload_flag` set has spawned a trapped bun process, or inherits the armed line persisted in the log:
  - live-replay: `applyConsumerEnv` sets `bunPreloadFlag` before any spawn; `runReplay` runs dozens of trapped
    `runBun` spawns (enter-blueprint, foundation-init, …) before the trap read at the end.
  - update-replay: `applyConsumerEnv(ctx)` at line ~1243 precedes every stage; `scriptSpawnEnv` and
    `liveSpawnEnv` both put `consumer.trap_preload_flag` in `BUN_OPTIONS` for every script spawn; the read sits
    in `stageFinalChecks` after hundreds of spawns.
  - cadence-capture: refusal runs only when `stage_error` is undefined, which means `content-build` ran trapped
    `runBun` spawns in this or the original attempt; `--from-stage` resumes inherit the armed line because the
    evidence is file-based at the stable `trap_log_path`.
  - record-homepage-chain: `applyConsumerEnv(consumer)` at ~926 precedes all `runBun` spawns; the read at ~1153
    is after the full build/review pipeline.
  Open limitation (real, kept): cadence's first `materialize` `runScript` (build-pools) runs before
  `applyConsumerEnv`, so that one spawn is untrapped. It runs no model calls and precedes every hit read, so it
  does not weaken the armed evidence; not fixed here (out of scope, pre-existing).
- D10: see D6 (hit precedence) — kept as one decision.
- D11: Function name `readTrapHitsArmed` (B's one-export-per-runner dissent rejected at design: one function,
  fewer moving parts).
- D12: Cadence positive case joins the planned cases: flag set + armed line + valid boundary exits 0. It pins
  the no-armed conjunct of the refusal condition (a refusal that fires even with an armed line is a violation).
- D13: Test placement: new file `.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` for the spawn proofs;
  parser/armed-read cases extend `satellite-replay-consumer.test.ts`; checker cases extend
  `check-satellite-live-replay.test.ts` plus fixtures; cadence cases extend
  `run-satellite-cadence-capture.test.ts`. Extend-before-new-files is satisfied: the preload spawn proofs need
  their own file because they import nothing from the product (the preload is a script, not an import) and
  must not die on unrelated import errors.

## Condition checks (per done-criterion)

Format: condition → decision → case, or traced reason a violation cannot exist. Temp-edit reds are listed in
the verification table; `red: missing` means the red at planning is the absent behavior itself.

### Criterion 1 (preload armed line)

- armed written only when the variable is set → D1 → case `no throw and nothing written when
  SATELLITE_REPLAY_TRAP_LOG is unset`. Vacuously green on base; temp edit T1 makes the violation (unconditional
  throw when unset) red.
- armed present before the script's own first read, in parent and child → D1 → case `parent-first:1,
  child-first:2` (child inherits `BUN_OPTIONS`; probe confirmed on bun: parent 1 line, child reads 2).
  red: missing.
- armed survives an immediate crash → D1 (write before wrapper install, synchronous) → case `process throws at
  first line, log still holds the armed line`. red: missing.
- hit lines keep `{url, at}` with no `event` key → D1/D2 → case asserts hit shape and `'event' in hit === false`.
  red: missing (no armed line exists yet, count mismatch).
- no preload writes nothing → case asserts no file appears. Violation unreachable: the write lives inside the
  preload module, which a non-preloaded process never executes; traced reason recorded, no temp edit.

### Criterion 2 (checkTrap matrix)

- any hit fails trap-hit even with armed lines present → D3 → fixture `trap-hit.json` (armed + hit). Vacuously
  green on base (any non-empty line is a hit today); temp edit T3 (armed present ⇒ pass) red.
- hit precedence over armed-zero → D6 → fixture `trap-hit-no-armed.json` expects `trap-hit`. Vacuously green on
  base; temp edit T2 (armed-zero checked first) red.
- malformed line ⇒ shape-invalid, never trap-hit or pass → D3 → fixture `shape-invalid-trap.json`. red on base
  naturally: base failure is `trap-hit`, not `shape-invalid`.
- missing and empty logs ⇒ trap-not-armed → D3 → fixtures `trap-not-armed-missing.json`,
  `trap-not-armed-empty.json`. red on base naturally: base passes both (the reported bug).
- a log of armed lines only passes → D3 → the passing fixture carries one armed line. red on base naturally:
  base counts the armed line as a hit and fails `trap-hit`.

### Criterion 3 (readTrapHitsArmed + runners)

- refuses only when flag set AND zero armed → D4 → consumer-test cases: flag+no-armed refuses (missing file,
  hits-only file, empty file), flag+armed returns hits, empty flag never refuses, empty path returns `[]`.
  red: missing (import does not exist).
- refusal does not fire when an armed line exists → D4/D12 → cadence positive case exits 0. Vacuously green on
  base; temp edit T5 red.
- cadence calls it only when no stage error was recorded → D5 → cadence no-mask case: recorded
  `materialize: planted failure`, flag set, no log ⇒ exit 1 with `run-receipt.json` written and
  `stage_error` still `materialize: planted failure`, no `trap-not-armed` in stderr. Vacuously green on base;
  temp edit T4 red.
- each runner reads trap hits only through the one function → implementation report lists the four call sites
  (live-replay ~2144, update-replay `stageFinalChecks` ~2399, cadence `stageFinal` ~1108, homepage-chain ~1153);
  the reviewing seat reads them (the reads sit in unexported functions; the design assigns this to review, no
  test).

### Criteria 4-6

- C4: no new behavior in the stub path (D8); the three suites are rerun unchanged at implementation end.
- C5: same as the criterion-2 passing-fixture red.
- C6: diff-only proof; the `Applied` line names the stopping mechanism with final line references (U4 runs
  after U1-U3 land so the references are stable).

## Checklist (waves)

### Wave 1

- U1 — trap lib + consumer lib + their tests. Owns:
  - `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`
  - `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
  - `.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` (new file)
  - `.claude/hooks/tests/satellite-replay-consumer.test.ts`
  Criteria: 1, and the export-level parts of 3. No shared test resource; nothing must land first.

### Wave 2 (both need U1's exports landed)

- U2 — checker. Owns:
  - `.claude/workflow/scripts/check-satellite-live-replay.ts`
  - `.claude/hooks/tests/check-satellite-live-replay.test.ts`
  - `.claude/workflow/scripts/fixtures/satellite-live-replay/trap-hit.json`
  - `.claude/workflow/scripts/fixtures/satellite-live-replay/trap-hit-no-armed.json` (new)
  - `.claude/workflow/scripts/fixtures/satellite-live-replay/shape-invalid-trap.json` (new)
  - `.claude/workflow/scripts/fixtures/satellite-live-replay/trap-not-armed-missing.json` (new)
  - `.claude/workflow/scripts/fixtures/satellite-live-replay/trap-not-armed-empty.json` (new)
  Criteria: 2, 5.
- U3 — four runners. Owns:
  - `.claude/workflow/scripts/run-satellite-live-replay.ts`
  - `.claude/workflow/scripts/run-satellite-update-replay.ts`
  - `.claude/workflow/scripts/run-satellite-cadence-capture.ts`
  - `.claude/workflow/scripts/record-homepage-chain.ts`
  - `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
  Criteria: 3 (runner part), 4. Disjoint owned paths from U2, no shared test resource ⇒ same wave.

### Wave 3

- U4 — lesson retirement. Owns:
  - `learnings/LESSONS.md` (the 2026-09-29 line at ~102)
  - `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` (`Applied` line)
  Criterion: 6. Must land after U1-U3: the `Applied` line cites the stopping mechanism's final location.

Doc line: no agent or human doc is affected — grep over `.claude/docs/`, `docs/`, READMEs, AREA files and SKILL.md
files finds no reference to `trap.log`, `readTrapHits`, or the checker's failure names, so no doc edit is planned.

## Verification

| Criterion | Boundary / observation | Before → after | Product failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | headless bun processes spawned with the real preload file and a scratch log | preload writes no armed line → parent reads 1 at first read, child reads 2, crash leaves the line, unset writes nothing | trap preload silently not arming; child processes escaping the preload; hit lines mis-shaped as armed | `bun test ./.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` | seconds | any edit to the preload or spawn env plumbing |
| 2 | checker CLI over synthetic evidence dirs (existing fixture harness) | missing/empty log passes, malformed is trap-hit, armed-only is trap-hit → named failures/pass per the matrix | the reported bug (#994): unarmed trap scores as clean; malformed evidence mis-filed; hits masked | `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` | seconds | any edit to the checker or consumer parser |
| 3 | consumer-lib functions over scratch logs; cadence driver `--evidence-dir` resume runs | function absent, cadence never refuses → refusal matrix, cadence refusal/positive/no-mask cases | runners treating an unarmed trap as clean; refusal masking an earlier stage error; refusal firing despite armed evidence | `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` and `bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | seconds | any edit to the consumer lib or the four runners |
| 4 | the three existing suites rerun on the leaf diff | green → green, unchanged | a runner-trap-read reaching a stub consumer and breaking their fixtures | `bun test ./.claude/hooks/tests/phase-capture.test.ts`, `bun test ./.claude/hooks/tests/capture-local-staging.test.ts`, `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` | seconds-minutes | any edit to the consumer lib or runner plumbing |
| 5 | the existing passing checker case | pass fixture had no trap.log → carries one armed line and passes | an armed-only log misread as a hit | same command as criterion 2 | seconds | as criterion 2 |
| 6 | the leaf diff itself | line present, no Applied entry → line removed, Applied line appended in the same diff | retirement without the stop landing | `git diff` inspection by the reviewing seat | seconds | — |

Red outputs recorded below after the test-writing runs (plan.synthesis evidence).

## Red proof records

Base state (green before the pass): `check base-checker-satellite: 0`, `check base-consumer-tests: 0`,
`check base-cadence-test: 0`.

### Criterion 1 — red by missing behavior

`check red-c1-preload: 1` — `bun test ./.claude/hooks/tests/satellite-replay-fetch-trap.test.ts`:
3 fail / 2 pass on base. The parent script's first read hits `ENOENT: no such file or directory, open
'.../trap.log'` (the armed line never exists); the crash case fails the same way at `logLines`;
the hit case reads 1 line where 2 are expected. The unset-variable and no-preload cases pass
vacuously on base; the unset case is condition-proven by T1 below.

### Criterion 1 — condition red, temp edit T1

T1: preload throws unconditionally when `SATELLITE_REPLAY_TRAP_LOG` is unset (the violation of
"does not throw when the variable is unset"). `check red-c1-T1-unset-throw: 1` — the unset case
fails. Edit reverted with `git checkout` before the test commit.

### Criterion 2 — red by missing behavior

`check red-c2-checker2: 1` — 13 fail / 19 pass on base:
- `passing evidence dir exits 0` fails (the armed line counts as a hit: `trap-hit`)
- `trap-not-armed-missing.json` fails with `Expected: not 0 / Received: 0` — the base checker passes
  a missing log (the reported bug)
- `trap-not-armed-empty.json` fails the same way (`exit 0` — empty log passes)
- `shape-invalid-trap.json` fails with `Received: "trap-hit"` where `shape-invalid` is expected
- 9 unrelated fixtures fail because the passing fixture's armed line now reads as a hit before
  their own check runs (e.g. `api-key-in-env`, `dist-hash-mismatch`, `e2e-failure`, `model-mismatch`,
  `review-failed`) — expected plan-phase noise; all turn green once `checkTrap` parses shapes
- `trap-hit.json` and `trap-hit-no-armed.json` pass vacuously on base; condition-proven by T2/T3

### Criterion 2 — condition reds, temp edits T2/T3

T2: `checkTrap` judges the armed-zero refusal before hits (the violation of hit precedence).
`check red-c2-T2-armed-first: 1` — `trap-hit-no-armed.json` receives `trap-not-armed` where
`trap-hit` is expected. Reverted before the test commit.

T3: `checkTrap` passes any log holding an armed line (the violation of "any hit fails trap-hit
even with armed lines present"). `check red-c2-T3-armed-pass: 1` — `trap-hit.json` exits 0 where
non-zero is expected. Reverted before the test commit.

### Criterion 3 — red by missing behavior

`check red-c3-consumer: 1` — `SyntaxError: Export named 'parseTrapLog' not found in module
'.../satellite-replay-consumer.ts'` — the whole file fails at import (covers the parser cases,
all `readTrapHitsArmed` cases and the updated trap-blocks expectation).

`check red-c3-cadence: 1` — 2 fail / 13 pass on base: the refusal case fails with
`expect(state.stage_error).toContain('trap-not-armed')` receiving `""`, and the positive case
fails with `exit 1` where 0 is expected — caused by base `readTrapHits` throwing
`malformed trap log line: {"event":"armed",...}` on the armed line itself (direct evidence the
base parser cannot read the format this leaf introduces). The no-mask case passes vacuously on
base; condition-proven by T4.

### Criterion 3 — condition reds, temp edit T4/T5

One temp edit covers both violations: `stageFinal` throws `trap-not-armed` unconditionally,
firing even with a recorded stage error (violates D5) and even with an armed line present
(violates D4/D12). `check red-c3-T4T5-refusal-mask: 1` — `final reports the recorded stage error,
never the armed refusal` fails (the refusal masks the error) and `final passes with an armed line
at the declared boundary` fails (the refusal fires despite the armed evidence). Reverted before
the test commit.

## Implementation notes

- Brief criterion 3 parenthetical "(B asked for one export per runner, A took C: one function, fewer moving
  parts)" and the design agree; no brief/design conflict found.
- Base state before this pass (kept logs): `check base-checker-satellite: 0`, `check base-consumer-tests: 0`,
  `check base-cadence-test: 0` — all green, so every red below is caused by the missing behavior or the temp edit.
