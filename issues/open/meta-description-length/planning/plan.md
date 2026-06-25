# Planning Brief — meta-description-length

Seed: `issues/open/P-draft-meta-description-length.md`

## User Intent Snapshot

- **Requested change:** Add a deterministic, blocking meta-description-length check to `test-content-quality` so a description >160 chars fails before the content phase completes.
- **Outcome sought:** An over-length meta description is caught at the content gate, not by a post-build SEO crawl.
- **Why this matters now:** After a content-writing phase reset, 10 of 26 service-page descriptions drifted from planning-approved (≤157) to 161–193 chars and shipped to production undetected.
- **Constraints and exclusions:** Framework-only. No changes to `test-audit-technical-seo` or `dev-build-astro`. Title-tag length out of scope. The verbatim-preservation contract note is deferred to a separate issue.
- **Decision trigger:** Operator-confirmed during grill — drift originates in `write-content` prep re-extraction; the gate lives in `test-content-quality` reading the unit-spec input; ceiling is a hard >160 fail.

## Scope

Add a deterministic `meta-description-length` check to `test-content-quality` that reads `inputs.seo.description` from the matched unit spec for each deliverable and emits a blocking violation when the description exceeds 160 characters. To make the value reachable, `unit_specs_path` becomes a required input to the content-quality run, and the three website blueprints' `content-quality-check` phase is wired to pass it.

The chosen gate is a downstream backstop: drift is born in prep (`extract-unit-specs` re-extracting `inputs.seo.description`), and `test-content-quality` validates that same unit-spec output, so it catches the over-length value before the content phase can complete and before the description flows into the build.

## Non-Goals

- No change to `test-audit-technical-seo` planning or validation modes.
- No change to `dev-build-astro`. Confirmed consistent: drift enters in prep, and the gate reads prep's unit-spec output, so the build never needs to own enforcement.
- No fix at the prep source itself this issue — enforcement is the downstream validation, not a prep-side rewrite guard.
- No title-tag length enforcement.
- The `write-content/kit/contracts.md` verbatim-preservation note is deferred to a separate issue.
- No consumer-project file or content changes.
- No new test harness — extend the existing `test/run-fixtures.ts` surface, not a parallel runner.

## Deliverables

- A new `meta-description-core.ts` in `test-content-quality/scripts/` exporting `validateMetaDescription(...): Violation[]`, composed into the per-file **violations** spread of `content-quality-core.ts` (blocking; not the advisory collection), with `meta-description-length` added to `checked_rules`.
- Unit-spec parser extension on the shared `UnitSpec` / `UnitSpecCandidate` model in `content-depth-core.ts` to capture `inputs.seo.description` (today the spec index parses only `target_word_count`), parsed once at the `readUnitSpec` boundary.
- A shared matched-spec resolver in `content-depth-core.ts` (exporting `normalizeRelpath` for reuse) that returns the matched spec or a specific coverage halt — used in halt-mode by the new rule only, never wired into `content-depth`'s tolerant page-type fallback.
- `unit_specs_path` promoted from optional to required for the content-quality run, with a `MISSING_INPUT` halt raised in `readHandoff` (the existing validation boundary), removing the lazy `… ? … : new Map()` run-site fallback.
- The three website blueprints' `content-quality-check` phase wired to supply `unit_specs_path`.
- Four fixture cases on `test/run-fixtures.ts`: over-limit (161+) fail, ≤160 pass, missing `unit_specs_path` halt, missing-spec-match halt — plus a boundary fixture at exactly 160/161.
- Doc updates: `test-content-quality/SKILL.md` validation checklist, `subroutines/validation/run-content-quality.md`, `.claude/docs/validation.md`, and `.claude/docs/reference-index.md` for the new rule and the now-required input.

## Inputs Reviewed

- Seed report `issues/open/P-draft-meta-description-length.md`.
- `test-content-quality` SKILL.md + `scripts/content-quality-core.ts`, `render-ready-core.ts`, `content-depth-core.ts`, `proper-noun-core.ts`; `subroutines/validation/run-content-quality.md`; `test/run-fixtures.ts`.
- `write-content/kit/contracts.md`, `kit/templates.md`, `subroutines/units/service-page.md`, `subroutines/prep/extract-unit-specs.md`.
- `dev-build-astro/kit/pattern-page-data.template.json`, `subroutines/phases/content-extraction.md`, `subroutines/phases/page-assembly.md`.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (`Violation` / `ValidatorHalt` shape).
- `.claude/workspaces/website/blueprints/local-business-website.md` (`content-quality-check` phase), `.claude/workflow/patterns.md`, `.claude/docs/validation.md`.
- `package.json` (`test:content-quality`, chained in `framework:verify`).

