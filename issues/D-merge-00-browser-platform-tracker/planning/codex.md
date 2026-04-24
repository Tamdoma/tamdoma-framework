# Position

Codex agrees with the planning brief's core premise: this should be treated as a program sequencing problem, not as a normal single-issue implementation problem. The browser-platform tracker currently mixes lifecycle states, dependency statements, follow-on placeholders, and historical exceptions in one file. If the next action is chosen ad hoc, the program can appear further along than it really is while still leaving activation work and the `set_geolocation` amendment debt under-specified.

The right planning decision is a banded sequence with one explicit tracker-truth preflight. The preflight matters because `issues/00-browser-platform-tracker.md` is the shared program index, and it already contains at least one contradiction: issue 10 is described as "implemented and merged (`D-merge`)", even though `D-merge` means merge-ready, not merged. The tracker also uses checked boxes for states that are not fully closed (`C-ready`, `D-merge`), still shows the historical 04-to-05 path as if it were a simple active chain, and names follow-ons without turning every named follow-on into an issue root. Those are not implementation bugs inside issues 03, 05, 09, or 10, but they are planning hazards for this program-level issue.

My recommended shape is:

1. First, normalize the tracker language enough that the program index cannot mislead the next operator.
2. Then drain merge-ready work before review-ready work.
3. Then approve the independent planning wave for 04, 06, and 07.
4. Finally, activate or create follow-ons only after their parent closure gates are met.

This mostly preserves the planning brief's banded approach, but I would make the tracker reconciliation a required preflight rather than a trailing cleanup item. The smallest safe plan is not to rewrite issue internals; it is to make the program index tell the truth before more state transitions happen, then execute the already-known lifecycle operations in a boring serial order.

# Recommended Direction

Adopt the banded sequencing model, with a lightweight Band 0 before the current Band 1:

- **Band 0 - tracker-truth preflight.** Update `issues/00-browser-platform-tracker.md` so lifecycle labels are unambiguous before more issue state changes are executed.
- **Band 1 - close D-merge work serially.** Merge issue 05, then issue 10. This preserves the brief's next-action claim that 05 is first, closes the older proving-pack amendment, and then closes the request-interception contract so its two follow-ons can legitimately move.
- **Band 2 - check C-ready work serially.** Check issue 03, merge it if it becomes `D-merge`, then check issue 09 and merge it if it becomes `D-merge`.
- **Band 3 - advance independent planning.** Approve or finalize 04, 06, and 07 as a parallel planning wave, with 07 explicitly recording that `set_geolocation` already shipped under issue 05 and is now audit debt rather than an open nomination.
- **Band 4 - open gated follow-ons.** After issue 10 merges, create or advance the request-interception activation and `eval` request-mutation gap follow-ons. After issue 09 merges and issue 07 nominates the first credentialed canonical op, create the auth activation follow-on and decide whether the secret-store activation wording remains folded into that issue.

The planning synthesis should also require the implementation phase to separate two things that the current tracker blends together:

- **Issue implementation complete:** the issue may be `C-ready` or `D-merge`.
- **Program step complete:** the issue has been merged and no longer needs workflow action.

That distinction would remove the confusing checked boxes for entries that still require `check-issue` or `merge-issue`.

# Risks

- **Tracker mutation before merge can be overdone.** The preflight must stay narrow. It should clarify current state and gating language, not rewrite the whole tracker or invent new program policy.
- **Checked boxes may encode local meaning.** The tracker currently marks some non-merged items as checked, apparently meaning implementation or design work is complete rather than workflow closure. The plan should either preserve that convention with clearer labels or change it consistently in one small edit.
- **Issue 10 wording can unlock follow-ons too early.** If "merged (`D-merge`)" is left as-is, a future operator may start activation work before the contract-only issue is actually merged.
- **Issue 07 can drift against shipped behavior.** Because `set_geolocation` already shipped through issue 05, issue 07 must audit it as an existing exception. Treating it as a fresh candidate would risk conflicting operation conventions.
- **Follow-on identity is still uneven.** The request-interception and `eval` gaps are tracker placeholders, while auth activation and secret-store activation are prose-only. The implementation plan should decide exactly when a placeholder becomes a real issue folder, without collapsing follow-ons back into their parents.
- **Serial review is slower but safer.** Running check/merge flows one at a time may feel conservative, but these workflow tools rename issue roots and update tracker state. Serial execution is the lower-risk choice.

# Simpler Alternative

The absolute simplest acceptable alternative is to leave the tracker cleanup until after 05 and 10 merge, then run the brief's existing four bands exactly as written. That would probably work if one operator holds all context continuously.

