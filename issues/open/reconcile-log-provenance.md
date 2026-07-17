# Seeded Framework Issue

## User Intent Snapshot

An operator ran the gated framework update twice in one day. The reconciliation
log is the run's declared deliverable and its only durable audit record. The
operator wants each run's record to survive, to be findable in one place, and to
state honestly what it did.

## Observed Symptom

Three defects in the same artifact, all found in one update run.

**1. Same-day runs collide and silently destroy the prior audit record.**

The reconciliation log path is specified as `<date>-reconcile.md`. Date is the
only distinguishing component. A second framework update on the same day
resolves to the identical filename and the writer overwrites unconditionally —
no existence check, no suffix, no error.

This is not hypothetical. Two updates ran on one day here, over different merge
ranges. The first run's log records one merge range and one workspace; the
second run's would record a different merge range and a different workspace set.
Writing the second to the canonical path destroys the first, and the only
evidence that a distinct earlier reconciliation ever happened disappears with
it. Nothing warns; the skill reports `DONE` and prints the path it just
clobbered.

The collision window is a full day, and framework updates cluster — an operator
who pulls, hits an issue, and re-pulls after a fix lands is exactly the case
that loses its own history.

**2. The audit trail is split across a canonical and a legacy directory.**

The framework maps the `admin` category to an `administration` directory. Two
independent framework surfaces — the `.spec/` path validator and the skill
registry — both declare `admin: 'administration'`, so `administration` is
canonical and unambiguous.

Consumer projects nonetheless carry a substantial run of reconcile logs under a
legacy `admin/` directory, spanning weeks, alongside canonical logs under
`administration/`. Both directories exist and both accumulate. Nothing migrated
the legacy ones and nothing flags the split, so the reconciliation history of a
project is fragmented across two roots with no marker saying which is current.

The legacy path is actively misleading: it holds the longer run of logs, so an
operator or agent reasoning from on-disk precedent will infer the legacy path is
canonical and write there, deepening the split. That inference is the natural
one and it is wrong.

The writer cannot catch this. It writes through the runtime, not the sanctioned
tool lane, so the `.spec/` path guard that owns the canonical mapping never
observes the write and cannot reject a non-canonical destination. The handoff's
declared `log_path` is honored verbatim.

**3. A rehearsal produces a log that asserts work it deliberately did not do.**

The core accepts `dry_run`, which suppresses the state writes. The log is
rendered from the computed outcome set and written **unconditionally**, outside
that guard. Its frontmatter is a hardcoded `status: complete`, and its body
renders `## Repaired (N)` with each would-be repair listed as fact.

The skill documents that under `dry_run` the log "listing the would-be repairs"
is still produced, so the behavior is intentional and the doc is not wrong. The
gap is between the doc's semantics and the artifact's self-description: the doc
says would-be, the artifact says `Repaired` under `status: complete`, and
carries no field recording the mode that produced it. A reader holding only the
log — which is the durable record's whole purpose — cannot distinguish a
rehearsal that changed nothing from a run that repaired N workspaces.

## Expected Behavior

Each reconciliation run produces a durable record that survives subsequent runs,
lives at one canonical location, and states what it actually did. A rehearsal is
identifiable as a rehearsal from the artifact alone. No run silently destroys an
earlier run's record.

## Violated Framework Intent

The log is this skill's declared output — its `output-type` is `log`, and the
handoff carries `outputs.log_path` as the run's deliverable. The framework's log
discipline exists so that dispatched work leaves durable, readable evidence. An
artifact that can be overwritten without notice, that accumulates in two
locations, and that describes rehearsed work in the completed tense does not
provide the evidence the discipline is for.

The `admin: 'administration'` mapping is declared by two framework surfaces as
the canonical category-to-directory contract. Logs accumulating outside it
contradict a mapping the framework states unambiguously.

## Why This Is Framework-Owned

All three reproduce with only the framework: run the reconcile core twice on one
date to collide; observe the category mapping against the emitted log root; run
it with `dry_run: true` and read the artifact. No consumer-app internals
participate.

## Broken Systemic Contract

The log is treated as a message rather than as a record.

A message is fire-and-forget: writing the newest one over the previous is fine,
its location matters only to whoever is watching, and its mode is implicit in
the surrounding conversation. A record must be durable, addressable, and
self-describing, because its reader is separated from the run by time and has
only the artifact.

Every one of the three defects is that same confusion. Date-only naming assumes
one run per period, which is a message assumption. The unenforced destination
assumes the caller knows where records live, which is a message assumption. The
hardcoded `status: complete` assumes the reader knows how the run was invoked,
which is a message assumption. The framework declares this artifact a
deliverable — a record — and then writes it like a message.

The provenance gap is the sharpest instance: the run knows `dry_run`, the
renderer receives the same handoff, and it simply does not record it. The fact
is available and discarded at the moment of writing. That is not a limitation;
it is an omission.

## Scope Of The Framework Problem

- Date-granular log naming and the unconditional overwrite in the reconcile core.
- The unmigrated legacy log root and the absence of any signal that the split
  exists or which root is current.
