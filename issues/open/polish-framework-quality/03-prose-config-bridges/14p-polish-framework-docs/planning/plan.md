# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/14p-polish-framework-docs/`

## User Intent Snapshot

Polish .claude/docs (28 docs, ~5.6k lines including the 487-line reference index).

- Requested change: bring every doc under `.claude/docs/` up to quality-standards Part II with all facts and contracts preserved.
- Outcome sought: same facts and contracts; teaching docs keep their voice, reference docs read austere.
- Why this matters now: docs are the configured grounding surface for the whole issue lifecycle; their clarity shapes every future issue's grounding quality.
- Constraints and exclusions: seed Operator-Locked Decisions bind; teaching voice preserved (operator-locked in the Phase-03 grill round).
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Docs mix teaching and reference registers; index rows vary in density and style.

Concretely: teaching docs (`framework-overview.md` with large ASCII diagrams, `getting-started.md`, `concepts.md`) sit beside austere references (`validation.md`, `naming-convention.md`, `commands.md`) and the 487-line `reference-index.md` whose row blurbs range from 3 words to 500+ words; `llm-context.md` is the always-injected quick reference. Seven docs mix shapes (`analytics-tracking.md`, `batched-delivery.md`, `browser-packs.md`, `extensions.md`, `input-manifests.md`, `semantic-routing.md`, `troubleshooting.md`).

## Expected Behavior

Same facts and contracts; teaching docs keep their voice, reference docs read austere.

Observable end state: every documented contract sentence that code or tests match is byte-identical; each doc has one Diátaxis shape; index rows follow one consistent density and style; `llm-context.md` stays within its quick-reference budget.

## Scope Of The Leaf

