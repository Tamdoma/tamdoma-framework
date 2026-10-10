# Plan: copy-review-step

Debate: no. Synthesized by slot A from brief.md, design.md and the live worktree at d112fde3a. All four writing-brief dependencies show `phase: merged`, and their output is in this branch.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/guides/creating-skills.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_template/SKILL.md`
- Writer briefs (the review's rule, read whole and never copied):
  - website `.claude/skills/write-content/libraries/writer-brief.md`. Approved marker forms are at :48-67.
  - landing `.claude/skills/write-draft-landing-copy/SKILL.md` `## Writer brief` (:87-94)
  - pitch `.claude/skills/write-draft-pitch-copy/SKILL.md` `## Process` (:54-62)
  - satellite `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief` (:31-38)
- Voice order: `.claude/skills/_shared/business-data-discovery.md:11`. Website `source_paths`: `write-content/subroutines/prep/init-manifest.md:59,84-115`, `write-batch/SKILL.md:36-39,70,72,84`.
- Write authority: `hook-state-tracking.ts:52-74,941-978`, `validate-orchestrator-work.ts:222-279,350-383`, `generate-skill-deps.ts:64-89`.
- Satellite hash chain: `write-satellite-content/scripts/assemble-page.ts:1-25,425,552-575`, `finalize-network.ts:1-11,195-235`, `verify-network.ts:424-482`, `write-satellite-batch/SKILL.md:73,88`.
- Verify phases:
  - `test-verify/SKILL.md:26,124-126,197-203`
  - `test-verify/subroutines/verify/content-writing-coverage.md`
  - `write-satellite-content/subroutines/phases/verify.md:41-43`
- Spine and live runs:
  - `.claude/hooks/tests/client-voice-spine.test.ts`. Stage 5 todo is at :713-715. Website structural checkers are at :556-604.
  - `fixtures/client-voice-spine/replay.ts`
  - `fixtures/client-voice-spine/scripts/capture-website.ts`. Cost tee is at :464-534, cleanup at :734-759, hiding the replay test at :73-79,255.
  - `capture-landing.ts`, `capture-stage-4-pitch.ts`, `.claude/workflow/scripts/record-satellite-write-stage.ts`
  - `lib/session-trace.ts:215-248`, `lib/satellite-replay-consumer.ts:120-174`
  - `effort-guard.ts:128-130,162-178`, `run-batch-lane-trace.ts:488-491,604-621`
- Pins: `contracts-verify.ts:414-484,520-641,1028`, `.claude/hooks/tests/skill-effort-pins.test.ts:9-45,147,152`
- Lessons: LESSONS.md lines 50, 106, 165, 172 and 179 (history files named there).

## Decisions

- **D1 Skill identity.**
  - The skill is `write-review-copy` under `.claude/skills/write-review-copy/`.
  - Frontmatter: `workspace: writing`, `output-type: log`, `context: fork`, `argument-kind: handoff`, `allowed-tools: [Read, Write, Edit, Glob, Grep, Bash]`, starting pin `model: claude-opus-5-5`, `effort: medium`.
  - Why `write-` and not `test-`: `context-build.ts:243-245` injects `principles-test.md`, whose rule is "Report, Don't Fix", and that contradicts in-place edits. The `write` category has no principles file, so the writer brief alone is the rule.
  - The skill has no `produces` entry. The writer stays the producer, and the edit log is the skill's own log lane.
- **D2 Routes.**
  - `routes:` has `default`, which is required by `skill.schema.yaml:190-202` and points to website, plus `website`, `landing`, `pitch` and `satellite`.
  - Each route loads one lane subroutine, `subroutines/lanes/<lane>.md`. A subroutine holds only that lane's input mapping, the voice owner, the structure it must keep and its exit command.
  - The four lenses, the edit rules and the log format live once in SKILL.md.
  - Every blueprint phase names its route explicitly.
