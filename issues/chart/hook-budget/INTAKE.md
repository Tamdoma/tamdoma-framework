# Intake: hook-budget

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #476 #479 #488.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#476
- GitHub: Tamdoma/tamdoma-framework#479
- GitHub: Tamdoma/tamdoma-framework#488
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#476

# pretool-skill hook times out (8 s limit) on every Skill dispatch in a long session because reconcileDeniedDispatchesInState re-parses the whole 132 MB transcript

Source: Tamdoma/tamdoma-framework#476
URL: https://github.com/Tamdoma/tamdoma-framework/issues/476

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

In a long orchestration session (transcript `~/.claude/projects/<project>/<session>.jsonl` is 132 MB), every Skill dispatch is now refused with `PreToolUse:Skill hook error: [bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-skill.ts"]: timed out; blocking because onFailure is "block"`. The dispatch was `write-review-copy` with a content-review handoff, and it failed 4 times in a row. The same hook run by hand with the session id and a trivial skill (`admin-project-status`) takes 11.0 s. The limit in `.claude/settings.json` is `"timeout": 8`. The hook state holds only 5 skill_dispatches records for the session.

CPU profile of that hand run (inclusive): main 12.7 s → runAdmission 10.7 s → mutateHookStateStrict 8.5 s → reconcileDeniedDispatchesInState 7.0 s → denialKindsForTranscript 7.0 s → transcriptLines 4.2 s and parseTranscriptLine 2.6 s. The next costs are runEnforcement 2.1 s and buildSkillRegistry 1.8 s.

## Location

`.claude/hooks/infrastructure/hook-state-tracking.ts` `reconcileDeniedDispatchesInState` (line 911) and `denialKindsForTranscript` (line 153), called from `.claude/hooks/pretool/pretool-skill.ts` runAdmission. Hook timeout in `.claude/settings.json` (pretool-skill, `timeout: 8`, `onFailure: "block"`). Release 7427df845aa881b8bb83ffe74e850814d262acca.

## Reproduction

Run a satellite-network blueprint in one session for long enough that the transcript reaches about 100+ MB, then dispatch any skill. Frequency: every dispatch once the transcript is that large. Earlier dispatches in the same session passed.

## Expected behavior

Hook cost does not grow with the transcript size, so long sessions can keep dispatching skills.

## Urgency

Blocks all blueprint progress in the session (no phase can be dispatched). Workaround: start a new session.

## Suspected cause

Supported hypothesis: each dispatch admission scans and JSON-parses the full calling transcript once to find denial kinds for the session's open dispatch records. The cost is linear in transcript size and exceeds the 8 s block-on-failure timeout around 100 MB.
Whose view: agent.
Files read: hook-state-tracking.ts (consumer copy installed by the snapshot updater, not the destination source), settings.json, a CPU profile of pretool-skill.ts.
Not inspected: whether retired or finished dispatch records can skip the scan.
Related reports: #467 (open, slot claims held until TTL; it names a transcript scan as a possible cause at 58.6 MB) and #337 (closed, same rescan cause for slots). This report is the dispatch timeout itself. Searched "denialKindsForTranscript", "pretool-skill timed out", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#479

# pretool-skill takes ~10s in a long session on a large satellite network and exceeds its 8s hook timeout, so every Skill dispatch is blocked

Source: Tamdoma/tamdoma-framework#479
URL: https://github.com/Tamdoma/tamdoma-framework/issues/479

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, release 7427df845, phase network-photo-gate. After a long orchestration session (session transcript 48 MB, 1024 subagent transcripts, `.spec/workspaces/seo/orchestrator/.hook-state.json` 10.6 MB), every Skill dispatch failed with:

```
PreToolUse:Skill hook error: [bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-skill.ts"]: timed out; blocking because onFailure is "block"
```

