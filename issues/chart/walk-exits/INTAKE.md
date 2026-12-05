# Intake: walk-exits

## Scope

Shared opening chart for the 2026-12-03 door session (Full autopilot). Holds the session's signposts original and the shared opening map over #1002-#1010. After the map it keeps the walk-blocker reports #1010, #1003 and #1005, and #1002, which closes at its handoff review. #1004, #1006, #1007, #1008 and #1009 move to their own charts with their sources copied verbatim there. Destination repo: framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1002
- GitHub: Tamdoma/tamdoma-framework#1003
- GitHub: Tamdoma/tamdoma-framework#1005
- GitHub: Tamdoma/tamdoma-framework#1010
- Operator: 2026-12-03 chart-issues door message (switch-on)

## Source: operator 2026-12-03 chart-issues door message

I just pulled a new set of issues. Consolidate all of them and turn them into charts. use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective. Full autopilot mode.

## Source: Tamdoma/tamdoma-framework#1002

# mockup-paragraph-coverage misses label:value copy when the mockup renders label and value as separate elements

Source: Tamdoma/tamdoma-framework#1002
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1002

Origin repo: Tamdoma/stopsol

Unverified intake.

## Observation

Stopsol patched `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` locally (commit `2564e34e7`, 2026-10-19) because mockup paragraph coverage reported writer copy as missing when the copy joins a label to its value with `:`, `,` or `;` (for example `Phone: 01 234 5678`) and the mockup renders the label and value as separate elements without the separator.

Local change:

```diff
 export function normalizeText(text: string): string {
-  return stripOuterPunctuation(stripMarkdown(text).replace(/\s+/g, ' ').trim().toLowerCase());
+  // Separator punctuation joins a label to its value; markup renders that pair as separate elements without it.
+  return stripOuterPunctuation(stripMarkdown(text).replace(/[:,;]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase());
 }
```

Release `69d361802` still has the original `normalizeText`, and no other separator handling was found in the library. This came up while sorting Stopsol's local framework edits for `framework:update` (#956). It is the only one of 90 local edits that the release does not cover in some form.

## Location

`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` `normalizeText`, used by mockup content coverage during the Stopsol `local-business-website` mockup phases.

## Reproduction

Writer copy with a `Label: value` line, mockup HTML with `<span>Label</span><span>value</span>`, then run mockup paragraph coverage. The exact command and failing output were not kept. Not provided.

## Expected behavior

Label and value copy rendered as separate elements counts as covered.

## Urgency

False "missing paragraph" findings on contact and spec blocks. The workaround was the local patch above, which `framework:update --overwrite` removes.

## Suspected cause