- **D3 Phases.** Each insert is `skill: write-review-copy`, `checkpoint: false`, `route: <lane>`, with no `repairs_with`.

  | Blueprint | Phase | After | Before |
  |---|---|---|---|
  | LBW, NBW, ECOM | `content-writing-review` (route `website`) | content-writing-finalize | content-writing-verify |
  | landing | `copy-review` (route `landing`) | copy-execution | copy-verify |
  | pitch | `pitch-copy-review` (route `pitch`) | pitch-copy | narration-synthesis |
  | satellite-network-v2 | `content-review` (route `satellite`) | content-finalize | content-verify |

  `content-quality-check` stays after content-writing-verify until copy-gates-cleanup removes it.
- **D4 Handoff inputs.** These are `inputs.required` in SKILL.md:
  - `phase_handoff_path`
  - `previous_phase_handoff_path`: the writer phase's handoff. The review locates pages, the manifest, `output_path`, `network_root`, `business_data_path` and `source_manifest_path` through it, following the test-verify pattern.
  - `writer_brief_path` and `writer_brief_section` (empty for website, where the brief is the whole file). These are set as literal phase `inputs:` in each blueprint, so the brief has one home and no copy.

  Optional inputs: `business_data_path` (required on the pitch route; it is the agency folder per handoff-tests Q2-2a) and `voc_research_path` (read when the file exists).

  Lane voice sources:
  - website: each unit's manifest `source_paths`, in order
  - landing: `brand/approved-copy.md`
  - pitch: `<business_data_path>/brand/approved-copy.md`, then `voice.md`
  - satellite: the brief JSON's `editorial_identity`

  Fact sources: the business folder records, the pitch source manifest and the satellite dossier/brief.
- **D5 Write authority.**
  - The review handoff sets `outputs.deliverable_dir` to the writer's deliverable root:
    - website: the pages dir
    - landing: `deliverables/writing/landing-page-copy/<project>/`
    - pitch: the directory of `output_path`
    - satellite: `network_root`
  - `outputs.log_path` is `logs/writing/write-review-copy/<date>-<project>-<phase>.md`.
  - The live declared-output window (`hook-state-tracking.ts:52-74`) is the only grant. No validator change is needed.
  - The next verify phase reads the review handoff as its `previous_phase_handoff_path`, so the review handoff carries the writer's deliverable keys unchanged.
- **D6 Lens and edits.** For each passage, the skill asks the brief's four questions, with Seven Sweeps as the reader's lens.
  - It edits concrete defects in place.
  - A claim with no backing record is removed or narrowed to what the record supports, never left with a note.
  - Approved text is never edited:
    - website: inside either approved-marker form
    - landing and pitch: lines quoted from the exact-wording part of `approved-copy.md`
  - Titles are never edited: website frontmatter and meta-mapping titles, the landing `**Page Title:**` line, the satellite frontmatter `title`.
  - Pitch edits touch only `sections[].headline`, `body` and `narration`.
- **D7 Log format.** The skill writes one log at `log_path` with these sections:
  - `## Edits`: one row per edit with page, lens, passage before, passage after, the conflicting source or brief line (as path:line or brief heading), and reason.
  - `## Approved-text conflicts`: page, approved passage, conflicting record, reason.
  - `## Handoff Notes`: taste remarks. These follow the `- Completed / - Decisions / - Open` convention.

  The reply ends with one `APPROVED_TEXT_CONFLICT <page>` line per conflict, the existing write-batch convention (`write-batch/SKILL.md:84`), so the operator sees it at phase completion. There is no repairs.json, no gate-repairs entry and no repair loop.
- **D8 Batches.** Website pages are reviewed in batches inside one session. A batch groups sibling pages of one `page_type`, up to 8 pages. Siblings are compared within a batch for repeated passages. A type with more than 8 pages carries its distinctive passages forward into the next batch of that type.
- **D9 Satellite hash re-binding.** `verify-network.ts:470-482` fails any page whose body hash differs from its evidence and manifest. So the satellite route does not edit `pages/<slug>.md` directly. Per page it:
  1. edits `bodies/<slug>.body.md`, keeping the `[[BODY_LINK_HOST]]` sentinel and every dilutor link target;
  2. updates the evidence draft's `claim_bindings` for changed numbers and its `anchor_judgments_body_sha256`;
  3. runs `assemble-page.ts <brief_path> <body_path> <evidence_path>` until it prints `ASSEMBLY_OK`.

  After all pages, it runs `finalize-network.ts <network_id>` once, so `weave-manifest.json` rebinds. Generation provenance records the review session's own `session_id` and `tool_use_id`, since that session produced the final body.
