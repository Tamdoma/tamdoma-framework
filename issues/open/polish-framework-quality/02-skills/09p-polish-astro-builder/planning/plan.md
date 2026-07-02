# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/09p-polish-astro-builder/`

## User Intent Snapshot

Polish dev-build-astro alone (~19.3k lines; the largest single skill).

- Requested change: bring `.claude/skills/dev-build-astro/` up to quality-standards Parts I–II with builds, gates, and HALT semantics byte-identical.
- Outcome sought: identical builds with decomposed oversized scripts and tighter phase prose.
- Why this matters now: this is the framework's densest single surface — ten registered gates, a 24-check architecture verifier, and the content-extraction contract every website build flows through.
- Constraints and exclusions: seed Operator-Locked Decisions bind; all gate names, HALT codes, and contract strings frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

The build pipeline's verifier scripts and phase prose are the framework's densest single surface.

Concretely: `verify-astro-architecture.js` (checks 1–24 + exported `checkInlineUrlSynthesis`), `verify-composition-coverage.js` (composition, section-shape, dataSource, image-prop, N:1 derived keys), eight more gate scripts, `subroutines/phases/` (content-extraction with the §C N:1 spec, image-prop-wiring, media-asset-integration), analytics consent lifecycle, typed-nav and schema-graph render contracts, kit templates.

## Expected Behavior

Identical builds, gates, and HALT semantics with decomposed oversized scripts and tighter prose.

Observable end state: all `test:*` dev-build-astro runners and self-tests green; every HALT (`SECTION_FIELD_EMPTY`, `IMAGE_PROP_*`, `N1_SOURCE_*`, etc.) fires identically; kit contracts verbatim; emitted-template bytes unchanged unless proven identical.

## Scope Of The Leaf

.claude/skills/dev-build-astro/** excluding fixtures and test corpora.

Named surfaces: SKILL.md, subroutines/, libraries/, kit/ (contracts + templates), scripts/ (all verify-*.js/ts, analytics-id-rules.js), verification-gates.json (structure frozen). `test/` and `scripts/fixtures/` corpora excluded.

## Non-Goals

- No check semantics changes in any verifier; no HALT/gate/contract-string changes; no verification-gates.json edits.
- No kit-template byte drift without a byte-identical fixture-build proof.
- No edits to shared libraries (leaf 05) or design contracts (leaf 08) this skill cites.

## Deliverables

- Decomposed, polished verifier scripts (within-leaf module splits; exported names preserved where imported by fixture runners); polished phase prose; parity notes; output-parity proofs for touched templates; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index dev-build-astro rows (12+ entries), package.json test:* runners for this skill.

## Findings

- The fixture-runner family (canonical-data-sources, section-required-fields, route-source, image-prop-wiring, n1-content-source, markdown-field self-test, plus gate self-tests for 404/sitemap/consent/analytics-id/schema-conformance/h1) is the densest parity instrument in the series — run it as the leaf's inner loop.
- `verify-composition-coverage.js` and `verify-astro-architecture.js` are the prime candidates for within-leaf decomposition; both export symbols consumed by sibling fixture runners inside this same leaf (renameable with paired updates).
- `kit/contracts.md` §C wording is "cited identically by extraction prose and the verifier" — those cited sentences are frozen tokens.

## Recommended Direction

Split oversized verify scripts within-leaf; Part II for phase/subroutine prose; kit templates need output-parity proof.

Expansion: decompose the two giant verifiers into single-purpose modules behind their existing CLI entry points; JS→TS during that restructuring is authorized (Locked Decision 10); rewrite phase prose to Part II with every contract sentence frozen; leave templates untouched unless a change carries a byte-identity proof.

## Decision Framing

- Decomposition boundaries for the two giant verifiers — consultants propose module splits from actual check clusters.
- Whether converting decomposed verifiers to TS in the same pass is net-positive churn — likely yes for the two restructured ones; evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory and baseline:
- [ ] Enumerate scripts with line counts, exports, self-test lanes; build the frozen-token map (HALT codes, gate names, contract sentences).
- [ ] Baseline: full test:* runner family for this skill green; record runtimes (gates are warm paths — Locked Decision 6).

Workstream B — verifier decomposition:
- [ ] Split verify-composition-coverage and verify-astro-architecture into check-cluster modules; CLI contracts byte-stable; runner imports updated in-leaf.
- [ ] JS→TS conversion during restructuring with parity notes; self-tests green after each step.

Workstream C — prose polish:
- [ ] SKILL.md, phase subroutines, libraries prose to Part II; contract sentences and HALT-adjacent wording frozen.

Workstream D — verification and preservation:
- [ ] Full runner family + all repo gates green; frozen-token grep-diff empty; template bytes unchanged (or proofs attached); parity notes complete; deferred findings recorded.

## Acceptance Criteria

All dev-build-astro fixture runners and gates green; parity note per changed file.

Checkable: the full test:* family exits 0; token diff empty; decomposition preserves every check number and verdict; gate runtimes equal or better.

## Constraints And Exclusions

All gate names, HALT codes, and contract strings frozen; emission templates need byte-identical proof.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (gates are the hot-adjacent paths here), 7, 8, 9, 10 (activated by restructuring), 12, 16, 19, 20 (see seed).

## Done Means

The framework's largest skill conforms or carries justifications, its entire runner family is green, and build behavior is provably unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Planning brief says `dev-build-astro` has ten registered gates; live `verification-gates.json` currently registers 11 blocking gates. Resolved term for this leaf: 11 registered blocking gates.
- Planning brief describes `verify-astro-architecture.js` as checks 1-24 plus exported `checkInlineUrlSynthesis`; live index/script surfaces describe the architecture verifier as checks 1-25 and exporting both `checkInlineUrlSynthesis` and `checkHeadSlotCarrier`. Resolved term for this leaf: preserve architecture checks 1-25 and both exported helpers.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