I do not recommend it as the main plan because the tracker is the handoff artifact. A one-pass preflight that fixes contradictory state labels and follow-on gates costs little and reduces the chance that the next workflow action starts from a false premise.

# Checklist

- [ ] Keep this issue root in `P-draft` after this pass because Codex's rebuttal addendum remains pending and the peer-owned workflow still needs its matching steps.
- [ ] Preserve the planning brief's no-goals: do not rewrite issue 03/05/09/10 internals, do not reopen the relay/service removal decision, and do not collapse follow-ons into their parents.
- [ ] Add Band 0 to the synthesized planning decision:
  - [ ] Clarify issue 10 as merge-ready, not already merged.
  - [ ] Clarify whether tracker checkboxes mean "implementation complete" or "program workflow complete"; make the usage consistent.
  - [ ] Mark the 04-to-05 dependency as historical because 05 advanced through a scope amendment.
  - [ ] Add one line explaining the missing issue 08 slot as reserved, skipped, or intentionally absent.
  - [ ] Record `set_geolocation` as shipped behavior that issue 07 must audit, not as a pending issue 07 implementation item.
- [ ] Keep Band 1 serial:
  - [ ] Run `merge-issue` for `D-merge-05-pack-promotion`.
  - [ ] Run `merge-issue` for `D-merge-10-design-request-interception`.
  - [ ] Update tracker state after each merge.
- [ ] Keep Band 2 serial:
  - [ ] Run `check-issue` for `C-ready-03-default-browser-capability`.
  - [ ] Merge issue 03 only if checking marks it `D-merge`.
  - [ ] Run `check-issue` for `C-ready-09-design-auth-surface`.
  - [ ] Merge issue 09 only if checking marks it `D-merge`.
- [ ] Keep Band 3 parallel only at the planning-decision level:
  - [ ] Finalize 04 project overlays against current tracker reality, not the stale 04-blocks-05 chain.
  - [ ] Finalize 06 render-engine revision independently from the review/merge backlog.
  - [ ] Finalize 07 canonical-op audit with `set_geolocation` called out as pre-shipped amendment debt.
- [ ] Keep Band 4 gated:
  - [ ] After issue 10 merges, activate or create the request-interception runtime follow-on issue.
  - [ ] After issue 10 merges, activate or create the `eval` request-mutation gap follow-on issue.
  - [ ] After issue 09 merges and issue 07 nominates a live credentialed op, create the canonical-op auth activation issue.
  - [ ] Decide whether secret-store activation is folded into auth activation or becomes a separate numbered issue.
- [ ] Verification for the synthesized planning outcome:
  - [ ] `issues/00-browser-platform-tracker.md` has no self-contradictory lifecycle labels.
  - [ ] Every follow-on has a parent closure gate.
  - [ ] The next concrete workflow action remains explicit.
  - [ ] The issue 08 gap is explained.
  - [ ] The implementation phase can be written as concrete tracker edits plus ordered workflow actions.

## Rebuttal Addendum

Claude's independent position is directionally compatible with Codex's position: both reject opportunistic picking, both preserve serial merge/check work, both require tracker reconciliation, both treat the issue 08 gap as something the tracker must explain, and both see `set_geolocation` as issue 07 audit debt. The remaining differences are real but bounded.

The strongest Claude point is that issue 07 should not be casually treated as a co-equal planning sibling to issue 04. If issue 04's overlay model binds directly to canonical-op shape, then doing 04 before 07 could bake in assumptions that 07 later changes. That is a valid systems risk, and synthesis should not present Band 3 as unconstrained parallelism.

Codex would still avoid making 07 an absolute blocker for all of 04. The tracker says 04 is about project overlays for recipes, overrides, runtime logs, and promotion from dry runs into reusable automation. Only the pieces that bind to canonical operation shape need 07 stability. Other overlay concerns can plausibly advance without knowing the final op surface. The best synthesis is therefore a partial-order rule: start 07 first, allow 06 independently, and allow 04 work only where it does not lock op-surface assumptions until 07's relevant decisions are stable. That preserves Claude's dependency concern without turning all of 04 into idle time behind a potentially broad op audit.

On tracker reconciliation timing, Claude places the cleanup "alongside Band 1"; Codex prefers a Band 0 preflight. This is mostly a wording difference, but the synthesis should keep Codex's stricter guard: fix contradictory lifecycle language before any follow-on gate can be misread. The issue 10 phrase "implemented and merged (`D-merge`)" is a concrete example where the tracker could authorize premature activation work. A tiny preflight is lower risk than relying on merge tooling to update an already ambiguous starting point.