- **D10 One shared preservation check.** `write-review-copy/scripts/check-review-edit.ts` is used by both the skill's exit step and the spine (lesson 106: share one function between writer and checker).
  - `record <lane> <target> <out>` writes a before record beside `log_path` (`<log stem>.before.json`).
  - `check <lane> <target> <before>` compares and exits 1 with `REVIEW_EDIT_FINDING <kind> <page> <detail>`.
  - Pure functions per lane:
    - website: frontmatter, section-marker sequence, one METADATA delimiter, and approved spans byte-identical with the same count
    - landing: `##` heading sequence and the `**Page Title:**` line
    - pitch (the pitch-native schema check for criterion 4): the JSON parses; every non-prose field, section id, order and `markdownFields` deep-equal; `headline`, `body` and `narration` are non-empty strings
    - satellite: frontmatter `title`, the sentinel count in each body, and the set of dilutor link targets
  - On a finding, the skill fixes its own edit and reruns the check. If it still fails, it halts with the finding. There is no restore fallback.
- **D11 Counts and indexes are derived (criterion 6).**
  - Effort counts:
    - `skill-effort-pins.test.ts` imports `EFFORT_ORACLE` (already exported, `contracts-verify.ts:428`) and the skill directory listing.
    - Expected model and effort per skill become `oracle[name] ?? default`.
    - The literal totals at :147 and :152 are deleted, along with the duplicate sets (:9-45) and their toEqual at :157.
    - The test keeps asserting that every SKILL.md has a parseable pin equal to its expectation.
  - New oracle basis:
    - `contracts-verify.ts` gains basis kind `operator-2026-10-07`, a frozen `OPERATOR_2026_10_07` list, the matching branch at :616-638 and an override parameter in `verifyContracts`, with tests.
    - The `write-review-copy` row records its final pin on that basis (decision writer-model Q2-2a).
  - Phase indexes and counts:
    - Literal phase indexes and counts after the insertion points are replaced by a name lookup, `phaseIndexOf(blueprintPath, name)`, built on `parseBlueprintPhases`.
    - The numeric `#` column is dropped from the Phase Index tables in LBW, NBW and landing. ECOM already uses alphanumeric ids.
    - The phase counts in the stale "Complexity: N phases" lines and in satellite's "fifteen-phase" line are removed.
  - PCC rows:
    - In each blueprint, the existing writer→verify row is repointed to writer→review. It keeps its failure code and its id is renamed.
    - A new review→verify `handoff-schema` row is added with the next unused code: PCC-LBW-031, PCC-NBW-043, PCC-ECOM-043, PCC-LAND-033, PCC-PITCH-009, PCC-SAT2-018. `checkDuplicateFailureCodes` confirms each is unique.
  - Nothing is renumbered.
