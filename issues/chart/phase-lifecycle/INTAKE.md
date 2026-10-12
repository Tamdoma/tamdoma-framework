# Intake: phase-lifecycle

## Scope
Workflow phases advance truthfully: shared promotion completes under the `.spec` ignore policy, a step commit holds only that step's changes, a host reminder does not fail fork context delivery, and CHECKPOINT OVERRIDE: SKIP moves the phase it says it moves.

Settled without a fork (A,B): #225 context delivery treats a recognized host-only reminder consistently in both candidate counting and first-entry ordering, still fails on two real prompts, corrupt fingerprints and missing pages, and does not skip every `isMeta` entry (the real prompt is meta too, `context-delivery.ts:72`). SubagentStop stays the completion owner per skill-fork-lifecycle; Read acknowledgment is not a completion channel.

Grouping approved by operator 2026-10-12 ("1a"): seven charts from the 17 reports pulled 2026-10-12.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#217
- GitHub: Tamdoma/tamdoma-framework#223
- GitHub: Tamdoma/tamdoma-framework#224
- GitHub: Tamdoma/tamdoma-framework#225
- GitHub: Tamdoma/tamdoma-framework#229
- Operator: 2026-10-12 chart-issues door

## Source: Tamdoma/tamdoma-framework#217
# Shared promotion fails on gitignored .spec/, so promoting phases never auto-advance

Source: Tamdoma/tamdoma-framework#217
URL: https://github.com/Tamdoma/tamdoma-framework/issues/217

Unverified intake.

## Observation
Shared promotion always fails in consumer projects, so phases that promote deliverables never auto-advance.

`.claude/hooks/infrastructure/shared-promotion.ts:285` runs `git add -A -- <localRoot> <sharedRoot>` without `-f`. The framework's own `.gitignore` (line 4) ignores `.spec/` ("framework repo tracks nothing under it").

The files were moved to `.spec/shared/deliverables/seo/technical-seo-audit/yourcomfortfirst-com/`, then the hook logged:

```
[shared-promotion-failed] Shared promotion failed for .spec/workspaces/seo/deliverables/seo/technical-seo-audit: The following paths are ignored by one of your .gitignore files:
.spec
hint: Use -f if you really want to add them.
```

Posttool then returned blocked (`posttool-core.ts:231-237`) and the phase did not advance.

## Location
Blueprint `technical-seo-audit`, phase `seo-analysis` (skill `test-audit-technical-seo`), framework release 99989318d, consumer project. Hook: `.claude/hooks/infrastructure/shared-promotion.ts`.

## Reproduction
1. Run the `technical-seo-audit` blueprint in a consumer project with the framework `.gitignore`.
2. Complete phase `seo-analysis` so its deliverables are promoted to `.spec/shared/`.
3. The promotion's `git add` fails on the ignored `.spec/` path, and the phase stays unadvanced.

Observed on 2026-10-10. Not provided whether it happens every time, though the `.gitignore` rule applies to every consumer.

## Expected behavior
Promotion succeeds (or skips staging for ignored paths) and the phase auto-advances.

## Urgency
Every blueprint phase whose deliverables are promoted needs a manual advance. Workaround: `bun .claude/workflow/scripts/advance-phase.ts --from <phase>` (exit 0).

## Source: Tamdoma/tamdoma-framework#223
# Checkpoint gate is never armed after a background (context: fork) checkpoint phase finishes, so the phase does not advance (regression of #30?)

Source: Tamdoma/tamdoma-framework#223
URL: https://github.com/Tamdoma/tamdoma-framework/issues/223

Unverified intake.

## Observation
A `checkpoint: true` blueprint phase whose skill runs as a background `context: fork` worker finished with `result: DONE`. The orchestrator then read the full execution log with the Read tool. Afterwards, `.spec/workspaces/seo/orchestrator/.hook-state.json` still had `checkpoint_gate: null` and `pending_halt: null`. Workspace `state.md` still had `phase: backlink-preflight` and `current_phase_index: 0`.

The user's approval message ("I approve") therefore had no gate to clear. `bun .claude/workflow/scripts/advance-phase.ts --from backlink-preflight` refused with:

```
advance-phase: refused: phase backlink-preflight is a checkpoint phase: it advances on the operator approval path (checkpoint approve), not advance-phase.ts
```

So the phase cannot advance through any sanctioned path. The orchestrator worked around this by calling `setCheckpointGate(...)` and then `resolveCheckpointGate({ action: 'approve' })` from `hook-state` in a one-off bun script. That advanced the phase to `backlink-pull` and also fired the step commit.

The same symptom happened earlier in the same project on the `technical-seo-audit` blueprint: its manual `seo-review` checkpoint never had a gate armed, and the state was advanced by hand.

Issue #30, which describes background launches never running gates or advancing the phase, is closed.

