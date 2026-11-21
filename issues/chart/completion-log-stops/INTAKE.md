# Intake: completion-log-stops

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #731, #738, #739. #736 moved from completion-log-stops to design-lane-runs at the signposts round (it edits only test-audit-design-impeccable files, slots/signposts-C.md). Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#731
- GitHub: Tamdoma/tamdoma-framework#738
- GitHub: Tamdoma/tamdoma-framework#739
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#731

# write-content apply-change runs skip their required log in 3 of 6 forked runs, so the completion hook blocks with NO_LOG

Source: Tamdoma/tamdoma-framework#731
URL: https://github.com/Tamdoma/tamdoma-framework/issues/731

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, in the Buffalo Exterminators website run, `write-content` was dispatched six times in direct mode with `route: apply-change` (targeted/apply-change) to swap exact Google review counts for floor counts across about 117 copy pages. In 3 of the 6 forked runs the agent made or confirmed its edits and replied with summary text but no `Log:` line, and never wrote `outputs.log_path`. Each time the completion hook blocked:

```
Skill write-content blocked: NO_LOG — file: /.spec/workspaces/website/logs/writing/write-content/2026-11-19-<handoff-id>.md, field: outputs.log_path — killed run: no log on disk
```

Affected handoffs: `c505ff90-8b41-4989-a895-94407d8eaa45` (first run) and `8fb3a52c-726d-49bc-b614-30e9db970f57` (first run and its first redispatch).

The skipped runs had two things in common:
- The agent applied all edits in one scripted Bash pass (perl or python exact-string replacements that assert one match each) instead of Edit calls, and reported that in its reply.
- Or it found nothing left to change (a redispatch after an earlier run had already edited the pages) and replied with a no-change summary.

Every run whose handoff `objective` included "You must write the log at outputs.log_path before replying" wrote the log and passed.

## Location

- `write-content` skill, route `apply-change`, forked execution, direct mode
- `.claude/skills/write-content/subroutines/targeted/apply-change.md`
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`, Step 6 "Write the Standard Log"
- `.claude/skills/write-content/SKILL.md`, "### 4. Write Execution Log" and "### Return Format"

## Reproduction

1. Dispatch `write-content` with `route: apply-change` and an objective asking for a bounded multi-page number swap. The objective lists 29 to 47 pages and does not mention the log.
2. Observe the reply and the completion hook.

Frequency: 3 of 6 runs on 2026-11-19.

## Expected behavior

Every apply-change run writes `outputs.log_path` with the standard sections and returns `DONE` and `Log: <path>`. This includes runs that edit through a script and runs that find nothing to change.

## Urgency

Medium. Each skipped log costs a full redispatch of about 70K tokens, and blocks any phase step that waits on the dispatch. The edits themselves landed correctly.

Workaround: state the log requirement in the handoff `objective` and redispatch.

## Suspected cause

The log step is present in the contract (shared apply-change Step 6; write-content SKILL.md §4 and its Return Format), so this is not a missing instruction.

Supported hypothesis: the apply-change route is a thin wrapper. Its own subroutine file has Domain Notes and a Refine sync procedure, but no log step of its own, so the log requirement sits two hops away. When the agent's work ends early (one scripted pass, or nothing to change), it treats the run as finished and replies with a summary instead of reaching Step 6. The pattern fits all 3 skips and all 3 passes, but it is only 6 runs.

Whose view: agent.

Files read:
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/write-content/subroutines/targeted/apply-change.md`
- `.claude/skills/write-content/SKILL.md` lines 336-361
- the six forked replies and the completion-hook results in this session

Not inspected:
- the rendered context the fork received (inject-context pages), to confirm whether shared Step 6 was in it for the apply-change route
- whether other skills' apply-change routes show the same skip rate

