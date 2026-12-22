# Close by reason

## Question

Q1. How does a handled comment with no edit proof get closed in Lens, and when do comments close?
Research: better-than-training, resolve.ts, closure-proof.ts, connectors/resolve.md, whole-skill-mockup-refine.md Step 4 and local-business-website.md Phases 4b-f and 6r, read and run 2026-12-16. The mockup loop closes once, at approval, from the latest round only. The built-site loop closes in every pass. That turned the question from "which new proof" into "who may say it is done, and when".

- O1. The same resolve command takes an operator-confirmed reason in place of the manifest, and the mockup loop closes in every round. Cost: closures without edit proof rest on a person's word. Lens shows no reason, only our round file does.
- O2. New manifest dispositions such as "dropped". Cost: the manifest records edits. Both producers, the parser and the audit change, and a comment with no manifest still cannot close.
- O3. The client closes by hand. Cost: handled comments stay open for the client.
- O4. The proof search follows an unchanged comment back to the round that applied it. Cost: more code, and the loop keeps closing late.

### Carries

- Signposts 3a, 4a, 5a.

## Findings

- Leaf review: slots/merged/leaf-review-1.md. It corrected Taken 1, 3 and 6 and added 7.
- Merged notes and rebuttal: slots/merged/map.md (C9 to C12, D2, D4). Returns: slots/map-B.md, slots/map-rebuttal-B.md (seat B, t6hp).
- Today a comment applied in round 1 can never close at approval after a round 2. Refine records it as already_applied, and the proof check accepts only applied entries of the latest round.
- An unchanged comment that an earlier round sent to the operator is recorded as already_applied in the next round. Nobody applied it, and it leaves the operator's list.
- Standing dissent: none.

## Charting proofs

- 2026-12-16, free, local, main 2701270b71. slots/two-round-probe.ts: the real proof check on a manifest with one comment applied in round 1 and already_applied in round 2 refuses it, "non-resolvable disposition already_applied".
- 2026-12-16, free, local, with slots/charting-diff.patch, stub fetch, no Lens call. slots/operator-reason-probe.ts: with a reason the real resolve command sends one `PATCH … {"status":"resolved"}` and returns the reason. An id missing from the snapshot, no reason, a blank reason and a reason together with a manifest are refused with no request.
- 2026-12-16, same tree. The kept Lens tests and the refine fixture check pass.
- Limit: no live Lens project (signpost 5a).

## Taken

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. `resolve` takes `--operator-reason <text>` in place of `--applied-annotations`. It still needs one id, the round's annotations snapshot and the write acknowledgement. The snapshot must hold the id. It sends the same PATCH and returns the reason. A reason together with a manifest is refused. Edit proof stays as strict as it is.
2. The connector handoff carries `operator_closures`, a list of id and reason. `applied_annotations_path` is needed only when a comment closes by edit proof.
3. The operator confirms one list that shows both kinds: id, comment excerpt, and edit proof or the reason. Nothing closes unconfirmed. An id that fails its proof is never moved to a reason by itself. Each id has exactly one way to close, and an id listed twice or both ways is refused. If a reason, a proof or a comment on the list changes after the confirmation, the list is confirmed again.
4. The reason is saved per id in the round's resolve.json.
5. In all four blueprints the refine checkpoint runs resolve in every round, before either exit, not only on approval.
6. In refine Step 4 a known comment is already_applied only when an earlier round applied it with the same fingerprint. Every other known comment on the refined page goes to needs_operator.
7. The built-site review loop uses the same resolve step, so its comments can close by a confirmed reason too.

Rejected: O2, O3, O4 for the costs above.