## Location
Blueprint `seo/backlink-portfolio-audit`, phase `backlink-preflight` (index 0, `checkpoint: true`), skill `test-audit-backlink-portfolio`, scope `setup`, dispatched with the `Skill` tool and handoff `/.spec/workspaces/seo/orchestrator/handoffs/2026-10-10T18-30-00Z__backlink-preflight.json`. The skill launched in the background ("forked execution, running in the background"). Hooks involved: `posttool-skill` and `posttool-read` (deferred gate and progression work), `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/workflow/scripts/advance-phase.ts`.

## Reproduction
1. `bun .claude/workflow/scripts/enter-blueprint.ts backlink-portfolio-audit`
2. Dispatch phase 0 with the `Skill` tool. It launches in the background.
3. Wait for the task notification. The log has `result: DONE`.
4. Read the full log with the Read tool. The pending-log-read gate clears.
5. Check `.hook-state.json`. `checkpoint_gate` is null and the phase is unchanged.

Seen once on this phase on 2026-10-10, and in the earlier technical-seo-audit run in the same consumer.

## Expected behavior
After the background worker's log lands and is read, the deferred post-skill work runs: the checkpoint gate is armed for `checkpoint: true` phases, so the user's approval clears it and advances the phase, just as a foreground run would.

## Urgency
Every checkpoint phase dispatched in the background stalls. The only way forward is to edit hook state or `state.md` outside the sanctioned approval path, which the progression guards exist to prevent. Workaround: arm and resolve the gate through `hook-state` functions in a one-off script.

## Source: Tamdoma/tamdoma-framework#224
# Step commit stages pre-existing untracked files the skill never wrote when a phase declares a directory deliverable_dir

Source: Tamdoma/tamdoma-framework#224
URL: https://github.com/Tamdoma/tamdoma-framework/issues/224

Unverified intake.

## Observation
When the `backlink-preflight` checkpoint was approved, the step commit created local commit `b51d177` ("backlink-portfolio-audit: backlink-preflight done (1/5)"). It contained 463 files:

- 2 files the phase actually produced: `seo/robertbpayne.com/backlink-pulls/2026-10-10T18-30-00Z/manifest.json` and `seo/robertbpayne.com/target-vocabulary.yaml`
- 461 pre-existing untracked files from an unrelated project under `seo/satellite-network/fredericksburg-hvac-2026-q3/` (site build `dist/` output, audit reports, `09-network/` JSON). The skill never touched these.

The handoff's `outputs.deliverable_dir` was `/seo/`. That was the only value that passed output-parity, because of the `<site-slug>` placeholder problem in #222. The step commit appears to treat every untracked or changed file under the declared directory as a step output.

The commit was not pushed. The user removed it with `git reset --mixed HEAD~1`, and the consumer disabled automation with `.spec/orchestrator/git-config.yaml` set to `git_automation: { enabled: false }`.