- **D12 Pin test (criterion 5).**
  - Driver: `fixtures/client-voice-spine/scripts/capture-review.ts --case pin-test --packet <dir>`.
  - The packet is written by the implementing agent under `.temp/client-voice/copy-review-step/packet/`. It is never committed, and it is distinct from the committed lane plants in D13. Per lane it holds one planted page and one known-acceptable page. Plants cover sense, wrong record (an unsupported claim and a source-context error), a repeated sibling passage, wrong voice, a brief miss, and approved text with a defect. The approved-text plant applies to website, landing and pitch; pitch gets a scratch `approved-copy.md`.
  - Consumers: three, `pin-opus55-medium`, `pin-opus55-high` and `pin-sonnet55-medium`. Each is built from clean HEAD before the first session. The replay test and fixtures are deleted from each consumer (lesson 179). In each consumer, `write-review-copy/SKILL.md` frontmatter is rewritten to that pin. `availableModels` holds both models. Env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL`.
  - Sessions: four lane sessions run one after another per consumer. The lane's workspace state is written and the lease released before each.
  - Per session, the driver records:
    - `checkChildTier` (it must pass, so every child is `verified`)
    - `total_cost_usd` and `modelUsage` from the teed `claude -p` JSON
    - wall time
    - the mechanical plant results: plant strings gone, approved bytes identical, the known-acceptable page byte-identical, `check-review-edit.ts` passing
  - The agent then judges meaning, voice, supported corrections and new defects from the log and diffs, and writes the table to the implementation report.
  - Pin choice: the lowest `total_cost_usd` among passing pins. With no passing pin, the leaf stops, runs `akrogon phase copy-review-step failed`, and sends the table to the operator.
- **D13 Spine stage 5 (criteria 2-4, 7).**
  - Driver case: `capture-review.ts --case record`, one consumer `record-<final pin>`.
  - Each lane's input is its stage-4 recording plus the committed plants from `fixtures/client-voice-spine/review-plants.ts`, applied by the pure function `applyReviewPlants(lane, files)`.
  - Stage-4 recordings: website `website/happy/`, landing `landing/happy/`, pitch `recordings/stage-4-pitch/accept/`, satellite `satellite-write/recording/`. Satellite is placed into the consumer through `placeSeed`/`rewriteConsumerPaths`.
  - The driver records the four review sessions, then real post-review verify sessions: website `test-verify` route `writing`, landing `test-verify` copy-verify. It writes them under `fixtures/client-voice-spine/review/<lane>/` with `meta.json` fields `capture_command`, `source_revision`, `recorded_at`, `pin`, `claude_version`, `sessions[]`.
  - The stage-5 `describe` replaces the todo at :713-715, per lane:
    - **(a)** the recorded `before` equals `applyReviewPlants(stage-4 output)`
    - **(b)** `checkChildTier` passes at the final pin from the child transcript
    - **(c)** `check-review-edit.ts check` passes, real
    - **(d)** each planted defect string is gone, and each brief-miss element is present
    - **(e)** each plant has an `## Edits` row naming its page with non-empty passage, source and reason
    - **(f)** the approved plant is byte-identical and listed under `## Approved-text conflicts`, with an `APPROVED_TEXT_CONFLICT` reply line
    - **(g)** the known-acceptable page is byte-identical
    - **(h)** post-review verify:
      - website: the stage-4 structural checkers rerun on reviewed pages, plus the recorded test-verify verdict PASS with its tier
      - landing: the recorded copy-verify PASS with its tier
      - satellite: `verify-network.ts` real, exit 0, on the recorded post-review network
      - pitch: `check-review-edit.ts check pitch` real
  - The `spine checkers` block gains fail-first cases: a mutated approved span, a changed pitch structured field and a reinserted planted claim each turn red.
  - No stand-in exists for stage 5 (see N2), so nothing else is deleted.
- **D14 Phase-list consumers.** Name lists that enumerate satellite phases gain `content-review`:
  - `test-satellite-network-blueprint.ts` `expectedPhasesV2`; `satelliteV2SkillNames` gains `write-review-copy`
  - `run-satellite-live-replay.ts` PHASES
  - `check-satellite-live-replay.ts` EXECUTED_PREFIX and its test events
  - `record-satellite-write-stage.ts` and `run-satellite-update-replay.ts`: `advanceOrdinary('content-finalize','content-verify')` becomes two advances through `content-review`

  Those live scripts are not run in this leaf.

## Notes for review

Notes N1, N2 and N4 record where the design and the live code disagree. The design wins in each case.

