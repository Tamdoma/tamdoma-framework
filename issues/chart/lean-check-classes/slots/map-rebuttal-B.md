# Rebuttal B: lean-check-classes merged map

Slot B, 2026-12-04. Disagreements only. Read: `slots/map-merged.md`. Repo facts rechecked are named with their command or file.

## Agreed facts

- D1 · X6 and my own map are wrong on the three validators. I put them under "part deleted" because nothing imports them outside tests. Their test files scan the live repo: `hooks/tests/validate-handoff-fixtures.test.ts` ("live handoff fixture fleet has no blocking findings"), `hooks/tests/producer-consumer-bindings.test.ts` (six cases named "live"), `hooks/tests/write-lane-reachability.test.ts` ("live repository has no unreachable declared write lanes"). C and D are right. Change: close X6, drop "(A,B) delete". The three are dev-time conformance scans hosted in test files. Judge them by name with the dev scanners in fork 4, and name the owner, because `hook-guard-test-audit` already lists `handoff-fixtures`.
- Other E lines: none.

## Boundary

- D2 · X5 lists D's routing of selection-writer to lean-walk-control. That contradicts the boundary the same file states. The refusal reads the command text and whether `agent_id` is present (`pretool/pretool-bash-lease.ts`, the `/(select-mockup|approve-checkpoint)\.ts/` test). Same bytes and caller give the same answer in every phase. Change: selection-writer stays in fork `wrong-stops`.

## Where slots differ

- D3 · X2 drops the fact that decides it. Hooks with no `onFailure` already pass on a crash or timeout: Read, Bash, handback, both userprompt hooks, every posttool hook (`jq '.hooks' .claude/settings.json`). Only Write, Edit, Skill, Agent and Chrome set `onFailure: block`. So "let non-protection hooks fail open" (A,C) can only mean removing the setting from one of those five, and after the class cuts none of the five is a non-protection hook. Change: the X2 option names the entry points it would change, or it folds into (B,D).
- D4 · X3. I withdraw "own scratch path at spawn". It needs host support nobody checked (my G5), and C's sample (26 of 30 wrong) makes waiting costly. The C,D wording still leaves the original defect open at the shared root: two forks writing the same root file name. The log shows root names such as `gen.ts`, `convert.ts`, `body.md`. Change: the option says what happens at the root. My pick: refuse only an overwrite of an existing file outside the caller's own folder, and allow new files anywhere. `index.ts` `preWriteValidation` already receives `targetExists`. Cost to state: a fork editing its own root file is refused.
- X1, X4, X7 to X12: none.

## Fork order

- D5 · N3 is "shown, not asked", and fork 2 cannot be answered without it. X3 turns on whether fork scratch isolation is protection. X5 turns on reopening a protection decision. Change: ask the open rows as questions inside the fork that needs them. fork-scratch in `wrong-stops`. undeclared-agent and satellite similarity in `named-checks`.
- Order of the five forks: none.

## Round 1 questions

- D6 · Question 1 asks one approval for four classes and does not show their size. After D1 and E7 the verified members are: already only warns, 7 (`body-blocks`, `section-contract`, `yaml-frontmatter` non-fatal part, `log-size`, `tool-budget`, `skill-naming`, size warning) plus `validation-profile.ts`. Size or layout caps, 4 (batch 30,000-token block with `BATCH_BOUNDARY`, `log-size` hard cap, read `artifact-size`, `scan-skill-shape` `checkSize`). Cannot run, 1 (`validate-state-transition`). Repeated type check, 0 verified. Change: the question lists members per class.
- D7 · The "repeated type check" class has no verified member in any line of the merged file. Mine were matched by function name only (`contracts-verify` `validateSubroutineInputsShape` against `scan-skill-shape` `checkSubroutineInputShape`). Change: question 1 approves the predicate only, with members listed by script and shown at the leaf review. Or move the class to fork 4.
- D8 · "Cannot run or part deleted" must exclude the five removed-field handoff ids in its own text. Orchestrators still write those fields (E3: removed fields among the stops). Deleting the ids makes that silent. X8 decides them, not question 1.
- D9 · Question 3, option (a). The option should state its cost: the 36 to 40 fleet stops continue until lean-walk-control lands. The recommendation stands.
- Question 2: none.

## N3 proposal

- D10 · The proof line cannot apply to `permissions.deny`. The host enforces those rows and the repo has no entry point to feed. Change: for the secrets and destructive rows the record is a diff showing the 43 rows unchanged.
- D11 · The read-scope row lists `file-read-scope-outside` only. `agent-lookup-failed` is the same check refusing when its lookup fails, and E2 shows it firing. Change: add it to the row.
- D12 · Dropped: read scope, business-read scope and selection-writer sit in hooks with no `onFailure`, so they pass when the hook crashes or times out (D3). The operator confirming "never go" should see which rows are weaker than the rest. Change: mark those rows. No behaviour change proposed.

## Dropped points

- D13 · The ledger sunset rule. `agent-latitude/forks/check-retirement.md` Taken 1.5 deletes the ledger append after two unread reviews. Every pain count in E1 to E3 and C's regrowth option read that ledger. Change: fork `split` records that the ledger stays through the lean session.
- D14 · The widening test. A cut that only widens what is accepted cannot refuse a consumer in the middle of a walk. E9 and E10 cover shipped files and caller text, not this. Change: fork `split` takes it as an acceptance line for every leaf, and the sharpened guards in `wrong-stops` must meet it too.

## Research

None.
