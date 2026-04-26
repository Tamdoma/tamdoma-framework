# Position

Codex's implementation position is that issue 01 should publish the contract as the canonical source of truth and perform only the smallest compatibility edits needed to keep the existing docs coherent. It should not become the runtime-validation issue.

The inherited planning decision is no longer the older singular `handoff.subroutine` model. The current contract is:

```text
handoff.subroutines present and non-empty
  -> mandatory exact ordered execution
  -> SKILL.md executes each listed own-skill subroutine in array order

handoff.subroutines omitted or empty
  -> delegated local planning
  -> SKILL.md chooses best-fit advertised subroutine(s), whole-skill/default, or HALT
```

That rule is mode-independent. `handoff.mode` still matters for workspace, paths, logs, checkpoint context, and verification context, but not for dispatch authority. Dispatch authority is the presence or absence of `handoff.subroutines`.

This is the right shape because it keeps orchestrator context clean. In Blueprint Mode, blueprints already carry exact ordered `subroutines:` when the author wants fixed targets, and the orchestrator should carry those entries verbatim. When no target is present, the spawned skill is already reading `SKILL.md`, so local subroutine planning belongs there, not in the orchestrator.

The existing implementation plan is directionally useful but stale in two ways:

1. It still mixes older singular wording (`subroutine`) with the new plural ordered-array contract (`subroutines`).
2. It lists runtime/code-facing changes such as resolver and library-injection coordination even though issue 01's non-goal says not to change hook behavior. That tension must be resolved before execution.

Codex recommends treating issue 01 as contract publication plus documentation alignment. Any required code enforcement should be explicitly minimal and compatibility-preserving, or deferred to issue 03.

# Recommended Direction

The implementation should first decide the canonical contract location, then update docs to point to that one source.

Recommended canonical path:

```text
.claude/workflow/skill-shape-contract.md
```

This is preferable to burying the contract inside an existing runbook because the contract spans orchestrator docs, handoff docs, blueprint behavior, SKILL.md shape, and subroutine ownership. A single file gives issues 02 through 08 one stable anchor surface.

The contract document should define these sections:

1. `Purpose and Scope`
2. `SKILL.md Ownership`
3. `Subroutine Ownership`
4. `Explicit Target Execution`
5. `Omitted Target Local Planning`
6. `What This Contract Does Not Govern`
7. `Citation Anchors`

The `SKILL.md Ownership` section should require the future `SKILL.md` structure to include:

```text
Purpose
Universal rules
Startup / handoff validation
Subroutines catalog
Direct Mode Local Planning
Subroutine Execution Contract
Output / logging / verification
```

The advertised subroutine catalog should carry enough routing information for local planning:

```text
id
purpose
use when
key inputs / outputs when helpful
whether it can participate in multi-subroutine local plans
```

The `Direct Mode Local Planning` block should say:

```text
When handoff.subroutines is omitted or empty, first look for the best helpful advertised subroutine or ordered subroutine set.
Use the whole-skill/default path when it is the better fit.
HALT when no safe plan exists or required inputs are missing.
Record the chosen plan and rationale in the execution log.
```

The `Explicit Target Execution` section should say:

```text
When handoff.subroutines is non-empty, execute exactly those entries, in array order.
Do not substitute, skip, reorder, or add entries.
Run all entries inline inside the same skill invocation.
Do not spawn Task/Agent from inside the skill.
```

Doc pointer edits should be small:

- `.claude/workflow/orchestrator.md`: add one reference row or short pointer to the contract.
- `.claude/workflow/orchestrator/invoke-contract.md`: explain that the invoke path can carry `subroutines` as an optional ordered array, and omitted/empty delegates planning to `SKILL.md`.
- `.claude/workflow/orchestrator/handoff-schema.md`: document `subroutines` as the semantic contract and keep examples clear.
- `.claude/docs/reference-index.md`: add the new contract file.

I would not edit `.claude/skills/_template/SKILL.md` in issue 01. Issue 02 owns generator/template updates. Issue 01 can describe the required future structure, but it should not implement it in templates.

