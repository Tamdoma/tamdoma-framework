# Seeded Issue

## User Intent Snapshot

The operator ran a composed framework skill (the gated framework-update entrypoint) and expected its composed sub-skills to execute through the framework's canonical invocation path without tool-level errors. Instead the executing agent hit a hard harness rejection with no framework guidance, prompting the question of whether cross-skill invocation is systemically broken.

## Observed Symptom

While executing a composed skill whose body says "Run `<sub-skill>`", the executing agent attempted a native `Skill` tool invocation of the referenced sub-skill. The harness rejected the call with `Skill <name> cannot be used with Skill tool due to disable-model-invocation`. The framework's own corrective message — the `skill-invocation-non-canonical` enforcement rule that redirects the caller to the canonical spawn lane — never appeared, because the harness-level `disable-model-invocation` rejection fires before PreToolUse hooks run.

## Expected Behavior

Two layers were expected to prevent this:

1. **Prose layer**: a composed skill's cross-skill reference should carry enough lane context that the executor routes through the canonical path (resolve a handoff via `handoff-resolver.ts`, spawn through the Agent/Task lane) instead of reaching for the native `Skill` tool.
2. **Enforcement layer**: if a native `Skill` call is attempted anyway on a registered framework skill, the `skill-invocation-non-canonical` rule (priority 19) should refuse it with an instructive message pointing at `invoke-contract.md` and the canonical lane.

Neither layer functioned: the prose gave no lane instruction, and the enforcement rule is unreachable for flagged skills.

## Violated Intent

- `invoke-contract.md` ("Do not invoke a registered framework skill through the native `Skill` tool" and "When native `Skill` invocation rejects a `disable-model-invocation: true` skill, the rejection is not permission to inline the skill") defines the canonical lane and the recovery procedure, but that contract lives in orchestrator runbooks that are not guaranteed to be in the executor's context when a composed skill is directly slash-invoked or runs as a forked worker.
- `orchestrator.md` runtime model: registered framework skills spawn through the canonical lane so PreToolUse can inject libraries and enforce spawn authority. A bare `Run <skill>` instruction in composed prose undermines that model by inviting the non-canonical lane.
- The `skill-invocation-non-canonical` rule's stated purpose — blocking native Skill calls with a redirect — is defeated by harness ordering for every skill that sets `disable-model-invocation: true`, which is effectively the whole registered catalog.

## Why This Is Systemic

- Nearly every registered framework skill (~70) sets `disable-model-invocation: true`; the flag is also baked into `_template` and the `meta-create-skill` kit templates, so every future skill inherits it.
- At least seven composed skills embed bare "Run/Invoke `<skill>`" prose referencing flagged skills: the framework-update entrypoint (four sub-skill references), the three PBN teardown wrappers, the PBN status wrapper, the PBN drip wrapper, and the operator-DS bootstrap. Every one of those references invites the exact failure observed.
- The guard-reachability defect is universal, not per-skill: because the harness rejects flagged skills before PreToolUse, the framework's redirect rule can never fire for any flagged skill. The enforcement layer designed to teach lane discipline is dead code precisely where it is needed; the executor sees only the terse harness error, and correct recovery then depends entirely on whether `invoke-contract.md` happens to be in context.

## Broken Systemic Contract

Two clauses of one contract — "cross-skill invocation always resolves to the canonical spawn lane" — are broken:

1. **Composed-skill prose contract**: `SKILL.md` bodies may reference other registered skills without stating the invocation lane. The skill-shape contract does not require cross-skill references to carry lane annotation, so the lane rule exists only in orchestrator runbooks outside the composed skill's own text.
2. **Guard reachability contract**: the framework assumes PreToolUse enforcement observes every native `Skill` attempt on a registered skill. In the live runtime, harness-level `disable-model-invocation` rejection precedes PreToolUse, so the assumption is false for flagged skills and the documented "the `skill-invocation-non-canonical` guard blocks those calls at priority slot 19" behavior cannot occur.

## Scope Of The Problem

- All composed skills whose prose references other registered skills by bare "Run/Invoke" wording.
- The skill-shape contract and the `meta-create-skill` / `_template` authoring surfaces that govern how new skills write cross-skill references.
- The `skill-invocation-non-canonical` rule and the documentation (`invoke-contract.md`, orchestrator runbooks) that describe its blocking behavior.

## Recommended Direction

1. Add a durable clause to the skill-shape contract: any `SKILL.md` prose reference that directs execution of another registered framework skill must state the canonical lane (resolve handoff, spawn through Agent/Task; native `Skill` invocation is rejected by design). A short shared boilerplate sentence is sufficient.
2. Update the existing composed skills' cross-skill prose to comply, and update the `meta-create-skill` kit templates and `_template` so newly authored skills inherit the lane wording.
3. Correct the documented enforcement claim: `invoke-contract.md` and the rule header should acknowledge that harness-level `disable-model-invocation` rejection precedes PreToolUse, so the rule is a backstop for unflagged registered skills only. The primary defense for flagged skills is the prose-level lane annotation plus the existing recovery clause.
4. Add a deterministic verification (lint/test in the hooks verify suite) that scans registered `SKILL.md` bodies for bare run/invoke references to registered skill names lacking lane annotation, so the prose contract cannot silently regress.

## Acceptance Criteria

- The skill-shape contract carries an explicit cross-skill lane-annotation requirement.
- No registered `SKILL.md` instructs execution of another registered skill without the canonical-lane wording; authoring templates emit compliant wording.
- Framework documentation no longer claims the `skill-invocation-non-canonical` rule intercepts native Skill calls on flagged skills; its actual reachability is stated.
- A repeatable check fails when a bare cross-skill run/invoke reference is introduced.
- Re-running the observed workflow (composed framework update) produces no native `Skill` rejection: the executor routes sub-skill execution through the canonical spawn lane on the first attempt.

## Constraints And Exclusions

- Do not change the `disable-model-invocation: true` policy itself; the flag's context-economy and authority-gating purposes stand.
- Upstream Claude Code harness behavior (rejection ordering, and the open upstream issues about the flag also blocking user slash commands and subagent preloading) is out of scope; the framework must work within current harness semantics.
- Inline execution after a rejection remains forbidden; this issue does not revisit that rule.
- No changes to the orchestrator runtime model, handoff schema, or spawn-authority gates.

## Sanitized Evidence Summary

During a composed framework-update run, the executing agent followed a bare "Run `<sub-skill>`" instruction by calling the native Skill tool; the harness rejected it because the target sets `disable-model-invocation: true`, and the framework's redirect enforcement rule never fired because harness rejection precedes PreToolUse. A registry scan shows the flag on effectively all registered skills and bare cross-skill run/invoke prose in at least seven composed skills, making the failure reproducible wherever composed prose meets a flagged target.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/workflow/orchestrator.md
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts
- .claude/skills/admin-factory-update/SKILL.md
- issues/config.yaml

## Doc/Code Tensions

- `invoke-contract.md` states "the `skill-invocation-non-canonical` guard blocks those calls at priority slot `19`", and the rule's header claims it "Blocks registered framework skills from using the native Skill tool" — but the live harness rejects `disable-model-invocation: true` skills before PreToolUse runs, so the guard cannot fire for any flagged skill. The doc claims an enforcement path the runtime does not honor for the flagged (i.e., near-total) case.
- Upstream Claude Code documentation describes `disable-model-invocation` as blocking only autonomous model invocation while preserving user slash-command access; open upstream issue reports (claude-code #26251, #38969, #43809) indicate the flag currently blocks more broadly, including subagent preloading. External to this framework; recorded as context for the constraint that harness semantics must be taken as-is.
