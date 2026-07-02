# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/`

## User Intent Snapshot

Polish design-* skills (~13.4k lines).

- Requested change: bring all `design-*` (6 skills) folders up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical component/mockup/composition contracts with cleaner material.
- Why this matters now: the design pipeline (design-system → mockup → components → compositions) carries several verification gates and coverage contracts that every website build depends on.
- Constraints and exclusions: seed Operator-Locked Decisions bind; component contracts and coverage-contract strings frozen.
- Decision trigger: operator grill rounds locked all forks; kit-template fork settled in the Phase-02 round (2026-07-01).

## Observed Symptom

Design pipeline skills with duplicated validation prose and mixed-language verify scripts.

Concretely: `design-create-design-system` (with the operator-tooling typography exception), `design-create-mockup`, `design-create-components` (markdownFields coverage + local-business/ecommerce coverage verifiers), `design-create-compositions` (canonical-section-coherence fixtures), `design-bootstrap-image-slots`, `design-pick-from-pool`.

## Expected Behavior

Identical component/mockup/composition contracts with cleaner material.

Observable end state: `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence` green; kit contracts (`image` vs `images[]`, `requiresImage`, `markdownFields`) verbatim; the Local-Business Coverage Contract rule intact.

## Scope Of The Leaf

.claude/skills/design-*/** excluding fixtures.

Named surfaces: the 6 skill folders including kit/, libraries/canonical-sections/, scripts/. Fixture corpora under kit/fixtures/ and test/ excluded. Script scope covers all four TS verifiers under `design-create-components/scripts/` — the three package-wired runners plus `verify-ecommerce-coverage.ts` — and the `.js`/`.mjs` scripts in compositions, bootstrap-image-slots, and pick-from-pool for format-and-comment-level polish only.

## Non-Goals

- No contract-shape changes (component maps, coverage contracts, section names).
- No frontmatter edits except `description`.
- Kit emission templates: untouched — both consultants independently rejected any template edit; even comment or whitespace insertion becomes emitted bytes, so the Decision-12 byte-identical proof burden buys nothing for cosmetic gain. Recorded as considered-and-rejected.
- No wiring of `verify-ecommerce-coverage.ts` into `package.json` or `framework:verify` — that adds a new blocking failure surface; deferred as a gate-registration question for the operator.
- No Ajv replacement of `design-pick-from-pool/scripts/schema-validator.mjs` — runtime-behavioral (parser ownership, error-message surfaces); recorded as a deferred Decision-9 proposal.
- No `.js`/`.mjs` → `.ts` conversion — nothing in this leaf needs the substantial restructuring Decision 10 gates on; recorded as noted-not-done.

## Deliverables

- Polished prose and scripts with parity notes per changed file; a per-file conforms-or-justified disposition covering every non-fixture file in the six skill roots; the frozen-token map with named cross-leaf consumers; deferred findings (ecommerce gate wiring, Ajv adoption, module-system unification); index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Skills rows for design, package.json design runners, both consultant positions with one full rebuttal round plus an operator-requested second-round Claude response.

## Findings

- `design-create-components/kit/contracts.md` is cited by dev-build-astro's verifier as a shared contract — its contract sentences are frozen tokens; surrounding explanation is polishable. It carries the parsed Local-Business Coverage Contract marker and table, component IDs, halt strings, `markdownFields`, `requiresImage`, `image` vs `images[]`, `consumes_shape`, and `component-map-v1` rules.
- Coverage verifiers (`verify-local-business-coverage.ts`, `verify-markdown-field-coverage.ts`, `verify-canonical-section-coherence-fixtures.js`) are the leaf's wired parity instruments. `verify-ecommerce-coverage.ts` is a fourth verifier in the same folder, confirmed absent from `package.json`; it shares ~44 byte-identical helper lines (`splitMarkdownRow`, `assertArrayEquals`, `uniqueInOrder`, `readJson`) with the local-business verifier.
- Cross-leaf frozen tokens are read by other leaves' surfaces: `$schema` identifiers (`component-map-v1`, `composition-v1`, `template-composition-v1`, `navigation-spec-v1`, `handoff-v1`); the 10 taxonomy category slugs; `consumes_shape` values quoted from `_shared/schemas/section-shape-contract.ts` (leaf 05 owns that file); `markdownFields` semantics consumed by `dev-build-astro/subroutines/phases/component-build.md`; halt codes `CANONICAL_VARIANT_UNKNOWN`, `SECTION_SHAPE_UNDECLARED`, `COMPONENT_SHAPE_UNDECLARED` shared verbatim with `dev-build-astro/subroutines/phases/content-extraction.md`; canonical component names `comp-section-client-gallery`/`comp-section-service-area-grid` (×3 each incl. the coherence verifier); the `county-grouped-cities` projection string (×4); composition-validator Gate numbers cited by number from `dev-build-astro/subroutines/phases/media-asset-integration.md` (Gate 3 path-safety) — renumbering forbidden; the Tailwind CDN pin `https://cdn.tailwindcss.com/3.4.17?plugins=typography` frozen in lockstep with `dev-build-astro/libraries/tailwind-integration.md`. The hook-side scanner `.claude/hooks/scripts/scan-section-shape-alignment.ts` is an additional consumer beyond skill prose.
- Cross-leaf tripwire: `verify-canonical-section-coherence-fixtures.js:122` asserts the table-row format of `.claude/docs/canonical-data-sources.md`, which leaf 14 (framework docs) owns. If leaf 14 lands first and the coherence runner reddens, the cause is external; this diagnosis path is recorded to avoid misattribution, and the coupling must be propagated into leaf 14's plan.
- Prose defects with evidence: the dispatch block plus `execution_log_entry` YAML is byte-identical across four SKILL.mds (compositions, components, design-system, mockup) — the YAML is frozen-token material (Decision 11), only surrounding prose dedups, following the leaf-05 anchor decision (pointerize only if the anchor exists and other skills already use the pointer form); `design-create-compositions` and `design-create-design-system` each carry the `## Subroutine Execution Contract` heading twice (within-file dedup, scanner-verified against `scan-skill-shape.ts` expectations); "section" means three things in the compositions skill (composition JSON entry, IA section, canonical section) — one-term-per-concept pass with canonical names frozen; two stale references are fact-fixable (mockup `kit/contracts.md:61` cites "SKILL.md:426-438" in a 188-line file; compositions `SKILL.md:270` says "Step 2.5" where the check lives in Step 4.5); `design-dna.md:4` embeds "Version: 2.1 / Last Updated: January 2026" — expiring-words hygiene, grep-gated before dropping.
- Path correction settled in the rebuttal round: dev-build-astro consumer files live under `subroutines/phases/`, not `phases/` — verified by live folder listing; all consumer greps use the `subroutines/phases/` paths, and inherited line-number claims are re-anchored during Workstream A.

## Recommended Direction

Part II for prose, Part I for scripts; kit emission templates untouched.

Per skill: description tune-up, Part II pass on SKILL.md/subroutines with contract strings frozen, Part I pass on verifiers with runners as parity check, and dedup of duplicated validation prose only with verbatim evidence. Selective editing (touch only files with visible wording defects) is the effort allocation, backed by a per-file conforms-or-justified disposition so the leaf's Done Means stays honest.

## Decision Framing

All planning forks are resolved; inherited operator-locked decisions were not re-opened.

1. Emission-adjacent templates: both consultants independently converged on leave-untouched with recorded justification. Settled.
2. Script polish scope: settled as all four TS verifiers including the shared-helper extraction (see Decision below).
3. `.js` verifier conversion: no candidate earns restructuring; format-and-comment only. Settled.

## Decision

- **Freeze map (Claude's granularity adopted, Codex concurring in rebuttal):** Workstream A produces a per-token map naming the out-of-leaf consumer file for every cross-leaf token — dev-build-astro `subroutines/phases/` files, `tailwind-integration.md`, the hook scanner, and the canonical-data-sources row format — not token categories alone. Category-level freezing cannot catch gate renumbering or lockstep pins.
- **Script scope (merged):** shared-helper extraction to `design-create-components/scripts/lib/` proceeds in this leaf, covering all four TS verifiers. Parity protocol per Codex's condition: the three wired runners must stay green, and `verify-ecommerce-coverage.ts` is executed directly with `bun` as an extra parity command, explicitly recorded as outside the brief's mandatory gate set. Rationale: the duplication is the leaf's clearest Decision-8 target, confined to one skill folder, and every verification instrument already exists; deferral would spend a future issue on work fully verifiable today, or worse, extraction-for-two would create new divergence with the ecommerce copy.
- **Selective prose editing with a justification floor (merged):** edit only visibly defective files, but every skipped non-fixture file receives an explicit conforms-or-justified disposition in the parity notes.
- **Sequencing (Claude's, unopposed):** small-to-hot — pick-from-pool and bootstrap-image-slots first, then mockup libraries (design-dna), then design-system and components SKILL bodies, compositions last (composition-validator.md carries the shared halt codes and numbered gates; every edit there re-runs the coherence verifier).
- **Deferred, jointly agreed:** ecommerce gate wiring (operator fork, default document-and-defer), Ajv replacement of schema-validator.mjs (deferred Decision-9 proposal), module-system unification (noted-not-done).

## Detailed Checklist

Workstream A — inventory and freeze map:
- [ ] Enumerate the 6 skills with per-file classification: free prose, contract prose, validator source, emission-adjacent template, deterministic generator.
- [ ] Build the frozen-token map with named cross-leaf consumers per token: `$schema` ids, taxonomy slugs, `consumes_shape` values, `markdownFields`/`requiresImage`/`image` vs `images[]`, halt codes, canonical component names, `county-grouped-cities`, Gate numbers 1–9, the Tailwind CDN pin; consumer paths under `dev-build-astro/subroutines/phases/`, `dev-build-astro/libraries/tailwind-integration.md`, and `.claude/hooks/scripts/scan-section-shape-alignment.ts`.
- [ ] Re-anchor inherited line-number citations against live files.
- [ ] Record the canonical-data-sources.md row-format coupling and flag it for propagation into leaf 14's plan.
- [ ] Baseline green: `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, `bun run skills:scan`, plus one direct `bun` run of `verify-ecommerce-coverage.ts`.

Workstream B — prose polish (small-to-hot order):
- [ ] Descriptions tuned per skill; frontmatter otherwise untouched.
- [ ] Part II pass on SKILL.md/subroutines/quickrefs/libraries with contract sentences, section names, halt codes, and Gate numbers frozen.
- [ ] One-term-per-concept pass on the "section" collision in compositions; canonical-section names frozen.
- [ ] Two stale-reference fact fixes shipped inline with evidence lines (mockup contracts.md:61; compositions Step 2.5 → Step 4.5).
- [ ] Dispatch-block dedup per the leaf-05 anchor decision; `execution_log_entry` YAML treated as frozen.
- [ ] Duplicate `## Subroutine Execution Contract` heading dedup in compositions and design-system, scanner-verified per file.
- [ ] `design-dna.md` version-header hygiene, grep-gated for parsers first.
- [ ] Every skipped file gets a conforms-or-justified disposition.

Workstream C — script polish:
- [ ] Extract the ~44 shared helper lines to `design-create-components/scripts/lib/`; all four TS verifiers consume it.
- [ ] Part I pass on the four TS verifiers; fixture expected values, thrown halt messages, parser markers, and console pass strings stable.
- [ ] `.js`/`.mjs` scripts: format-and-comment only, with no-conversion justifications.
- [ ] Emission templates untouched; considered-and-rejected justification recorded.

Workstream D — verification and preservation:
- [ ] Three wired runners plus `skills:scan` green; direct ecommerce verifier run green and recorded as outside the mandatory gate set.
- [ ] Frozen-token grep-diff empty, including consumer-side greps against dev-build-astro and hook surfaces.
- [ ] Parity note per changed file naming its instrument (runner, direct run, grep proof).
- [ ] Deferred findings recorded: ecommerce gate wiring (operator fork, default document), Ajv proposal, module-system unification.
- [ ] Index-row updates where skill purposes changed.

## Acceptance Criteria

All gates green including design fixture runners; parity note per changed file.

Checkable: three wired runners exit 0; direct `verify-ecommerce-coverage.ts` run exits 0; contract-string diff empty including consumer-side greps; emission templates byte-identical (untouched); per-file conforms-or-justified dispositions complete.

## Constraints And Exclusions

Component contracts, coverage-contract strings, canonical-section names, halt codes, Gate numbers, `$schema` identifiers, taxonomy slugs, the Tailwind CDN pin, and the `execution_log_entry` YAML frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 10, 12 (output-parity for templates), 16, 19, 20 (see seed).

## Done Means

All 6 design skills conform or carry justifications, the three wired runners plus the direct ecommerce verifier run are green, and every design contract is byte-identical.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`
- `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `.claude/skills/design-create-compositions/libraries/composition-validator.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`
- `.claude/hooks/scripts/scan-section-shape-alignment.ts`
- `.claude/skills/design-pick-from-pool/scripts/schema-validator.mjs`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `verify-ecommerce-coverage.ts` exists with full verifier behavior but is not registered in `package.json` or `framework:verify`; the skill prose implies gate coverage CI does not run. Resolution: documented gap, deferred gate-registration question for the operator; not wired in this leaf.
- Consultant citations initially used `dev-build-astro/phases/...`; the live tree has `subroutines/phases/...` — resolved to the live paths after folder listing during the rebuttal round.
- `verify-canonical-section-coherence-fixtures.js` asserts the row format of `.claude/docs/canonical-data-sources.md`, a file owned by leaf 14 — coupling recorded here and flagged for leaf 14's plan.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis: merged both consultant positions after one full rebuttal round plus an operator-requested second-round Claude response; all forks resolved, no user choice outstanding (2026-07-02).
