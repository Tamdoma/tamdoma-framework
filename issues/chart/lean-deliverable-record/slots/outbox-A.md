# Outbox fork notes, slot A

Written before reading outbox-B, -C, -D. 2026-12-05.

## 1 Shape on disk

- Pick: one append-only `outbox/deliverables.jsonl` per workspace beside `orchestrator/phase-records.jsonl`; one line per record revision; readers take the last line per record id and skip a torn last line. Reason: a late note and a corrected phase line (walk control's crash retry, last line wins) both produce a second version of one record; JSONL takes that with the same reader rule walk control already uses. Cost: one reader function every consumer uses.
- Rejected: immutable file per visit (D): cannot take a late note or corrected header without one file per revision, which is the same data in more files; D's real worry, publishing before the close is final, is removed by projecting only after the tuple rename (map X4). Overwrite file (A's map): loses what was claimed earlier.
- Evidence: better-than-training · lean-walk-control forks/record.md `## Taken` 1 · 2026-12-05 · last line per visit wins, retries append. Practitioner · Resham Joshi, arXiv 2611.19960, 2026-11-15 (via B's map) · append-only log as the one source, rebuild the rest.
- Pitfalls: two appenders (removed: one projector function is the only writer, run under walk control's single owner); torn line (removed: reader skips an incomplete last line, done-criterion).

## 2 Identity

- Pick: `record_id` = visit key (`walk_id`, phase, `entered_at`); each line carries `revision`, an integer the projector raises when the line's content differs from the record's last line. No field is named as a portal key; the push chart decides the outside key from these two (N8). Reason: covers B's 409 case (same key, different body) without promising D's worry (a portal-wide key). Cost: one integer.
- Rejected: visit key only (a late note would reuse the key with a new body); a portal key now (no consumer).
- Evidence: better-than-training · portal-old `workers/api/src/idempotency.ts` `replay` (via B rebuttal R1) · same key with a different body is refused; CloudEvents v1.0 spec, source+id unique per event, read 2026-12-05.
- Pitfall: projector rerun creating revisions with no change (removed: revision raised only on content change; rerun-twice-no-new-line done-criterion).

## 3 Header facts the phase record lacks

- Pick: ask lean-walk-control to add `bindings` to the phase record (one field the advance already holds in the tuple); leave phase position, total and last-phase marker out. Reason: two walks of one blueprint in one workspace differ only by bindings (B rebuttal R4: offer_slug, network_id, site_url), so a record without them cannot say which site or offer it is about, and reading live state on a catch-up run gives wrong values. Position, total and "last phase" are progress-UI concerns for a portal that does not exist; phases can be inserted at runtime, and a called blueprint makes "last" ambiguous (D). Cost: one correction to an unhanded chart's pick before its leaves are written.
- Rejected: read at projection time (wrong on late runs, breaks G1); add all five (fields for an absent consumer).
- Pitfall: lean-walk-control L4 written without the field (removed: Pending step in that chart before its leaf drafts, and this chart's dependent leaf is blocked by L4).

## 4 Cited files

- Pick: path and sha256 from the phase record only. Records written before N8 can later be sent as facts and text; files are best effort, and a hash mismatch at push time is an objective refusal for that file. Cost stated in the leaf design.
- Rejected: copy attachments into the outbox (storage in every consumer repo for a consumer that may never take files this way; old portal resources were links only).
- Evidence: better-than-training · old-portal-spec.md 5.3 (resources link only) · B map S16.

## 5 Work outside a walk

- Pick: off route. A direct run has no phase-record line, so its header would be hand-built (breaks G1). The changelog need is answered in the note fork (client summary as changelog entry). A `mode` field can be added later as an additive key.
- Rejected: `mode: direct` in a `global` outbox now (C): a second header source for a case no run has shown.

## 6 Versioning

- Pick: literal `schema: deliverable-record-v1`; additive keys within v1; readers ignore unknown keys; a changed meaning gets a new key or, if a whole shape changes, `v2` with no converter (8a). Reason: covers B, C and D's point that v1 promises nothing to readers that do not exist.
- Evidence: better-than-training · Microsoft Fabric business-events schema-versioning guide, read 2026-12-05 · additive optional fields, tolerant readers.

## Question the fork does not ask

- Retention: nothing deletes outbox lines; size is one line per closed visit, small. Not a question until a push exists.
