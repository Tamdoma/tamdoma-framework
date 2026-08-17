# Seeded Issue

## User Intent Snapshot

**Requested change:** The satellite-network status-report phase must have its required operator design-system tooling provisioned by a declared step (a bootstrap phase, a default shipped asset, or an explicit produced dependency) rather than hard-requiring a directory that nothing in the pipeline creates.

**Outcome sought:** Reaching the pre-approval status-report phase on a network never fails on missing operator-design-system files that no prior phase, skill, or install step was ever responsible for producing. Either the files ship as a framework default, or a named upstream step produces them, or the requirement is declared as an input the operator must supply before the phase can run.

**Why this matters now:** A completed network reached its status-report phase and the preflight resolves the operator design system from a default path (`.claude/shared/design-systems/_operator/{design-system.md,tokens.yaml}`) that does not exist — the parent `design-systems/` directory is absent from the install entirely. The phase cannot render, and no prior phase, command, or documented setup step is responsible for creating that directory.

## Observed Symptom

The status-report preflight resolves the operator design-system root to a fixed default location and hard-fails (`OPERATOR_DS_MISSING`) when the `design-system` and `tokens` files are not present there. On this install the entire `design-systems/` tree under the shared framework directory is absent. The handoff provides no override, so the default is the only path tried, and it is empty. Nothing upstream in the network pipeline emits those files, so a correctly-built, fully-audited network still cannot reach a rendered status report.

## Expected Behavior

The status-report phase's operator design-system dependency should be satisfiable by a declared mechanism: either the framework ships a default operator design system at the resolved path, or a named bootstrap/setup step (run once per install or workspace) produces it, or the phase declares it as a required operator-supplied input verified before dispatch. In every case, an operator following the documented flow reaches a renderable status report without discovering, only at HALT time, that a required asset directory was never created by anyone.

## Violated Intent

- A phase's required inputs are meant to be produced by a declared upstream owner (a prior phase, a shipped default, or an explicit operator-supplied input). This required design-system dependency has no declared owner in the pipeline.
- The default-path resolution is meant to be a convenience that points at an asset the framework provides. Here it points at an asset the framework never provides, so the "default" is a guaranteed failure on a clean install.
- The phase is a read-only observability surface meant to run whenever the underlying network state is ready; instead it is gated on unrelated tooling that the network build never establishes.

## Why This Is Systemic

The requirement lives in the shared status-report skill's preflight and applies to every network on every install. It is not scoped to one workspace: any install that has not separately, and undocumentedly, populated the operator design-system directory reproduces the failure the first time any network reaches the status-report phase. Because no phase declares or produces the dependency, the gap is structural — the pipeline can be followed correctly from foundation-init through audit and still arrive at a phase whose inputs were never anyone's responsibility to create.

## Broken Systemic Contract

A phase promises that following the pipeline to its boundary leaves its required inputs satisfied by declared owners. The status-report phase breaks that promise: it requires operator design-system files at a resolved default path, but no shipped default, no upstream phase, and no verified operator-supplied-input declaration is responsible for placing them there. The dependency is required by the consumer and produced by no one.

## Scope Of The Problem

In scope (systemic): giving the status-report phase's operator design-system dependency a declared owner — a shipped framework default at the resolved path, a named bootstrap step that produces it, or a verified operator-supplied input contract — so the phase is reachable by following the documented flow.

Out of scope: the visual/token content of any particular operator design system (a design decision); the network-config schema-migration gap the same run also hit (tracked separately); the status-report renderer's behavior once its inputs are present.

## Recommended Direction

- Give the dependency one declared owner: ship a default operator design system at the resolved path as part of the framework, OR add a named bootstrap step (install- or workspace-scoped) that produces it and document it as a prerequisite of the status-report phase.
- If the design system is intended to be operator-specific, declare it as a required operator-supplied input on the status-report handoff and verify its presence at dispatch (the same way other path-backed inputs are verified before spawn), so a missing design system is caught as an input-resolution gap before dispatch rather than as a preflight HALT.
- Document the dependency and its owner on the status-report skill surface so a consumer learns the requirement without hitting the HALT.

## Acceptance Criteria

- On a clean install with no manual out-of-band setup, reaching the status-report phase does not fail on a missing operator design system: the dependency is provided by a shipped default, produced by a named step, or declared and verified as a required input before dispatch.
- If the design system is a required operator-supplied input, its absence is reported at input-resolution/dispatch time with a clear instruction, not as a late preflight HALT.
- The status-report skill surface documents the design-system dependency and names its owner.

## Constraints And Exclusions

- Do not remove or weaken the styling requirement itself; the fix gives the dependency an owner, it does not make the report style-less.
- Do not silently auto-generate an operator-specific design system to paper over the gap; if the asset is operator-specific, request it explicitly.
- Do not couple this to the network-config migration issue beyond noting the shared originating run.

## Sanitized Evidence Summary

A fully-built, fully-audited network reached its read-only status-report phase and could not render because the phase's preflight hard-requires operator design-system files at a fixed default path that nothing in the framework ships or produces — the shared design-systems directory was absent from the install. The dependency is required by the consumer phase but has no declared producer, shipped default, or verified operator-supplied-input contract, so following the documented pipeline still lands on an unsatisfiable requirement.

## Grounding Anchors

- .claude/skills/cast-satellite-status-report/scripts/preflight.ts
- .claude/skills/cast-satellite-status-report/SKILL.md
- .claude/shared

## Doc/Code Tensions

- `cast-satellite-status-report` SKILL.md lists `operator_ds_root` as an optional input and `ds_root_override` as test-only, implying a working default exists when the option is omitted; the preflight instead hard-fails on the default path when the files are absent, and no doc names what produces them.
- The skill is described as a read-only observability surface that turns existing ledger/artifact JSON into a report, yet it depends on an operator design-system asset that is neither part of that network state nor produced by any network phase, and this coupling is undocumented.
