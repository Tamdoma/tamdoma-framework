# Position

This implementation phase delivers Band 0 only: six targeted
edits to `issues/00-browser-platform-tracker.md`, applied in one
self-contained commit inside this worktree. Bands 1-4 are the
schedule this issue publishes for subsequent workflow actions;
they are out of scope for the execution here.

That framing matters because a looser reading could pull merge
and review execution into this issue's implementation phase.
Planning is explicit that the next concrete implementation
deliverable is the Band 0 tracker edits plus a clean commit
boundary, and that is the only repo change this issue should
ship. Merge of issues 05 and 10, check of 03 and 09, and all
Band 3/4 planning belong to their own issue cycles run from
main after this issue merges.

The execution contract has three correctness hinges:

1. **One file, six edits, one commit.** The commit may touch no
   other path. Each of the six edits maps 1:1 to a synthesized
   planning-checklist bullet. No "while I'm here" cleanup.
2. **Preserve tracker shape.** The tracker's existing section
   structure (`## Program Intent`, `## Execution Order`,
   `## Dependency Graph` ASCII block, `## Program Checklist`,
   `## Notes`) survives unchanged except where a named edit
   requires an insertion. No reordering, no heading rename, no
   bullet restyle.
3. **Verifiable by re-read.** The deliverable is "the tracker
   no longer contains state-prefix contradictions or missing
   gates." Verification is a human re-read against a small
   acceptance list, not a code-level unit test.

# Recommended Direction

## Ordered execution structure

Target file: `issues/00-browser-platform-tracker.md` (no other
file touched by Band 0).

Apply the six edits below in listed order. Ordering does not
change the final file content, but listed order keeps the diff
reviewable top-to-bottom.

### Edit 1 — Issue 10 state-prefix contradiction fix

Location: the long "Status:" paragraph near the top of the
tracker (currently on the line reading `issue 10 (request-
interception trust contract) is implemented and merged
(`D-merge`) with contract-only scope`).

Change: rewrite the clause to remove the "implemented and
merged" reading. Proposed wording:

```
issue 10 (request-interception trust contract) is
implementation-complete and `D-merge` (merge-ready; not yet
merged) with contract-only scope
```

Why this wording: it uses the exact state-prefix term (`D-merge`)
alongside a plain-English gloss ("merge-ready; not yet merged")
so a reader cannot plausibly interpret `D-merge` as "already
merged." Keeps the "contract-only scope" qualifier intact.

### Edit 2 — Checkbox-semantics legend

Location: immediately under the `## Execution Order` heading,
before the first list item.

Insert one paragraph:

```
Legend: a checked box below means the issue's current phase is
complete; the workflow action (`check-issue`, `merge-issue`) may
still be pending. See each entry's state prefix and the top
`Status:` paragraph for workflow state.
```

Why placed here: the ambiguity is specifically about the
Execution Order checkboxes. Putting the legend inline scopes it
to the list it governs.

### Edit 3 — `04 -> 05` historical edge annotation

Location: immediately under the `## Dependency Graph` code
block, as a plain-text note line.

Insert:

```
Note: the `04 -> 05` edge is historical. Issue 05 advanced
first via a scope amendment (proving-pack rename and
`set_geolocation` canonical-op addition) before issue 04's
project-overlay planning finalized. The edge is retained for
traceability, not as an active blocker.
```

Why a note rather than an inline comment inside the code block:
markdown code blocks render verbatim; inline prose comments
inside an ASCII graph would clutter the diagram and risk
confusing readers who parse the graph as data. A sibling note
preserves the graph intact and explains the exception.

### Edit 4 — Follow-on gating lines

Location: the two follow-on list entries in `## Execution Order`
(`follow-on P-draft-design-request-interception-activation` and
`follow-on P-draft-eval-request-mutation-gap`). Each currently
has a short prose description; append one sentence to each.

For `design-request-interception-activation`, append:

```
Open only after issue 10 merges.
```

For `eval-request-mutation-gap`, append:

```
Open only after issue 10 merges.
```