The implementation plan also needs to be explicit about singular compatibility. The live repo still contains many references to `handoff.subroutine`, including `handoff-schema.md`, `invoke-contract.md`, shared boilerplate, `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and tests. Issue 01 should not casually break those. The safest contract-level wording is:

```text
Contract target: handoff.subroutines ordered array.
Compatibility: current singular handoff.subroutine remains legacy surface until issue 03 performs validation/runtime migration.
```

If issue 01 touches examples, it may show the new plural shape. If it touches runtime code, that should be limited to compatibility aliases and must be named as a deliberate scope exception. My preference is to leave runtime code to issue 03.

# Risks

1. **Scope creep into issue 03.**

The planning brief now mentions resolver and library-injection coordination. Those are runtime enforcement surfaces. Changing them here risks turning a contract issue into a validation issue. If they are touched, the implementation must state why docs alone are insufficient and must keep behavior backward compatible.

2. **Breaking current singular handoffs.**

The repo currently uses `handoff.subroutine` in docs, validation, library injection, tests, and examples. A hard rename to `subroutines` in issue 01 would create a cross-repo break. The implementation should either document the target contract only or provide compatibility until issue 03 migrates validation.

3. **Weak `SKILL.md` local planning structure.**

If the contract merely says "choose a subroutine" without requiring catalog metadata, the spawned skill will not have enough information to choose well. The catalog shape and Direct Mode Local Planning block are essential.

4. **Reintroducing orchestrator context pollution.**

Docs must not tell the orchestrator to read full `SKILL.md` files to choose Direct Mode subroutines. The orchestrator chooses the skill and writes the handoff. The skill performs local planning after spawn.

5. **Hidden subroutine orchestration inside subroutines.**

Multi-subroutine execution is allowed only at the parent `SKILL.md` entrypoint. Individual subroutines remain leaf executors. They must not dispatch to siblings or spawn other skills.

6. **Duplicating the contract across docs.**

The implementation should not paste full contract prose into orchestrator, handoff, invoke, and overview docs. That will drift. Put the contract in one file and add short pointers elsewhere.

# Simpler Alternative

The simpler alternative is to update only `.claude/workflow/orchestrator/handoff-schema.md` and `.claude/workflow/orchestrator/invoke-contract.md`.

That is not enough. The biggest new requirement is the `SKILL.md` structure: advertised subroutine catalog plus Direct Mode Local Planning. Handoff docs alone cannot define that shape.

The smallest acceptable implementation is:

```text
1. Add .claude/workflow/skill-shape-contract.md.
2. Add pointer from orchestrator.md.
3. Add pointer/short semantic note in invoke-contract.md.
4. Add pointer/short semantic note in handoff-schema.md.
5. Add reference-index entry.
6. Update tracker README guardrail pointers.
```

Everything else should be deferred unless required to keep the docs internally consistent.

# Checklist

- [ ] Re-read `planning/plan.md` before implementation and follow the plural `handoff.subroutines` ordered-array decision.
- [ ] Decide canonical contract location, preferably `.claude/workflow/skill-shape-contract.md`.
- [ ] Create the canonical contract document with stable anchors.
- [ ] Include `#skill-md-allowed-content`.
- [ ] Include `#subroutine-as-execution-procedure`.
- [ ] Include `#explicit-target-execution`.
- [ ] Include `#omitted-target-local-planning`.
- [ ] Include `#mode-independent-dispatch`.
- [ ] Include `#skill-md-as-local-entrypoint`.
- [ ] Include `#local-plan-inline-execution`.
- [ ] Include `#one-shot-local-planning`.
- [ ] Include `#plural-subroutines-field`.
- [ ] Define `handoff.subroutines` as optional ordered array, 0..N.
- [ ] Define non-empty `handoff.subroutines` as mandatory exact ordered execution.
- [ ] Define omitted/empty `handoff.subroutines` as delegated local planning.
- [ ] Define `SKILL.md` catalog fields: id, purpose, use when, helpful inputs/outputs, multi-subroutine suitability.
- [ ] Define `Direct Mode Local Planning` block requirements.
- [ ] State that local planning uses `handoff.objective` and resolved inputs.
- [ ] State that missing objective or missing required inputs causes HALT, not guesswork.
- [ ] State that multi-subroutine execution runs inline within one skill invocation.
- [ ] State that subroutines are leaf executors and cannot spawn Task/Agent or dispatch siblings.
- [ ] State that `handoff.mode` may be read for non-dispatch concerns but not used as the dispatch discriminator.
- [ ] Add a pointer row in `.claude/workflow/orchestrator.md`.
- [ ] Add a short pointer in `.claude/workflow/orchestrator/invoke-contract.md`.
- [ ] Add a short pointer in `.claude/workflow/orchestrator/handoff-schema.md`.
- [ ] Add `.claude/docs/reference-index.md` entry for the contract.
- [ ] Do not edit `.claude/skills/_template/SKILL.md` unless the final implementation plan explicitly scopes a minimal pointer; issue 02 owns template changes.
- [ ] Do not migrate any existing skill.
- [ ] Do not add scanner behavior.
- [ ] Do not change hook validation unless the final implementation synthesis explicitly accepts that scope.
- [ ] If runtime code is touched, preserve backward compatibility with existing singular `handoff.subroutine` until issue 03 migrates validation.
- [ ] Run `rg -n "subroutine|subroutines|Direct Mode Local Planning|skill-shape-contract" .claude/workflow .claude/docs issues/skill-shape-migration` and inspect for contradictions.
- [ ] Run `bun run contracts:verify` if schema-adjacent docs or generated contracts are touched.
- [ ] Run `bun run hooks:verify` only if hook/runtime files are touched.
- [ ] Update `issues/skill-shape-migration/README.md` when the contract path becomes canonical.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude's position usefully sharpens three parts of the implementation brief:

