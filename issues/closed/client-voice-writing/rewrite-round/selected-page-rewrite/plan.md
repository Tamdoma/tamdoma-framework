# Plan: selected-page-rewrite

Synthesis by slot A. Debate is off (`debate: "no"`), so this plan comes directly from `brief.md`, `design.md` and the live worktree at `d112fde3a`. website-writing-brief is `merged` and its head is an ancestor of this branch, so the blocker is cleared.

## Read first

1. `.claude/skills/_shared/scripts/batch-lane.ts` (`validatePartition` :90-142, `emitHandoffs` :153-192, `loadDeclaredBatches` :220-261, `create` :263-300, repair's manifest join :460-477).
2. `.claude/skills/_shared/scripts/batch-size-fit.ts` (`batchHandoffJson` :62-90, `createBatchItems` :98-120).
3. `.claude/skills/_shared/scripts/unit-outcomes.ts` (`requestIdFor` :105-118, `liveRequestIds` :137-151, `inputPathsOf` :222-235, `recordOutcomes` winner rule :465-519, `unfinishedUnits` :609-623).
4. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 0 :97-115, spec template :285-377, Steps 5-8 :627-860) and `prep/init-manifest.md` (whole file).
5. `.claude/skills/write-batch/SKILL.md` (`batch.reads` :36-39, Work :64-84).
6. `.claude/hooks/validation/validate-handoff-schema.ts` (`validateSubroutineOutputParity` :290-375, `resolveInPhaseInputProvenance` :403-434) and `.claude/hooks/infrastructure/subroutine-registry.ts:141-153`.
7. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`parseSections` :192-222, unguarded `main()` at the end).
8. Extraction lane: `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:159-215` (manifest shape, writer page as `spec_path`), `dev-build-astro/SKILL.md:282-287` (`data-extraction-finalize`), `dev-build-astro/subroutines/phases/image-prop-wiring.md:116-170` (write-back, byte-identical re-run), `dev-build-astro/scripts/approved-page-data.js:1-20`, `.claude/skills/dev-extract-batch/SKILL.md`.
9. `.claude/workflow/orchestrator/parallel.md:90-110` (batch-lane contract and round protocol).
10. Live drivers: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (`seedFixture` :213-315, extraction prep inputs :394-396), `.claude/workflow/scripts/lib/session-trace.ts:125-213`, `.claude/hooks/tests/writer-proof.test.ts:258-300` (`proofBuild` render pattern).
11. Spine: `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 todo :358, website prep case :360-473), fixture README `fixtures/client-voice-spine/website/README.md`.
12. Precedent plan: `issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D7 `source_paths`, D13 consumer setup, D14 spine).
13. Source evidence: `issues/chart/client-voice-writing/INTAKE.md` R19 (prep `outputs_written` gap, placeholder workaround) and R20 (partial round refused by `validatePartition`, hub rows stale because the spec lacked sibling hero text).
14. Lessons in `learnings/LESSONS.md`: 2026-10-08 (capture child reads the replay test), 2026-10-07 (seed-contract refusals: workspace sentinel, handoff paths), 2026-09-29 (bare consumer needs `bun install`), 2026-09-26 (`--isolate` selftest is authoritative), 2026-09-27 (absence grep self-matches), 2026-09-23 (mark ownership by content), 2026-09-29 (missing guard evidence must fail).

Gap: `docs/reference-index.md` has no entry for the batch lane or the outcome store beyond the skills and workflow AREA links. No missing resource blocks this plan.

## Credentials

The design names no credential variable. `akrogon status selected-page-rewrite` prints no `Missing:` line. Live runs use the operator's Claude Code login under grant `readiness.yaml` grants[0] (scratch consumers under `.temp/client-voice/selected-page-rewrite/`, count 6). This plan uses one consumer, plus one more per rerun after a code fix. No blocker.

## Decisions

