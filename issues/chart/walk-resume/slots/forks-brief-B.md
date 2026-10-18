# walk-resume fork notes (slot B)

Write your own independent notes on the five forks below. Read only. Do not edit any repo file.

Repo /home/ivan/Work/infra/tamdoma/framework, HEAD and origin/main `e5c0d452d` (new-rules-pilot and declared-type-binding are merged). Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-resume/INTAKE.md (the `## Source:` blocks for #240, #261, #262, #258 and #298, and the operator's autopilot note). Do not open this chart's `forks/` folder or any `slots/` file. They hold A's draft. The 2026-10-15 line cites in INTAKE `## Agent findings` predate the pilot, so re-locate them on `e5c0d452d`.

Chart destination: A project in progress can always close its current phase, and a fresh walk reaches its first real work phase without a fabricated dispatch. This holds after framework:update changes the blueprint, after a gate rerun or an accepted residue, after a rerun replaced an attempt that hit a hard break, when a forked skill needs operator decisions, and when design-system creation runs its token-contrast gate.

Operator note, verbatim (2026-10-17): "Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)"

Cross-chart rules you agreed in the systems map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/slots/sysmap-merged.md under `## Cross-chart rules` and the rebuttal outcome at its end. Related chart, same session: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-records/CHART.md owns the dispatch record (#241, #290, #291, #293, #295), including re-reading a record's verdict. Do not answer its forks here.

Per fork, give: your pick and why, the option you reject and why, what the pick could break or invite later, the stock, flows, sensor and target it touches, and file:line evidence on `e5c0d452d`. Add a new option when both listed ones are wrong. Also answer these facts with file:line:
- F1: Does a rerun on the same handoff key replace or keep the earlier attempt's `failure_evidence` in its dispatch window, and does `blueprintPhaseRecords` return one record or two for it?
- F2: How does a `skill: manual`, `checkpoint: false` phase close when it is a walk's last phase, or when it has `invokes_blueprint`?
- F3: Does `loadDeclaredArgTypes` apply a variant's `when` before recording a key's type?

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-resume/slots/forks-B.md, then stop.

## Fork: residue-verdicts

### Residue verdicts

#### Question
Q1: When does a recorded gate finding or hard break stop blocking admission, completion, recheck and phase close?
- One evaluation that all four read. A finding stops blocking when a later run of the same gate for the same work replaces it, pass or fail, with its history kept, or when the operator's acceptance of it is current. A hard break stops blocking when a later completed attempt on the same handoff, or a newer handoff for the same phase and skill, replaced it. An unfinished rerun or an unrelated handoff never clears it (B,C 2026-10-15, A agreed).
- Patch each reader's gap separately: completion learns acceptance, findings clear on any run, close learns stale hard breaks.

##### Carries
- Lock, [accepted-residue](../../phase-outcomes/forks/accepted-residue.md) line 33: a still-live hard break stays blocking.
- Lock, new-rules-pilot (merged on main `e5c0d452d`): a failed record blocks close until a later same-skill dispatch supersedes it or the operator accepts it.
- Lock, agent-latitude [check-retirement](../../agent-latitude/forks/check-retirement.md) Taken 2a: the operator decides every change to what blocks. This fork removes or demotes no check. It makes the outflows the operator already decided (acceptance, supersession) reach every reader. Every check keeps blocking while its evidence is live.
- Related: dispatch-records [terminal-evidence](../../dispatch-records/forks/terminal-evidence.md) Q2, which owns re-reading a dispatch record's verdict.

## Fork: phase-reconcile

### Phase reconcile

#### Question
Q1: When framework:update changes the blueprint under a walk in progress, how does the walk find its phase again?
- Reconcile automatically on read by unique phase name (C).
- An explicit reconcile command that refuses removed or ambiguous phases (B).

##### Carries
- [phase-zero](phase-zero.md): deleting phase 0 shifts every phase index by one (C).
- A walk with no `phase_entered_at` cannot close any phase: advance-phase refuses on the missing entry time (`advance-phase.ts:715`), and residue acceptances get stamped `entered_at: null` (#240 item 1).

## Fork: phase-zero

### Phase zero

#### Question
Q1: How does a fresh walk get past phase 0 project-init?
- Delete phase 0 from all four blueprints, since entry already ran its commands (C, and B when setup is already done).
- Keep it and complete it at entry with a real dispatch record (A, 2026-10-15).

Q2: What stops a blueprint from shipping another phase that nothing can close?
- One check over every blueprint that refuses a `skill: manual` phase with `checkpoint: false` unless something named closes it.
- No check. Fix the four blueprints only.

##### Carries
- [phase-reconcile](phase-reconcile.md): deleting shifts every index by one, so walks in progress need the reconcile first or together (C).
- Consumers parked at project-init need explicit handling (B).
- `.claude/workflow/orchestrator/workspace-activation.md:59`: "A dedicated activator creates or reuses workspace runtime state from resolved blueprint metadata. `project-init` is not the activator for curated workspaces."

## Fork: gate-inputs

### Gate inputs

#### Question
Q1: How does a gate never run on a route whose handoff cannot bind its inputs, and never pass when its input file is missing?
- Handoff validation requires every placeholder of each gate active on the handoff's route and phase, read from the gate files. token-contrast is split by route with the existing `routes` field, one tokens path per route, and a missing file fails it.
- A static test over every skill: each placeholder of each gate is required by every route the gate runs on. Current violations are fixed by hand (token-contrast split, `project_path` required on the dev-build-astro routes whose gates bind it).
- The drafting resolver fills `design_system_path` for create runs.

##### Carries
- Lock, `split-phase-gates/gate-route-binding/plan.md:17` D5: an unbound placeholder fails the gate closed.
- Leaf declared-type-binding (#181) merged 2026-10-17 (`issues/closed/gate-path-binding/declared-type-binding/state.yaml:26`).
- `hooks/tests/verification-gates.test.ts:370-372` pins today's vacuous pass of token-contrast, so the second half of each option changes a planned test with a `Test-Change:` trailer.

## Fork: forked-decisions

### Forked decisions

#### Question
Q1: How does a forked skill get the operator's approvals, secrets and choices, given that a fork cannot ask?
- They arrive before dispatch, in the handoff or a recorded file, as in #179. Both skills drop AskUserQuestion from `tools` and `allowed-tools`, the asking prose becomes "report the item or HALT", and the legacy 0.3.0 approval matrix reads a recorded approval or HALTs. One check refuses any `context: fork` SKILL.md that lists AskUserQuestion.
- The two skills run inline, so they can ask.

##### Carries
- Precedent: `issues/closed/analytics-apply-run/preflight-inputs/design.md`, the orchestrator asks before the run and the answer travels in the preflight handoff (#179).
- HALT is failure evidence on main (`.claude/workflow/orchestrator/halt.md`). The orchestrator gathers the inputs and re-dispatches.
- `.claude/hooks/tests/analytics-preflight-election.test.ts:221` already bans AskUserQuestion in analytics files only.
