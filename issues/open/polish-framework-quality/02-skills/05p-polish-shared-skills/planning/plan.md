# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/`

## User Intent Snapshot

Polish skills/_shared, _principles, and _template (~24.1k lines of shared libraries and subroutines).

- Requested change: bring `.claude/skills/{_shared,_principles,_template}` up to quality-standards Part I (code) and Part II (prose) with all consumer-visible behavior preserved.
- Outcome sought: the highest-leverage shared surface — libraries, connectors, subroutines, schemas helpers — reads clean and stays contract-identical for every consuming skill.
- Why this matters now: every skill leaf leans on this material; improving it improves the denominator of the whole framework.
- Constraints and exclusions: seed Operator-Locked Decisions bind in full; cross-leaf exported symbols keep names.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Highest-leverage shared surface; every skill leans on these libraries and subroutines.

Concretely: `_shared/libraries/` (markdown-leak-walker, meta-slice, image-slot-coverage, cf-workers-deploy, motion-vocabulary, humanizer-validator, mockup-paragraph-coverage, impeccable-design-contract, and more), `_shared/subroutines/` (connectors, mapping, targeted), `_shared/schemas/` (section-shape-contract.ts), `_principles/` (9 per-category principles files), `_template/` (the meta-create-skill scaffold source).

## Expected Behavior

Identical library behavior and subroutine contracts with cleaner code and prose.

Observable end state: every consuming skill's gates still pass; every library's exported API is name-identical and behavior-identical; subroutine IDs and INDEX contracts are untouched; `_template` still scaffolds byte-equivalent skill shapes.

## Scope Of The Leaf

.claude/skills/{_shared,_principles,_template}/** excluding _fixtures.

Named surfaces: all code and markdown under the three folders. `.claude/skills/_fixtures/**` is excluded test data.

## Non-Goals

- No library API changes: exported symbols consumed by other skills' scripts (which live in other leaves) keep names and signatures.
- No subroutine ID changes (`<partition>/<name>` is a frozen two-segment contract).
- No principles-content policy changes — `_principles/*.md` are injected methodology; their meaning is frozen, only clarity improves.
- No edits to consuming skills (leaves 06–12).

## Deliverables

- Polished library code with parity notes; polished subroutine/principles prose to Part II; deferred findings; index-row updates only where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Parts I–III, reference-index Shared and Principles sections, package.json runners that exercise shared libraries.

## Findings

- Shared libraries are exercised indirectly by many fixture runners (markdown-leak via dev-build-astro and dev-create-pitch gates; meta-slice via h1/sitemap/schema gates) — those runners are this leaf's acceptance instruments even though the runner scripts belong to other leaves (read-only invocation is safe).
- `_shared/subroutines/` prose is injected into spawned skills via library-injection — Part II clarity directly improves every consuming skill's instruction quality.
- `_principles/*.md` are named in the orchestrator's category table; filenames and category bindings frozen.

## Recommended Direction

Review code against Part I and subroutine prose against Part II; exports used by other leaves keep names.

Expansion: process libraries one at a time with their consuming fixture runners as the parity check; rewrite subroutine and principles prose to Part II (imperative, front-loaded, one term per concept) with all IDs, tokens, and dispatch-matched strings frozen.

## Decision Framing

- Library-internal restructuring (file splits within a library folder) versus stability — decide per library with evidence.
- Whether duplicated logic between sibling libraries justifies within-leaf consolidation (both files live in this leaf, so allowed) — evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate libraries with consumers (grep imports across `.claude/skills/*/scripts` and hooks) — build the frozen-export map.
- [ ] Enumerate subroutines and their dispatch-table references; build the frozen-ID map.
- [ ] Baseline: all package.json fixture runners that touch shared libraries green.

Workstream B — code polish (per library):
- [ ] Part I pass (types, functions, errors, immutability, §11 free wins — libraries are warm paths inside gates).
- [ ] Evidence-backed dedup within and between in-leaf libraries.
- [ ] Parity note per changed file.

Workstream C — prose polish (subroutines, principles, template):
- [ ] Part II pass: imperative voice, condition-before-instruction, one term per concept, deletion-test trims with evidence.
- [ ] `_template` stays a faithful scaffold: any wording change must not alter what meta-create-skill generates structurally.

Workstream D — verification and preservation:
- [ ] All repo gates green plus every fixture runner exercising a touched library.
- [ ] Diff audit: exported names, subroutine IDs, INDEX contracts, injected-token strings byte-identical.
- [ ] Deferred findings recorded; index rows updated only where purposes changed.

## Acceptance Criteria

All gates green; parity note per changed file; consumers unaffected.

Checkable: gate suite exits 0; frozen-export and frozen-ID grep-diffs empty; parity notes complete.

## Constraints And Exclusions

Subroutine IDs and library INDEX contracts frozen; cross-leaf exported symbols keep names.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity wins), 6 (warm paths — measure only where a gate's runtime visibly improves), 7, 8, 9, 10, 16, 20 (see seed).

## Done Means

The shared surface conforms to Parts I–II or carries justifications, all gates and consuming runners are green, and no consumer can observe any difference.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
