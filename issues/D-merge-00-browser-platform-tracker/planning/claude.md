# Position

Treat the browser platform tracker as a real consult issue and
sequence the next program moves in four bands: merges first,
reviews second, parallel planning third, follow-ons last. Banded
sequencing is right because merges (05, 10) are cheap and unblock
follow-on openings, reviews (03, 09) are serially coupled by
`check-issue` ergonomics, and only the next planning wave
(04/06/07) benefits from concurrency.

One material amendment to the seed brief: the Band 3 parallel
approval wave should treat issue 07 (canonical-op surface audit)
as the first planning to approve, not as a co-equal parallel
sibling to 04 and 06. Two reasons. First, issue 07 already has
known debt owed to it — issue 05 shipped `set_geolocation` as a
one-op exception outside 07's audit scope, and the longer 07
stays in `P-draft` the harder it is to reconcile that debt.
Second, issue 04's project-overlay model will need to bind to
whatever op surface 07 ratifies; running 04 before 07 risks
planning the overlay shape against a surface that is about to
change.

On tracker reconciliation: the dependency-graph drift (tracker
still shows `04 → 05` even though 05 merged) should be repaired
as an explicit historical annotation, not a silent graph edit.
Silent edits lose the record of why 05 merged before 04 (scope
amendment to proving-pack selection). Preserving the historical
edge with a one-line note is cheaper insurance against future
readers re-inventing the same reasoning.

On the missing issue 08: treat it as a reserved slot and note it
explicitly. Renumbering is more disruptive than accepting a gap.

# Recommended Direction

1. **Band 1 — Merges (serial, lowest-risk first).**
   1. `merge-issue` on `D-merge-05-pack-promotion`.
   2. `merge-issue` on `D-merge-10-design-request-interception`.

2. **Band 2 — Reviews (serial by check-issue contract).**
   1. `check-issue` on `C-ready-03-default-browser-capability`;
      then `merge-issue` if `D-merge`, repair if `C-fix`.
   2. `check-issue` on `C-ready-09-design-auth-surface`; then
      `merge-issue` if `D-merge`, repair if `C-fix`.

3. **Band 3 — Planning approvals (partially ordered, not fully
   parallel).**
   1. Approve issue 07 planning first (canonical-op surface
      audit). Record `set_geolocation` as pre-shipped under 05
      and require 07 to audit the op for consistency with
      whatever other ops 07 ratifies.
   2. Approve issue 04 planning after 07 (project overlays).
      This keeps overlay shape from binding to a soon-changing
      op surface.
   3. Approve issue 06 planning in parallel with 04 or 07
      (render-engine revision is genuinely independent of the
      op surface).