## Findings

These grounded facts shaped the design and were confirmed against the operator during the grill and against the live validator during both consultant passes:

1. **`test-content-quality` validates write-content markdown deliverables**, walking `*.md` under `.spec/workspaces/<ws>/deliverables/writing/pages/<project>/` and composing violations from humanizer/paragraph, render-ready, and proper-noun checks (`content-quality-core.ts` `runContentQuality`).
2. **The markdown deliverables contain NO `meta.description` field.** Frontmatter is `created, skill, status, business, page_type, slug, route, target_location, target_word_count` only (`write-content/kit/templates.md`, `kit/contracts.md` §Unit Artifact Contract). The writer never emits the description.
3. **The meta description exists as `inputs.seo.description` in the unit spec** — an input to write-content, sourced from `meta-mapping.md` during `prep/extract-unit-specs`. **Operator-confirmed: the drift entered here during the reset (prep re-extraction).** The writer contract marks `inputs.seo` `# Required: from meta-mapping.md` with `description: string` non-optional (`write-content/kit/contracts.md` lines 70–74).
4. **The `meta.description` JSON lives in `src/data/*.json`, produced by `dev-build-astro`** (downstream of the content gate). It derives from the same planning description, so blocking the over-length value at the content gate prevents it reaching the build.
5. **`test-content-quality` can only see the description via `unit_specs_path` (optional today), and its spec index parses only `inputs.target_word_count`** (`content-depth-core.ts` `UnitSpec`). The check therefore requires both a parser extension and promoting `unit_specs_path` to required.
6. **The website blueprints' `content-quality-check` phase does not explicitly pass `unit_specs_path`** (`local-business-website.md` lines 54–59); it is resolved as optional by the handoff layer. Making it required means wiring it into those phases.
7. **`test-content-quality` separates blocking violations from non-blocking advisories.** `validateContentDepth` returns `Advisory[]`, collected separately; run `status = violations.length === 0 ? 'pass' : 'fail'` excludes advisories (`content-quality-core.ts`, `content-depth-core.ts`). The new rule must therefore emit a blocking `Violation`, not extend the advisory `content-depth` path.
8. **Today nothing halts on a missing spec match.** The optional `unit_specs_path` resolves to an empty `Map`, and `content-depth` falls back to a page-type constant floor. Promoting missing-spec to a halt is a deliberate, strictly-new behavioral change that the grill locked in as mandatory coverage.

## Judge Synthesis

Both consultants ran the standard sequence (independent position → rebuttal → an operator-requested deeper rebuttal-of-rebuttal round) and **fully converged**. Weighed through all six planning lenses against the live validator, the merged direction is:

- **Host fit / DRY:** one new `meta-description-core.ts` module following the host's one-`*-core.ts`-per-check convention (`render-ready-core.ts`, `proper-noun-core.ts`, `content-depth-core.ts`), composed into the orchestrator's per-file `violations` spread. The spec value is parsed **once** on the shared `UnitSpec` model in `content-depth-core.ts`; the matched-spec resolver is a shared pure helper exporting `normalizeRelpath`, used in halt-mode only by the new rule.
- **Systems / Intent:** `unit_specs_path` becomes required at the `readHandoff` boundary with a `MISSING_INPUT` halt, replacing the success-shaped empty-`Map` fallback; mandatory spec coverage halts on an unmatched deliverable. These are the deliberate invariant changes the grill settled, and they must land together with the blueprint wiring and fixture updates so the runner is enforceable *and* reachable in normal workflows.
- **QA / Scale:** the description is counted by code points (`[...description].length`), not UTF-16 `.length`, so a surrogate pair cannot trip a false fail; a boundary fixture at exactly 160/161 plus a documented counting contract locks it. `Violation.line` is `0` with the actual count, `unit_id`, and `output_relpath` in `evidence`, because the offending value lives in the spec, not a markdown body line.
- **Security / Boundary discipline:** `inputs.seo.description` is parsed as a **required string** under `inputs.seo` — the writer contract guarantees it, so no downstream nullable/skip branch is added for a state the boundary forbids. `content-depth`'s deliberately tolerant page-type fallback is left untouched; only the new validator runs in strict halt-mode.

### Settled decisions (no remaining planning forks)