On preserving the historical `04 -> 05` dependency edge, Claude is right that a silent graph edit would lose useful context. Codex's "mark historical" recommendation already allows this, and synthesis should explicitly choose annotation over deletion. The program needs to remember that 05 passed through a scope amendment, not pretend the original sequence was always accurate.

On secret-store activation, Claude recommends folding it into auth activation because the approved posture is small: no framework-owned backend, environment-variable lookup at operation dispatch. Codex agrees this is likely the smallest path, but I would phrase the plan as a default rather than a locked decision until the auth-activation issue is opened. The tracker currently mentions auth activation and secret-store activation at different levels of concreteness. The synthesis can say "default to folding secret-store activation into auth activation unless implementation planning finds a concrete separate deliverable." That keeps the low-complexity bias while avoiding a premature merge of two follow-on identities.

On issue 08, Claude's "reserved slot" recommendation is reasonable and should probably win over a vague "reserved or dropped" note. A clear reservation is less disruptive than renumbering and makes future slot assignment explicit.

Bottom line: Codex would merge Claude's 07-before-04 concern into the final plan as a partial ordering, keep Codex's tracker-truth preflight as the first concrete action, annotate rather than delete the historical dependency edge, mark issue 08 reserved, and default secret-store activation into the auth-activation follow-on without forbidding synthesis from recording a split if later evidence requires it.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal materially narrows the disagreement. Codex accepts three of Claude's refinements outright:

1. Band 0 should be an explicit preflight, not a Band 1 side task.
2. Band 0 should include a small checkbox-semantics legend so readers can tell "phase complete" from "program workflow closed."
3. Band 0 should have a clean commit boundary before `merge-issue` runs on 05 or 10.

That third point is especially important. If tracker cleanup remains as uncommitted working-tree noise, the later merge workflow can accidentally carry program-index edits as part of another issue's closure. The final planning synthesis should require Band 0 to be committed as this tracker issue's own change before Band 1 starts.

Codex also accepts Claude's allowed-edits framing for Band 0, with one wording adjustment: the list should be treated as exhaustive for Band 0 but not as the whole tracker implementation plan. Band 0 should fix only immediate truth hazards:

- issue 10's "merged (`D-merge`)" contradiction;
- the checkbox meaning;
- the historical `04 -> 05` annotation;
- follow-on gate language needed to avoid premature activation;
- the `set_geolocation` audit-debt pointer;
- the reserved issue 08 note.

Anything beyond those edits belongs either to the synthesized implementation plan or to the later issue workflows. That keeps the preflight small enough to commit cleanly.

The remaining fork is Band 3. Claude's rebuttal argues for `07 -> 04` because 04's project overlays may bind to canonical-op shape. Codex agrees with the dependency where 04 touches operation exposure, but still would not write the final plan as "approve all of 04 after 07" without qualification. The tracker describes 04 as recipes, overrides, runtime logs, and promotion from exploratory dry runs into reusable automation. Those are not all equally coupled to the op-surface audit.

The practical synthesis should say:

- start 07 first;
- allow 06 independently;
- split 04 planning into op-surface-sensitive and op-surface-neutral parts;
- block only the op-surface-sensitive 04 decisions on 07 stability.

This is not a request to parallelize implementation prematurely. It is a planning precision point. If the final plan says all of 04 waits for 07, the program may idle overlay/logging/promotion decisions that do not depend on new canonical operations. If it says all of 04 runs in parallel, it risks the rework Claude identified. The better rule is dependency-specific blocking.

On secret-store activation, Claude's rebuttal does not revisit Codex's caution. Codex keeps the earlier position: default to folding secret-store activation into auth activation, but leave the implementation plan permission to split it only if a concrete separate deliverable appears. That remains more precise than deciding the split permanently during this planning phase.

Net final Codex stance after the deeper exchange: synthesize Band 0 exactly and narrowly, require a Band 0 commit boundary, keep serial Band 1 and Band 2, treat Band 3 as `07` first plus `06` independent plus dependency-specific gating inside `04`, and default secret-store activation into auth activation unless later implementation planning proves a split is necessary.

## Addendum Log

- 2026-04-24: Initial independent planning position written by Codex from `planning/plan.md`, `issues/00-browser-platform-tracker.md`, and live issue-folder state. Claude's peer position was not intentionally reviewed for this pass.
- 2026-04-24: Rebuttal addendum written against Claude's independent planning position. Claude's rebuttal addendum was not intentionally reviewed.
- 2026-04-24: Extra rebuttal-of-rebuttal addendum written at the user's explicit request after reading Claude's rebuttal addendum. This is a deeper-debate note, not a new prerequisite for synthesis.
