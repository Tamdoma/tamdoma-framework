# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/`
Status: synthesized execution brief (I-synth); awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish design-* skills (~13.4k lines).
Execution outcome sought: all six `design-*` skill folders conform to `.claude/docs/quality-standards.md` Parts I–II (or carry explicit justifications) with observable behavior byte-for-byte preserved.
Why this implementation matters now: the design pipeline (design-system → mockup → components → compositions) carries verification gates and coverage contracts every website build depends on; planning locked all forks on 2026-07-02.
Constraints and exclusions: the seed's Operator-Locked Decisions 1, 2 (description exemption), 4–10, 12 (byte-identical template proof), 16, 19, 20 bind in full; component contracts, coverage-contract strings, canonical-section names, halt codes, Gate numbers 1–9, `$schema` identifiers, taxonomy slugs, the Tailwind CDN pin, and the `execution_log_entry` YAML are frozen.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

`.claude/skills/design-*/**` excluding fixture corpora (`kit/fixtures/`, `test/`), across the six skill roots: `design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-bootstrap-image-slots`, `design-pick-from-pool`.

Verifier topology, corrected from live sources (both consultants converged): the components scripts folder holds exactly three TypeScript verifiers — `verify-local-business-coverage.ts` (273 lines), `verify-ecommerce-coverage.ts` (415 lines, not package-wired), `verify-markdown-field-coverage.ts` (152 lines). The fourth verifier, `verify-canonical-section-coherence-fixtures.js`, lives in `design-create-compositions/scripts/` and is a CommonJS script that `package.json:32` runs under `node`, not `bun`. The byte-identical helper quartet (`readJson`, `splitMarkdownRow`, `uniqueInOrder`, `assertArrayEquals`) exists only in the local-business and ecommerce verifiers; markdown-field carries a disjoint helper set. Shared-helper extraction therefore serves exactly two consumers; the planning brief's "all four TS verifiers consume it" wording is superseded (see `## Doc/Code Tensions`).

Only files with a visible Part I/II defect, duplicate contract prose, stale reference, duplicate heading, or script-quality issue are edited. Every non-fixture file — edited or not — receives a conforms-or-justified disposition. The disposition table is started before edits begin and completed during closeout.

## Non-Goals

- No contract-shape changes (component maps, coverage contracts, section names).
- No frontmatter edits except `description`.
- Kit emission templates untouched — even comment or whitespace insertion becomes emitted bytes; recorded once as considered-and-rejected in the parity notes.
- No wiring of `verify-ecommerce-coverage.ts` into `package.json` or `framework:verify` — deferred gate-registration question for the operator (default: document).
- No Ajv replacement of `design-pick-from-pool/scripts/schema-validator.mjs` — deferred Decision-9 proposal.
- No `.js`/`.mjs` → `.ts` conversion and no CommonJS → ESM conversion — recorded as noted-not-done.
- No forced lib adoption: `verify-markdown-field-coverage.ts` and the coherence verifier do not import the extracted helper module.

## Deliverables

- Polished prose and scripts with a parity note per changed file naming its instrument (runner, direct run, or grep proof).
- A per-file conforms-or-justified disposition table covering every non-fixture file in the six skill roots.
- The frozen-token map with named out-of-leaf consumer paths per token.
- One shared helper module under `design-create-components/scripts/lib/` imported by exactly two verifiers.
- Deferred findings recorded verbatim: ecommerce gate wiring (operator fork), Ajv proposal, module-system unification.
- Index-row updates in `.claude/docs/reference-index.md` only where a skill's purpose line actually changed.

## Risks

- Highest-blast-radius surface: `design-create-components/kit/contracts.md` — parsed by `verify-local-business-coverage.ts` (marker + table) and cited by dev-build-astro. Mitigation: edit it late in Stage B, re-run both coverage runners immediately, grep-diff every frozen sentence.
- Cross-skill contract strings can break dev-build-astro (leaf 09) without failing this leaf's own runners. Mitigation: the freeze map names the consumer file per token; Stage D greps the consumers' quoted strings against the polished text.
- `verify-canonical-section-coherence-fixtures.js:~122` asserts the table-row format of `.claude/docs/canonical-data-sources.md`, owned by leaf 14. If leaf 14 lands mid-implementation and the coherence runner reddens, the failure is external; the Stage A baseline capture makes before/after attribution mechanical.
- Extraction subtlety: byte-diff the two quartet copies first; if not identical, extract only the identical members and record the divergent one as a finding — never silently normalize.
- `skills:scan` shape expectations constrain the duplicate-heading dedup; run the scanner per file immediately after each heading edit.
- Prose dedup near the dispatch block risks the frozen `execution_log_entry` YAML; run freeze-map greps after every SKILL.md edit, not only at closeout.
- The coherence verifier is node-run CommonJS (`#!/usr/bin/env node`, `require()`); its polish must not introduce ESM syntax or bun-only APIs.

