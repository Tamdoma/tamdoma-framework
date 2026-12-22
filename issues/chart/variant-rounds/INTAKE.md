# Intake: variant-rounds

## Scope

A client can keep several mockup variants, get each refined from their comments and reviewed again, and every handled comment can be closed in Lens with a reason.

Grouping (A): the five reports are four causes. name-coverage (#1070), first-update-scripts (#1074), composition-refs (#1071), variant-rounds (#1072, #1073).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1072
- GitHub: Tamdoma/tamdoma-framework#1073
- Operator: door message 2026-12-16 (switch-on)
- Operator: door message 2026-12-16 (dispatch)

## Source: Tamdoma/tamdoma-framework#1072

# No route to keep several mockup variants, refine them all from client comments and review again: lens-client-review, mockups-refine and loop rounds assume one chosen variant

Source: Tamdoma/tamdoma-framework#1072
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1072

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

On a `local-business-website` run the client reviewed five homepage variants in Lens round 1 and answered: keep variants 1, 3 and 4, apply the comments to all three plus two global changes (shorter footer, original site photos), then review again. The framework has no route for this. The checkpoint resolves on one pick (`select-mockup.ts`), `mockups-refine` takes one `chosen_variant_path` and writes one `final.html`, and Lens rounds after round 1 stage only `final.html`.

## Location

`.claude/workspaces/website/blueprints/local-business-website.md` (Phase 4b-r checkpoint contract and selection machine), `design-create-mockup` `phases/whole-skill-mockup-refine`, `dev-lens-connector` `connectors/publish`.

## Reproduction

Publish round 1 with several variants. The client keeps more than one and asks for changes on each. Seen once.

## Expected behavior

A shortlist route: narrow the active set to N variants, apply the pulled comments per variant, re-run the gates and publish the narrowed set as the next review round.

## Urgency

Workaround used: rewind to `mockups-prep`, re-plan three variants from supplied briefs (old brief plus client changes), hand-written `design-variant-batch` repair handoffs per variant, `parallel_execution` in `state.md` set by an operator script, re-run finalize, content verify and audit, then move `_lens-review` and `_lens-publish` aside so publish runs as round 1. Costs: several hours, the round history restarts, and no client comment can be closed in Lens (separate report).

## Suspected cause

Supported hypothesis: selection state holds exactly one artifact (`selected_artifact_path`), added for "pick one early" (#128). Nothing represents a subset, so every later step reads either the full plan or one file.

Whose view: agent.

Files read: `local-business-website.md` lines 1019-1058, `whole-skill-mockup-refine.md`, `connectors/publish.md`, `stage-publish-set.ts`, `verify-variant-plan.ts`. These are the installed copies, not the destination source.

Not inspected: `select-mockup.ts` internals, `active-set.ts`.

Related reports: Tamdoma/tamdoma-framework#128 (closed, one pick early), #124 (closed, abandoned variants block phase close), #401 (closed, publish rerun becomes round 2 and needs `final.html`). Searched Tamdoma/tamdoma-framework, all states, 11 keyword sets, limit 8.

## Source: Tamdoma/tamdoma-framework#1073

# Lens review comments that refine did not apply itself can never be closed: resolve accepts only applied_design/applied_content entries, so needs_operator, out_of_scope and operator-applied comments stay open

Source: Tamdoma/tamdoma-framework#1073
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1073

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

On a `local-business-website` run, 8 client comments from Lens round 1 (4 on variant 1, 3 on variant 3, 1 on variant 4) were all applied, and all 8 stay open in Lens. `connectors/resolve` reads `_applied-annotations.json` and resolves only entries with disposition `applied_design` or `applied_content`. Entries with `needs_operator`, `out_of_scope` or `already_applied` are "never resolved by this subroutine", and `resolve` is the only close command in `integrations/lens`.

## Location

`.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` Step 1, `design-create-mockup` `phases/whole-skill-mockup-refine.md` (lines 143, 159-162), `integrations/lens/README.md` (resolve command).

## Reproduction

Standard route: the client comments on three variants and one is chosen. Comments on the other two become `out_of_scope`. Layout requests on the chosen one become `needs_operator`. The operator handles them, and none can be closed. On this run the cause was wider: the comments were applied through batch repairs (the client kept three variants, see #1072), so no manifest exists.

## Expected behavior

An operator-confirmed route to close comments that were handled outside refine or dropped with a variant, with a recorded reason per comment.

## Urgency

The client sees handled comments as open, and every later pull returns them again. Workaround: the client closes them by hand in Lens.

## Suspected cause

Supported hypothesis: `resolve` was built as proof-backed closure only (literal present/absent evidence). There is no disposition or command for "operator handled" or "dropped with the variant".

Whose view: agent.

Files read: `resolve.md`, `verify-closures.md`, `whole-skill-mockup-refine.md`, `integrations/lens/README.md`. These are the installed copies, not the destination source.

Not inspected: whether the Lens API has a status other than `resolved`, `write-commands.ts`.

Related reports: Tamdoma/tamdoma-framework#708 and #954 (closed, resolve proof format, different defect), #1072 (open, the multi-variant route gap that widened this on the run). Searched Tamdoma/tamdoma-framework, all states, 11 keyword sets, limit 8.

## Source: operator door message 2026-12-16 (switch-on)

I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.

## Source: operator door message 2026-12-16 (dispatch)

When you're done, run akrogon next after each chart handoff.

## Agent findings

Positions from the signposts research, 2026-12-16, at 36a8a264a5. Not a map and not decisions.

- slots/code-trace.md holds the full trace. Slot B's view is issues/chart/name-coverage/slots/signposts-research-B.md C4.
- Two causes in one loop, so separate leaves: V1 which designs are still candidates (#1072), V2 who may close a comment and on what evidence (#1073). V2 works without V1.
- V1, A's idea to test: `select-mockup.ts` already writes `retired_designs`. A keep command that retires the dropped variants, with the active set reading plan minus retired, gives a subset with state that already exists. Then publishing can ask "is one design selected" instead of "is this round 1". B prefers a round-local subset and warns that repeated single picks retire live candidates.
- V1 also needs refine to apply each comment to the variant its pageUrl names, where today it writes one final.html and marks the rest out_of_scope.
- V2: the Lens API stores only open or resolved, no reason. B's pick: the same single PATCH with an operator-confirmed decision per comment id, reason and fingerprint, recorded locally and kept apart from proven edits.
- B also found that an unchanged second pull turns a proven edit into already_applied, which then cannot be closed.