- **N1** The design lists `client-pitch-presentation-config.json` as owned. It has no phase list (17 lines: checkpoints, concurrency, mode defaults), and the new phase is not a checkpoint, so it stays unchanged.
- **N2** The design says to delete stage 5's diagnostic stand-in. None exists; stage 5 is a `test.todo`. D13 replaces the todo.
- **N3** `whole-skill-mockup-refine.md:63,186` forbids refine from writing the writer deliverable. That rule is scoped to refine. The locked design has the review edit in place, so D5 uses the declared-output window.
- **N4** The design says satellite edits "keep injected links and assembly markers". Live, the page hashes are bound to evidence and the manifest. D9 keeps both by editing the body and re-running assembly and finalize.
- **N5** `launchSkillSession` drops cost. The driver tees `Bun.spawn` stdout exactly as `capture-website.ts:464-534` does.
- **N6** `total_cost_usd` includes the constant sonnet/high parent. The table also records per-model `modelUsage`. For the Sonnet reviewer pin, parent and child share one model key and cannot be split. Selection still uses `total_cost_usd` (handoff-tests Q1-1a). The parent cost is identical across pins.
- **N7** voc-research-step and copy-gates-cleanup also touch the pin test, the oracle and the LBW lists. Whichever merges first lands D11's derivation, and the others rebase onto it. No ordering is required for execution.

## Interfaces

```ts
// write-review-copy/scripts/check-review-edit.ts
export type ReviewLane = 'website' | 'landing' | 'pitch' | 'satellite';
export type EditFinding = { kind: string; page: string; detail: string };
export type LaneRecord = { lane: ReviewLane; pages: Record<string, PageInvariants> };
export function recordLane(lane: ReviewLane, target: string): LaneRecord;
export function compareLane(before: LaneRecord, after: LaneRecord): EditFinding[];

// fixtures/client-voice-spine/review-plants.ts
export type Plant = { lens: 'sense' | 'record' | 'context' | 'repeat' | 'voice' | 'brief' | 'approved';
  page: string; inserted: string; expect: 'removed' | 'present' | 'byte-identical' };
export function applyReviewPlants(lane: ReviewLane, files: Record<string, string>): { files: Record<string, string>; plants: Plant[] };

// shared test helper (location chosen beside parseBlueprintPhases consumers)
export function phaseIndexOf(blueprintPath: string, phaseName: string): number;
```

## Checklist

### Wave 1

- **U1 Skill** (owns `.claude/skills/write-review-copy/**`, `.claude/hooks/tests/review-copy-edit.test.ts`; no shared resource; no prerequisite)
  - [ ] SKILL.md covers D1, D2, D4, D6, D7 and D8. It includes the required sections, the ten inject-context lines, a `## Subroutines` catalog and `kit/quickref.md`.
  - [ ] `subroutines/lanes/{website,landing,pitch,satellite}.md` cover D4, D9 and D10.
  - [ ] `scripts/check-review-edit.ts` implements D10.
  - [ ] `review-copy-edit.test.ts` holds one passing and one fail-first case per lane, using the stage-4 recordings as before inputs.
  - [ ] `bun run skills:scan`, `sections:scan`, `skills:typecheck` and `generate:deps` pass, with no `content_path` producer change in `skill-dependencies.yaml`.
- **U3 Derived phase indexes** (owns phase-actor.test.ts, hook-state.test.ts, refine-writer-sync-gate.test.ts, user-phase-gate.test.ts, manual-gate-entry.test.ts, resolve-gate.test.ts, `test-satellite-network-blueprint.ts` (:300 slice only), run-variant-count-proofs.ts, run-lookup-tools-proof.ts, plus the `phaseIndexOf` helper; no shared resource; no prerequisite)
  - [ ] Every literal index and count after the insertion points is replaced by `phaseIndexOf`, including `phase-actor.test.ts:102,281` and `slice(12)`.
  - [ ] All of these pass on the unchanged blueprints first.

### Wave 2 (needs U1; U4 also needs U3)

- **U2 Pins and oracle** (owns `contracts-verify.ts`, `contracts-verify.test.ts`, `skill-effort-pins.test.ts`; no shared resource; needs U1)
  - [ ] D11 effort counts derived and the new basis kind added.
  - [ ] Oracle row `write-review-copy` added at opus/medium on basis `operator-2026-10-07`.
  - [ ] Fail-first: a skill pinned `high` with no row fails `non-medium-without-basis`. A row with an unknown operator decision fails `unknown-operator-basis`.
