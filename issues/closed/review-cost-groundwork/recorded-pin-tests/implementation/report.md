# Report: recorded-pin-tests

Base `34b0efd19` (= `origin/main`, AKROGON_BASE). Committed head `8ad9b4a6d`. Refresh at start and end: the branch did not move.

Mode: subagents, one wave of 3 workers (U1, U2, U3). Every commit was cherry-picked onto the lane and its worktree removed.

## Commits

| Commit | Unit | Change |
|---|---|---|
| `804682791` | plan (D3) | `client-voice-spine.test.ts` and `local-area-facts.test.ts` check each recording against its own `meta.json` pin |
| `29ac8d611` | U1 (D1) | `skill-effort-pins.test.ts` keeps only the slot byte-identity test (142 lines removed, including its 2 oracle `expect` lines) |
| `e4b70ed41` | U2 (D2) | `test-satellite-network-blueprint.ts` drops `validateV2SkillPins`, `V2_MOVED_PIN_LINES`, `pinLines`, `gitOutput`, `AKROGON_BASE`, `satelliteV2SkillNames` and the `execFileSync` import |
| `8ad9b4a6d` | U3 (D4) | `composition-spine`, `csp-spine`, `finished-site-review`, `schema-spine` and `writer-proof` tests check child transcripts against the recorded pin. finalize and landing read it from `meta.json` `expected_child`. The rest use `recordedPin` constants (`STAGE2_PIN`, `STAGE6_PIN`, `STAGE10_PIN`, `STAGE1_PIN`, `TEST_VERIFY_PIN`, `RECORDED_PINS`, `WRITER_PIN`, `EXTRACT_PIN`) because their `meta.json` holds only parent pins |

Every commit that touches an existing test file carries `Test-Change:` trailers. No recording or `SKILL.md` was changed. No co-author line.

## Criteria

### C1. Live effort change is caught by `contracts:verify`

On head `8ad9b4a6d`, with `write-review-copy` `effort: medium -> high`:
- `check c1-break: 1 .../implementation/check-c1-break-1795100425220-2323500.log`, output `- .claude/skills/write-review-copy/SKILL.md: effort-mismatch`.

After revert:
- `check c1-revert: 0 .../implementation/check-c1-revert-1795100426468-2323691.log`, output `contracts: ok`.

The same break before the removals: `check break-live-effort-contracts: 1` (plan.md).

### C2. Each recording is checked against its own `meta.json` pin

Brief files `client-voice-spine` and `local-area-facts` (commit `804682791`, files unchanged since):
- Before the edit, the live break went red: `check break-live-effort-recorded-before: 1`, 5 fails.
- After the edit, the live break stays green: `check c2-live-pin-break: 0`, 193 pass.
- Breaking the pin in four `meta.json` files (one per pin shape) goes red: `check c2-meta-pin-break: 1`, 5 fails covering all four recordings.

D4 files (U3, worktree run at `490210065` = `8ad9b4a6d` content):
- Live break stays green: `check u3-live-break-4: 0 .../implementation/check-u3-live-break-4-1795100356122-2288807.log`.
- Meta break goes red: `check u3-meta-break: 1 .../implementation/check-u3-meta-break-1795100367375-2293625.log`, exactly the finalize and landing tier tests.

Live-break correction (U3 mismatch, judged by A). Changing only the effort of the batch workers dev-assemble-batch, design-compose-batch and write-batch leaves each worker on a pin pair with no slot group. The real `batch-lane` then refuses it with `worker-pin-matches-no-group`: `check u3-live-break: 1`, 4 fails in schema-spine stage-6/10 and the finished-site-review repair replay. None of those fails is a recorded-pin site. That state is invalid, and `contracts:verify` would also reject it. The corrected break moves those three workers to the other valid group pair (opus/medium ↔ sonnet/high) and changes effort on the other five skills. It stays green. This changes how the deliberate break is applied, not the criterion.

### C3. No hand-copied pin comparison remains

For the reviewing seat. Grep aid: `grep -rnE "skillPin\(|declaredPin\(|EFFORT_ORACLE|expectedEffort|V2_MOVED_PIN_LINES" .claude --include=*.ts`. On the head, the only hits are:
- capture and record scripts, which make new recordings at the live pin (design: Kept)
- `contracts-verify.ts`
- `motion-probe-judgment.test.ts` and `video-intake-recordings.test.ts`, which read a committed fixture skill, not a live framework skill (D5)

## Checks on head `8ad9b4a6d`

- `check final-tests: 0 .../implementation/check-final-tests-1795100444041-2323813.log`: 444 pass, 0 fail across the 8 touched test files plus `contracts-verify.test.ts`. Baseline was 448. The difference is the 4 duplicate tests U1 deleted.
- `check pick-u2: 0` for `bun run test:satellite-network-blueprint`, with no `v2-skill-pins` line.
- `check final-typecheck: 0` for `bun run hooks:typecheck`.
- `akrogon verify`: `verify leaf 8ad9b4a6dcf7b389d254225b6e0c014e0c19342d: green`.

