# review-A — hub-child-links

Base: `975f25d9c` (merge-base with `origin/main` at review time; `AKROGON_BASE` `3b36f3f04` predates the sibling `run-binding` merge). Reviewed head: `ae5e227d0`.

## Evidence

- `akrogon verify` green on `65e582b0e` (check-cheap-1792329813344-919700.log); `HEAD^{tree}` === `65e582b0e^{tree}` (the two trailer-citation commits are empty), so the receipt covers the reviewed tree.
- Criterion tests: `check-hub-briefs-1792310598459-1557733.log`, `check-hub-verify-1792310600691-1561760.log`; frozen blobs match HEAD (`429f7a8e`, `e1b35ae7`).
- C4: **accepted by operator decision 2026-10-18**. Recorded run receipts `check-live-replay-{1..16}-*.log`; deepest replay-12 (run `6034675e`) reached `content-finalize`. The variance ledger is in `implementation/report.md`. Counted as accepted evidence, not a defect.
- `Test-Change:` trailers present for every changed test-matched path (`satellite-live-replay-batch-phase.test.ts`, `deliverable-verification.test.ts`, `validate-log-route.test.ts`, renderer `1.7.1.json`).

## Decisions check

- D1: `children: [{slug,title,url}]`, hub kinds only, optional schema entry — matches (`prepare-briefs.ts`, `page-brief.schema.json`).
- D2: `sitemapChildren` exported from `sitemap-contract.ts`; prep and repair both call it — matches.
- D3: kind/urlPath resolved sitemap-first, `fields` fallback — matches.
- D4: `hub_child_link_missing` → `links`, runs outside the staleGen gate, detail `<hub> -> <child> <url_path>` — matches; zero-child hub emits nothing.
- D5: `repairBrief` overwrites `children` from the live sitemap — matches.
- D6: hub and cluster templates list every child once; `repair-links.md` plus both mirror docs carry the code — matches.
- D7: update-added child flags via the sitemap comparison — verified by the C3 test.

AREA.md check: `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` make no claims touched by this diff — no documented behavior changed there.

## Fixes

None.

## Nits

- N1: `targetPath` compares URL paths only, so an absolute link on a foreign host sharing the child's path would satisfy the check. Needs `outbound_link_unplanned` to also miss to be exploitable; no realistic source alone.
- N2: `unit-outcomes.ts` rebases missed log outputs under `manifest.output_dir` only, while `deliverable-verification` also accepts `inputs.output_path` as a root — a worker logging under `output_path` passes the checker but still reads as missing in dispositions. No batch handoff observed declaring `output_path` as the unit root.

## Verdict

nits
