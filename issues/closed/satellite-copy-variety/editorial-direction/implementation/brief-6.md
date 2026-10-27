# Worker brief 6 — fixture brief fields (baseBrief + VALID_BRIEF)

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u6`
Unit: U6 (plan decision D8; criterion support for C2)

## 1. Goal

Hand-written brief fixtures gain the new `direction` and voice fields so
they stay valid under the tightened `page-brief.schema.json` and keep the
assembly/schema suites honest.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` stays green end to end (74 tests) after the edits.
2. `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` stays green after the edits.
3. `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` stays green (its `writeBrief` helpers get the same fields only if their consumers need them — check `finalize-network.ts`/`verify-network.ts` read paths first; add only where a consumer reads the fields).

## 3. Read-first

- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — `baseBrief` (~line 82) gains `direction`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed`. `page-kind-brief-fields.test.ts` and `live-plan-run.ts` write real briefs through prep — no fixture edits there.
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — `VALID_BRIEF` (~line 21) and its `VALID_BRIEF_WITH_UPDATE` spread.
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — `writeBrief` helper (~325) and the inline brief at ~564.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — the new required fields and the `direction`/`voice_seed` shapes (direction = `{reader_purpose:string, required_facts:string[], section_intents:string[]}`; voice_seed = `{sentence_length_band:object, formality:int, clause_depth_target:int}`).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` `repairBrief` and `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — whether they read `direction`/voice fields off stored briefs (spread copies don't need fixtures updated; reads do).

## 4. Change list

- `assemble-page.test.ts` `baseBrief`: add `direction: { reader_purpose: 'A Tucson homeowner comparing plumbing work gets a grounded answer here.', required_facts: ['the named Tucson conditions', 'the linked sources behind claims'], section_intents: ['open on the reader problem', 'show what the evidence says', 'close on the next step'] }`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed: { sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 }, formality: 3, clause_depth_target: 2 }` — plausible fixture values, no transition-pool keys.
- `content-batch-schemas.test.ts` `VALID_BRIEF`: same additions (its `VALID_BRIEF_WITH_UPDATE` spread inherits).
- `finalize-network.test.ts` brief fixtures: add the same fields ONLY where the code under test reads them; otherwise leave (schema validity is checked only by `validateBriefSchema` at prep write time, not by finalize/verify reads).
- Do not touch `verify-network.test.ts` `writeBrief` — it already carries the fields (BRIEF_VOICE/briefDirection, landed in the seeding commit).

Commit message must end with `Test-Change:` trailers — one per changed
existing test file — naming what was added and that no existing expectation
changed, e.g. `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts implement worker U6: baseBrief gains direction/voice fields the new schema requires; no existing expectation changed`.

## 5. Do-not

- Do not change any assertion, expectation, or expected output.
- Do not touch product code (`scripts/`) or `data/*.schema.json`.
- Do not edit `direction-gate.test.ts`, `direction-instructions.test.ts`, `direction-fixture.ts`, `verify-network.test.ts`, `prepare-briefs.test.ts`, `client-voice-spine` fixtures or recorded briefs — owned elsewhere or already correct.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because only the two named fixture helpers need the fields and schema/test contracts belong to committed code.

## 6. Steps

1. Read `page-brief.schema.json` required/properties (post-U4 shape is on the lane).
2. Edit `baseBrief` and `VALID_BRIEF`.
3. Check finalize-network consumers; edit its fixtures only if a read exists.
4. Run the commands in section 7 until green.

Advisory size: ~2-3 files, under ~12 turns.

## 7. Commands

`akrogon run-check --name 'u6-assemble' -- bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
`akrogon run-check --name 'u6-schemas' -- bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`
`akrogon run-check --name 'u6-finalize' -- bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`

## 8. Done-when, evidence, report

Section-2 criteria green, commit id with `Test-Change:` trailers, changed
files and reasons, run-check cite lines, limitations and unverified
criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
