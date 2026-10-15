# Brief 3b — run-1 in-window toxic host (delta for U3)

Worktree: use the retained worktree you are in (prior-pack-diff-u3, detached HEAD at your commit `70933d2f1`).
Leaf: prior-pack-diff. Same constraints as brief-3.

## 1. Goal

Extend the slice writer so run 1 (`pull-slice`) flags at least one host in `flagged_hosts` and run 2 (`pull-slice-second`) drops it — criterion 3 needs a `no_longer_flagged` entry, and your current slices give only `new_flagged` (run 1 `[]`, run 2 `[spam-src-101.test]`).

## 2. Acceptance criteria

- Run-1 slice gains a deterministic mutation adding one in-window toxic backlink host (a `spam-src-NNN.test` style fake consistent with your existing scrub map). Simplest lever is the same one you used: `is_spam` true / high spam score on a host with `first_seen_link` inside the 90-day window.
- Run-2 slice drops that host entirely (no backlinks/anchors from it) so `flagged_hosts` run 1 `[spam-src-NNN.test]` → run 2 `["spam-src-101.test"]` (or whatever set results: run-1 host absent, run-2 host present, ideally at least one `persistent` host if trivial — optional).
- Verify end to end on seeded temp runs (same seeding as before: copy `raw/` + manifest, add `toxicity_window_days: 90` and the `disavow_justification` block the spine seed adds): run `build-disavow.ts` on each and paste `flagged_hosts` for both.
- `pull-slice/PROVENANCE.md` and `pull-slice-second/PROVENANCE.md` updated for the added/removed host.

## 3. Read-first

Same as brief-3: `make-slice.py`, `toxicity-tiering.md` (Tier 1-3 in-window rule), `pull-rebuild.ts`.

## 4. Change list

Amend your slice files (`make-slice.py`, `pull-slice/raw/**`, `pull-slice-second/raw/**`, both PROVENANCE.md). Commit as a new commit on your detached HEAD. `pull-slice` output bytes change — allowed here because run-1's recording is re-captured in wave 2; keep every other row identical. Test-Change trailers per changed fixture path.

## 5. Do-not

- Do not touch anything outside the two slice trees and the writer.
- Do not weaken scrub asserts; the added host must be fake and mapped.
- Mismatch rule from brief-3 applies.

## 6. Ordered steps

1. Add the run-1 toxic host to `make-slice.py` (first-run output) and exclude it in the `--run second` mutations.
2. Regenerate both trees.
3. Seed + build-disavow both; paste `flagged_hosts` lines.
4. Update provenance, commit with trailers.

## 7. Commands

- `python3 .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/make-slice.py` and `--run second`
- `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <tmp manifest>` on each seeded run.

## 8. Done-when, evidence and report

Run-1 `flagged_hosts` non-empty containing the added host; run-2 `flagged_hosts` lacks it and keeps `spam-src-101.test`. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
