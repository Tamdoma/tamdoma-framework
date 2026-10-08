---
name: phases/whole-skill-validation
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Execute technical SEO validation, findings classification, reporting, and log return.
inputs:
  required:
    - key: handoff
      type: object
      description: "Validated handoff-v1 object with validation/full/crawl-only/architecture-only/security-only scope."
  optional:
    - key: prior_meta_mapping
      type: path
      description: "Prior meta mapping path; read only when supplied (V9)."
    - key: dist_root
      type: path
      description: "Published build root holding the compiled CSP identity; passed to validation/security-audit only when supplied (V6)."
outputs:
  - key: audit_report
    type: path
    description: "Technical SEO audit report."
  - key: log_path
    type: path
    description: "Execution log written to handoff output path."
---

# Subroutine: phases/whole-skill-validation

## Purpose

Run the technical SEO validation path after SKILL.md startup has loaded and validated the handoff.

## Inline Leaf Execution Contract

When this phase selects sibling leaf procedures, read each selected leaf subroutine inline and execute its procedure within this phase:

- Read `subroutines/<partition>/<name>.md`.
- Run the selected leaf steps in order.
- Write outputs to the same `handoff.outputs.log_path`.
- Do not spawn `Agent` against sibling subroutines.
## Validation Mode Process

### V1. Environment Detection

Determine audit mode based on `target_url`:
- If URL (starts with http/https): Live Site Mode
- If path: Codebase Mode

### V2. Crawling & Indexation Analysis

See: `libraries/crawling-indexation-guide.md`

Analyze robots.txt, XML sitemap, canonical tags, noindex directives.

### V3. Site Architecture Analysis

See: `libraries/site-architecture-guide.md`

Evaluate URL structure, internal linking, orphan pages, site depth.

### V4. Schema & Structured Data Validation

See: `libraries/schema-structured-data-guide.md`

Check JSON-LD presence, schema types, required fields, validation.

### V5. International SEO Check

See: `libraries/international-seo-guide.md`

Verify hreflang tags, language targeting, regional content.

### V6. Security & Technical Audit

See: `libraries/security-technical-guide.md`

Check HTTPS, security headers, HTTP status codes, redirect chains. When `validation/security-audit` is selected, pass `handoff.inputs.dist_root` through with `target_url` so codebase audits can run the effective CSP policy check over the published build identity.

### V7. Mobile Indexing Analysis

See: `libraries/mobile-indexing-guide.md`

Verify mobile-first readiness, viewport configuration.

### V8. On-Page SEO Elements

See: `libraries/on-page-elements-guide.md`

Audit title tags, meta descriptions, H1 hierarchy. Generate meta mapping.

### V9. Implementation Verification (if prior_meta_mapping provided)

If `prior_meta_mapping` path is provided:
1. Load the planning mode meta mapping
2. Compare planned titles vs implemented titles
3. Compare planned descriptions vs implemented descriptions
4. Flag any discrepancies as findings
5. Note schema implementation status

### V10. Generate Findings Report

See: `libraries/severity-classification.md`

Categorize findings by severity, determine verdict, write report.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Pages audited, verdict, finding counts by severity
- **Deliverables Created**: Paths to audit report and meta mapping
- **Decisions**: Scope choices, severity classifications
- **Handoff Notes**: Priority items for development skills

Return log path in Agent output: `Log: /.spec/workspaces/[workspace]/logs/testing/technical-seo/[filename].md`

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Planning Mode Deliverables

**Location:** `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/`

| File | Purpose |
|------|---------|
| `meta-mapping.md` | Title tags and meta descriptions for all pages |
| `schema-recommendations.md` | JSON-LD templates per page type |

**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[project]-planning.md`

### Validation Mode Deliverables

**Location:** `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/`

| File | Purpose |
|------|---------|
| `[YYYY-MM-DD]-[domain].md` | Audit report with findings |
| `[YYYY-MM-DD]-[domain]-meta-mapping.md` | Current vs recommended meta tags |

**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[domain].md`

### Format

- Planning mode meta mapping: `kit/planning-meta-mapping-template.md`
- Validation mode: `kit/audit-report-template.md` and `kit/meta-mapping-template.md`

## Validation Checklist

Before completing, verify:

### Execution Log (Both Modes)
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/testing/technical-seo/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Agent output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Planning Mode Checks
- [ ] IA deliverable was successfully parsed
- [ ] Every page from IA has title tag generated
- [ ] Every page from IA has meta description generated
- [ ] Title lengths are 50-60 characters
- [ ] Description lengths are 150-160 characters
- [ ] All titles are unique
- [ ] All descriptions are unique
- [ ] Schema types recommended per template type
- [ ] No placeholder text remains
- [ ] Every page schema is self-contained (organization entity present on-page)
- [ ] No cross-page `@id` references in generated templates
- [ ] Organization `@id` is consistently `[Home_URL]#organization` across all templates
- [ ] `@graph` used for multi-entity pages

### Validation Mode Checks
- [ ] Audit mode correctly detected (live-site vs codebase)
- [ ] All applicable dimensions assessed based on scope
- [ ] Each dimension has specific findings (not just "looks good")
- [ ] Evidence provided for every Critical/High finding
- [ ] If prior_meta_mapping provided: implementation gaps identified

### Report Quality (Validation Mode)
- [ ] Executive summary accurately reflects findings
- [ ] Severity classifications appropriate to impact
- [ ] Recommendations are specific and actionable
- [ ] Recommendations reference correct implementation skill
- [ ] Meta mapping table populated for all audited pages
- [ ] No placeholder text remains
- [ ] Handoff Notes section completed

### Findings Quality (Validation Mode)
- [ ] Every Critical/High finding has file path or URL
- [ ] Every finding has evidence quoted
- [ ] Every finding has specific recommendation

## Quality Criteria

### Planning Mode

**Good planning output:**
- Title tags use primary keyword near beginning
- Meta descriptions include call-to-action
- Lengths are within optimal ranges (50-60 / 150-160)
- Every page has unique title and description
- Schema recommendations match business type
- Format consistent across all pages

**Bad planning output:**
- Generic titles without keywords
- Descriptions that just repeat title
- Lengths too short or too long
- Duplicate titles across pages
- Missing schema recommendations
- Inconsistent formatting

### Validation Mode

**Good technical SEO audit:**
- Comprehensive coverage of all dimensions (or clearly scoped subset)
- Specific evidence for every finding (code snippets, URLs, headers)
- Severity appropriate to actual SEO impact
- Recommendations reference the correct implementation skill
- Meta mapping includes recommendations, not just current state
- Distinguishes between critical blockers and nice-to-haves

**Bad technical SEO audit:**
- Vague findings ("robots.txt could be improved")
- No evidence or file paths cited
- Everything marked as critical (severity inflation)
- Generic recommendations ("fix the issue")
- Missing dimension coverage without explanation
- Meta mapping only shows current state without recommendations

## Handoff Requirements

### Planning Mode → Development

The developer needs:
- Path to meta-mapping.md
- Path to schema-recommendations.md
- Business name for title formatting
- Any location-specific notes

### Validation Mode → Development/Publication

The receiving agent/orchestrator needs:
- Path to audit report
- Path to meta mapping (current vs recommended)
- Verdict (pass, needs-work, critical-issues)
- Priority items requiring immediate attention
- Which implementation skill to use (dev-build-astro)
- If prior_meta_mapping was used: list of implementation gaps
