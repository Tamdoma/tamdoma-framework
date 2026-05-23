# Position

The framework's `test-verify` catalog already encodes a clear, repeatable shape: one short subroutine per artifact slice, one PASS / FAIL verdict, named citations, no judgment calls. The seed's defect class fits that shape almost exactly — every check it names is deterministic, reads from artifacts that exist on disk at `development-render-verify` or earlier, and can be expressed as exact-string or schema-shape comparisons. The catch-early posture in `.claude/workflow/orchestrator/verification.md` is already framework-intended; the gap is operational, not philosophical, and the fix is a single new subroutine plus one extension to an existing subroutine — not a new skill, not a new cadence layer, and not a schema migration (`.claude/workflow/orchestrator/verification.md`).

Cadence allocation flows directly from "where do the inputs live?" The rendered meta tags exist after `development-page-assembly`, so `development-render-verify` is the natural home for the new subroutine. The primary keyword and the writer markdown both exist at `content-writing-execution`, so the title-vs-primary-keyword check belongs as an extension of the already-existing `verify/content-writing-coverage` rather than a new file. Splitting writer-side and render-side checks into two surfaces matches the catalog's single-input-slice convention and keeps each subroutine readable (`.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `.claude/skills/test-verify/subroutines/verify/render-coverage.md`).

The render-layer-slice vocabulary deserves a documented surface — but only the surface. Adding `Render-layer slice` as a row in `.claude/docs/concepts.md` and putting a one-line `Render-layer slice: <name>` header on the new subroutine (plus on `render-coverage` for contrast) is enough scaffolding to let the sibling-seed operator-invariant primitive bind to named slices without forcing a catalog-wide retroactive migration. The other four existing subroutines can adopt the header in this pass when the edit is local, or in a follow-up pass when it is not. The doc lives at `.claude/docs/concepts.md` and the vocabulary feeds future work in `.claude/workflow/orchestrator/verification.md`.

# Recommended Direction