Why append rather than insert above: the existing prose
describes the follow-on scope; the gating sentence belongs at
the end as a workflow condition, not at the top as a scope
statement.

### Edit 5 — `set_geolocation` audit-debt pointer

Location: inside the issue 07 entry in `## Execution Order`.

Append one sentence at the end of issue 07's prose block:

```
Carries audit debt for the `set_geolocation` canonical op,
which shipped under issue 05 via scope amendment and must be
reconciled with issue 07's final op surface rather than treated
as a fresh nomination.
```

Why "audit debt" wording: matches the planning synthesis
vocabulary exactly; makes clear the op is shipped behavior, not
an open issue-07 candidate.

### Edit 6 — Issue 08 reserved-slot note

Location: between the issue 07 entry and the issue 09 entry in
`## Execution Order`.

Insert one list item (no checkbox, since "reserved" is not a
workflow state):

```
- 08 reserved slot. Not open for work; intentionally reserved
  for future browser-core issues so existing issue numbers do
  not shift.
```

Why no checkbox: the legend in Edit 2 says a checkbox means a
phase is complete. A reserved slot has no phase. A plain bullet
keeps the list readable without implying state.

## Commit

One commit in this worktree containing only the six edits above
to `issues/00-browser-platform-tracker.md`.

Proposed commit message:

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

## Verification (post-commit, pre-check)

1. `git diff HEAD~1 -- issues/00-browser-platform-tracker.md`
   shows six clearly-grouped hunks, all additions or targeted
   replacements, no unrelated changes.
2. `git status` shows the worktree clean except for the one
   commit.
3. Re-read the tracker top-to-bottom. Confirm:
   - The Status paragraph no longer says issue 10 is "merged".
   - `## Execution Order` has the legend paragraph at the top.
   - `## Dependency Graph` has the historical-edge note directly
     beneath the code block.
   - Both request-interception follow-on entries end with "Open
     only after issue 10 merges."
   - Issue 07's entry records `set_geolocation` as audit debt.
   - A reserved-slot note for 08 sits between 07 and 09.
4. Markdown rendering check (visual): open the tracker in a
   markdown previewer or VS Code. Confirm the Dependency Graph
   code block still renders as a code block, the Execution
   Order list still renders as a checklist with the legend
   paragraph directly underneath the heading, and the new items
   (Edits 4, 5, 6) do not break list indentation.

## Review phase handoff

After commit:

- Advance the issue root from `I-draft` → `I-synth` only after
  Codex's implementation position and both rebuttals are in.
- After implementation synthesis, advance to `I-ready`.
- Run execution (the six edits above).
- Advance to `C-ready`; run `/check-issue` against this folder.
- On `D-merge`, run `/merge-issue` to land the Band 0 commit in
  main.

## Scheduled follow-on work (OUT of scope for this commit)

The following actions are documented here for operator handoff,
not executed by this implementation:

- Band 1: `/merge-issue` on 05 then 10 (run from main after this
  issue merges).
- Band 2: `/check-issue` on 03 then 09; merge only if `D-merge`.
- Band 3: `/consult-issue` on 07 first, 06 in parallel, 04 with
  op-sensitivity tagging per the planning synthesis.
- Band 4: open gated follow-ons as their parent gates fire.

# Risks

