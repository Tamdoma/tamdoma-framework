# Intake: review-freshness

## Scope

Destination: rendered-review-verify halts SITE_REVIEW_STALE or PEER_REVIEW_STALE whenever a review's recorded hashes no longer match the files on disk, whether the review passed or failed, and a failed review never becomes approvable. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#349
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#349

# rendered-review-verify merges findings from failed site reviews made on an older build instead of halting SITE_REVIEW_STALE

Source: Tamdoma/tamdoma-framework#349
URL: https://github.com/Tamdoma/tamdoma-framework/issues/349

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4`, all 10 `site-*/08-review/site-review.json` files had `result: "fail"`, based on captures of the renderer 1.8.4 dists. All 10 sites were then rebuilt on a new renderer 1.8.5. The dist tree and build record changed, so each review's `build_record_hash` and `dist_tree_hash` no longer match the files on disk. The capture manifests were not redone.

Running the rendered-review-verify gate did not halt `SITE_REVIEW_STALE`. It went on to the merge step and halted with:

`HALT: PAGE_CONTENT_REPAIR_REQUIRED: site=site-1 url_path=/: horizontal overflow (360px overflow_x_px 1207, 1440px overflow_x_px 280); an unconstrained photo or wide block pushes the page past the viewport`

That finding came from the old 1.8.4 capture, and the rebuild had fixed the problem it describes.

## Location

test-audit-satellite-network, route `rendered-review-verify`, phase `network-review-verify` of blueprint `seo/satellite-network-v2`. Command: `bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <network_id> <gate_handoff_path>`.

## Reproduction

1. Finish a rendered review in which at least one affected site's review is `fail`.
2. Rebuild that site so its build record or dist tree changes, for example through a renderer upgrade.
3. Run the rendered-review-verify gate without running review-prep again.

Seen once, on all 10 sites.

## Expected behavior

When a review's recorded build, dist or capture hashes no longer match the files on disk, the gate should halt `SITE_REVIEW_STALE` (or `PEER_REVIEW_STALE` for a peer), whether the review passed or failed.

## Urgency

After any rebuild that follows a failed review, the gate reports old findings against the new build and points the operator at the wrong repair. The operator has to know to recapture and re-review.

Workaround: `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at review-prep`, then run review-prep and the rendered review again.

## Suspected cause

`reviewFreshness` in `.claude/skills/_shared/libraries/satellite-review-records.ts` (around lines 782-788) returns `"failed"` as soon as `result.result === "fail"`. That return comes before `freshnessFromHashes` compares `build_record_hash`, `dist_tree_hash` and `capture_manifest_hash`, so a failed review is never classed `stale`. `ReviewFreshness` (line 122) is `"fresh" | "missing" | "stale" | "failed"`, so the value "failed" also stands for "current".

`verify-rendered-review.ts` (around lines 352-369) halts only on `missing` or `stale` for affected sites. It treats `failed` as failed-but-current and merges that review's findings. Peers halt on anything other than `fresh`, so a failed peer would halt `PEER_REVIEW_STALE` whether or not it is out of date.

`reviewFreshnessSync` (around line 840) uses the same order, returning `"failed"` before the hash checks. It is used by `cast-satellite-status-report/scripts/gather-network-state.ts:213` and `workflow/scripts/check-satellite-live-replay.ts:388`. `admin-satellite-approve/scripts/resolve-gate.ts:122` calls the async `reviewFreshness`.

View: both. The reporter saw the halt, and the agent read the code.

Files read: `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`. These are the consumer repo's copies from the installed framework release.

Not inspected: how `resolve-gate.ts` and the status report react to a stale failed review. Whether any caller depends on `failed` meaning current.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "rendered-review-verify freshness" (limit 10) and "reviewFreshness", "failed review stale" and "SITE_REVIEW_STALE" (limit 8), plus the filing account's reports created since 2026-10-19 (limit 30). #341 (closed) is about the same gate but a different defect (LOG_FACTS_UNRESOLVED).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
