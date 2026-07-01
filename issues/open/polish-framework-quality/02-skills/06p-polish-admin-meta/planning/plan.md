# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/06p-polish-admin-meta/`

## User Intent Snapshot

Polish admin-* and meta-* skills (~11.9k lines).

- Requested change: bring all `admin-*` (17 skills incl. the pbn wrapper family) and `meta-*` (4 skills) folders up to quality-standards Part II (prose) and Part I (scripts) with behavior preserved.
- Outcome sought: identical skill behavior and halt semantics with clearer instructions.
- Why this matters now: these skills run the project lifecycle and author the framework itself; instruction clarity here compounds.
- Constraints and exclusions: seed Operator-Locked Decisions bind; frontmatter values frozen except `description`.
- Decision trigger: operator grill rounds locked all forks; description exemption settled in the Phase-02 round (2026-07-01).

## Observed Symptom

Lifecycle and self-authoring skills with prose sprawl and mixed script idioms.

Concretely: `admin-apply-framework-update` (set-aware reconciliation with `scripts/run-reconcile.ts`), `admin-factory-update` (+ `run-delta-scan.ts`), `admin-pbn-network-teardown` (two-stage teardown with multiple run-*.ts connectors), the 11 thin pbn operator wrappers, workspace/blueprint admin skills, and the meta family (`meta-create-skill`, `meta-create-blueprint`, `meta-create-extension`, `meta-update-skill-subroutines`).

## Expected Behavior

Identical skill behavior and halt semantics with clearer instructions.

Observable end state: every SKILL.md drives the same process steps, halts (`MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_CONFIRM`, etc.), and outputs; scripts produce identical reports; `skills:scan` passes unchanged.

## Scope Of The Leaf

.claude/skills/admin-*/** and .claude/skills/meta-*/** excluding fixtures.

Named surfaces: all 21 skill folders (SKILL.md, subroutines/, libraries/, kit/, scripts/, verification-gates.json read-only-structurally). Fixture corpora under any `test/` or `fixtures/` are excluded.

## Non-Goals

- No process-step reordering that changes behavior; no halt-code or gate-name changes; no schema-field changes in handoff or teardown JSON contracts.
- No frontmatter value edits except meaning-preserving `description` rewrites within the 40–80-word schema bound.
- No edits outside admin-*/meta-* folders.

## Deliverables

- Polished SKILL.md and subroutine prose (Part II); polished scripts (Part I); parity notes per file; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Parts I–III, reference-index Skills rows for admin/meta, llm-context skill inventory, skill-shape contract references.

## Findings

- The pbn wrapper skills are deliberately thin aliases — polish there is mostly Part II §4 token economy without dropping the alias and checkpoint contracts.
- `admin-pbn-network-teardown` carries dense safety contracts (confirm gates, halt codes, snapshot formats) — all frozen tokens; prose around them is polishable.
- `meta-create-skill` and `_template` (leaf 05) must stay consistent: if wording diverges, this leaf follows the template's structure rather than editing it.
- `skills:scan` (hooks/scripts) validates skill shape — the per-leaf structural gate.

## Recommended Direction

SKILL.md and subroutines against Part II; scripts against Part I.

Expansion: per skill — description tune-up (trigger clarity, third person, 40–80 words), body pass with Part II §§1–8 (imperative, front-loaded, one term per concept, defaults-with-escape-hatches), scripts pass with Part I, evidence-backed dedup of repeated wrapper boilerplate only if verbatim.

## Decision Framing

- Whether the 11 pbn wrappers' shared boilerplate is verbatim enough for evidence-backed shared phrasing (still one file per skill — no structural merging of skills).
- JS→TS for any admin script only if it is substantially restructured anyway.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 21 skills with per-skill line counts, scripts, gates, and fixture runners.
- [ ] Build the frozen-token map per skill (halt codes, gate names, dispatch tables, alias names, checkpoint strings).

Workstream B — prose polish (per skill):
- [ ] `description` rewrite where discovery clarity improves; schema bound respected.
- [ ] Part II body pass; step semantics untouched; Step 0 handoff contract wording preserved.
- [ ] Subroutine prose to Part II; IDs frozen.

Workstream C — script polish:
- [ ] Part I pass on run-reconcile.ts, run-delta-scan.ts, teardown connectors, and remaining scripts; parity notes.
- [ ] Free performance wins only (operator-invoked cold paths).

Workstream D — verification and preservation:
- [ ] `skills:scan`, `hooks:typecheck`, `hooks:verify`, `framework:verify`, and any admin/meta fixture runners green.
- [ ] Diff audit: frontmatter (except description), halt codes, aliases, JSON contract fields byte-identical.
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

All gates green including skills:scan; parity note per changed file.

Checkable: gates exit 0; frozen-token grep-diff empty; every description change stays within 40–80 words and preserves meaning.

## Constraints And Exclusions

Frontmatter values frozen except description; dispatch tables and halt codes frozen.

Binding operator-locked decisions: 1, 2 (with the description exemption), 4, 5, 6 (cold paths), 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

All 21 skills conform to Parts I–II or carry justifications, gates are green, and skill behavior including halts is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
