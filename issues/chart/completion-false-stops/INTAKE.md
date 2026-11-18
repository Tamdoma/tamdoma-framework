# Intake: completion-false-stops

## Scope

Destination repo framework. Finished framework work is never reported as stalled or blocked: crashed background children, a synthetic transcript turn, a gate run recorded under another phase, and a pruned handoff each stop or stall a phase that did its work. Grouped by A under full autopilot (split by root mechanism, signpost 7a). Seeds #685 #688 #691 #702.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#685
- GitHub: Tamdoma/tamdoma-framework#688
- GitHub: Tamdoma/tamdoma-framework#691
- GitHub: Tamdoma/tamdoma-framework#702
- Operator: door t1xr 2026-11-18T17:46:05Z, message below

## Source: operator door t1xr 2026-11-18T17:46:05Z

chart all, full autopilot. Don't chart these ones, we'll chart them manually: [Image #3]. These are very important, so we have to go through those together later because I want to be involved in this process. These are the ones that are for fixing the information architecture and wireframing process that we built just recently, yesterday, and in the last seven days.

[Image #3, transcribed by A:]
Framework issues filed today:
- #694: IA v4 output drops the Page Summary and Template Registry, and page-plan.yaml has no TYPE or pageType.
- #696: page keywords keep "near me", hubs get no wider area, and geo service pages have no keyword rule.
- #697: the region is picked by volume alone, and regions that name an office city are refused.
- #703: no service-in-geo-area or commercial pages are planned, and the added ones fail the page plan check.
- #704: the page plan check refuses a homepage that is also the main office's landing page.
- #707: titles and H1s ignore the IA keyword (filed just now).

Context: the operator was answering A's offer "Do you want me to chart #685 to #704? Reply `chart all`, or name the issues to start with. Add `autopilot` if I should run it without asking."

## Source: Tamdoma/tamdoma-framework#685

# A forked phase whose background children crashed stalls with no notice: the parent stop stays suspended (child-not-terminal), but recheck-completion closes the same attempt at once

Source: Tamdoma/tamdoma-framework#685
URL: https://github.com/Tamdoma/tamdoma-framework/issues/685

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

Network `gill-aesthetic-lodi-ca-2026-11`, blueprint `satellite-network-v2`, phase `network-research`, skill `arch-discover-providers`, handoff `.spec/workspaces/seo/orchestrator/handoffs/network-research-gill-aesthetic-lodi-ca-2026-11-r2.json`. The framework snapshot is the consumer copy at HEAD `27d008803`.

The forked worker `a7429abfd1c01069f` finished the work, wrote a `result: DONE` log, and delivered its SubagentHandback. Its `agent_lifecycle` entry holds the `handback`. All four checks passed: `build-providers.ts --check` OK, `build-pools.ts --check --pages plan` OK 25 files, `dilutor-fit.ts --check` OK 225 pages, `topic-facts.ts --check` OK 150 pages.

The worker launched 13 background children. 8 of them were Haiku research agents that crashed from context overflow: `a15ca2204299a02ac`, `aea6abe132839d3b0`, `a2f136f8c25dd9b57`, `aaa2d66ad744eb660`, `af4240fa18495eaa0`, `a655e0fb7a56b8457`, `a84ae8d08ffe8400b`, `a3b1929abb2efaf3c`. Each of their `agent_lifecycle` entries holds one `start` event and no `stop`. The other 5 children stopped `terminal`.

Every stop event of the worker is stored `outcome: suspended` with `offer.state: offered`, including the last one at `1794954898208`. The phase did not advance. No hook notice appeared for this attempt: no blocked line, no suspended line, and no pointer to `recheck-completion`. The orchestrator received only the task-notification, and the workspace `state.md` stayed at `phase: network-research`.

Recovery worked on the first try:

```
bun .claude/hooks/scripts/recheck-completion.ts --step network-research --session <session> --window .spec/workspaces/seo/orchestrator/handoffs/network-research-gill-aesthetic-lodi-ca-2026-11-r2.json --opened_at 1794952735936
[tamdoma][INFO][deliverable-verification-passed] Deliverable verification passed (29 checks)
[tamdoma][INFO][phase-auto-advanced] Phase network-research completed, advanced to network-plan
recheck-completion: step 'network-research' completed
```

## Location

- `.claude/hooks/posttool/subagentstop-skill.ts`, lines 117-131, the `recorded.outcome === 'suspended'` branch.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`, `evaluateAgentStopOnMap` (around line 1886) and `evaluateAgentStopBefore` (around line 1877).
- Contrast: `.claude/hooks/scripts/recheck-completion.ts`, which recovers the same attempt.

## Reproduction

A forked skill launches several background Agent children. Some of them crash on context overflow and never fire SubagentStop. The worker finishes and hands back. Seen once.

## Expected behavior

At the worker's final stop, children with no stop event should be judged through the same absent-child proof that `recheck-completion` uses, so the phase closes by itself. If they can't be judged, a notice should name the suspended conditions and the exact `recheck-completion` replay command.

## Urgency

The phase stalls with no signal while the finished work sits verified. The orchestrator has no way to tell this apart from live work, and may hand-edit state, re-enter the blueprint, or rerun a long research phase (this one ran about 36 minutes). Workaround: run `recheck-completion.ts` with the attempt selector it prints for `--step <phase>`.

## Suspected cause

Supported hypothesis. `subagentstop-skill.ts` calls the stop rule without a `childJudge`. `evaluateAgentStopOnMap` then adds `child-not-terminal` for every launched child whose ledger holds no terminal stop, so harness-crashed children keep the parent `suspended`. The suspended branch only calls `recordSuspendedStop` and returns `'suspended'`, emitting nothing. A `childJudge` and absent-child proof exist, but only `recheck-completion.ts` passes them. In this consumer copy, `suspended_stop` is read only by `hook-state-core.ts`, `hook-state-tracking.ts` and `recheck-completion.ts`. No userprompt or notice module reads it, and `userprompt/userprompt-controls.ts` has no `suspended` handling.

View: both (reporter observation, agent inspection).

Files read: `.claude/hooks/posttool/subagentstop-skill.ts` lines 100-140, `.claude/hooks/infrastructure/hook-state-tracking.ts` lines 1870-1950, the header of `.claude/hooks/scripts/recheck-completion.ts`, and the workspace `.hook-state.json` (`skill_dispatches`, `agent_lifecycle`, `pending_skill_stops`). These are a consumer snapshot installed by the framework, not the destination source.

Not inspected: whether a later hook (for example a completion-notice path outside `userprompt/`) is meant to surface `suspended_stop` records. If one exists and should have fired, this is a notice-delivery defect rather than a missing judge.

Related reports:
- Tamdoma/tamdoma-framework#466: same harness-ended child pattern, closed. Its fix covers the recheck path. This report is about the automatic stop path.
- Tamdoma/tamdoma-framework#567: open launches on an ended child block recheck, closed.
- Tamdoma/tamdoma-framework#342 and #513: children stuck not-terminal, closed.
- Tamdoma/tamdoma-framework#361: parent stops stuck suspended after child entries expire, closed.

Searched Tamdoma/tamdoma-framework, all states: `--author @me` created since 2026-11-15 (limit 30), "subagentstop-skill suspended" (limit 10), "child-not-terminal" (limit 8), "harness-ended child" (limit 8).

## Source: Tamdoma/tamdoma-framework#688

# Effort guard reports model-mismatch when a worker transcript contains a "<synthetic>" assistant turn, blocking every later dispatch until the finished batch is re-run

Source: Tamdoma/tamdoma-framework#688
URL: https://github.com/Tamdoma/tamdoma-framework/issues/688

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

In a satellite-network-v2 `content-writing` run, batch b19 (`meta-batch-slot-8`, worker `write-satellite-batch`, expected `claude-sonnet-5-5` / `high`) finished `DONE` with complete coverage. Its effort-evidence record listed `observed.models` with about 20 `claude-sonnet-5-5` entries and one `<synthetic>` entry. The completion hook reported `EFFORT_UNVERIFIED`, and the next Skill dispatch was refused:

```
[tamdoma][BLOCK][effort-failure] Effort failure for meta-batch-slot-8 (...:toolu_01SEKMJV943mr7Tkf7MN6AQ9): mismatch. Re-run skill "meta-batch-slot-8" phase "content-writing" to clear.
```

Every new dispatch stayed blocked until b19 was re-dispatched on the same slot. The rerun found all 8 pages already written and only re-verified them, which cleared the block.

## Location

`.claude/hooks/infrastructure/effort-evidence.ts` (`collectObserved`, `mismatchReason`) and `.claude/hooks/infrastructure/effort-guard.ts` (`classifyEvidence`), on the Skill lane for pooled batch slots (`meta-batch-slot-*`).

## Reproduction

1. Dispatch a forked batch worker whose transcript ends up with an assistant entry whose `message.model` is `<synthetic>`. Claude Code writes these for internal retry and error turns, which happens during long runs.
2. The worker finishes normally.
3. The effort evidence records a mismatch, and every later Skill dispatch is blocked until the same slot and phase is re-run.

Frequency: once in 36 batches in this run.

## Expected behavior

An assistant entry tagged `<synthetic>` is not a model request, so it should not count as an observed model. A run where every real assistant turn used the expected model should verify.

## Urgency

Medium. The whole parallel lane stops until the finished batch is re-dispatched, which costs one full worker run (about 127K tokens here) with no content change. The workaround is to re-run the same handoff on the same slot.

## Suspected cause

`collectObserved` pushes every string `message.model` into `models`, including `<synthetic>`, and sets `assistantMessages` to the count of all assistant entries. `classifyEvidence` and `mismatchReason` then require every entry in `models` to equal `expected.model`, so a single `<synthetic>` entry makes `modelsOk` false.
Whose view: agent.
Files read: `.claude/hooks/infrastructure/effort-guard.ts` (lines 168-180) and `.claude/hooks/infrastructure/effort-evidence.ts` (lines 288-315) in the consumer checkout at framework release 9c8aae0f4eb315335b450774c6af05394271887b. This is an installed consumer copy, not the destination source.
Not inspected: whether `efforts` and `hostVersions` are also absent on `<synthetic>` entries. If they are, the length checks would fail as well, which the fix would need to cover. Also not inspected: the raw transcript line itself (subagent transcript `agent-ac4a7566fa9e8b41b.jsonl`).
Related reports: Tamdoma/tamdoma-framework#104, #86 and #324 are different effort-failure causes (pinned inline effort, synchronous fork completion, multiple mismatches) and are closed. #361 covers deferred EFFORT_UNVERIFIED after child lifecycle expiry. None cover `<synthetic>` entries. Searched: repo Tamdoma/tamdoma-framework, queries "synthetic effort", "effort mismatch synthetic", "EFFORT_UNVERIFIED", "effort-failure", "effort-evidence synthetic", "effort evidence model", state all, limit 5 to 10, plus the filing account's reports since 2026-11-16.

## Source: Tamdoma/tamdoma-framework#691

# Every write-satellite-content display-copy dispatch stops GATE_UNRUN although home-display-complete ran and passed; the gate run is recorded under phase "direct-mode" (suspected key mismatch)

Source: Tamdoma/tamdoma-framework#691
URL: https://github.com/Tamdoma/tamdoma-framework/issues/691

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

In blueprint `satellite-network-v2`, phase `network-homepage-design` (network `gill-aesthetic-lodi-ca-2026-11`), `design-prep.ts` emitted 10 display-copy handoffs at `seo/satellite-network/gill-aesthetic-lodi-ca-2026-11/00-network/display-copy-handoffs/site-N.json`. Each has `"mode": "direct"`, skill `write-satellite-content`, route `display-copy`.

Every forked worker ran `check-home-display.ts` and `run-verification-gates.ts`, and the `home-display-complete` gate passed. Even so, all 10 of 10 stops were recorded as:

```
Skill write-satellite-content blocked: GATE_UNRUN — file: none, field: none — verification gates unrun: home-display-; run bun .claude/hooks/scripts/recheck-completion.ts --step write-satellite-content --session <s> --window <handoff> --opened_at <t>
```

The gate id prints truncated as `home-display-`. Running the printed recheck command then passed straight away: `Gate "home-display-complete" passed`, `Deliverable verification passed (5 checks)`, `step 'write-satellite-content' completed`.

In `.spec/workspaces/seo/orchestrator/.hook-state.json`, each `gate_runs` entry for this gate is keyed `write-satellite-content::home-display-complete::direct-mode::site-1::<session>:1795002593922`, with `phase: "direct-mode"` and outcome `passed`.

## Location

- Stop-time completion: `.claude/hooks/posttool/skill-completion.ts`, `consumeVerificationGates` (around lines 995-1040).
- Workflow: `design-satellite-homepage` Phase lane step 3(a), which dispatches the display-copy handoffs on `write-satellite-content`.

## Reproduction

1. Reach `network-homepage-design` for a network whose sites need display copy.
2. Run `design-prep.ts <network_id>` after the network-plan dispatch.
3. Dispatch any emitted `display-copy-handoffs/site-N.json` on `write-satellite-content`.
4. Let the worker run its gates and finish.

Frequency: 10 of 10 dispatches in one session. Sites 1-2 ran in parallel, sites 3-7 ran 5 at a time and sites 8-10 ran 3 at a time. Single-dispatch runs were not tried.

## Expected behavior

The stop-time completer matches a gate run recorded during the dispatch, and the dispatch completes without a manual recheck per site.

## Urgency

Every display-copy unit is shown as blocked and needs one manual `recheck-completion.ts` call, which is 10 per 10-site network. An orchestrator that trusts the blocked notice may rerun the copy or stall the phase. Workaround: run the printed recheck command for each site.

## Suspected cause

Supported hypothesis: `consumeVerificationGates` accepts a recorded run only when `candidate.phase === phase`, where `phase` is the completer's `currentPhase`. The gate runner keyed this direct-mode handoff's run under phase `direct-mode`. The completer at stop most likely uses a different phase value, either the blueprint phase `network-homepage-design` or the step name, so the passed run is never matched and the gate is listed as unrun. `recheck-completion` resolves an identity that matches the recorded run, which would explain why it passes at once. The contributing condition is a `"mode": "direct"` handoff dispatched inside a live blueprint phase. The truncated `home-display-` in the notice may be a second, cosmetic defect in how the notice is built or displayed.

Whose view: agent.

Files read: `.claude/hooks/posttool/skill-completion.ts` (`consumeVerificationGates`, unrun notice around line 359), `.claude/skills/write-satellite-content/verification-gates.json` (`home-display-complete`, routes `display-copy`), and the `gate_runs` entries in `.hook-state.json`. These are the consumer's vendored copies at HEAD 27d008803, not the framework source.

Not inspected: the code path that derives `currentPhase` at SubagentStop for a direct-mode handoff, and the gate runner's phase derivation. Proof that the stop-time `currentPhase` is not `direct-mode` would disprove the hypothesis. The truncation source was not traced.

Related reports: #685 (a forked phase stalls silently at stop; a different mechanism). #563, closed (GATE_UNRUN failure_evidence kept after a passing recheck in the same phase; a different defect). Searched Tamdoma/tamdoma-framework: own reports since 2026-11-16 (all states, limit 30), "GATE_UNRUN direct-mode", "gate unrun recheck-completion" and "display-copy gate" (all states, limit 8).

## Source: Tamdoma/tamdoma-framework#702

# network-homepage-design cannot close with advance-phase --manifest after a normal run: design-prep prunes the dispatched handoff files, and blueprintPhaseRecords skips records whose handoff file is gone, so "matches no admitted record"

Source: Tamdoma/tamdoma-framework#702
URL: https://github.com/Tamdoma/tamdoma-framework/issues/702

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On release `6755826c51e2ea7986a3ed07889efa1b495ba44a`, network `doctor-lanna-manhattan-ny-2026-11` ran the `network-homepage-design` lane as `design-satellite-homepage` SKILL.md describes:

1. `design-prep.ts` emitted `homepage-design-handoffs/network-plan.json`. The plan dispatch passed and was recorded.
2. Prep re-ran and emitted 10 display-copy handoffs, then 10 site design handoffs (`homepage-design-handoffs/site-1.json` … `site-10.json`). All dispatched, passed and were recorded with `record-design-step.ts`.
3. `check-site-design.ts --network` refused sites 5 and 7 (`SITE_PACKAGE_TEXT_REPEAT`). Prep emitted repair handoffs `site-5.json` and `site-7.json`. Both passed, and the network pass then exited 0.
4. Prep re-ran and emitted nothing: `{"design_handoffs":[],"network_plan_handoff":null,...}`. `homepage-design-manifest.yaml` now holds `units: []`, and `homepage-design-handoffs/` is empty.

The documented close then refused:

```
$ bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest seo/satellite-network/doctor-lanna-manhattan-ny-2026-11/00-network/homepage-design-manifest.yaml
advance-phase: refused: --manifest seo/satellite-network/doctor-lanna-manhattan-ny-2026-11/00-network/homepage-design-manifest.yaml matches no admitted record's inputs.manifest_path for phase network-homepage-design
```

The operator closed the phase with `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`. SKILL.md step 7 names that close only for "prep emits zero handoffs at entry".

## Location

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:231-234` (`pruneHandoffs`), calls at `:481` and `:834`
- `.claude/workflow/scripts/advance-phase.ts:150-170` (`blueprintPhaseRecords`), `:470-490` (`checkManifestRule`)
- `.claude/skills/design-satellite-homepage/SKILL.md` Phase lane steps 1-7
- Blueprint `seo/satellite-network-v2`, phase `network-homepage-design`

## Reproduction

1. Run `network-homepage-design` on a network through plan, display copy and site designs, so that prep's last run emits zero handoffs.
2. Run `advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.
3. It refuses with "matches no admitted record's inputs.manifest_path". Seen once, on the only full run.

## Expected behavior

Not provided.

## Urgency

The phase cannot close through its documented path after a normal, fully passing run. The workaround is the zero-handoff-at-entry close through `enter-blueprint --at network-build`, which skips the manifest coverage check. Claude Code's auto-mode classifier blocked that command as undermining oversight until the operator approved it.

## Suspected cause

Supported hypothesis: `pruneHandoffs` deletes every handoff JSON that the current prep run did not emit ("Prune stale files so a dir-scanning lane never relaunches work"). `blueprintPhaseRecords` builds the phase's records from `state.skill_dispatches` only where `parseHandoffFile(record.handoff_path)` still parses, so every record whose handoff was pruned drops out. Once the final prep emits nothing, no record remains, and `checkManifestRule` finds no record naming the manifest. Contributing: the network-plan handoff, the one whose `inputs.manifest_path` names `homepage-design-manifest.yaml`, is pruned on the first prep after the plan dispatch.

View: agent (from reading the scripts against the observed refusal).

Files read: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:220-240`, `.claude/workflow/scripts/advance-phase.ts:150-170` and `:440-500`, `.claude/skills/design-satellite-homepage/SKILL.md:40-56`, `homepage-design-manifest.yaml`. These are the consumer's installed copies from release `6755826`, not the destination source.

Not inspected: whether the site design handoffs also carry `inputs.manifest_path`, and whether a run that ends with a non-empty last prep closes correctly.

Related reports: Tamdoma/tamdoma-framework#563, #413, #429, #439 (closed; other close-path failures of the same phase, different mechanisms), #459 (closed; `blueprintPhaseRecords` blueprint identity match). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-16 (limit 30), "design-prep prune handoffs", "matches no admitted record", "homepage-design-handoffs deleted", "network-homepage-design advance-phase manifest" (limit 5-6). No covering report found.

## Agent findings

none yet