1. The implementation plan itself is stale and should be normalized before synthesis. I agree that the remaining singular wording and the old Blueprint Mode warning against ordered subroutine lists now contradict the planning synthesis. The final `implementation/plan.md` should be rewritten as current-state instructions before anyone executes it.
2. The canonical contract file is the right home after surveying the two candidate existing docs. Claude's survey result supports the same conclusion as my independent position: publish one source at `.claude/workflow/skill-shape-contract.md` and use sibling docs as pointers, not duplicate doctrine.
3. Existing blueprint `subroutine:` usage should be audited as part of the additive field-shape expansion. If issue 01 publishes plural `subroutines` as the contract target while leaving active blueprint examples in singular form, later issues will inherit mixed vocabulary.

The main disagreement is scope around runtime code. Claude says the schema expansion must update the library-injection rule in the same implementation pass. I do not think that belongs in issue 01 unless the final synthesis explicitly overrides the planning non-goal. The planning brief says "No hook code is added or changed (issue 03)" and later repeats "No skill, hook, scanner, or generator is touched" while allowing the handoff schema to receive a coordinated additive expansion. That means issue 01 can document the target semantics in `handoff-schema.md` and `invoke-contract.md`, but hook behavior remains issue 03's enforcement surface.

The practical reason is risk, not purity. The live repo still has singular `handoff.subroutine` in validation, context embedding, shared promotion, library injection, tests, and examples. Touching only library injection would create a halfway runtime where one hook understands plural arrays but adjacent validators and context producers may still speak singular. Touching all of those would make issue 01 the runtime migration issue, which the plan explicitly avoids. The safer synthesis is:

```text
Issue 01:
  publish plural `handoff.subroutines` as the canonical contract target
  update schema/invoke/docs/examples enough to remove active prose contradictions
  record singular `handoff.subroutine` as legacy compatibility until issue 03

Issue 03:
  migrate validation/runtime/code paths from singular scalar to plural ordered array
  preserve omitted/empty semantics and single-entry compatibility
```

I also would make the `_shared/conventions/skill-shape.md` pointer optional, not required. The planning brief says to decide whether to add it based on discoverability. It is harmless if kept pointer-only, but it should not become an acceptance criterion for issue 01. The minimum durable contract is the workflow contract file plus thin pointers from the orchestrator-facing docs and reference index.

