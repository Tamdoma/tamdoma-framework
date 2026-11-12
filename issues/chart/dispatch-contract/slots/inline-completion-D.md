# Blind notes, fork inline-completion, Q1, slot D

Read 2026-11-12 at HEAD d8314d882d. Paths are under `.claude/hooks/` unless they start with another folder.

## 0. The claim to check

Confirmed by code path, not by a run. For an inline handoff dispatch (dev-build-emdash, dev-build-redirects: `argument-kind: handoff`, no `context`, no `effort`):
- PreToolUse opens a record and the declared-output window (`pretool/pretool-skill.ts:504-506`). No pin is stored, because `getSkillEffortPin` returns null without `context: fork` (`infrastructure/skill-registry.ts:452-454`).
- PostToolUse carries no forked receipt, so `posttool/posttool-skill.ts:227-239` finds the record and computes `expected = null`. The deferral at `:249` is skipped and `completeDispatch(dispatch, …)` runs at `:277`.
- `posttool/skill-completion.ts` `completeDispatchResult` then claims the record, closes the window (`if (isHandoffSkill) closeSkillDeclaredOutputWindow(...)`), finds no log on disk, records "killed run: no log on disk", takes a terminal snapshot, and finalizes the record as blocked NO_LOG (`finalizeDispatchRecord`).
- Not verified: that the harness fires PostToolUse for an inline Skill at launch. This rests on #586 ("immediately at launch, before the skill had done any work") and on how the Skill tool returns. I made no scratch run.

## 1. Pick: c, with one selector

- Rule 1: a Skill call with no dispatch record and a registry `outputType` of null has no completion. `main` returns before `completeDispatch`.
- Rule 2: every other call that reaches the code after the forked-receipt branch defers. The selector is "this response carried no forked receipt", which `main` already knows (`posttool-skill.ts:229`, "the harness forked no worker"). The pin stops being the selector and only decides whether effort evidence is built.
- Reason: the two cases are different facts. The 7 inline positional skills have nothing to check, so there is nothing to defer. An inline handoff dispatch has a record, a log and gates, so it must be judged after its work. One selector replaces the pin test, which has been wrong for inline skills since e00fd7e461 removed their pins.
- Cost:
  - `PendingInlineCompletion.expected` (`infrastructure/hook-state-core.ts:368`) becomes optional.
  - The recordless branch of `reconcileOneInline` (`pretool/pretool-skill.ts:165-205`) builds effort evidence only when a pin exists.
  - `recordEffortEvidence` already handles a null pin (`skill-completion.ts:692-700`).
  - The test at `tests/posttool-skill.test.ts:551` changes meaning. Its fixture declares `output-type: log`, so it now defers.
  - An inline handoff completion arrives at the next Skill PreToolUse or from the reconcile CLI, not at PostToolUse.

## 2. Rejected

- a alone: it removes the #586 notice and leaves inline handoff dispatches judged at launch. Their window closes before the work, the record is finalized as a killed run, and the snapshot is taken of an empty output.
- b alone: it does not fix #586. The 7 skills would get a pending entry and print the same NO_LOG at the next Skill PreToolUse, because they still name no log. It moves the false notice later.
- d: it hides killed-run notices and real missing logs of forked positional skills (map, C and D).

## 3. Evidence

- E1 practitioner: #586 report, `issues/chart/dispatch-contract/INTAKE.md`, section "Source: Tamdoma/tamdoma-framework#586", read 2026-11-12. The notice appears at launch and the skill then runs.
- E2 better-than-training (code read today): `posttool/posttool-skill.ts:227-288`, `posttool/skill-completion.ts:197-306` and `:741-766`, `pretool/pretool-skill.ts:111-232` and `:236-254`, `infrastructure/skill-registry.ts:452-467`.
- E3 better-than-training: `git show --stat e00fd7e461` (2026-09-29). It removed `effort` from the 7 inline positional skills and dev-build-redirects, and made contracts-verify refuse `effort` without `context: fork`. Read 2026-11-12.
- E4 better-than-training: frontmatter of dev-build-emdash and dev-build-redirects (`model: claude-opus-5-5`, `output-type: artifact`, `argument-kind: handoff`, no `context`, no `effort`). Read 2026-11-12.
- E5 better-than-training: `tests/posttool-skill.test.ts:353-551` and `:804` cover deferral only for pinned fixtures. No test dispatches an inline handoff skill through PostToolUse. Read 2026-11-12.
- E6 model-knowledge: an inline Skill call returns its launch text at once and the work happens in later turns of the same context. Not re-read in vendor docs today.
- E7 operator: none for this fork.

## 4. Pitfalls

- P1 The last inline dispatch of a session or phase has no next Skill PreToolUse, so its completion stays pending. Removed by a done-criterion: phase advance and checkpoint approve complete or refuse on a pending entry for the closing phase. Probe first whether `workflow/scripts/advance-phase.ts` already drains pending entries. I found no call there.
- P2 A nested Skill call made by the inline skill itself closes the interval early and judges the outer skill mid-work. Removed by a probe before handoff: grep dev-build-emdash and dev-build-redirects for Skill-tool dispatches. If either nests, the interval end must skip calls made inside the open interval.
- P3 The declared-output window now stays open for the whole inline run, in the orchestrator's own context. Removed by a probe: confirm which writes the open window admits when the caller has no `agentId` (`validation/validate-orchestrator-work.ts:371`).
- P4 After today's launch-time finalize, it is unknown whether the inline skill's later log Write still finds its log-facts context. Removed by the done-criterion in P5, which fails if it does not.
- P5 The launch timing is unproven (section 0). Removed by a done-criterion: one test runs the real hooks on an inline handoff fixture with tool output `Launching skill: <name>`. It asserts that the record is unclaimed, the window is open and one pending entry exists. After the log is written and the next Skill PreToolUse fires, it asserts one passed completion.
- P6 Rule 1 reads `outputType`. A recordless inline skill that later declares an output and names no `Log:` line gets NO_LOG at reconcile. This is correct and should be stated in the leaf, since forks/typed-entry.md may add such a skill.
- P7 The exactly-once and lost-receipt carries. Removed by a part of the option: the forked-receipt branch and the record claim are untouched, and deferral still completes through `completeDispatchResult` once.

## 5. Questions the fork does not ask

- Q-a Why are dev-build-emdash and dev-build-redirects inline handoff skills? If nothing requires it, making them `context: fork` with an effort pin removes the inline-handoff case, and option a alone is then enough, with fewer parts than c. I found no recorded reason.
- Q-b Do consumers finish inline handoff dispatches today only through `recheck-completion`? If yes, a real run already shows the launch-time blocked notice and settles section 0 without a scratch run.
