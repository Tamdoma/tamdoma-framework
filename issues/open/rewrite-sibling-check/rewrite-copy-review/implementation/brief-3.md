# Brief 3: rewrite capture gains the review step; capture-review records its real command (U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/rewrite-copy-review-u3

## 1. Goal

Extend the website rewrite recorder so its one paid run (run later by A, not by you) records: a post-writer-sync snapshot, a planted cross-page repeat, a write-review-copy route `website` review on the writer dispatch set with `check-review-edit` record/check `--units`, then the extraction rewrite as today. Make `capture-review.ts` write its real invocation as `capture_command` (plan D8, D9, D11 README). You must NOT run either capture script: each run is a paid model session under a one-run grant.

## 2. Acceptance criteria

The replay tests are A's, already committed, and stay red until A records; you cannot turn them green. They define what the recording must contain, so read them: `.claude/hooks/tests/website-rewrite.test.ts` (describe "copy review step" r1-r6, c2, c4, child-pin test) and the "review/website meta" case in `.claude/hooks/tests/client-voice-spine.test.ts` (stage 5).

1. `runRewrite` order after `batch-lane sync rewrite` and the existing `batch-lane create after rewrite` step (which must still print nothing): post-sync snapshot → plant → `check-review-edit record` step → review session labelled `review` → `check-review-edit check` step → post-review snapshot → `batch-lane rewrite extract` and the rest unchanged.
2. `writeRecording` writes `hashes-post-sync.json` (from `run.snapshots['post-sync']`, automatic via the existing loop) and `plants.json` at the case root when `run.plants` is set.
3. The plant function is an exported pure function (text in, result out, no fs) so A can run it on committed pages before the paid run.
4. Script steps record consumer-relative argv (no absolute consumer path), so the replay can rerun `check-review-edit check` from scripts.json in a temp root.
5. `capture-review.ts --case record --lanes website` writes `capture_command: "bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website"`; without `--lanes` it stays `... --case record`. `--evidence-root` is never included.
6. `bunx tsc --noEmit -p tsconfig.tests.json 2>&1 | grep -E "capture-(website|review)\.ts"` shows only the one pre-existing error (`capture-review.ts(503,61) ... 'error' does not exist on type 'PinTestRun'`, line may shift). `bunx biome lint` on both files adds no warning or error.

## 3. Read first

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`: `CaseRun` (:207), `snapshot` (:668), `writerArgs`, `rewriteUnitIds`, `runRewrite` (:765), `reviewEcommerce` (:877, the pattern to copy: record, `reviewHandoff`, session, check), `writeRecording` (:1037), header comment.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`: `LANE_CONFIG` (:159), `reviewHandoff` (:299; non-path keys like `unit_ids` pass through; `previous_phase_handoff_path` comes from `lane.writerHandoffRel`), `writeMeta` (:539), `runRecord`, `main` (:584).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`: `runBun`, `runSession`, `SessionOutcome`.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts:198-235` (CLI: `record|check website <target> <record.json> --units a,b`; selection resolved through `<target>/manifest.yaml`).
- Recorded sample pages: `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/{pelvic-floor,sports-injury}.md`, spec `.../context/writing/hollow-brook/unit-specs/pelvic-floor.yaml` (`inputs.seo.title`).
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths: `capture-website.ts`, `capture-review.ts`, `website/README.md` under `.claude/hooks/tests/fixtures/client-voice-spine/`. Prereqs: none (other workers change product code and docs in parallel; the paid run happens after all land). Shared test resource: none.

