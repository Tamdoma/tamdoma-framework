# Intake: pipeline-plumbing

## Scope

framework group 2 (operator-approved grouping, 2026-10-28): pipeline plumbing: #450, #451, #454, #457, #459, #466, #467.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#450
- GitHub: Tamdoma/tamdoma-framework#451
- GitHub: Tamdoma/tamdoma-framework#454
- GitHub: Tamdoma/tamdoma-framework#457
- GitHub: Tamdoma/tamdoma-framework#459
- GitHub: Tamdoma/tamdoma-framework#466
- GitHub: Tamdoma/tamdoma-framework#467
- Operator: door pane wA:pMT, 2026-10-28T20:34Z

## Source: Tamdoma/tamdoma-framework#450

# handoff-resolver fills [project] in phase input paths with the phase scope ("page-assembly-prep") instead of the project, so analytics_config_path points at a folder that does not exist

Source: Tamdoma/tamdoma-framework#450
URL: https://github.com/Tamdoma/tamdoma-framework/issues/450

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

`handoff-resolver.ts draft dev-build-astro --mode blueprint --blueprint national-brand-website --phase development-page-assembly-prep --workspace website` (with and without `--existing-handoff` of a handoff whose `inputs.project_name` is `klobuk`) returns status RESOLVED with:

```
"analytics_config_path": "/.spec/workspaces/website/deliverables/architecture/analytics-config/page-assembly-prep/analytics-config.yaml"
```

The real file is `.../analytics-config/klobuk/analytics-config.yaml`. The phase input in the blueprint schema is `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`, and `page-assembly-prep` is the phase's `scope:` value.

## Location

`.claude/hooks/infrastructure/handoff-resolver.ts`, blueprint national-brand-website, phases with `analytics_config_path` (schema lines 164, 181, 220 in the selected schema).

## Reproduction

Draft any of those phases without `--project`. Every time.

## Expected behavior

