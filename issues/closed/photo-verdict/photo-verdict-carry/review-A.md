# Review A: photo-verdict-carry (check.review)

- Base `b0af6392815c` (AKROGON_BASE, origin/main unchanged). Reviewed head `2e0c3e97a41a`.
- Inputs: brief.md, design.md, plan.md, implementation/report.md, the diff `b0af6392815c..2e0c3e97a41a`.

## Verification evidence

- `akrogon verify` is green on `2e0c3e97a41a` (report).
- On the same head: `check-photo-tests-2-1794523331286-2335900.log` (photo-carry, photo-verdicts, satellite-review-spine, unit-outcome-spine, batch-scripts) exit 0. `check-run-fixtures-2-1794523420874-2337863.log` exit 0. `check-render-satellite-1794523549181-2434580.log` exit 0. `bun run hooks:verify` exit 0.
- The photo-carry recording is bound to `f252d0ab9a`. Its `rendered-satellite-review.md` is byte-identical to the head's (`git show f252d0ab9a:<rubric> | cmp`), so the photo-carry recording passes "recording revisions pin the current rubric". That test still fails on the head for `distinct-15` and `stub`. The plan and report record this as red at base (`check-base-unit-outcome-proof-1794520706793-1882929.log`).
- Paid count: 1 of 2. There is one `check-c7-live-*.log`, and `issues/timings.jsonl` has one `check_start`/`check_end` pair for run `8909859f…` (exit 0, 106563 ms). This matches the report's count line.
- Renderer href rule: `photoKeyInputs` calls `hashedAssetHref(entry.page, bytes, ext lowercased)`, and `copyPhotosToAssets` uses the same rule (slug `entry.page`, ext `path.extname(entry.file).slice(1).toLowerCase()`, `site-dist.ts:921-925`).
- Prep writes a carry file for every affected site (`planned` = `siteIds`, `prepare-rendered-review.ts:442`). Every site verify checks therefore has one.
- No `AREA.md` is in the diff. No `learnings/LESSONS.md` change.

## Fixes

- F1 (docs). `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` steps 3-4 are stale after this diff.
  - Step 3 lists the site unit fields without `carry_path`. Neither step says prep writes `08-review/photo-carry.json` on a fresh request or that a resume keeps it.
  - Step 4 still lists the fingerprint inputs without the photo rule identity, and concludes "so any input, package or measure-source change recaptures".
  - Realistic source: this file is the `rendered-review-prep` subroutine injected into the prep worker. It is also the page describing the changed prep behavior (D9).
  - Consequence today: the prep instructions and operator doc leave out the carry file and the rule-identity fingerprint input. A reader is told that a rule text or version change does not start a fresh request.
  - Gap: plan.synthesis requires the checklist to name every affected doc, and implement must update any doc the diff makes stale. plan.md's U4 doc list leaves this file out.
- F2 (test gap, criterion 6). No test catches a swap of the photo and `page_content` branches inside one site in `mergeReviewFindings`.
  - Criterion 6 says the first failed site with a routable defect decides, and a `page_content` finding on that site halts `PAGE_CONTENT_REPAIR_REQUIRED`. That includes a site that also holds a photo fail.
  - I applied that swap at implement (report, "Known limitations", B9), and all 27 photo-carry cases stayed green. "The first failed site's page_content finding decides" uses a site-1 with no photo defect.
  - Blocks per the criterion-named scenario rule. A case on the existing `photo-carry.test.ts` `merge` helper is needed: first failed site holding a `page_content` finding and a fail verdict, expecting `PAGE_CONTENT_REPAIR_REQUIRED`. Under the check.fix exception it should be shown red against that within-site swap.

## Nits

- N1. `buildPhotoCarry` writes `no prior review at ${priorPath}` with the absolute consumer path (`satellite-review-records.ts`, `nothing(...)`). Every create-mode carry file sent to the reviewer then holds a host path. It is harmless today, because no reader parses it. It would become a Fix if a recorded or committed carry file leaked a real consumer path (N6).
- N2. When `prior.photos` is absent, the no-carry reason reads "prior verdicts lack input_key" instead of "prior review holds no photo verdicts". The wording is misleading but nothing depends on it. It would become a Fix if a reader routed on the reason text.
- N3. `photos-file.ts` and `site-render-halt.ts` (`2e0c3e97a4`) are not in plan.md's change list or an `## Implementation notes` line. The report explains why. Deferred because the behavior is unchanged and the cause is recorded. It would become a Fix if the extraction changed renderer output, but `test:render-satellite` is green.
- N4. The known base red ("recording revisions pin the current rubric", `stub`/`distinct-15`) was recorded but not filed through seed-issue's lifecycle filing in plan or implement. Deferred because it changes no verification status. A check.fix pass that holds both base and head runs of that test would file it.

No other documented behavior is affected. `rendered-satellite-review.md`, `rendered-review-verify.md`, `test-rendered-satellite-batch/SKILL.md` and the catalog row match the code.

## Verdict

fix
