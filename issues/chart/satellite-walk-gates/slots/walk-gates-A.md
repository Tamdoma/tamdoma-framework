# walk-gates, slot A notes (2026-12-02)

## Q1 (#1000) leftover same_design pairs

Pick: a pair with no member holding the allowance, and a pair wholly outside the walk's scope, writes no envelope `repairs` entry. verify-rendered-review.ts records such pairs as a non-holding list in the envelope (beside `review_results` and `p2_coverage`), and the pre-gate STATUS it already renders lists them with the pair, kind/state and reasons, so the operator decides at network-human-gate: approve, or name sites for redesign through the existing `operator_named_sites` route (runbook.md:75, design-prep.ts reads it). Delete `00-network/homepage-design-blocked.json` with its writers (verify-rendered-review.ts:1241-1253 `design-blocked` entries, design-prep.ts:223-227 and :797-803 blocked-row writes), the `design-blocked` judgment in rendered-review-verify.md steps 5-6 and runbook.md:75's "exhausted design repair" wording, and the fixtures that assert blocked rows. A holder pair still gets its one `design-repair` request and still holds the gate (that is the one allowed repair).
Reason: the gate hold is `envelope.repairs.length > 0` (resolve-gate.ts:87-88, rendered-review-verify.md step 6). A blocked row is an operator entry that only redesign clears, and redesign of one site creates new pairs (#1000 round 3), so the hold is the loop's engine. The human gate already exists and is the balancing loop. A pair involving a repaired member already never moves to its peer (step 5), so after one round new pairs mostly involve spent sites and land as findings: the walk reaches the gate in about two rounds.
Cost: look-alike sites can ship if the operator approves without reading. Removed by the STATUS listing and the approval reading the same envelope field.

Rejected:
- Operator accept/waive record per pair: adds a record type and keeps the hold, so every round still stops for operator entries (L4 stays).
- Network-level "one variety round per walk" counter: adds round state; the per-site allowance already bounds it.
- Distinct header/menu pattern per site in network-plan: attacks the source but adds planning code and contact/thank-you pairs still appear (#1000 round 4). Later chart only if gates keep rejecting.

Evidence (better-than-training, read 2026-12-02): resolve-gate.ts:83-89; rendered-review-verify.md steps 5-6 (Merge, Gate hold); verify-rendered-review.ts:697-855 mergeVarietyFindings, :1236-1253 blocked envelope rows; homepage-design.ts:16-28; repairs-envelope.ts:19-26 (no non-holding field today, `operator_dispositions` is unrelated).

Pitfalls:
- Findings ignored at the gate: the STATUS lists them and the leaf's done-criterion shows them in the rendered STATUS.
- Approval reads a field verify did not write on old envelopes: the parser treats a missing list as empty (old envelopes predate pairs-as-findings, fine).
- `acceptance` stays null for paired sites (rendered-review-verify.md, last paragraph of Network variety). Open: does anything downstream (deploy, republish) refuse a null acceptance? If yes, the leaf must name it.

Question the fork does not ask: should an out-of-scope pair (both members outside the cycle) even be judged? It could be dropped instead of listed. I keep it listed: the operator sees network-wide look-alikes once per gate.

## Q2 (#975) unanswered photo gate

Pick: a blocking route-scoped verification gate for dev-render-satellite's photo-gate route that refuses completion unless every affected site holds a parsing `06-images/photos.json`. Existing machinery: route-scoped blocking script gates in `skills/<skill>/verification-gates.json` (write-satellite-content `chrome-copy-complete` checks each affected site's chrome.json with `${network_config_path} ${network_root} ${network_id}`). A blocked completion does not advance (skill-completion.ts verdict GATE_FAILED; posttool-core.ts:432 noop when verification failed on a non-checkpoint phase), so the phase stays at network-photo-gate and a later dispatch with `--reply` is not stale. photo-gate.md step 3's "wait inside this same dispatch, a later dispatch cannot carry the reply" becomes false and is replaced by "end the dispatch; the next dispatch carries the reply". Retires learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md.
Reason: every answered reply writes photos.json for each affected site (skip and empty done at step 4, done at step 5, keep at step 6), so "file present for every affected site" is a one-right-answer invariant from one writer. The check sits at the phase boundary, before network-homepage-design spends paid generation. dev-render-satellite is `context: fork`, so a forked run waiting for an operator reply inside one dispatch is the fragile part; the gate removes the need.
Cost: one gate JSON entry and one small script (adds code, about 30 lines). The complexity (prose-only hold) is the cause, so adding a deterministic check is permitted by the operator's words.

Rejected:
- Halt only in network-build: network-homepage-design runs first and reads photos loosely (design-facts.ts:172-180, homepage-design-render.ts:659), so paid design runs on unanswered photos.
- `checkpoint: true`: adds a second operator approval after every reply on every walk.
- Halt in `loadPhotosFile` on missing: breaks review records for peers and old networks (satellite-review-records.ts:492,566,637,1658 also call it; read-only peers get no photos.json, photo-gate.md step 2).
- CLI `awaiting_reply` as a HALT line: the hook reads the forked skill's final text, so the block depends on the model relaying it.

Evidence (better-than-training, read 2026-12-02): photo-gate.ts:144-148, :584-586, :742-773; photo-gate.md steps 3-6; posttool-core.ts:392-470; skill-completion.ts verdict chain (GATE_FAILED); write-satellite-content/verification-gates.json; learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md.

Pitfalls:
- Gate site set differs from the CLI's `--sites`: the gate uses affectedSites(ledger, config) like chrome-copy-complete; open for the plan whether the handoff's site_ids narrow it.
- A stale photos.json from an earlier cycle passes the gate: open. Does an update cycle remove or re-stamp photos.json for affected sites before asking? If not, the gate needs the file written after the phase entry (the hook's phase entry time). Charting proof needed.
- Route-scoped gates must fire for a phase-scoped dispatch: chart proof that the photo-gate route resolves for the gate (`routes: ["photo-gate"]`).