- The renderer's hardcoded `status` and its omission of run mode, merge-range
  provenance aside.
- The gap that lets a handoff direct a declared deliverable to a non-canonical
  path without any surface objecting, because the writer bypasses the tool lane
  the guard observes.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Make the record collision-free. Distinguish runs by something that actually
   distinguishes them — the merge range is already in the handoff and is the
   natural key — or refuse to overwrite an existing log and fail loudly. Do not
   pick a scheme that merely narrows the window, such as adding a timestamp;
   decide whether overwrite is ever legitimate.
2. Record the mode in the artifact. `dry_run` is known at render time. A
   rehearsal must be identifiable from the log alone, and its would-be repairs
   must not be rendered in the completed tense under `status: complete`.
3. Settle the log root. Either migrate legacy logs to the canonical
   `administration` root as part of reconciliation — this is the skill whose
   entire job is reconciling state across framework updates, so its own
   unmigrated history is a pointed omission — or declare the legacy root
   historical and mark it so precedent stops misleading readers.
4. Decide whether a declared deliverable's destination should be validated at
   all when written through the runtime. Today the guard's canonical mapping is
   unenforceable against script writes, so the mapping is advisory in exactly
   the lane that produces the artifacts. Cross-reference the open caller-identity
   issue before designing here; both concern the guard's inability to observe
   non-tool writes, and they should not be settled in contradictory directions.

## Acceptance Criteria

- [ ] Two reconciliation runs on the same date both retain a durable record; neither is destroyed without an explicit, surfaced decision.
- [ ] A run cannot silently overwrite an existing reconciliation log.
- [ ] A `dry_run` log is identifiable as a rehearsal from the artifact alone, and does not report would-be repairs as completed.
- [ ] The artifact records the mode and merge range that produced it.
- [ ] Reconciliation logs accumulate under exactly one root, consistent with the framework's declared `admin` → `administration` mapping.
- [ ] Legacy log locations are either migrated or explicitly marked historical, so on-disk precedent does not contradict the canonical mapping.

## Constraints And Exclusions

- Do not resolve the collision by deleting or pruning old logs. They are the
  audit trail; the defect is that they are destroyed, not that they accumulate.
- Do not resolve the split by widening the canonical mapping to accept both
  roots. Two canonical answers is the present state and is the problem.
- Do not suppress the log under `dry_run`. The skill deliberately produces it so
  a rehearsal can be reviewed; the fix is labeling, not omission.
- Do not have the writer silently redirect a non-canonical `log_path` to the
  canonical root. A handoff pointing somewhere unexpected should be surfaced,
  not quietly corrected — silent correction hides the caller's error.
- Migrating any one consumer's existing legacy logs is app-local and out of
  scope; the framework question is whether reconciliation owns that migration.

## Sanitized Evidence Summary

- Two framework updates ran on one date over different merge ranges. Both
  resolve to the same date-derived log filename, and the writer overwrites
  unconditionally, so the second run destroys the first run's record with no
  warning and reports success.
- The framework declares `admin` → `administration` canonically in two
  independent surfaces, yet reconcile logs accumulate in both a legacy `admin`
  root and the canonical `administration` root. The legacy root holds the longer
  history, so reasoning from on-disk precedent leads away from the canonical
  mapping.
- The log writer runs through the runtime rather than the sanctioned tool lane,
  so the path guard that owns the canonical mapping never observes the write and
  cannot reject a non-canonical destination.
- Under `dry_run`, state writes are correctly suppressed but the log is written
  unconditionally with a hardcoded `status: complete` and would-be repairs
  rendered as `Repaired`. The run mode is known at render time and is not
  recorded.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-apply-framework-update/` — declares `output-type: log`, documents `dry_run` semantics, and specifies the date-derived log path.
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — renders and writes the log; hardcodes `status`, omits run mode, writes unconditionally.
- `.claude/skills/admin-factory-update/` — composes reconciliation and authors the handoff carrying `outputs.log_path`.

### Documentation

- `.claude/docs/architecture.md` — `/.spec/` ownership model and log placement conventions.
- `.claude/docs/reference-index.md` — lookup map; consulted for the admin update surfaces.

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- None consulted.

## Doc/Code Tensions

- Two framework surfaces declare `admin: 'administration'` as the canonical
  category-to-directory mapping, while the longer run of reconcile logs sits
  under a legacy `admin` root. The declared mapping and the on-disk record
  disagree, and the on-disk record is the more persuasive to a reader.
- The skill's `dry_run` documentation says the log lists "would-be repairs". The
  artifact labels them `## Repaired (N)` under `status: complete`. The
  documentation and the artifact describe the same content with opposite
  certainty.
- Terminology resolved during grounding: this issue concerns the reconciliation
  **log** as a framework-declared **deliverable** and durable audit record — not
  console output and not the consolidated operator report. The distinction is
  load-bearing: the three defects are only defects because the artifact is a
  record. Were it merely console output, none would matter.
