# Implementation Plan — 00 Browser Platform Tracker

## Inherited Intent Snapshot

- Requested change: Execute Band 0 of the browser platform tracker
  program — six targeted edits to
  `issues/00-browser-platform-tracker.md` applied in one
  self-contained commit inside the `00-browser-platform-tracker`
  worktree — to remove state-prefix contradictions and add
  follow-on gates before Band 1 merge actions run.
- Execution outcome sought: The tracker becomes truthful enough
  that the next operator cannot misread workflow state or unlock
  a follow-on prematurely. Six named edits land as one commit; no
  other file touched.
- Why this implementation matters now: The tracker contains a
  concrete state-prefix contradiction ("issue 10 implemented and
  merged (`D-merge`)" where `D-merge` means merge-ready, not
  merged), ambiguous checkbox semantics, a stale `04 -> 05`
  dependency edge, ungated request-interception follow-ons,
  undocumented `set_geolocation` amendment debt, and a missing
  issue 08 slot. Running Band 1 merges against this tracker risks
  skipping `merge-issue 10`, activating interception follow-ons
  prematurely, or losing the `set_geolocation` audit trail.
- Constraints and exclusions:
  - One file only: `issues/00-browser-platform-tracker.md`.
  - One commit only.
  - Six edits only — no "while I'm here" cleanup.
  - No section renames, reorders, or removals.
  - No changes to numbered issue internals (03, 05, 09, 10, and
    any other numbered issue plans).
  - No promotion of follow-on placeholders into numbered issues.
  - Bands 1-4 are scheduled workflow handoffs, not part of this
    commit.
- Complexity posture: Prefer the lowest net complexity change
  that satisfies the issue. Reuse, reshape, or remove existing
  code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved by user.
  Issue root advances from `I-synth` to `I-ready`. Executor runs
  Band 0 in this worktree.

## Implementation Scope

- Apply six targeted edits to `issues/00-browser-platform-tracker.md`.
- Commit as one self-contained commit inside the
  `00-browser-platform-tracker` worktree.
- Verify the tracker's truthfulness via a text-search suite plus a
  markdown rendering visual pass.
- Verify this implementation plan still names `merge-issue 05` as
  the next scheduled workflow action.
- Hand off to `/check-issue` for review, then `/merge-issue` for
  main-landing.

## Non-Goals

- Band 1 merges (`merge-issue` on 05, 10) — scheduled, not
  executed here.
- Band 2 reviews (`check-issue` on 03, 09) — scheduled, not
  executed here.
- Band 3 planning approvals (`consult-issue` on 07, 06, 04) —
  scheduled, not executed here.
- Band 4 follow-on openings — scheduled, not executed here.
- Any edits to numbered issue `plan.md` files.
- Any promotion of follow-on placeholders to numbered issue
  roots.
- Any policy or convention changes to the tracker beyond Band 0's
  six truth repairs.
- Any changes to the tracker's section grammar, Dependency Graph
  ASCII format, or Program Checklist section.

## Deliverables

1. Updated `issues/00-browser-platform-tracker.md` with exactly
   six named edits.
2. One commit in the `00-browser-platform-tracker` worktree
   touching only that file; message names all six edits.
3. Verification evidence from the text-search suite, the
   markdown rendering visual pass, and the plan-handoff check.
