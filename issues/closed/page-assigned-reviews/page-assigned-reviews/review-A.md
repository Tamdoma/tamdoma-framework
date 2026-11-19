# Review A: page-assigned-reviews

check.review, slot A, 2026-11-19.

- Base: `1b553644e`
- Reviewed head: `14d800fe1`
- Verdict: `fix`

## Verification evidence

- `akrogon verify` green on `14d800fe1` (report.md).
- Criterion runs on the landed commits: `check-land-u1-*` 7 pass, `check-land-u2-*` 231 pass, `check-land-u3-*` 27 pass, `check-c2-break-real-*` exit 1 (2 fail), `check-c4-render-*` exit 0 with the § 2 rule at log line 740.
- Review runs (this seat):
  - `check review-a-repo-rooted-record: 0 .../implementation/check-review-a-repo-rooted-record-1795054105979-2724361.log`: `--record /.spec/shared/business/customers/google-reviews-by-page.md` from a project root holding that record printed `REVIEWS alden-ny 0` and wrote `reviews: []`.
  - `check review-a-relative-record: 0 .../implementation/check-review-a-relative-record-1795054106138-2724432.log`: the same record passed as `.spec/shared/...` printed `REVIEWS alden-ny 1` and wrote the row.
  - The temporary project root under `$TMPDIR` was removed.
- No `AREA.md` in the diff.
- Docs opened for the changed behavior: `extract-unit-specs.md` Step 5d, `kit/contracts.md`, `business-data-discovery.md`, `write-content/SKILL.md`, `admin-add-business-records/SKILL.md`, `writer-brief.md` § 2, `lanes/website.md` Step 6. Each matches the code, apart from F1.
- No grants, no paid or live activity. Count audit: nothing to count.

## Fixes

### F1. A repo-rooted `--record` path silently carries no reviews

- **Defect:** `carry-page-reviews.ts:75` reads `existsSync(record) ? parseRecord(...) : []` on the raw argument. A repo-rooted path such as `/.spec/shared/business/customers/google-reviews-by-page.md` is read as a filesystem-absolute path. It does not exist there, so every spec gets `inputs.reviews: []` and the script exits 0. The sibling prep script `allocate-area-facts.ts:130-131` resolves the same path form with `resolveRepoPathField`.
- **Realistic source:** the recorded real prep run `.claude/hooks/tests/fixtures/client-voice-spine/local/sab-recording/02-s2-prep/transcript-child.jsonl` shows the prep model passing repo-rooted paths to a sibling Step script: `allocate-area-facts.ts /.spec/shared/business/facts/local.md /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/`. Step 5d's command is `--record <business_data_path>/customers/google-reviews-by-page.md`, and prep fills `business_data_path` in the same `/.spec/...` form.
- **Consequence today:** a real prep run that writes the path the way it writes it for Step 5b gets `[]` on every page, exit 0, with no error. A missing `--specs` directory fails loudly, but a missing record does not. The writer then quotes nothing, and the brief's goal (assigned reviews reach the route's spec) fails silently.
- **Criterion hit:** C1, the outcome that route rows land on their route's spec.
- **Repair:** resolve `--record` and `--specs` with `resolveRepoPathField` before use, as `allocate-area-facts.ts` does. Add one reproduction case in `page-reviews-carriage.test.ts`: spawn with a repo-rooted record path under a temporary project root, and expect the rows to land. Show it red on `14d800fe1` first.

## Nits

- **N1.** A `SPEC_INVALID` stop ends with "edit <record> by hand", but the fix belongs in the spec. Deferred because the code and file named in the message point the author at the right spec. Promote on a real run where an author edits the record instead.
- **N2.** A malformed `inputs.reviews` in `check-writing-pages.ts` (exit 2) has no test. Deferred because the carry script is the only writer of the key and writes a valid shape. Promote on a real spec with a malformed key reaching the checker.
- **N3.** A `1 star` row stops Step 5d with `ROW_INVALID`. Deferred because the stop is loud and names the label. Promote on a real record with a singular star count.

## Documented behavior

The docs match the changed behavior apart from F1, where Step 5d does not say the path must be cwd-relative or absolute.