`[project]` resolves to the project (here `klobuk`, already in the handoff's `project_name`), or the field is reported unresolved rather than RESOLVED with a wrong path.

## Urgency

The handoff passes validation with a path to a missing analytics config, so page assembly would build without the analytics plan unless the operator spots it. Workaround: correct the path by hand in the handoff.

## Suspected cause

`interpolatePattern` (handoff-resolver.ts:258-268) sets `project = input.project || input.scope || input.blueprint || 'project'`, so without `--project` it falls back to the phase scope. It does not read `inputs.project_name` from the existing handoff.
Whose view: agent.
Files read: handoff-resolver.ts lines 250-275, 1050-1085; .spec/schema.md lines 164-182 (consumer repo's installed framework copy, release 8e87f3ad).
Not inspected: whether a `--project` flag would bind it correctly, and what else uses `input.scope` as a fallback.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 8: "interpolatePattern project scope", "analytics_config_path project"; author @me since 2026-10-25.

## Source: Tamdoma/tamdoma-framework#451

# Handoffs fail subroutine-output-placeholder-unresolved [workspace] because the validator fills outputs_written paths only from handoff inputs, and the resolver never puts workspace there

Source: Tamdoma/tamdoma-framework#451
URL: https://github.com/Tamdoma/tamdoma-framework/issues/451

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

A dev-build-astro `page-assembly-prep` handoff drafted by `handoff-resolver.ts draft ... --workspace website` (status RESOLVED) is blocked at Skill dispatch by pretool-skill:

```
[tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed:
  - subroutine-output-placeholder-unresolved: dev-build-astro/prep/forms-provision outputs_written path /.spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml still contains unresolved [workspace]
```

Adding `"workspace": "website"` to the handoff `inputs` by hand clears it. The same error class blocked an earlier arch-create-wireframe handoff in this workspace (`[ia_sections_path]`, `[section_research_path]`, `[manifest_path]`).

## Location

`.claude/hooks/validation/validate-handoff-schema.ts` (subroutine outputs_written check), `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` line 33, `.claude/hooks/infrastructure/handoff-resolver.ts`.

## Reproduction

Draft dev-build-astro for development-page-assembly-prep with `--workspace website`, write the draft handoff, dispatch it. Every time.

## Expected behavior

A handoff the resolver reports RESOLVED passes the dispatch validator, and `[workspace]` resolves from the workspace the resolver was given.

## Urgency

Blocks dispatch of the phase. Workaround: add `inputs.workspace` by hand.

## Suspected cause

validate-handoff-schema.ts:299 substitutes `outputs_written` paths with `substituteTemplateSegments(declared.path, h.inputs)`, so only keys in `inputs` fill placeholders. The resolver's own `interpolatePattern` knows the workspace (`input.workspace`, handoff-resolver.ts:261), but the drafted handoff carries no `inputs.workspace`, so the two disagree.
Whose view: agent.
Files read: validate-handoff-schema.ts lines 270-310; forms-provision.md lines 30-40; handoff-resolver.ts lines 258-268 (installed framework copy, release 8e87f3ad).
Not inspected: whether other placeholder keys (e.g. [project_name]) only resolve because `project_name` happens to be an input.
Related reports: Tamdoma/tamdoma-framework#222 (closed, outputs_written placeholders never resolved, but for angle-bracket placeholders and a missing `handoff` input, different mechanism). Searched all states, limit 8: "outputs_written workspace placeholder", "subroutine-output-placeholder-unresolved".

## Source: Tamdoma/tamdoma-framework#454

# page-assembly-prep ends VERIFICATION_FAILED on form-keys.yaml for a site with no forms, although forms-provision says to write nothing when no forms are rendered

Source: Tamdoma/tamdoma-framework#454
URL: https://github.com/Tamdoma/tamdoma-framework/issues/454

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

dev-build-astro `page-assembly-prep` run 3 finished DONE (pre-page gate passed, batch assignments published) on a site with no forms. prep/forms-provision found no rendered forms and wrote nothing. The completion hook then blocked it:

```
Skill dev-build-astro blocked: VERIFICATION_FAILED — file: /.spec/workspaces/website/context/development/klobuk/unit-specs/form-keys.yaml, field: obligation
```

It showed up as checker problem `checker:deliverable-verification:...`, and the operator had to accept it as residue before the phase could advance.

## Location

`.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (outputs_written line 33; "No rendered forms" lines 202-203, 209-211, 224, 230) and `.claude/hooks/infrastructure/deliverable-verification.ts` (`collectRouteObligations`, check 4). Blueprint national-brand-website, phase development-page-assembly-prep.

## Reproduction

Any site whose pages render no form, then run page-assembly-prep. Every time.

## Expected behavior

The no-forms outcome the subroutine documents as DONE passes completion verification without an operator acceptance.

## Urgency

Every formless site gets blocked at page-assembly-prep. Workaround: operator accepts the checker problem with record-residue-acceptance.ts.

## Suspected cause

`collectRouteObligations` (deliverable-verification.ts:95-135) turns every route entry's `outputs_written` path into a required obligation, with no way to declare a path conditional. forms-provision declares form-keys.yaml unconditionally in `outputs_written`, but its body says "No rendered forms → skip the call entirely (zero network), write nothing, return DONE". Same class as Tamdoma/tamdoma-framework#338 (a required output that one mode never writes), fixed there for a different file.
Whose view: agent.
Files read: forms-provision.md lines 30-40, 198-230; deliverable-verification.ts lines 95-135, 360-400; skill-completion.ts lines 390-428 (installed framework copy, release 8e87f3ad).
Not inspected: whether the log can carry a documented "not written" marker that check 4 honours.
Related reports: Tamdoma/tamdoma-framework#338 (closed, same pattern for write-content _batch-assignments.candidate.yaml), Tamdoma/tamdoma-framework#451 (open, a forms-provision outputs_written placeholder, different defect). Searched all states, limit 8: "forms-provision form-keys", "outputs_written conditional obligation", "no rendered forms".

## Source: Tamdoma/tamdoma-framework#457

# Forked batch runs fail context-delivery "joined-body mismatch" when a context page starts with a blank line, because the host drops the leading newline of a skill shell output

Source: Tamdoma/tamdoma-framework#457
URL: https://github.com/Tamdoma/tamdoma-framework/issues/457

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

A pooled batch slot (`meta-batch-slot-3`, worker `dev-assemble-batch`, phase `development-page-assembly`) finished with `DONE` and complete coverage, then the completion hook blocked it: `CONTEXT_DELIVERY_FAILED — context-delivery incomplete (joined-body mismatch)`. The residue report lists it as a hard break (`hard-break:context-delivery:development-page-assembly`, not acceptable), so the batch must be re-dispatched.

The injected context arrived complete in content. Re-rendering the same handoff with `inject-context.ts --render meta-batch-slot-3 <handoff> --page N` for N = 1..10 and diffing against the subagent's first prompt shows one difference only: page 5's body starts with `\n`, and in the delivered prompt that leading newline is gone. All 10 fingerprints agree (same length and sha256). The joined body has the declared length but a different hash, because `joinBodies` derives body 1 by length and the missing newline shifts body 1 by one character.

Two sibling slots in the same dispatch (different handoffs, no page starting with `\n`) passed the same check.

## Location

- `.claude/skills/_shared/scripts/context-pages.ts` `pageBodies` / `paginate`
- `.claude/hooks/infrastructure/context-delivery.ts` `joinBodies` / `classifyDelivery`
- Slot skills `meta-batch-slot-*` (10 `!` shell lines, one per `--page`)

## Reproduction

1. Build a batch handoff whose rendered slot context has a blank line (`\n\n`) straddling a page cut, so `pageBodies` cuts after the first `\n` and the next page body starts with `\n`.
2. Dispatch it through a `meta-batch-slot-*` skill.
3. The completion hook reports `joined-body mismatch` although the worker received every line.

Offline check that reproduces it with the framework's own `classifyDelivery`: render the 10 pages, join them with `\n`, and strip leading newlines from each page output before joining (`p.replace(/^\n+/, '')`). The failed handoff fails this check and the untrimmed join passes. Deterministic for a given handoff, so a plain re-dispatch fails again.

## Expected behavior

A complete delivery passes the context-delivery check regardless of where page cuts land.

## Urgency

Blocks the batch as a non-acceptable hard break. Workaround: reword the handoff objective so the cut points move, verify offline that no page 2..N starts with `\n`, then re-dispatch. That worked here (round 2 passed).

## Suspected cause

`pageBodies` cuts each page right after a newline (`text.lastIndexOf('\n', end - 1)` then `start = nl + 1`), so when the text has a blank line at the cut, the next page body begins with `\n`. The host's skill shell substitution appears to drop leading newlines from each `!` command output (leading spaces survive; seen on pages starting with indentation, which passed). `joinBodies` assumes each region between fingerprints is exactly host `\n` + body + page `\n`, so a dropped leading newline makes the joined body differ.

Whose view: agent.
Files read: `context-pages.ts` (`pageBodies`, `paginate`), `context-delivery.ts` (`firstPrompt`, `joinBodies`, `classifyDelivery`), `meta-batch-slot-3/SKILL.md`, the subagent transcript's first prompt. These are the installed framework copies in the consumer repo.
Not inspected: the host's exact output trimming rule (inferred from one transcript: leading `\n` dropped, leading spaces kept); trailing-whitespace behaviour is not exercised because each page ends in its fingerprint line.
Related reports: Tamdoma/tamdoma-framework#122 (context persisted when output exceeds ~30KB, a different delivery failure); Tamdoma/tamdoma-framework#225 (context-delivery prompt-ambiguous from an extra system-reminder, different mechanism). Searched Tamdoma/tamdoma-framework, all states, "context-delivery joined-body", "inject-context page", "context-delivery", limit 10, plus my reports since 2026-10-26.

## Source: Tamdoma/tamdoma-framework#459

# advance-phase --manifest refuses batch-lane handoffs carrying "website/ecommerce-website" while state holds "ecommerce-website": blueprintPhaseRecords still compares blueprint strictly after the #357 hook fix

Source: Tamdoma/tamdoma-framework#459
URL: https://github.com/Tamdoma/tamdoma-framework/issues/459

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

After the #357 fix (posttool `blueprintMismatch` now uses `sameBlueprintIdentity`), batch-lane handoffs that carry `"blueprint": "website/ecommerce-website"` complete, but phase advancement with `--manifest` still refuses them while workspace state holds the bare `ecommerce-website`. Seen 2026-10-21 in Tamdoma/korvat:

```
advance-phase: refused: --manifest /.spec/workspaces/website/deliverables/design/mockups/korvat/manifest.yaml matches no admitted record's inputs.manifest_path for phase mockups
```

This was reported as a follow-up comment on #357 after release d42932e4, but #357 is closed. In release 7427df845 the strict compare is unchanged.

The local patch below made the phase advance in Korvat. Because it is an uncommitted edit to a framework-owned path, `bun run framework:update` now refuses (`refusal: .claude/workflow/scripts/advance-phase.ts dirty`), and overwriting it brings the refusal back.

```diff
--- a/.claude/workflow/scripts/advance-phase.ts
+++ b/.claude/workflow/scripts/advance-phase.ts
@@ -36,6 +36,7 @@ import type {
 } from '../../hooks/infrastructure/hook-state';
 import type { FrozenStepFile } from '../../hooks/infrastructure/hook-state-core';
 import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
+import { sameBlueprintIdentity } from '../../hooks/infrastructure/blueprint-resolution';
 import { createHash } from 'node:crypto';
 import { normalizeRepoRelative, resolveDeclaredArtifact, resolveRepoPathField } from '../../hooks/infrastructure/paths';
 import { buildCurrent } from '../../hooks/infrastructure/residue-triage';
@@ -145,7 +146,8 @@ function blueprintPhaseRecords(
     if (
       handoff &&
       handoff.mode === 'blueprint' &&
-      handoff.blueprint === blueprint &&
+      handoff.blueprint !== undefined &&
+      sameBlueprintIdentity(handoff.blueprint, blueprint) &&
       handoff.phase === phase
     ) {
       records.push({ key, record, handoff });
```

## Location

`.claude/workflow/scripts/advance-phase.ts`, `blueprintPhaseRecords` (release 7427df845 lines 136-155, compare on line 148, called at line 848). Blueprint ecommerce-website, phase `mockups`, Tamdoma/korvat.

## Reproduction

1. Workspace state `blueprint: ecommerce-website`.
2. Create batch handoffs with `batch-lane.ts create` (they carry `website/ecommerce-website`) and dispatch them to completion.
3. Run `advance-phase.ts` with `--manifest <manifest.yaml>` for that phase.
4. Refused as above.

Seen once in the mockups phase (5 of 5 batches). Applies to any phase advanced with `--manifest` over batch-lane handoffs.

## Expected behavior

Not provided.

## Urgency

Phases closed with `--manifest` over batch-lane handoffs cannot advance (next likely hit in Korvat: mockups-refine). Workaround: the local patch above, which blocks `framework:update` until discarded and must be re-applied after each update.

## Suspected cause

Agent view, from reading code. `blueprintPhaseRecords` filters admitted dispatch records with `handoff.blueprint === blueprint`, where `blueprint` is the bare resolved name from state and batch handoffs carry the package-qualified name. The #357 fix moved only the posttool compare to `sameBlueprintIdentity` (exported from `.claude/hooks/infrastructure/blueprint-resolution.ts` line 361 in the release).

The same strict form also appears at release lines 233, 244, 257, 268 (`other.handoff.blueprint === entry.handoff.blueprint`). Those compare two handoffs with each other, not handoff vs state, so they may be harmless. Not checked.

Files read: release copy of `.claude/workflow/scripts/advance-phase.ts` (via `git show tamdomasource/release:`), `.claude/hooks/infrastructure/blueprint-resolution.ts` export line, #357 body and comments. These are the consumer's pulled release, not the framework source repo.

Not inspected: whether other progression scripts compare handoff blueprint to state blueprint strictly.

Related reports: Tamdoma/tamdoma-framework#357 (closed; same root mismatch, fix covered the posttool hook only, follow-up comment names this gap). Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-10-26` (limit 20), `blueprintPhaseRecords` (limit 10), `advance-phase manifest blueprint` (limit 10); no open report covers it.

## Source: Tamdoma/tamdoma-framework#466

# A forked skill's background child that the harness ends with "Autocompact is thrashing" never reads terminal, so the phase cannot close

Source: Tamdoma/tamdoma-framework#466
URL: https://github.com/Tamdoma/tamdoma-framework/issues/466

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, framework release 7427df845, phase network-research. The forked arch-discover-providers worker launched three background Agent helpers for question writing. All three stopped when the harness ended them with the text "Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row. ..." (last transcript entry: assistant, stop_reason `stop_sequence`). The worker finished the work itself, wrote a `result: DONE` log, and every check passed (`build-pools.ts --check` OK, dilutor-fit OK 272 pages, topic-facts OK 232 pages). The phase still did not advance:

```
bun .claude/hooks/scripts/recheck-completion.ts --step network-research
recheck-completion: unresolved: background child af96583ab26600909 not yet terminal; background child a1918816556b5cee6 not yet terminal; background child a20fe3264166a55c9 not yet terminal
```

TaskStop on those ids returns "No task found", so they can't be ended by hand either. `advance-phase.ts --from network-research` refuses: "this phase advances from its completion".

## Location

Phase close for forked skills with background children: `.claude/hooks/scripts/recheck-completion.ts` and the child terminal judgment it shares with `.claude/hooks/infrastructure/hook-state-tracking.ts`.

## Reproduction

A forked skill launches a background Agent child, and the harness ends that child on autocompact thrash before it ends its turn normally. Seen once here, with three children.

## Expected behavior

A child the harness has ended, whose task no longer exists, counts as terminal (failed). The parent's own completion then decides the phase.

## Urgency

Blocks phase close after the work is done. Workaround used: dispatch a fresh handoff for the same phase that runs only the preflight checks with no subagents. That one completes and the phase advances.

## Suspected cause

Agent view, not inspected in code. The recheck-completion header says a launched child with no lifecycle entry proves terminal only from its own transcript ending on a successful handback or an `end_turn` reply. A harness-ended child ends on a `stop_sequence` assistant text, which matches neither, so it stays non-terminal forever.

Files read: recheck-completion.ts header comment only.
Not inspected: hook-state-tracking.ts child stop evaluation, the lifecycle ledger entries for these children.
Related reports: Tamdoma/tamdoma-framework#342 (same "not yet terminal" symptom, different cause: SubagentHandback offer withdrawn), #315, #295 (closed). Searched "background child not yet terminal" and "autocompact recheck-completion", all states, limit 10.

## Source: Tamdoma/tamdoma-framework#467

# Finished meta-batch-slot runs keep their slot claimed until the 1 h TTL again after #337: skill-completion never finalizes the dispatch, and a timed-out pretool-skill leaves a claim with no worker

Source: Tamdoma/tamdoma-framework#467
URL: https://github.com/Tamdoma/tamdoma-framework/issues/467

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

During content-verify repair round 3 (28 `write-satellite-batch` batches on sonnet slots 6–10), finished batches did not release their slots. The 5-slot pool dropped to 0 usable slots partway through the round.

- `pretool-skill` blocked new dispatches with `[pretool-skill] Enforcement error, blocking: slot meta-batch-slot-N occupied` for slots 6, 7, 8 and 10. ListAgents showed no running subagent on any of them.
- `.hook-state.json` `slot_dispatches` held claims for batches that had already returned `DONE`:
  - slot 7: r2-b24, claimed 09:05Z
  - slot 8: r3-b7
  - slot 10: r3-b11
  - slot 6: r3-b12
- The stuck batches got the fallback notice `Batch <label> complete — log: ...` instead of `Skill write-satellite-batch passed`.
- Their `skill_dispatches` records have no `completed_at`, `completion_outcome`, `notice_emitted` or `frozen` keys. Batches that released normally (r3-b10, r3-b13) have all four.
- `pretool-skill` itself timed out twice (`timed out; blocking because onFailure is "block"`). It also failed once with `[hook-state] Failed to acquire lock within timeout ... Strict mutation lock acquisition failed - state not persisted`.
- One timed-out dispatch still left a claim (slot 9, r3-b14, 09:32:03Z) with no subagent launched.
- Measurements:
  - `.spec/workspaces/seo/orchestrator/.hook-state.json` is 21.6 MB: `attempt_records` 12.9 MB, `skill_dispatches` 4.9 MB with 1473 entries across rounds.
  - The session transcript is 58.6 MB.
  - `pretool-skill` and `posttool-skill` run with 8 s timeouts in `.claude/settings.json`.

## Location

- Environment: Linux, framework release 7427df845 (consumer commit ec503f230).
- Workflow: satellite-network-v2 content-verify repair lane, Skill dispatches to `meta-batch-slot-6` through `meta-batch-slot-10`, network `metro-pain-clifton-2026-q4`.
- Files:
  - `.claude/hooks/pretool/pretool-skill.ts`
  - `.claude/hooks/posttool/skill-completion.ts`
  - `.claude/hooks/infrastructure/hook-state-tracking.ts`
  - `.claude/hooks/userprompt/userprompt-controls.ts`

## Reproduction

1. In a long orchestrator session that has already run several rounds of batch dispatches, dispatch a round of `meta-batch-slot-N` Skill calls.
2. Re-dispatch on each slot as batches finish.
3. Some finished batches leave their slot claimed. Seen 4 times in one 28-batch round, plus 1 orphan claim after a pretool timeout.

## Expected behavior

Not provided. The reporter expects a finished batch to release its slot, and a dispatch that pretool blocks or times out on to leave no claim.

## Urgency

- Impact: repair rounds stall for up to an hour with every slot blocked. The unfinalized dispatch records may also block phase close later (compare #291). That part is not yet observed.
- Workaround: wait out the 1 h TTL for each slot. There is no in-workflow release.

## Suspected cause

Supported hypothesis: in a long session, the skill hooks time out or lose the strict hook-state lock before they finish.

- Main condition: `skill-completion.ts` calls `finalizeDispatch` and then `releaseSlotDispatch` (around lines 925–937), and both are skipped for the stuck batches. The evidence is the missing completion keys on those records and the fallback notice that `userprompt-controls.ts` `batchCompletionLine` emits when no completion notice was recorded.
- Contributing: `claimSlotDispatch` in `hook-state-tracking.ts` can persist a claim before `pretool-skill` times out (the slot 9 case).
- Contributing: a claim then lives until `pruneSlotDispatches` drops it after `DECLARED_OUTPUT_WINDOW_TTL_MS` (3,600,000 ms).
- Not established: whether the hook time goes to rewriting the 21.6 MB hook-state file under the strict lock, to the transcript scan that #337 described, or to both.
- Whose view: both the reporter and the agent.
- Files read:
  - `.claude/hooks/infrastructure/hook-state-tracking.ts` lines 540–605
  - `.claude/hooks/posttool/skill-completion.ts` lines 920–940
  - `.claude/hooks/userprompt/userprompt-controls.ts` lines 275–312
  - the hook entries in `.claude/settings.json`
  - All are consumer copies installed from the release snapshot.
- Not inspected: hook timing or profiling, and whether #337's fix is still present in this release. A hook run under 8 s on these stuck dispatches would disprove the timeout part.
- Related reports:
  - Tamdoma/tamdoma-framework#337 (closed): same symptoms (slots occupied until TTL, "Batch X complete" notice), attributed to the transcript rescan in pretool. This looks like a recurrence or a second cause.
  - Tamdoma/tamdoma-framework#291 (closed): an unfinished dispatch record blocks phase close.
  - Searched Tamdoma/tamdoma-framework, all states: "slot occupied", "slot claim release", "slot_dispatches", "lock within timeout", "hook-state lock" (limit 6 each), and own reports since 2026-10-26.

## Source: operator 2026-10-28T20:34Z

I agree with your grouping. Do it all on autopilot. Use slot b consultant and slot c consultant. Then tell watch-framework watcher tab when you're done.

Context the operator agreed to (A, previous turn): group 4 housekeeping #447 #460 #461; group 1 checkers #448 #449 #452 #453 #455 #458; group 3 satellite quality #462 #463 #464 #465 #468 #469; group 2 plumbing #450 #451 #454 #457 #459 #466 #467; order 4, 1, 3, 2.

## Agent findings

pending map by fresh A