## Ordered Execution Structure

Four ordered stages: A (inventory, freeze map, baseline) → C (script polish + extraction) → B (prose polish, small-to-hot) → D (closeout). Scripts run before prose because the script work has fully deterministic instruments, so the parity workflow is proven on mechanical ground first and every later prose edit lands against freshly-green gates.

Inner-loop gate posture: after each edit, run only the focused gate(s) for the touched surface; `framework:verify` is reserved for final or integration-level confidence.

### Stage A — inventory, freeze map, baseline (no edits)

- [x] Per-file classification table for all six skill roots (non-fixture): free prose, contract prose, validator source, emission-adjacent template, deterministic generator, data-schema JSON. The pick-from-pool and bootstrap-image-slots JSON data/schema files are contract material, not prose — classify frozen unless a comment-only defect is found.
- [x] Per-token freeze map with named out-of-leaf consumers: `$schema` ids (`component-map-v1`, `composition-v1`, `template-composition-v1`, `navigation-spec-v1`, `handoff-v1`), the 10 taxonomy slugs, `consumes_shape` values, `markdownFields`/`requiresImage`/`image` vs `images[]`, halt codes (`CANONICAL_VARIANT_UNKNOWN`, `SECTION_SHAPE_UNDECLARED`, `COMPONENT_SHAPE_UNDECLARED`), canonical component names (`comp-section-client-gallery`, `comp-section-service-area-grid`), `county-grouped-cities`, Gate numbers 1–9, the Tailwind CDN pin `https://cdn.tailwindcss.com/3.4.17?plugins=typography`; consumer paths under `dev-build-astro/subroutines/phases/`, `dev-build-astro/libraries/tailwind-integration.md`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and the `canonical-data-sources.md` row-format coupling (flagged for leaf 14's plan).
- [x] Re-anchor inherited line-number citations against live files (mockup `kit/contracts.md:61`, compositions `SKILL.md:270`, coherence verifier `:122`).
- [x] Start the per-file disposition table (completed during Stage D).
- [x] Baseline green with outputs captured verbatim: `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, `bun run skills:scan`, plus direct `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`.

### Stage C — script polish

- [x] Byte-diff the helper quartet between `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts`; extract only identical members.
- [x] Extract to one kebab-case module under `design-create-components/scripts/lib/` (named per the folder's existing convention); import from the local-business and ecommerce verifiers only. `verify-markdown-field-coverage.ts` gets a "no shared duplication — no lib import" disposition.
- [x] Part I pass on the three TS verifiers: naming, dead code, comment accuracy — fixture expected values, thrown halt messages, parser markers, and console pass strings byte-stable (string-literal grep-diff before/after).
- [x] `verify-canonical-section-coherence-fixtures.js`: polish only defects named in the disposition, format/comment level; shebang, CommonJS style, and node compatibility preserved; the `canonical-data-sources.md` row-format assertion string frozen.
- [x] `.mjs` scripts in pick-from-pool and bootstrap-image-slots: touch only where a named Part I defect exists, with a one-line no-conversion justification per touched file; `schema-validator.mjs` logic untouched.
- [x] Per-edit parity: the focused runner (or direct bun run) for the touched verifier green before moving on.

### Stage B — prose polish (small-to-hot order)

Order: `design-pick-from-pool` → `design-bootstrap-image-slots` → `design-create-mockup` libraries → `design-create-design-system` → `design-create-components` → `design-create-compositions` last.

- [x] Per skill: description tune-up (frontmatter otherwise byte-identical), then Part II pass on SKILL.md/subroutines/quickrefs/libraries with all mapped tokens frozen.
- [x] Two stale-reference fact fixes with inline evidence: mockup `kit/contracts.md:61` ("SKILL.md:426-438" in a 188-line file); compositions "Step 2.5" → Step 4.5.
- [x] Dispatch-block dedup per the leaf-05 anchor decision; `execution_log_entry` YAML frozen.
- [x] Duplicate `## Subroutine Execution Contract` heading dedup in compositions and design-system, scanner-verified per file.
- [x] One-term-per-concept pass on the "section" collision in compositions; canonical-section names frozen.
- [x] `design-dna.md` version-header hygiene, grep-gated for parsers of `Version:` / `Last Updated:` first.
- [x] Run `bun run skills:scan` after each skill's SKILL.md/subroutine edits; re-run the coherence runner after every compositions edit; freeze-map greps after every SKILL.md edit.
- [x] Kit emission templates: zero edits; considered-and-rejected justification recorded once.

### Stage D — closeout

- [x] Full gate sweep: three wired runners, `skills:scan`, direct ecommerce run — all green; `framework:verify` for final confidence.
- [x] Consumer-side frozen-token grep-diff against dev-build-astro and hook surfaces — empty diff required.
- [x] Stale-reference verification greps: `rg 'SKILL\.md:[0-9]'`, `rg 'Step 2\.5'`, `rg 'Version:'`, `rg 'Last Updated:'` across the six skill roots.
- [x] Complete the conforms-or-justified disposition table for every non-fixture file.
- [x] Record deferred findings verbatim: ecommerce gate wiring (operator fork, default document), Ajv proposal, module-system unification; record the leaf-14 coupling flag.
- [x] Index-row updates in `reference-index.md` where purposes changed.

## Review Addendum

None yet.

## Regression Checklist

- [x] `bun run test:local-business-coverage` exits 0.
- [x] `bun run test:markdown-field-coverage` exits 0.
- [x] `bun run test:canonical-section-coherence` exits 0 (node runtime).
- [x] `bun run skills:scan` clean.
- [x] Direct `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` exits 0 (recorded as outside the mandatory gate set).
- [x] Frozen-token grep-diff empty, including consumer-side greps (dev-build-astro `subroutines/phases/`, `tailwind-integration.md`, hook scanner).
- [x] Kit emission templates byte-identical (untouched).
- [x] Frontmatter byte-identical except `description` lines.
- [x] Coherence verifier still node/CommonJS: shebang intact, no ESM syntax, no bun-only APIs.
- [x] `execution_log_entry` YAML byte-identical across the four SKILL.mds.

## Rollout Notes

All changes are prose/script polish inside the six skill roots plus one new `scripts/lib/` module; no runtime wiring, no package.json changes, no template bytes change. Failure attribution note: a red coherence runner whose diff touches only `canonical-data-sources.md` is a leaf-14 externality, not a regression of this leaf.

## Done Means

All six design skills conform or carry justifications in a complete disposition table, the three wired runners plus the direct ecommerce verifier run are green, and every design contract string is byte-identical including consumer-side greps.

## Grounding Anchors

- `.claude/docs/quality-standards.md`
- `.claude/docs/reference-index.md`
- `package.json`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`
- `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `.claude/skills/design-create-compositions/libraries/composition-validator.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`
- `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- `.claude/skills/design-pick-from-pool/scripts/schema-validator.mjs`

## Doc/Code Tensions

- The planning brief's script-scope wording says shared-helper extraction "covers all four TS verifiers"; the live tree has three `.ts` verifiers in `design-create-components/scripts/` and the helper quartet exists only in the local-business and ecommerce copies. Resolution: two-consumer extraction; markdown-field and the coherence verifier get no-lib-import dispositions. Both consultants converged on this correction.
- `verify-ecommerce-coverage.ts` exists with full verifier behavior but is not registered in `package.json` or `framework:verify`. Resolution: documented gap, deferred operator fork; direct bun run is its parity instrument.
- `verify-canonical-section-coherence-fixtures.js` asserts the row format of `.claude/docs/canonical-data-sources.md`, owned by leaf 14 — coupling recorded and flagged for leaf 14's plan.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both consultant positions after one full rebuttal round; stale scaffold status replaced; verifier count corrected to three-in-folder/two-consumer extraction; node/CommonJS preservation constraint and focused-gate posture adopted; no user choice outstanding (2026-07-02).