Run by hand with the same input, the hook takes 10.2s; `.claude/settings.json` gives it `"timeout": 8`. A CPU profile (bun --cpu-prof) of one run shows inclusive time: runAdmission 9.9s; mutateHookStateStrict 5.4s; openDeclaredOutputAuthority 4.8s; reconcileDeniedDispatchesInState / denialKindsForTranscript 2.7s; captureStepBaseline 2.5s (readBaselineBytes 2.0s over the network root); sessionTranscriptEnded 1.9s and transcriptLines/parseTranscriptLine 1.3s; buildSkillRegistry 1.8s; readHookStateFromDisk/parseStateFile 1.4s. Self time is dominated by readFileSync (2.6s) and JSON parse (2.3s).

## Location

`.claude/hooks/pretool/pretool-skill.ts` (runAdmission, leaseAdmission), `.claude/hooks/infrastructure/hook-state-tracking.ts` (denialKindsForTranscript, sessionTranscriptEnded, openDeclaredOutputWindow), step-baseline.ts captureStepBaseline, skill-registry.ts buildSkillRegistry; hook timeout in `.claude/settings.json`.

## Reproduction

Run a satellite network blueprint end to end in one session (hundreds of forked batch dispatches), then dispatch any Skill. Reproduced on every attempt once the session was this large.

## Expected behavior

Admission time stays well under the hook timeout regardless of session length and network size.

## Urgency

Blocks the whole blueprint mid-run. Workaround used: raise the pretool-skill timeout to 20 in `.claude/settings.json` and reload hooks; starting a fresh session would also cut the transcript share (~4.6s). Side effect worth knowing: running the hook by hand with the real session id to diagnose it opens a real dispatch record and declared-output window, which then refuses the actual dispatch as "unfinished dispatch record"; it had to be removed from .hook-state.json.

## Suspected cause

Agent view, from the profile only. Admission rereads and reparses the full session transcript (twice, for denial kinds and transcript-ended checks) and the full 10.6 MB hook state, rebuilds the skill registry from disk, and hashes the whole network root for the step baseline on every dispatch. Each grows with session length or network size; together they cross 8s.

Files read: settings.json hook entry, the CPU profile output; no source files beyond function names in the profile.
Not inspected: whether any of these are cached across calls, how .hook-state.json grows (retired records kept?).
Related reports: none found (Tamdoma/tamdoma-framework, "pretool-skill timeout slow", all states, limit 10).

## Source: Tamdoma/tamdoma-framework#488

# Forked dev-build-astro completions run verification gates inside the 8 s SubagentStop hook timeout, so script-execution, first-paint and lighthouse-floor (60/110/300 s gate timeouts) are killed with no run record and page-assembly-finalize cannot close without recheck-completion

Source: Tamdoma/tamdoma-framework#488
URL: https://github.com/Tamdoma/tamdoma-framework/issues/488

Origin repo: CastrumS/klobuk-website

Unverified intake.

Correction (same reporter, after a follow-up run): the hook that ran the gates for this forked dispatch is the SubagentStop hook, not PostToolUse. `posttool-skill.ts` hands forked completions to the worker's own SubagentStop ("the worker's own SubagentStop completes the dispatch through the shared path"), and `.claude/settings.json` registers `subagentstop-skill.ts` with `"timeout": 8`. Raising the `posttool-skill.ts` timeout to 600 and restarting the session did not change the result: r9 again stopped after schema-conformance. `bun .claude/hooks/scripts/recheck-completion.ts --step development-page-assembly-finalize --session … --window <handoff> --opened_at …` (after the 5-minute claim window) ran all 18 gates, recorded script-execution, first-paint and lighthouse-floor, and the phase closed with `advance-phase.ts` after operator acceptance. Contributing: each replay rebinds the accepted problems to the replayed attempt, so of two cut-off failed attempts (r8, r9) only the last-replayed one counts as accepted; a third dispatch (r10) opened after both closed was needed to supersede them.


## Observation