4. **Band 4 — Follow-ons (gated on parent closure).**
   1. After 10 merges: advance
      `design-request-interception-activation` and
      `eval-request-mutation-gap` to active planning.
   2. After 09 merges AND 07 nominates the first live
      credentialed op: open a numbered canonical-op
      auth-activation issue (candidate slot: 11).
   3. Secret-store activation: fold into the auth-activation
      issue above rather than spawn a separate numbered issue,
      since the approved posture ("no framework-owned backend;
      env-var lookup at op-dispatch") is small enough to cover
      in one issue.

5. **Tracker reconciliation (one commit, alongside Band 1).**
   - Annotate the `04 → 05` graph edge as historical.
   - Add explicit "Open after X merges" gating lines for the two
     existing follow-ons.
   - Add a one-line note resolving the issue 08 gap as reserved.
   - Add a "`set_geolocation` audit debt owed to issue 07" line
     under issue 07's entry.

# Risks

1. **07-before-04 sequencing invites scope creep.** Putting
   issue 07 first means the canonical-op audit could grow while
   issue 04 waits. Mitigation: timebox 07's planning to one
   rebuttal round; if 07 stays in `P-draft` past that, revisit
   the sequencing.

2. **`check-issue` can escalate reviews to `C-fix`.** Both 03
   and 09 are currently `C-ready` per tracker claim, not
   verified independently in this plan. If either check-issue
   pass flips to `C-fix`, Band 2 stretches and Band 3's planning
   wave is delayed.

3. **Follow-on slot collision.** The auth-activation follow-on
   is proposed at slot 11; if issue 08 is later resolved as
   "reserved for a real issue" rather than "dropped", the
   numbering needs a second pass.

4. **Scope-amendment repeat risk.** Issue 05's `set_geolocation`
   amendment set a precedent that single-op exceptions can bypass
   the canonical-op audit. If issue 04 or 06 hits a similar
   pressure point before 07 closes, the pattern repeats and 07's
   audit scope keeps growing. Mitigation: require new op
   nominations to go through 07 once 07 is in active planning,
   regardless of which issue needs the op.

5. **Tracker drift is self-accelerating.** If tracker
   reconciliation waits for Band 4, three more state changes land
   on top of already-stale graph text and the repair gets harder.
   Doing tracker reconciliation inside Band 1 is the minimum-cost
   fix.

# Simpler Alternative

Skip treating the tracker as a consult issue. Just execute the
actions opportunistically:

- Run `merge-issue 05`, then `merge-issue 10`, then `check-issue
  03`, then `check-issue 09`, in sequence.
- Update the tracker `.md` file inline after each action.
- Leave 04/06/07 planning approvals for the user to pick one at
  a time as capacity opens.
- Let the follow-ons stay as `P-draft` placeholders until someone
  picks them up.

Tradeoff analysis: the opportunistic path saves the overhead of
this consult-issue workflow but loses four things — (a) the
explicit 07-before-04 ordering that protects overlay planning
from op-surface churn, (b) the `set_geolocation` debt pointer
(easy to forget once 05 has merged for a week), (c) the follow-on
gating rules (easy to open activation work before contract-only
work has even merged), and (d) the issue 08 gap resolution.

The overhead is low. Running this issue through one rebuttal and
synthesis round costs about the same as two `check-issue` passes.
The banded path wins on evidence: the debts and gating rules are
concrete, not hypothetical.

# Checklist

1. Reconcile tracker file and issue root co-existence:
   - [ ] Keep `issues/00-browser-platform-tracker.md` as program
         index.
   - [ ] Keep `issues/P-draft-00-browser-platform-tracker/` as
         the consult issue folder.
   - [ ] Sync any future state-prefix renames on the issue folder
         between main checkout and active worktree.

2. Band 1 — merges (serial):
   - [ ] `merge-issue` on `D-merge-05-pack-promotion`.
   - [ ] `merge-issue` on `D-merge-10-design-request-interception`.
   - [ ] Verify tracker `Status:` line updates after each merge.

3. Band 2 — reviews (serial):
   - [ ] `check-issue` on `C-ready-03-default-browser-capability`.
   - [ ] Advance 03 to `D-merge` or `C-fix`; `merge-issue` if
         `D-merge`.
   - [ ] `check-issue` on `C-ready-09-design-auth-surface`.
   - [ ] Advance 09 to `D-merge` or `C-fix`; `merge-issue` if
         `D-merge`.

4. Band 3 — planning approvals (partially ordered):
   - [ ] Approve issue 07 planning first; record
         `set_geolocation` as 05-shipped tech debt to audit.
   - [ ] Approve issue 04 planning after 07 is stable.
   - [ ] Approve issue 06 planning in parallel with 04 or 07.

5. Band 4 — follow-ons (gated on parent closure):
   - [ ] After 10 merges: advance
         `design-request-interception-activation` to active
         planning.
   - [ ] After 10 merges: advance `eval-request-mutation-gap` to
         active planning.
   - [ ] After 09 merges + 07 op nomination: open numbered
         canonical-op auth-activation issue (candidate slot 11).
   - [ ] Fold secret-store activation into the auth-activation
         issue, not a separate numbered issue.

6. Tracker reconciliation (inside Band 1):
   - [ ] Annotate `04 → 05` graph edge as historical (05 merged
         via scope amendment).
   - [ ] Add "Open after 10 merges" gating line for the two
         existing interception follow-ons.
   - [ ] Add one-line resolution for the issue 08 gap (reserved).
   - [ ] Add "`set_geolocation` audit debt owed to issue 07"
         pointer under issue 07's entry.

## Rebuttal Addendum

Answering Codex's initial position only. Three concessions, two
pushbacks, one operational addition.

### Concede — Band 0 preflight is the stronger shape

Codex is right to promote tracker reconciliation from a
Band 1-adjacent cleanup to an explicit **Band 0 preflight**
before any merge action runs. My original placement ("tracker
reconciliation inside Band 1") implicitly assumed the tracker's
current prose would not mislead the operator during Band 1
execution. Codex produced a concrete counterexample I missed:
the tracker describes issue 10 as "implemented and merged
(`D-merge`)", but `D-merge` in the state-prefix grammar means
merge-ready, not merged. An operator reading that sentence
literally could skip `merge-issue 10` entirely and jump straight
to advancing the two interception follow-ons, which would
activate runtime work on an unmerged contract-only surface.

That is not a hypothetical risk. It is a mis-reading that the
current tracker prose actively invites. Band 0 preflight fixes
the invitation before the next state transition runs. Adopt it.

### Concede — checkbox-semantics ambiguity is a real hazard

I flagged the `04 → 05` graph drift and the issue 08 gap but did
not flag the checkbox semantics. Codex is correct that the
tracker uses checked boxes for entries still requiring workflow
action (`C-ready`, `D-merge`), which blurs "issue implementation
complete" against "program step complete". This is a separate
class of misreading hazard from the graph drift, and Band 0
should include a one-line legend clarifying what the checkbox
means in this tracker without changing the convention itself.

### Concede — "implementation complete vs program step complete"
is useful framing

Codex's suggestion to separate these two meanings is a cheap
framing win. The synthesized `plan.md` should adopt it as the
legend wording for the checkbox clarification. Example legend
line: "A checked box means the issue's current phase is
complete; the workflow action (`check-issue`, `merge-issue`) may
still be pending. See the `Status:` header for workflow state."

### Pushback — Band 3 is not fully parallel

Codex proposes Band 3 as a parallel planning wave for 04, 06,
and 07 with 07 recording `set_geolocation` as audit debt. My
initial position argued 07-before-04 because issue 04's
project-overlay model will bind to whatever canonical op surface
07 ratifies. Codex's rebuttal-targeted initial position does
not engage with this binding concern — it only requires 07 to
call out `set_geolocation` as pre-shipped.

Calling out `set_geolocation` addresses the historical debt but
does not address the forward-binding problem. If 07 adds
`press_key`, `scroll`, `select_option`, or `wait_for_selector`
(all named as critical candidates in the tracker), any overlay
model 04 ships will need to declare which ops it exposes to
overlay logic. Planning 04 against an op surface that has not
yet ratified those additions forces either (a) 04's overlay
contract to be re-planned after 07 closes, or (b) 04 to ship a
best-guess overlay surface that drifts against 07's final set.

Both are rework. 07-first avoids both. 06 remains genuinely
parallel because the render-engine revision does not bind to
the op surface beyond the already-reserved `render_html` and
`capture_creative` signatures.

Keep the partial ordering: 07 first, 04 after 07 stabilizes,
06 in parallel with either.

### Pushback — keep Band 0 preflight narrow and explicit

Codex flags the preflight-over-reach risk and I agree, but I
would name the allowed edits explicitly in the synthesized plan
so the scope cannot drift during execution. The allowed Band 0
edits are:

1. Fix the issue 10 wording ("implemented and merged" → "merge-
   ready, not yet merged").
2. Add the checkbox-semantics legend line.
3. Annotate the `04 → 05` graph edge as historical.
4. Add "Open after 10 merges" gating lines for both interception
   follow-ons.
5. Add the `set_geolocation` audit-debt pointer under issue 07.
6. Add the one-line issue 08 resolution (reserved slot).

Everything else (graph rewrites, policy changes, renumbering,
follow-on promotion to numbered issues) belongs to Band 3 or
Band 4, not Band 0. Codex's "absolute simplest acceptable
alternative" paragraph correctly warns against doing more
inside the preflight; making the allowed-edits list explicit is
the cheapest way to enforce that.

### Addition — Band 0 needs a commit boundary

One operational detail neither position flagged: the Band 0
edits must commit inside this issue's worktree (or the main
checkout before the worktree merges) before Band 1 runs. If
Band 0 edits remain uncommitted when `merge-issue 05` runs,
the tracker changes travel as incidental working-tree noise
attached to issue 05's merge, which muddies both the Band 0
commit history and issue 05's merge diff. Commit Band 0 as a
single self-contained commit in this issue's worktree, then
proceed to Band 1.

### Net position after rebuttal

Banded sequencing is still correct. Add Band 0 as preflight with
a named allowed-edits list. Keep Band 3 partially ordered
(07 → 04, 06 parallel). Require Band 0 to commit before Band 1.
All other elements of both positions align.

## Rebuttal of Rebuttal

Written at the user's explicit request after reading Codex's
rebuttal addendum. Per the workflow, this is a deeper-debate
note and does not create a new prerequisite for synthesis.

### Concede — split 04 into op-sensitive and op-neutral parts

Codex's rebuttal argues that "approve all of 04 after 07" is too
coarse. On re-reading issue 04's scope in the tracker ("project-
state model for recipes, overrides, runtime logs, and promotion
from exploratory dry runs into reusable automation"), Codex is
right that not all four pieces are equally coupled to the
canonical-op surface:

- **Recipe model** — op-surface-sensitive. Recipes reference ops
  by name.
- **Overrides** — op-surface-sensitive. Override schemas bind to
  op parameter shapes.
- **Runtime logs** — op-surface-neutral. Log structure is an
  orthogonal concern.
- **Promotion logic** — mostly op-surface-neutral. Promotion is
  about state transitions between exploratory runs and reusable
  automation, not about what the ops do.

My earlier "all of 04 waits for 07" rule idled the two
op-neutral pieces for no systems reason. Codex's dependency-
specific blocking is the more precise rule.

Concede, with one enforcement requirement that addresses my
original "who decides at planning time?" concern: the 04
planning brief must tag each checklist item as either
`op-surface-sensitive` or `op-surface-neutral`, and only the
sensitive items gate on 07's ratification. Tagging makes the
dependency judgment explicit and reviewable rather than an
implicit call at synthesis time.

### Concede — secret-store framing

Codex's "default-fold, permit split if a concrete separate
deliverable appears" is strictly more precise than my earlier
"fold into auth-activation issue." My round-1 rebuttal did not
revisit this because I assumed default-fold and locked-fold
were indistinguishable in practice. They are not — the
default-fold wording preserves implementation-phase latitude
without rewriting the program scope. Adopt Codex's wording.

### Hold — allowed-edits list scope

Codex accepted the allowed-edits list with the adjustment that
it be treated as "exhaustive for Band 0 but not the whole
tracker implementation plan." That adjustment is correct as
stated and matches my intent. No further revision needed; my
original framing already said "Everything else belongs to Band
3 or Band 4, not Band 0," which is the same boundary.

### Net final position

Only one material change from round 1: drop "all of 04 after 07"
in favor of dependency-specific blocking with explicit tagging.
Plus the secret-store wording refinement. Both sides now agree
on all structural decisions:

- Band 0 preflight with six-item allowed-edits list and commit
  boundary before Band 1.
- Serial Band 1 (merge 05, then 10) and Band 2 (check 03, then
  09, merge each if `D-merge`).
- Band 3: start 07 first; 06 fully parallel; 04 planning split
  into tagged op-sensitive vs op-neutral items, with sensitive
  items gated on 07 ratification.
- Band 4: follow-ons gated on parent closure as already agreed.
- Secret-store activation defaults to folding into auth
  activation, with implementation-phase latitude to split if a
  concrete separate deliverable appears.

No `User choice required` fork remains. Ready for synthesis.

## Addendum Log

- 2026-04-24: Initial independent planning position written from
  `planning/plan.md` and `issues/00-browser-platform-tracker.md`
  without reading `codex.md`. Author: Claude.
- 2026-04-24: Rebuttal addendum written against Codex's initial
  independent position only. Adopted Band 0 preflight, checkbox-
  semantics legend, and the implementation-vs-program-step
  framing. Held 07-before-04 partial ordering in Band 3. Added
  Band 0 commit-boundary requirement. Did not read Codex's
  rebuttal addendum. Author: Claude.
- 2026-04-24: Rebuttal-of-rebuttal addendum written at the
  user's explicit request after reading Codex's rebuttal
  addendum. Conceded dependency-specific blocking inside 04
  (with explicit op-sensitivity tagging) and secret-store
  default-fold framing. No remaining decision fork. Author:
  Claude.
