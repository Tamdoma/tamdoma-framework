# 2026-10-18 — unit-outcomes store is idempotent per attempt_id

Case: cadence-capture live run. One `write-satellite-batch` unit wrote a
`home` evidence file in the pre-assembly shape (no `generation`), and the
deterministic `finalize-network.ts` manifest check refused with
`FINALIZE_MANIFEST_SCHEMA_INVALID: site-2 … missingProperty "generation"`.
The repair re-dispatched the same handoff (same `id`, hence same
`attempt_id`) through the capture driver's `--from-stage` resume, which
re-dispatches handoffs whose declared log lacks a DONE result.

Evidence: the re-dispatch rewrote all eight site-2 units correctly
(attempt-2 log reports ASSEMBLY_OK for each) but the advance still
refused `manifest coverage incomplete … missing unit outputs:` for all
eight. `recordOutcomes` in
`.claude/skills/_shared/scripts/unit-outcomes.ts` skips a record when
`record.attempts` already contains the `attempt_id`, so attempt-1's
`artifact_revision` hashes stayed recorded while the files on disk
carried attempt-2 bytes; `revisionsMatch` then counted every unit
unfinished. Deleting the eight stale unit records from
`unit-outcomes.json` before the third attempt let the same-attempt
re-dispatch record fresh hashes and pass coverage.

Learning: a resume that re-dispatches a batch handoff under its original
`id` must invalidate the handoff's unit records in the outcome store —
deleting the DONE log alone leaves stale `artifact_revision` entries
that fail `unfinishedUnits` coverage after the worker redelivers. A
louder refusal (the dispatch log names the recorded hash paths) or an
attempt-id suffix on redispatch are the durable stops.

2026-10-18 second case, same store: a sibling batch worker's shared-file
rewrite invalidated records across handoffs. On resume, the re-dispatched
b9 worker rewrote site-4's 04-content/evidence files as part of its unit
assembly; that drifted the recorded artifact_revision for 22 complete
units owned by b11/b12/b13, which then failed coverage — but their DONE
logs still sat at log_path, so the pending filter skipped their
handoffs and the units could never be re-dispatched. A resume must
therefore prune every stale record store-wide (not only the pending
handoff's own records) and delete the DONE log of any handoff that owns
a dropped unit, or the log-collision gate keeps them undispatchable.

Applied 2026-12-01 by .claude/skills/_shared/scripts/unit-outcomes.ts:639 (commit 3b4839b156): the record key includes log_fingerprint, so a redelivered attempt under the same handoff id records fresh revisions; regression test .claude/hooks/tests/unit-outcomes.test.ts:558 runs in hooks:selftest at merge verify

Report: https://github.com/Tamdoma/tamdoma-framework/issues/995
