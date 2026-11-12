# Intake: dispatch-contract

## Scope

Skill dispatch and the commit hooks apply one rule per fact: a handoff skill the operator is told to type can be typed and reaches an admitted dispatch (#585), an inline skill is not judged complete at its launch, so no false blocked notice appears (#586), and files held at a step commit, overlap holds included, are reported to the operator in a record that outlives the phase (#580).

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

Split by A at the opening map, 2026-11-12 (slots/map-merged.md, split round 1a): Tamdoma/tamdoma-framework#594 (log path refused only at the worker's write) moved whole, with its verbatim source, to issues/chart/log-path-rule/INTAKE.md, because it waits on needs row N4 and this chart must not.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#585
- GitHub: Tamdoma/tamdoma-framework#586
- GitHub: Tamdoma/tamdoma-framework#580
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#585

# Operator cannot type /admin-design-mini-blueprint: typed-entry hook refuses it because the skill declares argument-kind: handoff

Source: Tamdoma/tamdoma-framework#585
URL: https://github.com/Tamdoma/tamdoma-framework/issues/585

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Observation

Typing `/admin-design-mini-blueprint` as the operator is refused with:

> Typed /admin-design-mini-blueprint resolves to skill admin-design-mini-blueprint, whose argument kind is handoff. Have the agent dispatch it through the Skill tool instead of typing it as a command.

The skill is `user-invocable: true`, and `admin-select-extensions` tells the operator to run `/admin-design-mini-blueprint` for post-attach upgrades, yet the operator can never start it. The operator also reports the name is too long and wants a shorter one (for example `admin-mini-blueprint` or `admin-custom-blueprint`).

## Location

- `.claude/hooks/userprompt/typed-entry.ts` (UserPromptExpansion refusal)
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` (`argument-kind: handoff`, `user-invocable: true`)
- `.claude/skills/admin-select-extensions/SKILL.md:69` (points operator at the typed command)

## Reproduction

Type `/admin-design-mini-blueprint <request>` in a framework project session. Refused every time.

## Expected behavior

The mini-blueprint planner is callable by both the operator (typed, free-text request) and the agent (Skill tool) when a task spans multiple phases covered by existing skills and subroutines.

## Urgency

Blocks the operator from planning one-off multi-phase work. Workaround: ask the agent to write a handoff and dispatch the skill through the Skill tool.

## Suspected cause

The skill declares `argument-kind: handoff` (Step 0 reads `handoff.inputs.operator_prompt` and `handoff.outputs.log_path`) while also being `user-invocable: true`. `typed-entry.ts` refuses every typed command whose skill is `argument-kind: handoff`, so these two declarations contradict each other, and `admin-select-extensions` documents the refused path. No dual-mode argument kind exists (registry accepts `positional` or `handoff`).
View: both reporter and agent.
Files read: `.claude/hooks/userprompt/typed-entry.ts`, `.claude/skills/admin-design-mini-blueprint/SKILL.md`, `.claude/skills/admin-select-extensions/SKILL.md`, `.claude/hooks/infrastructure/skill-registry.ts`, `.claude/workflow/orchestrator/mini-blueprint-plan.md` (vendored copies in the consumer repo, not the destination source).
Not inspected: whether other `user-invocable: true` + `argument-kind: handoff` skills hit the same contradiction.
Related reports: Tamdoma/tamdoma-framework#241 (typed slash-command skills never registered as dispatches, likely origin of the typed-entry refusal); searched repo Tamdoma/tamdoma-framework, queries "mini-blueprint typed" and "typed-entry handoff", all states, limit 10.

## Source: Tamdoma/tamdoma-framework#586

# Inline positional skills get a false "blocked: NO_LOG" PostToolUse notice at launch

Source: Tamdoma/tamdoma-framework#586
URL: https://github.com/Tamdoma/tamdoma-framework/issues/586

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Observation

Invoking `/admin-mini-blueprint` through the Skill tool (inline, `argument-kind: positional`, `output-type: log`, no `context: fork`, no `effort` pin) produced this PostToolUse `additionalContext` immediately at launch, before the skill had done any work:

> Skill admin-mini-blueprint blocked: NO_LOG — file: none, field: outputs.log_path — skill output and handoff name no log path. Log: none

The skill then ran normally. The notice tells the orchestrator the skill was blocked when it was not.

## Location

- `.claude/hooks/posttool/posttool-skill.ts` (final `completeDispatch(dispatch, {...})` call in `main`)
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult`, NO_LOG branch; `resolveSkillLogPath`)

## Reproduction

Call any inline positional skill without an `effort` pin through the Skill tool, for example `admin-mini-blueprint` with a free-text request. Every launch.

## Expected behavior

An inline positional launch that has no dispatch record and names no log produces no completion notice.

## Urgency

Misleading only: the orchestrator sees "blocked" for a skill that is running and may halt or retry. Workaround: ignore the notice. Became visible after #585 removed `context: fork` and `effort` from `admin-mini-blueprint`.

## Suspected cause