Worker logs: `check u1-pins: 0`, `check u1-typecheck: 0`, `check u2-satbp: 0`, `check u2-typecheck: 0`, `check u3-spines: 0` (205 pass), `check u3-typecheck: 0`.

## Notes

- `e4b70ed41` carries a `Test-Change:` trailer although `test-satellite-network-blueprint.ts` may not match the test-file rule. The worker added it because it was unsure.
- Docs: none affected (plan.md).
- No grant, paid call or model stage. No count lines.

Known limitations: none known.
Unverified criteria: C3 is read by the reviewing seat by design.

## check.fix round 1 (2026-11-19)

Input: the `review-B.md` check.repair entry, `Handed to A`: F1 and F2. Both are test-expectation corrections. A made them directly, without workers, because the rules give expectation corrections to A.

Refresh: `origin/main` is still `34b0efd19`. The reviewed head was `8ad9b4a6d` at base `34b0efd19`. The handed-off head is `07d0cfe9b` at base `34b0efd19`, and the branch was not rebased.

Repair commits: `8546a3163` (F1) and `07d0cfe9b` (F2), on top of `8ad9b4a6d`.

### F1. `backlink-audit-spine.test.ts` read the live pin (C2)

Commit `8546a3163`. The tier check now uses `meta().expected_child` from `recordings/analysis-happy/meta.json`. The `SKILL.md` read and the `extractFrontmatter` import are gone.

| Run | Result | Log |
|---|---|---|
| Before the fix, live break (`test-audit-backlink-portfolio` effort medium -> high) | red, 1 fail | `check a-review-backlink-live-break: 1` (review-A) |
| After the fix, unbroken | 50 pass | `check f1-green: 0 .../implementation/check-f1-green-1795100829671-2502118.log` |
| After the fix, same live break | 50 pass | `check f1-live-break: 0 .../implementation/check-f1-live-break-1795100839060-2512296.log` |
| After the fix, `meta.json` `expected_child.effort` -> high | red, 1 fail (`... at the pin it was recorded at`) | `check f1-meta-break: 1 .../implementation/check-f1-meta-break-1795100850965-2533895.log` |

All breaks were reverted.

### F2. Copied live pin values (C3)

Commit `07d0cfe9b`.

- `ia-spine.test.ts`: the model literals for arch-research-keywords (criterion 7) and arch-extract-competition-data (criterion 8) are dropped. The routes, agent and context assertions stay.
- `business-record-lane.test.ts`: the registry test asserts the fork lane resolves a pin (`not.toBeNull()`). The registry admission assertions stay.
- `batch-scripts.test.ts` and `validate-handoff-schema.test.ts`: the private `admin-satellite-help` copy is rewritten to a fixture `NO_GROUP_PIN` (opus/low), and the no-group error is expected to name that pin.

Live break: arch-research-keywords model to sonnet, arch-extract-competition-data model to sonnet, admin-add-business-records effort to high, admin-satellite-help effort low -> medium.

| Run | Result | Log |
|---|---|---|
| Before the fix, live break, detached worktree at `8546a3163` | red, 5 fails (B's five sites) | `check f2-live-break-before: 1 .../implementation/check-f2-live-break-before-1795101042921-2680837.log` |
| After the fix, unbroken | 534 pass | `check f2-green: 0 .../implementation/check-f2-green-1795100938469-2609404.log` |
| After the fix, same live break | 534 pass | `check f2-live-break: 0 .../implementation/check-f2-live-break-1795100979355-2648701.log` |
| Deliberate break: `NO_GROUP_PIN` effort -> medium, a valid group pair | red, 2 fails (both no-group tests), so the rejection is still exercised | `check f2-fixture-pin-break: 1 .../implementation/check-f2-fixture-pin-break-1795101065991-2713886.log` |

Two earlier `f2-live-break-before` attempts printed no `check` line. Both stopped at run-check argument resolution ("No leaf worktree matches cwd") before any run started. No capture pair, grant or external effect exists, so there was nothing to clean. The run with `--leaf` then completed.

### Sweep for other instances

I searched every `*.test.ts` under `.claude` that contains a `claude-*-5-5` literal and reads `SKILL.md` or the registry. The only remaining hits are:
- tests that write their own fixture `SKILL.md` (`test-*` skills, `ensureEffortSkill`)
- synthetic transcripts
- recorded-value comparisons (`meta.child`, `launch`)
- the D5 fixture-skill tests

No other test compares a live framework pin with a literal.

### Proof on head `07d0cfe9b`

- `check fix-final-tests: 0 .../implementation/check-fix-final-tests-1795101136245-2721199.log`: 1028 pass, 0 fail across the 9 planned files plus the 5 repaired files.
- `check fix-typecheck: 0` for `bun run hooks:typecheck`.
- `check fix-contracts: 0` for `bun run contracts:verify` (`contracts: ok`).
- C1: the inputs (`contracts-verify.ts`, the oracle, skill pins) have not changed since `check c1-break: 1` / `check c1-revert: 0`, so that proof is kept.
- `akrogon verify`: `verify leaf 07d0cfe9b207fc0e5025705f4f69fc8e7c70dcca: green`.
