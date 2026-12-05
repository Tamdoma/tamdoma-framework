# Outbox fork, blind notes, slot B

Slot B, 2026-12-05. Worked alone. Read the fork's Question and Carries, the locks, walk control's Taken sections, the merged map and the three rebuttals. No other outbox notes read. No other file edited. Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/` unless they start with `/`.

Two positions changed since my rebuttal. On question 3 I drop phase position and phase total. On question 6 I move to D's side.

## 1. Shape on disk

Pick: one append-only JSONL per workspace beside `phase-records.jsonl`. A later line for the same record replaces the earlier one.

- Reason: the header never changes after the close, but the note does. A note can arrive late (map G2) and can be revised after a stale-evidence report (map X10). A write-once file per visit cannot take either. It is also the same reader rule as the phase record, so one "last line per key" function serves both.
- Cost: long lines, and more than one caller can append (the advance, a manual catch-up run).

Rejected: one immutable JSON file per visit (D). It holds only if a note is never late and never revised. D's own X10 asks for a revised note, which then has nowhere to go. One file per revision would work but is the same content as JSONL lines with more files.

Evidence:

- Upstream record · `issues/chart/lean-walk-control/forks/record.md` `## Taken` 1 · 2026-12-05 · A retry after a crash between append and rename writes a corrected line. After the rename the visit's line is final.
- Lock · `issues/chart/framework-lean/slots/signposts-semi-merged.md` `## Changes from A's draft` · 2026-12-05 · "minimal append-only outbox per closed phase".
- Named practitioner, own harness, self-assessed · Resham Joshi, arXiv 2611.19960 · 2026-11-15 · An append-only log with everything else rebuilt from it. A torn last line is skipped on read. Two engines appending to one log is a named corner case.

Pitfalls:

- A catch-up run projects a visit whose close is still being retried, and so copies a header that later changes. Removed by one rule: the projector skips a line whose visit key equals the tuple's current visit. Once the tuple has moved on, that key never comes back, so the header is final when projected.
- Two projectors append the same visit at once. Removed by making the line a pure function of its inputs: no wall-clock projection time in the line. Two identical lines then collapse under last-line-wins and do no harm.
- A torn last line. Removed by a reader that skips an incomplete last line.

## 2. Identity

Pick: the chart fixes two local facts and no outside key. The record id is the visit key. Each line also carries a revision id, which is a hash of the line's own content. The push chart builds its outside key from these under N8.

- Reason: this gives D what D asked for (no portal key decided before N8) and keeps what my R1 needs (two different bodies for one visit must be tellable apart). A content hash needs no counter, so two writers cannot hand out the same number to different bodies.
- Cost: one hash per line. Order between revisions is the line order in the file, not a stored number.

Rejected:

- Visit key only (D). The outbox has revisions under question 1. Without a revision id, a later push sends two bodies under one key.
- Visit key plus a counter as the stated push key (my own R1 wording). It decides the portal's key before N8, and a counter needs a read-then-write step that can race.

Evidence:

- Primary code · `/home/ivan/Work/infra/tamdoma/portal-old/workers/api/src/idempotency.ts` `replay` · read 2026-12-05 · The same key with a different body returns 409 `IDEMPOTENCY_CONFLICT`. Shows the failure a missing revision id causes. It is the old portal, so it proves the risk, not the new contract.
- Practitioner post, illustrative · Atul Kumar, DEV, "Your AI Agent Sent the Event. Why Is the Workflow Still Stuck?" · Nov 20 (year not shown on the page) · Stable ids are made once by plain code, and a consumer applies an update only when it is newer.
- Upstream record · `forks/record.md` `## Taken` 1 · Walks entered on the old release use `blueprint:entered_at` as `walk_id`.

Pitfalls:

- The visit key is unique only inside one workspace's file. Removed by a note for the push chart: its key must add the workspace and the tenant. D is right on this.
- Someone later treats the content hash as proof the files are unchanged. It covers the line only. Removed by naming it a line revision, with file hashes kept in the header.