Related reports: Tamdoma/tamdoma-framework#516 (closed). It is about apply-change on write-content ending in LOG_RESIDUE for page lifecycle changes, which is a different failure on the same route. Searched Tamdoma/tamdoma-framework, all states, with the filer's reports since 2026-11-17 (limit 30) and the keywords "apply-change log" (limit 10).

## Source: Tamdoma/tamdoma-framework#738

# admin-activate-partner always ends NO_LOG: a positional invocation has no handoff, so the completion hook finds no log path

Source: Tamdoma/tamdoma-framework#738
URL: https://github.com/Tamdoma/tamdoma-framework/issues/738

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, `/admin-activate-partner netreachconsulting` wrote `.spec/shared/infrastructure/partner.yaml` correctly on first write. The completion hook then blocked it:

```
Skill admin-activate-partner blocked: NO_LOG — file: none, field: outputs.log_path — skill output and handoff name no log path. Log: none
```

## Location

- `.claude/skills/admin-activate-partner/SKILL.md` (`argument-kind: positional`, `output-type: log`)
- `.claude/hooks/posttool/skill-completion.ts` line 423, the `NO_LOG` branch when `logPath === null`

## Reproduction

Run `/admin-activate-partner <name>` in a project with no `partner.yaml`.

Frequency: 1 of 1.

## Expected behavior

A successful positional run passes the completion hook. Either the skill declares a log path it writes, or the hook accepts a positional skill whose declared output exists.

## Urgency

Low. The write succeeds, and the block is noise. But it reads as a failure in a phase that blocks Lens publishing (`MISSING_PARTNER_IDENTITY`).

## Suspected cause

Supported hypothesis: the skill declares `output-type: log` but takes a positional argument, so no handoff supplies `outputs.log_path`. The hook treats a missing log path as NO_LOG.

Whose view: agent.

Files read: `admin-activate-partner/SKILL.md` frontmatter, and `skill-completion.ts` 405-425.

Not inspected: other positional skills with `output-type: log`.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "activate-partner NO_LOG" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: Tamdoma/tamdoma-framework#739

# dev-lens-connector provision's contract id-paste pause ends LOG_RESIDUE, so a planned operator wait is blocked as unfinished work

Source: Tamdoma/tamdoma-framework#739
URL: https://github.com/Tamdoma/tamdoma-framework/issues/739

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, `dev-lens-connector` route `default` (handoff `7f1a4ea9-4584-46db-b99f-828061c0dd1c`) ran doctor, then provision `ensure-project`, which created project `5a99108a-…`. The run then stopped at provision Step 2, the operator id-paste pause, as the subroutine requires. The completion hook blocked it:

```
Skill dev-lens-connector blocked: LOG_RESIDUE — ... residue coverage in log: connectors/provision steps 3-8 (...): paused at operator id-paste wait state, connectors/publish: not dispatched
```

The rerun after the operator pasted the values passed through and published.

## Location

- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` Step 2 ("The pause is a first-class contract step, not an error") and Step 4 (CNAME pause)
- `.claude/hooks/posttool/skill-completion.ts`, the LOG_RESIDUE branch

## Reproduction

Run the lens-client-review default route on a partner with no Lens project yet.

Frequency: 1 of 1.

## Expected behavior

Not provided. A planned contract wait should not read the same as a failed run. Real halts, such as `REVIEW_EVIDENCE_MISSING`, should still block.

## Urgency

Low. The wait is reported correctly in the reply, but the hook's "blocked" message asks the orchestrator to treat it as broken work.

## Suspected cause

Supported hypothesis: the log contract has no wait or pause state. The agent records the deferred steps as residue, and the hook blocks any residue that has not been excused.

Whose view: agent.

Files read: `provision.md` Steps 1-4, the run log for handoff 7f1a4ea9, and `skill-completion.ts` 300-320 and 410-425.

Not inspected: the residue-triage excuse path in `.claude/hooks/infrastructure/residue-triage`.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "LOG_RESIDUE wait state" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.
