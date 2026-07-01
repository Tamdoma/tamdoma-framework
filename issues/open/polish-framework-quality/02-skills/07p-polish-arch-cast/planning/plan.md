# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/`

## User Intent Snapshot

Polish arch-* and cast-* skills (~18k lines).

- Requested change: bring all `arch-*` (7 skills) and `cast-*` (1 skill) folders up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical outputs, gates, and HALT behavior with tighter prose and code.
- Why this matters now: architecture skills define every project's structure; cast-pbn-status-report renders the operator's network dashboard — both predate the standard.
- Constraints and exclusions: seed Operator-Locked Decisions bind; verification-gate registrations frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Architecture and reporting skills with verbose subroutine prose and untyped gate scripts.

Concretely: `arch-create-analytics-config` (GTM/GA4 pipeline with `verify-analytics-apply.js` gate and api/ subroutines), `arch-create-ia`, `arch-create-wireframe` (section-traceability gate + fixtures runner), `arch-design-landing-wireframe`, `arch-define-entity`, `arch-discover-page-schema`, `arch-randomize-pbn-anatomy`, and `cast-pbn-status-report` (12 partitioned subroutines, parse5 post-render verification, `test:cast-pbn-status-report` runner).

## Expected Behavior

Identical outputs, gates, and HALT behavior with tighter prose and code.

Observable end state: same IA/wireframe/analytics/status-report deliverable contracts; `test:cast-pbn-status-report` and wireframe/analytics fixture runners green; every HALT fires under identical conditions with identical codes.

## Scope Of The Leaf

.claude/skills/arch-*/** and .claude/skills/cast-*/** excluding fixtures.

Named surfaces: the 8 skill folders including their scripts and verification-gates.json (structure frozen, read for context). Fixture corpora under scripts/fixtures/ and test/ are excluded.

## Non-Goals

- No gate-registration edits, no HALT-code changes, no deliverable-schema changes.
- No frontmatter value edits except `description` (meaning-preserving, 40–80 words).
- No edits to shared libraries (leaf 05) even where these skills consume them.

## Deliverables

- Polished prose and scripts with parity notes; JS→TS conversions only where a script is substantially restructured; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Skills rows for arch/cast, package.json runners (test:cast-pbn-status-report, analytics fixtures).

## Findings

- `verify-analytics-apply.js` and wireframe fixture runners define frozen verdict tokens; their fixture corpora are excluded test data.
- `cast-pbn-status-report` has a fixture-driven acceptance harness — the strongest per-skill parity instrument in this leaf; run before and after.
- Several gate scripts are `.js` — conversion allowed only when substantially restructured in the same pass (Locked Decision 10).

## Recommended Direction

Part II for prose, Part I for scripts; JS→TS only where restructuring anyway.

Expansion: per skill — description tune-up, Part II body/subroutine pass with frozen tokens intact, Part I script pass with fixture runners as the parity check, evidence-backed dedup of repeated planning prose.

## Decision Framing

- Which (if any) .js gate scripts genuinely need restructuring that justifies conversion — evidence decides per file.
- Whether analytics api/ subroutines' overlapping resolver prose can dedup within-leaf — evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 8 skills with scripts, gates, runners, and frozen-token maps.
- [ ] Baseline: `test:cast-pbn-status-report`, analytics-apply fixtures, wireframe traceability fixtures, `skills:scan` green.

Workstream B — prose polish (per skill):
- [ ] Description, SKILL.md body, subroutines to Part II; dispatch tables and IDs frozen.

Workstream C — script polish:
- [ ] Part I pass; parity note per file; conversions only with restructuring justification.

Workstream D — verification and preservation:
- [ ] All gates and the three fixture-runner families green; frozen-token grep-diff empty; deferred findings recorded.

## Acceptance Criteria

All gates green including affected fixture runners; parity note per changed file.

Checkable: runner suite exits 0; token diffs empty; parity notes complete; conversion justifications present where applicable.

## Constraints And Exclusions

Verification-gate registrations and gate names frozen; fixture corpora untouched.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6 (gate scripts are warm; measure only visible wins), 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

All 8 skills conform or carry justifications, every relevant runner is green, and deliverable/HALT behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