1. **One new subroutine, one extension, one vocabulary row.** Author `verify/meta-content-coverage` for the rendered-meta slice; extend `verify/content-writing-coverage` to add the title-vs-primary-keyword check; add `Render-layer slice` to `concepts.md`. Do not split the new subroutine into uniqueness-vs-correspondence variants — the catalog convention is one verdict per artifact slice, and `verify/remediation-coverage` already shows the multi-stage-inside-one-subroutine pattern (`.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`).
2. **Default-wire it in blueprints that ship `seo-validation`.** Append `verify/meta-content-coverage` to the `development-render-verify` subroutine array in every blueprint that already lists a `test-audit-technical-seo` phase at `scope: validation`. The seed's witness blueprint (`local-business-website.md`) is the obvious one; do a one-pass scan and apply the same wiring to siblings.
3. **Plan-correspondence is a conditional assertion, not a required input.** Treat the `seo-planning` `meta-mapping.md` as an optional input. When discoverable via `previous_phase_handoff_path` traversal or a known fixed deliverable path, run the plan-correspondence assertion. When absent, skip just that assertion and run the inputs-independent ones (uniqueness, length caps, single non-empty H1, error-page indexability). This matches the existing convention: `verify/content-writing-coverage` conditionally reads upstream context, and `verify/render-coverage` notes `previous_phase_handoff_path when needed for expected content strings` (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`).
4. **Use exact-string equality for uniqueness, not Jaccard, in V1.** The witness defect is 61 of 164 routes sharing one fallback meta description — a duplicate-detection problem where exact equality is the right primitive (deterministic, no thresholding judgment, no embedding cost). Jaccard / pairwise similarity is a future enhancement when near-duplicate detection becomes the felt pain. The `test-audit-pbn-network` skill already runs Jaccard for satellite-network use cases; that surface is the right home for Jaccard, not `test-verify`.
5. **Citation-code style follows `verify/css-output-coverage`.** Stable per-assertion codes such as `FAIL: META_TITLE_DUPLICATE:<slug-a>,<slug-b>` and `FAIL: META_PLAN_MISMATCH:<slug>:<field>`. Specificity Over Vagueness from `principles-test.md` requires that downstream operators can fix without re-running the audit (`.claude/skills/_principles/principles-test.md`).
6. **Verifier Allocation Rule as explicit doctrine.** Add a short rule to `.claude/workflow/orchestrator/verification.md`: deterministic defects detectable from an upstream artifact must be allocated to the earliest verification phase that holds that artifact. Downstream audit phases serve only judgment-bound checks. This formalizes what `framework-overview.md` already implies and prevents this kind of coverage gap from recurring.

# Risks

- **Scope creep into SEO quality.** The boundary between "deterministic structural" and "SEO-quality judgment" is the most contested line in the issue. The line I draw: if the check requires a configurable threshold, a corpus model, an external API, or a soft "this looks like over-optimization" judgment, it belongs at `seo-validation`. Exact-string duplicate, integer length cap, presence-or-absence, and exact-equality plan-correspondence are deterministic. The new subroutine must hold that line.
- **Full-route inventory cost.** Existing `verify/render-coverage` samples one page per template type. Meta uniqueness must read the rendered HTML for every indexable route. On a 164-route site that is a Grep / Read over the full `dist/` tree, not a sampled subset. This is similar to `verify/remediation-coverage` which already enumerates all affected routes; the runtime cost is bounded and the implementation surface is the same `tools: Read, Glob, Grep, Bash` set the skill already uses (`.claude/skills/test-verify/SKILL.md`).
- **Discoverability of the `seo-planning` artifact.** `seo-planning` writes `meta-mapping.md` to a workspace-deliverable path (`.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md`). The new subroutine needs to resolve that path from the current phase's handoff chain. The right primitive is `previous_phase_handoff_path` traversal back to phase 4's handoff; the wrong primitive is a hard-coded path that breaks when blueprints diverge.
- **Sibling-seed coupling.** The operator-invariant primitive in `P-draft-handoff-constraint-propagation.md` is the right long-term home for "this verifier reads slice X" wiring. This issue must leave room for that primitive without blocking on it. Mitigation: the slice vocabulary in `concepts.md` and the single-line slice header on the new subroutine are forward-compatible with whatever shape the primitive takes.
- **Error-page indexability default.** Blueprints can legitimately override the 404 indexability default (e.g., an intentionally indexable soft-404 page). The assertion must be a default-on, blueprint-override-possible check, not a hard rule. The cheapest mechanism: read `seo-planning`'s schema-recommendations or a documented blueprint key; if absent, default to "404 must carry `noindex`."
- **Test-double for the fixture-driven smoke.** The skill currently does not ship a comprehensive fixture site under `test-verify`. A minimal fixture with a deliberate duplicate description, a missing H1, an over-cap title, and a 404 missing `noindex` is required to make the new subroutine reproducible. `Reproduce Before Report` from `principles-test.md` says we ship the fixture alongside the subroutine, not as a follow-up.

# Simpler Alternative

Extend `verify/render-coverage` directly: keep one subroutine, add the meta-content assertions and the slice-header inside the existing file. Zero new files, additive behavior, no catalog row to register.

I considered this and rejected it for three reasons:

1. The seed explicitly excludes it ("Do not collapse meta-content-coverage into render-coverage by extending the latter silently"). The intent is to make the cadence-allocation decision visible, and a fattened render-coverage hides it.
2. `render-coverage` today is a one-page presence-grep subroutine. Stacking five new assertions on top of it doubles its surface area and erodes the single-purpose convention every other subroutine follows.
3. It blocks the sibling-seed primitive from binding "no duplicate content under the doorway-pages rule" to a specific slice. Without a separate `meta`-slice subroutine, the invariant primitive can only bind to "render" as a whole, which loses the precision the seed's operator wants.

A second simpler alternative would be to extend `test-audit-technical-seo` with an early-detection mode and keep all four defect classes at the SEO-audit surface, just shifted to an earlier phase. I rejected it: the framework's verification cadence is `test-verify` for deterministic structural checks and `test-audit-*` for judgment checks. Routing deterministic checks through the audit skill conflates the two and rebreaks the contract this issue is trying to fix.

# Checklist

- [ ] Author `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` with `Render-layer slice: meta` header, Read / Cross-reference / PASS / FAIL sections, and stable citation codes (`META_TITLE_DUPLICATE`, `META_DESCRIPTION_DUPLICATE`, `META_TITLE_MISSING`, `META_DESCRIPTION_MISSING`, `META_TITLE_OVERCAP`, `META_DESCRIPTION_OVERCAP`, `META_PLAN_MISMATCH`, `META_H1_EMPTY`, `META_H1_MULTIPLE`, `META_ERROR_PAGE_INDEXABLE`).
- [ ] Register the new id in `.claude/skills/test-verify/SKILL.md` `## Subroutines` table.
- [ ] Extend `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` cross-reference with the title-vs-primary-keyword assertion gated on `seo-planning` artifact presence; add `Render-layer slice: body` header.
- [ ] Add `Render-layer slice: body + meta-presence-only` header to `.claude/skills/test-verify/subroutines/verify/render-coverage.md` so the new subroutine's complementary scope is unambiguous.
- [ ] Add `Render-layer slice` row to `.claude/docs/concepts.md` with the five named slices.
- [ ] Add a Verifier Allocation Rule section to `.claude/workflow/orchestrator/verification.md`.
- [ ] Update `.claude/docs/llm-context.md` test-verify blurb with the new subroutine and slice vocabulary.
- [ ] Append `verify/meta-content-coverage` to the `development-render-verify` subroutines array in `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Scan and apply the same wiring to every other blueprint that lists a `test-audit-technical-seo` phase at `scope: validation`.
- [ ] Update `.claude/docs/reference-index.md` Related Docs columns for every touched file in the same edit pass.
- [ ] Add a minimal fixture site under the new subroutine's test seam covering: duplicate description, missing H1, over-cap title, plan-mismatch, indexable 404.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Confirm the merge-time `scripts/scan-skill-shape.ts` gate still passes.

## Rebuttal Addendum

Codex's independent position lands close to mine on every structural decision — one new subroutine, narrow slice-header rollout, render-verify for rendered checks, content-writing-verify for writer checks, simpler-alternative rejection. The places we actually differ are smaller than the brief implies, but five of them are real and Codex is right on four. Concessions, holds, and net effect below.

### Concede 1 — Plan-correspondence is optional in test-verify, mandatory in the three website blueprints

My position called the `seo-planning` `meta-mapping.md` an optional input across the board. Codex is right that this collapses a real distinction. For the three website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`), `seo-planning` is a checkpointed phase upstream of `development-render-verify`; the `meta-mapping.md` artifact is promised, not best-effort. A "skip when absent" inside those blueprints would let the same propagation-failure class the seed names hide as a missing-input flicker (`.claude/workflow/orchestrator/verification.md`). The right framing:

