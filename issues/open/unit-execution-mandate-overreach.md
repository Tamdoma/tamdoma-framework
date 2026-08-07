# Seeded Issue

## User Intent Snapshot

An orchestrator drove a shipped blueprint through its declared phase sequence. The blueprint's first phase declares a doctor-first environment preflight — an inherently single, indivisible readiness check with nothing to partition. The dispatch layer refused it, demanding the phase enter a per-item batching lane that presupposes an inventory the preflight itself exists to make possible. The phase could only be dispatched by invoking an exception mechanism whose stated purpose is rare compatibility deviations, and whose schema demands an authorization the orchestrator had no legitimate basis to supply.

## Observed Symptom

A skill that declares `unit_execution.batching` inherits a dispatch mandate that applies to every spawn of that skill, regardless of which scope or phase is being run.

The mandate's allowed target set is `batch/*`, `units/*`, and the explicit `unit_execution.allowed_prep` list. The `phases/*` partition is not in that set and cannot be added to it — `allowed_prep` is checked only for the `prep` partition, so a `phases/*` target can never be whitelisted. A dispatch naming zero subroutines is refused by the same rule.

Three shipped skills declare `unit_execution.batching` *and* ship `phases/whole-skill-*` subroutines: `design-create-components` (1), `design-create-mockup` (3), and `test-audit-technical-seo` (4). Those eight phase subroutines are structurally unreachable through the mandate. They exist, they are documented in their skills' subroutine tables, and no legal dispatch reaches them.

