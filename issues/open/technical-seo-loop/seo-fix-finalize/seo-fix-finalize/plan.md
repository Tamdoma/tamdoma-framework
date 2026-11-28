# Plan: seo-fix-finalize

## Scope note

The brief and design agree; no conflict to record. The design answers its own open points; there are no `Open for the plan:` questions. A real open limitation preserved: the checkpoint report is a main-session behavior instructed by blueprint prose — no mechanical proof observes the operator report itself; the proof pins the instruction text that produces it, and the stays-condition the brief assigns to review is read by the reviewing seat (B).

## Decisions

- D1 (locked by design 1a): delete the write ask from `### consumption-finalize`. The section's replacement text, verbatim:

  ```text
  ### consumption-finalize
  - Read the apply log and the verification log; report the consumption outcome to the operator at the checkpoint, naming where each part lives: applied changes in the apply log, PASS in the verification log, deferred items and manual follow-up in execution-plan.md
  - Name the consumer artifact directory `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/` that carried the consumption
  - Direct the operator back to the SEO workspace for verification re-crawl through `bun run integration seo-spider resolve`
  ```

  Bullet 1 opens with `Read` (not `reading`) so the stay assertions' `read\b` word boundary matches.

  The bullet-3 re-crawl line is unchanged from the current text. The "only after verification PASS" clause drops with the deleted sentence: the verify phase already gates progression (FAIL blocks finalize), so the finalize section repeating it is redundant (signpost 1a).
- D2 (locked by design): the intro sentence under `# Technical SEO Fix` is reworded from "record the consumption outcome" to "report the consumption outcome"; the Workflow diagram line `- record consumption outcome for the operator` becomes `- report consumption outcome for the operator`. No other line in either place changes.
- D3 (locked by design): `validate-orchestrator-work.ts` stays unchanged — finalize-record 1a rejects a `manual` guard branch. No `consumption.md` file is introduced. Blueprint frontmatter unchanged (phases, checkpoints, skills stay identical).
- D4 (plan choice): the proof is one new test in `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, placed immediately after the existing `consumption-finalize` test (the brief's "beside"), extracting the section through the existing `technicalSeoFixSection` helper at the same boundary. Assertions:
  1. negative: the lowercased section does not contain `run state`
  2. negative: no line of the section matches `/\brecord\b[^.\n]*\blog/i` (a `Record … logs` write instruction)
  3. positive: `/read\b[^.\n]*apply[^.\n]*log/i` matches — the read of the apply log stays
  4. positive: `/read\b[^.\n]*(verification|verify)[^.\n]*log/i` matches — the read of the verification log stays
  5. positive: the section mentions `execution-plan.md`
  6. positive: the section mentions `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/`

  Assertions 1–2 are the brief's stated proof and are red on today's text (the violation exists). Assertions 3–4 encode the brief's "the read of the apply and verification logs stays" condition that D1's rewrite can reachably break; assertions 5–6 encode the criterion's named sources D1 can reachably drop. What stays unproven mechanically: the actual reporting behavior at the checkpoint and the choice of report phrasing — read by the reviewing seat (B) per the brief.
- D5 (plan choice): proof command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` run from the worktree root — bun:test is the repo's configured runner (toolkits.typescript, `hooks:selftest` form), the `./` prefix is required (lesson 2026-09-13: an unprefixed path is a name filter that runs zero tests green), cwd is required because the tests read `.claude/workspaces` relative to `process.cwd()`.

## Read-first paths

- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — the file under change; `### consumption-finalize` at lines 119–122 today.
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — existing `consumption-finalize` checks at lines 249–255 and the `technicalSeoFixSection` helper at 229–237.
- `.claude/hooks/tests/manual-phase-close.test.ts` — consumer C4 at line 444: `consumption-finalize` stays the last phase and terminal on approval; holds automatically because frontmatter is unchanged, no edit.
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`decideSkillOutputPath`, logs branch ~257–271) — the write guard that refused the log write in #926; read for context only, never edited (D3).
- `learnings/LESSONS.md` — consulted; the applicable lesson is the 2026-09-13 `bun test` `./`-prefix rule, applied in D5.

