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

## Deliverables

- A `meta-description-length` check in `test-content-quality` (`content-quality-core.ts` pipeline) that fails >160 chars, blocking, with the rule added to `checked_rules`.
- Unit-spec parser extension to capture `inputs.seo.description` (today the spec index in `content-depth-core.ts` parses only `target_word_count`).
- `unit_specs_path` promoted from optional to required for the content-quality run, with a `MISSING_INPUT` halt when absent.
- The three website blueprints' `content-quality-check` phase wired to supply `unit_specs_path`.
- A failing fixture (161+) and a passing fixture (≤160).
- Doc updates: `test-content-quality/SKILL.md` validation checklist, `.claude/docs/validation.md`, and `.claude/docs/reference-index.md` for the new rule.

## Inputs Reviewed

- Seed report `issues/open/P-draft-meta-description-length.md`.
- `test-content-quality` SKILL.md + `scripts/content-quality-core.ts`, `render-ready-core.ts`, `content-depth-core.ts`.
- `write-content/kit/contracts.md`, `kit/templates.md`, `subroutines/units/service-page.md`, `subroutines/prep/extract-unit-specs.md`.
- `dev-build-astro/kit/pattern-page-data.template.json`, `subroutines/phases/content-extraction.md`, `subroutines/phases/page-assembly.md`.
- `.claude/workspaces/website/blueprints/local-business-website.md` (`content-quality-check` phase), `.claude/workflow/patterns.md`, `.claude/docs/validation.md`.

## Findings

These grounded facts shaped the design and were confirmed against the operator during the grill:

1. **`test-content-quality` validates write-content markdown deliverables**, walking `*.md` under `.spec/workspaces/<ws>/deliverables/writing/pages/<project>/` and composing violations from humanizer/paragraph, render-ready, and proper-noun checks (`content-quality-core.ts` `runContentQuality`).
2. **The markdown deliverables contain NO `meta.description` field.** Frontmatter is `created, skill, status, business, page_type, slug, route, target_location, target_word_count` only (`write-content/kit/templates.md`, `kit/contracts.md` §Unit Artifact Contract). The writer never emits the description.
3. **The meta description exists as `inputs.seo.description` in the unit spec** — an input to write-content, sourced from `meta-mapping.md` during `prep/extract-unit-specs`. **Operator-confirmed: the drift entered here during the reset (prep re-extraction).**
4. **The `meta.description` JSON lives in `src/data/*.json`, produced by `dev-build-astro`** (downstream of the content gate). It derives from the same planning description, so blocking the over-length value at the content gate prevents it reaching the build.
5. **`test-content-quality` can only see the description via `unit_specs_path` (optional today), and its spec index parses only `inputs.target_word_count`** (`content-depth-core.ts` `UnitSpec`). The check therefore requires both a parser extension and promoting `unit_specs_path` to required.
6. **The website blueprints' `content-quality-check` phase does not explicitly pass `unit_specs_path`** (`local-business-website.md` lines 54–59); it is resolved as optional by the handoff layer. Making it required means wiring it into those phases.

## Decision Framing

All four planning forks were resolved with the operator during the grill pass; they are recorded here as settled decisions, not open questions.

### Fork 1 — What is the real enforcement target, given the description isn't in the writer's output?

**Resolved: `test-content-quality`, checking `inputs.seo.description` via the unit-spec index.** Because drift is born in prep (Fork 2) and the gate reads prep's unit-spec output, the gate sees the over-length value prep produced and blocks it. Extend the spec parser to capture `inputs.seo.description`, make `unit_specs_path` required, fail >160. `dev-build-astro` stays untouched.

### Fork 2 — Where did the over-length descriptions actually originate?

**Resolved: `write-content` prep re-extraction.** The reset re-ran `prep/extract-unit-specs`, which re-extracted/rewrote `inputs.seo.description` into over-length values. This is upstream of the chosen gate, so the gate functions as the deterministic backstop on prep's product.

### Fork 3 — Ceiling semantics

**Resolved: hard fail at >160, no floor.** A description of 161+ chars blocks. Under-150 descriptions pass with no advisory. Matches the seed's literal ">160" and SERP truncation reality.

### Fork 4 — Page-type coverage and the verbatim-preservation doc note

**Resolved: cover all unit types carrying `inputs.seo.description`; defer the verbatim note.** The check applies to every deliverable whose matched unit spec carries `inputs.seo.description`. The `write-content/kit/contracts.md` verbatim-preservation note is a separate issue. When a deliverable has no matching unit spec, the gate halts (coverage is mandatory — see Acceptance Criteria).

