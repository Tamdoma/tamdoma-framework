# Brief 3: live rewrite run, replay test and spine stage 3 subset (U3)

## 1. Goal

Record one real create-then-rewrite run of the website lane on a scratch consumer, replay it in a new test for criteria 1-5, and add a blocking spine stage 3 subset case. This covers plan decisions D10, D11, D12 and the D13 deliberate break, plus implementation note I4. The plan is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/rewrite-round/selected-page-rewrite/plan.md`. Read D10-D13 there in full. They are binding, and the key facts are copied below.

Work is split in two turns:
- **Turn A (this brief now):** build the driver case, the FIXTURE inputs, the replay test and the spine case, and commit. Do NOT run the live capture. Return the exact capture command.
- **Turn B (A messages you after recording):** A runs the capture from your commit and commits the recording on the lane. You then make the replay and spine tests green against the recording, do the deliberate break, and commit.

## 2. Acceptance criteria

1. `capture-website.ts --case rewrite` exists:
   - It builds its consumer under `.temp/client-voice/selected-page-rewrite/rewrite-<pin>`. The grant only covers that root, not `website-writing-brief/`.
   - It runs on a clean, committed tree.
   - It cleans up the consumer and its `~/.claude.json` trust entries, then runs the absence check (`test ! -e .temp/client-voice/selected-page-rewrite` and no `~/.claude.json` project key under it), on success and on failure.
   - It records into `fixtures/client-voice-spine/website/rewrite/` in the existing layout: `meta.json`, numbered session folders, `scripts.json`, `artifacts/`, and before and after hash snapshots.
2. Order (D10), every model session pinned at sonnet-5-5/high and checked with `checkChildTier`:
   1. write-content `prep` create.
   2. `batch-lane.ts create` for write-batch, then slot dispatch, then `sync`.
   3. `batch-lane.ts create` on the FIXTURE extraction manifest for dev-extract-batch, then slot dispatch, then `sync`, then `approved-page-data.js save --root <data-root>`, then render.
   4. Snapshot (sha256): every spec, `internal-links.yaml`, the assignments, the pages, the JSON and the HTML.
   5. Apply the saved-source edits.
   6. write-content `prep` with `rewrite_unit_ids: [sports-injury, summit]`.
   7. `batch-lane.ts rewrite ... --units sports-injury,summit`, then slot dispatch, then `sync`.
   8. `batch-lane.ts create` for write-batch, which must print no handoff.
   9. `batch-lane.ts rewrite` on the extraction manifest for the two extraction rows whose `spec_path` is a rewritten page, then slot dispatch, then `sync`, save and render.
   10. Snapshot again.

   `data-extraction-finalize` is not run (N4).
3. FIXTURE inputs under `fixtures/client-voice-spine/website/inputs/rewrite/`. Every invented fact is marked FIXTURE.
   - A 6-page IA and meta mapping: home `/`, `/services/sports-injury/`, `/services/pelvic-floor/`, `/services/post-surgical-rehab/`, `/locations/summit/`, `/contact/`. The business fixture already has these services. Reuse `inputs/wireframes/`.
   - The extraction seed: composition maps (custom home and contact, templates for services and locations), a component map with `.astro` stubs and a meta lookup, built like `run-extract-worker-reads-proof.ts` `seedFixture` (:213-315). It also holds an extraction manifest and assignments shaped like `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:159-215`, where each row's `spec_path` is a writer page.
   - The saved-source edits: `services/sports-injury.md` gains a named program with a literal token, and `locations/summit/info.md` gains Saturday hours with a literal token.
   - A rewrite objective naming the two changes.
   - A render scaffold whose page prints every string value of `src/data/_approved/<family>/<slug>.json`, built like `proofBuild` in `.claude/hooks/tests/writer-proof.test.ts:258-300`.
4. New `.claude/hooks/tests/website-rewrite.test.ts` replays the recording (D11):
   - **c1:** the rewrite handoff items are exactly the 2 units, and the 4 other pages' hashes are equal before and after. A real `batch-lane.ts rewrite` on the recorded manifest and assignments in a temp repo reproduces the recorded items, and refuses a dangling and a duplicate id.
   - **c2:** the recorded step 8 printed no handoff, and a real `create` on the recorded post-rewrite state emits nothing.
   - **c3:** the 2 rewritten specs carry the rewrite `prep_run`. The 4 sibling specs, `internal-links.yaml` and the assignments are byte-identical to the create snapshot.
   - **c4:**
     - Rewrite items without `sibling_heroes` equal the create items.
     - The worker log's `## Rewritten units` names each unit's `spec_path` and reads (`spec_path` plus `source_paths`) and the sibling hero texts.
     - No sentence of a sibling hero appears in the rewritten page. Use `normalizeText` and `splitSentences` from `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer`.
   - **c5:** each saved token appears in its spec, page, extracted JSON and rendered HTML. The 2 rewritten JSON files differ from baseline. The 4 untouched JSON and HTML files are byte-identical.
   - `checkChildTier` passes on every session.
   - Judge no prose. Only tokens and hashes are checked.
