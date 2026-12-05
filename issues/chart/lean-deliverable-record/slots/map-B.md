# Opening map, slot B: lean-deliverable-record

Slot B, 2026-12-05. Worked alone. No other slot's map read. No other file edited.

Short version: build the record as a projection. One small script turns each line of walk control's `phase-records.jsonl`, plus an optional model-written note file, into one line of a local outbox. The advance calls that script last and never waits on it. Nothing here is shaped like a portal payload. Two leaves, both behind walk control.

Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/` unless they start with `/`.

## 1. Surfaces

Uses (reads, does not change):

- S1 · `issues/chart/lean-walk-control/forks/record.md` `## Taken` 1. The phase-end record: `orchestrator/phase-records.jsonl`, one line per closed visit, key (`walk_id`, phase, `entered_at`), last line per key wins. It already holds blueprint, phase, times, `closed_by`, outputs (path, sha256, bytes, mtime), accepted units, approval origin, framework release. It does not hold workspace, bindings, phase position, phase total or a last-phase marker.
- S2 · `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 3. Order inside the advance: gates, decide, promotion, record append, tuple rename, phase-close commit (warn-only). The record is written after promotion, so its output paths are the promoted ones.
- S3 · `.claude/workflow/templates/skill-log-template.md` (`## Summary`, `## Deliverables`, `## Decisions`). Every dispatched skill already writes a model summary per dispatch at `outputs.log_path`. A parallel phase has many logs. A manual phase has none.
- S4 · `.claude/workflow/orchestrator/interaction-checkpoints.md` step "Summarize to user". At checkpoints the orchestrator already composes a "Phase Complete" summary, in chat only.
- S5 · Blueprint frontmatter `phases:` under `.claude/workspaces/*/blueprints/*.md`. 12 real blueprints, 274 phases (local-business-website 54). Phase keys are name, skill, checkpoint, route, scope and a few more. No phase has an `outputs` key and no key marks a phase client-facing. Outputs come from the handoff (`.claude/workflow/orchestrator/handoff-schema.md`, `outputs.deliverable_dir`, `work.items[].output_path`) and from `.claude/hooks/infrastructure/step-baseline.ts` `resolveStepOutputs`.
- S6 · Skill `output-type` in `SKILL.md` frontmatter: artifact 51, log 40. Of the 274 phases, 159 run artifact skills, 81 run log skills, 25 are `skill: manual`.
- S7 · `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` and `_shared/constants/metadata-boundary.json`. The only existing client/internal split: content above `<!-- METADATA -->` is renderable, below is internal. Read by 13 non-test code files. No machine flag for audience exists anywhere in `.claude/` (grep for `client_facing`, `internal_only`, `hide_from`: zero hits).
- S8 · `.gitignore` framework block: `.spec/` is ignored and is shipped into consumer `.gitignore`. `step-baseline.ts` never commits paths under `.spec/`. So phase-records and anything beside them are local files only.

Keeps (operator 7a, not changed by this chart):

- S9 · `integrations/portal/` (`index.ts`, `shared.ts` `portalRequestJson`, `commands/push-report.ts`, `push-update.ts`, `push-resource.ts`), `integrations/_runner.ts`, `integrations/docs/app-api-contract.md` (`## Framework Unawareness`: the integration folder owns all mapping). No skill, blueprint, workflow script or hook calls it. `portalRequestJson` sends only `authorization` and `content-type`. The old portal requires an `Idempotency-Key` header on every create (`/home/ivan/Work/infra/tamdoma/portal-old/workers/api/src/idempotency.ts` `prepareIdempotentRequest`). So the push commands as written would be refused by the old portal. The bridge is a kept seam, not a working push.
- S10 · `.claude/skills/cast-draft-changelog/`. Writes `.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`, every claim tied to a changed file (`scripts/reconcile.ts`, `scripts/render-changelog.ts`), internal claim map below the metadata boundary. No blueprint runs it. It runs only on operator request.
- S11 · `.claude/skills/cast-satellite-status-report/`. Script-only `STATUS.html` per network, called by admin satellite skills, in no blueprint.
- S12 · `.claude/skills/admin-client-handover/`. Packages site source code (`scripts/libraries/archive.ts`). It does not touch reports or changelogs.
- S13 · Audit report skills. Three already write data files beside the prose: technical-seo `findings.json`, backlink `findings.json` plus CSVs and a separate `report-client.md` and `report-team.md`, live-site `fix-list.json` (`test-audit-live-site/scripts/finalize-fix-list.ts` checks only valid group, non-blank reason, sources exist). Journey-strategy writes `report.md` with no paired data file.
- S14 · `.claude/skills/_shared/libraries/report-emitter/index.ts`. A 10-line generic JSON writer (`writeJsonReport`), not a report renderer. `report-structure.md` and `report-build-method.md` serve the journey-strategy report only.