## Needed interfaces

None new. The test uses only `bun:test`, `fs`, `path` and the file-local helpers already present in the test file. No credentials, no paid calls, no outside writes: `akrogon status seo-fix-finalize` shows no `Missing:` lines and the leaf declares no env inputs.

## File/criterion checklist

One unit, serial-solo: the run is serial-solo (implement A implements the plan itself, no workers).

### Wave 1 (sole wave, sole unit) — U1

Owns:
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — section `### consumption-finalize` rewrite (D1), intro sentence (D2), Workflow diagram line (D2)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — the proof test, committed first at planning

Shared test resources: none. Prerequisites: none. No other unit exists, so no parallelism question arises.

Docs affected, one line each:
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — the artifact under change, reworded in three places.
- No other doc is affected: a repo-wide search for `consumption-finalize` / `consumption outcome` / `run state` outside the blueprint finds no documentation referencing the finalize text (checked 2026-11-28 in the worktree).

## Done-criterion proof

### Criterion 1 — the `consumption-finalize` intent asks the main session to write nothing under `logs/` and no "workspace run state"; it tells the step to report the outcome at the checkpoint from the apply log, the verify log and `execution-plan.md`; the read of the apply and verification logs stays

- Mechanical behavior observed: the text of the `### consumption-finalize` section in the real blueprint on disk — the real boundary, read by the same `technicalSeoFixSection` extraction the existing tests use. Before state: the section holds "Record the consumption outcome in the workspace run state and logs only after verification PASS". After state: no `run state`, no `Record … logs` instruction, the log read and named sources present. Product failure caught: a regression re-adding the write ask that #926 showed is unwritable (the guard refuses every main-session write to `logs/`), or the rewrite silently dropping the log read the checkpoint report depends on.
- Proof command: `akrogon run-check --name plan-blueprint-cadence -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` from the worktree root. The runner (bun:test) exists at the leaf base; only test content is new in the test commit. No new proof machinery.
- Test name: `website/technical-seo-fix consumption-finalize asks for no logs or run-state write and keeps reading the apply and verification logs` in `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`.
- Size: seconds (the file's whole suite runs in ~60 ms). Rerun trigger: any edit to `technical-seo-fix.md` or the test file; no model-facing inputs, no recordings, no paid calls — the blueprint is not a recorded model input (design interpretation).
- Condition tracing against D1's rewrite (each condition the criterion states and where it can break):

  | Condition | Decision that can break it | Case or traced reason | Demonstrated |
  |---|---|---|---|
  | no `run state` write ask | D1 partial rewrite keeping "workspace run state" (rejected option 1c) | assertion 1 fails on the section | R1: today's text unedited — red, a1 fires; this is also the brief's required failing-on-today's-text proof |
  | no `Record … logs` instruction | D1 partial rewrite dropping only "run state" but keeping the logs ask | assertion 2 fails on the section | R2: today's text minus the `run state` phrase — a1 passes, a2 fires alone |
  | the read of the apply log stays | D1 dropping the apply-log read | assertion 3 fails when no apply-log read or mention remains | R4: final text with every apply-log mention removed — negatives pass, a3 fires |
  | the read of the verification log stays | D1 dropping the verification-log read | assertion 4 fails when no verification-log read or mention remains | R5: final text with every verification-log mention removed — a3 passes, a4 fires |
  | report sources include `execution-plan.md` | D1 rewrite omitting it | assertion 5 fails | R3: final text with `execution-plan.md` replaced — a1–a4 pass, a5 fires |
  | consumer folder named | D1 rewrite omitting it | assertion 6 fails | R6: final text minus the folder bullet — a1–a5 pass, a6 fires alone |

  Assertions 3–4 are regex approximations of a read instruction: they are smoke rails, and the substance of "the read stays" is judged by the reviewing seat per the brief's `(B)`. R7 is a control run over the full D1 final text, expected green end to end; it validates the plan's internal consistency and is discarded with the other temporary edits.

  Note on assertion ordering: bun's `expect` aborts the test at the first failing assertion, so one run can demonstrate only the earliest failing assertion; that is why the demonstrations sequence the violations rather than combining them.

  A count over compliant cases proves nothing; each demonstration above makes the violation itself. All temporary edits are made on the blueprint file only, never committed, and are discarded (`git checkout --`) before the test commit. The test file itself is never part of a temporary edit.
- Red-before-commit evidence, each run through `akrogon run-check`, logs under `implementation/` beside this file:

  | Run | Blueprint state | Outcome | Assertion demonstrated | Log |
  |---|---|---|---|---|
  | R1 | today's text, unedited | red, 1 fail / 12 pass | a1 fires: `Expected to not contain: "run state"`, fails at line 265 — the brief's required failing-on-today's-text proof | `check plan-finalize-R1-today: 1 implementation/check-plan-finalize-R1-today-1795883568820-42991.log` |
  | R2 | today's text minus the `run state` phrase | red, 1 fail / 12 pass | a2 fires alone at line 266: the `Record … logs` regex matches "Record the consumption outcome in the workspace logs …" | `check plan-finalize-R2-recordlogs: 1 implementation/check-plan-finalize-R2-recordlogs-1795883587534-44480.log` (a first identical run is `-1795883587398-44395.log`, same output) |
  | R7 | full D1 final text | green, 13 pass / 0 fail | control: the planned final text satisfies every assertion; also proves the file's 12 pre-existing tests stay green against the rewrite | `check plan-finalize-R7-finalgreen: 0 implementation/check-plan-finalize-R7-finalgreen-1795883603820-48417.log` |
  | R3 | final text, `execution-plan.md` replaced | red | a5 fires alone at line 269: `Expected to contain: "execution-plan.md"` — a1–a4 pass | `check plan-finalize-R3-noexecplan: 1 implementation/check-plan-finalize-R3-noexecplan-1795883610095-50039.log` |
  | R4 | final text, apply-log mentions removed | red | a3 fires at line 267: `Expected: true / Received: false` for the apply-log read regex — negatives and a4+ pass through | `check plan-finalize-R4-noapplyread: 1 implementation/check-plan-finalize-R4-noapplyread-1795883628522-52391.log` |
  | R5 | final text, verification-log mentions removed, apply read present | red | a4 fires at line 268: `Expected: true / Received: false` for the verification-log read regex — a3 passes | `check plan-finalize-R5-noverifyread: 1 implementation/check-plan-finalize-R5-noverifyread-1795883636789-53279.log` |
  | R6 | final text minus the consumer-folder bullet | red | a6 fires alone at line 270: `Expected to contain: ".spec/workspaces/website/user/technical-seo-fix/<site-slug>/"` — a1–a5 pass | `check plan-finalize-R6-nofolder: 1 implementation/check-plan-finalize-R6-nofolder-1795883643035-54196.log` |

  All temporary blueprint edits were discarded with `git checkout` before the test commit; the worktree blueprint is at its base state. The demonstrations are of violation states, so no red output was compared for equality with any other red.

## Negative: what this leaf does not do

- No change to `validate-orchestrator-work.ts` or any guard (design exclusion).
- No new file under any `.spec/` path; no `consumption.md`.
- No rename, removal or reordering of phases; frontmatter untouched.
- No re-recording: no recorded model input is affected (design interpretation; signposts 5 and 7 excluded).
- No `merge_checks` or whole-suite requirement: the brief names none and `akrogon.yaml` configures none.

## Restart boundaries

Not a slow-run leaf: total work is minutes; no restart boundaries needed.
