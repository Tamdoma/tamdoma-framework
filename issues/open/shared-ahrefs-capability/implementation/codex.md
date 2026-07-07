# Position

Codex supports the planning decision, but the implementation `plan.md` is not yet execution-ready: it still says "Pending planning approval" and lacks the ordered workstreams that `implement-issue` needs. The implementation synthesis should first rewrite that brief from the approved planning decision, then advance only after the execution contract names the concrete target files, output artifacts, halt codes, and verification gates.

The lowest-risk implementation path is a layered migration: extract the reusable Ahrefs transport first, keep the backlink skill passing on the moved core, then add Journey Strategy's R0 pull capability on top. The current Ahrefs client mixes reusable transport with backlink-owned query profiles, because `ahrefs-rest.ts` imports `PullEndpoint`, `PullScope`, `QueryProfile`, and `queryProfilesFor` from `ahrefs-cost.ts`; extraction must untangle that coupling rather than copy it into `_shared/libraries/`. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`

The shared client should own only mechanism: secret-env resolution, redaction, retries, full API error bodies, quota-cost header capture, JSON parsing, and typed endpoint methods for the backlink and R0 surfaces. Skill policy stays outside the shared client: backlink query profiles remain in `ahrefs-cost.ts`, and Journey Strategy's KD normalization belongs in the new pull leaf's output contract because the R0 methodology documents the two raw Ahrefs field names as equivalent domain data, not as a transport concern. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

For Journey Strategy, the implementation should add one advertised leaf, `r0/pull-ahrefs-data`, backed by one skill-local Bun runner with two named operations: `authority-snapshot` and `keyword-surfaces`. This matches the host shape: `test-audit-journey-strategy` dispatches scope tokens through advertised subroutine rows, while the backlink skill already fronts Ahrefs operations through one runner rather than scattering API calls across prose leaves. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/workflow/skill-shape-contract.md`

The source gate is the most fragile implementation surface. R0 producer phases are non-checkpoint phases in the blueprint, so a source choice must be recorded durably before producers rely on it, and producers must fail closed if it is missing. The execution plan should require a real `source-choice.json` contract under the run path, with producer leaves reading that artifact instead of asking their own questions or embedding independent fallback decisions. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/sweep-signals.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`

The Ahrefs-mode failure posture should be strict. A missing key is `MISSING_ENV` from the shared secret-env boundary; an insufficient budget is a leaf preflight halt after `limits-and-usage` parsing; an API failure is the existing Ahrefs halt family with redacted body context. Nothing in Ahrefs mode should silently switch to web estimates, while web-search mode should skip the Ahrefs leaf entirely and keep estimates explicitly labeled through the existing `kind`/`source`/`date` provenance vocabulary. `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

# Recommended Direction

Rewrite implementation planning around seven execution slices:

1. Create `_shared/libraries/ahrefs-client/` by moving the reusable core from `ahrefs-rest.ts` into `index.ts`, preserving `AhrefsHalt`, result shape, fetch-swap testability, redaction, retry, quota-cost capture, and full error-body surfacing.
2. Repoint `test-audit-backlink-portfolio` to the shared client, keep `ahrefs-cost.ts` as the skill-owned policy layer, update the existing test imports in place, and delete the old `scripts/libraries/ahrefs-rest.ts` with no compatibility wrapper.
3. Add shared-client endpoint methods for Journey Strategy: limits-and-usage with a dedicated one-level flattening parser, authority snapshot, organic keywords, organic competitors, matching terms, and keyword overview.
4. Add the Journey Strategy Ahrefs runner and advertised leaf. The runner owns budget preflight, projected-vs-actual unit logging, measured-zero handling, raw-field preservation, and leaf-level `kd` normalization.
5. Add `source-choice.json` handling at the R0 entry path and make `sweep`, `keywords`, and `substrate` consume either the pull outputs or the recorded web-estimate choice.
6. Edit `intel-sources.md`, `keyword-opportunity.md`, `test-audit-journey-strategy/SKILL.md`, and `reference-index.md` so method doctrine, dispatch, and index rows match the executable capability.
7. Run the focused gates named by the planning synthesis: backlink runner tests, new shared-client and Journey leaf offline tests, secret-env index verifier, skill-shape scan, docs drift audit, and typecheck.

# Risks

- **Stale implementation brief risk:** `implementation/plan.md` is currently a scaffold, so executing directly from it would under-specify the work. The synthesis pass should rewrite it before any code implementation.
- **Transport-policy coupling risk:** if `QueryProfile` and backlink profile logic move into the shared client, the shared primitive becomes backlink-specific under a new path. Keep policy in the consuming skills.
- **Gate ownership risk:** the planning decision says "orchestrator asks once," but the exact handoff-authoring surface is not named in the implementation brief. The synthesis should require the implementer to locate and edit the real R0 entry source-choice write surface before touching producer leaves.
- **Silent degradation risk:** any convenient "if Ahrefs fails, estimate" branch would violate the settled decision. Ahrefs-mode failure must halt, and web-estimate mode must be an operator-recorded choice.
- **Regression witness risk:** moving the existing backlink offline test lane would weaken the migration proof. Keep it in place and add new tests beside the new shared client instead.

# Simpler Alternative

The simpler alternative is to add Journey Strategy's Ahrefs methods beside the existing backlink client and leave the backlink skill untouched. Codex rejects that for this issue because it preserves the exact cross-skill capability gap the planning decision is fixing: a second skill would still depend on code living under one skill's `scripts/` tree, and future skills would inherit another ad hoc API surface. `.claude/docs/llm-context.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-journey-strategy/SKILL.md`

A narrower acceptable blocked path only applies inside implementation planning, not execution: if the synthesis cannot yet name the R0 source-choice write surface, it should mark the implementation brief blocked on that one surface instead of letting implementers scatter the gate across producer leaves.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution readiness.
- [ ] Extract reusable Ahrefs transport into `_shared/libraries/ahrefs-client/index.ts`.
- [ ] Keep backlink query profiles and cost projection in `test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`.
- [ ] Repoint backlink runner/test imports and delete the old `ahrefs-rest.ts` after import sites are clean.
- [ ] Preserve existing client behaviors: secret-env key resolution, redaction, 429/5xx retry, invalid-key halt, redacted full body in API halts, cost header capture, and fetch-swap tests.
- [ ] Add R0 endpoint methods with raw typed fields and a dedicated limits-and-usage flattening parser.
- [ ] Add `test-audit-journey-strategy`'s `r0/pull-ahrefs-data` leaf and skill-local runner with `authority-snapshot` and `keyword-surfaces`.
- [ ] Define and test the leaf output contract: measured zeros, raw field preservation, normalized `kd`, per-row provenance, projected and actual units.
- [ ] Implement `source-choice.json` as the run-level gate artifact and make R0 producers fail closed on absence.
- [ ] Update `sweep`, `extract-keywords`, and `synthesize-substrate` to consume the recorded source choice and pull outputs without embedding API calls.
- [ ] Update method docs and `reference-index.md`.
- [ ] Verify with `bun run test:ahrefs-env-runner`, new offline shared-client/leaf tests, `bun run validators:verify-secret-env-index`, `bun run skills:scan`, `bun run docs:audit-drift`, and `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's position improves Codex's implementation path in three material places, and those corrections should be adopted into synthesis.

