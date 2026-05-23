# Position

The planning brief is directionally right: this should be solved as an explicit upstream `test-verify` coverage expansion, not by widening `seo-validation` or hiding more behavior in hook-owned deterministic deliverable verification. The framework vocabulary separates blueprints, phases, skills, and subroutines, and `test-verify` is the existing explicit verification phase for deeper cross-reference checks after lossy or fidelity-sensitive transformations (`.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/verification.md`).

The core defect is cadence allocation. `development-render-verify` already sits immediately after page assembly in the local, national, and ecommerce website blueprints, while `seo-validation` comes after it as a checkpointed audit phase. The current `verify/render-coverage` subroutine only samples rendered pages for expected content strings, so rendered HTML meta semantics fall through to the downstream SEO audit even though the built output already exists (`.claude/workflow/orchestrator/verification.md`).

I recommend one new subroutine, `verify/meta-content-coverage`, for deterministic rendered-meta checks. That matches the current `test-verify` catalog shape: each subroutine is a narrow methodology module inside the parent skill, advertised from `test-verify/SKILL.md`, and invoked by blueprint `subroutines:` entries (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`). Splitting uniqueness and plan-correspondence into two subroutines would create extra dispatch wiring without buying a clearer phase boundary, because both read the same rendered HTML plus the same optional `seo-planning` artifact.

The writer-side primary-keyword check should remain in `verify/content-writing-coverage`, but the implementation plan must word it carefully. `write-content` prep already extracts SEO title, meta description, and primary keyword from `meta-mapping.md` into unit specs, so the earliest reliable source for "does the title include the primary keyword" is the writer-source artifact, not the rendered HTML (`.claude/docs/llm-context.md`). The check should compare the writer-source SEO title against the primary keyword carried from the unit spec or upstream meta mapping, and should not force a rendered HTML dependency into `content-writing-verify`.

The render-layer-slice vocabulary is useful, but it should be introduced as a small documentation and catalog clarification, not as a full migration. `concepts.md` already defines deterministic verification and verification phases, but does not name sub-layers within rendered HTML (`.claude/docs/concepts.md`). Add `Render-layer slice` there, add the new slice header to `meta-content-coverage`, and add matching headers only where this issue directly touches existing subroutines: `render-coverage` and `content-writing-coverage`. A catalog-wide pass over all six existing subroutines would expand the diff beyond the defect.

Blueprint wiring should include the three website blueprints that have both generated site output and downstream `seo-validation`: `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`. The SEO workspace `technical-seo-audit.md` also uses `test-audit-technical-seo` with `scope: validation`, but it is a crawl-and-triage workflow over an external target and has no preceding website page-assembly or render-verify phase. Wiring `verify/meta-content-coverage` there would violate the phase model because there is no upstream rendered-build artifact owned by the blueprint (`.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/verification.md`).

# Recommended Direction

Resolve the planning forks this way:

1. Use one `verify/meta-content-coverage` subroutine. It should read the built output directory, route inventory from the handoff chain, and `seo-planning` `meta-mapping.md` when present. It should emit one PASS or FAIL verdict with stable per-assertion citations.
2. Add render-layer-slice vocabulary now, but keep the declaration work narrow: new subroutine plus `render-coverage` and `content-writing-coverage`.
3. Allocate rendered HTML checks to `development-render-verify`; allocate writer-source title-vs-primary-keyword checks to `content-writing-verify`; leave broad SEO quality judgment in `seo-validation`.
4. Make plan-correspondence optional only for blueprints or direct runs where `meta-mapping.md` is absent. For the three website blueprints that already generate `seo-planning`, absence of `meta-mapping.md` should be a handoff/blueprint contract failure, not a quiet skip.

I would slightly tighten the implementation brief before execution:

- Name the exact blueprints to wire: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, and `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- Add Phase Contracts updates for the new meta-content verifier rows in those blueprints, because blueprint-authored cross-phase promises are scanned by `framework:verify` and should name their enforcement layer (`.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`).
- Keep `.claude/workspaces/seo/blueprints/technical-seo-audit.md` explicitly out of scope because it diagnoses an external site rather than verifying a just-built framework website.
- Replace the fixture placement uncertainty with a concrete target: add a skill-local smoke under `.claude/skills/test-verify/scripts/` because that folder already exists for verifier support code and keeps `issues/` out of framework verification fixtures (`.claude/docs/framework-overview.md`).
- Treat `reference-index.md` as parent-skill granularity for this area. Update the existing `.claude/skills/test-verify/` row's purpose/Related Docs rather than adding subroutine rows unless implementation finds an existing subroutine-row convention.

# Risks

- **Optional-plan-correspondence risk.** Optionality is right for generic `test-verify` direct runs, but not for website blueprints that promise SEO planning before content and development. If implementation phrases this as "skip when absent" everywhere, the same class of propagation failure can hide as missing input instead of failing early.
- **Parser ambiguity risk.** Markdown `meta-mapping.md` exists in several templates and planning subroutines. The subroutine should specify the accepted table shapes and route-key normalization rather than asking the verifier to infer arbitrary markdown.
- **False-positive route scope risk.** Error pages, utility pages, paginated ecommerce/faceted URLs, and intentionally non-indexable pages need a clear indexable-route filter. The default 404 noindex check belongs in scope, but broad route-class indexability policy should stay in `seo-validation`.
- **Blueprint contract drift risk.** Adding a subroutine to frontmatter without updating each blueprint's `## Phase Contracts` table would leave the executable phase list ahead of the documented enforcement surface.
- **Over-migration risk.** Forcing slice headers onto every existing subroutine in this issue turns a targeted meta-defect fix into a catalog cleanup. Keep the migration local unless the implementation naturally touches another verifier.

# Simpler Alternative

The smallest acceptable version is:

- Add `verify/meta-content-coverage`.
- Register it in `test-verify/SKILL.md`.
- Wire it into `development-render-verify` for the three website blueprints with `seo-validation`.
- Extend `content-writing-coverage` for title-vs-primary-keyword.
- Update `concepts.md`, `llm-context.md`, `verification.md`, and `reference-index.md`.
- Add one skill-local smoke fixture for duplicate meta description failure.

That simpler version can defer broad slice-header cleanup, near-duplicate detection, rich HTML parsing helpers, and `seo-validation` library changes. It still closes the witnessed cadence gap.

# Checklist

- [ ] Confirm `meta-content-coverage` uses the existing one-page verifier shape: `Read`, `Cross-reference`, `PASS threshold`, `FAIL threshold`.
- [ ] Register `verify/meta-content-coverage` in `.claude/skills/test-verify/SKILL.md`.
- [ ] Define deterministic checks only: title presence, title length cap, description presence, description length cap, exact title uniqueness, exact description uniqueness, rendered-vs-plan title/description correspondence, single non-empty H1 per indexable route, and 404 noindex default.
- [ ] Specify the route inventory and indexability filter before comparison so utility/error routes do not pollute per-route uniqueness.
- [ ] Specify markdown table parsing and route-key normalization for `meta-mapping.md`.
- [ ] Extend `verify/content-writing-coverage` to compare writer-source SEO titles against primary keywords sourced from unit specs or upstream `meta-mapping.md`.
- [ ] Add `Render-layer slice` to `.claude/docs/concepts.md` and explain the new verifier in `.claude/docs/llm-context.md`.
- [ ] Add a verifier allocation rule to `.claude/workflow/orchestrator/verification.md` that assigns deterministic artifact-readable defects to the earliest explicit verification phase that holds the artifact.
- [ ] Add `verify/meta-content-coverage` to `development-render-verify` in local, national, and ecommerce website blueprints.
- [ ] Update each touched website blueprint's `## Phase Contracts` blocking rows for the new verifier coverage.
- [ ] Leave `.claude/workspaces/seo/blueprints/technical-seo-audit.md` unwired unless a later issue adds a separate audit-side recheck surface.
- [ ] Update `.claude/docs/reference-index.md` at the existing parent-skill granularity for `test-verify`.
- [ ] Add a skill-local smoke under `.claude/skills/test-verify/scripts/` or a directly adjacent fixture path that proves duplicate descriptions fail upstream.
- [ ] Verify with `bun run hooks:typecheck`, `bun run hooks:verify`, and the skill-shape or framework verification scanner used by this repo.

## Rebuttal Addendum

Claude and Codex agree on the main architecture: add one `verify/meta-content-coverage` subroutine, keep title-vs-primary-keyword in `verify/content-writing-coverage`, document the render-layer-slice vocabulary, and preserve `seo-validation` for judgment-bound SEO checks. That agreement is well grounded in the framework's execution hierarchy: blueprints select phases, phases invoke skills, and `test-verify` subroutines are the existing leaf procedures for deterministic cross-reference checks (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`).

I would tighten Claude's recommendation in four places before synthesis.

First, the blueprint wiring rule should not be "every blueprint that lists `test-audit-technical-seo` at `scope: validation`." That scan also catches `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, which is a crawl/ingest/triage workflow over an external target, not a website-build blueprint with a preceding `development-render-verify` phase. The executable criterion should be: shipped website blueprints that have `seo-planning`, `development-render-verify`, and downstream `seo-validation` should append `verify/meta-content-coverage`; audit-only SEO blueprints should stay out of scope (`.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/verification.md`).

Second, Claude's "plan-correspondence is a conditional assertion, not a required input" is right for generic Direct Mode or future blueprints without SEO planning, but too soft for the three website blueprints in this issue. Those blueprints already route through `seo-planning`, and their phase narratives name `meta-mapping.md` as a downstream development and validation input. For those blueprints, absence of the upstream mapping should fail as a broken phase contract or missing verified input, because otherwise the exact propagation defect this issue is meant to catch can degrade into a quiet skip (`.claude/docs/concepts.md`, `.claude/workflow/orchestrator/verification.md`).

Third, the slice-header migration should stay narrower than Claude allows. I agree with adding the vocabulary row in `concepts.md`, adding `Render-layer slice: meta` to the new subroutine, and adding a contrasting header to the touched neighbors (`render-coverage`, and `content-writing-coverage` because the writer-side extension touches it). I would not opportunistically update the other existing verifier subroutines in this issue. The seed explicitly wants minimal additive coverage, and wider catalog annotation can be absorbed by the sibling operator-invariant primitive later (`.claude/docs/concepts.md`).

Fourth, the error-page override mechanism needs to be planned against an existing surface, not invented in prose. Claude suggests reading `schema-recommendations` or a documented blueprint key; the current brief does not identify a real override field. The safe planning decision is: default 404 noindex is enforced unless an explicit existing blueprint/handoff artifact declares an override, and if no such artifact exists during implementation, no new override system should be created in this issue (`.claude/workflow/orchestrator/verification.md`).

I also agree with Claude that the fixture should ship with the subroutine rather than as a follow-up, but I would keep the first smoke tight. A duplicate-description failure plus one plan-mismatch path is enough to prove the upstream meta reader and citation-code flow. Missing H1, over-cap title, and 404 noindex can be covered in the same fixture only if doing so stays small; otherwise they should be additional cases inside the same script rather than a broad new fixture framework. This keeps the implementation aligned with the existing skill-local `scripts/` seam and with the issue's "do not add parallel infrastructure" constraint (`.claude/docs/framework-overview.md`, `.claude/skills/_principles/principles-test.md`).

Net: Claude's position should mostly carry into synthesis, with Codex's narrower blueprint criterion, stricter website-blueprint treatment of missing `meta-mapping.md`, tighter slice-header scope, and no invented error-page override mechanism.

## Addendum Log

- 2026-05-23: Codex independent planning position written from `planning/plan.md`, framework docs, and live `.claude/` skill/blueprint surfaces. The imported seed markdown files named in the brief were not present in this worktree, so this pass treated the phase brief as the current imported source of truth.
- 2026-05-23: Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
