# Opening map, merged (A, B, C, D): lean-deliverable-record

2026-12-05. Sources: map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots that wrote the point.

## Agreed

- G1 The fixed header is a script projection of lean-walk-control's `phase-records.jsonl` line for one closed visit; no model and no new walk fact (A,B,C,D). The visit key (`walk_id`, phase, `entered_at`) is the record id and the later idempotency key (A,B,C,D).
- G2 No model call inside the advance; a missing or bad note never stops a walk (A,B,C,D).
- G3 No portal payload shape: no `report-v1`, blocks or `kind` from portal-old; one literal `schema: deliverable-record-v1`, additive changes only, readers ignore unknown keys, a changed meaning gets a new field (A,B,C,D).
- G4 Audience is one model-chosen value per record, `client` or `internal`, with a non-blank reason; a record with no choice is internal (B,C,D; A had a blueprint default, dropped).
- G5 Output files are referenced by path and sha256 from the phase record, never copied or embedded (A,B,C,D).
- G6 Chart rows are optional small tables whose numbers cite a source output; the script checks only shape, finite numbers and that the source exists (B,C,D; A wanted one real producer now, see X6).
- G7 Scripts check only objective facts: parses, enums, non-blank, references resolve; never length, wording or phrases (A,B,C,D). B found an existing violation to avoid copying: `test-audit-backlink-portfolio/subroutines/report/render-client-report.md` blocked phrases and "exactly five" headings (lean-check-classes owns it).
- G8 Keep `integrations/portal/`, `_runner.ts`, `app-api-contract.md`, the cast skills, `admin-client-handover`, the metadata boundary and report skills; nothing here calls the portal (A,B,C,D). The keep list goes in this chart's Destination so lean-removals and lean-thin-skills read it (B,C).
- G9 No client id field: the client is bound at push time by the portal key (B,C).
- G10 No delivery state in the outbox; a later push chart keeps its own receipts (B,C).
- G11 No backfill of old walks (A,D; 8a).
- G12 Off route: the push and its review step, portal API, payments, email, inbound pulls, the missing `Idempotency-Key` in `portalRequestJson` (B,C found it), all after N8 (A,B,C,D).

## Facts found

- No blueprint phase has `outputs:` or a client label (0 of 14 files; A,B,C). Outputs come from the handoff and `step-baseline.ts` `resolveStepOutputs` (B,C).
- 274 phases in 12 blueprints; 159 run artifact skills, 81 log skills, 25 manual (B). local-business-website has 54 phases (B,C).
- `cast-draft-changelog`, `cast-satellite-status-report`, `admin-client-handover` are in no blueprint (A,B,C).
- Every dispatched skill already writes a model `## Summary` in its log (`skill-log-template.md`); the checkpoint step already writes a chat "Phase Complete" summary (`interaction-checkpoints.md`) (B).
- `.spec/` is gitignored and excluded from phase-close commits (B,C).
- Three audit skills already write data files beside prose (`findings.json`, `fix-list.json`, backlink CSVs) (B,C).
- Old portal spec: reports immutable, changelog is blocks in a report, unknown keys rejected, payments per service activation, no internal flag, no per-deliverable status (A).

## Where slots differ

- X1 Who writes the model note: the orchestrating session at close, from the skill logs it holds, no dispatch (B,D) · a thin producer skill run at client milestones (C) · the phase's own skill via a changelog subroutine on marked phases (A). Against A: changelog takes git-range proof inputs, no blueprint runs it, and folding breaks 7a's keep (B,C).
- X2 Which visits get a note: model's choice per visit (B,C) · every visit, the model may mark it internal (D) · blueprint mark (A, withdrawn: a mark on 274 phases collides with lean-website-blueprint and "which items apply" is the model's choice under standing design).
- X3 Outbox on disk: one JSONL per workspace, last line per record wins, revisions appended (B,C) · one immutable JSON file per visit, installed atomically, never overwritten (D) · one JSON file per visit, overwritten on re-close (A).
- X4 When the projection runs and what its failure does: after the tuple rename, warn-only, rerunnable catch-up command (B) · after phase-record append, before rename, crash-injected (C) · after rename with a recovery step on re-entry (D).
- X5 Status: raw `closed_by` plus phase position, total and last-phase marker (B) · mapped `finished|skipped|rewound` plus a `started` line at enter (C) · raw facts, the portal mapper translates (A,B,D).
- X6 Chart rows: field plus one real producer now (A) · field only, filled by the note writer from existing data files (B,C,D).
- X7 Work outside a walk (changelog, status report, handover, direct skill runs): record it via `mode: direct` into a `global` outbox (C) · fog until runs show need (B) · off route (D).
- X8 Metadata boundary: a shared stripper applied to bodies, refusing a client write that still holds the marker (C) · default internal suffices now (B) · sentinel test after the marker (D).
- X9 Missing header fields: B asks lean-walk-control to add workspace, bindings, phase position, total and a last-phase marker to the phase record and to print a note path per open visit (B N-d); others read the workspace from the file location.
- X10 Late or changed evidence: D wants the note's cited digests compared with the effective closed visit and a mismatch reported for the model to revise; B handles corrected phase lines by a new revision.

