# Note fork, blind notes, slot B

Slot B, 2026-12-05. Worked alone. Read the fork's Question and Carries, `forks/outbox.md` `## Taken`, the metadata boundary convention and the earlier map and rebuttal files. No other note notes read. No other file edited. Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/` unless they start with `/`.

Three positions changed since my map. Question 1: the note is written after the close, not "before or after" (C's timing point). Question 3: I now want one literal cut at the marker. Question 5: a note with a stale citation is not recorded.

## 1. Who writes, when, where it lives, how it is tied to the visit

Pick:

- Who: the orchestrating session. No dispatch.
- When: after the visit closes, straight away, while the session still holds the phase in context.
- Where: its own markdown file per visit, with frontmatter. The outbox line carries a copy.
- Tie: the advance prints one line per visit it just closed, with the visit key and the note path. The script derives the path from the key. The model never types a key.
- Command: one small command, which is the same projector run for chosen visits. The model writes the file, runs the command, and reads back any objective problem.

Reasons:

- After the close, the files are promoted and hashed, so the note cites the same paths and bytes the phase record holds.
- A file is easy for the model to read and revise, and easy for the operator to edit before anything is sent. `forks/outbox.md` `## Taken` 1a already has the writer read "the current note file".
- One printed line per closed visit covers an advance that closes two visits.

Cost: the note text exists twice (file and line). A file edited without running the command is picked up at the next advance or catch-up.

Rejected:

- Note only inside the outbox line. A model or operator would have to read and edit markdown inside a long JSON line, and a second command would be needed to show it.
- Written before the close (my map allowed it). The paths are pre-promotion and nothing is hashed yet.
- Written at walk end only. It is written from memory.
- A note argument on the advance. One argument cannot serve two closed visits.

Evidence:

- Named practitioner, first-hand, self-reported · yureki_lab, DEV, "How I Got My AI Coding Agent to Write Changelogs Humans Actually Read" · Aug 14 (year not shown, profile joined May 2026) · Entries written when the work opened were "stale about a quarter of the time". Writing from the final merged state "was slower but far more accurate".
- Named practitioner · Adam Juhasz, Rally blog, "Internal Changelogs unlock autonomous coding agents" · 2026-11-23 · "A changelog written at the end of the build is a changelog written from memory." Entries are open until merge and frozen after. "A reversal is a new entry."
- Primary code, not merged · DataDog `integrations-core` PR #24748 · opened 2026-07-31, closed stale 2026-11-24 · The narrative is written after the outcome is saved, into its own file.
- Upstream record · `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 3 and 4 · Promotion and the record come before the rename. A slot closes when every member's facts hold.
- Live surface · `.claude/workflow/orchestrator/interaction-checkpoints.md` `## Post-Phase Checkpoint Protocol` · At a checkpoint the session writes its chat summary before approval, so before the close.

Pitfalls:

- A note saved at a path that matches no closed visit is lost. Removed by the command listing such files in its output.
- A later session does not know which visits lack a note. Removed by the command printing them (see question 2).
- The checkpoint summary and the note drift apart as two texts. Removed by teaching text: after the approval closes the visit, reuse the summary already written.

## 2. Which visits get a note

Pick: the model's choice per visit. A visit with no note is "undecided", not "chosen internal". It is treated as internal for delivery. The command prints the undecided visits on every run. Nothing forces a note.

- Reason: 102 of the 274 phases run log or verify skills. Forcing text there makes the model invent something to say. D's point that silence is not a choice is right, so the record should not claim one.
- Cost: a phase the client would care about can be missed. It shows in the undecided list and nowhere else.

Rejected: a note on every closed visit, internal allowed (D). It records the "no" for every visit, which is its strength. It costs a write and a command call on every one of up to 54 visits per website walk, and any rule that requires it becomes a script demanding model text.

Evidence:

- Named practitioner, first-hand · yureki_lab, DEV · Aug 14 · An explicit "no user impact" answer was "the single highest-leverage line in the whole prompt". Without it the agent would "invent a user-facing angle for pure refactors". About 35% of items were dropped as having no user impact.
- Named practitioner · Adam Juhasz, Rally · 2026-11-23 · "Not every commit, and not most of them." A one-time review found roughly one entry in ten said nothing the change did not already show.
- Standing design · `/home/ivan/.akrogon/releases/080fa0ff7e2979015a8e9c8fc05d33c120f0a839/skills/chart-issues/assets/standing-design.md`, the line starting "A script decides only what has one right answer" · "Which items apply" is the model's choice.
- Live surface · blueprint phase counts from the map: 159 artifact, 81 log, 25 manual, 21 `test-verify`.

Pitfalls:

- The undecided list becomes a nag or a stop. Removed by a done-criterion: it is printed, and no exit code or refusal depends on it.
- Twenty small client notes per walk bury the useful ones. Removed by the teaching text asking one question: would the client notice anything from this phase.

## 3. Internal text

Pick: one literal rule in the projector. The note body is cut at the `<!-- METADATA -->` line, and the command says that it cut. The outbox line never holds text from below the marker. Source-side stripping is teaching text only: quote a deliverable from above its marker.

- Reason: this is the existing consumer rule, and a note that quotes a deliverable is a consumer. It catches the one leak a script can catch, a pasted block. It is a fixed literal, so it fits the deterministic rule.
- Cost: it does nothing for internal facts the model rewords. Those stay the model's choice now and the reviewer's at push.
- Changed side: I held "default internal is enough". C is right that the default does not protect a note the model marks client.

Rejected:

- Strip the source before the note writer reads it, as a mechanism (D). The writer is the session with its normal Read tool, and it already holds the logs and handoffs. A script cannot stand between a model and a file.
- Refuse a client note that holds the marker (C). A refusal is a new stop state for something a cut solves.
- The convention's fallback (cut at headings such as "Handoff Notes"). On model-written note text that is a wording match.
- Nothing beyond the default (my earlier pick).

Evidence:

- Live surface · `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` `## Consumer Contract (MUST)` · Consumers truncate at the delimiter.
- Live surface, from the fact return and not reopened by me · `.claude/skills/cast-draft-changelog/scripts/render-changelog.ts` · It writes the marker and then the claim-to-source map below it.
- Named practitioner, first-hand · yureki_lab, DEV · Aug 14 · Internal terms "kept leaking into the final line" from inputs that held them, so those inputs were removed and the wording was done from a cleaned intermediate.
- Outside the window, search-result level, not opened by me · CanaryBench, arXiv 2601.18834, Jan 2026 · Summaries that copy source text reproduced planted strings in 50 of 52 cases.

Pitfalls:

- The cut is taken as proof a client note is clean. Removed by one line in the Destination: the cut covers pasted blocks only.
- The cut is never exercised. Removed by D's sentinel as a scripted case: a note fixture with a marker and a known string below it, and the outbox line must not hold the string.
- Raw paths and hashes are shown to a client because the note is marked client. Removed by `forks/outbox.md` `## Taken` 4a and a note for the push chart: header facts are for the mapper.

## 4. Is the client summary the changelog entry

Pick: yes. A client note's summary is the client changelog entry for that phase. The note template and the Destination say so. `cast-draft-changelog` stays as it is, for changelogs from a git range on request.

- Reason: change logs are a need the operator named. No blueprint runs the changelog skill. Inside a walk the note is the only client text there is.
- Cost: this entry is tied to the visit's outputs and hashes, not to changed files in git the way the skill ties its claims.

Rejected:

- Run `cast-draft-changelog` inside walks. It needs git proof, most phase outputs sit under gitignored `.spec/`, and it would add a dispatch per phase.
- A separate changelog field beside the summary. Two texts for one thing.
- The old portal's entry shape (date, title, category). No portal shape before N8.

Evidence:

- Operator material · `issues/chart/framework-lean/INTAKE.md`, the portal message · "we will need to be shipping change logs as well as the reports and everything that's done in an easy to understand manner".
- Operator material, A's transcription · same file, whiteboard · Changelogs as a "We ..." list.
- Live surface · merged map, Facts found · `cast-draft-changelog` is in no blueprint.
- Named practitioner · yureki_lab, DEV · Aug 14 · Describe what changed for the reader, not what changed in the work. Grouping entries helped readers more than wording did.

Pitfalls:

- A script starts checking for "We" or a list form. Removed by the rule already agreed: the template suggests, no check reads the wording.
- The entry claims more than the files show. Removed by keeping the visit's outputs beside it in the same record, and by review at push.

## 5. Stale evidence

Pick: when the command records a note, it hashes each file the note cites (a table source or a named attachment) and compares it with the hash in the phase record. On a mismatch that note revision is not recorded. The command names the file. The walk goes on. The model revises the note, for example by dropping the table. Nothing about staleness is stored in the line.

- Reason: a recorded table that points at a path and hash which do not hold its numbers is a false link, and that is an objective fact. The way out is always open to the model.
- Cost: a late note is more likely to hit this, because later runs overwrite files (`forks/outbox.md` `## Taken` 4a).
- Changed side: my rebuttal said report and no stop. There is still no stop on the walk, but the note is held.

Rejected:

- Report only and record anyway. It stores the false link.
- Have the model copy the hashes it read into the note. Retyped hashes get mistyped.
- A stored "stale" value in the line. `forks/outbox.md` `## Taken` 1a allows no value that differs between two runs.

Evidence:

- Chart record · `forks/outbox.md` `## Taken` 4a · Digests are checked when a file is used, at push and when the note writer cites a file.
- Upstream record · `issues/chart/lean-walk-control/forks/advance.md` `## Taken`, standing dissent · A worker still running at the close can land a write after the record hashed the outputs.
- Named practitioner, first-hand · Josh (`jk27101`), DEV, "Your coding agent's summary of its own work is not evidence" · Aug 9, edited Sep 9 (year not shown) · Verification must come from a tool result or a diff. A reader's checker refuses to print "done" without something it can resolve.
- Primary code · `sergeyklay/tevu` PR #72 · merged 2026-10-02 · Rendering refuses a partial facts file.

Pitfalls:

- The hash matches but the model wrote numbers it read before a repair. No script can see this. Removed in part by teaching text (read cited files after the close). The leaf states it as unproven.
- Only prose mentions a file, so nothing is checked. Accepted: only declared citations are checked, and prose is never parsed.

## 6. Chart rows

Pick: the field, filled by the note writer from existing data files, plus one scripted proof that an evidence chain resolves end to end on a real audit data file. No new producer and no chart type.

- Shape: a table has a title, column names, rows of text or finite numbers, and a source that is one of the visit's outputs.
- Proof: a fixture visit whose outputs include a data file taken from an existing audit fixture, and a note with one row copied from it. The case shows row, source path, phase-record hash and file bytes all line up. No model call.
- Reason: D is right that a shape-only fixture proves a number parses and nothing more.
- Cost: whether a real model copies numbers correctly is not proven by this. The reviewing seat reads it on the first real audit walk after the leaf, and the leaf says so.

Rejected:

- Field only with a shape fixture. D's reason.
- A script producer per data file now. It needs a selector per file and has no consumer.
- A paid audit run just to prove one row. A model's choice does not buy a paid call.

Evidence:

- Live surface, from the fact return · `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (`findings.json`), `.claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts` (`fix-list.json`) · Existing data files. The second checks only valid group, non-blank reason and existing sources, and says wording, length and count are never judged.
- Primary code · `sergeyklay/tevu` PR #72 · merged 2026-10-02 · Numbers come from saved facts and a model only rewords.
- Outside the window · Digital Applied, 2026-06-07 · "Analysis runs as code ... not as model guesswork."

Pitfalls:

- The row check grows into comparing note numbers with file values by text match. Removed by the allowed list: shape, finite numbers, source is among the outputs, hash matches.
- Rows are written before any reader exists and nobody ever reads them. Accepted under 7a, which names optional chart rows.

## Questions the fork does not ask

- U1 · May the orchestrating session write a note file under `.spec/workspaces/<ws>/outbox/` after the close, when no binding is open? `issues/chart/lean-walk-control/forks/binding.md` `## Taken` says protections read only bindings. This needs a probe before handoff, or the first note write is refused by a hook.
- U2 · Where does the summary end and the body begin in the note file? It should be a file structure fact (a frontmatter field, or the frontmatter and the body), never a heading the script has to match.
- U3 · A visit with a client note is later rewound and redone. Does the old note stay client? I would leave it to the model, which can revise it to internal, and tell the push chart that two records can share a walk and phase.
- U4 · The operator edits a note file by hand. I read the taken outbox shape as allowing it: the next run records the edit as a new line. Worth one sentence in Taken so nobody adds a guard against it.
- U5 · Which language is a client note written in? The journey report already has a `report_language` input (`.claude/skills/_shared/libraries/report-build-method.md`, Report language). The map lists this as fog.