- **D1 `batch-lane.ts rewrite`.** A new subcommand with create's arguments plus `--units <id>[,<id>...]`:
  `batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> --units <ids>`
  - It loads through `loadDeclaredBatches`, so the published assignments file still passes the full partition check unchanged.
  - It then checks the selection: non-empty, every id is a manifest unit (`unmatched rewrite unit_ids: ...`), no id twice (`duplicate rewrite unit_ids: ...`). A refusal publishes nothing.
  - It emits the published batches filtered to the selected ids, keeps their grouping, drops empty batches, and ignores outcome status. `emitHandoffs` runs the usual fit backstop.
  - `create` is unchanged: full partition, unfinished units only.
  - Why the published file and not a subset file: `validate-spec-path.ts:200,312` admits only `_batch-assignments[.candidate]` and `_variant-assignments` under `unit-specs/`, the published file is immutable and already fit-checked, and filtering it needs no new file or path rule.
  - The subcommand works on any batch lane. The writer lane and the extraction lane use the same code (D8).
- **D2 One item builder.** `createBatchItems` becomes one builder that takes the chosen unit ids: create passes the unfinished set, rewrite passes the selection. Status drop and path rebasing stay in that one place. A rewrite item therefore carries every key a create item carries, including `spec_path`, `source_paths` and later spec-carried fields such as `area_facts[]`. The only extra key is `sibling_heroes` (D3).
- **D3 Sibling hero text.**
  - Siblings are the other manifest units whose `route` has the same parent route (`/services/a/` and `/services/b/` share `/services/`). `/` has no parent, so the homepage has none. Selected units are excluded, since their text is being replaced. A sibling whose page file does not exist yet is skipped.
  - The text is the sibling page's `hero` section, read with `parseSections` from `extract-template-family.ts`. That file exports it and guards its `main()` with `import.meta.main`, so the extractor and the item builder share one parser.
  - Each rewrite item gets `sibling_heroes: [{ unit_id, route, text }]`, `[]` when none. A sibling page with no `hero` section fails `SIBLING_HERO_MISSING:<unit_id>`.
  - A manifest whose units carry no `route` (the extraction manifest) gets no `sibling_heroes` key. Siblings are defined by routes, so this follows from the data and needs no lane flag.
- **D4 Outcome store.**
  - The selection mark (D5) is a top-level manifest key. `requestIdFor` hashes only `blueprint`, `output_dir` and `units`, so untouched siblings keep their live, current `complete` records.
  - A completed rewrite attempt becomes the winning record (`recordOutcomes` takes the latest `complete`), so `sync` reports every unit complete and a following `create` emits nothing.
  - A rewrite never changes `units[]` rows, which would change the request id and void every sibling.
- **D5 Prep rewrite mode.** write-content `inputs.optional` adds `rewrite_unit_ids` (array of unit ids).
  - `extract-unit-specs`, when it is present:
    - Steps 0-3 and 5 run for those units only. Unselected specs are not rewritten.
    - Step 6 (`internal-links.yaml`) and Step 8 (batch candidate) are skipped.
    - Every id must name an existing spec and an IA page, else `HALT: REWRITE_UNIT_UNKNOWN` before any write.
  - `init-manifest`, when it is present:
    - It requires the existing manifest and leaves `units[]`, `batching` and `_batch-assignments.yaml` untouched. It skips Step 4.5 and writes the top-level `rewrite: { unit_ids: [...], prep_run: <prep handoff id> }`, replacing an earlier mark.
    - When a selected spec's `inputs.voice.sources` differs from its row's `source_paths`, it stops with `HALT: REWRITE_SOURCES_CHANGED`. A changed voice-source list is a whole-site change and needs a full prep run.
  - The handoff passes the published `_batch-assignments.yaml` as `batch_assignments_path` in this mode.
- **D6 Prep provenance.**
  - Every spec gets the top-level `prep_run: <prep handoff id>`. A rewrite gives the selected specs the new id, and untouched specs stay byte-identical with the earlier id. The Step 7 summary prints `prep_run` and the files written.
  - `extract-unit-specs.md` frontmatter declares `outputs_written` for `[spec_output_path]/_batch-assignments.candidate.yaml`. `init-manifest`'s `batch_assignments_path` then resolves as an in-phase output, so a create-mode prep handoff validates before the candidate exists. This closes the R19 gap that needed a placeholder file. The path is in the `context` family, so `validateSubroutineOutputParity` exempts it from deliverable-dir parity. The implementer confirms the trailing-slash substitution of `[spec_output_path]` against `substituteTemplateSegments`.
