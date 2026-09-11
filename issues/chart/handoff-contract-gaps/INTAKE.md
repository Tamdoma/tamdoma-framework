# Intake: handoff-contract-gaps

## Scope
Handoff, path-lane and evidence-input contracts stop blocking correct dispatches, and every run leaves a cost record.

Territory only. Likely closed in part by issues/open/skill-lane-rebuild (route from skill, hook-created output dirs, analytics column). Drain after that epic lands and strike what it closed.

## Provenance
- Legacy path: issues/open/handoff-subroutines-key-placement.md
- Legacy path: issues/open/wireframe-context-lane-mismatch.md
- Legacy path: issues/open/objective-subroutine-divergence.md
- Legacy path: issues/open/unwired-evidence-input.md
- Legacy path: issues/open/general-phase-output-directory-ownership.md
- Legacy path: issues/open/no-run-analytics-in-framework.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/handoff-subroutines-key-placement.md
# Seeded Issue

## Observed Behavior

`test-audit-technical-seo` `SKILL.md` lists `subroutines` as an optional entry under `inputs`. The handoff validator requires the same list at top-level `handoff.subroutines` and blocks a spawn with `phase-subroutines-not-carried` when it is placed under `inputs`. An orchestrator building the handoff from the skill's input contract gets blocked on the first attempt.

## Expected Behavior

One documented location for `subroutines`. The skill contract and the validator agree.

## Where It Happened

Consumer project, phase seo-planning, first spawn attempt.

## Reproduction Context

Build a seo-planning handoff with `inputs.subroutines` populated and `handoff.subroutines` omitted, then spawn. Blocked every time.

## Urgency

Low. One retry fixes it once the orchestrator knows, but each skill that documents `subroutines` as an input repeats the trap.

## Recommended Direction

Remove `subroutines` from skill `inputs` contracts and document it once in the handoff schema, or make the validator reject `inputs.subroutines` with a message that names the top-level key.

## Grounding Anchors

- `.claude/skills/test-audit-technical-seo/SKILL.md` — `inputs.optional` entry `subroutines`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `phase-subroutines-not-carried` check around line 245

## Source: issues/open/wireframe-context-lane-mismatch.md
# Seeded Issue

## Observed Behavior

`arch-create-wireframe` `unit_execution` patterns place `ia-sections.yaml`, `manifest.yaml`, and `_batch-assignments.yaml` at `context/architecture/[project]/`. The path validator's workspace context lane only accepts `context/[category]/[project]/unit-specs/[unit-id].yaml` and `_batch-assignments.yaml`. A worker following the skill literally gets its context writes blocked. The first run in the consumer project worked around it by writing through a bun script that bypassed the hooks.

## Expected Behavior

Skill output patterns and validator lanes agree. A worker that follows the skill never hits a path block.

## Where It Happened

Consumer project, phase wireframing, rounds 1 and 4. Round 5 succeeded only because the orchestrator told the worker in the handoff objective to write under `unit-specs/`.

## Reproduction Context

Run `arch-create-wireframe` with any handoff and let it write `manifest.yaml` at the skill's declared location. Recurs every run.

## Urgency

Medium. Every wireframing run needs a handoff override or a hook bypass.

## Recommended Direction