1. **Scope creep inside Band 0.** The six-edit list is the full
   execution contract. Any drift ("while I'm here I'll also
   clean up phrasing in issue 05's entry") pollutes the commit
   and breaks the planning boundary. Mitigation: the commit
   message lists six named edits; any edit outside the six is a
   protocol violation and should be caught in `check-issue`.

2. **Wording litigation.** The six edits each carry a specific
   proposed wording. Codex's implementation position may
   propose different wording. If the wording debate is long,
   implementation synthesis risks becoming a prose workshop.
   Mitigation: treat the wording proposals as defaults;
   synthesis can tune phrasing but should not expand scope.

3. **Graph annotation placement.** Edit 3 proposes a note
   beneath the Dependency Graph code block rather than an
   inline comment inside it. If a tracker consumer (a future
   automated skill, a lint hook, etc.) parses the graph as
   structured data, the code-block shape must remain pristine.
   Placing the annotation outside the block is the safer
   choice; if Codex proposes an inline comment, this risk
   should be re-weighed.

4. **Reserved-slot bullet without a checkbox.** Edit 6's bullet
   deviates from the existing checklist style. The legend in
   Edit 2 justifies the deviation explicitly. If a markdown
   linter enforces uniform list-item shape, the deviation may
   trip a warning. Mitigation: accept the warning; the
   semantic correctness (a reserved slot has no state) wins
   over formatting uniformity.

5. **Merge-to-main timing vs downstream workflow actions.**
   Band 1's `merge-issue 05` must not run until this issue's
   Band 0 commit has merged to main. Otherwise `merge-issue`
   runs against a tracker that still contains the
   contradictions Band 0 exists to remove, and the tracker
   update that 05's merge performs will layer on top of stale
   state. Mitigation: the published schedule explicitly orders
   "Band 0 merges, THEN Band 1 starts"; the `check-issue` pass
   for this issue should verify that ordering is reflected in
   the issue's Done Means.

6. **Worktree cleanup after merge.** When this issue merges,
   the `00-browser-platform-tracker` worktree branch typically
   gets cleaned up. Confirm with `merge-issue` conventions so
   the follow-on Band 1 operator isn't left in a stale
   worktree.

7. **Tracker file format may be parsed by other skills.** The
   tracker is markdown, but other skills (`explain-issue`,
   `check-issue`, `merge-issue`) may read it. Edits 4, 5, 6 add
   list items or append prose; none change the section-heading
   grammar. If a downstream skill silently depends on the
   follow-on entries having no gating sentence, Edit 4 could
   break it. Mitigation: none needed unless a downstream skill
   surfaces an error in the `check-issue` pass; this is
   low-probability.

# Simpler Alternative

**Bundle Band 0 into the `merge-issue 05` prep step.** Skip the
separate commit boundary; apply the six edits as part of
preparing issue 05's merge, so Band 1 starts immediately.

Tradeoff: this was already rejected in the planning synthesis
because it bundles tracker truth repair into issue 05's merge
diff, exactly the commit-boundary problem Band 0 exists to
prevent. Not recommended.

**Split Band 0 into six commits.** Each edit a separate commit,
each with its own verification.

Tradeoff: six commits for six small, related edits adds history
noise without reducing risk. A single well-structured commit
with a message naming the six edits is equally auditable and
easier to revert as a unit. Not recommended.

**Genuinely simpler alternative that is acceptable:** drop
Edit 6 (issue 08 reserved note) from this commit and defer it
to a future tracker update. Edit 6 has the lowest execution
value of the six (issue 08's absence is not a misreading
hazard, unlike Edits 1-5). Keeping only Edits 1-5 shrinks
Band 0 to five edits without sacrificing any gating or
state-prefix repair.

I do not recommend deferring Edit 6 because the marginal cost
of adding it to this commit is near zero, and having issue 08
explicitly resolved reduces future "is 08 dropped or reserved?"
questions. But it is a defensible simplification if scope
pressure appears.

# Checklist

## Pre-execution (before implementation execution starts)

- [ ] Implementation synthesis approved.
- [ ] Issue root advanced to `I-ready-00-browser-platform-tracker`.
- [ ] Confirm working directory is the `00-browser-platform-
      tracker` worktree, not the main checkout.
- [ ] Confirm the tracker file at `issues/00-browser-platform-
      tracker.md` is unchanged since planning synthesis (no
      concurrent edits from another worktree).

## Execution (Band 0)

- [ ] Apply Edit 1 (issue 10 wording fix in Status paragraph).
- [ ] Apply Edit 2 (checkbox legend under Execution Order).
- [ ] Apply Edit 3 (historical-edge note under Dependency Graph).
- [ ] Apply Edit 4a (gating sentence on
      `design-request-interception-activation`).
- [ ] Apply Edit 4b (gating sentence on
      `eval-request-mutation-gap`).
- [ ] Apply Edit 5 (`set_geolocation` audit-debt pointer under
      issue 07).
- [ ] Apply Edit 6 (reserved-slot note for issue 08).
- [ ] Stage only `issues/00-browser-platform-tracker.md`.
- [ ] Commit with the proposed message naming the six edits.
- [ ] Verify `git diff HEAD~1 -- issues/00-browser-platform-
      tracker.md` shows six clean hunks.
- [ ] Verify `git status` is clean except for the one commit.

## Post-execution verification

- [ ] Re-read the tracker. Confirm:
  - [ ] Status paragraph no longer contains "implemented and
        merged" for issue 10.
  - [ ] Execution Order heading is followed by the legend
        paragraph.
  - [ ] Dependency Graph code block is followed by the
        historical-edge note.
  - [ ] Both request-interception follow-ons end with "Open only
        after issue 10 merges."
  - [ ] Issue 07 entry contains the `set_geolocation` audit-debt
        sentence.
  - [ ] Reserved-slot note for issue 08 sits between 07 and 09.
- [ ] Markdown rendering visual check: Dependency Graph still
      renders as a code block; list indentation unchanged.
- [ ] No other file touched in the diff.
- [ ] No section heading renamed, reordered, or removed.
- [ ] No existing list item reworded outside the six edits.

## Preservation constraints (must not regress)

- [ ] The `Program Intent` section content is unchanged.
- [ ] The `Execution Order` item ordering (01 → 02 → 03 → 04 →
      05 → 06 → 07 → 08(new reserved) → 09 → 10 → follow-ons)
      is unchanged except for the inserted 08 item.
- [ ] The Dependency Graph ASCII edges are unchanged; only a
      sibling note is added.
- [ ] The Program Checklist section is unchanged.
- [ ] The Notes section is unchanged.

## Handoff to review phase

- [ ] Advance issue root to `C-ready-00-browser-platform-
      tracker` after the commit.
- [ ] Run `/check-issue` against this issue folder.
- [ ] On `D-merge`, run `/merge-issue` to land Band 0 into main.
- [ ] After merge, confirm the tracker in main contains the six
      edits.

## Scheduled downstream work (NOT part of this issue)

- [ ] Band 1 merges (05 then 10) run from main after Band 0
      lands.
- [ ] Band 2 reviews (03 then 09) run from main serially; merge
      only on `D-merge` result.
- [ ] Band 3 planning approvals (07 first, 06 parallel, 04 with
      op-sensitivity tagging) run as separate `/consult-issue`
      cycles in their own worktrees.
- [ ] Band 4 follow-ons open only after their parent gates fire;
      secret-store activation defaults to folding into auth
      activation.

## Rollout notes

- Band 0 is low-risk: one markdown file, six small edits, no
  code or runtime surface touched.
- If a wording dispute emerges during implementation synthesis,
  prefer the wording that removes the most misreading ambiguity
  over the wording that preserves historical phrasing.
- If Codex's implementation position proposes a seventh edit,
  treat it as scope expansion and push it into a separate
  tracker-edit issue rather than stretching Band 0.

## Rebuttal Addendum

Answering Codex's initial implementation position only. High
agreement; three concessions, two holds, one merger of
complementary lists.

### Concede — text-search verification beats human re-read

My position uses "re-read the tracker top-to-bottom" as the
primary verification. Codex proposes specific text searches:

- Search for `implemented and merged (` and confirm the issue
  10 contradiction is gone.
- Search for issue 08 and confirm the reserved-slot note is
  present.
- Search for `set_geolocation` and confirm both shipped-under-05
  and audit-under-07 meanings appear.
- Search for `Open after issue 10 merges` or equivalent gate
  language on both interception follow-ons.

This is strictly better. Text searches are reproducible, grep-
able, and survive a tired reviewer; human re-reads are
subjective. The `check-issue` pass can mechanically confirm
each one and produce an audit trail. Adopt the text-search
verification set and keep the human re-read only as a
complementary visual pass for markdown rendering.

### Concede — rewrite `implementation/plan.md` before execution

Codex correctly calls out that `implementation/plan.md` is
still a placeholder-only seed. The implementation-phase
sequence is therefore:

1. Synthesize both consultant positions.
2. Rewrite `implementation/plan.md` around the Band 0 contract
   (inherited intent, six edits, verification, handoff).
3. Advance to `I-ready`.
4. Execute the six edits in one commit.
5. Advance to `C-ready`; run `/check-issue`.
6. On `D-merge`, run `/merge-issue`.

My position implied this sequence but did not spell it out as
an explicit precondition. Codex's framing makes the
rewrite-before-execute ordering explicit, which is the safer
contract. Adopt it.

### Concede — content-preservation constraints belong alongside
structural ones

My position lists structural preservation constraints (the
`Program Intent`, `Program Checklist`, and `Notes` sections
unchanged; `Execution Order` item ordering unchanged; Dependency
Graph ASCII edges unchanged). Codex lists content preservation
constraints:

- Preserve issue 05's explanation that `set_geolocation`
  shipped through the scope amendment.
- Preserve issue 09's no-framework-owned-secret-backend
  posture.
- Preserve issue 10's contract-only scope and non-activation
  language.
- Preserve follow-on separation from parent contract issues.

These are complementary, not competing. Structural constraints
guard section layout; content constraints guard semantic
meaning embedded in prose. The synthesized implementation plan
should carry both lists. My position missed the content-level
constraints and Codex's missed the structural ones; merging
them produces the stronger preservation contract.

### Hold — proposed wording for each edit

My position includes concrete proposed wording for all six
edits; Codex's position describes each edit as an outcome
without specifying text. Codex's flexibility has merit (final
wording can be tuned during synthesis without a second round),
but pre-drafted wording also has merit (gives the synthesizer a
concrete starting point to accept, amend, or reject).

