# Review A — prior-disavow-lookup (check.review)

- Base: `0823424ea` (origin/main)
- Reviewed head: `462d96958`
- Diff: 101 files, +5478/−938, dominated by two live recordings (spine `analysis-happy` re-capture, `review-upload-confirm`).

## Evidence

- `akrogon verify` green at `992442152` — `implementation/check-cheap-1792011212020-1107578.log`; two empty citation commits (`e2316d678`, `462d96958`) touch no code.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 13/13, including `prior-list` (decoy run folder ignored, `prior status: uploaded`, recorded transcript contains `resolve-prior-disavow.ts`).
- `bun test` `prior-disavow.test.ts` + `disavow-build.test.ts` — 27/27; `--prior-file` rejected by strict `parseFlags`.
- `verify-disavow-tail-build-fixtures.py` — all cases incl. new `09`/`10` green.
- `coverage-unavailable.test.ts` — 18/18; `review-upload-confirm` recording carries `status: uploaded` + transcript token `record-prior-upload.ts`.
- AREA.md files in diff: none.
- No stale `--prior-file`/`prior_disavow` references remain outside intentional deletion guards (verifier `check_docs`, disavow-build test, INDEX.md note).

## Criteria check

1. Uploaded list at fixed place → every line carried, header names status/source, no folder-name read: proven by case 09, spine `prior-list` test, re-captured recording; `parseFlags` + removed flag + `check_docs` readdir guard cover deletion.
2. Absent → ask once → record at place; draft labelled not-submitted; `none` = explicit baseline: `disavow-tail-build.md` step 4 pins the contract; `record-prior-list.ts` + script tests cover all three statuses; case 10 proves draft label and `none` baseline in the header.
3. Review confirmation → `record-prior-upload.ts` copies cumulative as `uploaded` with date; unconfirmed leaves the place untouched: `whole-skill-review.md` step 3 + `record-prior-upload.ts` refusal on missing cumulative; live review recording proves the confirmed path under a real dispatch.
4. Spine replay runs the real builder on upstream output feeding the next stage; discovery deleted: 13/13 green, `replay.ts seedRun` seeds the place matching capture parity.

## Fixes

None.

## Nits

N1. `writePriorList` writes `prior.yaml` before `prior.txt`; a failure between the two leaves `status` non-none with a missing `prior.txt`, which the next build halts on as `prior-meta-malformed`. Reproduction would need a forced write failure (disk-full) — no realistic source today; deferred. Promoted to Fix if a write-failure path is shown reachable in practice.

N2. `resolve-prior-disavow.ts` on a txt-only place prints `{"state":"present","place":...}` without `prior_file` (meta stays absent by design; the builder surfaces `prior-meta-malformed`). An operator-facing caller could mistake bare `present` for healthy. No consumer exists that would — deferred; the shape is documented in the script header.

N3. `disavow-tail-build.md` declares `seo/[site_slug]/disavow/` in `outputs_written` while `whole-skill-review.md` deliberately does not. Phase-level parity resolution passed at `341cf9cf0` (the re-captured analysis dispatch went through), so the asymmetry is a contract-document nit, not a defect; the comment in review explains why it cannot declare it.

## Verdict

`nits`

## check.review re-check (A) — 2026-10-14

Prior reviewed head: `462d96958`. Re-check head: `6ddc055c9`. Range reviewed: `462d96958..6ddc055c9` (repair diff: two capture-driver parameterizations, `replay.ts` helper params, reproduction tests, two live recordings, B's blueprint fix `7d43277e`, citation commits).

Findings:

- F1 satisfied by `recordings/analysis-prior-ask/`: `ask/` transcript executes `record-prior-list.ts` (Bash tool_use count > 0), recorded `prior-place/prior.txt` equals `supplied-prior.txt` with `status: uploaded`; `reuse/` shows zero executions and `reuse/prior-place/` byte-identical. The spine `prior-ask` test replays the reuse run on the recorded place and byte-compares `disavow-cumulative.txt` — live output shows `# prior status: uploaded` / `google-search-console`.
- F2 satisfied by `review-upload-declined/`: handoff `disavow_upload_confirmed: false`, zero Bash executions of `record-prior-upload.ts`, `prior-place/` byte-identical to `prior-place-input/` (`draft-not-submitted`), promote still ran.
- F3 satisfied: blueprint constraint 10 now names the fixed place and recorded statuses.
- Assertion corrections (`f0c0e6ce2`, `6905bc393`) are sound: the injected doc names scripts and children narrate skips, so Bash-execution counting plus byte-equality is the honest negative. Not weakened — the byte-equality assertions are stronger than the original token check.
- `capture-audit.ts` keeps `analysis-happy` behavior identical (default case unchanged); dirty-tree guard scopes per case; `reuse/` seeds keep the recorded place instead of overwriting.
- `akrogon verify` green at `d3a7f0bfe` (`check-cheap-1792021362426-237801.log`); spine 14/14, coverage-unavailable 19/19 on the re-check head.

Verdict: ready (earlier Nits N1–N3 stand as deferred; none promoted).
