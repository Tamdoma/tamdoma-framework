# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/`

## User Intent Snapshot

Polish test-* skills (~22.2k lines of audit and verification skills).

- Requested change: bring all `test-*` (9 skills) folders up to quality-standards Parts I–II with audit behavior preserved.
- Outcome sought: identical audit verdicts and report shapes with clearer criteria prose.
- Why this matters now: these skills judge every deliverable; ambiguous criteria prose directly degrades audit quality.
- Constraints and exclusions: seed Operator-Locked Decisions bind; verdict vocabulary and report schemas frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Audit skills carry the framework's judging logic in sprawling prose and scripts.

Concretely: `test-verify` (render-coverage, meta-content-coverage, proper-noun consistency slices), `test-audit-deliverable`, `test-audit-technical-seo` (schema-recommendation planning subroutines for local/national/ecommerce), `test-audit-design-impeccable`, `test-audit-pbn-network`, `test-audit-backlink-portfolio`, `test-audit-7r`, `test-content-quality`, `test-review-code`.

## Expected Behavior

Identical audit verdicts and report shapes with clearer criteria prose.

Observable end state: `test:audit-design-impeccable`, `test:audit-pbn-network`, `test:content-quality`, `test:proper-noun-consistency` runners green; identical verdict tokens, severity vocabularies, and report file shapes.

## Scope Of The Leaf

.claude/skills/test-*/** excluding fixtures and test corpora.

Named surfaces: the 9 skill folders with their subroutines, libraries, scripts, and run-fixtures harnesses (harness code polishable; fixture corpora excluded).

## Non-Goals

- No criteria-threshold, verdict-vocabulary, or report-schema changes; no audit-coverage changes.
- No frontmatter edits except `description`.
- No edits to shared validator libraries (leaf 05) these skills dispatch.

## Deliverables

- Polished criteria prose and runner scripts with parity notes; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index test-* rows, package.json test:* runners for this family.

## Findings

- Four package runners exercise this family directly — the leaf's parity instruments.
- Audit criteria prose is the clearest Part II §2 target in the series: quantified thresholds, one-term-per-concept, and de-hedged judgment language pay off in audit consistency, but every threshold value is frozen behavior.
- `test-review-code` overlaps in intent with `.claude/docs/quality-standards.md` — flag any criteria conflicts as Doc/Code tensions rather than editing semantics.

## Recommended Direction

Part II for audit criteria prose; Part I for runner scripts; report-shape strings frozen.

Expansion: per skill — description tune-up, Part II criteria pass with all thresholds/verdicts/severities frozen, Part I harness pass with runners as parity check, dedup of repeated audit boilerplate with verbatim evidence.

## Decision Framing

- Whether recurring audit-report boilerplate across the family dedups within-leaf (all files in-leaf, so allowed) — evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 9 skills; map verdict vocabularies, thresholds, report schemas (frozen tokens); baseline the four runners.

Workstream B — prose polish:
- [ ] Criteria and methodology prose to Part II; thresholds and verdicts byte-frozen; hedging removed only where meaning is provably identical.

Workstream C — script polish:
- [ ] Part I pass on fixture harnesses and verify scripts; parity notes; free perf wins.

Workstream D — verification and preservation:
- [ ] Four runners plus repo gates green; frozen-token grep-diff empty; deferred findings (incl. quality-standards vs test-review-code criteria conflicts) recorded.

## Acceptance Criteria

All gates green including test-* fixture runners; parity note per changed file.

Checkable: runners exit 0; verdict/threshold diff empty; parity notes complete.

## Constraints And Exclusions

Verdict vocabulary, report schemas, and gate names frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

All 9 audit skills conform or carry justifications, runners are green, and every audit verdict pathway is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass; potential criteria overlap between `test-review-code` and `quality-standards.md` is flagged for planning consultants to inventory.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