- **D7 Worker log.** In write-batch `## Work`, a unit that carries `sibling_heroes` is a rewrite. It uses create-mode reads, and its page repeats no sibling hero passage. The log gets a `## Rewritten units` section with, per unit: `spec_path`, every path read for it, and each sibling's `unit_id` with its hero text verbatim. `batch.reads` is unchanged.
- **D8 JSON sync, no second writer.** A page changed after extraction re-extracts through the existing extraction owner. This applies to a rewrite round and to a write-content `apply-change` edit. The steps:
  1. `batch-lane.ts rewrite` on the extraction manifest. `--units` lists the extraction rows whose `spec_path` is a changed writer page.
  2. Dispatch dev-extract-batch.
  3. `batch-lane.ts sync`.
  4. Rerun `data-extraction-finalize`. image-prop-wiring re-wires the new JSON, and its re-run is byte-identical on untouched files.
  5. `approved-page-data.js save`, then build.

  Plain `create` is not used for extraction, because finalize writes page JSON back and voids the extraction records of every wired page. That would re-extract untouched pages. The procedure goes in `parallel.md` as a "Selected-page rewrite" subsection after the batch-script list, and `write-content/subroutines/targeted/apply-change.md` gets one line pointing to it.
- **D9 Committed lane test** `.claude/hooks/tests/batch-lane-rewrite.test.ts`. It uses a temp repo with a 6-unit writer manifest (home, three services, one location, contact), its published assignments, pages and an outcome store marking all six complete. Cases:
  1. `rewrite --units` for two units emits exactly those two items, and the other four page files are byte-identical.
  2. A dangling id, a duplicate id and an empty list are each refused, and no handoff file is written.
  3. `create` on the same manifest emits nothing. With two outcome records removed, it emits exactly those two.
  4. For one unit, the rewrite item without `sibling_heroes` deep-equals the create item.
  5. `sibling_heroes` holds unselected same-parent siblings only, with text equal to their `hero` section. It is `[]` for the homepage and for the lone location. A sibling with no hero section fails `SIBLING_HERO_MISSING`. An extraction-shaped manifest with no `route` gets no key.
  6. Adding the top-level `rewrite:` mark leaves `requestIdFor` unchanged.

  `validate-handoff-schema.test.ts` adds a case: a write-content `prep` handoff whose `batch_assignments_path` candidate does not exist yet is accepted.
- **D10 Live run** (criterion 5 and the source of every replay). It is `capture-website.ts --case rewrite` in one consumer at `.temp/client-voice/selected-page-rewrite/rewrite-<pin>`.
  - Consumer setup follows website-writing-brief D13:
    - Remove the replay tests and fixtures from the consumer, and drop the subagent, effort and spec-root env vars.
    - Set `availableModels` to claude-sonnet-5-5 and add the workspace sentinel.
    - Run `bun install`, and release the lease between sessions.
  - New FIXTURE inputs go under `fixtures/client-voice-spine/website/inputs/rewrite/`. Every invented fact is marked FIXTURE.
    - A 6-page IA and meta mapping: home, sports-injury, pelvic-floor, post-surgical-rehab, summit, contact. The business fixture already has these services. The wireframes are reused.
    - The extraction seed: composition maps (custom home and contact, templates services and locations), a component map with `.astro` stubs and the meta lookup, built the way `run-extract-worker-reads-proof.ts` `seedFixture` builds them. It also holds the extraction manifest and assignments, shaped like `compute-content-batch-assignments.md:159-215`.
    - The saved-source edits: `services/sports-injury.md` gains a named program, and `locations/summit/info.md` gains Saturday hours.
    - A rewrite objective that names those two changes.
    - A render scaffold whose pages print every string value of `src/data/_approved/<family>/<slug>.json`, built like `proofBuild`.
  - Order:
    1. Prep create (write-content `prep`, sonnet-5-5/high).
    2. `batch-lane.ts create` for write-batch, then slot dispatch, then `sync`.
    3. `batch-lane.ts create` for dev-extract-batch, then slot dispatch, then `sync`, `approved-page-data.js save` and render.
    4. Snapshot hashes of the specs, `internal-links.yaml`, the assignments, pages, JSON and HTML.
    5. Apply the saved-source edits.
    6. Prep rewrite with `rewrite_unit_ids: [sports-injury, summit]`.
    7. `batch-lane.ts rewrite` for write-batch, then slot dispatch, then `sync`.
    8. `batch-lane.ts create` for write-batch. It must emit nothing.
    9. `batch-lane.ts rewrite` on the extraction manifest for the two extraction rows, then slot dispatch, then `sync`, save and render.
    10. Snapshot again.
  - `data-extraction-finalize` is not run, because the consumer has no media or team inputs (N4).
  - The recording goes under `fixtures/client-voice-spine/website/rewrite/` in the website-writing-brief layout: `meta.json`, numbered sessions, `scripts.json`, the before and after hash snapshots, and the artifacts.
  - Cleanup removes the consumer and its `~/.claude.json` trust entries, then runs the grant's absence check, on success and on failure.
