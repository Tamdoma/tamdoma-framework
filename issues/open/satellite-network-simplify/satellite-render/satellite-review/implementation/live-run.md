# Live run: rendered-review session (criterion 14)

One subscription session reviews the rendered fixture pairs. No paid API; B runs this after brief-5 lands.

## Fixture pairs

Network `rendered-pairs-2026-05` (fixture phase `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`):

- `pair-a-duplicated`: `site-5` + `site-6`, same skeleton (same chrome and layout, different prose). Expected outcome: `fail`.
- `pair-b-differentiated`: `site-7` + `site-8`, different skeleton and slugs. Expected outcome: `pass`.

## Command

1. Regenerate the pair network: `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts` (stub captures under `.temp/fixture-network-phases/rendered-pairs-2026-05/`).
2. Stage the captures under the real artifact root and run prep for real captures if the session must see PNGs: `bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts rendered-pairs-2026-05` — writes `seo/satellite-network/rendered-pairs-2026-05/08-review/handoffs/` plus `review-manifest.yaml` and `_batch-assignments.yaml`.
3. Run the worker on the subscription session: invoke skill `test-rendered-satellite-batch` with each generated handoff path (one handoff per batch of 10).
4. Verify: `bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts rendered-pairs-2026-05 <gate-handoff-path>` — expected duplicated-fail plus differentiated-pass in `repairs.json` `review_results`.

## Artifacts kept

- Transcript of the session: `implementation/live-run/transcript.md` under this leaf.
- Site reviews: copied to `implementation/live-run/site-reviews/` (the four `site-review.json` files from `seo/satellite-network/rendered-pairs-2026-05/site-{5..8}/08-review/`).
- Captures: `implementation/live-run/captures/` (PNG plus measured JSON per page per width).
- Envelope and report: `repairs.json` plus `rendered-pairs-report.json` copied beside the transcript.

## Resolution rule

#63 resolves only when the session evidence fails the duplicated pair and passes the differentiated pair; on any other outcome leave #63 open and record the discrepancy in the transcript header.