## 3. Header facts the phase record lacks

Pick: split by field.

- Ask lean-walk-control to add two raw facts to the phase record: the walk's bindings, and where the advance sent the walk next (the next phase, or that the walk ended, or that it returned to a calling blueprint).
- Drop phase position and phase total.
- Take the workspace from the file location.
- If walk control declines, leave the two facts out. Do not read them at projection time.

Reasons:

- Bindings are the only fact that says which offer, network or site a walk is about. `walk_id` is an opaque stamp.
- "The walk ended" is the only source for the whiteboard's Finished state. The advance knows it when it writes the line, because decide has already run.
- Position and total serve a progress display nobody has asked for. D is right, and it is my own map rule T14 (no fields for a portal that does not exist).

Cost: one request to a chart that is not handed off yet. If refused, records cannot say what a walk was about or that it finished until a later additive change.

Rejected:

- Read them at projection time from what the advance holds (C). It makes two input paths: memory when the advance calls the projector, files when a catch-up run does. Bindings in `state.md` are replaced when the next blueprint is entered, so a late run copies the wrong walk's bindings.
- Leave all of them out (D). Right for position and total. For bindings and the walk's end it pushes the mapper to read live state later, which is the same fault as C's option.

Evidence:

- Upstream record · `forks/record.md` `## Taken` 1, field list · 2026-12-05 · No bindings and no result of the close. `closed_by` gives the cause only.
- Live code · `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `enterBlueprintChecked` · read 2026-12-05 · `blueprint_bindings` is written into `state.md` at blueprint entry.
- Live surface · blueprint frontmatter: `advertising-landing-page.md` `bindings: [offer_slug]`, `satellite-network-v2.md` `bindings: [network_id]`.
- Upstream map · `issues/chart/lean-walk-control/slots/map-merged.md` G9 · This chart's consumer contract for the record is listed there as open. So the request is that chart's own open item, not a redesign.
- Practitioner: none found for this question. It is a local source-of-truth choice. Joshi (above) supports one source with the rest rebuilt from it.

Pitfalls:

- "Walk ended" gets read as "the deliverable is complete and billable". Removed by keeping the raw result (ended, returned to caller, next phase) and leaving its meaning to the mapper. D's call and return point stands.
- The request stalls this chart. Removed by the fallback above: leave out, add later.

## 4. Cited files

Pick: reference by path and hash only. Write the cost into Taken. At projection the script also records, per cited file, whether its bytes still equal the hash in the phase record.

- Reason: there is no upload target and no consumer. A copy store is a second kind of thing in the outbox, with its own size, cleanup and secret questions, built for a push nobody can design yet (8a, map G5).
- Cost: reports from walks that run before N8 can later be sent as facts and text only. A file is sent only where it is still unchanged.
- What flips the pick: the operator saying that reports made before the portal exists must reach it with their files.

Rejected: copy client-named attachments at projection. Workable and small, but it builds for a need no one has stated, and copying puts file content into the outbox, where today there are only paths and hashes.

Evidence:

- Live surface · `.gitignore` framework block · `.spec/` is ignored, so files there have no history.
- Live surface · `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, the line promoting the pack to `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` · Each rerun lands on the same folder.
- Primary code, from the fact return and not reopened by me · `/home/ivan/Work/infra/tamdoma/portal-old/packages/shared/src/resources.ts` · Resources accept links only. The file kind is reserved and not built.
- Primary code · `sergeyklay/tevu` PR #72 · merged 2026-10-02 · Facts are saved once and the report is re-rendered from the saved file. It supports copying where a later render is required. No such requirement exists here yet.

Pitfalls:

- The loss stays invisible until N8. Removed by the per-file "still the closed bytes" fact, so a reader can count what is already gone.
- A client flag is read as making raw paths public. Removed by a note for the push chart: paths and hashes are for the mapper, never client text.

## 5. Work outside a walk

Pick: off route until a run shows the need. Record it in Fog with the trigger.