- Inside the subroutine itself: optional, gated on artifact discoverability. A direct `test-verify` run against an arbitrary built site should still run the inputs-independent assertions.
- Inside the three website blueprints: absence of `meta-mapping.md` after a `seo-planning` phase ran is a handoff contract failure, surfaced by the existing handoff-schema hook (`.claude/hooks/validation/validate-handoff-schema.ts`) and named in each blueprint's `## Phase Contracts` table — not a quiet pass.

This makes the artifact dependency a property of the blueprint's contract surface rather than a property of the verifier subroutine, which is the right layer.

### Concede 2 — Name the three website blueprints explicitly; explicitly exclude `technical-seo-audit.md`

My checklist said "every shipped blueprint that already lists `seo-validation`." Codex tightens this to the three website blueprints and explicitly excludes `.claude/workspaces/seo/blueprints/technical-seo-audit.md`. I verified the three website blueprints: each carries the `development-render-verify` → `seo-validation` chain with `test-audit-technical-seo` at `scope: validation` and matching `## Phase Contracts` rows (`PCC-LBW-023`, `PCC-NBW-023`, `PCC-ECOM-023`). I verified `technical-seo-audit.md` separately: it is a `seo-spider-preflight` → `seo-spider-crawl` (Screaming Frog external crawl) → `seo-analysis` → `seo-validation` chain over an external target, with no upstream page-assembly or rendered build owned by the blueprint. Wiring `verify/meta-content-coverage` there would have no rendered-HTML input to read and would violate the phase model. An explicit named list plus an explicit exclusion note is better than the scanning rule I wrote.

### Concede 3 — Phase Contracts table updates per blueprint

My checklist did not name `## Phase Contracts`. Codex's blueprint-contract-drift risk is correct: each of the three website blueprints carries a `## Phase Contracts` section whose blocking rows for the `development-render-verify` → `seo-validation` handoff are scanned by `framework:verify` (`.claude/docs/framework-overview.md`). Adding the new verifier to a blueprint's `subroutines:` frontmatter without updating the corresponding `## Phase Contracts` row would leave the executable phase list ahead of the documented enforcement surface. The implementation plan should require a new or updated row in each touched blueprint's `## Phase Contracts` naming `verify/meta-content-coverage` as the enforcement layer for the cross-route meta uniqueness and plan-correspondence promises, with stable PCC- codes following the existing `PCC-LBW-`, `PCC-NBW-`, `PCC-ECOM-` series.

### Concede 4 — Subroutine spec sharpening: indexable-route filter + `meta-mapping.md` parser shape

Two sub-points Codex raised under Risks that belong in the subroutine spec itself, not just the risk register:

- **Indexable-route filter must precede uniqueness comparison.** Utility pages, paginated routes, faceted ecommerce URLs, and intentionally non-indexable pages must be excluded from per-route uniqueness comparisons. The 404 `noindex` default check stays in scope; broad route-class indexability policy stays at `seo-validation`. The subroutine's `Read:` block should specify the indexable-route source (route inventory from the handoff chain, filtered against the rendered `<meta name="robots">` content).
- **`meta-mapping.md` parser shape.** The subroutine should declare which markdown table shapes it accepts and the route-key normalization rule it applies before comparison. Asking the verifier to infer arbitrary markdown is a determinism leak and a likely false-positive source. The implementation plan should specify the accepted table shape (or a small allowed set) and the route-key normalization rule (case, trailing slash, leading slash, fragment stripping).

