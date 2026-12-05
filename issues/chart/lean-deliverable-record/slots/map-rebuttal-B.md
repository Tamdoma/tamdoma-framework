# Map rebuttal, slot B: lean-deliverable-record

Slot B, 2026-12-05. Read only `map-merged.md`. Disagreements only. Paths are relative to `/home/ivan/Work/infra/tamdoma/framework/` unless they start with `/`.

## Points that are wrong, missing or badly weighed

- R1 · G1 · The visit key alone cannot be the later idempotency key. My map said visit key plus a revision number, and the merge dropped the revision.
  Evidence: `/home/ivan/Work/infra/tamdoma/portal-old/workers/api/src/idempotency.ts` `replay`: the same key with a different body returns 409 `IDEMPOTENCY_CONFLICT`. G2 allows a note to arrive late, and walk control corrects a phase line after a crash retry (`issues/chart/lean-walk-control/forks/record.md` `## Taken` 1, last line wins). Both change the body under the same visit key.
  Consequence: the first late note or corrected header after N8 is refused by a portal that follows the old rule, or silently ignored by one that replays. Fix: record id is the visit key, idempotency key is visit key plus revision.

- R2 · Needs (A's reading of N-a) · N-a is not a push-chart question. Its answer changes what this chart stores today.
  Evidence: G5 stores a path and a hash only. `.spec/` is gitignored (`.gitignore` framework block). Audit reruns land on the same promoted folder (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`, the line promoting to `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/`). So a file cited by a record is overwritten by the next run.
  Consequence: by the time N8 lands, most cited files no longer match their hash and cannot be sent. If A picks "no copy" under semi-autopilot, write it as a taken fork with its cost: records written before N8 can be sent later as facts and text only, files best effort. G11 does not cover this. G11 is about walks that ran before this chart. N-a is about records this chart writes.

- R3 · Needs (A's reading of N-c) · N-c also shapes work in this chart, not only the push. It decides what the note is.
  Evidence: the operator's named need is "change logs ... in an easy to understand manner" (`issues/chart/framework-lean/INTAKE.md`, the portal message). Facts found says no blueprint runs `cast-draft-changelog`. So the note's client summary is the only client changelog a walk produces.
  Consequence: if the chart builds the note as a generic summary and the changelog is treated as a later topic, walks ship no changelog and nobody notices until N8. Proposed pick for A: the client summary is the changelog entry for that phase, and the note template says so. That is teaching text, not a check.

- R4 · X9 · The merge frames my request as mostly about the workspace. I give up the workspace field: the file location carries it, and T10 keeps the workspace an input. The other four fields cannot be read from the file location.
  Evidence: `forks/record.md` `## Taken` 1 lists the fields. Bindings, phase position, phase total and a last-phase marker are not in it. `walk_id` is an opaque stamp. Two walks of one blueprint in one workspace differ only by their bindings (`advertising-landing-page.md` `bindings: [offer_slug]`, `satellite-network-v2.md` `bindings: [network_id]`, `live-site-audit.md` `site_url`). Phases can be inserted at runtime through `extension_points`, so the total is not a constant of the blueprint file.
  Consequence: without them the projector reads live `state.md` and the blueprint when it runs. That breaks G1 ("no new walk fact") and gives wrong values on any late or catch-up run, which X4 (B and D) allows. The mapper could not say which offer or site a record is about, or that a walk finished.

- R5 · new · The merge has no fork on how a note is tied to its visit. My K4 is only visible as a half line inside X9.
  Evidence: `issues/chart/lean-walk-control/forks/advance.md` `## Taken` 4: decide closes a slot when every member's facts hold, so one advance can close two visits (the four `parallel-with` pairs).
  Consequence: a single note argument or a single "current note" file cannot serve two visits, and a note keyed by retyped timestamp is dropped on a typo. Pick I hold: a path derived from the visit key, printed by the advance, and the projector reports notes that match no visit.

- R6 · T4 · "Crash-injected proof at each boundary" assumes the projection adds a boundary to the advance. Under X4 (B or D) it adds none. The proof is then projector idempotence on fixtures: run twice, no new line.
  Consequence: as merged, the plan would add crash cases to the advance that test nothing new.

- R7 · new · My T15 was dropped: a secret can land in a note. The bridge can pull client credentials (`integrations/portal/commands/pull-client-credentials.ts`).
  Consequence: the push chart starts without the one line that tells it the N3 secrets protection must cover outbox bodies.

## Where slots differ

- X1 · Hold B,D. A thin producer skill (C) is a dispatch per milestone and something must decide what a milestone is. The session already holds the skill logs and the checkpoint summary (Facts found, fourth bullet).
- X2 · Hold B,C. "Every visit" (D) forces model text on the 81 log-skill phases and then needs a script to require it, which is the stop G2 rules out. It also roughly doubles T7.
- X3 · Hold JSONL (B,C). D's immutable file per visit cannot take a late note or a corrected header unless it becomes one file per revision, which is the same content with more files. A's overwrite loses what was claimed and runs into R1. If D's worry is a torn append, the reader skips an incomplete last line.
- X4 · Hold B, and I read D as the same mechanism: D's recovery step should be the same projector command run again, not a second code path. C's placement before the rename either can stall the tuple (if failure refuses) or gains nothing (if it does not).
- X5 · Hold raw (the merge lists B on both sides: one position). C's `started` line breaks G1 and the semi-signposts lock (a line per closed phase): phase-records has no line at enter, so it needs a second source and a second write moment. C's `finished` also hides a close by accept-units, where some units failed.
- X6 · Hold field only. No change.
- X7 · Hold fog, close to D's off route. C's `mode: direct` breaks G1: a direct run has no phase-record line, so its header would be hand-built. R3 is the smaller answer to the changelog part.
- X8 · Hold B. The note is new text written for this record, so it holds no marker unless the model pastes a deliverable. A stripper is a second audience mechanism beside G4 and can be added later without breaking old lines. D's sentinel only has meaning once a stripper exists.
- X9 · See R4. Workspace conceded, the other four fields and the printed note path kept.
- X10 · Moved partway to D. The worry is real for chart rows: a note written before the close can cite a file that changed by the close. I would not have the model copy digests into the note. The projector can compute it: for each cited source, does its hash now equal the hash in the phase record. It writes that as a raw fact in the line and reports a mismatch. No stop. My revision rule still covers corrected phase lines.
