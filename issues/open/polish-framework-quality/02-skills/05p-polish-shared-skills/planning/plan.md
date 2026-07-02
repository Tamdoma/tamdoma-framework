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
- Decision trigger: operator grill rounds locked all forks (2026-07-01); planning synthesis merged both consultant positions (2026-07-02).

## Observed Symptom

Highest-leverage shared surface; every skill leans on these libraries and subroutines.

Concretely: `_shared/` holds 157 markdown files (~19.2k lines) and 48 code files (~4.5k lines); `_principles/` is 9 flat markdown files (256 lines); `_template/` is 6 files (697 lines). `_shared/libraries/` (markdown-leak-walker, meta-slice, image-slot-coverage, cf-workers-deploy, motion-vocabulary, humanizer-validator, mockup-paragraph-coverage, impeccable-design-contract, secret-env, humanizer-contract, digital-pr-angle-library, and more), `_shared/subroutines/` (connectors, mapping, targeted), `_shared/schemas/` (section-shape-contract.ts), `_principles/` (9 per-category principles files bound in the orchestrator's category table), `_template/` (the meta-create-skill scaffold source).

## Expected Behavior

Identical library behavior and subroutine contracts with cleaner code and prose.

Observable end state: every consuming skill's gates still pass; every library's exported API is name-identical and behavior-identical; subroutine IDs, INDEX contracts, `common-boilerplate.md` anchor IDs, and scanner-matched strings are untouched; `_template` still scaffolds byte-equivalent skill shapes.

## Scope Of The Leaf

.claude/skills/{_shared,_principles,_template}/** excluding _fixtures.

Named surfaces: all code and markdown under the three folders. `.claude/skills/_fixtures/**` is excluded test data.

## Non-Goals

- No library API changes: exported symbols consumed by other skills' scripts (which live in other leaves) keep names and signatures.
- No subroutine ID changes (`<partition>/<name>` is a frozen two-segment contract).
- No principles-content policy changes — `_principles/*.md` are injected methodology; their meaning is frozen, only clarity improves.
- No edits to consuming skills (leaves 06–12).
- No structural change beyond the four named evidence-gated candidates in `## Decision` — no other splits, moves, ESM/CommonJS conversions, export renames, or cross-library abstraction extraction.

## Deliverables

- Five freeze-map artifacts (see Workstream A) recorded in the implementation plan before any edit.
- Polished library code with a parity note per changed file.
- Polished subroutine/principles/template prose to Part II with frozen tokens preserved.
- Deferred-findings ledger (including considered-and-rejected dedups with reasons).
- Index-row updates only where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Parts I–III, reference-index Shared and Principles sections, package.json runners that exercise shared libraries, both planning consultant files with rebuttal addendums (Claude ran an operator-invoked second rebuttal round).

## Findings

- `common-boilerplate.md` is the epicenter of the shared surface: 70+ references across 32 skills to ten heading-derived anchors (36× `#subroutine-execution-contract`, 34× `#dispatch-contract`, plus `#input-validation`, `#no-fill-in-contract`, `#size-check`, `#log-requirements`, `#validation-checklist`, `#halt-protocol`, `#acceptance-criteria`, `#delta-acceptance`). No scanner verifies these anchors; a heading rename breaks consumers silently.
- The machine-parsed freeze surface beyond anchors: `scan-skill-shape.ts` matches the literal `## Subroutines` catalog heading, the two-segment subroutine ID regex, the `handoff.subroutines` string, the `## Migration Status` format with statuses `oversized|in-migration|migrated|intentionally-deferred|exempt`, and `HARD_THRESHOLD = 500`; `section-shape-contract.ts` exports 13 rename-frozen role-name constants; `humanizer-contract/INDEX.md` is simultaneously prose and machine-parsed by `rule-loader.ts` (rule IDs, adapter paths, embedded YAML).
- Shared libraries are exercised indirectly by fixture runners owned by other leaves (markdown-leak via dev-build-astro and dev-create-pitch gates; meta-slice via h1/sitemap/schema gates) — read-only invocation of those runners is this leaf's acceptance instrument.
- `_shared/subroutines/` prose is injected into spawned skills via library-injection — Part II clarity directly improves every consuming skill's instruction quality.
- `_principles/*.md` filenames and category bindings are frozen by the orchestrator's category table.
- `_template/SKILL.md` intentionally carries placeholders, scaffold comments, and common-boilerplate pointers; those are obligations of a scaffold source, not prose defects, so `_template` gets a preservation-first rubric distinct from ordinary files. Template edits do not propagate to already-stamped skills; that drift model is a known property, not a defect to fix here.
- Code health is good (no `any`, narrow catches); the two CommonJS `.js` libraries (`markdown-leak-walker`, `meta-slice`) are the only untyped files, consumed by other leaves' gate runners, so their call signatures are frozen; JS→TS conversion is allowed only under Locked Decision 10 (substantial restructuring anyway).
- Equivalence trap: replacing hand-rolled `readJson` wrappers with `Bun.file().json()` converts sync code to async — restructuring, not a free §11 win.

## Judge Synthesis

Both consultants converged on the core: freeze contracts before editing, polish inside existing module boundaries, parity note per file, targeted validators before the broad gate. Codex contributed the contract-class framing, the enumerated gate list (all ten script names verified live in `package.json`), and the `_template` different-rubric point — all adopted. Claude contributed the anchor-ID inventory for `common-boilerplate.md` (missing from Codex's four freeze artifacts) — adopted as the fifth freeze artifact — and the concrete candidate inventory. The rebuttal rounds closed the remaining forks: structural work is expressed in Codex's "evidence-gated candidate" language but with Claude's completeness condition (a closed, named candidate list so implementation cannot invent new topology changes under a generic parity clause); the `verify-secret-env-index.ts` split is reclassified as in-library (its evidence bar is the library's own runner, not a consumer-path audit); the `_template` inline-dispatch trim moved from operator fork to evidence-gated candidate per Codex's preservation-rule argument; and the `patterns/index.md` tension resolves by deferral because both of its fix branches (relaxing the stated requirement or adding tests as a requirement) are policy changes this leaf's Non-Goals exclude — it is recorded in the deferred-findings ledger for operator disposition at series closeout, not silently dropped.

## Decision

Behavior-preserving polish in four workstreams, with structural change confined to a closed candidate list.

Five freeze artifacts precede any edit:

1. Export/import map for `_shared/libraries/**` and `_shared/schemas/**` with consumers under `.claude/skills`, `.claude/hooks`, `.claude/workflow`.
2. Subroutine ID map (two-segment kebab-case, dispatch-table references).
3. Template placeholder/scaffold inventory (placeholders, frontmatter keys, example paths, scaffold comments, scanner-sensitive fields).
4. Scanner-matched string list from `scan-skill-shape.ts` and `scan-section-shape-alignment.ts`, plus the 13 `section-shape-contract.ts` exports and the humanizer-contract machine-parsed blocks.
5. Anchor-ID inventory for `common-boilerplate.md` with per-anchor reference counts, grep-verified before and after every edit to that file.

Evidence-gated structural candidates — this list is closed; anything not on it is out of scope:

- OAuth token-refresh extraction from the three connector subroutines (`gsc-api.md`, `ga4-admin-api.md`, `gtm-api.md`) — gated on verifying the library-injection mechanism resolves the extracted reference from each connector, with halt token and step semantics byte-stable.
- `digital-pr-angle-library.md` per-topic split following the impeccable-design-contract pattern (`git mv`-derived) — gated on proving no consuming skill references the monolithic path.
- Frontmatter normalization of the two outlier subroutine files to the 16-sibling shape, plus the `gsc-api-cookbook.md` type correction — mechanical consistency, gated on `skills:scan` green.
- `verify-secret-env-index.ts` self-test split (in-library; no exports move) — gated on `validators:verify-secret-env-index` green.
- `_template` inline-dispatch-summary trim to a pure pointer at `common-boilerplate.md#dispatch-contract` — gated on `meta-create-skill`'s generated output remaining structurally byte-equivalent.

Considered and rejected: unifying the two structurally identical `skip-marker.ts` files (humanizer-validator, mockup-paragraph-coverage) — cross-library consolidation would couple two independent gates; record in the deferred-findings ledger with this reason.

Execution order: freeze maps and green baselines first; then code per library with its consuming runner as the acceptance instrument after each (secret-env, image-slot-coverage, mockup-paragraph-coverage, humanizer-validator, then the two `.js` libraries format/comment-only unless a Locked-Decision-10 restructuring case is made); then prose by blast radius (`_principles/` → `_shared/subroutines/` → library docs and INDEX files respecting machine-parsed blocks → `common-boilerplate.md` as its own checkpointed step with anchor verification → `_template/` last under the leaf-06 consistency rule).

## Detailed Checklist

Workstream A — freeze maps and baselines:
- [ ] Build freeze artifacts 1–5 above and record them verbatim in `implementation/plan.md`.
- [ ] Baseline green: all ten targeted gates below plus every fixture runner that exercises a shared library.

Workstream B — code polish (per library, in the decided order):
- [ ] Part I pass (types, functions, errors, immutability, §11 free wins — libraries are warm paths inside gates; measure only where a gate's runtime visibly improves per Locked Decision 6).
- [ ] Avoid the sync/async equivalence trap (`readJson` → `Bun.file().json()` is restructuring, not polish).
- [ ] `.js` libraries: format/comment-only unless a restructuring case is approved in the implementation plan; exported call signatures frozen either way.
- [ ] `verify-secret-env-index.ts` self-test split executed under its gate.
- [ ] Parity note per changed file naming the exported API, consumer runner, and why observable behavior is unchanged.

Workstream C — prose polish (in blast-radius order):
- [ ] `_principles/` clarity pass; meaning frozen; filenames and category bindings untouched; add the `principles-meta.md` cross-reference to the scanner's 500-line ceiling (discoverability only, neither bound changes).
- [ ] Subroutine prose Part II pass (imperative voice, condition-before-instruction, one term per concept — "subroutine" is the term; deletion-test trims with evidence); IDs and injected/halt tokens frozen; frontmatter normalization candidate executed here.
- [ ] OAuth-refresh extraction candidate executed here if its injection-mechanism gate passes.
- [ ] Library docs and INDEX files; humanizer-contract machine-parsed blocks byte-frozen, prose edits minimal and evidence-noted.
- [ ] `digital-pr-angle-library.md` split candidate executed here if its consumer-path gate passes.
- [ ] `common-boilerplate.md` as its own checkpointed step: anchor inventory grep-verified pre/post; bold-as-heading promotion to `###` only if existing anchor slugs are proven heading-derived and unchanged, else keep bolds and log the hygiene item.
- [ ] `_template/` last, under the preservation-first rubric: placeholders, scaffold comments, and scanner-sensitive fields inventoried in artifact 3 stay; inline-dispatch trim candidate executed only if the `meta-create-skill` byte-equivalence gate passes.
- [ ] For each prose file changed, record the Part II rule applied and the frozen tokens preserved.

Workstream D — verification and preservation:
- [ ] Run targeted gates as their surfaces are touched: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`.
- [ ] Run `framework:verify` when the leaf is complete.
- [ ] Diff audit: exported names, subroutine IDs, INDEX contracts, anchor IDs, injected-token strings, HALT codes, template placeholders, fixture expected values, and package script names byte-identical (frozen-map grep-diffs empty).
- [ ] Deferred-findings ledger written: skip-marker rejected dedup, `patterns/index.md` policy fork (deferred to operator at series closeout), template-vs-population drift model noted as known property.
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green; parity note per changed file; consumers unaffected.

Checkable: the ten targeted gates plus `framework:verify` exit 0; frozen-map grep-diffs (all five artifacts) empty; parity notes complete; every executed structural candidate has its recorded evidence gate satisfied; deferred-findings ledger present.

## Constraints And Exclusions

Subroutine IDs, library INDEX contracts, `common-boilerplate.md` anchor IDs, and scanner-matched strings frozen; cross-leaf exported symbols keep names; structural change limited to the closed candidate list in `## Decision`.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity wins), 6 (warm paths — measure only where a gate's runtime visibly improves), 7, 8, 9, 10, 16, 20 (see seed).

## Done Means

The shared surface conforms to Parts I–II or carries justifications, all gates and consuming runners are green, every structural candidate either landed with its evidence gate satisfied or is recorded as deferred/rejected, and no consumer can observe any difference.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `package.json`
- `.claude/skills/_shared/common-boilerplate.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/subroutines/README.md`
- `.claude/skills/_template/SKILL.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `patterns/index.md` claims "Tested — include inline test cases or test file" while zero of the four pattern files carry tests. Both fix branches are policy changes excluded by this leaf's Non-Goals; deferred to the operator via the deferred-findings ledger at series closeout, not silently dropped.
- `principles-meta.md`'s "under 80 lines you're missing detail" floor coexists undiscoverably with the scanner's 500-line ceiling; resolved in-scope by a cross-reference (neither bound changes).

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis merged both independent positions, both rebuttal addendums, and Claude's operator-invoked second rebuttal round into this brief (2026-07-02).
