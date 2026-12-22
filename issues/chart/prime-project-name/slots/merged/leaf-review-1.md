# Merged: leaf-review-1 (prime-project-name)

One consultant return, relabelling skipped. Seat B, address t6qj (restarted fresh), session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-40-17-739Z_02a78e6e-6516-421f-bc54-df5bbb5c344c.jsonl, collected 2026-12-17T22:43:52Z. Return: slots/leaf-review-1-B.md.

- F1 [B] name checks could be placed before the unresolved-payment stop: fixed. Brief criteria 3 and 4 scoped to no unresolved sent batch, new criterion 5 keeps `SENT_BATCH_UNRESOLVED` first, criterion 8 resolves the sent batch before the new quote; design names `sentStop` as a consumer; dated correction under forks/name-source.md `## Taken`.
- F2 [B] one unnamed batch cannot show the check runs before the first spend: fixed. Criterion 7 uses a named first batch and an unnamed second, with no balance read, no POST and unchanged record bytes.
- F3 [B] names written only to the log would not reach the approval screen, and a name on the `quote_id:` line breaks the anchored match: fixed. Criterion 10 puts the names in the handoff notes and the printed Direct quote and keeps `quote_id: <id>` alone; design names `hook-state-checkpoint.ts` as a consumer. Checked: hook-state-checkpoint.ts:632 and interaction-checkpoints.md Post-Phase Checkpoint Protocol.
- F4 [B] no named recording for the Prime replies: fixed. Design points at issues/chart/prime-indexer/direct/2026-12-14-indexer-replies.jsonl and its capture script, with kept tests committing the bodies they need; readiness proof limits cite the recorded earlier names.
- F5 [B] the Direct approval shortcut cannot submit CSV or sitemap records: fixed. Design requires an isolated hook state with an approved `url-indexing-quote` outcome and submit by record path only.
