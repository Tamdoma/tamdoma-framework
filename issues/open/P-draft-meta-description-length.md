# Seeded Framework Issue

## User Intent Snapshot

The `write-content` skill produces meta descriptions that exceed the 160-character SERP rendering limit, despite receiving length-compliant inputs from the upstream `test-audit-technical-seo` planning deliverable. No framework gate enforces the 160-character ceiling between planning output and shipped HTML.

## Observed Symptom

After a content-writing phase reset, 10 of 26 service page meta descriptions grew from planning-approved lengths (all ≤157 chars) to 161–193 characters. The content-writing QA gate (`test-content-quality`) validated blockquotes, humanizer rules, paragraph structure, render-ready fields, and proper-noun provenance — but did not check meta description length. The over-length descriptions shipped to production and were only caught by a subsequent `test-audit-technical-seo` validation crawl.

## Expected Behavior

Meta descriptions written by the content pipeline should respect the same 150–160 character ceiling that the SEO planning skill targets. Either:

1. The `write-content` skill should preserve planning-approved `inputs.seo.description` values verbatim when writing page data files, OR
2. The `write-content` skill should enforce a 160-character ceiling when generating or rewriting meta descriptions, OR
3. The `test-content-quality` gate should include a meta description length check as a blocking violation

Any of these would prevent over-length descriptions from reaching production.

## Violated Framework Intent

The `test-audit-technical-seo` planning mode explicitly targets 150–160 characters for meta descriptions (line 90 of `kit/meta-mapping-template.md`: "Length: 150-160 characters (optimal for SERP display)"). The planning deliverable's QA summary table includes a "Description too long (>160 chars)" row (line 32).

The `write-content` skill receives the planning-approved description through `inputs.seo.description` in the unit spec (documented in `kit/contracts.md` line 73 and every `subroutines/units/*.md` file). However, the skill has no documented obligation to preserve the planning value verbatim or to enforce any length ceiling when it writes page content. The content QA gate (`test-content-quality`) has no meta description length check.

The framework's intent is that SEO planning produces length-validated metadata, and that metadata flows through content writing to the built site. The gap is that no enforcement exists between the planning output and the shipped HTML.

## Why This Is Framework-Owned

- The `write-content` skill is a framework-native skill that writes the `meta.description` field in page data files.
- The `test-content-quality` skill is the framework-native content QA gate that runs after `write-content` completes.
- The `meta-mapping-template.md` is a framework kit artifact that defines the 150–160 character target.
- The `unit_spec.inputs.seo.description` contract is defined in framework skill contracts.
- No consumer-app code is involved in producing, validating, or gatekeeping meta description length.

The fix belongs entirely within framework skill contracts and/or the framework QA gate.

## Broken Systemic Contract

The planning-to-content-to-build pipeline has a length contract gap:

```
test-audit-technical-seo (planning)
  writes meta-mapping.md with 150-160 char descriptions
  └─ validated: "Description too long (>160 chars)" check in QA table
       │
       ▼
write-content
  reads inputs.seo.description from unit spec
  writes meta.description to page data files
  └─ NO length enforcement ← GAP
       │
       ▼
test-content-quality (content QA gate)
  validates humanizer, paragraph, render-ready, proper-noun
  └─ NO meta description length check ← GAP
       │
       ▼
dev-build-astro
  reads meta.description from data files
  writes <meta name="description"> to HTML
  └─ NO length enforcement (build skill, not content skill)
       │
       ▼
test-audit-technical-seo (validation)
  crawls built site, finds >160 char descriptions
  └─ catches the problem, but too late in the pipeline
```

The enforcement should live at the content-writing boundary, not at the post-deploy audit boundary.

## Scope Of The Framework Problem

This affects any blueprint that sequences SEO planning → content writing → build → SEO validation:

- `local-business-website`
- `national-brand-website`
- `ecommerce-website`

Any content-writing phase or reset that rewrites meta descriptions will silently exceed the planning-approved length, with no gate to catch it until a post-build SEO audit runs.

## Recommended Direction

The most precise fix is to add a meta description length check to `test-content-quality`:

- In the content-quality gate's violation categories, add a `meta-description-length` check that reads `meta.description` from each page data file and fails when it exceeds 160 characters.
- This keeps the enforcement at the content boundary where `test-content-quality` already runs, rather than adding a new gate or modifying `write-content` itself.
- The check should be blocking (same as existing humanizer and render-ready checks) so the content phase cannot complete with over-length descriptions.

An alternative or complementary fix is to document in `write-content`'s `kit/contracts.md` that `inputs.seo.description` from the unit spec must be preserved verbatim — the content skill writes body copy, not metadata.

## Acceptance Criteria

- [ ] A meta description exceeding 160 characters in a `write-content` output triggers a blocking violation before the content phase completes
- [ ] The enforcement is deterministic and does not require a post-build crawl to detect
- [ ] Existing planning-approved descriptions within the 150–160 char range continue to pass
- [ ] The fix covers all page unit types that receive `inputs.seo.description`

## Constraints And Exclusions

- This issue does NOT propose changes to `test-audit-technical-seo` planning or validation modes — those already work correctly.
- This issue does NOT propose changes to `dev-build-astro` — the build skill is not the right enforcement point.
- This issue does NOT cover title tag length enforcement (a separate, lower-priority concern).
- Consumer-project file paths and content are excluded from scope; the fix is framework-only.

## Sanitized Evidence Summary

- The SEO planning skill produced 26 meta descriptions, all within the 150–160 character target, documented in the planning deliverable.
- Post-build SEO validation confirmed "26/26 MATCH" against planning values at the original build.
- After a content-writing phase reset, 10 descriptions grew to 161–193 characters.
- The content QA gate passed without detecting the over-length descriptions.
- The over-length descriptions were only caught by a subsequent SEO spider crawl and validation audit, after the site was already built and deployed.

## Framework Context Anchors

### Skills
- `.claude/skills/write-content/` — content-writing skill (source of the over-length descriptions)
- `.claude/skills/write-content/kit/contracts.md` — unit spec contract defining `inputs.seo.description`
- `.claude/skills/test-content-quality/` — content QA gate (missing meta description length check)
- `.claude/skills/test-audit-technical-seo/` — SEO planning and validation skill
- `.claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md` — defines the 150–160 char target

### Documentation
- `.claude/docs/framework-overview.md` — execution hierarchy and phase flow
- `.claude/docs/reference-index.md` — skill cross-references
- `.claude/docs/validation.md` — verification and gate patterns

### Workflow
- `.claude/workflow/orchestrator.md` — phase sequencing and skill delegation
- `.claude/workflow/skill-shape-contract.md` — skill shape and subroutine contracts

### Principles
- `.claude/skills/_principles/principles-write.md` — writing standards
- `.claude/skills/_principles/principles-test.md` — testing and verification standards

### Root Artifacts
- None

## Doc/Code Tensions

- `write-content/kit/contracts.md` defines `inputs.seo.description` as a required field sourced "from meta-mapping" but does not state whether the value must be preserved verbatim or may be rewritten. The planning skill's template enforces 150–160 chars, but the content skill's contract is silent on length. This ambiguity allowed the content skill to rewrite descriptions without any length constraint.
- `test-content-quality` documents its validation categories (humanizer, paragraph structure, render-ready fields, proper-noun provenance) but has no documented reason for excluding meta description length. The omission appears unintentional rather than a deliberate design choice.
