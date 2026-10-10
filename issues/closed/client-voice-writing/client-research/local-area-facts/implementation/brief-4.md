# Brief 4: U4 seven-session local capture driver and inputs

## 1. Goal

Write the driver that records one real seven-session chain on the website fixture business, plus its inputs and README. The driver covers research on the `local` route (build, reuse, gap), prep create, one write-batch slot, review with plants, and a one-page prep rewrite. A (not you) runs it live later. Plan decision D10. You never run a live session: no `claude -p`, no `--case local`.

## 2. Acceptance criteria

1. New `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts`:
   - `--help` prints usage and the case list (`local`) and exits 0.
   - `--case local` runs S1-S7 below in one consumer `.temp/client-voice/local-area-facts/local-<pin>` (pin label as in `capture-review.ts` `pinLabel`, for the research pin `claude-opus-5-5/medium`).
   - It writes the recording to `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`.
   - Cleanup runs on success and failure.
2. Inputs under `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/`:
   - `wireframes/` holds copies of `website/inputs/wireframes/{home,service,location,contact}.md`.
     - `service.md` gains a `local-context` section whose contract says "one short paragraph tying the service to a nearby town, from the page's assigned area facts".
     - `location.md` keeps its area section (`areas-served` or the existing equivalent) and states it uses the page's assigned area facts.
     - `home.md` and `contact.md` have no area section. Remove one only if it exists, and say so in the README.
   - The IA and meta mapping are reused by path from `website/inputs/rewrite/ia/ia.md` and `website/inputs/rewrite/meta-mapping.md`, not copied.
   - `writer-objective.md` is reused from `website/inputs/` by path.
3. New `local/README.md` (FIXTURE notice, what each session proves, the recapture command, the restart boundaries, and that a recapture needs an operator grant). Copy the tone and shape of `website/README.md`.
4. `bun run hooks:typecheck` is green, and `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --help` exits 0.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (all of it: `runSession`, `recordSession`, `cleanup`, `REPLAY_TEST_RELS`, `mergeAvailableModels`, `applySessionEnv`, `writeSpecRoots`, `writeWorkspaceState`, `runBun`, `record`/`restore`). Build on these.
- `scripts/capture-website.ts`:
  - `prepHandoff` and `rewritePrepHandoff` (:221-280)
  - `runHappy` (:412-439): prep, `batch-lane.ts create`, slots, `sync`
  - `seedConsumer` and `resetPrepCase` (:151-180)
  - `writeMeta` (:681), `cleanup` (:706), `main` (:761)
- `scripts/capture-research.ts`: `researchHandoff` (:325), `runResearch` (:395), `checkResearch` (:314), `writeMeta` (:503)
- `scripts/capture-review.ts`: `reviewHandoff` (:289), `runLane` (:373; how before/after records, `check-review-edit.ts record/check` and the diff are made), `prepareConsumer` (:462), `pinLabel`
- `review-plants.ts`, `website/README.md`, `website/business/locations/summit/geo-areas.md`, `website/business/business/info.md:24` (self-pay `$145`)
- `.claude/skills/write-research-voc/SKILL.md` (landed: route `local`, the two `business_paths`, reply lines) and `.claude/workspaces/website/blueprints/local-business-website.md` Phase 1r
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 5b (landed), `.claude/skills/write-content/scripts/allocate-area-facts.ts`
- Lessons: `learnings/LESSONS.md` lines 77, 105, 106, 168, 172, 179 (consumer install, workspace sentinel, date-prefixed logs, replay files removed from the consumer)

## 4. Change list and interfaces

Owned paths:
- new `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts`
- new `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/**`, `local/README.md`
- export-only edits to `capture-website.ts`, `capture-review.ts`, `capture-research.ts` (adding `export` to an existing function or constant, no behaviour change) when reuse needs it

Prerequisites: U1-U3 landed (your worktree has them). Shared resource: none while you work. A runs the driver later.

The consumer is created by `createReplayConsumer` from the committed tree. Before each session:
- `bun install` in the consumer
- remove `REPLAY_TEST_RELS` plus this leaf's new tests (`local-facts-check.test.ts`, `area-facts-allocation.test.ts`, `research-route.test.ts`, `local-area-facts.test.ts`) from the consumer. Extend the list locally, don't edit `capture-shared.ts`.
- `mergeAvailableModels`, `applySessionEnv`
- workspace sentinel, date-prefixed log paths
- one session at a time, lease released (`runSession` does this)

Sessions (all through `runSession`, which asserts one dispatch and `checkChildTier` against the skill's declared pin):
- **Seed:**
  - `website/business/` goes to `.spec/shared/business/`.
  - The driver adds one FIXTURE owner-conflict line to the consumer's `locations/summit/geo-areas.md` notes for one place. It states a well-documented single-year town fact (for example a borough's incorporation year) with a wrong year at least 20 years off, marked `FIXTURE`.
  - Export the chosen place, subject, wrong year and the true year as constants, so the spine test can assert them.
