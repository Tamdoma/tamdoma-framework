# Report: review-suffix-promise

Serial-solo run (every wave one unit); A implemented it directly. The units
landed during plan.synthesis and were verified again here after the refresh.

## Refresh

- Opening refresh: branch was on `5d2862efd` (the plan-era `AKROGON_BASE`).
  Fetched `origin`, rebased `review-suffix-promise` onto `origin/main`
  `a0348c225e`; new `AKROGON_BASE` `a0348c225e`. Prior head `494d930f` → new head
  `72be8129c` (same two commits, clean replay, no conflicts).
- Final refresh before verify: already on `origin/main` tip; no move.

## Changed files

- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — Process step
  3 item 3 is now "the single `<!-- METADATA -->` delimiter"; the words "and
  everything the brief places after it" are gone (commit `72be8129`). This is
  the whole product diff, per brief and design Q1/1a.
- `.claude/hooks/tests/review-copy-edit.test.ts` — new `website metadata
  suffix` describe with the two criterion-3 cases: a writer-note edit after the
  delimiter stays clean, and a page missing its delimiter line is refused as
  `metadata_delimiter` (commit `8ddc3623`, `Test-Change:` trailer).
- `check-review-edit.ts` intentionally carries no diff. Both deliberate breaks
  were shown red during planning and reverted; break runs re-verified red at
  plan time are recorded in plan.md.

## Proofs (post-rebase head `72be8129`, base `a0348c225e`)

| criterion | command | result |
|---|---|---|
| 3 | `bun test --test-name-pattern "metadata suffix" ./.claude/hooks/tests/review-copy-edit.test.ts` | `check impl-c3-tests: 0` — 2 pass / 0 fail |
| 1 (lane text = source) | `bun -e` contains-check of `## Subroutine: lanes/website` + source vs `plan/rebase-head/website.txt` | `check impl-c1-lane-equals-src: 0` |
| 1 (promise gone) | `! grep "everything the brief places after it" plan/rebase-head/{website,default}.txt` | `check impl-c1-promise-absent: 0` |
| 1 (default = website) | `diff -q` head website vs default | `check impl-c1-default-same: 0` — identical |
| 1 (rest unchanged) | `diff -u plan/base/website.txt plan/rebase-head/website.txt` | `check impl-c1-rest-same: 1` with output showing exactly the one promised line removed |
| 2 | `diff -q plan/base/<route>.txt plan/rebase-head/<route>.txt` per route | `check impl-c2-{landing,pitch,satellite}: 0` — byte-identical |

Builder captures: `check impl-ctx-{website,default,landing,pitch,satellite}: 0`;
outputs under `plan/rebase-head/*.txt`, base-era outputs under `plan/base/*.txt`
(taken while the worktree HEAD equalled the prior base with a clean tree).
Kept logs: `implementation/check-*.log`.

## Checks

- `akrogon verify` on `72be8129c`: **green** (cheap suite incl.
  `hooks:selftest`, which runs `review-copy-edit.test.ts`).

## Limitations / unverified

- None claimed beyond the brief. No model session ran; the leaf claims delivery
  of the new lane text only, not model behavior with writer notes (design Q2/2a).
- Approved-text protection below the delimiter is structural: `approved_spans`
  is collected over the whole file and the script has no diff; no fixture page
  carries a below-delimiter approved span, so no dedicated refusal case exists.
  Recorded in plan.md condition checks.
- Base context captures live under `plan/base/` (leaf artifacts), taken at the
  prior base `5d2862efd`; the criterion-2 diff against head remains valid
  because the builder inputs for landing/pitch/satellite are unchanged between
  `5d2862efd` and `a0348c225e` (verified: head outputs regenerated on the new
  base and still identical).