## Detailed Checklist

- [ ] **Spec parser** — extend the unit-spec model in `content-depth-core.ts` (`UnitSpec` / `UnitSpecCandidate`) to capture `inputs.seo.description` alongside `target_word_count`; keep the existing `buildSpecIndex` keying.
- [ ] **Required input** — promote `unit_specs_path` to required in the content-quality run (`content-quality-core.ts` `readHandoff`/`runContentQuality`); halt with `MISSING_INPUT: unit_specs_path` when absent.
- [ ] **Length check** — add a `meta-description-length` validation that, per deliverable, resolves the matched unit spec, reads `inputs.seo.description`, and emits a blocking `Violation` when length > 160; add `meta-description-length` to `checked_rules`.
- [ ] **Missing-spec coverage** — when a deliverable has no matched unit spec, halt with a specific error (coverage is mandatory; no silent skip).
- [ ] **Blueprint wiring** — pass `unit_specs_path` into the `content-quality-check` phase of `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`.
- [ ] **Fixtures** — add a unit-spec fixture with a 161+ description (must fail) and one within 150–160 (must pass); extend the existing content-quality test surface.
- [ ] **Docs** — update `test-content-quality/SKILL.md` validation checklist, `.claude/docs/validation.md`, and `.claude/docs/reference-index.md` to register the new rule and the required input.
- [ ] **Regression** — confirm humanizer/render-ready/proper-noun/content-depth behavior is unchanged; descriptions in 150–160 still pass; `bun run hooks:typecheck` clean.

## Acceptance Criteria

- [ ] A unit spec whose `inputs.seo.description` exceeds 160 chars triggers a blocking `meta-description-length` violation before the content phase completes.
- [ ] Enforcement is deterministic and needs no post-build crawl.
- [ ] Planning-approved descriptions within 150–160 still pass; under-150 also passes (no floor).
- [ ] The check covers every page unit type that receives `inputs.seo.description`.
- [ ] A content-quality run without `unit_specs_path` halts with `MISSING_INPUT`; the three website blueprints supply it.
- [ ] A deliverable with no matching unit spec halts with a specific coverage error rather than passing silently.

## Done Means

`test-content-quality` deterministically blocks an over-length meta description by reading `inputs.seo.description` from the required unit-spec index, with fixtures proving fail/pass, mandatory spec coverage, the three website blueprints wired to supply specs, and docs updated.

## Grounding Anchors

- `.claude/skills/test-content-quality/SKILL.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/kit/templates.md`
- `.claude/skills/write-content/subroutines/units/service-page.md`
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workflow/patterns.md`
- `.claude/docs/validation.md`

## Doc/Code Tensions

- **Seed vs. live surface (resolved):** The seed claimed `write-content` "writes the `meta.description` field in page data files" and that `test-content-quality` should "read `meta.description` from each page data file." Live surfaces show the writer emits no description; `meta.description` is materialized later by `dev-build-astro`. Resolved with the operator: the over-length value originates in prep's `inputs.seo.description`, and the gate reads that unit-spec value — so enforcement stays at the content boundary without touching `dev-build-astro`, and the seed's `dev-build-astro` exclusion is consistent rather than contradictory.
- **`unit_specs_path` optionality (action item):** `test-content-quality` treats `unit_specs_path` as optional and its spec index parses only `target_word_count`. This issue promotes the path to required and extends the parser; the three website blueprints must be wired to supply it. (`content-quality-core.ts`, `content-depth-core.ts`, `local-business-website.md`)
- **`write-content/kit/contracts.md` silence (deferred):** the contract defines `inputs.seo.description` as sourced "from meta-mapping" but is silent on verbatim preservation or length. Consistent with the seed's gap; the verbatim note is deferred to a separate issue.

## Addendum Log

- 2026-06-25: Issue materialized from seed via consult-issue import flow; planning brief grounded against live content/build/blueprint surfaces.
- 2026-06-25: Planning grill round 1 — operator confirmed drift origin (prep re-extraction), gate owner (test-content-quality via unit-spec input), ceiling (>160 hard fail, no floor), and verbatim note deferred.
- 2026-06-25: Planning grill round 2 — operator confirmed unit_specs_path becomes required with blueprint wiring, and a deliverable with no matching unit spec halts (mandatory coverage). Grill complete; no residual material fuzz across scope, decision triggers, acceptance, non-goals, or risk/rollout.
