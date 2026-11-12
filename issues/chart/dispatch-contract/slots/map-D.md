# Territory map, chart dispatch-contract, slot D

Read 2026-11-12 at HEAD d8314d882d. Facts gathered by four Haiku readers. I re-read the deciding lines marked (checked). Paths are under `.claude/` unless they start with `issues/` or `learnings/`.

## 1. Verified at HEAD

- V1 (#585) true (checked). `hooks/userprompt/typed-entry.ts:30` refuses on `skill.argumentKind === 'handoff'` only. The registry never parses `user-invocable` (`hooks/infrastructure/skill-registry.ts:33-52` has no such field). Three skills declare both `user-invocable: true` and `argument-kind: handoff`: admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector. Only the first is advertised to the operator (`skills/admin-select-extensions/SKILL.md:69`, `:129`, asserted by `hooks/tests/extension-selection-flow.test.ts:52`). The other 68 handoff skills leave the key absent, which the harness treats as invocable, so they also appear in the slash menu and are refused when typed.
- V2 (#585) the refusal is deliberate. `issues/chart/dispatch-records/forks/typed-skill-entry.md:19-22` (A's autopilot pick, not an operator answer): a typed command skips PreToolUse, so no dispatch record opens and the log write fails with `log-facts-context-missing` (`hooks/validation/validate-log-route.ts:99-104`, checked). That decision never looked at `user-invocable`.
- V3 (#586) true, with one correction (checked). `hooks/posttool/posttool-skill.ts:277-288`: no record, no pin, so `completeDispatch(null, …)` runs at launch and its line is emitted because `dispatch === null`. `posttool/skill-completion.ts:411` returns NO_LOG when no path is named. Correction: the pending branch (`:249`) needs `context: fork`, because `getSkillEffortPin` returns null otherwise (`skill-registry.ts:452-454`). At HEAD the affected skills are the 7 inline positional ones with no `output-type`: admin-apply-framework-update, admin-factory-update, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions. The report's `admin-mini-blueprint` (positional, inline) is a consumer-local edit. At HEAD the skill is admin-design-mini-blueprint, handoff, fork, effort high.
- V4 (#586) no test covers it. `hooks/tests/posttool-skill.test.ts:551` takes the bug path and never checks stdout.
- V5 (#594) true (checked). `hooks/validation/validate-handoff-schema.ts:1359-1383` checks `outputs.log_path` for path security, the `/.spec/` or `/.temp/` prefix, and parent dir (warning). The write hook checks more: shape, date prefix and registered category (`validation/validate-spec-path.ts:128`, `:582-590`), and exact skill folder with matching category (`validation/validate-orchestrator-work.ts:256-269`). The resolver reports `outputs.log_path` MISSING and suggests no value (`infrastructure/handoff-resolver.ts:1207-1216`). No function anywhere builds a skill's log path.
- V6 (#594) the docs teach the wrong path. Eight different wordings exist. `workflow/orchestrator/halt.md:118` names `/.spec/admin/logs/admin-add-business-records/`, which reproduces the report. `pretool/pretool-skill.ts:516-517` also creates the bad folder at dispatch.
- V7 (#594) the side-effect claim is true. The create-only claim is consumed on first Write (`validation/business-write-gate.ts:307`, `infrastructure/hook-state-tracking.ts:2579-2582`).
- V8 (#580) mechanism true (checked). `infrastructure/step-baseline.ts:338-341` turns every changed path under an overlap root into a hold. Roots are stamped at admission on both records when the other is still uncompleted (`hook-state-tracking.ts:384-396`) and never removed. The phase-advance commit reuses the same frozen lists and re-holds them (`infrastructure/step-commit.ts:389-391`, `workflow/scripts/advance-phase.ts:934-941`). Then the records are deleted (`advance-phase.ts:926-927`). The next dispatch's baseline records the file as existing dirt and drops it (`step-baseline.ts:326-329`). Nothing releases, commits or lists a hold after that. The only output is one stderr line per path.
- V9 (#580) consumer evidence not verified. The checkout at the path in the brief is stale (HEAD 635f26a, 2026-04-23, no `seo/` tree, commit c30e11bdc unknown). Not established: whether the ten dispatches were open at the same time, what roots their handoffs declared, and why `08-domain/` and `templates/` are untracked.
- V10 the hold itself is an operator decision (2026-10-12, "1a, 2a", `issues/chart/phase-lifecycle/forks/step-commit-ownership.md:23-25`): overlapping files hold, and unproven files are never committed with a warning. No record says who commits them later.

## 2. Mechanisms

Two mechanisms, not one.

- M1 (#585, #586, #594): a fact about a skill has no single producer, so each hook decides from its own stand-in. "Can the operator type it" is read from `argument-kind` by the hook and from `user-invocable` by the harness menu and the skill docs. "Is there a completion to check" is read from "no forked receipt and no pin" instead of from a dispatch record or a declared output. "What is this skill's log path" is written by hand from eight doc wordings and checked by two different rule sets at two different times. The fix in each case is to name the producer and have the others read it.
- M2 (#580): a hold has no exit. It lives only on a dispatch record that phase advance deletes, and the next baseline then absorbs the file as old dirt. This applies to every hold reason (content drift, changed since baseline), not only overlap. Overlap is the reason that fires on normal parallel work.

## 3. Material forks

K1. How does the operator start the mini-blueprint planner? (#585)
- O1 (pick): make admin-design-mini-blueprint positional, taking the request text as its argument, for both the operator and the agent. typed-entry.ts stays as it is. Nothing that blocks changes, so the N4 item "typed entry stops refusing user-invocable skills" is not needed. Cost: with no handoff there is no dispatch record, so the plan cannot be a file under `logs/` (V2). The plan comes back in the skill's reply, and `workflow/orchestrator/mini-blueprint-plan.md` parses the reply instead of a log. The skill already promises no persistent plan artifact. Sub-choice: inline (what the consumer ran, per #586) loses the opus/high pin; fork keeps the pin. I pick fork, because planning is the hard step.
- O2: allow typing when `user-invocable: true`. This brings back #241: no record, log write refused after the work.
- O3: keep it handoff, reword select-extensions to "ask the agent to plan it", and hide the skill from the menu. Fewest edits, but the operator asked to type it, so function is lost.
- For the other two skills (admin-create-resume-state, dev-lens-connector): set `user-invocable: false`. They are refused today and nothing advertises them. This removes a typed entry, so it goes to the needs sheet (3a).

K2. Who decides that a Skill call has a completion to check? (#586)
- O1 (pick): `posttool-skill.ts` main returns before `completeDispatch` when there is no dispatch record and the registry's `outputType` is null. A skill that declares no output has no completion. Forked positional skills that declare `output-type` keep today's behavior, so a real missing log still reports NO_LOG.
- O2: drop the NO_LOG line whenever the record is null. This hides a real missing log from the 14 forked positional skills.
- O3: give the 7 skills an `output-type`. More parts, and they write no log.

K3. Who owns the log path? (#594)
- O1 (pick, matches N4): one registry function builds `logs/<category>/<skill>/<date>-<slug>.md`. The resolver fills `outputs.log_path` from it. The spec-path pattern and the reachability lint (`validation/validate-write-lane-reachability.ts:164`) use the same function. The eight doc wordings become one pointer. Risk: handoffs not drafted by the resolver (batch generators write the path "verbatim", hand-written handoffs) can still carry a bad path.
- O2 (pick as a second step, needs N4): `validateOutputPaths` calls the existing `decideSpecPath` and `decideSkillOutputPath` on `log_path`. This is the same rule run earlier, not a new rule, and it also closes the 2026-09-19 date-prefix lesson. Without it, O1 leaves the late failure for every handoff the resolver did not write. It moves a refusal to dispatch, so the operator decides.
- O3: remove `log_path` from handoffs and derive it at admission. Cleanest in the end, but it touches every skill's Step 0 and every stored handoff. Too wide for this chart.

K4. What happens to a held file? (#580)
- O1 (pick): give the hold an exit at the group level. When the last dispatch sharing an overlap root completes, the files under that root that are new since the group's earliest baseline are committed once, attributed to the group. The proof is the same as for a single dispatch, taken over the group, so "never commit unproven files" still holds. This changes the 2026-10-12 decision ("overlapping files hold"), so the operator decides.
- O2 (pick regardless of O1): phase advance lists every hold still uncommitted, in the output the orchestrator reads, before it deletes the records. This covers all hold reasons and is the "announced" half of the intake scope.
- O3: stop per-site domain purchase from writing shared `09-network/` files. The skill table already gives the purchase index to the per-network phase (`skills/dev-cf-domain-purchase/SKILL.md:76-77`). Right for that skill, and it belongs in the domain-lane chart. It fixes one skill, not the class.
- O4: announce only. The records of real spend stay a manual step.

## 4. Practitioner questions and pitfalls

- P1 Harness frontmatter. `user-invocable: false` hides a skill from the slash menu and does not stop the Skill tool. `disable-model-invocation` is the other switch. Tier: vendor docs, https://code.claude.com/docs/en/skills, from memory, not re-read today. Re-read before a leaf sets the flag.
- P2 A typed skill never reaches PreToolUse. Any skill the operator types must work with no dispatch record. Source: `issues/closed/dispatch-records/typed-entry-refusal/brief.md:7`, read 2026-11-12.
- P3 Rules drift again when a second place re-states a pattern. After K3, test for it: one test builds a path with the registry function for every skill and feeds it to `decideSpecPath` and `decideSkillOutputPath`. Source: this map, V5.
- P4 The declared-output window lifts the orchestrator-work block and not the spec-path block (`validation/validate-orchestrator-work.ts:371-393`). Two write-time rules already disagree about the same log path. Read 2026-11-12.
- P5 Holds across sessions. Hold state is in `.spec/orchestrator/.hook-state.json` on dispatch records. A group commit (K4 O1) must work when the members ran in different sessions and when one member never completes (killed worker). Decide what closes a group then: record expiry or phase advance.
- P6 Sequential dispatches never overlap (`hook-state-tracking.ts:387`). The #580 holds mean the ten were open together or earlier records never got `completed_at`. The second case would be a different defect. Check the real records before designing K4.
- P7 The skill frontmatter `workspace:` key has mixed values (`admin`, `arch`, `architecture`, `dev`, `development`) and no path logic reads it (`skill-registry.ts:259`). It invites the wrong category guess (#594).

## 5. Proposed split

- L1 log-path-producer (#594): registry function, resolver fills `outputs.log_path`, spec-path and the lint read the function, docs point to it. No dependency.
- L2 log-path-at-dispatch (#594, waits on N4): dispatch validation calls the write hook's own decide functions. After L1 (same files).
- L3 typed-planner (#585): mini-blueprint becomes positional, plan parsed from the reply, select-extensions text stays true. No dependency. The `user-invocable: false` change and the short-name request wait on the needs sheet. An alias (`resolveSkillAlias`, `skill-registry.ts:380`) gives a short name without a rename.
- L4 recordless-completion (#586): no record and no declared output means no completion call. The test at `posttool-skill.test.ts:551` asserts empty stdout. No dependency.
- L5 hold-announce (#580): phase advance lists remaining holds before deleting records. No dependency.
- L6 hold-group-commit (#580, waits on operator, K4 O1). After L5. Needs the P6 evidence first.
- Cross-chart: K4 O3 goes to domain-lane.

## 6. Outside operations

None for L1 to L5. L6 needs one real observation that is missing today: the `outputs` block of one `2026-11-07T19-00-00Z__domain-purchase-site-N.json` handoff and the `opened_at` and `completed_at` of two of those dispatch records, from the real clone of the soris repo. The local checkout is stale, and fetching would write to it, so the operator must name the clone or approve a fetch.

## 7. Redundant, can go with the fix

- G1 `user-invocable: true` on the two unadvertised handoff skills (K1).
- G2 Seven of the eight log-path wordings, and the wrong path in `halt.md:118` (L1).
- G3 The duplicate `PREFIX_TO_CATEGORY` in `hooks/tests/unit-execution-lanes.test.ts:30-39` (L1).
- G4 The `workspace:` frontmatter key on skills, if a grep in L1 confirms nothing else reads it (P7).
- G5 The skill-folder half of the log pattern in `validate-log-route.ts:41-42` and `validate-log-size.ts:21`, once one function owns the shape (L1).
- G6 The N4 item "typed entry stops refusing user-invocable skills": not needed under K1 O1.
- G7 The INTAKE name `admin-mini-blueprint` exists nowhere at HEAD. Leaves should say admin-design-mini-blueprint.
