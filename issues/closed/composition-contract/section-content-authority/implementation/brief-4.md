# Sub-brief 4 — Composition spine test, stage 2/10 recordings, dev-assemble-batch contract (U4)

## 1. Goal

Create the composition-chain spine test (design "Composition chain spine"; brief criteria 9-10; plan D7-D8): `bun run hooks:selftest` runs stage 3 (real normalizer over a fixture family), stage 2 (replay of a recorded composer run), and stage 10 (replay of a recorded dev-assemble-batch worker run whose input entries are keyed by consumer ID). Unowned stages carry labelled stand-ins.

## 2. Acceptance criteria

1. NEW `.claude/hooks/tests/composition-spine.test.ts` plus `.claude/hooks/tests/fixtures/composition-spine/**`: a fixture family with writer markdown sections + a template composition exercising (a) one two-source section with an explicit `consumer` id, (b) one props-only stats section with `consumer` id, (c) one conditional combined section, (d) one plain single-source section.
2. Stage 3 (real): feeds the fixture composition sections through `dev-build-astro/scripts/lib/composition/content-authority.js` `normalizeContentAuthority` + `consumerId`; asserts each declaration yields its expected union and unique consumer ID, and per-edge consumer counts (props-only = 0 consumers).
3. Stage 10 (replay): a committed recording under `fixtures/composition-spine/recordings/stage-10/` captured from ONE real `dev-assemble-batch` worker run via `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, consumer dir `.temp/proof-34b/consumer`, model `claude-sonnet-5-5`. The run's input handoff carries page-data entries keyed by consumer ID; the replay asserts the recorded output pages place each entry in its declared section. A page-data join without the worker does not satisfy this — the recording is the proof the real worker honored the contract.
4. Stage 2 (replay): recording under `fixtures/composition-spine/recordings/stage-2/` from ONE real composer run (skill `design-create-compositions` on the fixture family, same launchSkillSession params) whose output uses the new declaration forms.
5. Stages 1,4,5,6,7,8,9,11,12: committed stand-ins (minimal committed fixtures, e.g. the planner manifest + composition JSONs) each labelled hand-written/stand-in per the design table's "Until it lands" rule; the test asserts this leaf's three owned stages only.
6. `fixtures/composition-spine/README.md` records per recording: source (skill + args), revision (git sha), date, exact capture command.
7. `dev-assemble-batch/SKILL.md` (:57-61 worker-reads/write-turn area and the joins sentence ~:84): entries join by consumer ID (`data.sections[<consumerId>]` / `data[<consumerId>]`), replacing the bare source-key wording.
8. `bun run hooks:selftest` passes end-to-end including the new spine test.

## 3. Read-first

- `issues/open/composition-contract/section-content-authority/{brief,design,plan}.md`
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SkillLaunch`, `SessionRecord`, `checkChildTier`
- `.claude/skills/dev-build-emdash/test/spine.test.ts` + `test/recordings/emdash-launch/README.md` — spine/replay/README conventions to copy
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` — launchSkillSession usage under bun:test
- `.claude/skills/dev-assemble-batch/SKILL.md` (full, 91 lines)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (:203-248, 296) — the consumer-ID join the worker follows
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` — stage-3 import
- `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` — hermeticity rules the new test must respect
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / owned paths

`.claude/hooks/tests/composition-spine.test.ts`, `.claude/hooks/tests/fixtures/composition-spine/**`, `.claude/skills/dev-assemble-batch/SKILL.md`. Consumes (reads only): `content-authority.js`, extractor behavior, page-assembly contract — all landed from U1+U3 on lane HEAD.

Recording recipe (binding): a scratch driver script (kept under `fixtures/composition-spine/scripts/` so the README capture command is reproducible) calls `launchSkillSession({consumer:'/abs/.temp/proof-34b/consumer', prompt:<handoff-style prompt for dev-assemble-batch with consumer-ID-keyed page data>, model:'claude-sonnet-5-5', effort:'medium', skipPermissions:false})`, saves `SessionRecord` + produced page files into `recordings/stage-10/`; same pattern for the composer (stage-2). Verify each recording's child passes `checkChildTier` (Sonnet passes; if the recording fails the tier check, report it — do not hand-patch).

## 5. Do-not

- No changes to `extract-template-family.ts`, `verify-composition-coverage.js`, `content-authority.js`, `design-create-compositions/**`. Defects there are mismatch returns.
- Recordings are never hand-patched: if output is wrong, re-record or report a mismatch.
- No network calls beyond the two recorded `claude -p` sessions; the spine test itself must be hermetic (replay only).
- Do not add package.json scripts; `hooks:selftest` auto-discovers the test file.
- Return a mismatch with evidence rather than widening scope; exception: a revised brief from A.

## 6. Steps

1. Read session-trace + the two reference tests; check `hooks-selftest-hermeticity` constraints.
2. Build the fixture family under `fixtures/composition-spine/` (writer markdown + template composition + expected page-data entries keyed by consumer ID + a minimal handoff JSON for the assembly worker).
3. Update `dev-assemble-batch/SKILL.md` join wording FIRST — the stage-10 recording must capture the new contract.
4. Write the capture driver; run it twice (composer, assembly worker); save recordings + README provenance (source/revision/date/command).
5. Write `composition-spine.test.ts`: stage-3 real assertions + stage-2/stage-10 replay assertions + stand-in labels for unowned stages.
6. Run §7; paste output.
Advisory size: ~4 code files + fixtures/recordings, ~40 turns plus two model runs.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test .claude/hooks/tests/composition-spine.test.ts
bun run hooks:selftest   # final: whole suite still green
```

## 8. Done-when, evidence, report

All §2 criteria green; `hooks:selftest` passes; recording provenance in README; one commit in the given worktree. New test/fixture files need no `Test-Change:` trailer.

Changed files and reasons: `.claude/hooks/tests/composition-spine.test.ts` (12-stage table + stage 2/3/10 replay assertions), `.claude/hooks/tests/fixtures/composition-spine/` (fixture `family/`, `stages.json`, real-session `recordings/stage-2/` and `recordings/stage-10/` + README, `scripts/capture.ts` driver), `.claude/skills/dev-assemble-batch/SKILL.md` (consumer-ID join wording, criterion 7)
Tests run: `bun test ./.claude/hooks/tests/composition-spine.test.ts` — 19 pass; `bun run hooks:selftest` — 2246 pass; `bun run hooks:typecheck`, `hooks:parity`, `contracts:verify` — pass
Known limitations: recordings' `meta.json.revision_hint` predates the containing commit (recordings must precede commit); stage-10 run used `mode: direct` handoff (blueprint phase state absent in consumer); stage-6 stand-in is script-backed in-test, not recorded; consumer dir `.temp/proof-34b/consumer-spine` is lane-scoped sibling of the brief's consumer to avoid concurrent-lane collisions
Unverified criteria: none

