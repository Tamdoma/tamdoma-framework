# Brief: close-by-reason

## What

The Lens `resolve` command closes a comment either by edit proof, as today, or by a reason the operator confirmed. The mockup loop closes handled comments in every round, not only at approval. Refine no longer records a comment as already applied when no round applied it.

## Why

Tamdoma/tamdoma-framework#1073. A comment on a dropped variant, or one handled without an edit manifest, cannot be closed. A comment applied in round 1 cannot be closed after a round 2 either: the proof check reads only the latest round. Clients keep seeing handled comments as open.

## Done-criteria

1. `resolve` with an operator reason, one id and the round's annotations snapshot sends exactly one `{"status":"resolved"}` change for that id and returns the reason. It needs no edit manifest. An id missing from the snapshot, a blank reason, no reason and no manifest, or a reason together with a valid manifest is refused and sends nothing.
2. Closing by edit proof refuses everything it refuses today.
3. A connector handoff that lists operator closures and no edit manifest is valid. The resolve step shows the operator one list with both kinds (id, comment excerpt, and edit proof or the reason), closes nothing unconfirmed, never moves an id that fails its proof to a reason by itself, refuses an id listed twice or both ways, and saves each reason with its result in the round's `resolve.json`.
4. In all four blueprints with a mockup review loop, the refine checkpoint closes the round's handled comments before either exit: another round or approval. The built-site review loop says its comments close by proof or by a confirmed reason.
5. A refine manifest is refused by the refine check when it records a comment as `already_applied` and no earlier round applied it with the same fingerprint. That holds for a comment the operator got before, and for one that was applied, then changed by the client, then pulled again with that changed text. The refine instructions send both to the operator. A comment an earlier round did apply as it stands still becomes `already_applied`.
