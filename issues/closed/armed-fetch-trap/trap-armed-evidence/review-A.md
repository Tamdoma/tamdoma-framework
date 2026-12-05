# Review A: trap-armed-evidence (initial, blind)

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`
Reviewed head: `be66fdc36da56b75c176e47691fe6999970665e5`
Verify receipt: `verify leaf be66fdc36da56b75c176e47691fe6999970665e5: green` — `verify cheap: 0`
(`check-cheap-1796220776229-719688.log`).

## Judgment per criterion

1. **Preload armed line (C1).** `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts` appends
   `{"event":"armed","at"}` with `appendFileSync` at module scope before the fetch wrapper install,
   nothing and no throw when unset; hit lines unchanged. The new
   `satellite-replay-fetch-trap.test.ts` proves parent-first:1, child-first:2 through real spawned
   headless bun processes at the production arming path (`BUN_OPTIONS=--preload`), crash survival,
   hit shape, unset and no-preload cases. Green on head: `check fix-cadence-retest: 0`,
   `check u1-pick-check: 0`. Matches D1 exactly.
2. **checkTrap matrix (C2, C5).** Missing log → `trap-not-armed`; parse throw → `shape-invalid`;
   any hit → `trap-hit` judged before the armed count (fixture `trap-hit-no-armed.json` pins it);
   zero armed → `trap-not-armed`; armed-only passes. Private filter deleted. D3/D6/D7 match.
   `buildEvidence()` writes one armed line into the passing fixture; `trap-hit.json` unchanged in
   content but now appends hits after the armed line, which correctly exercises hit-precedence with
   armed lines present. Green on head: `check c2-final-head: 0` (32 pass).
3. **readTrapHitsArmed + four runners (C3).** Interface matches the plan: empty `trap_log_path` →
   `[]` no refusal; flag set + zero armed (missing file included) → throws `trap-not-armed`; flag
   empty → never refuses; hits returned otherwise. `readTrapHits` keeps its signature and
   missing-file behavior, parsing through `parseTrapLog`. Refusal matrix, positive, no-mask and
   empty-path cases green on head: `check fix-cadence-retest: 0`. Call sites verified by reading
   (the design assigns this to review): `run-satellite-live-replay.ts:2143`,
   `run-satellite-update-replay.ts:2399`, `record-homepage-chain.ts:1152` each call only
   `readTrapHitsArmed`; `run-satellite-cadence-capture.ts:1114/1115` calls it only when
   `state.stage_error === undefined` and `readTrapHits` otherwise (D5), the refusal uncaught so the
   driver loop records it. An exhaustive grep confirms no other production reader of trap hits or
   `trap.log` exists.
4. **Stub suites (C4).** D8 verified independently: `phase-capture.test.ts` exercises
   `lib/phase-capture.ts`, and neither it nor `capture-local-staging`/`capture-failure-layouts`
   reaches any runner's trap read (the reads sit in unexported runner functions), so the
   armed-line clause is vacuous and the suites stay unchanged. Green on head:
   `check c4-final-head: 0` (16 pass).
5. **Passing checker fixture (C5).** Covered with criterion 2.
6. **Lesson retirement (C6).** `checkTrap` now fails loudly on a missing/unarmed log at the point
   of use, before any verdict is read from the log — the exact mechanism the lesson names. Every
   reachable trap-log reader goes through the same stopping behavior (the four runners refuse
   through `readTrapHitsArmed`; no other reader exists). The line removal and the `Applied` append
   land in one commit (`272b1e5ba4`). Retire clause satisfied.

## Test quality against acceptance criteria

- Tests sit at the smallest real boundary: real spawned bun processes for the preload, the checker
  CLI over synthetic evidence dirs, the consumer lib over scratch files, the cadence driver
  in-process-free. No test mocks the unit under test; no E2E where smaller tests suffice.
- Every planned case has a recorded red (missing-behavior or temp-edit condition reds in
  `plan.md`'s Red proof records); fail-before/pass-after holds. The leaf's one test correction
  (`be66fdc36d`, `String(run.stderr ?? '')` in the three new cadence cases) is type-level only —
  expectations, assertions and behavior unchanged — carries its `Test-Change:` trailer, and the
  full suites were rerun green on the final head after it (`check fix-cadence-retest: 0`,
  `check c2-final-head: 0`, `check c4-final-head: 0`), so no proof predates the latest change.
- `check verify` re-ran green on the final head after the type repair.

## Model-choice and source-text scan

No step in the diff decides pass/fail by model-written text, counts or similarity standing in for
a choice. The parser's strictness is key-shape based per locked D2 — a schema check, which is a
function check. Nothing to record.

## Docs and AREA files

No documented behavior changed: grep over `.claude/docs/`, `docs/`, READMEs and AREA files finds
no reference to `trap.log`, `readTrapHits` or the checker's failure names (matches the plan's doc
line). `.claude/workflow/AREA.md` and `.claude/hooks/AREA.md` describe behavior this leaf does not
alter. No AREA.md in the diff.

## Report verification

`implementation/report.md` runs the planned tests through the commands `plan.md` names, records
base and heads, the refresh (no movement), worker flows, timings and the verify receipt. No paid
session exists anywhere in this leaf (budget: none, per plan). The `u2-pick-check`/`u2-pick-check2`
runs that printed no `check` line were waits on another leaf's land, never started — rerun as
`u2-pick-check3` green; no abandoned capture to clear (nothing ran).

## Findings

None. No Fixes, no Nits.

## Verdict

ready
