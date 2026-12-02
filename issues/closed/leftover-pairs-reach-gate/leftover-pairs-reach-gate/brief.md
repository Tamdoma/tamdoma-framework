# Brief: leftover-pairs-reach-gate

## What

In satellite-network-v2's network-review-verify, a `same_design` pair that no member can repair (no member holds the design-repair allowance) or whose members all lie outside the walk's scope no longer becomes a `design-blocked` envelope entry or a row in `00-network/homepage-design-blocked.json`. The pair stays only in `08-review/variety-findings.json`, and the pre-gate STATUS that verify already renders lists every `same_design: true` pair from that file, so the operator decides at network-human-gate. The blocked-row state, its writers, its readers, its docs and its tests are deleted. A spent site whose own failed review carries a `design` finding halts verify with `DESIGN_REPAIR_REQUIRED` naming the site and the `operator_named_sites` redesign route. A pair with a holding member still gets its one `design-repair` request, which still holds the gate.

## Why

#1000: a 10-site network ran four build and review rounds of 1.5 to 2 hours each and never reached network-human-gate. Each blocked row is an operator entry in `08-review/repairs.json`, and any non-empty `repairs` list refuses the advance and the approval. Only a redesign clears a blocked row, and each one-site redesign creates new look-alike pairs, so the hold drives the loop. The human gate is the balancing step that already exists for this judgment (signpost 2a).

## Done-criteria

1. On a network whose remaining `same_design` pairs each have no member holding the allowance, or lie wholly outside the walk's scope, network-review-verify succeeds, writes `08-review/repairs.json` with an empty `repairs` list and writes no `00-network/homepage-design-blocked.json`; approval's review check (`assertReviewedBuilds`) then passes on that network. Shown failing before the change and passing after, through the verify script on a fixture network.
2. The STATUS.html rendered by that verify run lists each `same_design: true` pair in `08-review/variety-findings.json` with both site ids, the page kind or state, and the four aspect reasons (composition, type, colour, imagery). A network with no such pair shows no variety entry. Through the status report's own per-network run (verify halts `VARIETY_FINDINGS_MISSING` or `VARIETY_FINDINGS_INVALID` before STATUS on two or more sites): a network with no `variety-findings.json` renders STATUS with no variety entry and no partial-render banner, and a present but unparsable file renders as one attention risk, not as a partial.
3. A pair with a member holding the allowance still writes that member's `05-design-system/design-review-request.json` and its `design-repair` envelope entry, and that entry still refuses the advance (existing behavior kept).
4. A site without the allowance whose failed site review carries a `design` finding makes verify halt `DESIGN_REPAIR_REQUIRED`, naming the site, the finding and the `operator_named_sites` route in `00-network/homepage-design-request.json`, with no envelope written, collected beside the other repair classes.
5. No script, doc or fixture under `.claude/` writes or reads `homepage-design-blocked.json`, the `design-blocked` judgment or the prep record's `blocked` field, recorded dispatch transcripts excepted, and design-prep builds redesign reasons from `operator_reasons` and live review reasons only.
