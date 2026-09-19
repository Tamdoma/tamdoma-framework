# Intake: declared-output-window-scope

## Scope
Declared-output windows: who they admit and when they close. Seed #32 carries the open fork (admission rule). Seed #30 is already delivered by leaf `subagent-stop-completion` and closes at intake; it is grouped here because its mechanism is the same window lifecycle.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#30
- GitHub: Tamdoma/tamdoma-framework#32

## Agent findings
- `isAsyncSkillLaunch`, named by #30, was removed in 1865e8bd3 (2026-09-13). Completion for forked workers now runs from `subagentstop-skill.ts` through `skill-completion.ts` (window close, log record, HALT and gate checks, progression). `.claude/settings.json:152` registers the SubagentStop hook; TaskStop and PostToolUseFailure have their own completion hooks.
- The reporting consumer (D & R Maintenance, `.claude/hooks/posttool/`) already carries these files; its workspace hook state has zero `active_declared_output_windows` and three dispatches claimed by agent id, so background completion works on its current bundle. The #30 observations came from the stale bundle.
- #32's remaining defect is the admission rule: `validate-orchestrator-work.ts:306-317` admits any Write under a live window's `deliverable_dir` without caller identity. Chart output-path-guards recorded "a stricter per-path window is new intake". Host hook input carries `agent_id`/`agent_type` only inside subagents (Agent SDK hooks doc, read 2026-09-19), not yet captured live from the CLI here.

## Source: Tamdoma/tamdoma-framework#30

# Background skill launches never run gates or advance the phase after the log lands

Source: Tamdoma/tamdoma-framework#30
URL: https://github.com/Tamdoma/tamdoma-framework/issues/30

Unverified intake.

## Observation
Claude Code 2.1.273 runs `context: fork` skills in the background, so the Skill call returns a launch receipt. `posttool-skill` now detects that (`isAsyncSkillLaunch`), keeps the declared-output window open, records a pending log read and skips gates and progression, which lets the worker write its deliverables.

Nothing then performs the deferred work. `posttool-read` only clears the pending flag; it does not run the verification gates, close the declared-output window or advance the phase. Consequences observed across a whole blueprint run: the next phase dispatch was refused with

```
[tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence attempted=content-writing-finalize expected=content-writing
```

until workspace state was advanced by hand, and stale `active_declared_output_windows` entries accumulated for every completed skill.

## Location
`.claude/hooks/posttool/posttool-skill.ts` (async launch branch), `.claude/hooks/posttool/posttool-read.ts`, `.claude/hooks/pretool/pretool-skill.ts` phase-sequence rule.

## Reproduction
Dispatch any forked phase skill on Claude Code 2.1.273 without `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`, wait for the task notification, read the log, then dispatch the next phase. Reproduced on every phase of a local-business-website run on 2026-09-18: wireframing, seo-planning, content-writing prep, execution, finalize and both gates.

## Expected behavior
When the pending log for an async launch is read, the deferred work runs: verification gates, checkpoint gate, declared-output window close and phase advance, so background and foreground dispatch reach the same state.

## Urgency
Every phase needs manual state editing to proceed, which is exactly what the phase-sequence hook exists to prevent, and gates silently do not run. Workaround: advance `state.md` by hand after each background skill and verify deliverables manually.


## Source: Tamdoma/tamdoma-framework#32

# Stale declared-output window admits orchestrator writes to undeclared skill output paths

Source: Tamdoma/tamdoma-framework#32
URL: https://github.com/Tamdoma/tamdoma-framework/issues/32

Unverified intake.

## Observation

A declared-output window left open by a completed background skill stays valid for later, unrelated orchestrator writes, so the `orchestrator-write` guard admits a write it should refuse.

Observed on 2026-09-18, mid-run. The orchestrator wrote a new page deliverable with the `Write` tool:

```
Write .spec/workspaces/website/deliverables/writing/pages/<project>/core-pages/services.md   -> succeeded
```

Nothing had declared that path. No skill was running. The previous skill in the session had been dispatched much earlier and had already produced its log. Minutes later the identical call shape for a sibling file was refused:

```
Write .spec/workspaces/website/deliverables/writing/pages/<project>/core-pages/not-found.md
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool
  path=... type=artifact declared_output_window=none-matched
```

The only thing that changed between the two was window state. The first write landed inside a window that a background launch had opened and that nothing ever closed; by the second, it was gone.

## Location

`.claude/hooks/pretool/pretool-skill.ts` `openDeclaredOutputAuthority`, `.claude/hooks/pretool/declared-output-window.ts`, and the `active_declared_output_windows` entries in the workspace hook state.

## Reproduction

On Claude Code 2.1.273 without `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`:

1. Dispatch any forked phase skill and let it finish.
2. Read its log, so the pending-log gate clears.
3. As the orchestrator, `Write` an unrelated file under the same workspace's `deliverables/` subtree.

The write is admitted while a stale window remains, and refused once it is gone.

## Expected behavior

A declared-output window authorizes only the writes its own handoff declared, and only while that skill is running. A window belonging to a finished skill should not admit an orchestrator write to a path the handoff never named.

## Urgency

The guard's verdict depends on invisible leftover state, so the same call succeeds or fails depending on what ran earlier in the session. That makes the boundary unreliable in both directions and makes runs hard to reproduce. Downstream of #30, which is why the windows are left open in the first place, but the admission rule is a separate defect: even a legitimately open window should not cover an undeclared path.