- Reason: a direct run has no phase-record line. Its header would be built by hand, which breaks map G1. Making walk fields nullable now weakens every reader for a mode that has no producer. The `global` workspace has no physical folder to hold an outbox.
- Cost: a changelog or status report run by hand leaves no record.

Rejected: `mode: direct` in a `global` outbox (C). C's reason is that adding it later forces a breaking change. It does not: a later direct record can be its own line type in its own file, and question 6 allows a new local version. The operator's changelog need is met inside walks by the note (my R3).

Evidence:

- Agreed map point · `slots/map-merged.md` G1 · The header is a projection of one phase-record line.
- Live surface · `.claude/skills/admin-activate-workspace/SKILL.md`, description · It activates `global` "without ... materializing a physical `/global/` folder".
- Lock · `issues/chart/framework-lean/forks/semi-signposts.md` `## Taken` 6a · The workspace is an input.
- Live surface · `.claude/skills/admin-client-handover/scripts/libraries/archive.ts` · Handover packages site source code, not a portal deliverable.
- Practitioner: none found. Model knowledge: do not add a mode with no producer.

Pitfalls:

- The changelog need is forgotten. Removed by the note fork saying the client summary is the changelog entry for the phase.
- The need shows up and has no home. Removed by the Fog line naming its trigger: the first hand-run changelog or status report the operator wants on the portal.

## 6. Versioning

Pick: additive changes stay inside `deliverable-record-v1`. A changed meaning gets a new local version name (D). The projector then writes every visit again from the phase record and the note files. The reader handles one version and counts lines of any other. No converter.

- Reason: the outbox is a projection, so a rebuild is the upgrade path and needs no migration layer (8a). It avoids two fields for one fact. It also keeps the one rule that matters from my side: a field's meaning never changes under the same version name.
- Cost: after N8 a rebuild creates new revisions for visits already sent.
- Changed side: the merged map's G3 said a changed meaning gets a new field. I now hold D's version.

Rejected:

- Additive only, forever (B and C in the map). It keeps both the old and the new field on every line for a file with no outside reader.
- Converters on read. 8a rules out a migration layer.

Evidence:

- Lock · `forks/signposts.md` `## Taken` 8a · operator 2026-12-03 · Fix forward, no migration layer, one implementation per job.
- Named practitioner · Resham Joshi, arXiv 2611.19960 · 2026-11-15 · Test: "Delete the index and rebuild it from the log."
- Primary code · `sergeyklay/tevu` PR #72 · merged 2026-10-02 · "No migrations". Output is re-rendered from saved facts.
- Outside the window · Gabriel Anhaia, DEV · May 23, 2026 · Additive-only is the default for few consumers. Its trap is a meaning that changes while the type stays. Readers that branch on a version field leave code paths nobody removes.
- No source in the window covers versioning with no consumer. Searches: "schema versioning before the consumer exists tolerant reader", "designing API payload before consumer exists".

Pitfalls:

- A rebuild after N8 sends everything again. Removed by a note for the push chart: compare what would be sent with what the receipts say was sent.
- A rebuild needs the sources. Removed by a rule for the plan: phase-record lines and note files are never deleted by this chart.

## Questions the fork does not ask

- U1 · How does the projector know a visit's line is final? My answer is under question 1 (skip the tuple's current visit). It needs to be written down, because every "immutable header" claim rests on it.
- U2 · May the line hold anything that differs between two runs on the same inputs, such as a projection time? I say no. Questions 1 and 2 both depend on it.
- U3 · Is the projector function the only code that appends to the outbox? A separate note helper that appends by itself would be a second writer.
- U4 · Does a blueprint called through `invokes_blueprint` get its own `walk_id`? It decides whose bindings a called walk's records carry and what "ended" means there (question 3). The answer is in `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 4 and the enter and return actions.
- U5 · Some cited files are in git (artifact roots such as `website/`) and some are not (`.spec/`). Should the record say which? It tells a later reader which files can still be recovered (question 4).