Blueprint `national-brand-website`, phase `development-page-assembly-finalize`, framework release 7427df8, Linux, 22 cores. A `dev-build-astro` dispatch (r8, handoff `e577f8d5-…`) returned `result: DONE`, `coverage: complete` with a production build made inside the dispatch. The completion hook then ran the skill's verification gates. `.hook-state.json` `gate_runs` holds records for the first 15 gates, timestamped 1793202349104 (default-404) to 1793202351255 (schema-conformance), about 2.2 s. There is no run record for the last three gates in `dev-build-astro/verification-gates.json`: `script-execution` (`timeout_ms` 60000), `first-paint` (110000) and `lighthouse-floor` (300000). The triage report keeps their earlier entries (`gate ... has no run record` / `GATE_DIST_ROOT_FOREIGN_BUILD` from the previous dispatch) as live, and `record-residue-acceptance.ts` refuses an operator acceptance of an unrun check (`is an unrun check and must run before close`).

`.claude/settings.json` registers the hook as `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/posttool/posttool-skill.ts"` with `"timeout": 8`. `posttool-skill.ts` imports `completeDispatch` from `skill-completion.ts`, which calls `runVerificationGates` synchronously (line 335). The three browser gates each launch Chrome and cannot finish in the remaining seconds.

The same three gates pass when the worker runs them itself inside the dispatch (r6 and r8 logs: lighthouse-floor 5 pages, first-paint 29 routes x 2 viewports).

## Location

- `.claude/settings.json` PostToolUse `Skill` matcher, `posttool-skill.ts`, `"timeout": 8`.
- `.claude/hooks/posttool/skill-completion.ts` `runVerificationGates` (line 1268; gate timeout default 30000 at line 1592).
- `.claude/skills/dev-build-astro/verification-gates.json` (gate timeouts 60000, 110000, 300000).
- Logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-28-klobuk-page-assembly-finalize-r8.md`.

## Reproduction

Dispatch any `dev-build-astro` route whose gate set includes the browser gates, with a fresh build and `result: DONE`. Inspect `gate_runs` in the workspace `.hook-state.json` after completion. Seen on this project's r8; earlier rounds skipped all gates because their logs said FAILED, so this is the first hook-run attempt.

## Expected behavior

Not provided beyond: every gate the skill declares as blocking should be able to run to completion and leave a run record, so a phase whose gates pass or are operator-accepted can close.

## Urgency

Blocks phase close for every national-brand-website build (and any skill whose blocking gates take longer than the hook budget). Workaround in use: replay the completion with `recheck-completion.ts` after the claim window, then accept and close with `advance-phase.ts` (see the correction above). Raising the posttool-skill timeout does not help.

## Suspected cause

The hook budget (8 s) is far below the sum of the gate timeouts the same skill declares (over 900 s in total, three single gates at 60 to 300 s), and gates run inline in the PostToolUse hook rather than in a process the hook budget does not bound. The harness kills the hook after the fast gates, so the slow gates never write a run record, and the residue machinery then correctly refuses to accept them as unrun.
Whose view: agent.
Files read: `.claude/settings.json`, `.claude/hooks/posttool/posttool-skill.ts` (first 40 lines), `.claude/hooks/posttool/skill-completion.ts` (lines 295-340, 1268-1340, 1592), `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/workflow/scripts/record-residue-acceptance.ts`, `.spec/workspaces/website/orchestrator/.hook-state.json` (`gate_runs`, `triage_problems`). Installed copies in the consumer repo, release 7427df8; not the destination source.
Not inspected: whether the harness reports the hook kill anywhere visible; a gate_runs record for any of the three browser gates from a hook run would disprove this.
Related reports: Tamdoma/tamdoma-framework#476 and #479 (open; pretool-skill exceeding its 8 s budget from transcript and state size, same budget, different hook and cause), #467 (open; skill-completion not finalizing dispatches). Searched Tamdoma/tamdoma-framework, states all, "posttool timeout", "hook timeout verification gate", "lighthouse-floor hook", "first-paint gate timeout" limit 6 each, and author @me created:>=2026-10-26 limit 30.

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loop: fixed 8 s block-on-failure hooks do work that grows with session history and skill-declared gate count; each liveness fix added another transcript scan (808046af4b). Consultant dependency note (B-R5): pruning historical attempt records from hot state waits on phase-validity's retention rule, because residue-triage, advance-phase and step-commit consume them; transcript scan removal is independent.