4. Handoff record (in this plan's Rollout Notes) documenting
   Band 1 as the next scheduled workflow action.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the
issue. Reuse, reshape, or remove existing code when safe instead
of layering parallel paths.

## Risks

1. **Scope creep inside Band 0.** The six-edit list is
   exhaustive. Any drift ("while I'm here I'll also clean up
   phrasing in issue 05's entry") pollutes the commit and breaks
   the planning boundary. Mitigation: the `check-issue`
   verification confirms exactly six named edits and zero others
   via diff-file-count and grouped-hunk checks.

2. **Wording litigation.** The edit wording in Step 1-7 below is
   the synthesized default. Treating it as a verbatim literal
   could attract prose-workshop debate. Mitigation: `check-issue`
   judges against approved planning acceptance criteria ("issue
   10 reads as merge-ready, not merged"; "issue 08 is explicitly
   reserved"; etc.), not against verbatim wording. The executor
   may adjust phrasing within acceptance-criteria bounds.

3. **Graph annotation placement.** Edit 3's historical-edge note
   sits beneath the Dependency Graph code block, not inside it.
   This keeps parsers that read the graph as structured data
   unaffected. Mitigation: none needed; placement is deliberate
   and documented.

4. **Reserved-slot bullet without checkbox.** Edit 6's bullet
   deviates from the Execution Order's checkbox style. The
   checkbox legend (Edit 2) justifies the deviation explicitly.
   Mitigation: accept any uniform-list-style linter warning; the
   semantic correctness (a reserved slot has no phase) wins over
   formatting uniformity.

5. **Merge-to-main timing.** Band 1's `merge-issue 05` must not
   run until this issue's Band 0 commit has merged to main.
   Otherwise `merge-issue` runs against a tracker that still
   contains the contradictions Band 0 exists to remove, and the
   tracker update that 05's merge performs layers on top of
   stale state. Mitigation: the Rollout Notes explicitly name
   the ordering; `check-issue` verifies the handoff text.

6. **Concurrent tracker edits.** Another worktree could be
   editing the tracker simultaneously. Mitigation: the freshness
   check at execution Step 0 confirms the tracker is unchanged
   since implementation synthesis.

7. **Downstream skills parsing the tracker.** Skills like
   `check-issue`, `merge-issue`, or `explain-issue` may read the
   tracker. Edits 4-6 add list items or append prose without
   changing section grammar. Mitigation: none needed
   pre-emptively; if a parser fails, `check-issue` surfaces it
   and the repair returns via `C-fix`.

8. **Commit-boundary violation.** If Band 0 edits remain
   uncommitted when Band 1 runs, they attach as incidental noise
   to issue 05's merge diff. Mitigation: Done Means requires the
   Band 0 commit before any Band 1 action; the freshness check
   at Step 0 also guards this.

9. **Main/worktree drift.** When Band 0 merges, the 00 worktree
   typically gets cleaned up; Band 1 runs from the main
   checkout, not a worktree. Mitigation: `merge-issue` handles
   worktree teardown by convention; the Rollout Notes name main
   as the Band 1 execution location.

## Ordered Execution Structure

### Step 0 — Freshness check (pre-edit)

- Run `git --no-pager diff -- issues/00-browser-platform-tracker.md`.
- Run `git status --short -- issues/00-browser-platform-tracker.md`.
- Confirm no pending edits and no drift since implementation
  synthesis.
- If drift is found, stop and reconcile before proceeding.

### Step 1 — Edit 1: Issue 10 state-prefix contradiction fix

**Location:** the `Status:` paragraph near the top of the
tracker (currently containing
`issue 10 (request-interception trust contract) is implemented
and merged (`D-merge`) with contract-only scope`).

**Change:** replace that clause with

```
issue 10 (request-interception trust contract) is
implementation-complete and `D-merge` (merge-ready; not yet
merged) with contract-only scope
```

**Acceptance criterion (from planning):** the tracker no longer
reads as both merged and `D-merge`.

### Step 2 — Edit 2: Checkbox-semantics legend

**Location:** immediately under the `## Execution Order`
heading, before the first list item.

**Insert one paragraph:**

```
Legend: a checked box below means the issue's current phase is
complete; the workflow action (`check-issue`, `merge-issue`) may
still be pending. See each entry's state prefix and the top
`Status:` paragraph for workflow state.
```

**Acceptance criterion (from planning):** tracker checkboxes
have explicit meaning.

### Step 3 — Edit 3: `04 -> 05` historical edge annotation

**Location:** immediately beneath the `## Dependency Graph`
code block, as a plain-text note line.

**Insert:**

```
Note: the `04 -> 05` edge is historical. Issue 05 advanced first
via a scope amendment (proving-pack rename and `set_geolocation`
canonical-op addition) before issue 04's project-overlay
planning finalized. The edge is retained for traceability, not
as an active blocker.
```

**Acceptance criterion (from planning):** the `04 -> 05`
dependency is preserved as historical context, not treated as
an active blocker.

### Step 4 — Edit 4a: Gating line for
request-interception-activation

**Location:** the
`follow-on P-draft-design-request-interception-activation` entry
in `## Execution Order`, at the end of its prose block.

**Append:**

```
Open only after issue 10 merges.
```

**Acceptance criterion (from planning):** the follow-on has an
explicit parent closure gate.

### Step 5 — Edit 4b: Gating line for eval-request-mutation-gap

**Location:** the `follow-on P-draft-eval-request-mutation-gap`
entry in `## Execution Order`, at the end of its prose block.

**Append:**

```
Open only after issue 10 merges.
```

**Acceptance criterion (from planning):** the follow-on has an
explicit parent closure gate.

### Step 6 — Edit 5: `set_geolocation` audit-debt pointer

**Location:** inside the issue 07 entry in `## Execution Order`,
at the end of the prose block.

**Append:**

```
Carries audit debt for the `set_geolocation` canonical op,
which shipped under issue 05 via scope amendment and must be
reconciled with issue 07's final op surface rather than treated
as a fresh nomination.
```

**Acceptance criterion (from planning):** `set_geolocation` is
recorded as issue 07 audit debt (shipped-under-05 and
audit-under-07 both visible).

### Step 7 — Edit 6: Issue 08 reserved-slot note

**Location:** between the issue 07 entry and the issue 09 entry
in `## Execution Order`.

**Insert one list item (no checkbox, since "reserved" is not a
workflow state):**

```
- 08 reserved slot. Not open for work; intentionally reserved
  for future browser-core issues so existing issue numbers do
  not shift.
```

**Acceptance criterion (from planning):** issue 08 is explicitly
reserved.

### Step 8 — Stage and commit

- Run `git add issues/00-browser-platform-tracker.md`.
- Run `git status --short` — confirm only that one file is
  staged.
- Write a commit message that names all six edits. The executor
  may use the suggested template below or write a natural
  equivalent; the contract is "one commit, touches only the
  tracker, message names the six edits" — the exact body is not
  normative.

Suggested commit message template:

```
tracker: band 0 truth repair

Apply six targeted edits to issues/00-browser-platform-tracker.md
to remove state-prefix contradictions and add follow-on gates
before band 1 merge actions run:

1. Fix issue 10 "implemented and merged" wording to read
   "implementation-complete and D-merge (merge-ready; not yet
   merged)".
2. Add a checkbox-semantics legend under Execution Order.
3. Annotate the 04 -> 05 dependency edge as historical with a
   note beneath the dependency graph.
4. Append "Open only after issue 10 merges" to both request-
   interception follow-on entries.
5. Record set_geolocation audit debt under issue 07.
6. Insert a reserved-slot note for issue 08.

No other file touched. Bands 1-4 are scheduled work, not
executed here.
```

### Step 9 — Post-commit text-search verification

Run the text-search suite and confirm each expected result:

- `git --no-pager grep -n "implemented and merged (" -- issues/00-browser-platform-tracker.md`
  — zero matches (Edit 1 removed this phrase).
- `git --no-pager grep -n "08 reserved" -- issues/00-browser-platform-tracker.md`
  — at least one match (Edit 6 added this note).
- `git --no-pager grep -n "set_geolocation" -- issues/00-browser-platform-tracker.md`
  — matches in both the issue 05 context (shipped) and the
  issue 07 context (audit debt).
- `git --no-pager grep -n "Open only after issue 10 merges" -- issues/00-browser-platform-tracker.md`
  — at least two matches (Edits 4a and 4b).
- `git --no-pager grep -n "Legend:" -- issues/00-browser-platform-tracker.md`
  — at least one match (Edit 2).
- `git --no-pager grep -n "04 -> 05.*historical" -- issues/00-browser-platform-tracker.md`
  — at least one match (Edit 3).
- `git --no-pager diff HEAD~1 -- issues/00-browser-platform-tracker.md`
  — exactly six clearly-grouped hunks, all additions or
  targeted replacements, no unrelated changes.
- `git diff --name-only HEAD~1 HEAD` — diff touches exactly
  `issues/00-browser-platform-tracker.md` and no other path.

### Step 10 — Markdown rendering visual pass

- Open `issues/00-browser-platform-tracker.md` in a markdown
  previewer (VS Code, etc.) and confirm:
  - Dependency Graph still renders as a code block (no
    rendering leak from the sibling historical-edge note).
  - Execution Order still renders as a checklist with the
    legend paragraph directly under the heading.
  - Inserted items (Edits 4, 5, 6) do not break list
    indentation.
  - No section heading appears renamed, reordered, or removed.

### Step 11 — Plan-handoff verification

Confirm this `implementation/plan.md` file still names
`merge-issue` on `D-merge-05-pack-promotion` as the next
scheduled workflow action after Band 0 lands (see Rollout
Notes). This verification guards against accidental edits to
the handoff section during execution.

### Step 12 — Advance to C-ready

- Rename the issue root from `I-ready-00-browser-platform-tracker`
  to `C-ready-00-browser-platform-tracker` in this worktree.
- Sync the rename to the main checkout if the issue root exists
  there (per the Issue State Sync Rule).
- Hand off to `/check-issue` against the renamed folder.

## Review Addendum

- Last review date: 2026-04-24
- Checked by agent: Claude (independent check-issue pass after
  Codex implement-issue run)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum refreshed by: Claude
- Issue state: D-merge-00-browser-platform-tracker
- Summary: Clean contract review. Band 0 shipped exactly the
  six tracker truth repairs in one tracker-only commit; all
  acceptance criteria met; all preservation constraints
  intact; text-search verification suite passes; issue is
  ready for merge. Claude's independent pass concurs with
  Codex's prior review verdict.

### Fix Checklist

- [x] No required fixes from this review.

### Verified against contract (Claude's independent pass)

- [x] Commit count: exactly one (`d30d73e tracker: band 0 truth
      repair`).
- [x] Files touched: exactly one
      (`issues/00-browser-platform-tracker.md`); verified via
      `git diff --name-only d30d73e~1 d30d73e`.
- [x] Commit message names all six edits (in prose form in the
      message body).
- [x] Edit 1 applied: `git grep "implemented and merged ("`
      returns zero matches; replacement reads
      "implementation-complete and `D-merge` (merge-ready; not
      yet merged) with contract-only scope".
- [x] Edit 2 applied: checkbox-semantics legend present at the
      top of `## Execution Order` (line 40).
- [x] Edit 3 applied: historical `04 -> 05` note present
      beneath the `## Dependency Graph` code block (line 163).
- [x] Edit 4a applied: `design-request-interception-activation`
      entry ends with "Open only after issue 10 merges."
- [x] Edit 4b applied: `eval-request-mutation-gap` entry ends
      with "Open only after issue 10 merges." (Two matches
      total confirmed via `git grep -c`.)
- [x] Edit 5 applied: `set_geolocation` audit-debt sentence
      appended to issue 07 entry (line 98); shipped-under-05
      context also intact (lines 68, 78, 97).
- [x] Edit 6 applied: "08 reserved slot" bullet inserted
      between issues 07 and 09 (line 101), no checkbox as
      specified.
- [x] Text-search verification suite (Step 9): all six checks
      return expected match counts.
- [x] Plan-handoff verification (Step 11): Rollout Notes still
      name `/merge-issue` on `D-merge-05-pack-promotion` as
      the next scheduled workflow action.

### Observations (INFO, no action required)

- Diff hunk count is 5, not the 6 that plan Step 9 stated.
  This is caused by git coalescing adjacent edits into single
  hunks — Edits 5+6 are adjacent in the file (issue 07 append
  + new issue 08 bullet), and Edits 4a+4b are adjacent (two
  consecutive follow-on entries). All six edits are present
  and distinguishable; the "six hunks" expectation was a plan
  verification-item wording issue, not a content defect. Flag
  for future plans: prefer "N edits" over "N hunks" when
  edits may be spatially adjacent in the target file.

## Regression Checklist

### Structural preservation

- [x] `## Program Intent` section content unchanged.
- [x] `## Execution Order` item ordering
      (01 → 02 → 03 → 04 → 05 → 06 → 07 → **08 (new reserved)**
      → 09 → 10 → follow-ons) unchanged except for the inserted
      08 item.
- [x] `## Dependency Graph` ASCII edges unchanged; only the
      sibling note is added beneath the code block.
- [x] `## Program Checklist` section unchanged.
- [x] `## Notes` section unchanged.
- [x] No section heading renamed, reordered, or removed.
- [x] No existing list item reworded outside the six edits.

### Content preservation

- [x] Issue 05's explanation that `set_geolocation` shipped
      through the scope amendment remains intact.
- [x] Issue 09's no-framework-owned-secret-backend posture
      remains intact.
- [x] Issue 10's contract-only scope and non-activation
      language remain intact.
- [x] Follow-on separation from parent contract issues remains
      intact.
- [x] Issue 05's proving-pack path
      (`.claude/browser-packs/local-business-competitor-search/`)
      reference remains intact.

### Numbered-issue internals

- [x] No numbered issue `plan.md` or other files modified.
- [x] No numbered issue root renamed or advanced in state.

### Follow-on handling

- [x] No follow-on placeholder promoted to a numbered issue.
- [x] `set_geolocation` remains documented as shipped-in-05 and
      audit-under-07; no new canonical-op nominations
      introduced.
- [x] Secret-store activation default-fold into auth activation
      remains the recorded disposition; not split into its own
      numbered issue.

## Rollout Notes

- **Band 0 is low-risk.** One markdown file, six small edits,
  no code or runtime surface touched.
- **Next scheduled workflow action after Band 0 merges to
  main:** `/merge-issue` on `D-merge-05-pack-promotion`, run
  from the main checkout (not this worktree).
- **Subsequent Band 1 action:** `/merge-issue` on
  `D-merge-10-design-request-interception`, also from main.
- **Band 2 follows Band 1:** `/check-issue` on
  `C-ready-03-default-browser-capability`, then on
  `C-ready-09-design-auth-surface`. Merge each only if result
  is `D-merge`; repair via `C-fix` otherwise.
- **Band 3 follows Band 2 with partial ordering:** start
  `/consult-issue` on 07 first (recording `set_geolocation` as
  pre-shipped audit debt); allow 06 independently; open 04
  with per-checklist-item `op-surface-sensitive` /
  `op-surface-neutral` tagging, gating sensitive items on
  07 ratification.
- **Band 4 opens as parent gates fire:** after 10 merges,
  advance the two interception follow-ons; after 09 merges
  AND 07 nominates the first live credentialed op, open a
  numbered auth-activation issue (candidate slot: 11);
  default-fold secret-store activation unless implementation
  planning for the auth-activation issue finds a concrete
  separate deliverable.
- **Wording disputes during `check-issue`:** prefer wording
  that removes the most misreading ambiguity over wording
  that preserves historical phrasing.
- **Seventh-edit pressure:** if a new truth hazard surfaces
  during `check-issue`, open a separate tracker-edit issue
  rather than stretching Band 0. Band 0 ships exactly six
  edits.

## Done Means

- Exactly six named edits applied to
  `issues/00-browser-platform-tracker.md`.
- One commit in the `00-browser-platform-tracker` worktree,
  touching only that file, message naming the six edits.
- Freshness check (Step 0) passed before edits began.
- Text-search verification suite (Step 9) passes with all
  expected counts.
- Markdown rendering visual pass (Step 10) confirms section
  shape preserved.
- Plan-handoff verification (Step 11) confirms
  `merge-issue 05` is named as the next scheduled workflow
  action.
- Regression checklist (structural, content, numbered-issue
  internals, follow-on handling) passes.
- Issue root advances to `C-ready-00-browser-platform-tracker`.
- `/check-issue` returns `D-merge` (or a `C-fix` repair loop
  converges to `D-merge`).
- `/merge-issue` lands Band 0 in main.
- Only after main lands Band 0, Bands 1-4 become unblocked and
  run per the Rollout Notes sequence.

## Addendum Log

- 2026-04-24: Implementation plan seeded as placeholder by
  consult-issue create flow.
- 2026-04-24: Implementation plan synthesized by Claude after
  reading both consultant independent positions, both rebuttal
  addendums, and both user-requested rebuttal-of-rebuttal
  addendums. Synthesis adopts Claude's concrete six-edit
  execution structure with explicit target locations and
  proposed wording, Codex's text-search verification suite and
  freshness-check elevation to Step 0, the merged
  structural-plus-content preservation list, Codex's
  commit-message-as-template contract (not normative
  verbatim), and the withdrawal of "drop Edit 6" as an
  acceptable fallback per Codex's evidence that planning
  acceptance criteria include issue 08 reservation. No
  remaining decision fork. Implementation ready for user
  approval to advance `I-synth` → `I-ready`.
- 2026-04-24: Codex review addendum authored by Codex; checker
  LLM recorded as Codex session (exact model label not exposed).
  Contract review found no required fixes and advanced the issue
  state to `D-merge-00-browser-platform-tracker`.
- 2026-04-24: Claude independent check-issue pass by Claude Opus
  4.7 (1M context). Verified all six edits against the synthesized
  plan; text-search suite (Step 9) passes; structural + content
  preservation checks intact; numbered-issue internals not
  modified; no follow-on promotions. Verdict concurs with Codex's
  prior review: clean, merge-ready, state remains
  `D-merge-00-browser-platform-tracker`. One INFO-level
  observation recorded about git hunk-count coalescing (5 hunks
  for 6 edits due to file-adjacent edits); not a content defect.
