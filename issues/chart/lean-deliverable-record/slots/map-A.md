# Opening map, slot A: lean-deliverable-record

Written blind before reading map-B, map-C, map-D. 2026-12-05.

## 1. Surfaces

- `integrations/portal/` push commands (report, update, resource), active, no caller in `.claude/` (portal-B F1-F2). Kept; not wired this chart (N8 pending).
- `integrations/docs/app-api-contract.md`: app stays framework-unaware; `integrations/<slug>/` owns all mapping. The record must be framework-shaped and the portal mapping lives in `integrations/portal/` later.
- `cast-draft-changelog`: writes a client-facing "We ..." changelog tied to changed files. Nearest existing writer of the model part.
- `deliverable-metadata-boundary.md` (`<!-- METADATA -->`): splits client text from internal notes inside one file. Nearest existing client/internal split.
- Report skills (`test-audit-*`, `cast-satellite-status-report`) and `report-emitter`: produce report files; the only places chart rows could come from.
- lean-walk-control L4 (not yet written as a leaf): `orchestrator/phase-records.jsonl`, one line per closed visit, written by the advance only, keyed by `walk_id`+phase+`entered_at`, last line wins; fields include outputs with sha256, `closed_by`, release. This is the fixed header's source.
- New portal `/home/ivan/Work/infra/tamdoma/portal`: no commits. Whiteboard: Not started -> Started -> Finished -> "Email report", payments per deliverable, changelogs, report charts, resources, hide-from-reports.

Facts read 2026-12-05 (Haiku read, spot-checked by A):
- Blueprints: 12 real, 274 phases, `phases:` list in frontmatter with name, skill, checkpoint, scope, route; no `outputs:` key on any phase (grep 0 in all 14 files) and no client-facing label; outputs are bound in prose (`technical-seo-audit.md`). So a per-phase mark is a new key, and the record's output list comes from walk control's record, not from blueprints.
- `cast-draft-changelog`, `cast-satellite-status-report`, `admin-client-handover`: no blueprint or phase calls them; standalone. Changelog writes `.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` (`scripts/preflight.ts`) with proof sources (git range, file list).
- Old portal (`portal/userinput/old-portal-spec.md` 5.1): reports are immutable, no update; a changelog is `changelog_entry` blocks inside a report; unknown keys rejected everywhere; updates are timeline posts with kind progress|milestone|change|issue|notice; no per-deliverable status, no internal flag, payments per service activation. So the portal side is unsettled and the record must not mirror old shapes.
- No outbox exists; `phase-records` exists only as lean-walk-control design. Today a close writes `state.md`, a `phase-close:` git commit and skill logs.

## 2. Forks

M1 · What is one record: every closed phase visit, or only phases a blueprint marks as client deliverables?
- a (pick) Every closed visit gets a script-built header record (cheap, no model; feeds project status Not started/Started/Finished for every phase). The model-written summary and body exist only for phases the blueprint marks `deliverable:` (or similar). Cost: one blueprint field per phase; lean-website-blueprint touches the same files.
- b Every closed visit also gets a model summary. Breaks: a model call per phase (many internal phases like route facts, prep, finalize), tokens and minutes in every walk; signposts 1a ranks false stops and minutes before tokens. Invites low-value client noise.
- c Only marked phases get any record. Breaks: the portal loses status for internal phases; PM view has gaps.

M2 · Who writes the model part, and when?
- a (pick) Inside the phase, as a normal declared output written by the phase's own skill or one shared step before the advance (a `deliverable.md` with summary, body, flag). The advance's output hashing then covers it, and a script assembles the outbox entry after close from the phase-record line plus that file. No model call in the advance; decide stays model-free.
- b A separate publish step after the walk (or on demand) reads phase-records and writes summaries for all closed phases at once. Cheaper context reuse, but the record lags the phase, and the writing model no longer has the phase's context.
- c The advance command calls a model. Rejected: walk control's advance is deterministic (lean-walk-control advance.md); a model in the advance reintroduces slow and failing advances.

M3 · Which existing writer becomes the model part?
- a (pick) `cast-draft-changelog` becomes the one writer of the summary ("We ..." list tied to changed files) as a subroutine any marked phase calls (8a one implementation per job). Cost: the skill's inputs move from git diff to "this phase's outputs".
- b A new `cast-deliverable` skill. Two writers of client text.

