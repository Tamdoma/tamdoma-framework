# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/`

## User Intent Snapshot

Polish design-* skills (~13.4k lines).

- Requested change: bring all `design-*` (6 skills) folders up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical component/mockup/composition contracts with cleaner material.
- Why this matters now: the design pipeline (design-system → mockup → components → compositions) carries several verification gates and coverage contracts that every website build depends on.
- Constraints and exclusions: seed Operator-Locked Decisions bind; component contracts and coverage-contract strings frozen.
- Decision trigger: operator grill rounds locked all forks; kit-template fork settled in the Phase-02 round (2026-07-01).

## Observed Symptom

Design pipeline skills with duplicated validation prose and mixed-language verify scripts.

Concretely: `design-create-design-system` (with the operator-tooling typography exception), `design-create-mockup`, `design-create-components` (markdownFields coverage + local-business/ecommerce coverage verifiers), `design-create-compositions` (canonical-section-coherence fixtures), `design-bootstrap-image-slots`, `design-pick-from-pool`.

## Expected Behavior

Identical component/mockup/composition contracts with cleaner material.

Observable end state: `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence` green; kit contracts (`image` vs `images[]`, `requiresImage`, `markdownFields`) verbatim; the Local-Business Coverage Contract rule intact.

## Scope Of The Leaf

.claude/skills/design-*/** excluding fixtures.

Named surfaces: the 6 skill folders including kit/, libraries/canonical-sections/, scripts/. Fixture corpora under kit/fixtures/ and test/ excluded.

## Non-Goals

- No contract-shape changes (component maps, coverage contracts, section names).
- No frontmatter edits except `description`.
- Kit emission templates: no drift in emitted bytes — polish only with byte-identical fixture-build output proof (Locked Decision 12).

## Deliverables

- Polished prose and scripts with parity notes; output-parity proofs for any touched emission template; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Skills rows for design, package.json design runners.

## Findings

- `design-create-components/kit/contracts.md` is cited by dev-build-astro's verifier as a shared contract — its contract sentences are frozen tokens; surrounding explanation is polishable.
- Coverage verifiers (`verify-local-business-coverage.ts`, `verify-markdown-field-coverage.ts`, `verify-canonical-section-coherence-fixtures.js`) are the leaf's parity instruments.
- `canonical-sections` reference templates shape emitted component structure — treat as emission-adjacent; changes need output-parity evidence.

## Recommended Direction

Part II for prose, Part I for scripts; kit emission templates only with byte-identical output proof.

Expansion: per skill — description tune-up, Part II pass on SKILL.md/subroutines with contract strings frozen, Part I pass on verifiers with runners as parity check, and dedup of duplicated validation prose only with verbatim evidence.

## Decision Framing

- Whether any emission-adjacent template is worth touching at all given the output-parity burden — default is leave untouched.
- Which .js verifier (if any) earns restructuring + conversion — evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 6 skills with scripts, gates, coverage contracts, and frozen-token maps.
- [ ] Baseline: the three design runners plus `skills:scan` green.

Workstream B — prose polish:
- [ ] Descriptions, bodies, subroutines to Part II; contract sentences and section names frozen.
- [ ] Evidence-backed dedup of repeated validation prose.

Workstream C — script and template polish:
- [ ] Part I pass on verifier scripts; parity notes.
- [ ] Any emission-template edit ships with a byte-identical fixture-build proof; otherwise untouched.

Workstream D — verification and preservation:
- [ ] All design runners and repo gates green; frozen-token grep-diff empty; parity notes complete; deferred findings recorded.

## Acceptance Criteria

All gates green including design fixture runners; parity note per changed file.

Checkable: three runners exit 0; contract-string diff empty; emission-template proofs present where applicable.

## Constraints And Exclusions

Component contracts, coverage-contract strings, and canonical-section names frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 10, 12 (output-parity for templates), 16, 19, 20 (see seed).

## Done Means

All 6 design skills conform or carry justifications, runners are green, and every design contract is byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
