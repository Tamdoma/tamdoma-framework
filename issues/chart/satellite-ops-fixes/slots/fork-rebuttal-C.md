# Rebuttal, Slot C: satellite-ops-fixes

## Q1 · #725 where the binding fix sits
Disagree with 1a and with B's "~20 fixtures" cost claim. Widening `cycle_site.suggestions_sha256` to `string | null` in `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:918,963` and `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:22` is additive: **zero** existing 64-hex test fixtures break. Only 1 test pin (`.claude/hooks/tests/republish.test.ts:179-181`) and the non-drip writers (`republish.ts:96`, `dilutor-opener.ts:962,970,1018,1026`, `predeploy-dilutor-swap.ts:307`, `rebalance-dilutors.ts:223`, `record-fixture-weave.ts:618`) change. Consequence of 1a alone: violates signpost 3a by leaving synthetic non-proposal hashes in `suggestions_sha256` at creation; any future reader binding non-`new_article` ideas to `drip-proposal.json` will hit the same two-meaning defect. Take 1b (writers emit `null` plus 1a's `new_article` reader rule so already-open cycle `f53f2515` still plans without migration).

## Q2 · #726 where the redesign reason comes from
No disagreement.

## Q3 · #726 a named site with no reason at all
Accept A's middle reading (refuse naming the site only when both operator text and current-revision gate reasons are empty); disagree with unconditional 3a. Consequence of unconditional 3a: rejects `{"operator_named_sites":["site-2"]}` even when rendered-review gate findings already sit on disk in `design-review-request.json` or `homepage-design-blocked.json`, forcing manual copy-paste of existing artifacts.

## Q4 · #726 how the redesign reaches the worker
Disagree with B's spec-only objective option. `.claude/skills/_shared/scripts/context-build.ts:409` prepends `## Handoff` at the top of worker context; leaving `design-prep.ts:353` at `"Design the homepage for site ..."` contradicts `spec.redesign` (the reporter's `jq` workaround fixed `.objective`). Keep a one-line redesign summary in `handoff.objective` alongside `spec.redesign`.

On split: no disagreement with A's single free leaf and dropping L2b — no `site-design` recording exists (`homepage-chain` uses a fixture) and a model choice alone never buys a paid call (`standing-design.md`, script-check line).

## Q5 · #727 which side is right
One factual addition on B's test note: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:5283` checks `STATUS.html` at the network root only — it does not assert `08-review/logs/status-report.log.json` or the absence of `09-network/STATUS.html` and `.status-report.json`. Extend that existing check by two lines rather than leaving the companion log unproven. Otherwise no disagreement.

## Q6 · #728 the post-registration command
Disagree with B leaving `existing`-mode adoption out of the script: `adoptExistingZone` and `buildAdoptionPurchaseLog` already exist in `domain-purchase-core.ts:426-482`; wiring `existing` mode in the same script costs ~20 lines and removes the last throwaway-script path in `per-network.md` (`## Route order per newly registered site`).

On activation polling: no hard dissent against one-check-per-run (A,B) given no polling bound has a named source (`standing-design.md`), provided `per-network.md` states the rerun loop and `validation/verify-activation.md` drops its unimplemented multi-resolver/TTL prose. Consequence if omitted: doc/script drift persists. Also add the new script to `check-domains.test.ts:297-331` so its launch lines enforce the `--env-file` contract.

## Split
No disagreement with four free leaves (#725, #726, #727, #728), no blocked-by edges, and #728 waiting on N3.
