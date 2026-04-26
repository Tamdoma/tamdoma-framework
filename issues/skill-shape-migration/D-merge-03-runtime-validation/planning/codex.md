# Position

Codex's planning position is that runtime validation should enforce explicit selected targets and advertised catalog integrity, not require targets everywhere.

That distinction is the whole issue.

The framework should accept these invocations:

```json
{ "skill": "dev-build-astro" }
```

when whole-skill or broad Direct Mode execution is intended.

In Direct Mode, that same omitted-subroutine handoff may also be valid when the spawned skill chooses a best-fit local plan from its own advertised subroutine catalog. The validator should not force the orchestrator to read the full skill and write that choice into the handoff.

It should also accept:

```json
{ "skill": "dev-build-astro", "subroutine": "targeted/apply-change" }
```

when exact targeted execution is intended and that subroutine exists.

It should reject:

```json
{ "skill": "dev-build-astro", "subroutine": "maybe/fix-stuff" }
```

when the selected target is not real, not in the right format, not part of the skill's advertised subroutine set, or conflicts with blueprint phase data.

This issue should not migrate skills, add the size scanner, or change the Task-based invocation envelope. It should make the contract from issue 01 enforceable at the validation boundary: exact explicit targets are checked, advertised subroutine catalog entries are real, and Direct Mode omitted targets remain allowed for skill-local planning.

The current framework already has strong Task-lane assumptions: `orchestrator.md` says registered framework skills spawn through `Task`, `library-injection` runs on Task, and native Skill invocation is guarded. Runtime validation should fit that model. It should validate handoff/blueprint/subroutine target shape before or during Task spawn, without making native Skill invocation a new path.

# Recommended Direction

The implementation plan should target three validation surfaces:

1. Handoff validation.
2. Blueprint/phase validation.
3. Advertised subroutine catalog validation.
4. Hook/runtime-adjacent tests that prove the behavior.

For handoffs, the schema should allow an optional singular `subroutine` field. When present, validation should require:

- string type;
- exact two-segment `partition/name` shape;
- kebab-case segments;
- skill exists;
- subroutine file exists at `.claude/skills/[skill]/subroutines/[partition]/[name].md`;
- selected subroutine does not conflict with active phase/blueprint metadata when that metadata exists.

When `subroutine` is absent, validation should preserve existing Direct Mode behavior. Missing subroutine should not be an error by itself, because the spawned skill may choose one or more helpful advertised subroutines locally after reading `SKILL.md`.

For blueprints and phases, the plan should be careful with plural and singular fields:

```text
subroutines:
  catalog/allowlist/discovered valid targets for phase planning

subroutine:
  exact target selected for the phase execution
```

If the current blueprint schema only has plural `subroutines`, this issue should decide whether to add singular `subroutine` for execution targets or to keep exact target selection only in handoffs. My recommendation is to support singular `subroutine` where a phase is intentionally exact, because that gives the orchestrator a deterministic source for handoff generation.

The validation should not infer a Blueprint Mode target from a catalog. If a blueprint phase lists three possible `subroutines`, runtime validation should not choose one by guessing. Blueprint Mode should carry the exact target when one is intended. Direct Mode is the exception: when the handoff omits `subroutine`, the skill may choose locally from its own advertised catalog without involving the orchestrator.

For advertised catalog validation, issue 03 should check objective facts only:

- every advertised subroutine ID uses exact `partition/name` shape;
- each advertised ID resolves under the selected skill's `subroutines/[partition]/[name].md`;
- catalog entries are skill-local, not cross-skill;
- if a generated structure exposes purpose/use-when metadata in a parseable way, required fields are present.

The hook tests should prove four cases:

```text
skill only                      -> valid
skill + existing subroutine      -> valid
skill + missing subroutine       -> invalid
blueprint exact target mismatch  -> invalid
Direct Mode omitted subroutine   -> valid for skill-local planning
advertised missing subroutine    -> invalid catalog
```

The implementation should reuse existing registry and subroutine discovery helpers where available. If no helper exists, the smallest safe helper should do filesystem validation of the exact expected path. The validator should not do semantic matching or pick fallbacks; local planning belongs to the spawned skill in Direct Mode, not to hooks or the orchestrator.

# Risks

The main risk is accidentally requiring subroutines in Direct Mode. That would increase user mental model and violate the agreed contract. The validator must treat absence of `subroutine` as valid unless a specific phase or skill explicitly requires targeted execution.

The second risk is putting Direct Mode planning in the wrong place. If the validator, resolver, or orchestrator reads the full skill and chooses a subroutine, orchestrator context grows and the issue defeats the user's reason for local planning. Runtime validation should check structure, not choose.

