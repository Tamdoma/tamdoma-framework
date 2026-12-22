# Merged: map

One consultant return, relabelling skipped. B: address t6hp, session in seats.yaml, 2026-12-16. Tags: A, B. Code checked at 2701270b71.

## Carried points

Keeping several variants (#1072)

- C1 (A, B). The plan stays. "Live" becomes the plan minus retired designs while nothing is selected. No subset file (P2), no replan (P3), no refine per variant (P4).
- C2 (A, B). select-mockup.ts stays the only writer. `select` with several paths keeps those planned variants, retires the rest and leaves no design selected. Running it again with another list can bring one back. Fresh blueprint entry clears retired_designs too.
- C3 (A, B). Comments and edits happen while lens-client-review waits, through earlier-phase dispatches. No phase change in the blueprint.
- C4 (A, B). Every candidate round needs the accepted review of its current bytes. Only the refined single design keeps today's exemption.
- C5 (B, corrects A). The page set of a publish follows the selection, not the presence of final.html. A's first form (file present or not) published an unrefined variant when the refined file was missing, and the fixture `publish-staging-refine-missing-final` caught it. Rule: round 1 or nothing selected publishes the live variants. A selection after round 1 publishes final.html plus extra pages, and stops when it is missing. Cost: the refine-round fixtures get the selection record a real run has.
- C6 (B). variant-assembler.md lines 91, 92 and 220 ask for every number 1 to N when nothing is selected. They ask for the live set instead.
- C7 (A, B). Wording changes go to the shared writer page, then to every kept variant. Two kept variants asking for different wording of one string is the operator's question before any edit. No parallel copy per variant.
- C8 (A, B). The four blueprints change together.

Closing comments (#1073)

- C9 (A, B). One resolve command, one confirmation, two grounds per id: edit proof as today, or a reason the operator confirmed. Same PATCH. The reason is kept in round-NNN/resolve.json, Lens does not show it. No new dispositions (P6), no closing by the client (P7).
- C10 (A, B). The manifest input becomes optional. The snapshot stays required, and the id must be in it.
- C11 (B). The decision travels in the confirmed connector handoff with id, reason and fingerprint. A changed comment is refused before the PATCH.
- C12 (A, B). Today only comments applied in the latest round can close at approval. Both ran it.

## A's leaning where the maps differ

- D1. Who applies the comments on kept variants. A: the repair lane as it is. The orchestrator writes the comments as `functional` findings on the kept variants, then `gate-repairs.ts emit`, `batch-lane.ts repair`, design-variant-batch, content verify, audit, publish. Run slots/client-round-probe.ts: emit 0, repair 0, one handoff per variant, and the real pretool hook admits both repairs, the content verify, the audit and the second publish with the Lens checkpoint pending. B: a second mode of the refine route that edits the whole kept set, with a new input, a new manifest shape and a rewind to mockups-finalize. B's refusal `UNMAPPABLE_FINDING` came from the kind `annotations`. The kind `functional` maps.
- D2. When applied comments close. A: at the refine checkpoint before either exit, as the built-site loop does in every pass. Then a known id that is still open means a person has to look, and refine Step 4's two rules become one: known id goes to needs_operator. B: stays at approval, and earlier applied edits close by operator reason.
- D3. Order. A: #1073 first, #1072 blocked by it, because comments on candidate rounds have no manifest and stay open, so the next pull returns them and they are applied twice. B: independent.
- D4. Reason binding. A: id, reason, fingerprint. B adds project, round, duplicate and retry rules. A's ground: the snapshot path already names the project and round.

## Not carried

- N1 (B). A kept set bound to the active publish by path and hash before edits. Ground: the audit after the edit judges the new bytes, and publish refuses stale ones. Nothing is selected, so no hash is claimed.
- N2 (B). Conflict grouping by replaced span. Ground: C7 states the rule, and the orchestrator reads the comments in one pass.
- N3 (B). `scanRounds` beyond round 999. Ground: no client reaches it.
- N4 (A). Letting closure proof follow already_applied back to the proving round. Ground: D2 removes the case.

## Open

- Q1. Does any shipped walk reach round 2 with no selection on the single-design path, such as one requested variant? C5 would then publish that variant again instead of final.html.

## map-rebuttal, 2026-12-16

One return, relabelling skipped. B: address t6hp, session in seats.yaml. Each point was checked at the cited lines.

- D1 stands as A leaned, with two corrections carried (B). Each repair item names the comment id, the concrete target and the change, and an agreed wording change is an item on every kept variant. The content check gets the original prep handoff, as on the first pass. B found no need for a second refine mode.
- C2 corrected (B). Each kept path is matched to the active round's published path and hash, as a single pick is today (local-business-website.md, Phase 4b-r checkpoint contract). So a variant dropped in an earlier round does not come back by `select`: it missed the edits since. N1 is answered by the same rule.
- Q1 closed (B). No shipped path reaches a second refine round without a recorded pick, also with one requested variant.
- C5 stands. B's case needs a pick before the first publish and that publish interrupted. The next publish is then round 2 with a pick and no final.html, and it stops by name. Today's code stops the same way. Ground for leaving it: no comment is lost and nothing wrong is published.
- D3 corrected (B). A comment can stay open after its edit when the close is declined or fails. An id in an earlier round's snapshot is therefore never applied again by itself, it goes to the operator. Leaf order stays: without closing by reason every handled comment of a candidate round would return to the operator in every later round.
- D2 stands. B has no objection to closing confirmed comments early. Its case (the client rewrites a comment after the pull) exists at approval today with a longer gap. Not carried: a second pull before each confirmation. The PATCH has no condition, so the gap would remain.
- C11 narrowed (A). The decision is id and reason. Ground: the fingerprint would only catch our own second pull of the same round between listing and confirming, and B confirmed it does not catch the client's edit.
- N3 stays not carried. No client reaches round 1000.
- Refine Step 4, smaller form than A's first (A): a known unchanged comment is `already_applied` only when an earlier round applied it. Every other known comment goes to needs_operator.
