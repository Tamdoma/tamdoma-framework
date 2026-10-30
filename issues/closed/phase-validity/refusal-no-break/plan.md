# Plan: refusal-no-break

Sources: `brief.md`, `design.md` (binding: fork `phase-history.md` Q1 = 1a plus Correction 2 line "Ledger proof" naming `exitBlock` and the fourth criterion). Base code is the violation for criteria 1, 2 and the contract-input half of 4: red is shown by running the new tests against base; no temporary violation edits needed. Criteria 3 and the execution/missing-fact halves of 4 are preserved behavior (green on base by construction).

## Read-first

- `issues/chart/phase-validity/forks/phase-history.md` — Taken Q1 = 1a and Correction 2 ledger line (binding).
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — `refuse` (lines 61-71): `pushBlock` + `recordHardBreak('contract-input', …)` per refusal.
- `.claude/hooks/infrastructure/residue-triage.ts` — `problemBlocking` (hard-break branch), `attemptEvidenceClear` (`carriesBreak`), `hardBreakReplaced`, `recordHardBreak`.
- `.claude/workflow/scripts/advance-phase.ts` — `triageRefusals` hard-break branch (`fact?.boundary === 'effort'` skip at ~line 749), `decide`, `dispatchBreakBlocking` (already `execution | context-delivery` only, ~line 375).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HardBreakBoundary` union (keeps `'contract-input'` for stored facts), `hardBreakProblem`, `writeHardBreakFact`, `triage_problems`/`hard_breaks` state keys.
- `.claude/hooks/infrastructure/hook-logger.ts` — `exitBlock` appends the ledger line via `appendLedgerLine`; `pushBlock` only emits + collects.
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` → `runEnforcement` → `exitBlock` path; earlier rules (`checkpoint-gate`, `user-phase-gate`, `verification-gate-failure`, `browser-path-policy`) pass on the seeded fixtures.
- `.claude/hooks/tests/block-ledger.test.ts` — spawned-hook fixture (temp git repo, `hookEnv`, `spawnHook`, `readLedger`).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `decide` seam (`runDecide`, `seedRecord`, `blueprintState`, `recordHardBreak`, `mutateHookStateStrict`).
- `.claude/hooks/tests/residue-verdicts.test.ts` — `seedHardBreak`/`seedDispatch`/`recordAnswer` seeding, `refusals()` via `triageRefusals`, `createTempProjectRoot`.
- `.claude/hooks/tests/residue-hard-break.test.ts` — the one existing test asserting the refusal's old recording (rewritten per standing design).
- `.claude/workflow/orchestrator/residue-triage.md` — the one doc line naming contract/input a hard break.
- `learnings/LESSONS.md` — applicable: "2026-10-10 env/cwd guard vs in-process pins" — spawned-hook fixtures pin `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` env and `cwd`, never the in-process repo-root cache.

## Decisions

- D1 — `handoff-schema.ts` `refuse` keeps `pushBlock` (ledger line through `exitBlock`, unchanged code and message) and drops its `recordHardBreak` call for every refusal code. Unused imports `recordHardBreak` and `normalizeRepoRelative` are removed with it; the stale header comment about recording a contract-input break goes. No writer of `contract-input` remains; the `HardBreakBoundary` union keeps the member because stored facts carry it.
- D2 — `advance-phase.ts` `triageRefusals`: the hard-break branch skips `fact?.boundary === 'contract-input'` beside the existing `effort` skip, matched on the structured `boundary` field only (never message text or handoff existence, per design).
- D3 — `residue-triage.ts` `problemBlocking`: returns `false` for a hard-break problem whose stored fact has `boundary === 'contract-input'` (checked after `retired_at`, before `hardBreakReplaced`).
- D4 — `residue-triage.ts` `attemptEvidenceClear` `carriesBreak`: a hard-break problem whose fact has `boundary === 'contract-input'` never counts as a carried break. Non-break evidence rules unchanged, so an attempt whose only attributed residue is a contract-input problem is still not clear (`evidence.length === 0`); a contract-input-carrying attempt clears only when it has ≥1 attributed non-break problem all accepted-current. This is what criterion 4's "clean completed attempt" seeds.
- D5 — Open-for-the-plan answer: a hard-break problem whose fact is missing from `state.hard_breaks` keeps today's blocking in all three readers (the skip matches only a stored fact's structured boundary; a missing fact falls through to `hardBreakReplaced`/disposition/carriesBreak unchanged). Regression case seeded in tests.
- D6 — `readBlockingProblems`/`record-residue-acceptance` report readers need no edit: the contract-input problem omits itself through `problemBlocking` (D3). `verification-gate-failure.ts` reads only `kind === 'checker'` problems and effort failures — untouched. `dispatchBreakBlocking` already restricts to `execution | context-delivery` — untouched.
- D7 — Doc line: `.claude/workflow/orchestrator/residue-triage.md` "Hard breaks" paragraph drops the contract/input example and notes a refused dispatch leaves only its block-ledger line. One human doc line, no agent doc touched.

## Checklist / waves

Wave 1 (3 units, disjoint owned paths, no shared fixtures, no interdependency):