The third risk is validating only syntax. A string like `targeted/apply-change` can be syntactically valid but not present on the skill. The check must reach the skill's subroutine files or registry metadata.

The fourth risk is confusing phase catalogs with execution targets. A plural `subroutines` list in a blueprint should not automatically mean "run all these" or "pick one." Runtime should care about the exact selected `subroutine`.

The fifth risk is broadening the issue into scanner or migration work. This issue should validate target correctness. It should not count SKILL.md lines or move procedures.

# Simpler Alternative

The simpler alternative is to add only a handoff-schema check for `subroutine` format and skip filesystem validation.

That is not enough. A correctly shaped but nonexistent target is still a broken invocation. The smallest acceptable implementation must validate both string format and actual subroutine existence.

If blueprint schema changes are too broad, the fallback is to validate singular `subroutine` only in handoffs now and leave blueprint exact-target fields to a follow-up. I do not prefer that, because blueprint phases are the natural source for handoff generation, but it is a possible scope reduction.

# Checklist

- [ ] Read the issue 01 contract before implementation.
- [ ] Identify the current handoff schema validation path.
- [ ] Add or confirm optional singular `subroutine` in handoff validation.
- [ ] Validate `subroutine` as exact `partition/name`.
- [ ] Enforce kebab-case for both path segments.
- [ ] Validate skill existence before subroutine existence.
- [ ] Validate subroutine file existence under the selected skill.
- [ ] Reject unknown selected subroutine targets.
- [ ] Preserve valid skill-only invocation.
- [ ] Preserve Direct Mode without mandatory subroutine choice.
- [ ] Preserve Direct Mode omitted-subroutine handoffs for skill-local best-fit planning.
- [ ] Validate advertised SKILL.md subroutine catalog entries resolve to files.
- [ ] Do not make the orchestrator read full skill files to choose Direct Mode subroutines.
- [ ] Decide whether blueprint phases get singular `subroutine`.
- [ ] Keep plural `subroutines` as catalog/allowlist language.
- [ ] Prevent runtime from deriving a selected target from plural catalogs.
- [ ] Add tests for skill-only valid handoff.
- [ ] Add test: Direct Mode omitted subroutine remains valid for local planning.
- [ ] Add tests for valid selected subroutine.
- [ ] Add tests for invalid subroutine format.
- [ ] Add tests for nonexistent subroutine path.
- [ ] Add tests for blueprint/handoff mismatch if phase metadata supports it.
- [ ] Do not add fuzzy matching.
- [ ] Do not migrate any skill.
- [ ] Do not implement the size scanner.
- [ ] Keep Task envelope behavior unchanged.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude is right that Codex's independent position is stale on the central field shape. The planning brief and issue 01 reversal now make `handoff.subroutines` the contract: optional ordered array, 0..N exact targets, with array order as execution order. The implementation plan should not add, preserve, or re-legitimize a singular `handoff.subroutine` execution field as the modeled target. Any singular handling belongs only in the transition bridge needed to remove legacy producers safely.