| Decision point | Merged resolution |
|---|---|
| Enforcement target | `test-content-quality`, reading `inputs.seo.description` from the matched unit spec |
| Validator placement | New `meta-description-core.ts` module, composed into the per-file blocking `violations` spread (both sides; inline-in-orchestrator rejected) |
| Spec parsing | Required string under `inputs.seo`, parsed once on the shared `UnitSpec` model at `readUnitSpec` |
| `unit_specs_path` | Required; `MISSING_INPUT` halt in `readHandoff`; run-site empty-`Map` fallback removed |
| Missing spec match | Mandatory-coverage halt with a specific unmatched-`output_relpath` error |
| Ceiling | Hard fail at >160, no floor |
| Counting | Code points (`[...description].length`), locked by a 160/161 boundary fixture + documented contract |
| `Violation.line` | `0`, with count + `unit_id` + `output_relpath` in `evidence` |
| Test surface | Extend `test/run-fixtures.ts` (4 cases); no parallel harness |
| `dev-build-astro` | Untouched |

### One open implementation-planning item (not a planning fork)

**Scope the required-`inputs.seo.description` assertion to SEO-indexable specs, or prove universal indexability first.** The required-string parse is correct for SEO-indexable page units. The narrow risk: if any unit type that reaches `runContentQuality` legitimately ships without an `inputs.seo` block (e.g. `legal-page`, `commerce-functional`), an unconditional required-string guard in `readUnitSpec` would convert a currently-valid spec into an `INVALID_UNIT_SPECS` halt the moment specs are wired in. Both consultants agree on direction and on *not* adding a silent skip path. The resolution carried into implementation planning:

1. Verify once whether every deliverable reaching the content-quality gate is SEO-indexable (i.e. its prep emits `inputs.seo.description`).
2. If yes — apply the required-string guard at the `readUnitSpec` boundary unconditionally.
3. If no — this is a doc/code tension against the writer unit-spec contract; either correct upstream spec generation or name an explicit non-indexable exemption and scope the required-string assertion to SEO-indexable specs in the validator's matched-spec resolver (keeping `readUnitSpec` a pure boundary parser and `content-depth`'s tolerant consumption untouched). It is **not** resolved by silently passing a matched spec that violates the required-`inputs.seo.description` contract.

This decides nothing about the planning direction; it is a pre-ship verification + scoping instruction for the implementation phase.

## Decision

Implement the merged direction above. Planning is converged with zero live forks and no user choice required; the only carried-forward item is the SEO-indexable scoping/verification instruction, which is an implementation-planning concern, not a planning decision. **Awaiting operator approval to begin implementation planning (I-draft).**

## Detailed Checklist

- [ ] **Spec parser (shared model)** — add `seo?: { description?: string }` to `UnitSpec.inputs` and `UnitSpecCandidate.inputs` in `content-depth-core.ts`; type-validate at the `readUnitSpec` boundary (required string under `inputs.seo` for SEO-indexable specs — see the open implementation-planning item), mirroring the existing `target_word_count` guard. No change to `buildSpecIndex` keying.
- [ ] **Export `normalizeRelpath`** from `content-depth-core.ts` for reuse by the new validator (DRY; avoid a third relpath normalizer).
- [ ] **Shared matched-spec resolver** — a pure helper in `content-depth-core.ts` returning the matched spec or a specific coverage halt; used in halt-mode by the new rule only, **not** wired into `content-depth`'s `resolveDepthFloor` tolerant fallback.
- [ ] **New `meta-description-core.ts`** — `validateMetaDescription(filePath, contentRoot, specIndex): Violation[]`; resolve matched spec by normalized `output_relpath`; emit a blocking `Violation` when `[...description].length > 160`; `line: 0`, evidence = count + `unit_id` + `output_relpath`.
- [ ] **Compose + register** — add the new validator to the per-file `violations` spread; add `'meta-description-length'` to `checked_rules` in `content-quality-core.ts`.
- [ ] **Required input** — throw `ValidatorHalt('MISSING_INPUT', 'unit_specs_path')` in `readHandoff`; remove the `? … : new Map()` optional path at the run site.
- [ ] **Mandatory coverage** — halt with a specific unmatched-`output_relpath` error when a deliverable has no matched spec; verify (Risk: strictly-new behavior) that prep emits a spec for every deliverable before this halt ships.
- [ ] **SEO-indexable scoping** — resolve the open implementation-planning item: confirm universal indexability or scope the required-string assertion to SEO-indexable specs in the resolver; record the outcome as a doc/code tension if specs diverge from the contract.
- [ ] **Blueprints** — wire `unit_specs_path` into the `content-quality-check` phase of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and their phase-contract prose.
- [ ] **Fixtures** — on `test/run-fixtures.ts`: 161+ fail, ≤160 pass, missing `unit_specs_path` halt, missing-spec-match halt, plus a boundary fixture at exactly 160/161; document the counting contract.
- [ ] **Docs** — `test-content-quality/SKILL.md` validation checklist, `subroutines/validation/run-content-quality.md`, `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.
- [ ] **Regression** — humanizer/render-ready/proper-noun/content-depth unchanged; advisory-vs-violation split preserved; descriptions in 150–160 still pass; `bun run test:content-quality` and `bun run hooks:typecheck` clean.

## Acceptance Criteria

- [ ] A unit spec whose `inputs.seo.description` exceeds 160 chars (by code-point count) triggers a blocking `meta-description-length` violation before the content phase completes.
- [ ] Enforcement is deterministic and needs no post-build crawl.
- [ ] Planning-approved descriptions within 150–160 still pass; under-150 also passes (no floor); a description at exactly 160 passes and 161 fails (boundary fixture).
- [ ] The check covers every page unit type that receives `inputs.seo.description`; the new rule emits a blocking `Violation`, never an advisory.
- [ ] A content-quality run without `unit_specs_path` halts with `MISSING_INPUT`; the three website blueprints supply it.
- [ ] A deliverable with no matching unit spec halts with a specific coverage error rather than passing silently.
- [ ] `content-depth` advisory behavior and its tolerant missing-spec fallback are unchanged; the counting contract is recorded in tests and docs.

## Done Means

`test-content-quality` deterministically blocks an over-length meta description by reading `inputs.seo.description` (required string) from the required unit-spec index via a new blocking `meta-description-core.ts` validator, with code-point counting, a 160/161 boundary fixture and fail/pass/missing-input/missing-spec fixtures, mandatory spec coverage, the three website blueprints wired to supply specs, content-depth's advisory path untouched, and docs updated.

## Grounding Anchors

- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`
- `.claude/skills/test-content-quality/test/run-fixtures.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/kit/templates.md`
- `.claude/skills/write-content/subroutines/units/service-page.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workflow/patterns.md`
- `.claude/docs/validation.md`