.claude/docs/** only.

Named surfaces: the live tree holds 29 files — 28 polish targets (the reference-index counted among them; row prose polishable, row structure and path cells frozen) plus the exempt `quality-standards.md` (just authored to the standard). The classification ledger carries exactly 28 rows.

## Non-Goals

- No fact or contract changes; no doc deletions or merges without zero-reference evidence.
- No restructuring of `reference-index.md`'s table schema (Path | Purpose | Related Docs is machine-adjacent for the drift auditor).
- No cross-leaf dedup of the triplicated canonical-lane paragraph (deferred to leaf 18's consistency pass).
- No unilateral correction of `batched-delivery.md`'s ~32K/~80K token figures — they overlap leaf 13's batching-contradiction cluster and are routed to that escalation, not fixed here.
- No shrinking of `llm-context.md` without proof the removed text is unnecessary for zero-lookup agent operation; the Skill Inventory trim is filed as an operator option, not taken.

## Deliverables

- Polished docs with per-file parity notes; per-doc Diátaxis shape classification (28 rows); frozen-structure-and-token ledger with named instances; consistent index-row style; verified stale-fact corrections with per-fix evidence; deferred findings record.

## Inputs Reviewed

Parent seed, quality-standards Part II (§9 document shapes dominant), reference-index Documentation section, llm-context.md, framework-overview.md, both consultant positions plus both rebuttal addendums, `issues/.scripts/audit-reference-index-drift.ts`, `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`, `issues/config.yaml`.

## Findings

- `audit-reference-index-drift.ts` (`parseReferenceIndexRows`, lines 60–71) parses rows starting `| \``, extracts the first backticked path cell, and requires three-column structure. Purpose and Related cells are never parsed — row prose is free; row structure and path cells are frozen.
- `.claude/docs/canonical-data-sources.md` is machine-parsed from outside the docs tree: `design-create-compositions`' coherence verifier asserts its table row format (`verify-canonical-section-coherence-fixtures.js:122`). Its table structure is code-coupled; reformatting it reddens a leaf-08 design gate.
- `issues/config.yaml` hardcodes `grounding.index` (`reference-index.md`) and both `grounding.docs` paths (`llm-context.md`, `framework-overview.md`) — these three files are rename-frozen or every future issue's grounding breaks.
- `llm-context.md` is injected agent context — Part II §4 token-economy rules apply at full strength; its Issue Lifecycle Vocabulary section (`:111–118`) holds the canonical term definitions other leaves converge on. Those definitions are absolutely frozen for the duration of the series. It sits at 168 lines against a <200 target — within budget.
- Teaching docs' ASCII diagrams are operator-locked to stay; polish within the register (flow, wording, staleness) only.
- Candidate stale facts identified (verification-gated, see Decision): `analytics-tracking.md` goal-type count divergence (`:250` says 23, `:405`/`:969` enumerate 22), `framework-overview.md:263` "SvelteKit apps" (no such surface; likely Astro), `creating-components.md` filename/H1/index-label three-way divergence, `naming-convention.md:28` missing the `intel` prefix that `llm-context.md:75` documents, `batched-delivery.md` token figures (excluded — leaf 13).
- The canonical spawn-lane paragraph appears ×4 in docs (`framework-overview.md:241`, `:431`, `batched-delivery.md:7`, `llm-context.md:163`); reduction is leaf 18's — this leaf aligns divergent copies byte-for-byte to the canonical sentence and hands leaf 18 a uniform target.
- No zero-reference doc deletion candidates found. Content-level: `semantic-routing.md`'s retirement-history section fails the storage-as-current-state rule; trimmable under Decision 4 with deletion-test evidence.
- The index's Agents section is a 2-row skeleton — filling it is new content, out of scope; recorded as a deferred finding.

## Judge Synthesis

Both consultants approve the brief's direction; neither proposed a scope change. The merged plan adopts Codex's ordering principle — preservation pass first, prose-quality pass second — and hardens it with Claude's named machine-coupling instances, which Codex's rebuttal accepted. Claude conceded Codex's file arithmetic (29 files = 28 targets + exempt standard) and Codex's stricter `llm-context.md` posture. The one genuine tension — whether Claude's five stale-fact corrections enter the plan as pre-approved content or as candidates — resolves to Codex's verification-lane framing: each candidate is corrected only after implementation-time confirmation against the live surface it cites, preserving the "same facts and contracts" constraint while still delivering Workstream B's required corrections. Claude's one-to-three-sentence index-row rule is adopted as the density standard because Codex offered direction without an operational rule and the brief's Decision Framing demanded one.

## Decision

1. **Frozen ledger with named instances.** Workstream A produces a frozen-structure-and-token ledger before any edit. It enumerates categories (paths, commands, schema keys, halt codes, table headers, test-matched examples, contract sentences matched by hooks) AND named instances: the drift-auditor row grammar, the three rename-frozen config-bound paths, `canonical-data-sources.md`'s verifier-parsed table structure, and `llm-context.md`'s vocabulary section.
2. **Stale-fact verification lane.** The five candidate corrections enter implementation as candidates, not pre-approved edits. Each is verified against its live source (goal registry, skill tree, repo build targets) at implementation time; verified-stale items ship as fact-preserving corrections with per-fix evidence; the batched-delivery token figures are excluded and routed to leaf 13. For `creating-components.md`, aligning H1 and index label to the filename is the safe subset; a file rename is an escalation requiring operator approval.
3. **Index-row density rule.** One to three sentences per Purpose cell: the first sentence names what the artifact is and who reads it; optional second/third carry the load-bearing distinction. 500-word rows are trimmed with relocation evidence (unique content moves into the target doc); 3-word rows get one honest sentence. Table schema and path cells byte-stable.
4. **`llm-context.md` posture.** Strict: vocabulary untouched, no growth without asymmetric burden of proof, no shrinking without proof of zero-lookup dispensability; the Skill Inventory trim is recorded as an operator option only.
5. **Execution order.** Preservation ledger and baselines first; then shape-batched polish (reference docs first, how-to next, teaching last); index pass; `llm-context.md` last and minimal.

## Detailed Checklist

Workstream A — preservation baseline (before any edit):
- [ ] Classify all 28 docs by Diátaxis shape (table: doc → shape → primary treatment); the seven mixed-shape docs flagged for §9 treatment.
- [ ] Build the frozen-structure-and-token ledger with the four named instances from Decision 1 plus category sweeps (contract sentences matched by hooks/tests/scripts).
- [ ] Baseline: `docs:audit-drift --self-test`, `framework:verify`, prose-matching hook tests green.

Workstream B — doc polish (shape-batched: reference → how-to → teaching):
- [ ] Part II pass within each doc's shape; teaching voice preserved where classified teaching; mixed-shape docs get before/after shape statements in their parity notes; teaching docs get before/after voice samples.
- [ ] Stale-fact verification lane: verify each candidate against its live source; ship verified corrections with per-fix evidence; batched-delivery token figures excluded (leaf 13).
- [ ] Spawn-lane copies aligned byte-for-byte to the canonical sentence; reduction deferred to leaf 18.
- [ ] Expiring-words pass (§6): "current Claude Code"/"currently" at `troubleshooting.md:180`, `reference-index.md:161`, `batched-delivery.md:6`.
- [ ] `semantic-routing.md` retirement-history trim only with deletion-test evidence.

Workstream C — index pass:
- [ ] Normalize all rows to the one-to-three-sentence rule; long-row trims carry relocation evidence; short rows get one honest sentence.
- [ ] Every Path cell verified to resolve; Related Docs links verified; table schema and backticked path cells byte-stable for the parser; manual diff review — no formatter-driven reflow.

Workstream D — verification and preservation:
- [ ] Gates green (`docs:audit-drift --self-test`, `framework:verify`, prose-matching tests); frozen-ledger diff empty; parity note per changed file.
- [ ] Deferred findings recorded: Agents-section skeleton, `creating-components.md` rename option, Skill Inventory trim option, spawn-lane reduction → leaf 18, token figures → leaf 13.

## Acceptance Criteria

All gates green; parity note per changed file; quality-standards.md itself exempt (just authored).

Checkable: gates exit 0; frozen-ledger diff empty; every index Path resolves; 28-row shape classification recorded; every shipped stale-fact correction carries live-surface evidence; every long-row trim carries relocation evidence; deferred findings list complete.

## Constraints And Exclusions

Teaching voice preserved; documented contract sentences that hooks/tests match stay frozen; `canonical-data-sources.md` table structure frozen (external verifier); `reference-index.md`, `llm-context.md`, `framework-overview.md` rename-frozen (config-bound); `llm-context.md` vocabulary definitions frozen for the series.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity + teaching voice), 7, 8, 13 (index upkeep), 16, 20 (see seed).

## Done Means

All docs conform to Part II within their shapes, the index is style-consistent and truthful, and every documented contract — textual or structural — is byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issues/.scripts/audit-reference-index-drift.ts`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `issues/config.yaml`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The canonical-spawn-lane explanation is triplicated across leaves 13/14 surfaces (×4 in docs); cross-leaf reconciliation deferred to leaf 18.
- `analytics-tracking.md` internal count divergence (23 vs 22 goal types) — verification-gated correction candidate.
- `framework-overview.md:263` cites "SvelteKit apps," a surface the repo does not contain — verification-gated correction candidate.
- `naming-convention.md:28` and `llm-context.md:75` disagree on the `intel` prefix — verification-gated correction candidate.
- `creating-components.md` filename, H1, and index-row label diverge three ways — safe subset alignment planned; rename escalated.
- `batched-delivery.md` token figures diverge from `batching.md`'s — cross-leaf; routed to leaf 13, not corrected here.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
- Planning synthesis: merged both independent positions and both rebuttal addendums; adopted preservation-first ordering with a named-instance frozen ledger, a stale-fact verification lane, the one-to-three-sentence index-row rule, and the strict llm-context posture (2026-07-04).