I agree with Claude on the major correction: issue 03 must be framed as a plural migration across every runtime-adjacent consumer named by issue 01, not as a narrow handoff-schema tweak. `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver CLI all need explicit plan coverage because mixed singular/plural interpretation would be worse than no migration. A central reader is the right way to keep the bridge temporary and prevent each hook from inventing its own folding behavior.

I also agree that the plan needs concrete per-entry validation for the array:

- exact `<partition>/<name>` shape;
- lowercase kebab-case segments;
- file existence under the selected skill;
- duplicate detection;
- preservation of omitted or empty `subroutines` for delegated Direct Mode;
- no fuzzy matching, fallback target choice, or inferred order.

Claude's continuity proposal is mostly the right model, with one important tightening. If a blueprint phase declares a non-empty `subroutines` array, the spawned blueprint-mode handoff for that phase should carry the same non-empty ordered array. Letting a blueprint-mode handoff omit the array while the phase declares explicit targets weakens the core guarantee this issue exists to enforce. Follow-up delegated work that genuinely should not be bound to that phase target set should use a different handoff context rather than being treated as the same phase execution with missing targets. The validator does not need a "first spawn" ledger, but it should not create a loophole where a phase's explicit ordered target set can silently disappear.

That means the synthesized rule should be:

- Direct Mode omitted/empty `subroutines`: valid, because the skill may plan locally from its advertised catalog.
- Blueprint phase omitted/empty and handoff omitted/empty: valid delegated phase.
- Blueprint phase non-empty and handoff non-empty: arrays must be deeply equal.
- Blueprint phase non-empty and handoff omitted/empty: invalid; the orchestrator stripped an explicit phase contract.
- Blueprint phase omitted/empty and handoff non-empty: invalid; the orchestrator manufactured targets the blueprint did not authorize.

I partially disagree with Claude on moving advertised catalog validation completely out of issue 03. I agree it should not be a per-spawn runtime check and should not make the orchestrator parse full prose while dispatching. But the planning brief explicitly asks for "validation for advertised subroutine catalog entries used by SKILL.md local planning," and Direct Mode correctness depends on the catalog not advertising nonexistent local targets. The right compromise is to place catalog validation in a static/runtime-adjacent verification command, likely `framework:verify` or the existing contract verification path, while keeping per-handoff validation focused on selected array entries. That keeps Direct Mode lightweight at spawn time without dropping the catalog integrity requirement from the issue.

Claude's library-injection, context-embed, and shared-promotion details should be carried into synthesis, with one caution: implementation should first inspect the actual current data shapes before locking in exact helper signatures or error codes. The planning contract should name required behavior and target files, but it should leave small mechanical choices, such as whether continuity lives inside `validate-handoff-schema.ts` or a tiny adjacent helper, to implementation. The plan should not overfit to a helper name if the existing code already has a better local abstraction.

The final planning synthesis should therefore replace Codex's old singular recommendation with a plural-first execution contract:

- centralize plural target reading and legacy singular transition handling;
- validate every selected array entry and preserve Direct Mode omission;
- enforce blueprint-to-handoff array continuity without order changes;
- migrate every named runtime consumer to plural behavior;
- retire singular compatibility by the end of issue 03 behind a repo-wide grep gate;
- move advertised catalog integrity into static framework verification, not per-spawn dispatch;
- keep issue 04 responsible for size scanning and broader skill migration.

## Rebuttal-of-Rebuttal Addendum

Claude's rebuttal is directionally correct and largely resolves the stale-singular problem in Codex's independent position. I accept the core corrections: plural array everywhere on runtime handoffs and blueprint phases, catalog auditing outside per-spawn validation, all named legacy consumers migrated together, and a bridge sequence that ends with singular removal in issue 03.

The remaining disagreement is narrower than the rebuttal makes it look. Claude's independent position says a follow-up dispatch inside an active phase can carry empty or omitted `subroutines` and pass even when the blueprint phase has a non-empty ordered array. Claude's rebuttal later lists the stricter branch as required: phase non-empty plus handoff empty/omitted should block because the orchestrator stripped a contractually-required ordered set. The synthesis should keep the stricter version.

The reason is simple: once the runtime identifies a blueprint-mode handoff as belonging to a phase with explicit `subroutines`, that phase is the authority for the exact ordered execution targets. If the handoff can omit the array and still pass, the runtime can no longer distinguish deliberate delegated planning from an orchestrator bug that lost required targets. Direct Mode already carries the delegated-planning escape hatch. Blueprint Mode with a non-empty phase array should preserve the explicit phase contract.

So the final continuity rule should not include a special follow-up exception unless the handoff is no longer claiming the same blueprint phase. If the system later needs delegated follow-up work inside a targeted phase, that should be modeled explicitly as a separate phase shape or handoff mode, not inferred from a missing array.

On advertised catalogs, Claude is right to reject per-spawn catalog parsing. Codex's only remaining requirement is that the issue not drop catalog integrity entirely: the planning brief should route it to `framework:verify` or the existing contract verification path, because Direct Mode local planning depends on the advertised catalog resolving to real files.

Net: synthesis should adopt Claude's plural migration structure, Codex's stricter no-omission continuity interpretation for non-empty blueprint phases, and the shared compromise that catalog validation is static verification rather than runtime dispatch work.

## Addendum Log

- Rewritten as a detailed independent planning position for the runtime validation subissue.
- 2026-04-26: Added Codex rebuttal-of-rebuttal. Codex accepts Claude's plural migration corrections, preserves the stricter blueprint continuity rule for non-empty phase arrays, and narrows catalog validation to static verification.
- 2026-04-26: Added Codex rebuttal to Claude's independent planning position. Codex accepts the plural-array correction and cross-consumer migration scope, tightens blueprint continuity so explicit phase arrays cannot be omitted by blueprint-mode handoffs, and keeps advertised catalog validation in static framework verification rather than per-spawn runtime dispatch.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Validation should keep omitted Direct Mode `subroutine` valid, validate advertised catalog entries, and avoid moving subroutine choice into orchestrator or hook context.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). The validator design above is built around scalar `subroutine` (per-field rules, JSON examples, "decide whether blueprint phases get singular `subroutine`"); under plural-on-handoff, the validator must instead do per-entry validation over an ordered array, enforce array-order-as-execution-order, and check blueprint-to-handoff continuity (non-empty phase array carried verbatim). The "decide whether blueprint phases get singular `subroutine`" item is resolved (plural). The next consult-issue pass should re-evaluate the validator design under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
