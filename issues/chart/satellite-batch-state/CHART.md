# Chart: satellite-batch-state

## Destination

In satellite-network-v2 (framework), a page that a passing copy review or repair round rewrote reads `complete` in the content lane, so a later targeted rewrite re-dispatches only the chosen pages (#872), and every page body that reaches the build was copy-reviewed after its last rewrite (#868).

Route: lifecycle

## Forks taken

- [page-status](forks/page-status.md): derive satellite page currency from the page-evidence check plus unchanged inputs (A's pick)
- [review-binding](forks/review-binding.md): `00-network/copy-review.json` sealed by the review from disk, body hash only, explicit scope, created by content-prep (A's pick)
- [review-loop](forks/review-loop.md): scoped review inside content-verify (`reviews_with`), gate halts on due pages, existing bounds only, build refuses due pages (A's pick)

## Open forks

None.

## Fog

None. Map merged in [slots/map-merged.md](slots/map-merged.md).

## Off route

- Website lane copy review before `content-writing-verify` repairs (same class as #868, B F12, C 1c): outside this chart's two reports; recorded only under autopilot.
- Website `write-batch` repair outcomes landing in the receipt store (C 1c): only the satellite lane is reported; recorded only.
- `dilutor_choice` repair currency (page-status O1): a non-page update-cycle unit neither report reached; its currency stays byte-based.
- Verify findings that change kind each round are bounded by neither copy-cycle nor staging bound (review-loop L6): older than this chart.
- A fresh `run-satellite-live-replay.ts` recording through the new content-verify sequence (review-loop CP5 cut): no green full replay on record; the next scheduled recording exercises it.
- Meta descriptions, chrome and home-display copy reach the build with no copy review in any walk (review-binding R5, B): neither report names it.
- `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` raw hash drop (page-status K5): switching it needs a consumer repo root, `revisions_current` and its own proof; it does not affect #872.

## Pending steps

None.

## Mode record
- mode 2026-11-24T13:14:00Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl: on full autopilot (signposts: operator, reply 1a); handed lost-stop-hook, satellite-batch-state, satellite-fit-checks, domain-ready-resolver, factory-update-fixture; consultants B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high; switch-on INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"
- mode 2026-11-24T13:31:48Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl: handover 2026-11-24T13:31:48Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/door-reset.log: attended next satellite-batch-state; handed satellite-batch-state, satellite-fit-checks, domain-ready-resolver, factory-update-fixture; lost-stop-hook Handed off 2026-11-24 (issues/open/lost-stop-hook, one leaf close-lost-stop); consultants B t3dm (fw-slot-b, claude/claude-fable-5-2/high), C t3dn (fw-slot-c, agy/gemini-4-neon-high/high), restart them on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md (renumbered 2026-11-24 to the printed round, no answer changed); instructions: "Ok, I'm back, do it." (operator, 2026-11-24, scope: chart seeds #864-#871 and #872 this session), "and restart the two consultants in this tab. The panes are still there." (operator, 2026-11-24, scope: consultant restarts this session), signposts reply "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip" (operator, 2026-11-24, scope: every chart of this session, recorded in forks/signposts.md); carried: paid launches through akrogon run-check under standing 3b; leave the halt-record state.yaml error alone (operator, 2026-11-24)
- mode 2026-11-24T13:32:36Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20592320-c472-4266-8cf5-cea8d24cb027.jsonl: continue autopilot (handover 2026-11-24T13:31:48Z)

## Autopilot

- breach: none observed
- switch-on: INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"
- consultant: B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high (door-created, restarted 2026-11-24T13:03Z in the door's tab at the operator's request); restarted for this chart 2026-11-24T13:34Z as B t3dq, C t3dr
- friction: A ran `hc get` on both door-created consultants between waits at 13:3xZ (A's own call, repaired; both reports still arrived)
- signposts: operator (seventh answer read as 7a, A's) — original in issues/chart/satellite-batch-state/forks/signposts.md
- route: lifecycle
- handed off: issues/open/satellite-batch-state: satellite-pages-derive-currency (#872), assembly-brief-recorded, copy-review-record, verify-reviews-repairs (#868, blocked-by the other two)
- pick against recommendation: none
- recorded only: website lane copy review after `content-writing-verify` repairs (#868 class), website `write-batch` repair outcomes, `dilutor_choice` repair currency, cadence-capture raw hash drop, meta description and chrome copy never reviewed, kind-changing verify loop, fresh live-replay recording (cut), seeds 817 and 823 (website review lanes, near #868, not this chart's)
- usage: chart satellite-batch-state - operator wait 93.4 min, operator turns 4; A=129696, B=292931, C=unmeasured output (outcome partial, before handoff)

Handed off 2026-11-24