- **U4 Blueprints and lists** (owns the six blueprints, D14 files, `docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/hooks/tests/review-phase-placement.test.ts`; no shared resource; needs U1 for routes and U3)
  - [ ] Each blueprint gets the D3 phase entry with its D4 phase `inputs:`. It also gets D11's PCC row pair, a Phase Index row without numbers, diagram and prose lines, and handoff-section lines naming the review.
  - [ ] Stale phase counts removed.
  - [ ] `review-phase-placement.test.ts` checks, by name, the six placements, skill, route and the brief-path inputs.

### Wave 3 (needs U1-U4 committed; shared resource: the operator's Claude Code login and `.temp/client-voice/copy-review-step/`)

- **U5 Pin test, recording, spine stage 5** (owns `capture-review.ts`, `review-plants.ts`, `fixtures/client-voice-spine/review/**`, the stage-5 and checker blocks of `client-voice-spine.test.ts`, the final pin in `write-review-copy/SKILL.md` and its oracle row; needs U1-U4)
  - [ ] Write the driver and plants. Write stage 5 against absent recordings; it must fail with "recording missing", never skip.
  - [ ] Commit, then run `--case pin-test` once (D12) and write the table to the implementation report.
  - [ ] If the chosen pin differs from opus/medium, commit the frontmatter and oracle-row change only.
  - [ ] Run `--case record` once at the final commit and commit the recordings.
  - [ ] Compare re-recorded tracked files against `.claude/hooks/checksums.json` and refresh affected entries (lesson 172).
  - [ ] Clean up and run the absence check.

### Docs

- `docs/reference-index.md:5`: drop the hand-kept skill count.
- `.claude/docs/llm-context.md:67-68`: add one `write-review-copy` line.
- The six blueprints' prose (in U4). No other agent or human doc is affected.

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun when |
|---|---|---|---|---|
| 1 placement and inputs | `bun test --isolate .claude/hooks/tests/review-phase-placement.test.ts` and `bun run contracts:verify`; D13 (a), with recorded handoffs that passed `validateHandoff` at capture | phase missing or misplaced, unknown route, PCC row unclassified, review handoff without brief, voice or facts | seconds | blueprint or SKILL.md routes change |
| 2 edits fixed and logged | D13 (d) and (e) in `bun run hooks:selftest`; agent judgment of supported corrections in the report | planted defect survives, unlogged edit | minutes | recording re-captured |
| 3 approved text and clean pages | D13 (f) and (g); `review-copy-edit.test.ts` | approved bytes changed, approved conflict not flagged, clean page altered | seconds | check script or recordings change |
| 4 lanes still verify | D13 (h); `bun test --isolate .claude/hooks/tests/review-copy-edit.test.ts` | broken frontmatter, markers or METADATA; stale satellite hashes or links; pitch structure drift | minutes | lane verify or check script changes |
| 5 pin test | `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case pin-test --packet .temp/client-voice/copy-review-step/packet` | wrong pin chosen, child effort `mismatch`, no passing pin | hours | any skill prose or script change after the run (restart boundary RB1) |
| 6 oracle, no hand counts | `bun test --isolate .claude/hooks/tests/skill-effort-pins.test.ts .claude/hooks/tests/contracts-verify.test.ts`, the U3 tests, `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`, `bun run contracts:verify` | missing or stale oracle row, literal count or index left, duplicate PCC code | seconds | pin, oracle, blueprint phase list change |
| 7 spine stage 5 | `bun run hooks:selftest` (checks `selftest`) | stage 5 blocked or replay drift, tier unproven | minutes | recording or spine change |
| all | `bun run hooks:typecheck`, then checks `parity`, `contracts`, `test` | type or parity drift | minutes | any commit |

Restart boundaries:
- **RB1** The pin test runs on the commit where skill prose, lane subroutines and the check script are final. Changing any of them reruns it once.
- **RB2** A pin-only commit (frontmatter and oracle row) reuses the RB1 table, because the winning consumer already ran that exact skill text. It re-runs only `--case record`.
- **RB3** A failed session keeps its partial evidence under `.temp/client-voice/copy-review-step/failures/` until the attempt ends. The rerun starts from the failed case, not from wave 1.

