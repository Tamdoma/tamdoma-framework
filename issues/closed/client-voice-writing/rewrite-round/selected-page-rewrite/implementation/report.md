# Implementation report: selected-page-rewrite

- Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`
- Committed head: `04ebac06bdf34d864e3c3426c2349853c7864e83`
- Mode: delegated. Wave 1 was U1 and U2 in parallel worktrees. Wave 2 was U3, with turn A by a worker. A made the live capture and the deliberate break.
- Briefs: `implementation/brief-1.md`, `brief-2.md`, `brief-3.md`

## Commits

1. `cbff7cc97` feat(batch-lane): rewrite subcommand emits selected units with sibling heroes (U1)
2. `00cd1c565` feat(write-content): prep rewrite mode, prep_run provenance, rewrite worker log and selected-page sync procedure (U2)
3. `d0022bc7e` test(website): rewrite capture case, website-rewrite replay test and spine stage 3 rewrite subset (U3 turn A)
4. `04ebac06b` test(website): record the rewrite case on the final skill commit (A, live run)

## Changed files and reasons

- **`.claude/skills/_shared/scripts/batch-lane.ts`** (D1, I2): new `rewrite ... --units <ids>`.
  - It loads through `loadDeclaredBatches`, so the partition check is unchanged.
  - It refuses empty, unmatched or duplicate ids before any write.
  - It filters the published batches to the selection and drops empty ones.
  - create and rewrite share one emit helper. create's emitted set is unchanged.
- **`.claude/skills/_shared/scripts/batch-size-fit.ts`** (D2, D3):
  - One item builder takes the chosen id set. `createBatchItems` passes the unfinished set, and `rewriteBatchItems` passes the selection.
  - Rewrite items on route-bearing manifests get `sibling_heroes` from `parseSections`.
  - A sibling with no page file is skipped. A page with no hero fails `SIBLING_HERO_MISSING:<id>`.
- **`.claude/skills/dev-build-astro/scripts/extract-template-family.ts`** (D3): `parseSections` is exported, and `main()` is guarded with `import.meta.main`.
- **`.claude/skills/write-content/SKILL.md`** (D5): new optional input `rewrite_unit_ids`.
- **`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`** (D5, D6, I1):
  - Rewrite mode with `HALT: REWRITE_UNIT_UNKNOWN`. Steps 6, 8 and 8.4 are skipped, and the existing `batch:` block is kept.
  - `prep_run` in all three spec templates. The Step 7 summary prints `prep_run` and the files written.
  - `outputs_written` for the batch candidate.
  - Steps 2.6b and 2.6c are untouched.
- **`.claude/skills/write-content/subroutines/prep/init-manifest.md`** (D5):
  - Rewrite mode keeps `units[]`, `batching` and the published assignments, and skips Step 4.5.
  - It writes the top-level `rewrite: {unit_ids, prep_run}`.
  - It halts with `HALT: REWRITE_SOURCES_CHANGED`.
- **`.claude/hooks/validation/validate-handoff-schema.ts`** (I3): `collapseSlashes` on both sides of the in-phase provenance comparison. `substituteTemplateSegments` turns a trailing-slash `spec_output_path` into `unit-specs//_batch-assignments.candidate.yaml`.
- **`.claude/skills/write-batch/SKILL.md`** (D7): rewrite rule (repeat no sibling hero passage) and the `## Rewritten units` log section. `batch.reads` is unchanged.
- **`.claude/workflow/orchestrator/parallel.md`** (D8): a "Selected-page rewrite" subsection.
- **`.claude/skills/write-content/subroutines/targeted/apply-change.md`** (D8): one pointer line to that procedure.
- **`.claude/hooks/tests/batch-lane-rewrite.test.ts`** (new, D9): 9 lane cases.
- **`.claude/hooks/tests/validate-handoff-schema.test.ts`** (D9):
  - One new prep candidate case.
  - `makeSubroutineHandoff` now passes a context-folder `spec_output_path` in place of a placeholder `.md`, which would fail the new `outputs_written`. The source is the recorded live prep handoff `website/happy/01-prep/handoff.json`. No assertion changed, and the trailer cites this.
