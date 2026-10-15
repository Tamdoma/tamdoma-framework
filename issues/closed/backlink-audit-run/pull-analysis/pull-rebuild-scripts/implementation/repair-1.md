# Repair round 1 (slot A, 2026-10-13)

Reviews: review-A.md verdict `fix` (F1 missing live stage recording), review-B.md verdict `fix` (F1 missing `classified_anchors` on `RebuildResult`, F2 missing recording, F3 wrong `clustered-anchors.json` literal path in `competitor-discovery.md`).

## Plan corrections applied first

`plan.md` gains "Review corrections":

- **C1** — `RebuiltPull` carries `classified_anchors` (pre-cluster classified rows) alongside `clustered_anchors`; corrects the D6 six-field shape. In memory only, not written to disk.
- **C2** — `analysis/competitor-discovery.md` anchors its `--clustered-anchors-json` literal under `<run_root>` (the input table and step 6), consistent with `whole-skill-pull.md` `run_root` vocabulary.
- **C3** — standing-design live-call requirement the plan missed: one real `claude -p` capture of the changed stage pattern (`data/csv-normalise` is the sole production subroutine invoking the rebuild entry), replayed by the leaf's own check.

## Repairs (head `12b47af54`)

- `scripts/lib/pull-rebuild.ts`: `RebuiltPull` gains `classified_anchors: ClassifiedAnchorSummaryRow[]` populated from the pre-cluster classified array; `clustered_anchors` unchanged. Target and all competitor pulls carry it.
- `test/pull-rebuild.test.ts`: local `NormalizedPull` declares `classified_anchors`/`clustered_anchors`; the happy-path test asserts presence, `classified_anchors.length === anchors.length`, `bucket` typed, `cluster_id` absent pre-cluster; new test replays the committed recording.
- `SKILL.md`: new route `csv-normalise → data/csv-normalise` (the only scope that runs a single subroutine end-to-end without paid calls or the full pipeline).
- `subroutines/analysis/competitor-discovery.md`: `<run_root>`-anchored `--clustered-anchors-json` literal.
- `kit/fixtures/recordings/pull-rebuild-scripts/capture.ts`: builds a replay consumer from committed HEAD (`createReplayConsumer`, tmp evidence dir, trust key written and removed), seeds the `pull-slice` run plus a `workspace: seo` `state.md`, runs one real `claude -p` session (`launchSkillSession`, `skipPermissions: false`, parent `claude-sonnet-5-5`/medium, allowedTools Skill) dispatching the skill on route `csv-normalise`. The child read the subroutine doc and invoked `rebuild-analysis-inputs.ts` itself (transcript contains 3 references). Captured outputs are asserted byte-equal against the committed entry on the same input before the recording is written.
- `kit/fixtures/recordings/pull-rebuild-scripts/csv-normalise/`: committed recording — `input/` (seeded run tree), `handoff.json`, `session.json` (one dispatch, `checkChildTier` pass), `transcript-child.jsonl`, `captures/` (pre/post/subagentstop), `output/` (4 target files as written live), `meta.json` (source, revision_hint `eb50a8ad9`, captured_at, command). Plus `README.md`.
- Replay check wired into `test:backlink-pull-rebuild` (the leaf's own check in `framework:verify:rest-b`): replays `input/` through the committed entry and asserts every `output/` file byte-equal; asserts dispatch, route, transcript mention, and meta provenance fields.

## Checks after repair (logs `implementation/repair-check-*.log`)

- `pull-rebuild` 11/11 pass — `repair-check-pull-rebuild.log`
- `ahrefs-runner` 47/47 pass — `repair-check-ahrefs-runner.log`
- `canonical-pull`, `promotion-smoke`, `diff-fixture`, `single-cohort` all pass — `repair-check-*.log`
- `framework:verify:cheap` rc=0 — `repair-check-cheap.log`
- `hooks:selftest` 3732 pass, 0 fail — `repair-check-selftest.log`
- `test:changed` (full selection) rc=0 `EXIT=0` — `repair-check-test-changed2.log` (first attempt `repair-check-test-changed.log` died detached without a marker mid-suite; rerun completed clean)

## Notes for B's re-check

- F1 (A) / F2 (B) close via C3: the recording proves the stage's live call produces the declared outputs; the committed replay makes drift a check failure.
- B's F1 closes via C1: `classified_anchors` now on the result; `patent-branded-share`'s documented input resolves. Byte-pinning the in-memory field has no disk artifact — the field is asserted in `pull-rebuild.test.ts`.
- Capture driver iterations (import depth, `deliverable_dir` policy, `seo` workspace seed, `rebuild()` opts) are separate fix commits; all required `Test-Change:` trailers present (fixture/test paths only).

## Repair round 2 (slot A, 2026-10-13, head `2883652e5`)

B's re-check kept F2 open: the round-1 recording covered one representative stage; the standing design requires a live consumer capture of *each changed stage*. Plan correction C3 rewritten (plan.md "Review corrections (check.repair round 2)").

### Stages captured (one real `claude -p` dispatch each, `kit/fixtures/recordings/pull-rebuild-scripts/<stage>/`)

- `csv-normalise` — re-recorded; DONE.
- `anchor-classification` — DONE; consumed `classified_anchors` from entry stdout (45 target / 30 competitor rows).
- `anchor-cluster-keywords` — DONE; consumed `clustered_anchors`, 7 clusters.
- `whole-skill-pull` — DONE in `user-csv` mode (only pull dispatch with no paid endpoint leaves); `manifest.pulled_at` re-stamped once, recorded in `output/manifest.json`.
- `whole-skill-analysis` — recorded; entry invoked and result consumed in-memory (step 2-3 proven); the child logged PARTIAL for downstream manual leaves (missing `disavow_justification`, input_source mismatch) — honest evidence, agent-authored artifacts recorded not byte-replayed.
- `competitor-discovery` — recorded; child invoked the repaired `--clustered-anchors-json seo/.../analysis/clustered-anchors.json` (run-root path, project-root cwd), opened the real file, then `HALT: MISSING_ENV` on absent `AHREFS_API_KEY`. No paid SERP call; the repaired literal is proven live.

### New defect found by the live run

`competitor-discovery.md` frontmatter had `type: "ClusteredAnchorSummaryRow[]"` — an illegal handoff input type that pretool validation rejects (`handoff-schema-invalid`). Fixed to `array`, matching the other subroutine manifests. This would have broken any routed dispatch of that stage in production; the live run caught what static review did not.

### Checks after round 2 (logs `implementation/repair2-check-*.log`)

- `pull-rebuild` 16/16 (six stage replays + contract assertions) — `repair-check-pull-rebuild.log` and stage runs `repair2-capture*.log`
- `validate-handoff-schema` 322/322 — `repair2-check-handoff-schema.log`
- `ahrefs-runner` 47/47, `canonical-pull`, `diff-fixture`, `single-cohort`, `promotion-smoke` — all green
- `framework:verify:cheap` rc=0 — `repair2-check-cheap.log`
- `hooks:selftest` 3732/0 — `repair2-check-selftest.log`
- `test:changed` full selection `EXIT=0` — `repair2-check-test-changed.log`

### Driver iterations this round

Import depth, stale consumer orchestration lease between serial sessions, `state.md` workspace re-seed (the first stage's hooks rewrite it), `--stage` multi-select. Recording layout: `input/` seeded tree, `handoff.json`, `session.json`, `transcript-child.jsonl`, `captures/`, `output/` (run-dir diff vs input), `meta.json`.

## Repair round 3 (slot A, 2026-10-13, head `5870a83d1`)

B's re-check 2 kept only F2's replay omission open: the recorded discovery case exited before replaying (`entryOwned: []` → early return). Plan/README overclaim corrected alongside (the credential halt fires while creating the client, before the clustered file opens).

Repair: the discovery replay case now parses the child's recorded `run-ahrefs.ts competitor-discovery` invocation out of `transcript-child.jsonl`, rebinds its `seo/...` paths into a temp workspace, re-executes the production runner with `AHREFS_API_KEY` stripped, and asserts non-zero exit naming `AHREFS_API_KEY` plus a byte-unchanged manifest — the recorded outcome replayed against recorded inputs, no live call needed.

Checks after round 3: pull-rebuild 16/16 (discovery case now executes the runner), `test:changed` full `EXIT=0` (`repair3-check-test-changed2.log`; first attempt died on the tool timeout).