- **S1** research `build`, `write-research-voc` route `local`, pin from SKILL.md (opus-5-5/medium):
  - The handoff is modelled on `researchHandoff`, with `route: 'local'` and `outputs.business_paths` exactly `["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]`.
  - After it, run the real `check-voc-research.ts` and `check-local-facts.ts` on the saved files and record both in `scripts.json`.
- **S2** research again, unchanged places. Expected `reuse` for both. Record the sha256 of both files before and after.
- **S3** append the row `| Quillmere Hollow | FIXTURE invented place |` to the consumer's `geo-areas.md`, then research again (expected VOC `reuse`, facts `gap`). Record hashes and the check output.
- **S4** prep create: `write-content` route `prep`.
  - Use a handoff modelled on `prepHandoff('rewrite')` (the 6-page IA and meta mapping), with `wireframes_path` pointing at the copied `local/inputs/wireframes`, and the voice path.
  - The `_batch-assignments.candidate.yaml` stub as in `resetPrepCase`.
  - Record the unit specs dir after.
- **S5**:
  - `batch-lane.ts create` as in `runHappy` (`website-writing`, 1 slot), then the write-batch slot session(s) via the same `runSlots` pattern, then `batch-lane.ts sync`.
  - Record the pages.
- **S6** plants, then review:
  - The driver edits two written pages in place before `check-review-edit.ts record`:
    - **(a)** On the summit location page, it appends one sentence that restates one of the summit spec's assigned research rows that contains a 4-digit year, with that year changed (+7). If no summit row has a year, use the first area-using page whose row has one. If none exists, fail naming the specs.
    - **(b)** On one service page whose spec has `area_facts`, it adds a sentence beside its area paragraph that mentions the self-pay price as `$165`. The record says `$145`.
  - Record the exact planted sentences and the entry id in `plants.json`.
  - Then run `write-review-copy` with route `website` at its declared pin, using a handoff modelled on `reviewHandoff(root, 'website', ...)`, and `check-review-edit.ts check website`.
  - Record the before, after, diff, log and check output as `runLane` does. No test-verify session.
- **S7** prep rewrite with `rewrite_unit_ids: ['sports-injury']`, a handoff modelled on `rewritePrepHandoff`, the same wireframes path. Snapshot the unit specs before and after.

Recording layout under `local/recording/`:
- `meta.json`: `capture_command`, `source_revision` (git HEAD), `recorded_at`, `claude_version`, and per session the label, pin, `wall_ms`, `total_cost_usd`, `model_usage`
- numbered session folders via `recordSession`
- `scripts.json`
- `snapshots/`: the business folder after S1, S2 and S3, the unit specs after S4 and before/after S7, and the hashes
- `review/`: before, after, diff, log, check, `plants.json`
- the consumer root replaced by `<consumer>`

Cleanup (success and failure): delete `.temp/client-voice/local-area-facts/` and remove the `~/.claude.json` trust entries under it (the shared `cleanup` does both; pass that root). Browser tabs are the research child's to close. The README tells the operator to check `blepsis list_tabs`.

Restart: `--from S<n>` resumes on an intact consumer (it reuses the existing consumer dir instead of creating one). A failed session fails the run with its transcript path. A stall past the session timeout is killed by `launchSkillSession`. Rerun policy is A's.

## 5. Do-not, reasons and exceptions

- Never run a live session, `claude -p`, or `--case local`. Reason: live runs are A's under the grant bounds (each run once on the final commit). Exception: none. `--help` and typecheck only.
- Don't change behaviour in `capture-shared.ts`, `capture-website.ts`, `capture-review.ts` or `capture-research.ts`. Reason: their recordings replay as committed. Exception: adding `export`.
- Don't touch real client folders, publish or push. Reason: grant stop line. Exception: none.
- Don't use Agent-tool subagents inside the driver. Reason: the plan forbids it. Exception: none.
- Don't edit tests, skills or blueprints. Reason: other units own them. Exception: none.
- On a mismatch (for example, `runSession` cannot express a session, or a handoff field is refused by the handoff validator in a dry check), return it with evidence. Exception: a revised brief from A.

Restated: no live runs (A owns them under the grant). Existing drivers only gain `export`. No real client data or publishing (stop line). No Agent subagents (plan). No tests, skills or blueprints. Mismatches go back to A unless A revises this brief.

## 6. Ordered steps

1. Create `local/inputs/wireframes/*` (criterion 2).
2. Write `capture-local.ts` (criterion 1), reusing the shared helpers.
3. Write `local/README.md` (criterion 3).
4. Run `bun run hooks:typecheck` and `--help` (criterion 4). Commit.

Advisory size: about 6 files, under 30 turns.

## 7. Commands

Run `bun install --frozen-lockfile` in your worktree first. Then:

```bash
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
bun run hooks:typecheck
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --help
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Make one commit with message `test(writing): local area facts seven-session capture driver`. If an existing fixture-dir file matched by `src/test-files.ts` was edited (export-only), add a `Test-Change: <path> exported <name> for capture-local; no behaviour changed` trailer per file. Add no co-author line. Return the SHA and the outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
