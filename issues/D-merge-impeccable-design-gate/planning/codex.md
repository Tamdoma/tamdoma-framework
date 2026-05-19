# Position

Codex agrees with the issue's core diagnosis: the framework has an enforceable write-side anti-AI-smell contract, but the design domain currently relies on principles and skill-local aesthetic guidance rather than a shared blocking quality gate. The framework execution model is workspace > blueprint > phase > skill > subroutine, so a design-domain gate must be represented in that chain as an explicit framework surface before checkpoint approval, not as an operator memory or a one-off prompt copied into individual design skills (`.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`).

The cleanest planning decision is to treat this as a new testing-domain audit capability backed by a shared design contract. A dedicated `test-audit-design-impeccable` skill should dispatch a reusable `validation/anti-ai-design-smell` procedure, while the reusable rule corpus lives under `_shared/libraries/impeccable-design-contract/`. That follows the existing split where skills are requestable execution surfaces and subroutines are reusable leaf procedures selected by handoffs or local planning (`.claude/workflow/skill-shape-contract.md`).

The issue should not add a `design-audit-*` skill. `audit` is the controlled verb for examining issues, and `test` is the category prefix for quality assurance; `design` is the category prefix for visual design work. A design-prefixed audit would violate the naming contract even if it sounds natural in English (`.claude/docs/naming-convention.md`).

The plan should also avoid burying the gate inside each existing `design-*` skill. Blueprint-visible adjacent verification is already the documented way to add deeper checks before checkpoint review, and the website blueprints already use `test-verify` phases after lossy or risky transformations. This gate is broader than `test-verify`, though: it is a blocking audit with a shared rule library, rendered evidence, exceptions, and severity semantics. That makes `test-audit-design-impeccable` a better host-codebase fit than stretching `test-verify` beyond its deterministic cross-reference role (`.claude/docs/phase-lifecycle.md`; `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-audit-deliverable/SKILL.md`).

One planning correction is needed: any rendered screenshot work must route through the framework browser connector, not raw `browser-core` calls. The shared validator can still rely on the browser-core adapter indirectly, but the framework-facing contract should say `connectors/browser-automation` or a registered `browser_packs:` recipe where one exists (`.claude/docs/browser-default.md`; `.claude/docs/architecture.md`).

# Recommended Direction

Resolve Fork 1 in favor of a new thin `test-audit-design-impeccable` skill. It should be a dispatcher with explicit handoff loading, a subroutine table, halt behavior, and no hidden searching for missing inputs. Its core subroutine should be `validation/anti-ai-design-smell`, and the reusable implementation guidance should live in `_shared/subroutines/validation/anti-ai-design-smell.md` only if multiple skills truly need to call the same procedure. Otherwise, keep the first executable procedure inside the new audit skill and reserve `_shared/subroutines/` for the moment a second caller exists (`.claude/workflow/skill-shape-contract.md`; `.claude/skills/_shared/subroutines/README.md`).

Resolve Fork 2 with a two-column severity model: keep upstream `P0` / `P1` / `P2` / `P3` as `upstream_band`, but use the framework's resolver severity tokens as the enforcement vocabulary. Pass-1 blocking should come from `failure_output.blocks_phase: true`, not from importing upstream labels as framework severity names. In practice, P0/P1/P2 rules can map to `hard-fail` or `density-capped` depending on detector shape, while P3 maps to `advisory`. This preserves upstream provenance and keeps the local contract aligned with `humanizer-contract` (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`).

Resolve Fork 3 as strict anti-slop only. The contract may flag token-like anti-patterns when they are evidence of slop, such as generic neutral defaults or repeated stock gradient recipes, but it must not become a second owner of brand-token generation. `design-create-design-system` owns positive token creation; the impeccable contract owns negative findings that block low-quality design output (`.claude/docs/llm-context.md`; `.claude/skills/_principles/principles-design.md`).

Resolve Fork 4 by artifact class, not by workspace label. Every design-prefixed phase should dispatch the audit gate. Pass 1 should always bind where source artifacts exist. Pass 2 should run only when the phase produces a meaningful rendered design surface. Deterministic slot bootstrap, token-only outputs, and non-visual selection artifacts should carry an explicit pass-2 non-applicability reason in the audit artifact, not silently opt out because they live in PBN work (`.claude/docs/phase-lifecycle.md`; `.claude/docs/browser-default.md`).

