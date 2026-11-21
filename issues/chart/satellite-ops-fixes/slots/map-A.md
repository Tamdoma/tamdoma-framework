# Map A: satellite-ops-fixes

Written blind before reading map-B.md and map-C.md. Tier: better-than-training (code on main, read 2026-11-19) unless marked. No seed carries a decision section.

## F1 · #725 proposal binding refuses non-proposal cycle entries (confirmed, wider than reported)

- The check: `readRecordedDilutorFits` hashes every proposal site entry and refuses when the open-cycle entry for that site has a different `suggestions_sha256` (.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:191-210). Callers pass `openCycleSite(...)?.site.suggestions_sha256` (network-plan.ts:1189-1192, _shared/scripts/site-draws.ts:828-831).
- Four writers put a value in that field: drip apply writes the proposal entry hash (write-satellite-publish-cadence/scripts/run-drip-cadence.ts:605), republish writes `sha256({republish, baseline_revision})` (admin-satellite-republish/scripts/republish.ts:96), rebalance writes `sha256('rebalance-dilutors')` (write-satellite-content/scripts/rebalance-dilutors.ts:223) and dilutor-opener writes its caller's hash (write-satellite-content/scripts/dilutor-opener.ts:962-1026).
- Drip apply puts only live sites with ideas into the cycle (run-drip-cadence.ts:530-532), so a proposal listing idea-less sites leaves them free for republish `add` (republish.ts:67, update-cycle.ts:190-197).
- Mirror case the reporter did not inspect: drip apply refuses while any cycle is open (run-drip-cadence.ts:436, update-cycle.ts:181-185), so "republish first, drip adds later" cannot happen. A worse case does: nothing deletes `drip-proposal.json` after a cycle closes (no unlink of `networkProposalPath` anywhere; grep 2026-11-19), so a later republish-only or rebalance-only cycle on any network that ever ran drip refuses the same way for every site the old proposal lists.
- What the binding protects: fits are read only by `new_article` idea id (network-plan.ts:1423-1430, site-draws.ts:1304-1306). Only drip writes `new_article` ideas (run-drip-cadence.ts:337, 351).

Outcome O1: network-plan and the site-draws preview bind a proposal only to open-cycle entries that carry a `new_article` idea; republish, rebalance and swap entries and idea-less drip entries plan with no binding; a drip entry with a `new_article` idea whose hash disagrees still refuses. Deterministic code. Works on the consumer's already-open cycle with no migration (signpost 6a).

Fork 725 (where the fix sits):
- a (A pick) the reader binds only entries that carry a `new_article` idea. Removes the class for every non-drip writer and the stale-proposal case. Cost: an idea-less drip entry is no longer hash-checked, which loses nothing because no fit is read for it.
- b republish (and rebalance, opener) write a value the check skips (e.g. null). Cost: touches three writers and the ledger schema; the stale-proposal case for a site that had ideas in a closed cycle still needs a, so it does not remove the class.
- c a per-entry origin field. Cost: schema change; under 6a the reader fails loud on the consumer's open cycle f53f2515, which has no field, so the reported network stays blocked.
- Pitfall: a stale proposal whose site later gets a new drip cycle. Removed by existing code: drip apply binds the proposal to the ledger's `updated_at` before it opens a cycle (run-drip-cadence.ts:613 and the input_binding check), so a drip entry always comes from the current proposal.

## F2 · #726 operator redesign drops every reason (confirmed, wider than reported)

- The objective is a fixed string (.claude/skills/design-satellite-homepage/scripts/design-prep.ts:347). Repair reasons reach the worker only as `inputs.repair` and `spec.repair` (design-prep.ts:342-344, 840).
- The request file carries only `operator_named_sites` (design-prep.ts:515, `RequestFile` at :227-231). It has no writer in code; operators write it by hand.
- Wider: when a site is operator-named, `repair` is set to null even when a pending `design-review-request.json` or binding repair already collected reasons (design-prep.ts:706-729), and both requests are then consumed (design-prep.ts:847-850). So the gate's own `same_design` reasons and pairs (written by the variety merge, rendered-review-verify.md `## Network variety` step 5) are thrown away exactly when the operator escalates.
- The unit instructions (subroutines/units/site-design.md) say nothing about a saved package already in `output_dir`. A redesign unit reads like a create unit, so keeping the files is a valid reading.
- Recordings: none for the site-design unit (only homepage-chain `s1-display-copy` exists, .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/). Changing the unit text stales no recording, so no paid re-record is needed under signpost 4a.