Keep the wording proposals in my position as defaults for the
synthesis pass. Synthesis is free to adopt, tune, or replace
them; the default is evidence, not a lock. If Codex's position
had proposed alternative wording, this would be a fork; because
Codex left wording open, the rebuttal round can simply note
that my proposals are the starting text unless synthesis
prefers otherwise.

### Hold — "drop Edit 6" as acceptable simpler alternative

Codex's Simpler Alternative is "edit the tracker immediately
from the planning checklist and skip implementation-phase
synthesis" — which Codex does not recommend. That is the same
alternative my position rejected (bundle into merge prep) plus
the "skip synthesis" variant.

My position also offers a distinct simpler alternative:
**drop Edit 6 (issue 08 reserved note)** under scope pressure.
Edit 6 has the lowest misreading-hazard cost of the six, and
deferring it leaves the most impactful five in Band 0. Codex
does not address this option.

Hold the "drop Edit 6" alternative as a defensible fallback.
It is not the recommendation, but synthesis should preserve it
in the record so future scope-pressure decisions have a named
option to reach for.

### Addition — verify handoff text, not just tracker text

Codex's verification list includes one plan-level check
("Confirm the next workflow handoff remains `merge-issue` on
`D-merge-05-pack-promotion`"). This checks the implementation
plan's handoff section, not the tracker's content. My position
focused verification entirely on the tracker file.

Both checks matter: the tracker must be truthful AND the
implementation plan must name the correct next workflow
action. Merge these into one verification block that covers
both surfaces — the tracker file and the handoff notes in
`implementation/plan.md` — so the check-issue pass doesn't
miss the plan-side verification.

### Net position after rebuttal

Scope and execution approach are already aligned. Three
refinements from Codex improve my position:

- Text-search verification set.
- Explicit "rewrite plan.md before execution" step order.
- Content-preservation constraints merged with structural ones.

Two elements of my position carry forward:

- Proposed wording drafts as synthesis starting points.
- "Drop Edit 6" as an acceptable scope-pressure fallback.

One addition applies to both positions:

- Verification covers both tracker edits and the plan's
  handoff text.

No `User choice required` fork remains. Implementation
synthesis can combine both positions cleanly.

## Rebuttal of Rebuttal

Written at the user's explicit request after reading Codex's
rebuttal addendum. Per the workflow, this is a deeper-debate
note and does not create a new prerequisite for synthesis.

### Concede — commit message is a suggested template, not a
required verbatim

Codex's rebuttal narrows the commit contract from "one commit
using this specific multi-line message" to "one commit that
touches only the tracker and names the six edits, in any
phrasing." That is the correct scope. Making the exact 17-line
message body normative would give `check-issue` a review
surface (message wording) that adds no tracker-correctness
value, and would force the executor to reproduce a specific
paragraph rather than write a natural commit message.

Downgrade my proposed commit message from normative to
template. The execution contract is:

- Exactly one commit.
- Touches only `issues/00-browser-platform-tracker.md`.
- Message names all six edits (any phrasing).

My drafted message remains in the execution brief as suggested
wording, not as a required literal.

### Concede — withdraw "drop Edit 6" as an acceptable fallback

Codex is right that my "drop Edit 6" simpler alternative
would create a mismatch between the approved planning scope
and the implementation execution. Checking the synthesized
`planning/plan.md`:

- Band 0 detailed checklist: "Add a one-line note that issue
  08 is a reserved slot."
- Acceptance Criteria: "Issue 08 is explicitly reserved."

Both are part of the approved Band 0 contract, not just
decorative. Deferring Edit 6 would violate the approved
acceptance criteria, which cannot be done inside the
implementation phase without explicit user re-approval of a
narrower planning scope.

Withdraw "drop Edit 6" from the Simpler Alternative section.
The legitimate simpler alternatives are now limited to
already-rejected options (bundle into merge, split into six
commits, edit inline from planning). None are recommended;
none are even acceptable fallbacks. Band 0 ships with all six
edits or does not ship.

### Endorse — elevate the freshness check in the execution brief

Codex endorses my pre-execution item ("Confirm the tracker
file is unchanged since planning synthesis") and suggests it
should be visible in the execution brief rather than buried in
a pre-execution sub-section. Agree.

The execution brief's ordered execution structure should open
with the freshness check as step 0:

0. Run `git --no-pager diff -- issues/00-browser-platform-tracker.md`
   and confirm no pending edits exist. If pending edits are
   found, stop and reconcile before proceeding.

This is a three-line addition to the execution contract, and
it prevents a whole class of concurrent-edit hazards (another
worktree touching the tracker while this issue's Band 0 commit
is being prepared). Elevate it.

### Net final position

Only three material changes from round 1:

- Commit message is a suggested template, not a required
  verbatim body.
- "Drop Edit 6" is withdrawn; Band 0 ships all six edits or
  does not ship.
- Freshness check elevated to execution step 0.

Both sides now agree on every structural decision for the
implementation phase:

- Band 0 only; Bands 1-4 are downstream handoffs.
- One commit, touches only the tracker, names the six edits.
- Six edits exactly as specified by the planning synthesis.
- Text-search verification plus a visual markdown rendering
  pass, applied to both the tracker file and the plan's
  handoff section.
- Structural + content preservation constraints combined into
  one list.
- Freshness check as execution step 0.
- Rewrite `implementation/plan.md` during synthesis before
  execution.

No `User choice required` fork remains. Implementation
synthesis is unblocked.

## Addendum Log

- 2026-04-24: Initial independent implementation position
  written from `implementation/plan.md` (stub) and sibling
  `planning/plan.md` (synthesized, approved). Did not read
  `implementation/codex.md`. Author: Claude.
- 2026-04-24: Rebuttal addendum written against Codex's
  initial implementation position only. Adopted text-search
  verification set, explicit plan-rewrite sequencing, and the
  merged structural-plus-content preservation list. Held the
  pre-drafted edit wording and the "drop Edit 6" simpler
  alternative. Added a verify-the-handoff-text check that
  applies to both positions. Did not read Codex's rebuttal
  addendum. Author: Claude.
- 2026-04-24: Rebuttal-of-rebuttal addendum written at the
  user's explicit request after reading Codex's rebuttal
  addendum. Conceded commit-message-as-template and withdrew
  the "drop Edit 6" fallback as incompatible with approved
  planning acceptance criteria. Endorsed elevation of the
  freshness check to execution step 0. No remaining decision
  fork. Author: Claude.