- **`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`** (D10):
  - `rewrite` case under `.temp/client-voice/selected-page-rewrite/`.
  - `runSlots` takes the pin skill and phase, and `cleanup` takes the evidence root. The other cases pass their old values.
- **`.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/**`** (D10): FIXTURE 6-page IA, meta mapping, objectives, extraction seed, site manifest and render scaffold, and saved-source edits (tokens "Maple Street Run Lab" and "Saturday Walk-in Screening").
- **`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/**`** (D10): the live recording.
- **`.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`** (D10): the rewrite recapture command and the inputs line.
- **`.claude/hooks/tests/website-rewrite.test.ts`** (new, D11): c1-c5 plus `checkChildTier`.
- **`.claude/hooks/tests/client-voice-spine.test.ts`** (D12):
  - Blocking stage 3 `rewrite subset` case with 4 links, including a real astro render.
  - The stage 3 todo no longer names this leaf.

## Done-criteria evidence

| # | Evidence |
|---|---|
| 1 | `batch-lane-rewrite.test.ts` cases 1-2. `website-rewrite.test.ts` c1, which checks exactly 2 items, 4 pages identical before and after, a real rewrite reproducing the recorded items, and dangling and duplicate ids refused. |
| 2 | `batch-lane-rewrite.test.ts` cases 3 and 6. `website-rewrite.test.ts` c2: the recorded step 8 printed no handoff, and a real create on the post-rewrite state emits nothing. |
| 3 | `website-rewrite.test.ts` c3: the rewritten specs carry the rewrite `prep_run`, and the sibling specs, `internal-links.yaml` and the assignments are byte-identical. `validate-handoff-schema.test.ts` covers the prep candidate case. |
| 4 | `batch-lane-rewrite.test.ts` cases 4-5. `website-rewrite.test.ts` c4: items are equal apart from `sibling_heroes`, the log lists spec, reads and heroes, and no sibling hero sentence is repeated. |
| 5 | Live run, then `website-rewrite.test.ts` c5: each token appears in its spec, page, JSON and rendered HTML, the 2 rewritten JSON files changed, and the 4 untouched JSON and HTML files are identical. |
| 6 | `client-voice-spine.test.ts` stage 3 `rewrite subset` runs in `hooks:selftest`. No diagnostic stand-in existed, so none was deleted. |

## Commands run

Fail-first runs on base `d112fde3a`, each in a detached `mktemp -d` worktree that was then removed:
- `batch-lane-rewrite.test.ts`: 2 pass, 7 fail. The subcommand was missing (`usage: batch-lane.ts <create|repair|fit|sync>`). Cases 3 and 6 pass on base because they guard existing behavior.
- `validate-handoff-schema.test.ts` prep case: 321 pass, 1 fail. `Input path "batch_assignments_path" references non-existent file: .../unit-specs/_batch-assignments.candidate.yaml`.
- `website-rewrite.test.ts` with no recording (turn A): 0 pass, 9 fail. Each test names the missing recording file.

Lane changed tests after each pick:
- After U1, the five batch test files: 119 pass, 0 fail. `test:extract-template-family` PASS.
- After U2, `validate-handoff-schema`, `website-writer-context`, `website-writer-voice` and `batch-lane-rewrite`: 376 pass, 0 fail.

