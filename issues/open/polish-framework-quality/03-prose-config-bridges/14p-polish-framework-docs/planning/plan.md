# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/14p-polish-framework-docs/`

## User Intent Snapshot

Polish .claude/docs (28 docs, ~5.6k lines including the 477-line reference index).

- Requested change: bring every doc under `.claude/docs/` up to quality-standards Part II with all facts and contracts preserved.
- Outcome sought: same facts and contracts; teaching docs keep their voice, reference docs read austere.
- Why this matters now: docs are the configured grounding surface for the whole issue lifecycle; their clarity shapes every future issue's grounding quality.
- Constraints and exclusions: seed Operator-Locked Decisions bind; teaching voice preserved (operator-locked in the Phase-03 grill round).
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Docs mix teaching and reference registers; index rows vary in density and style.

Concretely: teaching docs (`framework-overview.md` with large ASCII diagrams, `getting-started.md`, `concepts.md`) sit beside austere references (`validation.md`, `naming-convention.md`, `commands.md`) and the 477-line `reference-index.md` whose row blurbs range from one clause to ten-line paragraphs; `llm-context.md` is the always-injected quick reference.

## Expected Behavior

Same facts and contracts; teaching docs keep their voice, reference docs read austere.

Observable end state: every documented contract sentence that code or tests match is byte-identical; each doc has one Diátaxis shape; index rows follow one consistent density and style; `llm-context.md` stays within its quick-reference budget.

## Scope Of The Leaf

.claude/docs/** only.

Named surfaces: all 28 docs plus `quality-standards.md` (exempt — just authored to the standard) and the reference-index (row prose polishable; row facts frozen unless provably stale).

## Non-Goals

- No fact or contract changes; no doc deletions or merges without zero-reference evidence.
- No restructuring of `reference-index.md`'s table schema (Path | Purpose | Related Docs is machine-adjacent for the drift auditor).
- No cross-leaf dedup of the triplicated canonical-lane paragraph (deferred to leaf 18's consistency pass).

## Deliverables

- Polished docs with parity notes; per-doc Diátaxis shape classification; consistent index-row style; deferred findings.

## Inputs Reviewed

Parent seed, quality-standards Part II (§9 document shapes dominant), reference-index Documentation section, llm-context.md, framework-overview.md.

## Findings

- `audit-reference-index-drift.ts` machine-reads the index — row structure is a frozen surface; row prose is the polish target.
- `llm-context.md` is injected agent context — Part II §4 token-economy rules apply at full strength, but its vocabulary section defines canonical terms other surfaces must match; those term definitions are frozen anchors.
- Teaching docs' ASCII diagrams are operator-locked to stay; polish within the register (flow, wording, staleness) only.

## Recommended Direction

Part II section 9 (document shapes) drives per-doc treatment; preserve ASCII teaching diagrams.

Expansion: classify each doc as teaching/how-to/reference; rewrite within its shape; normalize index-row density to a one-to-three-sentence purpose per row (longer rows trimmed only with the facts preserved); verify every cited path in the index still exists.

## Decision Framing

- Index-row target density — consultants propose the row style from the best existing rows.
- Whether any doc is provably dead (zero inbound references) — evidence decides; deletion needs the operator's plan approval.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — classification and baseline:
- [ ] Classify all 28 docs by Diátaxis shape; build the frozen-token map (contract sentences matched by hooks/tests/scripts).
- [ ] Baseline: `docs:audit-drift --self-test`, `framework:verify`, prose-matching hook tests green.

Workstream B — doc polish (per doc):
- [ ] Part II pass within the doc's shape; teaching voice preserved where classified teaching.
- [ ] Stale references fixed as fact-preserving corrections (each with evidence it was stale, not a semantic change).

Workstream C — index pass:
- [ ] Row-style normalization across all sections; every Path verified to exist; Related Docs links verified.

Workstream D — verification and preservation:
- [ ] Gates green; frozen-token diff empty; parity notes complete; deferred findings recorded.

## Acceptance Criteria

All gates green; parity note per changed file; quality-standards.md itself exempt (just authored).

Checkable: gates exit 0; contract-sentence diff empty; every index Path resolves; per-doc shape classification recorded.

## Constraints And Exclusions

Teaching voice preserved; documented contract sentences that hooks/tests match stay frozen.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity + teaching voice), 7, 8, 13 (index upkeep), 16, 20 (see seed).

## Done Means

All docs conform to Part II within their shapes, the index is style-consistent and truthful, and every documented contract is byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

The canonical-spawn-lane explanation is triplicated across leaves 13/14 surfaces; cross-leaf reconciliation deferred to leaf 18.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