**capture-website.ts**
- Constants: `REWRITE_REVIEW_REL = HANDOFF_DIR_REL + '/review-website-001.json'` (matches the id `reviewHandoff` sets); `REWRITE_BEFORE_RECORD_REL = WS_REL + '/logs/writing/check-review-edit/rewrite-before.json'` (under `logs/`, recorded by `recordArtifacts`, outside every snapshot set).
- `CaseRun` gains `plants?: { unit: string; source_unit: string; section: string; sentence: string }`.
- Exported pure plant function. Rule: only body lines count: skip blank lines, `<!-- ... -->` marker lines, and lines starting with `#`, `**`, `-` or `|`. In the source page's `what-to-expect` section, then `service-intro`, then `faq`, take the first sentence of a body line that: holds no digit; holds no capitalized word other than its first word; holds no word of the source spec title (case-insensitive, whole words); and does not already occur in the target page. Append that sentence (with one space) to the first body line of the target page's `what-to-expect` section. Return `{ section, sentence, target }` or `null` when none qualifies. Sections are delimited by `<!-- section: <id> -->` lines (a section ends at the next section marker or `<!-- /section -->` or `<!-- METADATA -->`). Sentence end: first `.`, `?` or `!` followed by whitespace or line end.
- In `runRewrite`, after the `recreate` check and before `extractRewriteIds`:
  1. `run.snapshots['post-sync'] = snapshot(root);`
  2. Source unit = writer manifest row at route `/services/pelvic-floor/`, target = the `rewriteIds` row at `/services/sports-injury/`; read their pages under `CONTENT_REL` and the source spec title from its `spec_path`; call the plant function; `fail(...)` when it returns null; write the new target page; set `run.plants = { unit, source_unit, section, sentence }`.
  3. `fs.mkdirSync` the before-record dir; `run.scripts.push(runBun(run.consumer, 'check-review-edit record', [CHECK_REVIEW_EDIT, 'record', 'website', CONTENT_REL, REWRITE_BEFORE_RECORD_REL, '--units', rewriteIds.join(',')]))` (consumer-relative paths; `runBun` runs with cwd = consumer root and fails on non-zero; confirm in capture-shared.ts).
  4. Handoff: `reviewHandoff({ ...LANE_CONFIG.website, writerHandoffRel: HANDOFF_DIR_REL + '/website-writing-r2-b1.json', extraInputs: { business_data_path: abs(BUSINESS_REL) + '/', unit_ids: rewriteIds } }, root, 'website', REWRITE_REVIEW_REL)`. Check `LANE_CONFIG.website` fields (target, phase `content-writing-review`, project, copyRootRel) fit this consumer; adjust only via the spread. Fail if `website-writing-r2-b1.json` is not among the `batch-lane rewrite` handoffs (use `handoffFilesFrom(rewrite, root)`, lowest batch).
  5. `run.outcomes.push(await runSession(run.consumer, { label: 'review', skill: REVIEW_SKILL, pinSkill: REVIEW_SKILL, phase: 'content-writing-review', handoffRel: REWRITE_REVIEW_REL, handoff }))`. Then fail unless the session's return text and the log at `handoff.outputs.log_path` both show `DONE` (log frontmatter `result: DONE`).
  6. `run.scripts.push(runBun(run.consumer, 'check-review-edit check', [CHECK_REVIEW_EDIT, 'check', 'website', CONTENT_REL, REWRITE_BEFORE_RECORD_REL, '--units', rewriteIds.join(',')]))`.
  7. `run.snapshots['post-review'] = snapshot(root);` then the existing extraction rewrite code.
- `writeRecording`: when `run.plants` is set, write `plants.json` at the case root.
- Header comment `rewrite` entry: name the post-sync snapshot, plant and review step.

**capture-review.ts** `writeMeta`: take the command from `main`: `'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record' + (raw --lanes value given ? ' --lanes ' + value : '')`. Pass it through `runRecord` to `writeMeta`. Nothing else.

**website/README.md**: in the `rewrite` paragraph, name the review session, `hashes-post-sync.json` and `plants.json`.

## 5. Do-not

- Never run `capture-website.ts` or `capture-review.ts` (except `--help`-style usage errors): each run is a paid session under a one-run operator grant held by A. Exception: none.
- Do not edit tests or recorded fixtures: they are A's proofs and recordings. A test that seems wrong is a mismatch returned to A.
- Do not touch product code, skills or orchestrator docs: other workers own them.
- No new runner, pool or helper module: extend `runRewrite` and reuse `reviewHandoff`, `runBun`, `runSession`, `snapshot`.
- A scope change returns a mismatch with evidence; exception: a revised brief from A.

Reasons restated: paid runs are A's under the grant; tests and recordings are locked proofs; other paths belong to other workers; the design forbids new machinery; scope changes go through A.

## 6. Steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. capture-website.ts plant function (criterion 3). Check it with a throwaway `bun -e` against the recorded pelvic-floor and sports-injury pages and print the result in your report; delete any throwaway file.
3. capture-website.ts runRewrite and writeRecording (criteria 1, 2, 4).
4. capture-review.ts (criterion 5).
5. README.
6. Commands in section 7 (criterion 6).
7. Commit `rewrite-copy-review U3: rewrite capture records post-sync snapshot, plant and review; capture-review records its command` (no co-author line).

Advisory size: 3 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u3-tsc -- sh -c "bunx tsc --noEmit -p tsconfig.tests.json 2>&1 | grep -E 'capture-(website|review)\.ts' ; true"` (read the output; only the pre-existing PinTestRun error may remain)
- `akrogon run-check --name u3-lint -- bunx biome lint --diagnostic-level=warn .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`

## 8. Report

Return the commit id, the `check` lines, the plant function's output on the recorded pages, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