Live capture:
- Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite`, run on the clean lane at `d0022bc7e`.
- Result: exit 0, wall time 592 s, log `$TMPDIR/sprw/capture-1.log` (`/tmp/akrogon-1000/selected-page-rewrit-b7cf9233b6a5/sprw/capture-1.log`).

  | Session | Wall time | Cost |
  |---|---|---|
  | prep | 186 s | $1.01 |
  | write-1 | 124 s | $0.50 |
  | extract-1 | 114 s | $0.55 |
  | rewrite-prep | 49 s | $0.47 |
  | rewrite-1 | 51 s | $0.31 |
  | extract-rewrite-1 | 63 s | $0.39 |

  The driver's absence check printed `case dir absent=true evidence root absent=true trust entries under root=0`. A re-checked it: `test ! -e .temp/client-voice/selected-page-rewrite` passed, and the `jq` count of `~/.claude.json` project keys under the root was 0.

Replay right after the capture: `website-rewrite.test.ts` and `client-voice-spine.test.ts` gave 53 pass, 0 fail.

Deliberate break: spine `--units` set to `pelvic-floor`.
- Result: `(fail) stage 3: prep > rewrite subset (replayed sports-injury rewrite) > link 1: ...`, with 40 pass and 1 fail.
- Reverted with `git checkout`. The tree was clean afterwards.

Final checks on `04ebac06b`, logs under `$TMPDIR/sprw/`:
- `selftest` check (`bun run hooks:selftest`): exit 0, 3121 pass, 4 todo, 0 fail, 3125 tests across 217 files, wall time 131 s.
- `test` check (`hooks:parity` and `contracts:verify`): exit 0, `contracts: ok`, wall time 2 s. Contracts printed no warning about the changed files.
- `bun run hooks:typecheck`: exit 0.
- `parity` and `contracts` checks are covered by the `test` check, which runs the same commands.

## Grant use

- Grant: `readiness.yaml` grants[0].
- Operations: "one real create and rewrite run through batch-lane and slot dispatch on a scratch consumer" and "spine stage 3 subset recording", one run on the final skill commit, plus "scratch cleanup".
- Target: `.temp/client-voice/selected-page-rewrite/rewrite-sonnet-5-5-high`.
- Identity: the operator's Claude Code login.
- Created: 6 `claude -p` sessions. Their ids are in `website/rewrite/meta.json`.
- Removed: the consumer and its trust entries. The absence check passed.
- No rerun and no parallel copy.

## Slow-run record

- In-branch fixes to other leaves' code: one, the `collapseSlashes` normalization in `validate-handoff-schema.ts`. Its fail-first case is the U2 prep case above.
- Reused stages: none. Every stage ran in the one capture.
- Blocked checks: none.

## Known limitations

- N4: `data-extraction-finalize` is not exercised. The consumer has no media or team inputs.
- N5: the render uses a FIXTURE scaffold that prints JSON values, not the site's real components.
- N7: the rewrite halts (`REWRITE_UNIT_UNKNOWN`, `REWRITE_SOURCES_CHANGED`) are prompt text and are not run live. A missing manifest in init-manifest rewrite mode says "stop and report" without a halt code.
- N3: selected siblings in different batches do not see each other's new hero.
- `batch-size-fit.ts` loads `parseSections` through a typed `require`, because a static import fails `hooks:typecheck` (TS7016) on the extractor's untyped `.js` imports. This follows `context-delivery.ts`. A changed `parseSections` signature would not be caught by typecheck. It would be caught by `batch-lane-rewrite.test.ts` case 5.
- The capture's rewrite ids `sports-injury` and `summit` are fixed in the driver.
- Recorded transcripts contain local absolute paths, the same as the existing `happy` recording. They contain no secret values.

## Unverified criteria

None.

## check.fix round 1 (2026-10-09)

- Input: `review-B.md` `Handed to A`, which holds F1 (finalize voids extraction records, a whole sync marks untouched pages pending and completion-check halts `BATCH_INCOMPLETE`). Review A had nits only, and no Nit got separate work.
- Plan notes: I5 (scoped `sync --units`) and I6 (capture applies the FIXTURE finalize write-back, then syncs with `--units`).
- Briefs: `implementation/brief-4.md` (scoped sync), `brief-5.md` (route-based unit selection). brief-5 expected 64 pass. That count needs `--isolate`. The worker ran without it and got 53 pass.
- Before: `04ebac06bdf34d864e3c3426c2349853c7864e83`. After: `9f9136e6e`.

### Commits

1. `5097b3414` fix(batch-lane): sync --units re-evaluates only the selected rows (review-B F1)
2. `4c8b110b3` test(website): finalize write-back finds the hero in custom-page section maps
3. `bac744867` test(website): select rewrite units by route, not by unit id (worker, brief-5)
4. `9f9136e6e` test(website): re-record the rewrite case with the finalize write-back and scoped sync (review-B F1)

### F1 evidence

- Fail-first: `batch-lane-rewrite.test.ts` tests 7 and 8 were red on `04ebac06b` because `sync` had no `--units` option (usage exit 2). They pass after `5097b3414`.
- Recording: `website-rewrite.test.ts` c6 (all 6 extraction rows complete after `sync --units` on finalized JSON, untouched JSON carry the images write-back in both snapshots) was red on `bac744867` with the old recording. Log: `$TMPDIR/sprw/lane-pre-capture4.log`. It passes on capture 4.
- Test 7 on capture 4: a whole sync now gives `2 complete` and `4 pending`, which is F1's failure on real recorded output. `sync --units` gives `6 complete` and leaves the manifest byte-identical. Test 7's old expectation (`5 complete`, `1 pending`, from a hand-wired pelvic-floor image) contradicted the recording. It was changed in `9f9136e6e` with a `Test-Change:` trailer.

### Captures

| Capture | Head | Result | Wall time | Log |
|---|---|---|---|---|
| 2 | `5097b3414` | exit 1, `TypeError: data.sections?.find is not a function` (homepage and contact key `sections` by id). Fixed in `4c8b110b3`. | 370 s | `$TMPDIR/sprw/capture-2.log` |
| 3 | `4c8b110b3` | exit 1, `batch-lane: unmatched rewrite unit_ids: sports-injury summit` (prep named the units `services-sports-injury`, `locations-summit`). Fixed in `bac744867`. | 406 s | `$TMPDIR/sprw/capture-3.log` |
| 4 | `bac744867` | exit 0, recorded | 599 s | `$TMPDIR/sprw/capture-4.log` |

`$TMPDIR/sprw` is `/tmp/akrogon-1000/selected-page-rewrit-b7cf9233b6a5/sprw`. The failed runs' partial evidence was deleted, and the tree was clean before each rerun.

Capture 4 sessions: prep 187 s $0.88, write-1 106 s $0.38, extract-1 114 s $0.46, rewrite-prep 69 s $0.48, rewrite-1 58 s $0.33, extract-rewrite-1 60 s $0.40. Total about $2.93.

### Commands on `9f9136e6e`

- `bun test --isolate` on `website-rewrite.test.ts`, `client-voice-spine.test.ts` and `batch-lane-rewrite.test.ts`: exit 0, 66 pass, 4 todo, 0 fail. Log: `$TMPDIR/sprw/lane-post-capture4b.log`.
- `selftest` check: exit 0, 3125 pass, 4 todo, 0 fail, 3129 tests across 217 files, 141 s. Log: `$TMPDIR/sprw/selftest-fix.log`.
- `test` check (`hooks:parity` and `contracts:verify`): exit 0, `contracts: ok`, 2 s. Its two warnings name `test-audit-backlink-portfolio/.../anti-ai-smell.md`, which this leaf does not touch.
- `bun run hooks:typecheck`: exit 0.
- Without `--isolate`, the same three files run in one process leak state between files, and `batch-lane-rewrite` tests 3 and 6 fail. Each file passes on its own, and the repo's selftest uses `--isolate`.

### Done-criteria

Criteria 1-6 keep the evidence in the table above, now replayed on the capture 4 recording (lane run above). Criterion 5 also covers c6.

### Grant use

- Grant: `readiness.yaml` grants[0], the operator's Claude Code login. Operation and stop line are unchanged.
- Consumers used: 4 of 6 (captures 1-4), all under `.temp/client-voice/selected-page-rewrite/rewrite-sonnet-5-5-high`, one at a time.
- Captures 2 and 3 were reruns of failed runs. Capture 4 was the rerun after the fix in `bac744867`.
- After each capture, `test ! -e .temp/client-voice/selected-page-rewrite` passed, and the `jq` count of `~/.claude.json` project keys under that path was 0.
- Session ids are in `website/rewrite/meta.json`.

### Remaining limitations

- N4: the real `data-extraction-finalize` still does not run. The capture applies a FIXTURE write-back in the same shape as image-prop-wiring Step 5.
- The capture now selects rewrite units by route (`/services/sports-injury/`, `/locations/summit/`). This replaces the earlier line about fixed ids.
- N3, N5 and N7 are unchanged.
