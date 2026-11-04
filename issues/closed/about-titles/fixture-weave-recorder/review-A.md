# check.review — slot A (initial)

- Base: `5ff37838c6`
- Reviewed head: `b0327a8c1`
- Diff reviewed: `5ff37838c6..b0327a8c1` (13 commits, 9 files)

## Evidence

- `akrogon verify` on `0754dad43` (pre-trailer commits): **green** — full `checks` receipt.
- Paid proof run: `akrogon run-check --name record -- bun record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-03 operator grants" --units site-3/our-story` → **exit 0**, check-record-1793743365971-1153842.log; 88 s wall, 1 batch session `0db6c9cb-...` at claude-sonnet-5-5/high, $0.31.
- Frozen test `.claude/hooks/tests/fixture-weave-recorder.test.ts`: 8/8 green on head (check-cheap-1793723419070-3437089.log), file unchanged since plan.synthesis freeze.
- Summit recorder regression: 4/4 green (check-cheap-1793723028235-3419240.log).
- `Test-Change:` trailers cited on `d85454ab56`, `0c7843e3fe`, `b0327a8c18` for every fixture-tree path the path rule matches (manifest, page, README, meta, brief, evidence); sources are the real session outputs.

## Judgments against criteria and decisions

- C1 (known-good): met. Real session, real finalize, real verify accepted in 1 gate round; `recording-meta.json` names grant, model, session, argv, dispatch, cost, source_revision, date, `verify_baseline_findings` (15 unnamed units keyed by unit id + finding kind). Fixture diff touches only `our-story` page/brief/evidence + its manifest entries + meta; unnamed `pages[]` entries and unnamed `placed_dilutor_urls` rows byte-stable.
- C2 (deliberate break): met — 6 usage-refusal cases exit 2 pre-session.
- C3 (failed-run cleanup): met — setup/session seam failures remove scratch + trust keys.
- D1–D13 followed; D14 implemented faithfully: baseline captured at first repairs-bearing round (pre-repair, before any repair session), keyed `unit_id` + finding code; `checkOutsideBaseline` fails the run on any novel outside finding; `batch-lane repair` is fed a named-units-only filtered envelope so baseline entries never reach a repair session.
- Grant bounds honored and recorded: 1+1 sessions (first pass), then renewed 1 run + 1 rerun; run 4 of the renewed set was a no-session dirty-worktree refusal; meta and report both account every attempt.
- `run-satellite-live-replay.ts` edits are export-only (3 `export` keywords); Summit tests green.
- `advanceChecked --gate-handoff` after acceptance intentionally absent: the recorder ends at accepting verify; the consumer-side advance is caller scope, matching D6's "accepting verify" target.

## Findings

**Nit 1** — `implementation/results.md` was stale first-pass output (claimed "paid run pending"). Removed during this review; `report.md` supersedes it. Deferred: docs housekeeping, not correctness.

**Nit 2** — `budget.batchMax` over-approximates repair sessions (counts repair handoff *files* up to `namedSites + chrome + 1`, while a repair wave can emit ≤1 file per site group). Conservative direction only; cannot overshoot the grant, could in theory under-permit a legitimate multi-site repair wave. Promoted to Fix only if a multi-site repair run is ever attempted under these bounds.

**Nit 3** — `sessions[].dispatches[]` in `recording-meta.json` lacks `unit_ids` (SessionRecord doesn't carry them). Plan D11 names `dispatches(tool_use_id, unit_ids, tier_check)`; tier check results are also omitted from meta (they're enforced at run time via `checkChildTier` + fail). Deferred: meta still names every session/dispatch and tier violation fails the run; a consumer leaf needing the ids can extend meta then.

## Verdict

**nits** — implementation meets every done-criterion on the reviewed head; residual items are doc/meta-shape deferrals with no correctness consequence today.

## Requests

`merge`
