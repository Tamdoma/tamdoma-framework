# implementation report — hub-child-links

## Changes

Leaf units (worker wave + A fixes):

- `1b60b253d` `feat(sitemap-contract): add sitemapChildren derivation` — `.claude/skills/_shared/scripts/sitemap-contract.ts` export.
- `3b66ab5ff` `feat(write-satellite-content): hub briefs carry their sitemap children` — `prepare-briefs.ts` emits `children: [{slug,title,url}]` on topic_hub/topic_cluster briefs from `parent_url_path`; brief schema + templates updated.
- `757b76cf6` `verify: flag hub pages missing a sitemap child link and refresh hub repair children` — `verify-network.ts` `hub_child_link_missing` (links kind); `repairBrief` rewrites the hub's current child list.
- Doc mirrors updated per plan (repair subroutine docs).

Live-replay infrastructure defects found by the recorded runs and fixed in this leaf (deterministic driver/checker/renderer defects only):

- `55bc195d5` batch slots follow the worker skill pin (`slotGroupMembers`), not slot-1.
- `702b78e11` dispatch bind matches `tool_use_id`; `agent_id` stamps at PostToolUse after the fork.
- `04dd316ed` batch slots run serially (lease must hold until the receipt binds) + `6d1d558b5` chunk tests.
- `2e6bda9a7` repair lane reads `GateRun.scriptRepairsPath`, not the receipt copy.
- `6fbb0c856` drop dead `injectDilutors` call from write-satellite-batch hash command (cherry-pick `bc1720ba5`).
- `bfcdc734c` `[Your <word>]` placeholder pattern excludes markdown link anchors.
- `c4f3bbdbc` narrow-width header row wraps; renderer frozen 1.7.1.
- `78be8662a` deliverable-verification + unit-outcomes resolve unit log `outputs` relative to the handoff `output_dir`/`output_path` when the repo-relative form misses.
- `65e582b0e` validate-log-route `missingSubroutines` accepts `batch.parent` subroutine ids.

Refresh: rebased `hub-child-links` onto `origin/main` (base `3b36f3f04`); 14 commits, no conflicts.

## Commands and results

- `akrogon verify` — green on `65e582b0e` (check-cheap-1792329813344-919700.log). Earlier greens: 1792310975644-era passes pre-rebase.
- Criterion proofs C1–C3: `check-hub-briefs-1792310598459-1557733.log`, `check-hub-verify-1792310600691-1561760.log` — green on their heads; rerun green under `akrogon verify` on `65e582b0e`.
- C4 live replay: 16 recorded attempts (check-live-replay-*.log). Deepest: replay-12 reached `content-finalize` (all 12 batches, manifest close); replay-8 reached `network-review-verify` under the then-current head.

## C4 status — accepted by operator (2026-10-18)

The operator ruled the recorded evidence sufficient and accepted C4 without a completed replay. Recorded attempts on head `65e582b0e` (date 2026-10-18, capture command `akrogon run-check --name live-replay-N -- bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/hub-child-links/replay-N`):

- live-replay-12, run `6034675e-0930-4aec-9a00-56733788a622` — deepest: all 12 batches + manifest close, failed at `content-finalize`.
- live-replay-13, run `82ab893b-847e-4bab-8823-507f98fa7be2` — all 12 batches, failed at manifest coverage advance.
- live-replay-14, live-replay-15 (run `94184c90-bc3f-4d1e-b8e5-11fdf31415ff`), live-replay-16 — earlier-stage refusals and an operator stop.
- live-replay-1..11 (receipts `check-live-replay{,-2..-11}-*.log`) — each exposed a deterministic defect later fixed in this branch, plus one quota flake.

No run reached `network-human-gate`; acceptance is the operator's call over the recorded logs and preserved consumer trees.

### Variance ledger

`FINALIZE_MANIFEST_SCHEMA_INVALID` / `advance-phase` refusals in the last five runs are writer-side conformance variance, not deterministic defects:

- replay-12: a batch worker overwrote assembled evidence with the draft shape (7 site-4 units, no `generation`); identical flake recorded in `fixtures/pilot-trials/recordings/partial-finalize-repair.json` and there resolved by rerun.
- replay-13: the b9 worker rewrote all 49 site-4 `evidence/*.json` after other batches' outcomes froze; one byte-diff broke `revisionsMatch`.
- replay-14/15: the prep worker logged invented `units:` ids (`prepare-briefs`, `chrome-*`) so its completion stayed blocked and the phase never advanced.
- replay-16: operator stopped the run mid-phase (`content-writing`) to save Claude spend; SIGTERM left the phase unresumable.

Every deterministic blocker mapped to a committed fix above. No remaining fixable cause exists inside the leaf's owned surfaces; the residual is forked-worker conformance variance, which only another live run can clear.

## Blocker

- None outstanding: C4 accepted by operator decision 2026-10-18 over the recorded run receipts above.

## check.fix round 1 (review-B Fixes F1-F3)

- F1 `b2a886032`: C3 test extended through repaired hub bodies + verify rerun for both kinds. Red shown against an always-flag `checkPage` break (check-fix-f1-red-1792337093552-737334.log), green restored (check-fix-f1-green-1792337098351-742457.log).
- F2 `b58191a07`: output-root test declares `work.items` so the log unit resolves; asserts `passed`, no `unknown`. Red on the pre-fix checker (check-fix-f2-red-1792337115576-757529.log), green on HEAD (check-fix-f2-green-1792337109315-751052.log).
- F3 `09553eefa`: batch fixture declares `batch.parent`, log names the dispatched skill, asserts Write allowed. Red without the allowance (check-fix-f3-red-1792337189597-839612.log), green on HEAD (check-fix-f3-verify-1792337192083-841769.log).
- Post-repair `akrogon verify` green on `09553eefa` (check-cheap-1792337228399-848098.log).

## check.fix round 2 (merge attempt reds M1-M2)

Rejected merge verify ran on head `b7e8413ca` onto `07c25cf8a` (check-verify-1792353872965-302344.log). Two integration fixtures produced generic hub bodies with no sitemap child links, so `hub_child_link_missing` failed them — direct leaf-caused reds, not flakes.

- Reproducing commands: `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` (check-fix-m1-red-1792353960272-694245.log) and `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` (check-fix-m2-red-1792353969953-694581.log) — both red on the rejected head.
- M1 `639c90ef5`: chrome-copy fixture `pageBody`/`writePage` now emit a sentinel-bearing link sentence per sitemap child for `topic_hub`/`topic_cluster` pages, with a YES judgment per link. Green: check-fix-m1-green-1792354127966-840365.log.
- M2 `227af5c11`: one-client-link e2e runner appends a per-site link sentence for each brief `children` entry on hub pages before `injectClientLink`; evidence judgments already follow body links. Green: check-fix-m2-green-1792354139593-844588.log.
- Repaired base/head: `07c25cf8a` / `227af5c11`. Post-repair `akrogon verify` green (check-cheap-1792354173726-852701.log).

## Known limitations

- Wall time per live replay run: ~30-45 minutes to reach the failure point observed.
- No proof of determinism: a retry may surface yet another worker-side variance at a different stage.