The consequence lands in shipped blueprints. In `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, two of the four phases — `seo-spider-preflight` (`scope: setup`) and `seo-spider-crawl` (`scope: crawl`) — declare no `subroutines`. That is the documented encoding for "delegate local planning to `SKILL.md`". Both phases are refused by the mandate on the empty-entries branch. Half of a shipped blueprint cannot be dispatched as written.

The only escape is `options.parallel_override`, which requires `reason`, `authorized_by`, and `applies_to_round`. Its documented framing is a compatibility carve-out for collapsed runs. Here it is not an exception; it is the sole route through two ordinary phases of a first-party blueprint.

## Expected Behavior

A parallel-execution mandate should bind the work that is actually parallelizable. A skill-level declaration that a skill *has* a batching lane should not assert that every scope of that skill *is* batchable.

Phases that are inherently indivisible — environment preflight, a single remote crawl invocation, a whole-skill collapsed pass — should dispatch through their declared shape without an exception object. A blueprint phase that legitimately declares no subroutines should be dispatchable on any skill, because that encoding is documented as the normal delegation path.

Where a skill genuinely ships non-unit entrypoints alongside a batching lane, the contract should let it say so, rather than forcing every such dispatch through a mechanism reserved for deviations.

## Violated Intent

The mandate exists to prevent a real and costly failure: spawning N agents for N units, burning spawn overhead that bounded batching avoids by an order of magnitude. That intent is sound and the enforcement is valuable where units exist.

The violation is that the mandate cannot distinguish "this skill can batch" from "this dispatch has units to batch". It reads a skill-level capability declaration as a per-dispatch obligation. Applied to a preflight with nothing to partition, it enforces nothing and blocks everything.

The deeper harm is to the override itself. `authorized_by` implies a decision by someone with standing to make it. When an override is the only way through routine phases of a shipped blueprint, an orchestrator must either attribute an authorization to an operator who never gave one, or invent a non-operator token the schema never contemplated. The first is a fabricated approval. The second is an admission the field is meaningless in this position. Either way, an exceptional control becomes routine, and every genuine future override is harder to distinguish from ceremony. A control invoked as a matter of course stops being a control.

## Why This Is Systemic

The conflict is structural, not a stale declaration on one skill:

- `unit_execution` is declared once at skill scope, but the mandate is evaluated per dispatch, so a capability statement is silently promoted into an obligation on every scope the skill offers.
- The allowed-partition set is closed by construction. `batch/*` and `units/*` are matched by partition; `allowed_prep` is consulted only when the partition is `prep`. No configuration a skill author can write admits a `phases/*` target.
- The empty-subroutines branch refuses the documented "omitted target delegates local planning to `SKILL.md`" shape for all seven `unit_execution` skills, so the framework's normal delegation encoding is unavailable on exactly the skills most likely to need a collapsed pass.
- Skill shape and hook enforcement were authored against different vocabularies. Three skills ship `phases/*` subroutines the validator can never admit, and nothing detects the contradiction — no test asserts that a skill's shipped subroutines are reachable under its own declared mandate.
- Blueprints inherit it invisibly. `technical-seo-audit`, `local-business-website`, `ecommerce-website`, `national-brand-website`, and `advertising-landing-page` all declare phases against these skills. The blueprint author cannot see from the blueprint that a phase is undispatchable.
- The override is the designated relief valve, so routine use is the *expected* outcome of this design rather than a symptom anyone is prompted to report. The pressure is toward normalizing it silently.

Any skill that acquires a batching lane while retaining non-unit scopes inherits this identically. It is a property of how the mandate reads its own declaration, not of any one skill, blueprint, or project.

## Broken Systemic Contract

The contract as relied upon: "a blueprint phase declared against a skill can be dispatched through its declared shape."

The contract as implemented: "a blueprint phase declared against a `unit_execution.batching` skill can be dispatched only if it names a batch, unit, or whitelisted prep target — otherwise it requires an authorized exception, including when the phase has no units and when the phase declares no targets at all."

## Scope Of The Problem

Seven skills declare `unit_execution`: `arch-create-wireframe`, `design-create-components`, `design-create-compositions`, `design-create-mockup`, `test-audit-deliverable`, `test-audit-technical-seo`, `write-content`.

Three of those ship `phases/*` subroutines that the mandate cannot admit, totalling eight unreachable subroutines. All seven are refused on the empty-subroutines branch.

At least five shipped blueprints across four workspace packages declare phases against the affected skills. In `technical-seo-audit`, two of four phases are undispatchable as written.

## Recommended Direction

Separate the capability declaration from the per-dispatch obligation. The mandate should fire when a dispatch has units to partition, not merely because the skill can partition units when it does.

Options worth weighing jointly rather than in isolation:

- Let the mandate consider the resolved scope or phase, so non-unit scopes are outside it by construction rather than by exception.
- Admit `phases/*` targets through an explicit, author-controlled allowlist analogous to `allowed_prep`, so a skill can declare which collapsed entrypoints are legitimate.
- Treat a blueprint phase that declares no subroutines as delegating to the skill's own phase selection, consistent with the documented encoding, instead of as a mandate violation.

Whichever direction is taken, `options.parallel_override` should return to being rare. If it remains the route through ordinary phases, the fix has not landed.

## Acceptance Criteria

- A blueprint phase declaring no subroutines dispatches on a `unit_execution` skill without an override.
- The eight shipped `phases/*` subroutines on `design-create-components`, `design-create-mockup`, and `test-audit-technical-seo` are reachable through a legal dispatch.
- All four phases of `technical-seo-audit` dispatch as written.
- Genuine per-item work on the same skills still enters the batching lane and is still refused when it tries to bypass it — the original N-agents protection is intact.
- A test asserts that every subroutine a skill ships is reachable under that skill's own declared mandate, so this class of contradiction cannot be reintroduced silently.
- `authorized_by` on `parallel_override` is only satisfiable by an actual authorizing decision.

## Constraints And Exclusions

- Do not weaken the N-agents protection. The token-overhead problem the mandate solves is real and the enforcement should remain strict where units exist.
- Do not resolve this by adding `parallel_mode: internal` to the affected skills. The validator short-circuits all `unit_execution` enforcement when that is declared, which would disable genuine batch enforcement on skills that legitimately need it, and the two are documented as mutually exclusive control planes.
- Do not resolve it by hand-listing individual blueprint phases as exempt; that reproduces the contradiction one entry at a time.
- The `parallel_mode: internal` branch and the `phases/whole-skill-default` rule are separate paths; changes here should not silently alter them.
- Two sibling issues, `output-declaration-unrepresentable` and `intra-phase-dependency-undispatchable`, block other phases of this same blueprint through different contracts. All three produce the same fabrication pressure; plan them together, do not merge them.

## Sanitized Evidence Summary

An orchestrator drove a first-party blueprint's opening phase: a doctor-first readiness check whose entire output is a pass/fail verdict on remote tooling. The blueprint declares that phase with a scope and no subroutines.

The dispatch was refused with a parallel-execution mandate violation, on the grounds that the spawn omitted batch, unit, or allowed-prep targets. The skill's two whitelisted prep subroutines both presuppose a completed crawl inventory — an artifact the preflight exists to make obtainable and which cannot exist before it runs. Its batch subroutines operate on per-page units that likewise do not yet exist. No admissible target described the work.

The orchestrator used `options.parallel_override`, and declined to attribute the authorization to the operator, who had given none for it. It recorded the attribution against the blueprint phase contract instead, disclosed the deviation and its reasoning to the operator rather than burying it in a handoff, and flagged the underlying shape as a framework defect. A less careful run would have written an operator authorization that was never given, and the override would have entered the record as routine and unremarkable.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/hooks/validation/validate-parallel-execution.ts
- .claude/workflow/orchestrator/parallel.md
- .claude/workflow/orchestrator/handoff-schema.md
- .claude/workflow/skill-shape-contract.md
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md
- .claude/workspaces/seo/blueprints/technical-seo-audit.md

## Doc/Code Tensions

- `handoff-schema.md` documents omitted/empty `subroutines` as delegating local planning to `SKILL.md`, while the parallel validator refuses empty entries on every `unit_execution` skill; the documented default encoding is unavailable on those skills (diverged).
- Three skills ship `phases/whole-skill-*` subroutines and list them in their subroutine tables, while the validator's allowed-partition set cannot admit the `phases/*` partition under any author-supplied configuration (diverged).
- `parallel.md` and `skill-shape-contract.md` frame `options.parallel_override` as a compatibility carve-out for collapsed runs, while it is the only route through two of four phases of the shipped `technical-seo-audit` blueprint (diverged).
- `handoff-schema.md` requires `authorized_by` on `parallel_override` without defining what constitutes valid authority, while the mandate's reach makes the field mandatory in positions where no authorizing decision exists (underspecified).
- The bounded-batching rationale and its enforcement against genuine per-item work are internally consistent and correct; it is the mandate's reach into non-unit scopes, not the batching policy, that creates the conflict (confirmed).