Positional skills have no dispatch record and no handoff. In `posttool-skill.ts`, a positional skill with a frontmatter `effort` pin goes to `openPendingInlineCompletion` and exits. Without a pin it falls through to `completeDispatch(null, { handoff: null, toolOutput })`. For an inline skill the tool output is only `Launching skill: <name>`, so `resolveSkillLogPath` returns null and `completeDispatchResult` returns `blocked: NO_LOG`, which `main` emits because `dispatch === null`. `contracts-verify.ts` refuses `effort` without `context: fork`, so every inline positional skill takes the unpinned path.
View: agent.
Files read: `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/posttool-skill.test.ts` (vendored copies in the consumer repo, not the destination source).
Not inspected: whether forked positional skills whose result names no `Log:` line hit the same notice.
Related reports: Tamdoma/tamdoma-framework#585 (removing fork and effort from admin-mini-blueprint exposed this path). Searched Tamdoma/tamdoma-framework, queries "NO_LOG positional" and "posttool-skill NO_LOG", all states, limit 10, plus own reports since 2026-11-08.

## Source: Tamdoma/tamdoma-framework#580

# Domain-purchase records stay uncommitted after the phase completes: step-commit holds every per-site dispatch as "overlapping dispatch" and nothing commits them later

Source: Tamdoma/tamdoma-framework#580
URL: https://github.com/Tamdoma/tamdoma-framework/issues/580

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Network `soris-tinley-park-2026-q4` (blueprint `satellite-network-v2`, 10 sites) bought 10 real domains through 10 per-site `dev-cf-domain-purchase` dispatches on 2026-11-07 (handoffs `2026-11-07T19-00-00Z__domain-purchase-site-{1..10}.json`). Every dispatch printed holds like:

```
[step-commit] dispatch:.spec/workspaces/seo/orchestrator/handoffs/2026-11-07T19-00-00Z__domain-purchase-site-2.json:1794062538842 held: overlapping dispatch — seo/satellite-network/soris-tinley-park-2026-q4/09-network/operator-readiness.json
[step-commit] ... held: overlapping dispatch — seo/satellite-network/soris-tinley-park-2026-q4/09-network/purchase-index.json
```

Two days later, after the blueprint completed (`c30e11bdc satellite-network-v2: network-deploy done (17/17)`), these billable-purchase records are still untracked in git:

```
?? seo/satellite-network/soris-tinley-park-2026-q4/09-network/operator-readiness.json
?? seo/satellite-network/soris-tinley-park-2026-q4/09-network/purchase-index.json
?? seo/satellite-network/soris-tinley-park-2026-q4/site-1/08-domain/
... (site-1 through site-10 08-domain/ all untracked)
```

The same run also leaves every site's `05-design-system/site-design/templates/` untracked. The run didn't check whether overlap holds caused that.

## Location

- `.claude/hooks/infrastructure/step-baseline.ts` `classifyFrozen` / `applyOverlap` (~lines 300-347): every changed path under `overlapRoots` becomes `state: 'hold', reason: 'overlapping dispatch'`.
- Blueprint `satellite-network-v2`, phase `per-site-domain-purchase`, `dev-cf-domain-purchase` route `per-site`. Each site's dispatch writes the shared network files `09-network/purchase-index.json` and `09-network/operator-readiness.json`.

## Reproduction

1. Run `satellite-network-v2` to `per-site-domain-purchase` and purchase several sites as separate per-site dispatches.
2. Let the blueprint finish through network-deploy.
3. Run `git status` under the network root.

Seen on 10 of 10 per-site dispatches in this network.

## Expected behavior

Purchase logs, registration results and the purchase index get committed by the end of the phase, or the operator is told they are still held.

## Urgency

The only local record of real registrar spend (purchase logs, registration results, purchase index) lives outside git. A clean checkout, a worktree reset or a lost machine loses it with no warning. Workaround: commit the files by hand.

## Suspected cause

Agent view. The per-site dispatches overlap on the shared `09-network/` files, so each dispatch's freeze marks the files under the shared root as held. Nothing seen in this run releases a hold once the overlapping dispatches finish, and the phase-complete commits did not include them. It is not established whether the site-local `08-domain/` directories were held by the overlap rule or by another path in the same freeze. The repo has no commit or hold record for them.
Files read: `.claude/hooks/infrastructure/step-baseline.ts` (consumer copy installed by the snapshot updater, not the destination source), dispatch stderr from the session, `git status`.
Not inspected: the release path for held files after a phase advance (the step-commit finalizer and phase-complete commit code). If a release path exists and is meant to run at phase completion, this report is about why it skipped these files.
Related reports: Tamdoma/tamdoma-framework#293 (closed): a different hold, pages from a failed attempt kept after a retry. Searched Tamdoma/tamdoma-framework, all states, limit 8: "overlapping dispatch", "step-commit held", "purchase records uncommitted", "08-domain commit". Also checked the filing account's reports since 2026-11-07.

## Agent findings

Opening map, 2026-11-12: slots/map-merged.md (A,B,C,D), from slots/map-A.md, map-B.md, map-C.md, map-D.md. All three reports reproduce at HEAD d8314d882d (#586 reproduced by B on the real hook in scratch). #586 origin: commit e00fd7e461 (2026-09-29) removed effort pins from inline skills while `posttool-skill.ts` still selects completion deferral by pin. #580: the Soris checkout on this machine holds no seo tree, so the 10-site case cannot be re-read; overlap holds are the operator's 2026-10-12 decision (issues/chart/phase-lifecycle/forks/step-commit-ownership.md Taken).