### Concede 5 — Sharper writer-side primary-keyword source; concrete fixture seam

Two smaller concessions:

1. **Writer-source primary keyword.** Codex correctly points out that `write-content` prep already extracts the primary keyword into unit specs upstream of writing. The extension should compare the writer's title against the primary keyword sourced from the unit spec when present, with `meta-mapping.md` as the fallback source — not the other way around. This preserves the catch-early posture inside the writer-source artifact chain (`.claude/docs/llm-context.md`).
2. **Fixture placement.** Codex names `.claude/skills/test-verify/scripts/` as the concrete target instead of my "pick the seam already established by the skill." That folder already exists for verifier support code in the parent skill; adopting it removes one open implementation question and keeps `issues/` out of framework verification fixtures.

### Hold 1 — Slice-header rollout stays minimal

Codex agrees with the minimal slice-header rollout — new subroutine plus `render-coverage` plus `content-writing-coverage` — which matches my position. Flagging only so synthesis records the agreement rather than re-litigating it. The other four existing subroutines remain opportunistic same-pass updates, not a forced migration.

### Hold 2 — Exact-string equality for uniqueness, not Jaccard, in V1

Codex's position does not contest exact-string equality versus Jaccard. I keep my position: exact-string equality is the right primitive for the witness defect (61 of 164 routes sharing one fallback meta description) and stays in `test-verify`. Near-duplicate detection (Jaccard, embedding-pairwise) is a future enhancement and the appropriate home remains `test-audit-pbn-network`, which already runs those primitives for satellite-network use cases. No change.

### Hold 3 — Citation code style and the principles ground

Codex's checklist does not contest the citation-code style or the principles anchoring. I keep both (`.claude/skills/_principles/principles-test.md`). The principles ground in particular matters for the implementation pass: Specificity Over Vagueness is what forces the stable per-assertion citation codes; Reproduce Before Report is what forces the fixture to ship alongside the subroutine rather than as a follow-up; Bugs Are Cheaper Early is what justifies the catch-early reallocation in the first place.

### Net effect on the merged plan

The synthesizer should:

1. Rewrite the `Plan-correspondence dependency (Q4)` resolution: optionality is a property of the subroutine; mandatory-via-blueprint-handoff-contract is a property of the three website blueprints.
2. Replace "every shipped blueprint that lists `seo-validation`" with the explicit named list of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and an explicit exclusion note for `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
3. Add a `## Phase Contracts` row update to the blueprint-wiring checklist for each of the three blueprints, with stable PCC- codes following the existing series.
4. Move the indexable-route filter and the `meta-mapping.md` parser-shape spec from Risks into the subroutine spec itself.
5. Adopt `.claude/skills/test-verify/scripts/` as the concrete fixture seam.
6. Sharpen the writer-side extension to prefer the unit spec as the primary-keyword source, with `meta-mapping.md` as the fallback.

Everything else in the brief and in both consultant positions stands.

## Addendum Log

- 2026-05-20 — Initial independent planning position written. Read `planning/plan.md`, the imported seed at `issues/P-draft-meta-verification-coverage.md`, the sibling seed at `issues/P-draft-handoff-constraint-propagation.md`, `.claude/skills/test-verify/SKILL.md` plus all six current subroutines, `.claude/workflow/orchestrator/verification.md`, `.claude/docs/concepts.md`, `.claude/docs/validation.md`, `.claude/skills/_principles/principles-test.md`, `.claude/skills/test-audit-technical-seo/SKILL.md`, and `.claude/workspaces/website/blueprints/local-business-website.md` (phases 4, 22, 23). Did not read `planning/codex.md`.
- 2026-05-23 — Claude rebuttal addendum written. Read `planning/plan.md`, `planning/claude.md`, and the independent position section of `planning/codex.md`. Did not read `planning/codex.md`'s `## Rebuttal Addendum` (still pending). Verified Codex's blueprint claims against live surfaces: confirmed `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md` all carry the `development-render-verify` → `seo-validation` chain plus `## Phase Contracts` tables with `PCC-LBW-023`, `PCC-NBW-023`, `PCC-ECOM-023` rows, and confirmed `.claude/workspaces/seo/blueprints/technical-seo-audit.md` runs a Screaming-Frog external-crawl chain with no rendered-build artifact owned by the blueprint.