5. `.claude/hooks/tests/client-voice-spine.test.ts` stage 3 (D12):
   - Add a blocking `rewrite subset` case for sports-injury replayed from the rewrite recording. It checks 4 links:
     1. Saved source: the token is in the saved business file and the rewritten spec, the spec carries the rewrite `prep_run`, and a real `batch-lane.ts rewrite` emits the recorded item.
     2. The worker log lists the unit with its spec, reads and sibling heroes.
     3. The recorded JSON carries the token.
     4. A real render of the recorded approved JSON contains the token.
   - Edit the stage 3 todo at :358 to drop `selected-page-rewrite` from its owner list.
   - Commit with a `Test-Change:` trailer naming the added case and the todo edit (that this leaf merged).
6. Deliberate break (turn B): replaying the spine case with `--units` set to a sibling turns it red. Capture the output, then revert.
7. `fixtures/client-voice-spine/website/README.md` gets the rewrite recapture command and a line saying what `inputs/rewrite/` holds. Commit it with a `Test-Change:` trailer (I4: fixture files under `tests/` follow the test-file rule).

## 3. Read first

- Plan D10-D13, N4-N6 and I4.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, the whole file. It is the pattern for consumer setup, sessions, recording, cleanup and the absence check. Follow its existing case structure.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`, `website/happy/meta.json` and `website/happy/scripts.json`.
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (`seedFixture` :213-315, extraction prep inputs :394-396), and `.claude/skills/dev-extract-batch/SKILL.md`.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:159-215`, `.claude/skills/dev-build-astro/scripts/approved-page-data.js:1-20`.
- `.claude/hooks/tests/writer-proof.test.ts:258-300` (`proofBuild`).
- `.claude/hooks/tests/client-voice-spine.test.ts:340-480`.
- `.claude/workflow/scripts/lib/session-trace.ts:125-213`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- Lessons that apply:
  - The capture child reads the replay test, so the consumer must not contain the new replay tests. Add them to `REPLAY_TEST_RELS`.
  - A bare consumer needs `bun install`.
  - Seed-contract refusals: the workspace sentinel and handoff paths.
  - The absence grep self-matches, so build the literal by concatenation.

## 4. Change list and interfaces

Owned paths:
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`rewrite` case)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/**`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/**`. A commits the recording here. You don't write it by hand.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`
- new `.claude/hooks/tests/website-rewrite.test.ts`
- `.claude/hooks/tests/client-voice-spine.test.ts`

Lands first: U1 and U2 are already on your starting commit. Shared test resource: the operator's Claude Code login and `.temp/client-voice/selected-page-rewrite/` (grant `readiness.yaml` grants[0]: one real run on the final commit, reruns only after a code fix, no parallel copies). Only A runs the capture.

Interfaces from wave 1 (already landed):
- `batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> --units <id>[,<id>...]`.
- A rewrite item is the create item plus `sibling_heroes: [{unit_id, route, text}]`, present when units carry `route`.
- write-content prep accepts `rewrite_unit_ids`. Specs carry top-level `prep_run`, and the manifest gets top-level `rewrite: {unit_ids, prep_run}`.
- The write-batch log has `## Rewritten units`.
- `parallel.md` has a "Selected-page rewrite" subsection.

## 5. Do-not

- Do not run `claude -p` or the capture yourself. A owns the one granted live run.
- Do not touch skills, scripts under `.claude/skills/` or wave 1 files. On a gap there, return a mismatch with evidence.
- Do not change existing recordings or other cases' behavior in `capture-website.ts`, because the happy, refine and repair replays depend on them.
- Do not add a lane flag or a second JSON writer.
- Do not delete existing expectations.
- Return a mismatch instead of changing scope. The exception is a revised brief from A.

Reasons restated: the grant allows one run, it must come from the final commit, and existing replays must keep passing. The exception is a revised brief.

## 6. Steps (turn A)

1. Build the inputs in `inputs/rewrite/`. Validate the extraction manifest and assignments with `bun .claude/skills/_shared/scripts/batch-lane.ts fit` in a temp copy.
2. Add the `rewrite` case to `capture-website.ts`, with its own evidence root and the existing cleanup and absence check.
3. Write `website-rewrite.test.ts` and the spine case against the recording layout the driver writes. Each reads `website/rewrite/` and must fail clearly when the recording is absent, never skip.
4. Update the README.
5. Run `bun run hooks:typecheck`, then commit with prefix `test(website):`, no co-author, and the `Test-Change:` trailers for `client-voice-spine.test.ts`, `capture-website.ts` and `README.md`.
6. Return the commit id, the exact capture command, and the four report lines with turn B pending.

Advisory size: about 6 files plus inputs, under 40 turns.

## 7. Commands

Install deps in your worktree first: `bun install --frozen-lockfile`.

Changed tests (turn B): `bun test --isolate .claude/hooks/tests/website-rewrite.test.ts .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/website-writer-voice.test.ts && bun run hooks:typecheck && bun run hooks:parity && bun run contracts:verify`, with `AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1`.

Turn A runs `bun run hooks:typecheck` only.

## 8. Done-when and report

- Turn A: one commit and the capture command.
- Turn B: the changed tests are green, the deliberate break's red output is captured and reverted, and there is a commit.

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