Outcome O2: an operator-named redesign unit carries the reasons that prompted it (the operator's per-site text from the request file and any pending gate or binding reasons it would otherwise consume) into its handoff and spec, and the site-design unit says a redesign must change what the reasons name rather than keep the package. Deterministic part (prep carries reasons) plus model-facing part (unit text).

Fork 726a (where the reason comes from):
- a (A pick) both: an optional per-site `reasons` map in the request file, plus the pending review/binding reasons prep already reads. Cost: one request-file field, read with a loud refusal on a bad shape.
- b only the operator's text. Cost: the gate's recorded pairs (the exact look-alike pair) are still thrown away.
- c only the gate's reasons. Cost: an operator redesign with no gate finding (taste, client ask) still carries nothing.
- Pitfall: a request naming a site with no reason at all. Fork 726b.

Fork 726b (a named site with no reason):
- a (A pick) prep refuses `DESIGN_REQUEST_REASON_MISSING` naming the site, because the reported failure is exactly an unreasoned redesign that changed nothing. One right answer: the reason list is empty or not.
- b emit the unit with the generic objective (today). Cost: the reported 55 s no-op round.

Fork 726c (split): the prep change is deterministic and testable in design-prep.test.ts; the unit-text change has no recording. One leaf: they prove one outcome (a redesign unit carries and acts on its reason), and no recording forces a split.

## F3 · #727 rendered-review-verify documents a path nothing writes (confirmed)

- The gate doc output says `<network_root>/09-network/STATUS.html plus .status-report.json` (.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md frontmatter `outputs.status_report`).
- The gate calls `runPerNetwork` with no `output_path` (test-audit-satellite-network/scripts/verify-rendered-review.ts:1307-1327), so the default `seo/satellite-network/<network_id>/STATUS.html` applies (cast-satellite-status-report/scripts/lib/state-types.ts:149, SKILL.md `## Input`). The status log goes to `<network_root>/08-review/logs/status-report.log.json` (verify-rendered-review.ts:1318-1324). No `.status-report.json` is written anywhere (grep 2026-11-19: no writer).
- The fixture chain agrees with the code (.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:1416).

Outcome O3: the gate doc names the paths the gate writes (`<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json`). Text only, no fork: the code and the fixture are the authority and the doc is the stale side. Is the subroutine model-facing? The route is "Deterministic work only" (rendered-review-verify.md `## Purpose`); the worker runs one script. No recording of this route found.

## F4 · #728 post-registration steps have no command (confirmed; same gap for existing-mode adoption)

- per-network.md `## Route order per newly registered site` steps 1-5 are model-run: zone resolve, NS activation, `writeTerminalPurchaseState`, `write-site-state domain_ready`, post-purchase validation. `scripts/` holds only check-domains.ts and purchase-domains.ts; purchase-domains.ts stops at `domain.status: purchased` (purchase-domains.ts:19-20, 398-401).
- The existing-mode route (prep/adopt-existing-zone.md) is the same pattern: it tells the model to call `adoptExistingZone`, `buildAdoptionPurchaseLog`, `writeTerminalPurchaseState` and `satellite-ledger-cli.ts write-site-domain`.
- Library pieces exist: `adoptExistingZone` does GET `/zones?account.id=<id>&name=<domain>`, requires `status: active`, and compares public NS resolution to `name_servers` (libraries/domain-purchase-core.ts:426-465); `writeTerminalPurchaseState` validates and writes the log and index (:549); `satellite-ledger-cli.ts write-site-state` exists (.claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts:72).
- Zone branch: `auto_zone_branch.status` is `blocked_pending_smoke_test` (data/empirical-verification-decisions.json), so cf-zone-resolve takes the explicit branch: list zones, create a zone if absent (POST `/zones`). The recorded run found every zone already present (Cloudflare Registrar creates the zone on registration, model-knowledge; no search run yet).
- Recordings: test/fixtures/recorded holds domain-check and registration-status replies, no zones-list reply from a real account; test/fixtures/empirical zones-list is "documentation-shaped only" (empirical-verification-decisions.json `notes`).

Outcome O4: one script finishes every planned site that is purchased or adoptable but not ready: zone lookup, NS check, terminal log, `domain_ready` ledger write and post-purchase validation, idempotent on rerun; per-network.md and adopt-existing-zone.md call it.

Fork 728a (zone absent after registration):
- a (A pick) halt `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT` naming the site; never create a zone. Reason: hard limit forbids a live mutating Cloudflare call at charting, so POST `/zones` cannot be proven; removing the create path removes that proof and the duplicate-zone risk. Cost: an operator fixes a missing zone by hand (not observed in the report).
- b keep create-if-absent. Cost: needs a mutating proof on a throwaway domain zone, which the hard limits refuse; under the cut rule it is cut anyway.

Fork 728b (activation wait):
- a (A pick) one NS check per run through the existing `adoptExistingZone` comparison; a pending zone halts `CF_ZONE_NOT_ACTIVE` and a rerun finishes it. Reason: reuse, no new polling loop, reruns are already the route's recovery.
- b a bounded polling loop over configured resolvers (verify-activation.md). Cost: new timing machinery to test.

Fork 728c (scope): include existing-mode adoption in the same script (A pick: yes, same class, same library calls, removes the last model-run billing-adjacent write in the skill) or only new-mode.

Proofs for O4: GET `/zones?account.id&name` with the assigned account's `CF_<acct8>_API_TOKEN` needs one real read-only observation (needs row N3, pending). Public NS resolution (`dns.promises.resolveNs`) is free and can be observed now with no identity.

## Split

Four leaves, no blocked-by: proposal-binding-scope (O1), redesign-carries-reason (O2), gate-status-path-doc (O3), domain-ready-script (O4). O4 waits on N3 for its charting proof; the other three are free of grants and paid calls.

## Practitioner questions

- #725: should the planner warn that a stale `drip-proposal.json` sits on disk? Not needed once binding follows `new_article` entries; recording only.
- #726: does a redesign spend the repair allowance? Today a create-like unit writes `repairs_used: 0` (site-design.md); unchanged.
- #728: does the script hold `purchase-domains.lock`? It writes the same logs and index, so yes (purchase-domains.ts header).