- **D11 Replay test** `.claude/hooks/tests/website-rewrite.test.ts` replays the recording:
  - Criterion 1: the rewrite handoff items are exactly the two units, and the four other pages' hashes are equal before and after. A real `batch-lane.ts rewrite` on the recorded manifest and assignments in a temp repo reproduces the recorded items, and refuses a dangling and a duplicate id.
  - Criterion 2: the recorded step 8 printed no handoff, and a real `create` on the recorded post-rewrite state emits nothing.
  - Criterion 3: the two rewritten specs carry the rewrite prep id. The four sibling specs, `internal-links.yaml` and the assignments are byte-identical to the create snapshot.
  - Criterion 4: the items match without `sibling_heroes`. The worker log's `## Rewritten units` names each unit's `spec_path` and reads (equal to `spec_path` plus `source_paths`) and the recorded sibling hero texts. No sentence of a sibling hero appears in the rewritten page (`normalizeText`/`splitSentences` from `mockup-paragraph-coverage/scripts/lib/normalizer`).
  - Criterion 5: each saved-source token appears in its spec, page, extracted JSON and rendered HTML. The two rewritten JSON files differ from baseline. The four untouched JSON and HTML files are byte-identical.
  - `checkChildTier` runs on every session at sonnet-5-5/high.
  - The run judges no prose. Matching tokens is valid because the saved facts are literal names, hours and numbers.
- **D12 Spine stage 3 subset.** `client-voice-spine.test.ts` stage 3 gets a blocking `rewrite subset` case for sports-injury, replayed from the rewrite recording. It checks four links:
  1. Saved source: the token is in the saved business file and the rewritten spec, the spec carries the rewrite `prep_run`, and a real `batch-lane.ts rewrite` emits the recorded item.
  2. Worker log: it lists the unit with its spec, reads and sibling heroes.
  3. Extraction: the recorded JSON carries the token.
  4. Rendered values: a real render of the recorded approved JSON contains the token.

  The stage 3 todo drops `selected-page-rewrite` from its owner list. No diagnostic stand-in exists for this stage (grep at `d112fde3a` finds only the todo at :358), so none is deleted.
- **D13 Fail-first.**
  - `batch-lane-rewrite.test.ts` and the new handoff-schema case run red on a `git worktree add` of `d112fde3a`, with the output saved.
  - The spine subset case shows one deliberate break: replaying with `--units` set to a sibling turns it red, then the change is reverted.

## Notes for review

- **N1** The brief says create "keeps skipping existing files". In code, create skips units with a complete, current outcome record (`unfinishedUnits`), not by file presence. The plan keeps that rule. Criterion 2 is proved against it.
- **N2** The selection is given per lane by unit id. Extraction ids differ from writer ids (`services-sports-injury` vs `sports-injury`), so D8 maps by the extraction row's `spec_path`. This mapping is done by whoever runs the round. No script does it.
- **N3** Two selected siblings in different batches do not see each other's new hero text. Selected units are excluded from `sibling_heroes` because their old text is being replaced.
- **N4** Open limitation: the live run does not exercise `data-extraction-finalize`. That finalize re-run leaves untouched pages unchanged rests on image-prop-wiring's stated byte-identical re-run, not on this leaf's evidence.
- **N5** Open limitation: the render proof uses a FIXTURE scaffold that prints JSON values, not the site's real components.
- **N6** The extraction manifest is seeded as FIXTURE, not produced by a live `data-extraction-prep`. R19 rejected that route on live sites, and `run-extract-worker-reads-proof.ts` already covers it.
- **N7** The `REWRITE_UNIT_UNKNOWN` and `REWRITE_SOURCES_CHANGED` halts are prompt-executed and are not run live under the bounded grant. The check seat reads them in `extract-unit-specs.md` and `init-manifest.md`.
- **N8** local-area-facts has not merged. `area_facts[]` reaches rewrites through the spec and the shared item builder (D2), and local-area-facts proves that its stored allocation survives a rewrite.