Cleanup is the same on success and failure: delete `.temp/client-voice/copy-review-step/` and remove `~/.claude.json` trust entries under it. Then run the grant's absence check: `test ! -e .temp/client-voice/copy-review-step` and `jq -r ".projects | keys[]" ~/.claude.json` shows no path under it.

## Grants and credentials

- **Grant used:** operator 2026-10-07, the implementing seat on the operator's Claude Code login. It covers `claude -p` on claude-sonnet-5-5 and claude-opus-5-5 for the three-pin test, the stage-5 recording and scratch cleanup. Bounds: each run once on the final commit, reruns only after a code fix, no parallel copies.
- **Consumers used:** 4 of the 6 granted: three `pin-*` and one `record-*`.
- **Credentials:** the design names no credential variable, and `akrogon status copy-review-step` shows no `Missing:` lines. There is no blocker.

## Open limitations

- Defects nobody planted, and real client acceptance at lens-client-review, stay unproven.
- One recording per lane. The satellite proof covers a create cycle. Re-running `finalize-network.ts` after review during an update cycle is unproven.
- Meaning and voice preservation is agent-judged per run, never asserted on wording in committed tests.

## Implementation notes (2026-10-09)

- IN1 (refines D11, Interfaces): `phaseIndexOf` is not a shared module. Each test that needs a real index uses a file-local lambda over `parseBlueprintPhases(<name>)`, the existing pattern at `analytics-config-contracts.test.ts:185`. Only literals that equal a real blueprint index at or after an insertion point are converted. Stale literals that already rely on the validate-phase-sequence name remap stay.
- IN2 (refines U1): new tests live under `.claude/hooks/tests/` so `bun run hooks:selftest` (checks `selftest`) runs them, as the writing-brief leaves' `website-writer-*.test.ts` do.
- IN3 (refines U5): a worker writes the driver, plants and stage-5 test code. A, as the implementing seat named in the grant, runs `--case pin-test` and `--case record` itself, judges the runs, and commits the pin and recordings. No worker spawns `claude -p`.
- IN4 (refines D10): targets per lane. website: the pages dir. landing: the project copy dir. pitch: the `pitch-copy.json` path. satellite: `network_root`, scanning `*/04-content/{bodies,pages}`.
- IN5 (refines D12, D13): `applyReviewPlants(plants: LanePlants, files)` takes the plant set rather than a lane, so the committed `REVIEW_PLANTS[lane]` and the uncommitted pin-test packet (`<packet>/<lane>.json`, same `LanePlants` shape) share one function. A pure `plantResults(plants, after)` is the single plant check used by the driver and stage 5. `PlantExpect` has `gone`, `present`, `approved_unchanged` and `at_most_once` (for the repeated passage). The driver gains `--case cleanup`, which runs the grant cleanup and absence check after A has judged the pin-test evidence.

## Implementation notes (2026-10-09, check.fix round 1)

- IN6 (refines D14, from review A F2 / review B F1): `run-satellite-live-replay.ts` runs `content-review` as a real `write-review-copy` session on the blueprint's own phase inputs, and `check-satellite-live-replay.ts` requires its events to belong to that dispatch (`review-not-dispatched`). `record-satellite-write-stage.ts` keeps its bare advance, because it records stage 4 writer output that stage 5 consumes unreviewed. `run-satellite-update-replay.ts` keeps its bare advances, because no checker reads its phase order, and the update-cycle review stays the open limitation below. The live replay is still not run in this leaf, because it is outside the operator 2026-10-07 grant.

## Implementation notes (2026-10-09, check.fix rounds 2-4)

- IN7 (refines D12): the write-review-copy pin is claude-opus-5-5/medium by the operator decision of 2026-10-09 (design.md, round 3 blocker). For this leaf that decision overrides the cheapest-passing-pin result of P8.
- IN8 (refines D13): the committed website plants check only `areas-served` of `summit.md` for acceptable text. The stage-4 page repeats its station and parking facts at `summit.md:15` and `:33`, and SKILL.md Step 4 makes that repeat a defect the review fixes.
