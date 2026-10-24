# Rebuttal C: review-proof

Disagreements only. Main 042d4644d, 2026-10-21.

## Misattributed

- Ordering: the pitfall line says the verify cross-check lands in the "same leaf, fields first (C)". I said a later leaf or the same leaf's last step. The ordering constraint is fields before cross-check; leaf placement is open, and a separate later leaf in the audit skill is cleaner than growing the renderer-and-capture phone leaf.
- Two evidence lines carry (B,C) with B's line references: `page-measure.mjs:243-260` and `run-satellite-live-replay.ts:187-200`. I cited neither range. My evidence was `verify-rendered-review.ts` and the standing design, plus the replay script's header scope. The claims are right; the shared attribution is not.

## Where slots differ: my answers

- Look-alike case construction: I withdraw my same-profile pair and take B's. A same-profile pair tests the wrong layer: distinct profiles per network are already guaranteed by the taken spread, so failing that pair proves a bypass or duplicate check, and the model could reach the verdict from recorded ids without exercising visual judgment at all. The negative case must be distinct recorded profile ids whose rendered pages look alike (difference confined to axes the case pages do not exercise, or converging palette and modules), so only the judged layer can fail it. That is harder to build, and it is the only construction that proves the rule being shipped.
- Target size: I take B's network-scale peer count, with my page-kind bound kept. Standing design requires a model-judged group check at real target size, and P2's load is exactly peer count: the reviewer compares against every peer and lists each with its capture hash, so a two-site case does not prove the judgment survives a fifteen-site manifest set. Bound the bytes the other way: peers beyond the judged pair carry only the compared kinds' captures (home plus one shared kind at the widths P2 reads), not full state sets.