## Location
`.claude/hooks/infrastructure/step-commit.ts` (called from checkpoint approval in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`). Blueprint `seo/backlink-portfolio-audit`, phase `backlink-preflight`, skill `test-audit-backlink-portfolio`. Handoff `/.spec/workspaces/seo/orchestrator/handoffs/2026-10-10T18-30-00Z__backlink-preflight.json`.

## Reproduction
1. Have unrelated untracked files under the workspace artifact root (`seo/`).
2. Dispatch a phase whose handoff declares `outputs.deliverable_dir: /seo/`.
3. Approve the checkpoint so the step commit fires.
4. Run `git show --stat HEAD`. The unrelated untracked files are in the commit.

Seen once on 2026-10-10.

## Expected behavior
A step commit includes only the files the step wrote or changed, not every untracked file that happens to sit under a declared output directory.

## Urgency
It silently commits unrelated, possibly unfinished work from other projects, which is easy to push by accident. Combined with #222, it affects every backlink-portfolio-audit phase in a consumer that has other work under `seo/`. Workaround: disable git automation in `.spec/orchestrator/git-config.yaml` and commit by hand.

## Source: Tamdoma/tamdoma-framework#225
# Forked skill runs fail context-delivery with "prompt-ambiguous (more than one candidate prompt)" when the host adds an "Other agents active" system-reminder, so checkpoint gates never arm

Source: Tamdoma/tamdoma-framework#225
URL: https://github.com/Tamdoma/tamdoma-framework/issues/225

Unverified intake.

## Observation
A forked blueprint skill run (`test-audit-backlink-portfolio`, scope `setup`) completed normally and wrote a `DONE` log. On completion, `skill-completion.ts` recorded this on the dispatch:

```
failure_evidence: "context-delivery prompt-ambiguous (more than one candidate prompt)"
```

Gates and progression were skipped. No `checkpoint_gate` was armed for the checkpoint phase `backlink-preflight`, `state.md` stayed at index 0, and the operator could not approve the checkpoint. The same thing happened on two consecutive runs.

The fork's transcript has two sidechain user entries before the first assistant entry:
1. The skill-injected prompt (`isMeta: true`, starting "Base directory for this skill: ...").
2. A host-injected entry (`isMeta: true`) whose whole text is a single block:
   ```
   <system-reminder>
   Other agents active in this session, addressable via SendMessage({to: name, message}): main, test-audit-technical-seo.
   </system-reminder>
   ```

`isPromptCandidate` in `.claude/hooks/infrastructure/context-delivery.ts` counts both, so `firstPrompt` returns `prompt-ambiguous`. Earlier forked runs in the same session (`test-audit-technical-seo`, before any other agent existed) did not show this.

## Location
Consumer repo on release `99989318`, workspace `seo`, blueprint `backlink-portfolio-audit`, phase `backlink-preflight`. Files: `.claude/hooks/infrastructure/context-delivery.ts` (`isPromptCandidate`, `firstPrompt`) and `.claude/hooks/posttool/skill-completion.ts` (outcome evaluator, class 0).

## Reproduction
1. In one session, run a forked handoff skill so that a named agent exists (for example `test-audit-technical-seo`).
2. Dispatch another forked handoff skill for a checkpoint phase in the same session.
3. On completion, the dispatch record shows `failure_evidence: context-delivery prompt-ambiguous (more than one candidate prompt)`, and no checkpoint gate is armed.

This happens every time once another agent is listed in the session.

## Expected behavior
Host system-reminder entries are not counted as prompt candidates. A completed forked run arms its checkpoint gate and progression as usual.

## Urgency
Blueprints stall at checkpoint phases in any session that already ran another agent, even though the skill output is valid. Workarounds: start a fresh session, or locally exclude user entries made of a single `<system-reminder>` block from `isPromptCandidate`. Existing `context-delivery` tests still pass with that change, and the failing transcript then checks `ok`.

## Source: Tamdoma/tamdoma-framework#229
# CHECKPOINT OVERRIDE: SKIP says "Next phase may proceed" but never advances the phase, so later phase runs are never credited and the blueprint stalls

Source: Tamdoma/tamdoma-framework#229
URL: https://github.com/Tamdoma/tamdoma-framework/issues/229

Unverified intake.

## Observation
Sending `CHECKPOINT OVERRIDE: SKIP` at a checkpoint returns:

```
Checkpoint override accepted for "<phase>". Next phase may proceed.
```

(`.claude/hooks/userprompt/userprompt-controls.ts:204-219`). `setCheckpointOverride` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:450`) only sets `checkpoint_gate.override` and `overrideAt`. Unlike approve, it never advances `current_phase_index`.

The next phase's skill can then be dispatched and run while `state.md` still shows the checkpoint phase. Posttool auto-advance (`.claude/hooks/posttool/posttool-core.ts`, around line 355) only credits a dispatch for the current phase slot that opened after phase entry, so that next-phase run is never credited. A later Approve moves the phase forward one step, but runs that already finished stay uncredited. Every later phase is also uncredited, and the blueprint stalls.

There is no sanctioned recovery. `.claude/workflow/scripts/advance-phase.ts` only handles parallelizable and `repairs_with` phases, and a guard blocks hand edits to `state.md` phase fields. The only way forward is to re-run the finished phases.

Related but distinct: #223 (gate never armed after a forked checkpoint phase). A search found no existing report of SKIP not advancing the phase.

## Location
Consumer repo, workspace `seo`, blueprint `backlink-portfolio-audit`, user control `CHECKPOINT OVERRIDE: SKIP`. Files: `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/workflow/scripts/advance-phase.ts`.

## Reproduction
Seen once on 2026-10-10:
1. Send `CHECKPOINT OVERRIDE: SKIP` at the `backlink-preflight` checkpoint.
2. Dispatch and run `backlink-pull`. It finished DONE and used 6990 Ahrefs units.
3. Send Approve. The phase moves to `backlink-pull`.
4. Dispatch and run `backlink-analysis`. It finished PARTIAL.
5. `state.md` stays at `phase: backlink-pull`, `current_phase_index: 1`, with `checkpoint_gate` null.

## Expected behavior
Not provided. The reply says "Next phase may proceed", but the phase never advances.

## Urgency
The blueprint stalls with no sanctioned way to recover. Recovering means re-running the finished phases. In this case that would spend about 7000 Ahrefs units again, because `unit-outcomes.json` records no completed units. The workaround used here was to drop the remaining workflow steps and use the deliverables directly.

## Source: operator 2026-10-12
46 new issues pulled. We need to consolidate and chart them out. Are they all new? When were they submitted? Use slot b consultant (active in this herdr tab already)

Slot b  wrote it now, so get it and consolidate

1a | 2a |

## Agent findings
Opening map by A and B at 23cd3d8c9, 2026-10-12: [map-merged](../audit-dispatch-contracts/slots/map-merged.md), [map-A](../audit-dispatch-contracts/slots/map-A.md), [map-B](../audit-dispatch-contracts/slots/map-B.md).

Five reports, four independent leaves; shared hook files do not order them (B).
