## scan set 1 (SKILL.md, kit/, docs/)

S1-01 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/SKILL.md:29 "description: \"Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)\""
B: .claude/skills/test-audit-technical-seo/SKILL.md:287 "  analysis:"
kind: contradiction
note: Routes analysis, prep, finalize, redirect-inventory (lines 287, 311, 314, 316) have no scope key, and the local-planning table at 375-380 maps only the 8 enum values, so Direct Mode can never reach them; unsure because routes may be controller-selected outside scope.

S1-02 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/quickref.md:127 "This quickref anchors the two modes, the kit templates, and when to load deep libraries."
B: .claude/skills/test-audit-technical-seo/SKILL.md:29 "description: \"Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)\""
kind: stale-fact
note: Quickref documents only planning and validation modes (lines 129-132); setup/crawl spider modes and the 4 validation sub-scopes are absent, and SKILL.md:6 description advertises "spider modes" as a third workflow.

S1-03 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/orchestration.md:22 "Validation mode detects live-site versus codebase audit mode, reads the default-loaded technical SEO libraries,"
B: .claude/skills/test-audit-technical-seo/SKILL.md:145 "    libraries: []"
kind: contradiction
note: context_loading.always.libraries is empty, so no library is default-loaded at the skill level; only per-target blocks load them. SKILL.md:407 also says "Default-loaded technical SEO libraries remain the source for audit procedures."

S1-04 | class: true | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/audit-report-template.md:7 "scope: [full|crawl-only|architecture-only|security-only]"
B: .claude/skills/test-audit-technical-seo/SKILL.md:380 "| `validation`, `full`, `crawl-only`, `architecture-only`, `security-only` | `phases/whole-skill-validation` |"
kind: contradiction
note: The audit report frontmatter enum cannot record a run performed under scope=validation even though validation is an advertised scope that produces the audit report.

S1-05 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/SKILL.md:21 "  - key: meta-mapping"
B: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:108 "- **Next Skill:** dev-build-astro"
kind: stale-fact
note: produces block registers meta-mapping to dev-extract-batch (SKILL.md:23-24) and schema-recommendations to dev-assemble-batch (SKILL.md:19-20), but both kit templates and audit-report-template.md:215 name dev-build-astro; external corroboration in S1-11.

S1-06 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md:9 "- `findings.json`"
B: .claude/skills/test-audit-technical-seo/SKILL.md:12 "produces:"
kind: contradiction
note: The promoted deliverable pack is findings.json + remediation-plan.md but neither key appears in produces (only existing-url-inventory, schema-recommendations, meta-mapping); unsure because the pack may be produced by a different skill or promotion step.

S1-07 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md:27 "Severity:"
B: .claude/skills/test-audit-technical-seo/kit/audit-report-template.md:9 "verdict: [pass|needs-work|critical-issues]"
kind: look-alike
note: Two distinct taxonomies coexist if the consumer pack (error/warning/info, fixability, 31 ingest categories) describes a different deliverable than the human audit report (Critical/High/Medium/Low); a reader can apply each to its own artifact, though nothing in the files states the boundary.

S1-08 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:8 "business_type: [PLB or SAB]"
B: .claude/skills/test-audit-technical-seo/SKILL.md:42 "description: \"Business type (PLB, SAB, B2B, B2C, D2C, marketplace)\""
kind: contradiction
note: Template enum covers only 2 of 6 business_type values; possibly intentional if this template is local-only, but the file does not say so (same for schema-recommendations-template.md:7).

S1-09 | class: unsure | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/quickref.md:115 "  - path: libraries/severity-classification.md"
B: .claude/skills/test-audit-technical-seo/kit/quickref.md:150 "## When to Load Full Libraries"
kind: contradiction
note: bindings lists all 8 libraries as bound/default context, yet lines 150-158 say to load 5 of them on-demand; if bindings attach all 8, nothing remains to load on-demand.

S1-10 | class: look-alike | flags: [none]
A: .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md:89 "| SECONDARY | `[Page Title] - [Business Name]` |"
B: .claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md:232 "### SERVICE-AREA Template (SAB only)"
kind: look-alike
note: The schema template enumerates 7 template types including SERVICE-AREA (SAB-only) and SERVICE-AREA-COMBO while the title-format table omits both; coexist if SAB pages fall back to CUSTOM/SECONDARY formats, but no file states that mapping.

S1-11 | class: unsure | flags: [external-side]
A: .claude/skills/test-audit-technical-seo/SKILL.md:20 "        input: schema_recommendations_path"
B: .claude/skills/dev-build-astro/SKILL.md:53 "      description: \"Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)\""
kind: stale-fact
note: produces registers schema_recommendations_path as input of dev-assemble-batch and meta_mapping_path as input of dev-extract-batch, but neither of those SKILL.md files declares those keys while dev-build-astro declares both (lines 50,53); one side is stale.

clean: .claude/skills/test-audit-technical-seo/kit/meta-mapping-template.md
