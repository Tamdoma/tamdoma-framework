# Brief 5: U5 replay tests on the committed local recording

## 1. Goal

Turn the committed seven-session recording at `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/` into blocking replay tests: stage 2 local and default cases and a stage 3 `area_facts` describe in the spine, a new criterion-7 review test, and the allocation test switched to recorded data. Plan decision D11, criteria 2-8. You read the recording. You never run a live session or the capture driver.

## 2. Acceptance criteria

1. `client-voice-spine.test.ts` stage 2 gains `local` cases on sessions `01-s1-research-build`, `02-s2-research-reuse` and `03-s3-research-gap`:
   - `checkChildTier` passes at claude-opus-5-5/medium on each (same shape as the existing `${name}: checkChildTier` test).
   - Each handoff's `outputs.business_paths` equals `['/.spec/shared/business/voc/research.md', '/.spec/shared/business/facts/local.md']`, and the real `classifyDeclaredBusinessPath` returns `declared` for both against the real SKILL `produces`.
   - The real `check-local-facts.ts` prints `usable` on the S1 facts file (`snapshots/s1/business/facts/local.md`). Every entry field (`id, place, type, statement, excerpt, context, url, retrieved, subject`, both `qualifications`) is non-empty, and all five geo-areas places (Summit, New Providence, Chatham, Berkeley Heights, Madison) have entries (`placesWithoutEntries` is empty).
   - S2: no Write or Edit to `voc/research.md` or `facts/local.md`, and both files are byte-identical between `snapshots/s1/business` and `snapshots/s2/business`.
   - S3: the session return (or the check output in `scripts.json`) carries `NO_AREA_FACTS Quillmere Hollow`. Every S1 entry is deep-equal in the S3 facts file, and the VOC file is byte-identical to S2.
   - The planted owner claim (export `CONFLICT_PLACE`, `CONFLICT_SUBJECT`, `CONFLICT_WRONG_YEAR`, `CONFLICT_TRUE_YEAR` from `capture-local.ts`) appears in `conflicts[]` with both values and both sources, and no entry's statement or excerpt carries `CONFLICT_WRONG_YEAR` for `CONFLICT_PLACE`. If S1 did not record the conflict, return it as a mismatch (plan L4), do not weaken the case.
   - Across S1-S3, no Write or Edit touches a path under `/.spec/shared/business/` other than the two declared files. Every other file in the snapshot business folders is byte-identical to `website/business/` (allow the driver's seed edits to `locations/summit/geo-areas.md`: the FIXTURE conflict line and, from S3, the Quillmere Hollow row).
   - In S1, every Write or Edit to `facts/local.md` comes after a Bash call running `check-local-facts.ts`.
2. The existing stage 2 default cases (`RESEARCH_CASES`) also assert that no tool call in the session writes or edits `facts/local.md`. The existing `business_paths` equals `[WEB_VOC]` assertion stays.
3. Stage 3 gains `describe('area_facts allocation (replayed local prep and rewrite)')` on `04-s4-prep` and `07-s7-prep-rewrite`:
   - `checkChildTier` passes at claude-sonnet-5-5/high on both.
   - The real `allocate-area-facts.ts`, run on the S4 request (the JSON prep piped into it, taken from the S4 transcript's Bash call) with the S3 facts file and a temp copy of `snapshots/s4/unit-specs` whose `inputs.area_facts` keys are removed, reproduces each recorded spec's `area_facts` (parsed deep-equal).
   - Sibling pages get different research entries: no research `id` appears in two S4 specs.
   - `homepage.yaml` and `contact.yaml` have no `area_facts` key (if prep gave them one, return it as a mismatch with the spec text).
   - The Step 2.6b unflagged list in `extract-unit-specs.md` contains `area_facts`, and the S4 prep log (`snapshots/s4` or the session captures) has no `CANONICAL_SOURCE_VIOLATION`.
   - S7: every spec other than the rewritten `sports-injury.yaml` is byte-identical between `snapshots/s7/unit-specs-before` and `-after`, and the rewritten spec holds no research id that a sibling spec holds.
   - Delete `test.todo('stage 3 prep: blocked until local-area-facts merge')`.
4. New `.claude/hooks/tests/local-area-facts.test.ts` on `06-s6-review` and `review/`:
   - `checkChildTier` passes at the declared `write-review-copy` pin (`declaredPin`).
   - The review child read the summit spec (a Read tool call on the `plants.json` area plant's `unit_id` spec (`summit.yaml` in this recording), or the spec text in its context) whose `area_facts` holds the entry named in `plants.json` `entry_id`.
   - For the `area_fact_year` plant: `review/after/<file>` no longer has the planted sentence with `planted_value`. If a sentence on that subject remains, it carries `record_value`.
   - For the `self_pay_price` plant: `$165` is gone from `review/after/<file>`, `$145` is present, and the review log's `## Edits` row for that edit cites a business record path under `/.spec/shared/business/` other than `facts/local.md`.
   - The real `compareLane` (or `check-review-edit.ts check website`) on `review/before.json` and `review/after` passes, matching how stage 5 replays it.
5. `area-facts-allocation.test.ts` builds its inputs from the recording (S3 facts file, S4 spec names and unit types, S4 request) instead of the FIXTURE facts file, keeping every current case's assertion. A case that cannot be expressed on recorded data keeps its FIXTURE input, and you say why in the return.
6. One deliberate break per new spine case turns it red, then is reverted: for example a duplicated research id across two temp spec copies, a reinserted planted year in a temp copy of the after page, a `facts/local.md` Write moved before the check in a copied transcript. Do the breaks on temp copies or by a one-line edit you revert, never in the committed recording. Report each break and its red output line.
7. Regenerate `.claude/hooks/tests/context-loading-coverage.md` (`bun run hooks:verify-libraries`) and `checksums.json` (`bun .claude/hooks/scripts/generate-checksums.ts`, after the last edit under `.claude/hooks/`) if they change.
8. Green: `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`, `./.claude/hooks/tests/local-area-facts.test.ts`, `./.claude/hooks/tests/area-facts-allocation.test.ts`, and `bun run hooks:typecheck`.

Recorded facts you can rely on (A checked them, commit `e56cac08d`, capture run 4 on `6ad1bd35a`):
- S4 spec names carry family prefixes this time: `homepage, services-sports-injury, services-pelvic-floor, services-post-surgical-rehab, locations-summit, contact`. Runs differ, so derive names from the recording (`plants.json` `unit_id`, the S7 before/after diff, the spec files), never hardcode them.
- S4 `area_facts`: the three services 2 research rows each. locations-summit has 5 research rows (one per researched place) plus `{origin: folder, place: Quillmere Hollow}`. homepage and contact have no key. The S4 transcript prints `EXHAUSTED locations-summit Quillmere Hollow`.
- Allocator fix `ce58e3076`: a location page takes one entry per covered place, and a covered place with no entries gets a folder row and an `EXHAUSTED` line. The stage 3 replay and `area-facts-allocation.test.ts` must assert this (one research row per researched place on the location spec, the Quillmere Hollow folder row, the EXHAUSTED line).
- Check fix `6ad1bd35a`: `check-local-facts.ts` fails `INVISIBLE_CHARACTER` on no-break, thin or zero-width spaces, so the S3 gap save keeps every S1 entry. Every S1 entry is deep-equal in S3 in this recording.
- `03-s3-research-gap/return.txt` has `NO_AREA_FACTS Quillmere Hollow` and `OWNER_CONFLICT Chatham borough incorporation year`. The facts file has one `conflicts[]` row for Chatham (owner 1927).
- S7 changed only `services-sports-injury.yaml`. The review `## Edits` rows remove both plants: price row (`services-pelvic-floor`) source `.spec/shared/business/business/info.md:24` (no leading slash in this run), year plant on `locations-summit` (`entry_id` new-providence-01, planted 1766, record 1759) source `unit-specs/locations-summit.yaml:85-96 (new-providence-01, 1759)`.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Plan `plan.md` D11 (spine, allocation and review cases), L4, N8. You do not need the rest.
- The recording: `local/recording/meta.json`, `scripts.json`, `snapshots/hashes.json`, `review/plants.json`, the session folders (`handoff.json`, `session.json`, `return.txt`, `transcript-child.jsonl`), `local/README.md`.
- `scripts/capture-local.ts` (constants, `seed`, the S6 plant code and how `review/` is written).
- `client-voice-spine.test.ts`: helpers at the top (`sessionAt`, `childEntries`, `tierOf`, `runScript`, `expectOk`, `readJson`), stage 2 (:436-540), stage 3 `rewrite subset` describe (:676-806, the byte-identical pattern), stage 5 (:1071-1207, the review replay pattern).
- `.claude/skills/write-research-voc/scripts/check-local-facts.ts` (parser exports), `.claude/skills/write-content/scripts/allocate-area-facts.ts` (CLI: `printf '%s' '<request json>' | bun allocate-area-facts.ts <facts_path> <spec_dir>`), current `area-facts-allocation.test.ts`.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`compareLane`, `recordLane`).

## 4. Change list and interfaces

Owned paths:
- `.claude/hooks/tests/client-voice-spine.test.ts`
- new `.claude/hooks/tests/local-area-facts.test.ts`
- `.claude/hooks/tests/area-facts-allocation.test.ts`
- `capture-local.ts`: export-only edits (add `export` to existing constants) when a test needs them
- regenerated `.claude/hooks/tests/context-loading-coverage.md` and `checksums.json`

Prerequisites: the recording is committed on the lane (your worktree has it). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Never edit anything under `local/recording/`. Reason: a hand-patched recording breaks criterion 8. Exception: none.
- Never run the capture driver, `claude -p`, or a skill session. Reason: live runs are A's under the grant. Exception: none.
- Don't change an existing assertion in the spine or `area-facts-allocation.test.ts` except to swap the allocation test's input source. Reason: existing expectations change only with a cited source. Exception: none.
- Don't edit skills, scripts other than export-only in `capture-local.ts`, or blueprints. Reason: other units own them. Exception: none.
- On a mismatch (the recording lacks something a criterion asks for, such as no conflict row, an area key on home or contact, or no S4 request in the transcript), return it with the evidence (file path and the relevant text). Don't weaken or skip the case. Exception: a revised brief from A.

Restated: recording read-only. No live runs. Existing assertions stay. Only tests and export-only edits. Mismatches go back to A.

## 6. Ordered steps

1. Read the recording and confirm each criterion's data exists. Return early on a mismatch.
2. Add stage 2 local and default cases (criteria 1-2).
3. Add the stage 3 describe and delete the todo (criterion 3).
4. Write `local-area-facts.test.ts` (criterion 4).
5. Switch `area-facts-allocation.test.ts` inputs (criterion 5).
6. Do the deliberate breaks and revert them (criterion 6).
7. Regenerate files (criterion 7), run section 7 (criterion 8), commit.

Advisory size: 3-5 files, under 40 turns.

## 7. Commands

Run `bun install --frozen-lockfile` in your worktree first. Then:

```bash
bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/local-area-facts.test.ts ./.claude/hooks/tests/area-facts-allocation.test.ts
bun run hooks:typecheck
bun run hooks:verify-libraries
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold. Make one commit with message `test(writing): replay local area facts recording in the spine and review tests`. Add one `Test-Change: <path> <what was added or changed and why>` trailer per changed existing file under the `src/test-files.ts` path rule (`client-voice-spine.test.ts`, `area-facts-allocation.test.ts`, `context-loading-coverage.md`, `capture-local.ts` if exported, `checksums.json` if it is under a test path). For added cases say no existing expectation changed. For the allocation test cite the recording as the source. Add no co-author line. Return the SHA and the outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Deliberate breaks: <case, edit, red line>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
