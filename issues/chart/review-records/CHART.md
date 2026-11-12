# Chart: review-records

## Destination

Each satellite review fact is derived once and every consumer reads it through that one derivation: the rendered-review envelope has one path that the verify writer, the phase close, the approval step, STATUS and the design acceptance record all use, whatever the gate handoff's outputs hold; the gate log's repair count is the envelope's; STATUS shows a site's halt and next action from the phase outcome that actually covers the site, and shows each site's assigned hosting account before approval and after deploy from the approval's own derivation; and `satellite-review-records.test.ts` passes on main against the current P1-only record contract. Destination repo: framework. #616 (photo verdict reuse) was split to issues/chart/photo-verdict at the opening map.

Opening map, 2026-11-12: slots/map-merged.md (A,B,C,D). Split (A's pick under autopilot, round printed in A's terminal): one issue `review-records`, three parallel leaves: records-tests (#611), envelope-one-path (#589, #610), status-facts (#614, #615 and the dead deploy fields). Rejected: keeping #616 here (parks the main red behind N4), four leaves (B; an extra lifecycle run for two small outcomes in one file).

Route: lifecycle

## Forks taken

- [map locks](forks/map-locks.md): rewrite the stale tests to the P1-only contract; stamp counts the envelope; one owner for the envelope path; STATUS reuses the approval's account derivation

- [review facts](forks/review-facts.md): envelope at `network-paths.ts` `reviewEnvelopePath`, found first by `gateReceiptDirs` from `inputs.network_id`; halt from the ledger row or the latest covering failed entry, with per-site producer completions; account from one extracted approval function; test file run as the leaf proof, wiring left to N4

## Open forks

none

## Fog

## Off route

- Other unrun `*.test.ts` files repo-wide: a wider class than this chart's outcome; recorded only (D Q8).
- The eight other inline `phase_log` readers with their own selection rules (D X4): only STATUS is in this chart's outcome.
- `PHOTO_REPAIR_REQUIRED` naming only the first failing photo (D X6): moves with #616 to photo-verdict.

## Pending steps

none

## Mode record

- mode 2026-11-12T10:27:09Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79cf386a-b1cd-4f04-ab64-ea8db09fa08c.jsonl: on full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12; A answers the signposts and every fork; approvals stay the operator's); handed form-delivery, pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; consultants B codex gpt-6.1-sol high, C pi meta/muse-wonder-full-1.0 high (effort A's choice, the operator named none), D claude claude-fable-5-2 medium, all door-created
- handover 2026-11-12T10:48:28Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/door-reset.log: handed form-delivery (waiting: N3, N4), pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next pinned-toolchain; consultants B t1d9, C t1db, D t1dc; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- handover 2026-11-12T11:33:35Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/door-reset.log: handed form-delivery (waiting: N3, N4), review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next review-records; door t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4.jsonl; consultants B t1df, C t1dg, D t1dh; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T11:34:25Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e855482a-bfb9-4ba8-9b83-3171fc7b2f17.jsonl: continue autopilot (handover 2026-11-12T11:33:35Z)

## Autopilot

- switch-on: INTAKE.md, Source: operator 2026-11-12
- consultant: B t1d9 codex gpt-6.1-sol high, C t1db pi meta/muse-wonder-full-1.0 high, D t1dc claude claude-fable-5-2 medium, all door-created by this door
- signposts: A — original in issues/chart/form-delivery/forks/signposts.md
- route: lifecycle
- consultant: restarted for this chart as B t1dn, C t1dp, D t1dq (same recipes); opening map collected from all three
- split: #616 to issues/chart/photo-verdict (A's pick, split round 1a), placed right after this chart in the session order
- recorded only: the five charts left open by earlier door sessions (directions-duplicate-site, framework-check-review, humanizer-occurrence-count, image-generation-lane, topic-theme-fit) wait on the operator's own replies and are not in this handed list; skipped identities #576, #583, #595, #596 are owned by those open charts and stay open; flaky tests from `akrogon flaky` are outside the handed list
- pick: review facts 1a 2a 3a 4a (A, autopilot; final shape checked twice by B, C, D)
- recorded only: standing dissents on review facts (B, C, D test wiring in the leaf; C ledger-only halt); domain-lane carry note written to issues/chart/domain-lane/CHART.md
- friction: the first P-nid probe used the bare blueprint name, which `parseBlueprintPhases` does not resolve (null phases, no route); the qualified name `seo/satellite-network-v2` resolved it
- handed off: issues/open/review-records/ records-tests, envelope-one-path, status-facts (parallel, no blocked-by; sources #611, #589, #610, #614, #615 on every leaf)
- recorded only: leaf review held disagreement, per-leaf sources (C,D), kept issue-wide per shapes.md; unrelated red on main, `artifact-contracts.test.ts` "the write-network-link-plan copy is gone and no file references its path" (tracked `issues/history/leaf-migration/` files name the path)
- friction: the leaf-review draft copy under slots/leaf-drafts was removed after the corrections; the final versions are the files in issues/open/review-records/
Handed off 2026-11-12