## Doc/Code Tensions

- **Seed vs. live surface (resolved):** The seed claimed `write-content` "writes the `meta.description` field in page data files" and that `test-content-quality` should "read `meta.description` from each page data file." Live surfaces show the writer emits no description; `meta.description` is materialized later by `dev-build-astro`. Resolved with the operator: the over-length value originates in prep's `inputs.seo.description`, and the gate reads that unit-spec value — so enforcement stays at the content boundary without touching `dev-build-astro`, and the seed's `dev-build-astro` exclusion is consistent rather than contradictory.
- **`unit_specs_path` optionality (action item):** `test-content-quality` treats `unit_specs_path` as optional and its spec index parses only `target_word_count`. This issue promotes the path to required and extends the parser; the three website blueprints must be wired to supply it. (`content-quality-core.ts`, `content-depth-core.ts`, `local-business-website.md`)
- **Required `inputs.seo.description` vs. non-indexable units (verify at implementation):** the writer contract marks `inputs.seo.description` a required string (`contracts.md` lines 70–74), but `legal-page` / `commerce-functional` units may legitimately ship without an `inputs.seo` block. If any unit type reaching the content-quality gate omits it, an unconditional required-string guard would over-halt. Carried as the one open implementation-planning item: verify universal indexability or scope the assertion to SEO-indexable specs; do not add a silent skip path. (`write-content/kit/contracts.md`, `content-depth-core.ts`)
- **`write-content/kit/contracts.md` silence (deferred):** the contract defines `inputs.seo.description` as sourced "from meta-mapping" but is silent on verbatim preservation or length. Consistent with the seed's gap; the verbatim note is deferred to a separate issue.

## Addendum Log

- 2026-06-25: Issue materialized from seed via consult-issue import flow; planning brief grounded against live content/build/blueprint surfaces.
- 2026-06-25: Planning grill round 1 — operator confirmed drift origin (prep re-extraction), gate owner (test-content-quality via unit-spec input), ceiling (>160 hard fail, no floor), and verbatim note deferred.
- 2026-06-25: Planning grill round 2 — operator confirmed unit_specs_path becomes required with blueprint wiring, and a deliverable with no matching unit spec halts (mandatory coverage). Grill complete; no residual material fuzz across scope, decision triggers, acceptance, non-goals, or risk/rollout.
- 2026-06-25: Planning synthesis — merged both independent positions plus both rebuttal addendums and the operator-requested deeper round into one decision brief. Both consultants converged: separate `meta-description-core.ts` blocking validator, required-string `inputs.seo.description` parsed once on the shared `UnitSpec`, shared matched-spec resolver used in halt-mode only, `MISSING_INPUT` at `readHandoff`, code-point counting with a 160/161 boundary fixture, `Violation.line: 0`. Zero live planning forks; one open implementation-planning item (scope the required-`inputs.seo` assertion to SEO-indexable specs or prove universal indexability). Awaiting approval to begin implementation planning.
