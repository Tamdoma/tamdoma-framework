# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/`

## User Intent Snapshot

Polish repo browser-core, integrations/, and the global browser-core skill in both mirrors (~16.8k lines).

- Requested change: bring `.claude/browser-core/`, `integrations/`, and the global `~/.claude/skills/browser-core/` + `~/.codex/skills/browser-core/` mirrors up to quality-standards with all bridge behavior preserved.
- Outcome sought: identical CDP/rendering/integration behavior with cleaner adapter code and docs.
- Why this matters now: the operator explicitly added the global browser-core skill to the series scope; these bridge subsystems have their own npm test suites outside the bun gate chain and never had a quality pass.
- Constraints and exclusions: seed Operator-Locked Decisions bind; canonical operation surface names frozen; global edits mirrored to both copies.
- Decision trigger: operator scope expansion plus grill rounds (2026-07-01).

## Observed Symptom

Bridge subsystems with their own npm test suites sit outside the bun gate chain and quality baseline.

Concretely: `.claude/browser-core/` (30 code files, ~6.1k lines, `npm test` + integration render tests, install/verify .mjs scripts), `integrations/` (28 code files ~4.7k lines + 15 docs incl. hyperframes and lens integrations, `integrations:verify`), and the global browser-core skill (~2.2k lines per mirror, currently byte-identical across mirrors).

## Expected Behavior

Identical CDP/rendering/integration behavior with cleaner adapter code and docs.

Observable end state: `browser-core:test`, `browser-core:test-render`, `browser-core:install-verify`, and `integrations:verify` green; the canonical operation surface (navigate, click, type, eval, snapshot, screenshot, render_html, capture_creative, …) name-identical; both global mirrors end byte-identical to each other.

## Scope Of The Leaf

.claude/browser-core/**, integrations/**, ~/.claude/skills/browser-core/**, ~/.codex/skills/browser-core/**.

Named surfaces: repo browser-core code + scripts + docs; integrations framework code, per-integration folders, and docs; the global skill's SKILL.md + scripts in both mirrors. `node_modules` and any recorded artifacts excluded.

## Non-Goals

- No operation-surface renames, no config.yaml key changes, no integration `kind` contract changes.
- No CDP/Playwright behavior changes; no dependency upgrades (dependency set frozen unless a new dep deletes substantial code with plan approval).
- No mirror divergence: every global edit lands in both copies in the same pass.

## Deliverables

- Polished bridge code and docs with parity notes; mirror-parity diff report; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Integration Docs section, framework-overview integrations model, package.json browser-core/integrations scripts, global skill listing.

## Findings

- The npm test suites are this leaf's parity instruments; they run via `cd .claude/browser-core && npm test` — environment-dependent, so baseline them first and record any pre-existing failures as baseline facts, not leaf regressions.
- The global browser-core mirrors are currently byte-identical (2,215 lines each) — the mirror-parity contract is easy to verify with a plain diff.
- `browser-core.zip` sits in `~/.claude/skills/` beside the folder — investigate its role (stale packaging?) and record as a finding; do not delete without evidence.

## Recommended Direction

Part I for adapter code (npm test suites are the parity instrument); Part II for integration docs; mirrors end identical.

Expansion: baseline all four verification lanes; polish repo browser-core per Part I (adapter/entrypoint code), integrations framework code per Part I and its docs per Part II; apply identical edits to both global skill mirrors and prove with diff.

## Decision Framing

- Whether repo `.claude/browser-core` and the global browser-core skill share text that should stay deliberately synchronized — consultants map the relationship before editing either.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — baseline:
- [ ] Run `browser-core:test`, `browser-core:test-render`, `browser-core:install-verify`, `integrations:verify`; record results as the baseline.
- [ ] Diff the two global mirrors (expect identical); map repo-vs-global textual overlap.

Workstream B — repo bridge polish:
- [ ] Part I pass over browser-core code and .mjs scripts; operation-surface names frozen; parity notes.
- [ ] Part I over integrations framework code; Part II over integrations docs; config.yaml keys frozen.

Workstream C — global mirror polish:
- [ ] Identical edits to both mirrors; final diff shows byte-identical mirrors; parity notes.

Workstream D — verification and preservation:
- [ ] All four lanes green (or matching recorded baseline); frozen-token grep-diff empty; deferred findings (incl. browser-core.zip disposition) recorded.

## Acceptance Criteria

browser-core:test, browser-core:test-render, integrations:verify green; mirror parity diff clean; parity note per changed file.

Checkable: the four lanes match-or-beat baseline; `diff -r` across mirrors is empty; operation-surface name diff empty.

## Constraints And Exclusions

Canonical operation surface names frozen; config.yaml keys frozen; global edits mirrored to both copies.

Binding operator-locked decisions: 1, 2, 4, 5, 6 (bridge code is warm; measure visible wins), 7, 8, 9, 14 (mirror contract), 16, 20 (see seed).

## Done Means

All bridge surfaces conform or carry justifications, every verification lane matches-or-beats its baseline, and both global mirrors are byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/framework-overview.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

`browser-core.zip` exists beside the global skill folder with unknown role; recorded for investigation during planning.

This brief's Non-Goals says "no integration `kind` contract changes," but the live integrations surface has no kind discriminator: `integrations/docs/integration-contract.md` states consumers branch on capability-block presence, and `integrations/_internal/config.ts` validates universal fields plus optional blocks via `ROOT_FIELDS` (confirmed 2026-07-04 during the rebuttal pass). Resolved term: freeze the capability-block contract (universal fields, presence-branched blocks, `ROOT_FIELDS`), not a `kind` field.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator scope expansion (global browser-core) plus grill rounds bound this brief (2026-07-01).