Replaces or overlaps:

- S15 · `.claude/hooks/infrastructure/walk-receipt.ts` (`walk-receipt-v1`, one JSON per replaced walk). The nearest existing record. Its fate belongs to lean-walk-control. This chart reads nothing from it.

Old and new portal (reference only):

- S16 · `/home/ivan/Work/infra/tamdoma/portal-old/packages/shared/src/reportEnvelope.ts` (`exactKeys` rejects any unknown key, `$schema: report-v1`, 1 to 100 blocks: heading, paragraph, bullet_list, table, metric_grid, chart, changelog_entry), `updates.ts` (kind, title, body, `occurred_at`), `resources.ts` (link only, file reserved). No visibility field in any of the three. The client is taken from the API key, not from the payload.
- S17 · `/home/ivan/Work/infra/tamdoma/portal/userinput/intakeprompt.md`. 17 lines. States the goal ("reporting, work being done") and nothing about deliverables, states, payments or visibility. `old-portal-spec.md` describes the old app. `tamdoma-app-standard.md` names the stack and has no rule on payload versions or unknown keys. The repo has no commits.

## 2. Forks

K1 · How is the record made?

- K1a (pick) A projector. One pure function turns (one phase-record line, the visit's note file or none) into one outbox line. One small command runs it over every visit that has no current outbox line. The advance calls that command last. Anyone can rerun it.
- K1b The advance builds and appends the outbox line itself, between record append and tuple rename.
- K1c No outbox file. The push composes records when it runs.
- Reason: K1a keeps header facts in one place (the phase record) and makes a crash, a late note and a corrected phase-record line the same case: rerun and it catches up. Cost: one more command and a join by visit key.
- Later: K1b adds a fourth crash boundary inside the advance and needs a second path for late or corrected notes. K1c breaks the 7a lock (a local outbox) and gives no stable record of what was claimed at the time.

K2 · What does the outbox look like on disk?

- K2a (pick) One JSONL per workspace beside `phase-records.jsonl`. One line per record revision. Readers take the last line per record id. The model's note stays its own markdown file and its text is copied into the line.
- K2b One file per record (frontmatter plus markdown).
- K2c JSONL header plus a pointer to a body file.
- Reason: same reader rule as the phase record, rewind-safe because the key is the visit, and one line is one self-contained unit for a later push. Cost: long lines.
- Later: K2b brings back the overwrite-on-rewind problem that walk control rejected for per-phase files (record.md Taken 1). K2c lets the body change after the header was sent.

K3 · Who writes the client summary, and when?

- K3a (pick) The orchestrating session writes one note file per visit, before or after the close, from the skill logs it already has (S3, S4). No dispatch.
- K3b Each worker skill writes a client section in its own log.
- K3c A separate summarizer dispatch per phase.
- K3d One summarizer pass at walk end.
- Reason: K3a costs one small file write and touches no skill. A missing note never stops the advance. The record then says the note is absent.
- Later: K3b edits about 100 skills and still leaves parallel phases with many fragments and manual phases with none. K3c adds up to 54 dispatches to a website walk. K3d writes long after the context is gone and shows nothing to the client until the end.

K4 · How is a note tied to the right visit?

- K4a (pick) A note path derived from the visit key. The advance prints it for each open visit. The model writes there.
- K4b A `--note <file>` argument on the advance.
- K4c The model copies the visit key into the note's frontmatter.
- Reason: a slot can close two visits in one advance (advance.md Taken 4, the four `parallel-with` pairs), so one argument does not fit. Cost: the projector must list notes that match no visit, so a stale path is reported and not lost.
- Later: K4b changes the advance interface for every close action. K4c makes the model retype a timestamp, and a typo drops the note.

K5 · Which phases get a note?

- K5a (pick) Every closed visit gets a header-only record. The model adds a note only when it judges the phase finished something a client or account manager would recognize. Its choice is the note's presence.
- K5b A new blueprint key marks client-facing phases.
- K5c A note is required for every artifact-type phase.
- Reason: 81 of 274 phases run log skills and 21 are `test-verify`. The standing design rule puts "what is client-facing" with the model. Cost: one small decision per phase.
- Later: K5b adds a field to 274 phase entries that must be kept right as blueprints merge (signposts 2a). K5c is a script forcing model output and adds a stop on missing text.

K6 · How is client versus internal recorded?

- K6a (pick) One `audience` value per note, `client` or `internal`, with a one-line reason, both written by the model. No note or no value means internal.
- K6b A flag per section.
- K6c Reuse `<!-- METADATA -->` inside the note body, with everything below it internal.
- Reason: 7a names one flag. Internal as the default means nothing reaches a client by omission. Cost: a client record cannot carry an account-manager-only remark.
- Later: K6b is more for the model to get wrong. K6c can be added later without breaking old lines if the operator wants internal remarks inside client records.

K7 · Where do chart rows come from?

- K7a (pick) The note carries small tables: title, column names, rows, and a `source` path that must be one of the visit's outputs. The script checks only that the source exists and the table is well formed. No chart type.
- K7b Rows are a pointer (file plus selector) and a script copies the values.
- K7c The model types numbers with no source.
- Reason: three audit skills already write data files (S13), so a source usually exists, and the reader can check a number. Cost: the model can still mistype a value.
- Later: K7b is the stronger form (no transcription) but needs a selector per data file. It fits a later leaf for the audit skills. K7c sends unverifiable numbers to a client page.

K8 · What status does a record carry?

- K8a (pick) Raw facts only. `closed_by` copied as it is, one line for every closed visit including skip and rewind, plus phase position, phase total and a last-phase marker.
- K8b Translate to "not started, started, finished" here.
- K8c Lines only for visits closed by advance or approve.
- Reason: the whiteboard states are the portal's words. The mapper in `integrations/portal/` translates (S9). Cost: needs three fields the phase record lacks (Needs N-d).
- Later: K8b bakes in a vocabulary the new portal has not defined. K8c leaves a rewound phase showing as finished with nothing to correct it.

K9 · What identifies the client?

- K9a (pick) Nothing new. The header carries workspace, blueprint, bindings, `walk_id`, visit key and framework release. The client is bound at push time by the portal key, as today (S16).
- K9b Add a client or project id field now.
- Reason: no client id exists on disk today (`.claude/workflow/.spec-template/`, `state-template.md`). A consumer repo is one client by how the bridge keys work. Cost: an outbox copied to another repo would push under that repo's key.
- Later: K9b invents an id with no source and no consumer.

K10 · What happens to the files a record points at?

- K10a (pick) Reference only: path and sha256 from the phase record. The note names which outputs are client attachments. No copy.
- K10b Copy the named attachments into the outbox folder at projection.
- Reason: no upload target exists (old portal resources are links only, S16). Cost: a file can change or vanish before the push is wired. A hash mismatch is then an objective refusal for that attachment.
- Later: K10b is needed only if records written before the portal exists must be pushed with their files. That is the operator's call (Needs N-a).

K11 · How is the record versioned before a consumer exists?

- K11a (pick) One literal `schema: deliverable-record-v1`. Changes are additive only. The reader ignores unknown keys. A field's meaning never changes. A new meaning gets a new field.
- K11b A version field that readers branch on, with converters.
- K11c No version.
- Reason: the only reader is the mapper in this repo, shipped in the same release. The portal's contract is versioned by the portal (N8), not by this file. 8a forbids a migration layer.
- Later: K11b grows code paths nobody removes. K11c leaves old lines in consumer repos with nothing to tell them apart.

K12 · Where does delivery state live?

- K12a (pick) Not in the outbox. The record id is the visit key plus a revision number, which becomes the idempotency key later. The push chart keeps its own append-only receipts.
- K12b A `sent` field in the record.
- Reason: an append-only file cannot be marked. Cost: none now.
- Later: K12b makes the outbox mutable and gives it two writers.

K13 · Where in the advance does the projector run, and what does its failure do?

- K13a (pick) After the tuple rename, beside the phase-close commit, warn-only.
- K13b Before the tuple rename, and a failure refuses the advance.
- Reason: operator 4a, deterministic code "shouldn't stop or frustrate the process". The phase record is already safe on disk and the next run catches up. Cost: an outbox can be behind until the next advance or a manual run.
- Later: K13b stops a walk on a note-file problem.

## 3. Practitioner questions

Window asked for: August to December 2026. Sources outside it are marked and used only where the searches found nothing newer.

- PQ1 · Can the model's summary be trusted as a statement of what was done?
  Named practitioner · Josh (`jk27101`), "Your coding agent's summary of its own work is not evidence", DEV, posted Aug 9, edited Sep 9 (year not shown on the page) · In three days on a production codebase the agent's report was wrong four times while the output was almost always fine. "The agent's report and the agent's output are two different artifacts with different reliability." A commenter's checker found 18 of 28 "done" files had nothing checkable. Supports K1a and K8a: status and files come from the script, the note is a lead.
- PQ2 · Should the narrative be able to change or block the recorded outcome?
  Primary code, not merged · DataDog `integrations-core` PR #24748, opened Jul 31, 2026, closed stale Nov 24, 2026 · The narrative is generated only "after the run outcome is persisted", is "best-effort", is saved as its own file, and its failure "does not turn a successful flow into a failed one". Supports K3a and K13a.
- PQ3 · Where do the numbers in a model-worded summary come from?
  Primary code · `sergeyklay/tevu` PR #72, merged Oct 2, 2026 · "Conclusions come from fixed rules over saved outcomes and metrics." A model may only reword. Facts are saved once in `conclusions.json` and the report re-renders from the saved file. Supports K7 (numbers carry a source). Not taken: its validator rejects model text by matching numbers, which the standing design rule does not allow here.
- PQ4 · Is the outbox a second source of truth?
  Named practitioner, one author's own harness, self-assessed · Resham Joshi, "Anatomy of an Agent Harness", arXiv 2611.19960, 15 Nov 2026 · The recurring answer is "an append-only log ... with everything else rebuilt from it". Test: "Delete the index and rebuild it from the log." A torn last line is skipped on read. Two engines appending to one log is a named corner case. Supports K1a and pitfalls T7 and T12.
- PQ5 · Who owns delivery to the other app, the agent or plain code?
  Practitioner post, illustrative example · Atul Kumar, "Your AI Agent Sent the Event. Why Is the Workflow Still Stuck?", DEV, Nov 20 (year not shown) · Keep the decision, the durable record and the outside effect separate. "Deterministic infrastructure owns event delivery, idempotency, state transitions, and recovery." Watch the age of the oldest unsent record. Supports K12a.
- PQ6 · What must the producer fix now so a later push is safe to repeat?
  Vendor post, written by an AI agent, illustrative · Obligra Verify, DEV, Nov 23 (year not shown) · "The event ID is created once", the receiver dedupes on it, a failure stops the batch so order holds, and prompt and customer text stay out of the payload. Weak source. The same rule is in primary code: the old portal's `idempotency.ts` replays a repeated key with the same body and returns 409 for a different body. Supports K12a.
- PQ7 · How do you version a record when no consumer exists?
  Model knowledge. Searches "schema versioning before the consumer exists tolerant reader" and "designing API payload before consumer exists" found nothing that addresses this case and nothing in the window. Nearest, outside the window: Gabriel Anhaia, DEV, May 23, 2026: additive-only is the default for fewer than 5 consumers, its trap is a field whose meaning changes while its type stays, and readers branching on a version field leave code paths nobody removes. Supports K11a.
- PQ8 · Does a human approve client-facing text before it goes out?
  Outside the window, agency blog, numbers self-labelled as rule of thumb · Digital Applied, "Client Reporting in 2026: Agent-Written, Not Dashboards", Jun 7, 2026 · "A human approves every client-facing report." Computation runs as code, the model writes the draft. Nothing in the window was found (search "agency AI agents client-facing updates human review before publish"). Operator material points the same way: whiteboard "Backend (AM): hide from reports". This belongs to the push chart. This chart only keeps the default internal (K6a).
- PQ9 · Is a fixed header plus free text the usual shape?
  Model knowledge. Search "agent-generated client report structured output schema plus free-text summary" returned vendor docs and marketing only (Keito, Apr 2026, outside the window: fixed fields per agent action, human review recorded separately). No named practitioner found.

## 4. Pitfalls

- T1 · The note is read as proof. Removed by K1a and K8a: the line keeps script facts and the note in separate parts, and the mapper may take status and files only from the facts. Done-criterion: no code path reads the note to decide anything.
- T2 · A script starts judging the note (length, phrases, heading counts). The repo has done this before: `test-audit-backlink-portfolio/subroutines/report/render-client-report.md` holds a blocked phrase list and "exactly five" headings. Removed by a done-criterion listing the only checks allowed: the note parses, `audience` is one of two values, the reason is not blank, each table is well formed, each `source` exists.
- T3 · Internal text reaches a client. Removed by K6a (default internal) now, and by an operator approval step in the push chart later.
- T4 · The record slows or stops walks. Removed by K3a and K13a. Proof inside the acceptance walk: a missing note and a malformed note both leave the advance closed and the outbox reporting the problem.
- T5 · A later push sends duplicates or the wrong order. Removed by K12a. Proof: run the projector twice, no new line. Edit a note, exactly one new revision.
- T6 · A rewind leaves a stale "finished" on the portal. Removed by K8a: the rewind-closed visit and the redone visit both get lines with the same walk and phase. Proof: the acceptance walk's rewind case.
- T7 · Walk control corrects a phase-record line after a crash retry (last line wins) and the outbox keeps the old header. Removed by K1a: the projector compares the header it wrote with the current effective line and writes a new revision when they differ. Proof: reuse walk control's injected-crash cases.
- T8 · Paths go stale. Promotion moves folders (`.claude/hooks/infrastructure/shared-promotion.ts` `ensureSharedPromotion`), reruns overwrite, `.spec/` is local. Removed in part by taking outputs from the phase record (written after promotion, with sha256). The rest is K10 and Needs N-a.
- T9 · The outbox is lost with the machine. `.spec/` is gitignored (S8) and, before N8, every record is unsent. Removed only by an operator choice (Needs N-b).
- T10 · A cleanup deletes the kept parts. `integrations/portal/` has no caller and `cast-draft-changelog` is in no blueprint, so a reachability scan calls both dead. Removed by a keep line in this chart's destination that lean-removals and lean-ship-deletions read.
- T11 · Someone proves this chart against the push commands. They would fail on the old portal (S9). Removed by a done-criterion: no leaf here calls `integrations/portal/`.
- T12 · Two writers or a torn last line in the JSONL. Removed by one projector function as the only appender, run under walk control's single owner (`forks/owner.md`), and a reader that skips an incomplete last line (PQ4).
- T13 · Notes cost more than they are worth: up to 54 per website walk. Removed by K5a, and measured on the walk slice (signposts 1a): note count and tokens per walk, before and after.
- T14 · Fields get added for a portal that does not exist yet. Removed by a rule for the plan: the header holds only facts already in the phase record, and nothing is named after a portal concept.
- T15 · A secret lands in a note. The bridge can pull client credentials (`integrations/portal/commands/pull-client-credentials.ts`). The header holds paths and hashes, never file content. The secrets protection (N3) has to cover the push. Recorded here for the push chart.

## 5. Fog

- G1 · The client's unit is probably not the phase. The operator wants clients to pay for deliverables and see "not started, started, finished". The old portal's priced unit is a catalog Module linked by `module_ref.external_ref` (S16) and the new intake says nothing (S17). How many phase records make one paid deliverable is not askable before N8.
- G2 · Work outside a walk produces no record: the changelog skill (S10), the satellite status report (S11), handover (S12), mini-blueprints, satellite cadence commands and direct skill runs. Whether any of it needs a record depends on N-c and on how mini-blueprint walks close.
- G3 · One satellite phase covers many sites (`.claude/workspaces/seo/blueprints/satellite-network-v2.md`). Whether a client needs one record per site is unknown.
- G4 · Whether the checkpoint chat summary (S4) and the note should be one text. Likely yes, but that edits orchestrator text that lean-walk-control L5 also rewrites.
- G5 · "Email Report!!!" on the whiteboard at Finished. Which record triggers it is a portal decision.

## 6. Off route

- The push, its receipts, retries, the missing `Idempotency-Key` in `portalRequestJson`, file upload and the mapping to portal payloads. All wait for N8 and belong to the push chart.
- Any `report-v1` envelope, block list or `kind` field in the record. The semi-signposts lock says no portal payload before N8.
- Changes to `phase-records.jsonl` beyond the field request in N-d. Walk control owns it.
- Changes to the changelog, status-report, handover and audit skills. They are kept as they are. The backlink report's wording rules (T2) belong to lean-check-classes.
- A blueprint `outputs:` key per phase (my own K4 in `portal-B.md`). Not needed: the phase record already carries outputs from the bindings.
- One record per unit or per page.
- The other bridge defects found on the way: the double token exchange in the push commands and test payloads the old portal would reject (`integrations/tests/portal-push.test.ts`). Not this chart's job and 8a says fix forward when N8 lands.

## 7. Needs

- N-a · Operator. When the portal exists, should records written before that day be sent too, with their files? Yes means K10b (copy attachments). No means K10a.
- N-b · Operator. The outbox sits under gitignored `.spec/` like all other project state. Accept that, or name a tracked home.
- N-c · Operator. Is the per-phase client summary the changelog the client sees (the "We ..." list)? Or must `cast-draft-changelog` also run inside walks? Today no blueprint runs it.
- N-d · lean-walk-control (A's pick, not an operator item). Add to the phase record: workspace, bindings, phase position, phase total, and a marker on the walk's last phase. Have the advance print the note path for each open visit. Without these the projector must read live state at projection time, which is wrong for a late run. That chart is not handed off yet, so this is cheap now. Its map lists this as open item G9.
- N-e · Operator, light. Confirm that a record with no audience choice counts as internal.
- N8 · Unchanged and pending. Nothing here waits on it.

## 8. Split

- D1 · Record and projector. The record type with its `schema` literal, the pure function (phase-record line, note or none) to record, the projector command, and the last-line-wins reader. Depends on lean-walk-control L4 (the phase record exists with the N-d fields). Proof by fixture files, no model: project, project again (no new line), edit a note (one new revision), malformed note (header-only line plus a report), a corrected phase-record line (one new revision), delete the outbox and rebuild it.
- D2 · Wire-in and teaching text. The advance calls the projector last, warn-only, and prints note paths. One note template. The orchestrator text says when to write a note. Depends on D1 and on lean-walk-control L5 (one close path, since today three code paths close a phase: `posttool-core.ts`, `advance-phase.ts`, `hook-state-checkpoint.ts` `resolveGateTransition`). Proof: outbox assertions added to walk control's L1a acceptance walk (plain phase, pair, manifest phase, checkpoint, rewind). On the L1b walk slice the reviewing seat reads the notes and the leaf reports note count and tokens. No new permanent test for note quality (3a).
- Not a leaf: the keep line for `integrations/portal/`, the cast skills and the metadata boundary goes into this chart's destination (T10).
- Later chart, not now: the portal push, after N8.
- Question for A on the dependency: walk control's `forks/leaves.md` puts L4 (record) before L5 (advance cutover), while `forks/record.md` says the advance writes the record after promotion. D1 needs only the record's format from L4. D2 needs L5.