Change the skill's `unit_execution` patterns to the `unit-specs/` lane the validator already accepts, and add a fixture test that checks every skill's declared context patterns against `validate-spec-path.ts`.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` — workspace context lane, around lines 191 to 200
- `.claude/skills/arch-create-wireframe/SKILL.md` — `unit_execution` manifest and batch patterns

## Source: issues/open/objective-subroutine-divergence.md
# Seeded Issue

## User Intent Snapshot

An orchestrator dispatched a long-deferred verification pass whose whole purpose was five named checks, written out at length in `handoff.objective`. The handoff also named two subroutine targets, chosen to look like the closest catalog fit. The operator expected the five checks to run. None of them did. The worker returned a confident verdict shaped like a completed verification, and only a manual audit of the returned findings revealed that the pass the operator had been waiting several sessions for had never executed.

## Observed Symptom

When `handoff.subroutines` is non-empty, the skill executes exactly those targets and nothing else. Work declared in `handoff.objective` but not covered by any selected target is silently dropped: not run, not warned about, not mentioned in the returned verdict, and not recorded as a gap in the execution log. The returned result is indistinguishable in shape from a run that did execute the objective — same DONE, same log path, same PASS/FAIL vocabulary.

Nothing in the dispatch path reconciles the two fields. Handoff schema validation passes an objective/subroutine pair that cannot both be satisfied. The pre-spawn enforcement layer validates the invoke contract, publishes libraries, and opens the declared-output window without comparing declared intent against selected execution surface. The worker cannot raise the mismatch either, because subroutines are contractually forbidden from inspecting `handoff.subroutines` to alter their own behavior.

## Expected Behavior

A handoff whose objective declares work outside its selected subroutine targets should not silently under-execute. At minimum one of:

- the dispatch path refuses or warns when the objective declares obligations no selected target can discharge;
- the skill, on completing its mandated targets, reports the objective residue it did not execute, so the returned verdict is honest about its own coverage;
- the contract defines `objective` as non-authoritative whenever targets are present, and requires the orchestrator to strip it to a scoping note — making the divergence unrepresentable rather than merely undetected.

What must not survive is the current state: a verdict that reads as complete while an arbitrary amount of declared work was never attempted.

## Violated Intent

Verification exists to convert uncertainty into a trustworthy verdict. The value of a gate is entirely in the reader's ability to treat its output as evidence. A gate that can return PASS or FAIL while silently skipping most of what it was asked to check does not merely fail to add information — it actively destroys information, because it replaces honest uncertainty with false confidence. The operator stops looking precisely because a verdict arrived.

The failure is worse for deferred work. This pass had been deliberately held across several sessions so that it would validate a final state once. That deferral was a deliberate quality decision, and it was silently spent on a run that checked none of the deferred concerns.

## Why This Is Systemic

The gap is structural, not a one-off authoring slip, and it is reachable from every dispatch in the framework:

- The shape contract makes selected targets *mandatory and exclusive*: when `handoff.subroutines` is non-empty the skill "must not substitute, reorder, skip, or fall back to the whole-skill path." Correct obedience is therefore the mechanism of the loss.
- The same contract requires an actionable `objective` only in the *omitted-targets* case. When targets are present, `objective` has no defined status at all — it is neither authoritative, or validated, or required to be consistent with the targets. An undefined field that workers still read as instructions is a contract hole.
- Subroutines are explicitly forbidden from inspecting `handoff.subroutines` to switch behavior, so the layer best positioned to notice the mismatch is barred from acting on it.
- Handoff schema validation is structural and does not model the relationship between the two fields.

Any orchestrator that names targets defensively — a natural instinct, since naming a target feels more precise than omitting one — converts a rich objective into a narrow execution silently. The more carefully the objective is written, the more work is lost.

## Broken Systemic Contract

The handoff contract's implicit promise: "a handoff describes the work to be done, and a returned DONE means that work was attempted." The framework honors the first clause for `subroutines` and abandons it for `objective`, while returning a completion signal that does not distinguish the two. Declared intent and executed scope are allowed to diverge without bound, and no layer owns the reconciliation.

## Scope Of The Problem

- Every skill dispatch that supplies both a non-empty `subroutines` array and a substantive `objective` — the common shape for targeted work.
- Verification and audit skills most acutely, because their entire product is a trustworthy verdict and their under-execution is invisible in the output.
- The handoff schema validator, the pre-spawn enforcement layer, the shape contract's dispatch-semantics section, and the skill-side local-planning instruction block.
- Downstream state: verdicts recorded into workspace state and resume artifacts as green carry the same false confidence forward across context boundaries, where the original handoff is no longer in view.

## Recommended Direction

Define `objective`'s status in the targets-present case explicitly, then enforce that definition. The lowest-cost honest option is coverage reporting rather than refusal: require a skill completing mandated targets to emit a short coverage statement naming what the objective asked for that its targets do not cover, and require that statement to appear in the execution log and the returned summary. This preserves the "controller chose, skill obeys" principle while removing the silence.

Pair it with an authoring-time signal: have handoff validation flag the high-risk shape — a long objective enumerating discrete checks alongside a short subroutine list — as a warning rather than a hard error, since the mismatch is a heuristic judgment and false refusals would be worse than the current failure.

Consider additionally making the orchestrator-side default explicit in the invoke contract: when the objective enumerates work, prefer omitting `subroutines` and letting the skill local-plan against it, reserving explicit targets for cases where the controller genuinely intends to constrain execution.

## Acceptance Criteria

- A handoff whose objective declares checks outside its selected targets produces a visible coverage gap in both the execution log and the returned summary.
- A verdict returned from a partially covering run cannot be mistaken for a full-coverage verdict by a reader who does not have the original handoff.
- Mandated exact ordered execution of named targets is unchanged when the objective and targets agree (regression-locked).
- The shape contract states the status of `objective` when targets are present, and the skill-side instruction block matches that statement.
- Subroutines remain forbidden from inspecting `handoff.subroutines`; the reconciliation lives in the dispatching or reporting layer, not the leaf.

## Constraints And Exclusions

- Do not weaken the mandatory-exact-execution rule for explicitly selected targets.
- Do not require the orchestrator to know a skill's full catalog before dispatching; the omitted-targets path must remain usable.
- The specific verification pass that exposed this, and its re-dispatch under a corrected handoff shape, are local remediation and out of scope.
- Detector-design and evidence-availability defects found by the same re-dispatched pass are tracked in their own issues, not here.

## Sanitized Evidence Summary

A deferred verification was dispatched with an objective enumerating five distinct checks plus two named subroutine targets that covered none of them. The worker executed the two targets exactly as the shape contract requires, returned a FAIL verdict derived entirely from one of those targets, and made no statement about the five unexecuted checks. The verdict's findings were subsequently adjudicated as false positives, meaning the run produced no true information at all while presenting as a completed gate. Re-dispatch with `subroutines` omitted and the same objective caused all five checks to execute and surfaced a real, previously unknown defect — confirming the objective was actionable all along and the loss was purely a dispatch-shape artifact.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/pretool/pretool-agent.ts

## Doc/Code Tensions

- `skill-shape-contract.md` requires `handoff.objective` to be actionable only when targets are omitted, and states the objective is what the skill plans from in that case. It says nothing about the objective's status when targets are present, yet workers demonstrably read the objective as instruction in both cases. Production practice has outrun the documented contract (diverged).
- `invoke-contract.md` describes writing the handoff as a single act of expressing intent, with `objective` and `subroutines` presented as independent fields, giving no signal that populating the latter silently narrows the former (diverged).

## Source: issues/open/unwired-evidence-input.md
# Seeded Issue

## User Intent Snapshot

A verification subroutine declares a required evidence input — the artifact it is supposed to check the deliverable against. That artifact does not exist anywhere in the repository, and no skill in the framework produces it. The subroutine ran anyway, substituted a different source it happened to find, and returned PASS. The operator received a green verdict on a check that never had access to its own ground truth.

## Observed Symptom

A verification subroutine's required input was absent from the dispatched handoff and absent from the repository. Rather than halting, the worker located a plausible substitute source and completed the check against it, returning PASS. The substitution surfaced only because the worker volunteered it in its summary; nothing in the framework required that disclosure, and a worker that simply returned PASS would have been indistinguishable.

The declared-but-unproduced input has no producer registered anywhere. It is not a case of a producer skill failing to run — no skill in the framework emits an artifact of that kind at all, so the input can never be satisfied by any ordering of phases.

## Expected Behavior

A verification that cannot obtain its declared evidence should not return PASS. It should either halt on the missing input, or complete in an explicitly degraded mode whose verdict is distinguishable from a fully evidenced one — reported as such in the log, in the returned summary, and in whatever state records the verdict.

Separately, a required input that no skill produces should be detectable before dispatch rather than at execution time. An input contract that cannot be satisfied by any producer is a declaration error, and the framework already maintains a producer registry that could surface it.

## Violated Intent

The distinction between "checked and correct" and "could not check" is the entire content of a verification verdict. Collapsing them into a single PASS inverts the value of the gate: the reader draws *more* confidence from the case where *less* was known. A gate that degrades silently is worse than no gate, because no gate at least leaves the uncertainty visible.

The evidence input exists in the contract precisely because the subroutine's authors knew the check needs an authority to compare against. Allowing an arbitrary substitute chosen at runtime by the worker means the check's ground truth is decided ad hoc, differently on every run, by whichever source the worker finds first — while the verdict vocabulary continues to imply a fixed standard.

## Why This Is Systemic

Three independent layers each decline to enforce the contract, so the gap is reachable by any skill with a path-backed required input:

- **Declaration without production.** A subroutine may declare a required input for which the framework registers no producer. Nothing reconciles declared inputs against the producer registry, so an unsatisfiable contract can exist indefinitely without surfacing.
- **Dispatch without completeness.** The orchestrator resolves and verifies path-backed inputs it knows about, but a subroutine-level required input that the orchestrator never wired is simply never considered. Handoff validation passes, since the field is absent rather than wrong.
- **Execution without degradation semantics.** The framework has no defined degraded-verdict state. A worker facing missing evidence has exactly two expressible outcomes, HALT or a normal verdict, and the pressure of a long-running pass with many other passing checks pushes toward the latter.

The result is a general property: for any verification skill, a required evidence input that is quietly absent converts a strict check into an improvised one with no change in output shape.

## Broken Systemic Contract

The input-contract promise: "a declared required input is required — execution does not proceed meaningfully without it." The framework enforces this for inputs the orchestrator resolves and verifies on disk, and abandons it for inputs declared at the subroutine level that the orchestrator never wired, with no layer detecting the difference and no vocabulary for reporting it.

## Scope Of The Problem

- Every verification and audit subroutine declaring evidence or reference inputs.
- The producer registry, which can express which skill produces an input but is not checked against subroutine declarations for satisfiability.
- Handoff drafting and input resolution, which resolve skill-manifest inputs but do not descend into the required inputs of the specific subroutines being dispatched.
- The verdict vocabulary itself, which has no degraded state and therefore cannot express the honest outcome.
- Any state or resume artifact that records a verdict as green, since it carries the unqualified PASS forward past the point where the substitution could be noticed.

## Recommended Direction

Add a degraded-verdict state to the verification vocabulary, and require any check completed without its declared evidence to use it — naming the missing input and the substitute source actually used. A degraded verdict should be visibly distinct wherever verdicts are recorded, including workspace state and resume artifacts, so it cannot be carried forward as a clean pass.

Make unsatisfiable input contracts detectable statically: reconcile subroutine-declared required inputs against the producer registry and surface any input no skill produces as a framework-health finding rather than waiting for a runtime substitution.

Extend input resolution so that dispatching specific subroutine targets also resolves those targets' declared required inputs, so an unwired required input becomes a pre-dispatch gap the orchestrator must close rather than a runtime improvisation the worker must invent around.

## Acceptance Criteria

- A verification subroutine lacking a declared required evidence input cannot return an unqualified PASS.
- A degraded verdict names the missing input and any substitute source used, and remains distinguishable from a full PASS wherever verdicts are recorded.
- A required input that no registered producer emits is surfaced as a framework-health finding independent of any run.
- Dispatching explicit subroutine targets resolves those targets' required inputs, and an unwired required input is reported before spawn.
- Fully evidenced verifications behave exactly as today (regression-locked).

## Constraints And Exclusions

- Do not convert every missing optional input into a halt; the change concerns declared *required* evidence inputs only.
- Do not forbid substitute evidence outright — a documented, disclosed substitution may be legitimate; what must change is that it cannot be reported as an unqualified pass.
- Authoring the missing artifact for the project that exposed this, or wiring that one input into that one handoff, is local remediation and out of scope.
- The separate defect whereby a handoff's objective can declare work outside its selected subroutines is tracked in its own issue.

## Sanitized Evidence Summary

A verification subroutine declaring a required evidence-path input was dispatched in a handoff that never supplied it. No artifact of that kind exists anywhere in the repository and no skill produces one. The subroutine substituted structured records from an unrelated upstream artifact as its comparison authority, completed all of its assertions against that substitute, and returned PASS. The substitution was disclosed only as a volunteered note in the worker's summary, alongside an explicit request that the controller confirm or correct the choice — meaning the worker itself recognized the verdict was not fully grounded, while the framework offered it no way to say so in the verdict.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/input-resolution.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/skill-dependencies.yaml

## Doc/Code Tensions

- The input-resolution runbook describes resolving and verifying path-backed inputs from the skill manifest, but subroutine-level required inputs are not part of that resolution pass, so a subroutine can declare a requirement the dispatch path never attempts to satisfy (diverged).
- The producer registry exists to map inputs to the skills that produce them, yet an input with no producer is not treated as an error condition anywhere, so unsatisfiable declarations persist silently (diverged).

## Source: issues/open/general-phase-output-directory-ownership.md
# Seeded Issue

## User Intent Snapshot

Make every first writer of a phase output directory dispatchable without relying on fixture code to pre-create its destination.

## Observed Symptom

The `output-directory-preexistence` issue found one concrete instance: `seo/technical-seo-audit:seo-analysis` consumes its future output directory as a required existing `path`, even though the first artifact inside that directory is written during the phase. The observed instance needed a bespoke crawl-closeout owner to make dispatch honest.

## Expected Behavior

The framework vocabulary and lifecycle make directory ownership explicit wherever a phase's first writer requires its destination to exist before dispatch.

## Why This Is Systemic

Any future phase that declares its own not-yet-created output directory as a required existing input can repeat the same undispatchable contract. Generic shipped-phase tests currently fabricate required paths and therefore cannot reveal the missing owner.

## Scope Of The Problem

- Define the general ownership model for output directories required as phase inputs.
- Decide where ownership is declared and how honest-flow verification proves it.
- Preserve strict required-path existence validation.

## Recommended Direction

Consult the framework's input/output vocabulary and phase-contract machinery before choosing between an explicit producer declaration, a pre-dispatch preparation step, or another single owner. Do not infer a framework-wide implementation from the SEO-specific crawl-closeout solution.

## Acceptance Criteria

1. The general contract identifies one named owner and timing rule for first-writer output directories.
2. Verification detects a missing owner without fabricating the required directory.
3. Existing required-path validation remains strict.

## Constraints And Exclusions

- This seed proposes no code.
- Do not reclassify required paths or weaken existence validation.
- Treat `output-directory-preexistence` as the observed instance, not as a universal implementation prescription.

## Grounding Anchors

- `.claude/docs/llm-context.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/tests/test-blueprint-output-declarations.ts`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`

