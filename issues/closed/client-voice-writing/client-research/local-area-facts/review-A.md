# Review A: local-area-facts

- Base: `e8b66d89ce39562fb855543292d026f2d3cce298`
- Reviewed head: `751a42d5d`
- Verdict: **fix**

## Verification

- Evidence reused from implementation/report.md, unchanged head:
  - selftest exit 0: 3442 pass, 0 fail, 144 s
  - typecheck 0
  - parity and contracts 0
  - the 8 changed test files: 215 pass
  - verify-libraries PASS
- Code read:
  - `allocate-area-facts.ts` and `check-local-facts.ts` in full
  - the write-research-voc SKILL.md, library, quickref and both new subroutines
  - the LBW blueprint
  - `extract-unit-specs.md`, `contracts.md` and the four unit files
  - the review lane `website.md`
  - the stage 2 local and stage 3 area_facts describes in `client-voice-spine.test.ts`
  - the test names in `area-facts-allocation.test.ts`, `research-route.test.ts` and `local-area-facts.test.ts`
- The allocator matches D6:
  - Held ids are taken only from specs outside the request, so the create and rewrite modes follow one rule.
  - A location page takes one entry per covered place. Other units take 2.
  - Folder rows fill the remainder, and each one prints an `EXHAUSTED` line.
- `.claude/skills/AREA.md` (35 lines, the four required sections): every named path exists. The only misses are placeholders such as `<business_data_path>/facts/local.md` and `pools/`, which are not files.
- Docs: SKILL.md Dispatch, quickref, `libraries/local-facts.md` and LBW Phase 1r describe the shipped route, check codes and reply lines. No other documented behavior changed.
- Leftover references: the retired `location_details.neighborhoods/landmarks` appear nowhere under write-content, write-review-copy or the website blueprints.

## Fix

**F1 Criterion 2 "calls, time and tokens logged" has no test that would catch it being dropped.**

- Source: the committed real-run recording.
  - `local/recording/snapshots/s1/log.md` holds `facts_calls: 8`, `facts_started` and `facts_finished`.
  - s2 and s3 hold `facts_decision: reuse` and `gap` with their own `facts_calls`.
  - `local/recording/meta.json` holds `wall_ms`, `total_cost_usd` and `model_usage` for each session.
- No test reads any of these:
  - `grep -n "log.md\|meta.json" client-voice-spine.test.ts local-area-facts.test.ts area-facts-allocation.test.ts` finds no read of the local recording's `snapshots/s*/log.md` or `meta.json`.
  - The only `meta.json` and `log.md` reads are for the other website and review cases.
- Consequence today: the plan's proof row 2 names "calls, time or tokens unlogged" and "`meta.json` cost and time fields" as failures it catches. Suppose a recapture after an edit to `libraries/local-facts.md` step 7, or to the capture driver's `writeMeta`, drops those fields. Every replay test would still pass, so the logging half of criterion 2 has no guard.
- Hits: done-criterion 2 and plan.md "Done-criteria proof" row 2.
- Repair: add one stage 2 local case. It asserts that the s1-s3 log frontmatter carries:
  - `facts_decision` equal to `build`, `reuse` and `gap` in order
  - an integer `facts_calls`
  - non-empty `facts_started` and `facts_finished`

  It also asserts that each `meta.json` session has a positive `wall_ms`, a positive `total_cost_usd` and a non-empty `model_usage`. Show one deliberate break turning it red.

## Nits

- **N1** No test proves the S5 write-batch slot's tier (`05-s5-write-1`).
  - Criterion 8 names the research and prep tiers only, and both are asserted (S1 at opus-5-5/medium, S4 and S7 at sonnet-5-5/high). The S6 review tier is asserted in `local-area-facts.test.ts`.
  - It is deferred because stage 4 belongs to the website-writing-brief leaf.
  - It becomes a Fix if a criterion or the stage-4 owner requires this chain's writer tier.
- **N2** `INVISIBLE` in `check-local-facts.ts` also matches U+200D (zero-width joiner) and U+200E/U+200F (direction marks).
  - The library tells the writer to write these as a plain space. For a joiner inside an emoji sequence, or a direction mark in an RTL place name, that changes the excerpt's meaning.
  - It is deferred because only handcrafted text shows it. No recorded excerpt has these characters.
  - It becomes a Fix with a real fetched excerpt that holds one.
