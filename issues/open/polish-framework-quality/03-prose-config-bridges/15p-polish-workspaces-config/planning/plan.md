# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/15p-polish-workspaces-config/`

## User Intent Snapshot

Polish workspaces, schemas, shared assets, small strays, and root files (~14k lines).

- Requested change: bring `.claude/workspaces/`, `.claude/schemas/`, `.claude/shared/`, the small stray folders (`.claude/{agents,browser-packs,extensions,guides,scripts}`, `.claude/README.md`), and root files (`CLAUDE.md`, `README.md`, `package.json` scripts, tsconfig files) up to quality-standards with behavior preserved.
- Outcome sought: identical schema validation, blueprint phase behavior, and script wiring with cleaner text.
- Why this matters now: these are the framework's configuration and playbook surfaces; they accumulated without a shared quality pass.
- Constraints and exclusions: seed Operator-Locked Decisions bind; every schema key/value/enum/default frozen; blueprint phase names and skill refs frozen.
- Decision trigger: operator grill rounds locked all forks; schema-description fork settled in the Phase-03 round (2026-07-01).

## Observed Symptom

Blueprints, schema descriptions, and stray configs accumulated without a shared quality pass.

Concretely: `.claude/workspaces/` (29 md incl. blueprints with phase narratives + 12 code files incl. satellite-network schemas), 14 `.claude/schemas/*.yaml`, `.claude/shared/` (design systems, logo templates, section catalogs), ~750 lines of strays, and root files including the giant `hooks:selftest` chain in package.json.

## Expected Behavior

Identical schema validation, blueprint phase behavior, and script wiring with cleaner text.

Observable end state: schema-consuming hook tests unchanged; blueprint walks resolve identical phases/skills/checkpoints; every package script still runs; root CLAUDE.md drives identical session behavior.

## Scope Of The Leaf

.claude/workspaces/**, .claude/schemas/**, .claude/shared/**, .claude/{agents,browser-packs,extensions,guides,scripts}/**, .claude/README.md, root CLAUDE.md, README.md, package.json scripts, tsconfig files.

## Non-Goals

- No schema structural edits (keys, types, enums, defaults, constraints all frozen); only description strings and comments polish.
- No blueprint phase renames, skill re-bindings, or checkpoint changes; narratives only.
- No package script renames (other leaves and docs reference them); formatting/ordering of the scripts block only if provably inert.
- No design-token or asset-content changes in `.claude/shared/` (deliverable-shaping data); prose/docs around them only.

## Deliverables

- Polished blueprint narratives, schema descriptions, stray docs, and root files with parity notes; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Schemas/Guides/Agents sections, framework-overview workspace/blueprint model, llm-context creation rules.

## Findings

- Blueprint frontmatter (`phases` arrays) is machine-walked — all values frozen; body narratives and diagrams are the polish surface (teaching-adjacent register).
- Schema `description` fields may surface in validation errors — meaning-preserving rewrites only (operator-locked).
- `.claude/workspaces/seo/satellite-network/schemas/` code files are consumed by deploy skills (leaf 10) — exported shapes frozen; internal polish only.
- Root `CLAUDE.md` is always-injected context — Part II §4 token economy at full strength; its commands and conventions are frozen facts.

## Recommended Direction

Schema structure frozen, description text polishable; blueprint phase names frozen, narratives polishable.

Expansion: per surface — Part II for blueprint narratives and stray docs; description-only pass over schemas; Part I over workspace code files; root files last with maximal caution and minimal diffs.

## Decision Framing

- Whether the package.json scripts block (notably the 60-entry hooks:selftest chain) can be made maintainable (e.g., a runner script) — that would be a behavior-adjacent change requiring its own evidence and operator plan approval; default is leave as-is and log as deferred finding.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate surfaces; build frozen maps (schema structures, blueprint phase tables, package script names, tsconfig values).
- [ ] Baseline: full gate suite green (schemas and blueprints are exercised by hooks:selftest).

Workstream B — prose and description polish:
- [ ] Blueprint narratives to Part II (phase tables untouched); schema descriptions meaning-preserving; stray docs to Part II; root CLAUDE.md/README clarity pass with facts frozen.

Workstream C — code polish:
- [ ] Part I pass on workspace code files; exported shapes frozen; parity notes.

Workstream D — verification and preservation:
- [ ] Full gate suite green; schema-consuming tests unchanged; frozen-map grep-diff empty; parity notes complete; deferred findings recorded.

## Acceptance Criteria

All gates green; schema-consuming tests unchanged; parity note per changed file.

Checkable: gate suite exits 0; schema structural diff empty; blueprint phase-table diff empty; package script name diff empty.

## Constraints And Exclusions

Every schema key/value/enum/default frozen; blueprint phase names and skill refs frozen.

Binding operator-locked decisions: 1, 2, 4, 5, 7, 8, 9, 13, 16, 20; plus the Phase-03 schema-description ruling (see seed).

## Done Means

Configuration and playbook surfaces conform or carry justifications, all gates are green, and every machine-read value is byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Cross-Leaf Tripwire Notes (from leaf 04, polish-workflow-scripts)

Leaf 04 polished `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; these live couplings now bind this leaf's surfaces:

- The script machine-walks `.claude/workspaces/seo/blueprints/satellite-network.md` frontmatter: an 18-element `expectedPhases` array is compared via order-sensitive `JSON.stringify` after field-order normalization. Any change to phase names, skills, checkpoint/actor/scope/parallelizable/parallel-with values — or their count — fails `test:satellite-network-blueprint`.
- The script asserts the satellite-network blueprint body contains `foundation-init` and does NOT contain the strings `pbn-init` or `network-init` anywhere; narrative polish that introduces either string (even as a historical mention) fails the gate.
- The script imports and behavior-tests `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`StatusDebouncer` flush thresholds 2999/3000/30100; `decideAndRecordPhaseRun` idempotency incl. rerun-on-input-change) and `pbn-ledger.ts` (`appendPhaseLog`). Run `test:satellite-network-blueprint` after any edit to those files — including the planned `phase-input-map.json` read-caching change, whose rerun-on-changed-seeds behavior this gate exercises directly.
- The script also asserts `.claude/commands` does not exist and `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` does not exist (parallel-artifact absence).

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
- Cross-leaf tripwire notes delivered by leaf 04 implementation (2026-07-02).