## Checklist by wave

### Wave 1 (disjoint paths, no shared test resource, no dependencies)

- **U1 Batch lane rewrite.** Owns `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/skills/_shared/scripts/batch-size-fit.ts`, `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (only the `parseSections` export and the `main()` guard), and new `.claude/hooks/tests/batch-lane-rewrite.test.ts`. Covers D1-D4, D9 lane cases and the D13 red run.
  - [ ] `bun test --isolate` on the new test, `batch-scripts.test.ts`, `batch-lane-fixtures.test.ts`, `batch-size-fit.test.ts` and `test:extract-template-family` stay green.
- **U2 Prep, worker log and procedure.** Owns `.claude/skills/write-content/SKILL.md` (`inputs.optional` only), `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (outside the locked Steps 2.6b-2.6c text), `.claude/skills/write-content/subroutines/prep/init-manifest.md`, `.claude/skills/write-content/subroutines/targeted/apply-change.md` (one pointer line), `.claude/skills/write-batch/SKILL.md` (Work section), `.claude/workflow/orchestrator/parallel.md` (new subsection), and `.claude/hooks/tests/validate-handoff-schema.test.ts` (D9 prep case). Covers D5-D8 and the handoff-schema red run.
  - [ ] `bun test --isolate .claude/hooks/tests/website-writer-context.test.ts` stays green. `bun run hooks:verify-libraries`, `skills:scan` and `sections:scan` stay green.

### Wave 2 (needs U1 and U2 committed, clean tree)