## Practitioner research (merged)

- Facts versus model claims: Josh (jk27101), DEV, Aug-Sep "Your coding agent's summary of its own work is not evidence" (B) · Peli de Halleux, gh-aw PRs 72415 (2026-10-27), 78880 (2026-11-18), 82948 (2026-12-02): keep authored slots separate from authoritative markers (D) · AWS AI Labs AECP, arXiv 2610.06481, 2026-10-05 (C, not checked by A). Agreement: status and files come from script facts; the note is a claim.
- Narrative after the outcome is saved, best-effort: DataDog integrations-core PR 24748 (opened 2026-07-31, closed stale) (B).
- Append-only log as the one source, rebuild the rest: Resham Joshi, arXiv 2611.19960, 2026-11-15 (B).
- Separate stored result from outside effects, stable identity: OxyHQ Gemies PR 206, merged 2026-12-03 (D); Atul Kumar, DEV, Nov 20 (B); Harrison Chase and Caspar Broekhuizen, LangChain blog, 2026-10-24 (C, not checked by A).
- Versioning before a consumer exists: A2A PR 2411, 2026-11-17 (D); Oskar Dudycz 2026-08-31 and 2026-11-16, Thoughtworks Radar Vol. 35 (C, not checked by A); CloudEvents v1.0 source+id (A); no source addresses the no-consumer case directly (A,B).
- Charts as data, host renders: Simon Willison, datasette-charts, 2026-11 (C, not checked by A); tevu PR 72, 2026-10-02: numbers from saved data, model only rewords (B).
- Human approval before client delivery: Digital Applied, 2026-06-07 (outside window) (B); Skopx, 2026-08 (vendor) (A). Belongs to the push chart.

## Pitfalls and what removes them

- T1 Note read as proof: header and note in separate parts; no code reads the note to decide anything (B,D).
- T2 Script judging prose: allowed checks listed as a done-criterion (B,C).
- T3 Internal text reaches a client: default internal (B,C,D); stripper or sentinel (X8).
- T4 Duplicate or missing records on crash: visit key, last-line or immutable install, crash-injected proof at each boundary (A,B,C,D; X3, X4).
- T5 Rewind or skip looks finished: a line per closed visit with `closed_by` (B,C,D; X5).
- T6 Pre-promotion paths (`promoted-to.txt`): take outputs from the phase record written after promotion (B,C).
- T7 Cost: up to 54 notes per website walk; measured on the walk slice before and after (B,D).
- T8 Kept parts deleted as dead: keep line in the Destination (B,C).
- T9 Outbox lost with the machine (`.spec/` gitignored): operator choice (B N-b) or fog until N8 (C).
- T10 No new `activeWorkspace()` caller (C; semi 6a).

## Fog

- What a billable deliverable is (one phase, several, a milestone): N8 (A,B,C).
- One satellite phase covering many sites (B).
- Whether the checkpoint chat summary and the note are one text (B); orchestrator text that lean-walk-control L5 rewrites.
- Client language for notes (C).

## Needs raised

- B N-a send old records with files later; N-b outbox under gitignored `.spec/`; N-c is the note the client changelog; N-e default internal. A's reading: N-a and N-c belong to the push chart (N8); N-b and N-e are charted as forks under semi-autopilot, since neither is an approval or supply.
- N8 for the push only (A,B,C,D).

## Split proposals

- A: writer script; note plus marks; one chart producer.
- B: D1 record type, projector and reader (after walk-control L4); D2 wire-in and teaching text (after D1 and L5).
- C: D1 contract, stripper, reader, writer (after L4); D2 advance emit (after D1, L5); D3 thin producer skill (after D1, D2).
- D: D1 note capture on the close path (after L4); D2 outbox publication and recovery (after D1, L4, L5).
- All: the chart waits for lean-walk-control's leaves to be written.
