# Brief 4: scoped sync for selected rewrites (repair of B F1)

## 1. Goal

A selected rewrite on a finalized site must not mark untouched pages `pending`. This covers plan notes I5 and I6, which refine D1, D8, D10 and D11. The plan is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/rewrite-round/selected-page-rewrite/plan.md`, and the finding is in `review-B.md` F1 in the same folder.

The finding: `data-extraction-finalize` (image-prop-wiring Step 5) writes `entry.images` and `entry.image` into extracted page JSON. That voids the extraction outcome records. The documented procedure then runs a whole-manifest `batch-lane.ts sync` after the selected rewrite. Untouched pages become `pending`, and `finalize/completion-check` Step 1 halts with `BATCH_INCOMPLETE`.

Work is split in two turns:
- **Turn A (now):** code, procedure doc, tests and the driver change. Commit, and do NOT run the capture.
- **Turn B (later message):** A recaptures, and you make the replay green.

## 2. Acceptance criteria

1. `batch-lane.ts sync <manifest> --units <id>[,<id>...]`:
   - It re-evaluates `status:` only for the listed units and leaves every other row's `status:` line byte-identical.
   - Dangling, duplicate or empty ids are refused with the same messages as rewrite (`unmatched rewrite unit_ids: ...`, `duplicate rewrite unit_ids: ...`, `empty rewrite unit_ids`), with the manifest not written.
   - Use one shared selection-check function for rewrite and sync. Do not copy it.
   - Printed counts still cover the whole manifest.
   - `sync <manifest>` with no flag is unchanged.
2. Test in `.claude/hooks/tests/batch-lane-rewrite.test.ts`, at the real CLI and using the committed live recording's extraction state, the same as B's probe:
   - Copy `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/artifacts/**` (with `<consumer>` restored as needed) into a temp repo.
   - Write the image-prop-wiring Step 5 shape (`images: [{slot, src, alt, source, treatment}]` and `image`) into the extracted JSON of an untouched page, for example pelvic-floor.
   - Then:
     - `sync --units <the 2 selected extraction ids>` keeps all 6 rows `status: complete`.
     - A plain `sync` on the same state marks that page `pending`. This documents why the flag exists.
     - Dangling and duplicate ids are refused.
   - The fail-first run on lane head `04ebac06b` (before your change) is red: the flag is unknown, giving a usage exit of 2. Record the tail.
3. `.claude/workflow/orchestrator/parallel.md` Selected-page rewrite:
   - Steps 2 and 3 use `batch-lane.ts sync <manifest> --units <same ids>`, and every selected unit must print and be `complete` before step 4.
   - The closing paragraph explains that a whole-manifest `sync` would mark finalized or refined untouched pages `pending` and `completion-check` would halt. Untouched rows keep the status from their last full sync.
   - The `sync` bullet in the batch-script list (about line 96) mentions `[--units <ids>]` and that the flag leaves other rows untouched.
4. `capture-website.ts` rewrite case (I6):
   - After the create half's extraction sync and before the approved save, render and step 4 snapshot, apply a FIXTURE finalize write-back: image-prop-wiring Step 5 shape on every extracted page JSON. The `src` must be a path that exists in the render scaffold's `public/`, or the scaffold must not need it.
   - The rewrite half's two syncs (writer and extraction) use `--units`.
   - The case records the extraction sync's output in `scripts.json`.
5. `website-rewrite.test.ts`:
   - Add an assertion that after the rewrite's extraction `sync --units`, the recorded extraction manifest has all 6 rows `status: complete`, and the recorded sync stdout shows 6 complete.
   - Add an assertion that the untouched JSON carry the finalize `images` field in both snapshots.
   - Existing c5 checks stay.
   - In turn A these new assertions are red, because no recording exists yet. That is expected, and you must not weaken them.

## 3. Read first

- `review-B.md` F1, and plan I5 and I6.
- `.claude/skills/_shared/scripts/batch-lane.ts` (`sync` at about :607-650, `rewriteItemsFor` at about :318-330).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitStatus`).
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md:116-170`, `.claude/skills/dev-build-astro/subroutines/finalize/completion-check.md:35-50`.
- `.claude/workflow/orchestrator/parallel.md:90-112`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (the rewrite case), `.claude/hooks/tests/website-rewrite.test.ts`, `.claude/hooks/tests/batch-lane-rewrite.test.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths:
- `batch-lane.ts`
- `batch-lane-rewrite.test.ts`
- `parallel.md`
- `capture-website.ts`
- `website-rewrite.test.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/**`, if the scaffold needs an image asset

Nothing else is in this repair. Shared test resource: none in turn A. The live grant belongs to A.

## 5. Do-not

- Do not change `unitStatus`, the artifact drift check or plain `sync`. B requires drift checks to be preserved.
- Do not mark rows complete without a record. Untouched rows are left as they are, never rewritten.
- Do not run the capture or `claude -p`. A owns the grant.
- Do not edit the committed recording. A recaptures it.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

Reasons restated: drift checks and untouched bytes are the whole point, and the grant is A's. The exception is a revised brief.

## 6. Steps

1. Write the batch-lane test (criterion 2) and see it red.
2. Implement `sync --units` with the shared selection check, then get it green.
3. Update `parallel.md`.
4. Change the driver (criterion 4) and the replay assertions (criterion 5).
5. Run section 7.
6. Commit once with prefix `fix(batch-lane):`, no co-author, and trailers:
   - `Test-Change: .claude/hooks/tests/batch-lane-rewrite.test.ts added scoped-sync cases on the recorded extraction state; no existing expectation changed`
   - `Test-Change: .claude/hooks/tests/website-rewrite.test.ts added finalize-state and scoped-sync assertions (review-B F1); no existing expectation changed`
   - `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts the rewrite case applies the image-prop-wiring Step 5 write-back after the create half and syncs with --units, per review-B F1 and image-prop-wiring.md Step 5`

Advisory size: 5 files, under 25 turns.

## 7. Commands

Install deps first: `bun install --frozen-lockfile`.

`bun test --isolate ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts && bun run hooks:typecheck && bun run hooks:parity && bun run contracts:verify`

with `AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1`.

`website-rewrite.test.ts` is expected red only on the new recording-dependent assertions. List them.

## 8. Done-when and report

Section 7 is green, the fail-first tail is captured, and there is one commit with the trailers. Return the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