First, Claude is right that "backlink offline lane passes unchanged" cannot literally mean a zero-diff test file: `ahrefs-runner.test.ts` imports `createAhrefsRestClient` from `../libraries/ahrefs-rest`, so deleting `ahrefs-rest.ts` necessarily repoints at least the import while preserving assertions, fixtures, and behavioral expectations. `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

Second, Claude is right that the existing client contains a backlink-composed surface, not only reusable transport. The current `pullEndpoint` loops over backlink `QueryProfile`s, computes `boundHits`, dedupes backlink rows, and exposes the `AhrefsRestClient` methods consumed by `run-ahrefs.ts`; that policy composition needs a skill-local home after the transport core moves. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Codex therefore accepts Claude's proposed shape in principle: `_shared/libraries/ahrefs-client/index.ts` should own the generic request machinery and raw endpoint helpers, while a backlink-local module such as `test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` owns profile iteration, dedupe, `boundHits`, SERP organic filtering, and the composed factory. This is not the rejected compatibility wrapper as long as the old `ahrefs-rest.ts` path is deleted and no re-export preserves the stale import surface. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`

Third, Claude's key-presence probe is exactly the right primitive. `readSecret("AHREFS_API_KEY", ".env")` reports `{ ok: false, envVar, remediation }` without throwing or exposing a value to the gate, while `resolveSecret` remains the strict leaf/runtime boundary that throws `MISSING_ENV`. `.claude/skills/_shared/libraries/secret-env/index.ts`

Codex still sees two places where Claude's plan needs tightening before it becomes the synthesized execution contract.

1. The Journey Strategy pull invocation is under-specified. Claude is right not to add a blueprint phase or new scope token: the R0 blueprint phases are deliberately `checkpoint: false`, the current skill scope enum has the 19 existing tokens, and explicit `handoff.subroutines` can target advertised leaves without changing phase scope. But the implementation plan must say exactly how the two Ahrefs operations are invoked: either producer leaves call the skill-local runner as part of their method steps, or orchestrator handoffs explicitly target `r0/pull-ahrefs-data` with operation-bearing inputs. Leaving this as "reachable through explicit handoff.subroutines" is not execution-grade enough because the current SKILL input contract has no operation field for `authority-snapshot` versus `keyword-surfaces`. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/workflow/skill-shape-contract.md`
2. The source-gate documentation home should be settled, not deferred to execution. `interaction-checkpoints.md` owns general pre-phase validation and user interaction, but the Ahrefs source choice is a domain-specific R0 capability decision that also affects producer method prose and provenance. If synthesis chooses `interaction-checkpoints.md`, it should require a verified, narrow addition there plus a blueprint R0 reference; if synthesis chooses the blueprint as the normative home, the orchestrator doc should only point to that domain rule. `.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/workflow/orchestrator.md`

Claude's additive `limits-and-usage` flattening constraint is also worth carrying forward: scalar top-level keys should keep their current names while nested quota objects add flattened `units_limit_*`/`units_usage_*` keys, because the backlink doctor reads the limits output through `remainingUnits`. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

Net: Codex would merge Claude's six-stage execution order into the implementation synthesis, with the conditions above. The main disagreement is not direction; it is that the synthesized plan must make the Ahrefs pull invocation and source-gate ownership concrete enough that execution cannot scatter source choice or operation selection across prose-only leaves.

## Addendum Log

- 2026-07-07: Placeholder file created at issue import.
- 2026-07-07: Codex independent implementation position written from the implementation brief, inherited planning synthesis, and live framework surfaces.
- 2026-07-07: Codex implementation rebuttal written against Claude's independent implementation position.