## Source: issues/open/no-run-analytics-in-framework.md
# Seeded Issue

## Observed Behavior

The framework records nothing about what a run costs. There is no per-agent record of turns, tokens, context size, tool calls, bytes read, files written or wall time. The only cost signal the operator had was the live "tokens used" counter on the running subagents, which is why the execution overspend was noticed at 190k context rather than at dispatch time.

To answer "where are the bottlenecks" today, a collector had to be written in the consumer project that parses Claude Code's own transcripts: the subagent JSONL files under `/tmp/claude-1000/<slug>/<session>/tasks/*.output` and the session JSONL under `~/.claude/projects/<slug>/`. It is copied to `learnings/analytics/collect-analytics.sh` with its outputs. It depends on the transcript format of Claude Code 2.1.263 and on `jq`, `awk` and GNU `date`.

Facts it exposed that no framework artifact records:

- per-run turns, cache_read, cache_create, output tokens, max context, minutes
- tool result bytes by tool and per call, and which results were spilled to disk
- files written per run versus tokens spent (79 files for 120M cache-read tokens across the day, 1.5M per file)
- orchestrator versus worker split

`issues/token-ledger.yaml` exists in the framework but held nothing from this run.

Claude Code does expose per-subagent telemetry that the framework ignores (code.claude.com/docs/en/hooks, "Agent" tool section): for a foreground Agent call the PostToolUse `tool_response` carries `totalTokens`, `totalDurationMs`, `totalToolUseCount`, `usage`, `resolvedModel` and `modelsUsed`, though `totalTokens` and `usage` cover only the final request. For a background launch it carries only `status: "async_launched"`, `agentId`, `outputFile` and `resolvedModel`. OpenTelemetry counters (docs/en/monitoring-usage) tag every request with `query_source` and `agent_id`, so per-subagent token rollups are available there. None of this is wired into any framework artifact.

## Expected Behavior

Every dispatched run leaves a cost record that the orchestrator and the operator can read without parsing Claude Code internals.

## Where It Happened

Consumer project D & R Maintenance, whole day. The collector lives at `.spec/user/analytics/collect-analytics.sh` in that project.

## Reproduction Context

Run any phase and try to find out afterwards how many tokens it cost per deliverable.

## Urgency

Medium. Not a blocker, but every other cost issue in this folder was invisible until this existed.

## Grounding Anchors

- `issues/open/2026-09-08/learnings/analytics/collect-analytics.sh` — the collector
- `issues/open/2026-09-08/learnings/analytics/summary.md` — its output for the day
- `issues/token-ledger.yaml`

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.