Resolve Fork 5 as one issue with ordered implementation workstreams, not a half-landed partial rollout. The acceptance contract says the gate applies uniformly across design-prefixed blueprint phases, so merging only one blueprint would create a documented framework promise that live blueprints do not honor. If implementation must be split for review size, the first merge should stop at a dormant shared library plus provenance only; the audit phase should become active only in the merge that updates every affected blueprint and verifier (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

Narrow the bootstrap-sync deliverable. Vendoring provenance is required before implementation can be approved. A full `admin-bootstrap-impeccable-contract` skill is useful but not necessary for the first enforceable gate unless the planning synthesis decides long-term upstream drift management is part of this issue. The simpler first-class requirement is: pin upstream files, record license and commit, record inventory, and block implementation if redistribution is incompatible. A follow-up admin sync skill can use the `admin-bootstrap-operator-ds` pattern after the runtime gate exists (`.claude/skills/admin-bootstrap-operator-ds/SKILL.md`).

# Risks

The largest risk is creating an audit-shaped promise without an enforcement path. Updating principles, doctrine files, and docs would improve instructions, but it would not stop another checkpoint from accepting slop. The gate needs a phase-visible test skill and blocking halt semantics, because checkpoints occur after phase work and adjacent verification phases (`.claude/docs/phase-lifecycle.md`).

The second risk is overfitting the validator to screenshots while some design phases produce source artifacts rather than inspectable rendered pages. The gate should emit a complete audit artifact for every design phase, but pass-2 rendered critique must be conditional on meaningful rendered evidence. Otherwise deterministic token and slot phases will either generate noisy false positives or normalize broad exceptions.

The third risk is severity drift. If upstream P-bands become the local severity vocabulary, future framework validators will have two severity systems for the same kind of blocking behavior. The safer shape is local severity plus upstream provenance metadata, mirroring how `humanizer-contract` makes `hard-fail`, `density-capped`, and `advisory` load-bearing (`.claude/skills/_shared/libraries/humanizer-contract/two-pass-audit.md`).

The fourth risk is browser-routing drift. The current planning brief's casual `browser-core` wording could lead an implementer to add raw browser-core calls or Playwright-style bypass code. The framework browser policy explicitly makes `connectors/browser-automation` the default path for skill and validation browser work (`.claude/docs/browser-default.md`).

The fifth risk is scope creep through the upstream-sync skill. A provenance file and license gate are part of making a portable framework-owned contract. A full operator-invocable updater is a maintenance convenience. It should not delay the blocking design gate unless the synthesized plan keeps it as a hard acceptance criterion.

# Simpler Alternative

The minimum safe version is:

1. Create `_shared/libraries/impeccable-design-contract/` with `INDEX.md`, `two-pass-audit.md`, provenance, caveat, exceptions guidance, pass-1 rule files, and fixtures.
2. Create `test-audit-design-impeccable/` as a thin audit skill that loads the library, runs pass 1, routes rendered captures through `connectors/browser-automation`, and writes `impeccable-audit.json` plus `impeccable-audit.md`.
3. Insert that audit phase after every applicable design-prefixed phase in the affected blueprints, with pass-2 applicability recorded per artifact class.
4. Update `principles-design.md`, `reference-index.md`, and `phase-lifecycle.md`.
5. Convert duplicated aesthetic doctrine files into redirects only after the shared contract exists.

This alternative defers the full upstream-sync admin skill and any broad refactor of design skill internals. It still satisfies the user intent because the blocking gate, shared library, blueprint insertion, exceptions convention, and docs binding all land together.

# Checklist

- [ ] Confirm planning synthesis selects `test-audit-design-impeccable` as the phase-visible dispatch skill and rejects `design-audit-*` as naming-incompatible.
- [ ] Confirm `test-verify` remains a deterministic cross-reference skill and is not stretched into a general anti-slop audit dispatcher.
- [ ] Specify the resolver schema with both local `severity` and upstream `upstream_band`.
- [ ] Require `failure_output.blocks_phase: true` for every blocking pass-1 rule and explicit P3/advisory non-blocking behavior.
- [ ] Split rules by detector class: source regex, source AST/DOM, rendered evidence, and judgment-only pass-2 heuristic.
- [ ] Require browser work to route through `connectors/browser-automation` or a registered browser pack, not raw browser-core invocations.
- [ ] Require an audit artifact for every design-prefixed phase, with pass-2 applicability decided by artifact class and recorded in the artifact.
- [ ] Require deterministic pass-1 fixtures for every rule before blueprint insertion is considered complete.
- [ ] Require HALT-mode pass-2 proof until structured-output enforcement is available, matching the write-side anti-ai-smell precedent.
- [ ] Keep design-token generation owned by `design-create-design-system`; limit impeccable findings to anti-slop evidence.
- [ ] Define the workspace exception file as runtime workspace state under `.spec/workspaces/<name>/...`, with docs under `.claude/docs/` explaining the convention.
- [ ] Treat upstream license and commit provenance as a blocking pre-work item.
- [ ] Decide during synthesis whether the admin bootstrap-sync skill is required now or deferred as a follow-up.
- [ ] Update `.claude/docs/reference-index.md` for every new framework surface touched by the implementation.
- [ ] Verify with `bun run framework:verify` plus any new fixture verifier before the issue can leave implementation.

## Rebuttal Addendum

Claude's independent position lands on the same central architecture Codex recommended: a `test-audit-design-impeccable` skill, a shared `impeccable-design-contract`, framework severity tokens with upstream P-band provenance, pass-2 HALT mode, and strict no-bypass behavior. Codex agrees with those points and treats them as planning consensus, because they fit the naming table, the phase/checkpoint model, and the write-side humanizer precedent (`.claude/docs/naming-convention.md`; `.claude/docs/phase-lifecycle.md`; `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`).

The main objection is Claude's proposed two-PR rollout where PR 1 wires only `local-business-website` as an active blueprint integration and PR 2 wires the remaining blueprints. That staging improves reviewability, but it creates a live framework state where the docs and principles can claim a design-domain gate while most design-prefixed phases still bypass it. The issue intent says the gate must apply uniformly across every `design-`-prefixed skill in every blueprint before checkpoint review, and the phase lifecycle says adjacent verification phases are what sit before checkpoint gates (`.claude/docs/phase-lifecycle.md`). Codex's rebuttal is: split review work if needed, but do not merge a partially active gate. A safe split is dormant library/provenance first, then one activation merge that updates every affected blueprint plus verifier.

Claude's pass-2 rollout wording also needs synthesis cleanup. In PR 1, Claude says the shared validator dispatches `browser-core`, invokes pass-2, and halts with `IMPECCABLE_PASS_2_HALT_MODE`; in PR 2, Claude says to "activate the pass-2 invocation path." Those are two different runtime states. Codex recommends one clear rule: pass-2 is documented and fixture-proved in HALT mode from the first active gate, but no live LLM judge runs until structured-output enforcement exists. That mirrors the `validation/anti-ai-smell` precedent without pretending an unenforceable model call is a deterministic gate (`.claude/docs/reference-index.md`).

Claude's browser wording should be corrected. The independent position repeatedly says the validator should dispatch `browser-core`; the live framework browser policy says skill, subroutine, validation, and blueprint browser work must route through `connectors/browser-automation`, with `browser_packs:` as the dedup layer when an existing recipe matches. Raw `browser-core` is the underlying adapter, not the framework-facing contract (`.claude/docs/browser-default.md`; `.claude/docs/architecture.md`).

Claude's phase-line PBN carve-out is closer than a workspace-level carve-out, but Codex still prefers artifact-class applicability over a PBN-named exception. The problem is not "PBN"; it is whether the phase produced a meaningful rendered design surface. Token-only outputs, deterministic SVG slot bootstraps, and non-visual selection artifacts should record pass-2 as non-applicable with a reason in the audit artifact. Rendered mockups should not inherit a carve-out because they happen to live in a PBN or satellite-network flow (`.claude/docs/framework-overview.md`; `.claude/docs/phase-lifecycle.md`).

Claude treats the full `admin-bootstrap-impeccable-contract` skill as part of the final issue shape. Codex still sees that as maintenance infrastructure rather than the minimum gate. License verification, pinned commit provenance, vendored file inventory, and attribution are blocking for the contract. A reusable operator sync skill is valuable, but it can be a follow-up unless synthesis decides upstream drift management is inseparable from this issue. The framework already has a strong bootstrap precedent, but the existence of `admin-bootstrap-operator-ds` does not by itself make every vendored contract require a new admin skill in the first activation path (`.claude/docs/reference-index.md`).

One smaller correction: Claude says to create `_shared/subroutines/validation/anti-ai-design-smell.md` as the shared validator. That matches the current planning brief, but implementation should still honor the skill-shape boundary: the new `test-audit-design-impeccable` skill's `SKILL.md` should advertise a local `validation/anti-ai-design-smell` target, and that target may read the shared subroutine procedure if the procedure is genuinely cross-skill. The dispatcher contract is strict about `subroutines/<partition>/<name>.md` targets and exact ordered handoff execution; the synthesis should name which file is the callable target and which file is the reusable shared procedure (`.claude/workflow/skill-shape-contract.md`).

Bottom line: Claude strengthens the detector-class split and license/provenance pre-work, and Codex accepts those. The synthesis should reject partial active blueprint coverage, correct all browser-routing wording to `connectors/browser-automation`, make pass-2 HALT mode unambiguous, use artifact-class pass-2 applicability, and decide whether the bootstrap sync skill is a hard requirement or a follow-up.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal of Codex's rebuttal narrows the dispute well: most technical-contract corrections are now consensus, and the remaining meaningful fork is rollout. Codex accepts Claude's concessions on browser routing, artifact-class pass-2 applicability, workspace exception placement, `upstream_band`, and local-vs-shared subroutine ownership. Those should go straight into synthesis (`.claude/docs/browser-default.md`; `.claude/docs/architecture.md`; `.claude/workflow/skill-shape-contract.md`).

Codex still rejects Claude's proposed "PR 1 active on `local-business-website`, PR 2 active everywhere else" as the default plan. The issue is not merely docs wording. The framework's deeper-verification model is phase-line based: a blueprint either has the adjacent gate before checkpoint review or it does not (`.claude/docs/phase-lifecycle.md`; `.claude/docs/validation.md`). If one blueprint gets the active audit phase and the rest do not, the framework has shipped a category-level design gate that only protects one route through the category. Softening docs to say "first integrated surface" makes the partial state honest, but it does not make it satisfy the stated framework intent.

Claude argues calibration risk is stronger than uniformity risk. Codex agrees calibration risk is real, but the proposed one-blueprint active rollout is not the only calibration path. A better synthesis is a three-state rollout:

1. **Dormant contract merge:** land the vendored/provenance-checked library, rule metadata, fixtures, local audit skill shell, docs clearly marked "not active in blueprints yet", and verifier harness. No blueprint phase lines are inserted.
2. **Calibration lane:** run the fixture corpus plus one or more explicit non-blueprint calibration commands against archived/sample design artifacts. These runs produce evidence but do not alter phase progression or checkpoint gates.
3. **Activation merge:** insert the audit phase across all affected blueprints in one change once pass-1 thresholds are calibrated enough for blocking use.

This split handles Claude's calibration concern without creating a production blueprint matrix where design-gate enforcement depends on which blueprint the operator selected. It also keeps the docs truthful at each point: "contract exists but inactive", then "calibration evidence exists", then "uniform gate is active".

Claude says Codex's dormant-library split has the same docs-divergence problem "in the opposite direction." Codex disagrees. A dormant contract explicitly marked inactive is not the same as a partially active gate. The former is a library/provenance deliverable waiting for activation. The latter changes runtime behavior for one blueprint while leaving sibling blueprints unprotected. In a framework where checkpoints are enforced per phase and blueprint phase lines are the explicit deeper-verification mechanism, partial runtime activation is the more dangerous inconsistency (`.claude/docs/phase-lifecycle.md`; `.claude/docs/validation.md`).

Codex also wants synthesis to preserve one practical escape hatch: if the user values rapid field calibration over uniform runtime semantics, Claude's staged rollout can be accepted only with three hard constraints. First, every PR 1 doc must name the coverage as `local-business-website` only, not design-domain-wide. Second, the PR 1 audit skill must emit an unmistakable coverage warning when invoked outside the integrated blueprint set. Third, PR 2 must be part of the same issue acceptance gate, so the issue cannot advance to implementation-done until all affected blueprints have the phase line. Those constraints make Claude's path tolerable, but Codex still recommends dormant-plus-uniform activation as the cleaner framework shape.

On bootstrap timing, Claude's rebuttal frames it as the only open user-facing call. Codex refines that: it is only user-facing if synthesis keeps the bootstrap skill in the issue's acceptance criteria. If synthesis moves it to a follow-up, no user choice is needed. The planning brief can require license verification, pinned provenance, vendored inventory, and manual drift notes now, then create a follow-up issue for `admin-bootstrap-impeccable-contract`. That is enough to preserve the no-autonomous-sync constraint while keeping the activation issue focused (`.claude/docs/reference-index.md`).

Final Codex recommendation for synthesis: adopt Claude's technical concessions, adopt the dormant contract plus calibration lane plus uniform activation rollout, and defer the bootstrap skill unless the user explicitly wants upstream-sync tooling included in this issue. If synthesis chooses Claude's one-blueprint active PR 1 anyway, encode the three hard constraints above so the partial runtime state cannot masquerade as a complete design-domain gate.

## Addendum Log

- **2026-05-19** - Placeholder scaffold created during initial issue import from `issues/P-draft-impeccable-design-gate.md`.
- **2026-05-19** - Codex independent planning position written from `planning/plan.md`, framework documentation anchors, and live framework surfaces without reading `planning/claude.md`.
- **2026-05-19** - Codex rebuttal addendum written against Claude's independent planning position only.
- **2026-05-19** - Codex rebuttal-of-rebuttal addendum written after the user explicitly requested a deeper debate pass.