- **U3 Live run, replay and spine.** Owns `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`rewrite` case), `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/**`, `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/**`, `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` (rewrite recapture), new `.claude/hooks/tests/website-rewrite.test.ts`, and `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 subset case and todo line). Shared test resource: the operator's Claude Code login and `.temp/client-voice/selected-page-rewrite/` (grant `readiness.yaml` grants[0]). Prerequisites: U1, U2. Covers D10-D12 and the D13 deliberate break.
  - [ ] One `rewrite` capture on the final skill commit. Rerun only after a code fix, never in parallel.
  - [ ] Cleanup and the grant's absence check, on success and on failure, are recorded in the report.

### Docs

- `.claude/workflow/orchestrator/parallel.md`, the new "Selected-page rewrite" subsection (agent doc): U2.
- write-content `SKILL.md` inputs, `prep/extract-unit-specs.md`, `prep/init-manifest.md` and `targeted/apply-change.md` (agent docs): U2.
- `.claude/skills/write-batch/SKILL.md` Work section (agent doc): U2.
- `fixtures/client-voice-spine/website/README.md` rewrite recapture steps (agent doc): U3.
- No human doc is affected.

## Done-criteria proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate .claude/hooks/tests/batch-lane-rewrite.test.ts` and `.claude/hooks/tests/website-rewrite.test.ts` (criterion 1 cases) | Partition still requires every unit. The subset emits an extra unit. An untouched page moves. A dangling or duplicate id is accepted | seconds | Edit to `batch-lane.ts` or `batch-size-fit.ts` |
| 2 | Same two files (create cases, the recorded step 8 and a real create replay) | Rewrite breaks create's outcome skip. The selection mark changes the request id and voids siblings | seconds | Edit to `batch-lane.ts`, `batch-size-fit.ts`, `unit-outcomes.ts` or `init-manifest.md` |
| 3 | `website-rewrite.test.ts` criterion 3 cases, plus the `validate-handoff-schema.test.ts` prep case | Spec without `prep_run`. Prep rewriting sibling specs, links or assignments. Prep handoff refused before the candidate exists | seconds replay, minutes live | Edit to `extract-unit-specs.md` or `init-manifest.md` triggers a fresh `rewrite` capture |
| 4 | `batch-lane-rewrite.test.ts` item-equality and sibling cases, plus `website-rewrite.test.ts` log and repetition cases | A rewrite item missing a create read. Sibling heroes absent, stale or wrong. A log missing spec, reads or heroes. Rewritten text repeating a sibling hero | seconds replay, minutes live | Edit to the item builder or the write-batch Work section triggers a fresh capture |
| 5 | `website-rewrite.test.ts` criterion 5 cases on the live recording from `capture-website.ts --case rewrite` | New text not reaching JSON or HTML. An untouched JSON or HTML file changing. Tier drift | minutes to about an hour live, seconds replay | Any prompt or lane code change before final commit |
| 6 | `bun run hooks:selftest` (stage 3 subset blocking, real `batch-lane.ts rewrite` and real render) | Stage missing from the blocking spine. A link broken between saved source, log, extraction and rendered values | minutes | Change to the recording or the spine file |

Leaf checks: `bun run hooks:typecheck`, the `test` check (`hooks:parity` and `contracts:verify`) and the `selftest` check. No merge check or whole-suite run is added beyond the repo config.

## Restart boundaries

Only the live capture is slow.
- Each session in D10 is a boundary. A failed session reruns from that session while the consumer's `.spec` and site state from earlier steps are intact. Otherwise the consumer is rebuilt and the case restarts at step 1.
- Steps 1-4 (the create half) are a boundary. A failure in steps 5-10 restarts at step 5 when the step 4 snapshot is intact.
- A prompt or lane code fix invalidates the recording. A test-only change does not.
- The committed recording comes only from a run on the final skill commit.

## Implementation notes (2026-10-09)

- **I1 (refines D5).** In rewrite mode, `extract-unit-specs` Step 8.4 is skipped, so a re-specced selected unit keeps the `batch:` block (`batch_id`, `sequence`) from its existing spec. Without this, the rewritten spec would lose its batch fields and differ from the published assignments.
- **I2 (refines D1).** `rewrite` takes no `--batch-type`. The selection alone decides what is emitted, and each emitted batch keeps its published `batch_id`, so the handoff ids match the create round's ids for the same batch with a new `<round>`.
- **I3 (refines D6).** `substituteTemplateSegments` copies `spec_output_path` verbatim. A value ending in `/` gives `unit-specs//_batch-assignments.candidate.yaml`. U2 confirms that the in-phase provenance comparison normalizes this, and if it does not, picks a form that matches. The handoff-schema case uses the trailing-slash form that live prep handoffs use.
- **I4 (refines D10).** Fixture files under `.claude/hooks/tests/` match the test-file path rule, so a commit changing an existing file there (for example `website/README.md` or `capture-website.ts`) carries a `Test-Change:` trailer.

## Implementation notes (2026-10-09, check.fix round 1)

- **I5 (refines D1, D8; repairs B F1).** Problem: the original `data-extraction-finalize` rewrites page JSON, which voids the extraction records of every wired page. A whole-manifest `sync` after a selected rewrite therefore marks untouched pages `pending`, and `finalize/completion-check` halts with `BATCH_INCOMPLETE`. The same applies to a writer page edited after writing, such as a refine sync.
  - Fix: `batch-lane.ts sync <manifest> --units <id>[,<id>...]` re-evaluates status only for the listed units and leaves every other row's `status:` line untouched. The listed ids are refused on dangling or duplicate ids, sharing rewrite's selection check. Printed counts still cover the whole manifest.
  - Both procedure syncs (writer step 2, extraction step 3) use `--units`. Before finalize, every selected unit must be `complete`.
  - Untouched rows keep the status their last full sync recorded. That sync's complete records are the extraction evidence, and finalize's own write-back is what moved the bytes.
  - Artifact drift checks are unchanged, and a whole-manifest `sync` is unchanged.
- **I6 (refines D10, D11; repairs B F1).** The capture applies a FIXTURE finalize write-back after the create half: the image-prop-wiring Step 5 shape (`entry.images`, plus `entry.image` for one image) on every extracted page JSON. It then saves the approved data, renders and takes the step 4 snapshot.
  - The rewrite half uses `sync --units`.
  - The replay asserts that the extraction manifest has all 6 rows `complete` after the rewrite sync (the completion-check precondition), and that the 4 untouched finalized JSON files and HTML are byte-identical.
  - The real finalize route is still not run (N4). Its write-back shape is applied by the driver.
  - A lane code fix invalidates the recording, so the rewrite case is recaptured under the grant's rerun-after-code-fix bound.
