# Slot B review

2026-11-19, `check.review`. Verdict **fix**.

- Base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`
- Reviewed head `0be5910486ffdc31d7419c36cc1fc49bbcbe70e6`

## Fix

**F1. Removing the override leaves generated child links and their brief in an existing spec.**

Source: an operator removes `required_sections: [child-links]` for the `location` stem in `overrides.yaml` and rebuilds wireframes. The override is a documented per-stem switch in `.claude/skills/arch-create-wireframe/kit/contracts.md:281`. Step 5c documents carrying the current wireframes into the selected existing spec files, and C1 explicitly covers repeated carry over the same files.

I copied the recorded Buffalo wireframe case and used the real `assemble-wireframes.ts` and `carry-wireframe-briefs.ts` CLIs on `/locations/buffalo-ny`. Enabling the override produced a listed section, a brief and 16 tagged rows. Removing the override, assembling again and carrying into the same file produced `{"sectionListed":false,"briefPresent":true,"taggedRows":16}`. Both CLIs completed. The disabled branch returns `lockLinks` before filtering the tags, and the output merges the old section framing back into `sections`. The persisted unit spec therefore still exposes the disabled section's brief and tagged link inputs to the worker. This violates C1's outcome that a stem without the entry has no section or rows. The current disabled-stem test starts with a fresh spec, so it never exercises this transition.

Clear the carried child-links rows and brief when the operator disables the section and the same spec is carried again. Add a fail-first case using the real assembly and carry commands through this transition. Check that ordinary links still survive.

Evidence: `check review-b-child-links-opt-out: 0 implementation/check-review-b-child-links-opt-out-1795064175291-3842458.log`. The zero is the exit of the diagnostic that printed both states. An earlier stdin-based diagnostic produced an empty log and supplied no evidence.

## Verification

| Criterion | Evidence |
| --- | --- |
| C1 | The planned whole-file `bun test ./.claude/hooks/tests/ia-spine.test.ts` ran on the reviewed head, 173 pass. I read the rebased red-first log (7 failures at `OVERRIDE_STALE`), the carry-missing log and the deliberate-break logs for row order, dedupe, stale tagged rows on enabled stems, parent tagging and fragment, opt-in and single-unit carry. Fresh specs and unchanged repeated carry pass. F1 covers removing the override between invocations. [Head log](implementation/check-c1-ia-spine-1795063865788-3763294.log) |
| C2 | The planned whole-file `bun test ./.claude/hooks/tests/extract-template-family-spine.test.ts` ran on the reviewed head, 3 pass. The real CLI reads the header and extracts both rows with title, href and description. Reading the description from the wrong cell fails the added case. [Head log](implementation/check-c2-extract-1795063866356-3774438.log) |
| C3 | The two planned nav-closure suites ran on the reviewed head, 2 pass. The gate remains blocking on `default`, `build-verify` and `page-assembly-finalize` in `.claude/skills/dev-build-astro/verification-gates.json:196`. The completion runner applies route bindings in `.claude/hooks/infrastructure/verification-gates.ts:402,598`. The diff adds no gate. [Head log](implementation/check-c3-nav-closure-1795063866773-3774590.log) |
| C4 | The planned stage 8 cases show the carried pattern purpose and office type propagation for PLB, SAB and pages without an office. The original render had a placeholder spec path, so I reran the planned ten-page render with `spec_path` pointing to a spec produced by real carry for the recorded Buffalo landing. The log shows `office_type: plb`, the actual section brief, a tagged row and the worker instruction to read that exact spec. The brief supplies the PLB, SAB and parent headings, the header and two-column table form, and the tagged row source. The rendered kit still says “The writer never enumerates child pages”, as the design assigns that carve-out to writers-write-full-unique-pages. I read these instructions and did not test writer wording. [Review render](implementation/check-review-b-wb-child-links-context-1795064207144-3849170.log) |
| Configured checks | `akrogon verify` receipt `0e651a58-64f6-4e43-8a6b-21e6ad815b3c` matches the reviewed head and tree and records `cheap` exit 0. The six sibling suites passed 360 tests. [Configured check log](implementation/check-cheap-1795063898929-3775956.log) [Sibling log](implementation/check-siblings-extract-unit-specs-1795063921170-3787863.log) |

The planned tests ran at the reviewed head after both test files and their inputs were committed. No skip, filter, runner configuration change or proof-command correction displaced a planned case. The C4 shell loop's fail-fast guard preserves all ten render pages. Composition binding, render position relative to the footer, built-site reachability through the new links and writer output remain unproven within the brief and design's scope.

## Test-Change trailers

Both trailers are on `22644f77d`. Both paths match the installed `src/test-files.ts` rule.

- `Test-Change: .claude/hooks/tests/ia-spine.test.ts adds the [clt-c1] and [clt-c4] stage 8 cases and their hand-set helpers for brief criteria 1 and 4; no existing expectation changed.` The diff adds the cases and helpers without editing an existing expectation. Brief criteria 1 and 4 supply the cited scope.
- `Test-Change: .claude/hooks/tests/extract-template-family-spine.test.ts adds the child-links child-listing extraction case for brief criterion 2; no existing expectation changed.` The diff appends the CLI case. Brief criterion 2 supplies the cited scope.

## Docs and run audit

I followed `docs/reference-index.md` to the skills, hooks and IA spine references. No AREA file or index pointer changed. The live override contract, pattern row and prep Step 5c describe the changed interfaces. F1 is a mismatch between the operator switch and persisted output. The stage 6 fixture README makes the pattern prose change a re-record trigger. The design assigns that re-record to claims-need-a-record. The nav-closure contract in `.claude/docs/canonical-data-sources.md:32` still describes the configured gate.

The leaf has no covered operations, grants or credentials. All 34 check logs matched completed entries in `issues/timings.jsonl` at review, with no paid or live launch identified. No code or commit changed during this pass.

## 2026-11-19 check.repair

F1 repaired on `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1`. Carry discards old tagged rows before rebuilding lock and child links. It rebuilds the child-links brief only for a currently listed section. The regression case verifies an ordinary link survives removing the override.

- `678cb16b43307ffac67905cfad291d576d3b0621` adds the regression case with a `Test-Change` trailer citing F1 and C1.
- `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1` fixes carry.
- The same focused command, `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'removing the override clears carried child-links'`, failed before the fix with the stale brief and two tagged rows and passed after it. [Red log](implementation/check-repair-b-child-links-opt-out-red-1795064365130-3891305.log) [Green log](implementation/check-repair-b-child-links-opt-out-green-1795064391226-3908119.log)
- The planned full IA spine suite passed all 174 tests on the repaired head, including the original C1 and C4 cases. [IA spine log](implementation/check-repair-b-c1-ia-spine-1795064458221-3946071.log)
- The ten-page C4 render still points to the real carried Buffalo location spec. Its brief, office type and tagged row were present when enabled, and the worker context still carried the kit ban assigned to writers-write-full-unique-pages. The same recorded Buffalo project then produced zero tagged rows and no stale brief after removing the override. [Buffalo log](implementation/check-repair-b-wb-child-links-context-1795064429515-3946073.log)
- C2 and C3 use the existing green evidence because the extractor, gate and their proof inputs did not change.
- `akrogon verify` passed on the repaired head, receipt `43acf62f-11c5-4db7-a95a-166d22cad358`. [Configured check log](implementation/check-cheap-1795064488318-3997532.log)

F1 was the only Fix in the two reviews. The worktree is clean.