Finally, Claude's "zero hits for `handoff.subroutine` in active prose" verification is too broad for this issue unless the synthesis accepts a full doc/example cleanup. We should instead require zero contradictory active guidance, while allowing explicit legacy-compatibility mentions and issue-history addenda. Otherwise the verification rule will fight the compatibility sentence that both positions need.

My synthesis recommendation:

- Adopt Claude's plan-regression step.
- Adopt the canonical contract file and frozen anchors.
- Adopt blueprint singular-to-plural audit for active blueprint definitions and examples.
- Keep runtime hook/code migration out of issue 01 and assign it to issue 03.
- Treat `_shared/conventions/skill-shape.md` as optional pointer-only discoverability.
- Add a compatibility paragraph: canonical target is `handoff.subroutines`; singular `handoff.subroutine` remains legacy runtime surface until issue 03 migrates validation and hooks.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal substantially converges with the compatibility-first path. I agree with the concessions on hook/runtime scope, the optional skills-tree pointer, conditional informational-doc edits, and the full planning anchor list. That leaves only two implementation details to sharpen before synthesis.

First, issue 01 should not document `--subroutines` as an already-live resolver flag unless the resolver actually supports it in the same change. Claude's narrowed workstream says `invoke-contract.md` should document `--subroutines` as canonical while noting that `--subroutine` remains accepted until issue 03. That is still a small overstatement if issue 01 does not change runtime code. The safer wording is:

```text
Contract target:
  handoff.subroutines is the canonical field shape.

Current invocation surface:
  existing singular resolver/input forms remain the live compatibility surface
  until issue 03 migrates runtime parsing and validation.
```

In other words, `invoke-contract.md` can name the future canonical shape and explain the intended mapping, but it should not imply operators can rely on a new `--subroutines` CLI flag before issue 03 implements it. Documentation should not outrun the executable surface.

Second, blueprint conversion should be even more conservative than "audit plus safe single-entry conversions" if the runtime still consumes singular handoffs. The planning brief wants blueprint pluralization because plural-on-handoff is the target contract, but the implementation rebuttal now agrees runtime migration is deferred. That means the final synthesis should separate two cases:

```text
Blueprint prose/examples:
  update to plural `subroutines:` when the document is explanatory or contract-facing.

Executable blueprints consumed by current runtime:
  audit and record singular usages;
  convert only if existing generation already supports plural end-to-end;
  otherwise leave singular as compatibility and assign migration to issue 03.
```

This preserves the user's mental model without breaking the actual runner. The contract can say "plural is the shape we are moving to" while the implementation plan says "do not make live blueprints speak a field the runtime cannot yet carry."

I accept Claude's anchor correction: the final contract should publish all 13 planning anchors plus the additive `#plural-subroutines-field`, for 14 total. I also agree the implementation brief regression is the first step; it should combine the stale Direct/Blueprint wording fix with the runtime-scope narrowing above.

Net final Codex posture:

- Canonical contract doc, frozen anchors, and pointer edits: yes.
- `implementation/plan.md` regression before execution: yes.
- Hook/runtime code changes: no, issue 03.
- New live resolver flag wording: no, unless implemented now; otherwise describe as target contract only.
- Executable blueprint mass conversion: no, unless current runtime already supports plural end-to-end; otherwise audit and defer runtime-dependent conversions to issue 03.
- Informational docs and examples: update when they would otherwise teach the old contract.

After those two tightening edits, there is no real user-facing fork left. Synthesis can merge the positions mechanically into a docs-first contract publication plan with explicit compatibility boundaries.

## Addendum Log

- Rewritten as Codex's independent implementation position after the planning phase moved to plural `handoff.subroutines`, mode-independent omitted-target local planning, and `SKILL.md` Direct Mode Local Planning structure.
- Added rebuttal to Claude's implementation position: accept canonical contract, plan-regression, and blueprint-audit refinements; reject issue-01 hook/runtime migration unless synthesis explicitly expands scope; keep singular runtime compatibility assigned to issue 03.
- Added user-requested rebuttal-of-rebuttal: accept Claude's convergence and anchor correction; tighten `invoke-contract.md` wording so it does not imply a live `--subroutines` flag before runtime migration, and keep executable blueprint conversion gated on actual plural runtime support.