- U1 — Owns product `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (test files committed by plan, not owned).
- U2 — Owns `.claude/hooks/infrastructure/residue-triage.ts` + `.claude/workflow/orchestrator/residue-triage.md`.
- U3 — Owns `.claude/workflow/scripts/advance-phase.ts`.

Docs: `.claude/workflow/orchestrator/residue-triage.md` one line (U2). No agent doc names this behavior.

## Criterion proofs

| C | Observation | Command (via akrogon run-check) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Spawned `pretool-skill.ts` exit 2 + last `tamdoma-blocks.jsonl` line (`handoff-invalid`; `handoff-schema-invalid` w/ `skill-not-allowed-in-phase` in stderr) + `.hook-state.json` carries no `hard_breaks`/`hard-break` problem; in-process `handoff-schema` run: block code + empty `hard_breaks`/`triage_problems` | `bun test --isolate ./.claude/hooks/tests/refusal-no-break.test.ts` and `bun test --isolate ./.claude/hooks/tests/residue-hard-break.test.ts` | seconds | on handoff-schema rule, pretool-skill exit path or these tests |
| 2 | `decide({from:'a1'})` on a seeded contract-input fact+problem (dispatch handoff file absent) + one completed record: status `advanced`, not `refused` naming the triage hard-break | `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t refusal-no-break` | seconds | on triageRefusals/decide or hook-state schema |
| 3 | `decide` on a seeded unreplaced `context-delivery` break: `refused` naming the break problem; `attemptEvidenceClear`/`candidateClear` false for the carrying attempt | same command as C2 | seconds | same |
| 4 | `readBlockingProblems` omits the contract-input problem and `attemptEvidenceClear`/`candidateClear` are true for its attempt; boundary `execution` same seed: problem listed, attempt not clear; missing-fact problem: blocks | `bun test --isolate ./.claude/hooks/tests/residue-verdicts.test.ts -t refusal-no-break` | seconds | on residue-triage readers |

`bun run hooks:typecheck` before `implement` finishes (owned surfaces are `.ts`). No whole-suite run: the brief names none and `merge_checks.verify` covers it at merge.

## Checkable conditions → cases

- C1a "blocked with its existing code": ledger line `rule:'handoff-schema'` + `code:'handoff-invalid'`; stderr `[tamdoma][BLOCK][handoff-invalid]`. For the schema case: `code:'handoff-schema-invalid'` + stderr contains `skill-not-allowed-in-phase`.
- C1b "adds no hard_breaks fact and no hard-break triage problem": state file after each refusal has `hard_breaks` absent/empty and zero `kind==='hard-break'` problems. Base red: one fact + one problem per refusal.
- C2 "handoff file absent, otherwise passing close": fact dispatch names a deleted path (`factSkill` null — the #486 trap); close advances. Condition checked in the same `decide` evaluation the close runs.
- C3 "still refuses" + "attempt carrying it not clear": same `decide` refusal string contains the break problem_id; `attemptEvidenceClear`/`candidateClear` both false (supersession readers' own predicate).
- C4a "active blocking report omits it": `readBlockingProblems` ids exclude the contract-input problem while an unaccepted non-break problem stays.
- C4b "attempt still counts clear": `attemptEvidenceClear` true and `candidateClear` true for the attempt whose attributed problems are the contract-input break + one accepted-current leftover.
- C4c "boundary execution differs": same seed with `boundary:'execution'`: problem listed, attempt not clear (preservation; green on base).
- D5 missing-fact: problem seeded without its fact: `problemBlocking` true, `triageRefusals` names it (preservation; green on base).

## Red outputs (recorded at plan.synthesis)

Run through `akrogon run-check`; logs under `implementation/check-*.log`.

- `rnb-spawned` (check-rnb-spawned-1793265493839-3095875.log): 2 fail — each spawned refusal wrote exactly one `hard_breaks` fact on base (`Expected: 0, Received: 1`); the block code, stderr `[tamdoma][BLOCK]` line and `tamdoma-blocks.jsonl` line assertions all pass on base (the ledger line is the kept half).
- `rnb-rule` (check-rnb-rule-1793265496988-3096033.log): 1 fail — the `handoff-missing` refusal records a `hard_breaks` fact on base; the other three tests green.
- `rnb-decide` (check-rnb-decide-1793265499027-3096161.log): 1 fail — `decide` returns `refused` naming the contract-input problem `a6ba2485965ac10f` (expected `advanced`); the context-delivery test green (preserved behavior).
- `rnb-verdicts` (check-rnb-verdicts-1793265501484-3096259.log): 1 fail — `readBlockingProblems` lists the contract-input problem `17f1fad8ebd30533`; execution-boundary and missing-fact cases green (preserved behavior).

## Notes / open limitations

- Stored `contract-input` facts written by older checkouts stay in `.hook-state.json` and become inert (the readers' boundary skip); no state migration deletes them (phase-leave-retention owns cleanup).
- `recordHardBreak`'s `boundary` parameter still accepts `'contract-input'` for any out-of-tree caller; in-repo writers are only `context-delivery` (skill-completion), `execution` (recordDispatchFailure) and `effort` (hook-state-tracking).