M4 · Shape and place of the outbox.
- a (pick) One JSON file per record under `.spec/outbox/<walk_id>/<phase>-<entered_at>.json` (or the workspace's spec root), written once by a script; a re-close of the same visit overwrites the same file (visit key = idempotency key, CloudEvents source+id idea). A later pusher moves or marks sent; per-file means no shared append cursor. Header: `record_version`, visit key, client, workspace, blueprint, phase, status, entered/closed, `closed_by`, outputs (path, kind, sha256), release; model part: `audience` (client|internal), `summary`, `body` (markdown), optional `charts`.
- b Append to one `outbox.jsonl`. Simple, but a pusher needs an offset; duplicates on retry need last-wins logic in every reader.
- c Reuse phase-records.jsonl as the outbox and add model fields. Mixes walk control's record (decide-adjacent, no model) with client text; two owners of one file.

M5 · How strict is the record contract?
- a (pick) Open: required keys checked by script (exist, non-blank, valid enum, references resolve); unknown keys allowed; `record_version` bumps only when meaning changes. The new portal's importer ignores unknown keys. Old portal `exactKeys` is the cautionary case.
- b Closed exact-key schema now. Every later addition breaks the reader that does not exist yet.

M6 · Who decides client vs internal, and what text a client sees?
- a (pick) The writing model's recorded choice per record (`audience` plus reason), with the blueprint's phase mark as a default it may override; inside the body the `<!-- METADATA -->` boundary still splits internal notes. A script checks only that `audience` is one of two values and the reason is not blank (standing design model-choice line).
- b Only the blueprint mark decides. Cheaper, but a deliverable phase with an internal-only result leaks noise to the client.

M7 · Chart rows: build a producer now or only reserve the field?
- a (pick) Reserve an optional `charts` list (label, unit, rows) and fill it from one existing report skill whose numbers already exist as data (for example the technical SEO audit), so the field is proven by one real producer. Others later.
- b Field only, no producer. Cheaper; risks a field shape nobody exercised.
- c Every report skill emits charts now. Scope growth with no consumer yet.

M8 · Walks started on the old release.
- a (pick) No backfill: records start with the first phase closed on the new release (8a fix forward). Old walks continue in place per lean-walk-control record.md 3.

## 3. Practitioner questions

- Q-a What is the idempotency key, and can a retry create a second client-visible item? Research: better-than-training · CloudEvents v1.0 spec (github.com/cloudevents/spec, read 2026-12-05) · `source`+`id` must be unique per event and consumers may treat repeats as duplicates · sets the visit key as the record id and overwrite-on-reclose.
- Q-b How does the record survive the consumer not existing yet? Research: better-than-training · Microsoft Fabric business events schema-versioning guide and Apache Fory schema-evolution docs (read 2026-12-05) · additive optional fields, tolerant readers, new type only when meaning changes; closed schemas turn additions into breaks · sets M5a.
- Q-c Does the client see agent output unreviewed? Research: practitioner (weak) · Skopx "AI agents for agencies", Aug 2026 (vendor-authored) · agencies keep human review before client delivery and keep the agent timeline internal · keeps a review step out of this chart (no push yet) but the push chart must decide it; the record needs no approval field now beyond `audience`.
- Q-d Outbox delivery semantics? Research: practitioner · Gunnar Morling, "Revisiting the outbox pattern" (morling.dev, 2024, older than the 3-4 month window) and Zapier "Lessons from using outbox pattern at scale" (undated in result) · relay is at-least-once, consumers dedupe on a key, retention needs a policy · supports per-file records with a stable id; retention is fog until push exists.
- Searches run with nothing stronger in the window: "AI agent client-facing deliverable report structured metadata plus model-written summary 2026" (vendor guides only: Voyant, Mindra, ToolSolved, no measured results); "agent work log human review before client delivery 2026" (near-duplicate low-quality pages). No named practitioner from Aug-Dec 2026 found for agent-to-portal deliverable records.

## 4. Pitfalls

- P1 Summary claims not backed by outputs (client is told work happened that did not). Removed by M3a: the changelog writer's existing rule ties each claim to a changed file; the record lists output hashes the claim cites.
- P2 Internal notes or secrets reach client text. Removed by M6a audience choice plus the metadata boundary; secrets never sit in outputs (P-rows of N3 cover secret files).
- P3 Duplicate records on crash and retry. Removed by M4a visit-keyed file written after the phase-record line, overwritten on retry.
- P4 A model call per phase slows every walk. Removed by M1a: model part only on marked phases.
- P5 `integrations/portal/` deleted as dead code by lean-removals (no caller). Removed by the keep list already in signposts 7a; check lean-removals' delete list names none of K1-K4 (portal-B).
- P6 Record written by a hook with a short time budget. Removed by M2a: script runs in the advance path, model part inside the phase.
- P7 Building the push against the old portal API. Removed: push off route until N8.
- P8 Two record writers (walk control's record and this outbox) drifting. Removed by M4a: the outbox header is derived from the phase-record line by one script, never recomputed.
- P9 Blueprint marking collides with lean-website-blueprint's merge of three website blueprints. Removed by ordering: the mark field is a one-line addition; whichever lands second carries it; no blocked-by needed unless the merge rewrites phase lists.

## 5. Fog

- Deliverable versus phase: payments are per deliverable; a client deliverable may span phases (a site build) or be one phase (an audit report). Whether a record groups phases into one billable deliverable is not sharp until the portal's PM model exists (N8). Proposed: record per phase now, a `deliverable_id` grouping field later.
- "Email report" on Finished (whiteboard): portal side, not framework.

## 6. Off route

- Push to the portal and its review step: waits for N8.
- Inbound flows (client answers, credentials, tickets): portal side and existing pull commands; not this chart.
- Backfill of old walks: 8a.

## 7. Needs

- N8 (pending) only for the push, not for this chart's leaves. No new operator need found.

## 8. Split

- D1 Record writer (script): after each closed visit, build the outbox file from the phase-record line plus the phase's `deliverable.md` when present. Blocked by lean-walk-control L4 (record) and L5 (single advance). 
- D2 Model part: blueprint phase mark plus the shared changelog subroutine writing `deliverable.md` on marked phases; marks on the most-used blueprints. Independent of D1 except the file contract (shared rule definition).
- D3 (if M7a) One report skill fills `charts`. After D2's contract.
- Proof: one fast headless end-to-end on the L1a acceptance fixture walk: a marked and an unmarked phase close; the outbox holds two files, header keys valid, outputs resolve, the marked one carries a recorded summary (model stage replayed from one real recording).