- `normalizeText` keeps `:`, `,` and `;` inside the string, so the writer text `label: value` never matches the rendered text `label value`. Contributing: the sibling library render-paragraph-coverage got separator fixes (#767, #771), but this library did not.
- Whose view: agent, from the local diff.
- Files read: the local and release `normalizer.ts`. Callers were not inspected.
- Would disprove: a release caller that strips separators before calling `normalizeText`.
- Related reports: #767 and #771 (closed, the same separator class in render-paragraph-coverage, a different library), #956 (closed, the framework:update sort that surfaced this). Searched Tamdoma/tamdoma-framework, all states: "mockup paragraph normalizer" (limit 4), "mockup-paragraph-coverage label value" (limit 5).

## Source: Tamdoma/tamdoma-framework#1003

# Satellite pre-deploy dilutor swap: a withdrawn dilutor with no fitting replacement is rejected NO_REPLACEMENT_CHOSEN and nothing removes the dead link, so content-verify keeps reopening it

Source: Tamdoma/tamdoma-framework#1003
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1003

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

In network `nbco-academy-st-johns-fl-2026-12`, flrules.org returned 522 for about 2 hours, so the operator withdrew 6 dilutor URLs with `predeploy-dilutor-swap.ts` (flrules ChapterHome 61G5-22, ruleNo 61G5-32.001, 61G5-22.017, 61G5-20.002, 61G5-22.015, and catalog.fscj.edu/programs/5101). For several pages no candidate fit, so the dilutor-choice worker returned `dilutor_url: null`. content-verify recorded each as rejected `NO_REPLACEMENT_CHOSEN`, but the withdrawn URL stayed in `site-N/04-content/dilutors.json` and in the page bodies, and no repair was opened to drop the link and reword the sentence. The next verify run raised the same dilutor refresh again, so the walk could not pass content-verify.

## Location

`write-satellite-content` content-verify, pre-deploy dilutor pass (`verify-network.ts` `applyDilutorResolutions`), after `predeploy-dilutor-swap.ts` withdrawal. Sites 2 and 3 of the network above.

## Reproduction

1. Withdraw a dilutor URL with `predeploy-dilutor-swap.ts` where no remaining candidate fits the page.
2. Run the dilutor-choice unit; it returns `null`.
3. Rerun content-verify. The idea is rejected `NO_REPLACEMENT_CHOSEN`; the URL is still planned and linked, and the refresh is raised again.

Seen on every affected page in this run.

## Expected behavior

A null choice for a withdrawn URL should lead to the link being removed: the dilutors.json row dropped and a page repair opened to remove the link and reword, instead of a reject that leaves the dead URL planned.

## Urgency

Blocks the walk at content-verify with no repair path. Workaround used: hand-edit `dilutors.json` with jq to remove the withdrawn rows (backups kept), after which verify raised `outbound_link_unplanned` link repairs, and a batch repair round removed the links. Verify then passed.

## Suspected cause

Agent view, supported by code read. `applyDilutorResolutions` (`.claude/skills/write-satellite-content/scripts/verify-network.ts:1200-1220`) handles a null choice only by writing a `rejected` / `NO_REPLACEMENT_CHOSEN` outcome. It does not touch `dilutors.json` or the page, so the withdrawn URL stays in the plan. `subroutines/units/dilutor-choice.md:28` states that `null` "rejects only this idea", and `finalize-network.ts:295` has the same reject. Nothing downstream turns that reject into a link removal for a URL that `predeploy-dilutor-swap.ts` already withdrew for good.
Files read: `verify-network.ts` around 1195-1225, `dilutor-choice.md:28`, grep hits for `NO_REPLACEMENT_CHOSEN` (`update-cycle.ts:10`, `finalize-network.ts:295`). Installed framework copy in the consumer repo, not verified against the destination source.
Not inspected: how verify re-raises the refresh after a reject, and `predeploy-dilutor-swap.ts` withdrawal internals.
Related reports: Tamdoma/tamdoma-framework#573 and #624 (closed, other predeploy-dilutor-swap gaps), #998 (provider sites bound as dilutors, which led to the catalog.fscj.edu withdrawal). Searched `NO_REPLACEMENT_CHOSEN` and `dilutor swap withdrawn`, all states, limit 10, plus own reports since 2026-11-30.

## Source: Tamdoma/tamdoma-framework#1005

# build-providers.ts --check reports MISSING provider-observations.json (exit 3) for paths it cannot resolve, so arch-discover-providers reruns full provider research

Source: Tamdoma/tamdoma-framework#1005
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1005

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

On 2026-12-02, after excluding a provider on network `360wellness-houma-la-2026-12`, I ran the provider preflight from the skill directory with the handoff's repo-relative paths. SKILL.md step 2 and `subroutines/finalize/build-providers-file.md` ("Run from the skill directory") both show it run this way. It printed `MISSING provider-observations.json` and exited 3, although the file exists. A path that does not exist at all gives the same verdict:

```
$ cd .claude/skills/arch-discover-providers
$ bun scripts/build-providers.ts --check --network-config /nonexistent/x.json --output-dir /nonexistent/out
MISSING provider-observations.json
exit=3
```

SKILL.md step 2 routes exit 3 to `discovery/search-providers`, which is a full WebSearch session plus blepsis Maps reads.

The sibling `build-pools.ts` resolves paths in a different way:
- With the same repo-relative arguments from the skill directory, it halts `POOLS_SCHEMA_INVALID: input file not found: .spec/.../satellite-network-config.json`.
- With cwd-relative `../../../seo/...` arguments, it reads the config against cwd but reads `providers.json` against the project root, and fails with `ENOENT /home/rudi/seo/.../00-network/providers.json`.

## Location

`.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`--check`), `scripts/build-pools.ts`, `SKILL.md` step 2, `subroutines/finalize/build-providers-file.md` and `subroutines/finalize/build-pools-file.md`.

## Reproduction

Run the command above from `.claude/skills/arch-discover-providers`. It happens every time.

## Expected behavior

A `--network-config` or `--output-dir` that cannot be read should fail as a path error, not as an exit-3 MISSING verdict. Both scripts should resolve paths the same way their subroutines document.

## Urgency

A wrong path quietly sends the agent into a full provider re-research. That costs a WebSearch session and Maps reads, and it competes for the shared blepsis browser (#959). The workaround is to pass absolute paths.

## Suspected cause

- **Hypothesis (agent's view):** `--check` treats an unreadable output directory as "observations not yet researched" and does not first confirm that the config and output paths exist. `build-pools.ts` resolves some inputs against cwd and others against the project root.
- **Files read:** `SKILL.md` lines 121–128, `build-pools-file.md` lines 11–35, `build-providers-file.md` line 21, `build-providers.ts` lines 409–413.
- **Not inspected:** the exact order of reads inside `build-providers.ts --check`.
- **Related reports:** none found. Searched Tamdoma/tamdoma-framework, all states, with "build-providers check MISSING", "build-providers.ts path", "provider-observations missing", "build-pools providers.json path" and "arch-discover-providers skill directory relative".

## Source: Tamdoma/tamdoma-framework#1010

# Satellite content-writing cannot close after a batch worker hands back DONE with its own background shell running: the EFFORT_UNVERIFIED deferral survives TaskStop and a covering round-2 rewrite

Source: Tamdoma/tamdoma-framework#1010
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1010

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

Framework release `d49e41910178a05818b0b627a1c7de33f9e22a2a`, blueprint `satellite-network-v2`, network `good-gene-chester-nj-2026-12`, phase `content-writing`, 2026-12-02.

1. Round-1 batch b4 (`write-satellite-batch` via `meta-batch-slot-9`, worker `a6fa19e7b7887e835`, handoff `content-handoffs/round-1/content-good-gene-chester-nj-2026-12-r1-b4.json`) returned `DONE`, `Coverage: complete`. The task notification said the agent "stopped with background work of its own still running". Its log lists 6 site-2 units as `done`, and all 6 page and evidence files exist.
2. No unit-outcome record was written for those 6 units, so `batch-lane.ts sync` reported `237 complete / 6 pending`. A later notice read `Skill write-satellite-batch blocked: EFFORT_UNVERIFIED ... progression deferred`, and `held-files.ts` listed the 6 page paths as held by an overlapping dispatch.
3. A round-2 `batch-lane.ts rewrite --units <the 6 ids>` dispatch (`r2-b4`) completed. `sync` then reported `243 complete`.
4. `advance-phase.ts --from content-writing --manifest <manifest>` refused, first with `unfinished dispatch records ... (worker a6fa19e7b7887e835 still running)`.
5. After harness `TaskStop a6fa19e7b7887e835` (success), it refused with `deferred_progressions <session>:toolu_01VADUKrvf6Hji7NsRNLCivk for phase content-writing (units: the 6 site-2 ids)`.
6. `recheck-completion.ts --step content-writing --session <s> --window <r1-b4 handoff> --opened_at 1796246678105` printed `unresolved: background shell b9wt127tk still running`. `TaskStop b9wt127tk` returned `No task found` (the shell belonged to the worker).
7. `effort-evidence-reconcile.ts` returned `{"<key>": "still-unverified"}`.
8. With operator approval, the single `deferred_progressions` entry was deleted by hand from `.spec/workspaces/seo/orchestrator/.hook-state.json` (backup kept). `advance-phase` then moved `content-writing -> content-finalize`.

## Location

- `.claude/hooks/posttool/posttool-taskstop-skill.ts` (TaskStop completion)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`evaluateAgentStopOnMap`, `shell-running` from the stop's `background_tasks`)
- `.claude/hooks/scripts/recheck-completion.ts`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`
- `.claude/workflow/scripts/advance-phase.ts` (`deferred_progressions` refusal)

## Reproduction

A parallel `write-satellite-batch` worker launches a background Bash, writes its pages and log, and hands back DONE while the shell still runs. Then TaskStop the worker, re-dispatch the same units with `batch-lane.ts rewrite --units`, and try `advance-phase`. Seen once in 36 batch dispatches.

## Expected behavior

Once the worker is stopped, or a later same-skill dispatch completes current outcomes for the same units, the deferral clears or is superseded and the phase closes without hand-editing hook state.

## Urgency

Blocks the blueprint at a parallel phase close with no sanctioned exit. The only workaround found was deleting the `deferred_progressions` entry from `.hook-state.json` by hand.

## Suspected cause

`posttool-taskstop-skill.ts` calls `completeDispatch` with `evidenceSource: 'taskstop'`. The dispatch had apparently already completed with its progression deferred as EFFORT_UNVERIFIED, so the TaskStop completion did not re-judge the deferral. `recheck-completion.ts` then re-judges the stop snapshot recorded while the shell was running (`hook-state-tracking.ts` takes `shell-running` from the stop's `background_tasks` status), so it can never resolve once the shell's owner is gone. `advance-phase.ts` lists every `deferred_progressions` entry whose handoff phase matches. Only design-selection retirement (`signalOriginRetired`) exempts one, so a superseding rewrite covering the same units does not clear it. This is the same frozen-snapshot pattern as #514 and #534, reached here through the deferred-progression (EFFORT_UNVERIFIED) path instead of an open dispatch record.
Whose view: agent.
Files read (installed consumer copies at release d49e4191, not verified against upstream main): `posttool-taskstop-skill.ts`, `hook-state-tracking.ts` around `evaluateAgentStopOnMap` and `queueShellStallNotice`, the header of `recheck-completion.ts`, the header of `effort-evidence-reconcile.ts`, `advance-phase.ts` around the `deferred_progressions` refusal.
Not inspected or would disprove: whether `completeDispatch` re-judges an already-completed dispatch's deferral on a TaskStop event, and why the worker's effort evidence rebuilt as unverified. The worker transcript was not read.
Related reports: Tamdoma/tamdoma-framework#514 (closed, ended background shells kept as running in `suspended_stop`), #534 (closed, killed dispatch after a session restart shows its shell as still running), #858 (open, a network-build wait loop that really never ends). Searched Tamdoma/tamdoma-framework, all states, for "deferred_progressions shell" (limit 10, none found) and "recheck-completion background shell" (limit 10), plus the filing account's reports since 2026-11-30 (limit 30).

## Agent findings

- "A new set of issues" read by A as the nine reports with no owner after the 2026-12-03 pull: #1002-#1010. The other unowned lines in `akrogon status --reports` (#795, #809, #810, #811, #848, #855, #856, #858) belong to ended charts whose wait lines name operator needs N5-N9 (ownerless-reports, carried in issue-loops signposts); they are recorded only. #650, #936, #959 are owned by open charts and #723 by an akrogon leaf.
- No pulled seed among #1002-#1010 holds an `## Operator decision` section. Seeds #795, #809, #810, #811, #936 hold one but are outside the handed list.
