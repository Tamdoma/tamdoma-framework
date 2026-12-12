# Design: drafts-not-refused

## Binding decisions, verbatim

From issues/chart/walk-handoffs/forks/walk-handoffs.md `## Taken` (A's, not operator words):

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a, and 4: fixed on main by c88cf1de3b, no code.
>
> - 1a: a direct draft that matches a `repairs_with` phase at the current slot or later stays direct. The refusal goes: the `current-or-later` status, `walkSlotRefusal` and both callers' branches. The earlier-phase carry of #816 stays. Reason: signpost 1a, code that only guards goes, and the dispatch check already admits direct work. Rejected: 1b never carry (undoes #816), 1c client review before analytics (strands sites standing between those phases, fixes one wait), a defer lane (new state).
> - 1a mechanisms: `open-site-round` keeps the rounds and active round of an existing session for the same host; Phase 6r says the link may open early by a direct draft while an earlier phase waits, and client fixes start when the phase is current.
> - 2a: sources keep their order by filled values; when none is filled, an empty list that was given counts as given, whatever the skill. Reason: evidence; it keeps a stale empty list from hiding a filled one. Rejected: 2b (hides a filled list), 2c (leaves `custom_domains` broken, lets a forgotten list pass).
> - 3a: the deploy schema no longer requires `zone_id` in prep; a missing one is written as null. `go_live`'s check stays. Reason: signpost 1a, writer and checker say the same thing, and 3b cannot work. Rejected: 3b.
> - Standing dissent: B on 1a (a script should keep the rounds, not an instruction) and on 2a's cost (some skills never notice an empty list, such as test-audit-deliverable `deliverable_paths`).

> Correction 2026-12-10 (A, before handoff)
>
> 3a is replaced by 3c. The operator answered "1a, 2a, 3a, 4a" on 2026-10-16 (issues/chart/workers-deploy-run/forks/prep-carryover.md Q1); that answer's binding text says "the key stays required and `null` means no zone yet". A's pick can't overturn it (signpost 3a).
>
> - 3c: the `deployment-prep` phase of every blueprint that has one gives `zone_id: null`, so the draft always carries the key. An id the operator supplies wins. Both schemas and `go_live` stay as they are. Run in the scratch clone: without an id the draft holds `zone_id: null`, with one it holds that id. Cost: a prep drafted outside a blueprint still has to name the key; a repeated prep without the id saves null, and launch asks for it.
>
> The early link: the review deploy runs as the earlier phase `deployment-bringup`, as written; only the Lens `site-review` step is drafted direct (C).

> ```
> 1a  waiting step --> ask for link --> link now
>                  +--> later, in order: same link again
>
>               old list   new list   result
> 2a            []         [a, b]     [a, b]
>               none       []         []
> ```

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Here: every part is mechanical, so scripts decide and no paid call is made. Criterion 5 is instruction text: the reviewing seat reads it, no test. `walk-gates-carry-phase.test.ts` criteria 5 and 6 expect the refusal; those expectations are now false and go, the earlier-phase ones stay. The refusal was A's earlier autopilot pick (#816 leaf), not operator words.

## Held disagreements

- Not a decision, the decision stands. C wants a sentence in `mini-blueprint-plan.md` saying a direct review of the current or a later phase makes no repair units. Not taken: a failing review's log already says `result: FAILED`, which blocks the walk. State: unanswered.
- Not a decision, the decision stands. B wants a script in `review-state.ts` to keep an existing session's rounds. State: unanswered.

## Leaf architecture

- `.claude/hooks/infrastructure/handoff-route.ts` `resolveWalkRepairsPhaseMatch`: two answers, an earlier match or none. `walkSlotRefusal` goes. Its readers are `handoff-resolver.ts` `deriveWalkRepairsIdentity` and `.claude/skills/_shared/scripts/gate-repairs.ts` `runDir`; both lose their refusal branch, and the comments that describe it.
- `handoff-resolver.ts` `resolveImmediateEntry`: the empty-list rule. `hasValue` stays as it is, because it also orders the sources. An empty overlay list must be written into the draft here: `applyRemainingOverlayInputs` skips keys already handled.
- The `deployment-prep` phase entry in `.claude/workspaces/website/blueprints/` local-business-website.md, national-brand-website.md and ecommerce-website.md, in `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, and `emdash-add-offer-prep` in `.claude/extensions/emdash-add-offer/extension.yaml` (B): `inputs:` with `zone_id: null`. No code: phase inputs already reach the draft, and an overlay value already wins. No file under `dev-cf-workers-deploy/` changes; the kept test that says the schema requires `zone_id` stays.
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 5 and `.claude/workspaces/website/blueprints/local-business-website.md` Phase 6r: one or two sentences each. The other blueprints have no such phase. The review deploy stays the `deployment-bringup` dispatch Phase 6r already states; it is an earlier phase, so it runs early today. The new Phase 6r text must not put `deployment-bringup` and `deploy_action: review_deploy` on one line: a kept test counts those lines (`validate-handoff-schema.test.ts`). (B,C)
- Changed state and its readers: a session file may now exist before `site-client-review` runs in order; `connectors/pull` and `connectors/resolve` read its active round, so keeping it is enough. `writeSiteReviewSession` and `writeSiteRoundArtifact` overwrite whole files, so the instruction names both. (C) A null `zone_id` is read only by `go_live`, which already halts naming it before any DNS change.
- Excluded: phase order in the blueprints; any defer lane; running client fixes early (the repair step needs that phase's handoff); the `UNSET_*` rewrite in prep; keeping a recorded zone id across preps; both deploy schemas; minimum list lengths in other skills; `inputs.workspace`.
- If kept test lines rise, `check-test-census.ts` wants a reason file under `.claude/test-growth/`. (C)
