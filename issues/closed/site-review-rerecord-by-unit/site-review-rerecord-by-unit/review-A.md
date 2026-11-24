# Review A — site-review-rerecord-by-unit (check.review)

Base: `093980a491` (origin/main) — Reviewed head: `7dc0364ad9` —
2026-11-23.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`
  on the reviewed head earlier this session: 33 pass / 0 fail (the
  leaf's `akrogon verify` receipt on `7dc0364ad9` also green).
- Both committed recordings replay through `gate-repairs.ts emit` and
  `batch-lane.ts repair` inside the test's tmp git root: unacceptable
  stages units `index`, `services`, `products-drain-jetter` plus operator
  dispositions; acceptable routes its one recorded cause to
  `operator_dispositions`.
- Recording integrity read directly:
  `review-unacceptable` manifest `total_routes` 6, `routes[]` the five
  looked-at paths with named selection rules; `site-review.json.routes`
  the same five; `findings[]` all cause-keyed with non-empty `routes[]`
  (9 causes: colors x2, missing-action x2, shape-fit x2, status-page,
  first-screen, image-delivery, card-navigation — producers
  `dev-assemble-batch` and post-redirect `operator`).
  `review-acceptable` verdict `pass` with one cosmetic
  `jetter-hero-unsized` cause bound `operator`, `routes`
  `['/products/drain-jetter']`; 1 image `unobserved`, oversized pointer
  flagged, card controls as seeded. `handoff.json`,
  `session.json` (1 dispatch, `claude-sonnet-5-5`), hook captures,
  `meta.json`, `transcript-child.jsonl` all present.
- Model-choice read (criterion 2 second half, D12 paths): cause names
  and summaries are coherent and match the seeded defects; first-screen
  numbers cite real bounds; producer reasons (template-missing action,
  writer flattening, manifest-less 404) hold. The recording's own item
  text marks `jetter-hero-unsized` cosmetic/not-worth-a-round, matching
  the operator binding.
- Paid-run ledger in `report.md` joins to `run-check` names/runs; every
  paid session ran under `akrogon run-check --sessions`; the over-bound
  session 7 is recorded, salvaged and marked superseded.
- `learnings/LESSONS.md` not touched in the diff.

## Findings

### Fix F1 — README claims the carry recording exists

`recordings/review-carry/` "each hold one real claude -p session" and the
closing paragraph says the test "replays all three recordings" with a
"carry block" asserting carried routes — but the carry recording was
dropped under the brief's criterion-2 correction (2026-11-23) and the
carry describe/replay blocks were removed in `f6dd662208`. Same file
also says the acceptable recording has "empty findings"; the recorded
`findings.json` carries one cosmetic cause.

Realistic source: anyone reading the fixture doc or re-recording with
`SITE_REVIEW_CASE=carry` and finding no committed `review-carry/`;
consequence today: false doc claims and a dead-pointer description of
the test file. Criterion: doc-truth/recorded-output — the README is the
recording layout's own documentation.

### Nit N1 — carry driver path unexercised end-to-end

`restoreCarryLane`/`checkCarryManifest` had two real bugs found only by
running them (log-collision, kit-dist recopy). They are committed fixed,
with the free CLI refusal test covering only the missing-base path.
Deferred: the carry recording itself was explicitly dropped by the
operator's criterion-2 correction and `report.md` states the carry half
unproven with the capture command; promotion would need a paid session
the operator already declined.

## Verdict

`fix` — one Fix (F1, doc claims vs recorded reality).
