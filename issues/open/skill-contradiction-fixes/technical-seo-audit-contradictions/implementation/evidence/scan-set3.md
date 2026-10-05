## scan set 3 (phases/, planning/, prep/)

S3-01 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/content-cluster-mapping.md:109 "Invoke during Planning Mode (Step P3) of test-audit-technical-seo when scope is **national** and a content hub architecture exists in the IA."
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:64 "### P2-P4. Generate Meta Tags + Schema (scope-dispatched)"
kind: contradiction
note: Phase table attaches the Extra content-cluster-mapping column to the P2-P4 meta/schema block; the leaf self-scopes to P3. Unclear whether P3 sits inside the P2-P4 block or is a distinct step.

S3-02 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:107 "Invoke during Planning Mode (Steps P2-P3) of test-audit-technical-seo."
B: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md:109 "Invoke during Planning Mode (Steps P2-P4) of test-audit-technical-seo when scope is **ECOMMERCE**."
kind: contradiction
note: Two When-to-Use step ranges disagree on whether meta-tag generation spans P2-P3 or P2-P4; schema leafs all say P4. Depends on whether the P2-P4 label covers the whole meta+schema block.

S3-03 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md:52 "- **Optimal:** 150-160 characters"
kind: contradiction
note: Known example, verified live; library line 46 also states 150-160 as a validation check. National descriptions at 140-149 chars pass the leaf and fail the library criterion.

S3-04 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:176 "- [ ] Description lengths are 150-160 characters"
kind: contradiction
note: The planning-mode checklist is unscoped, so national outputs at 140-149 chars fail it; the leaf's own validation line 184 repeats the 140-155 range against the same checklist item.

S3-05 | class: look-alike | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:162 "- Length: 140-155 characters optimal (hard max: 155)"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:152 "- Length: 150-160 characters optimal"
kind: contradiction
note: Route-specific split: the local leaf scopes 150-160 and the national leaf scopes 140-155, each applying to its own scope. The real collisions with shared criteria are S3-03 and S3-04.

S3-06 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md:125 "National sites use **Organization** (not LocalBusiness) as the root entity. The Organization schema appears in full on the homepage and is referenced by `@id` on inner pages."
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:130 "Google processes structured data **page-by-page** — it cannot resolve cross-page `@id` references. Every page must therefore include the organization/business entity schema alongside its page-specific schema, so that all `@id` references are resolvable within the same `@graph`."
kind: contradiction
note: schema-recommendation.md:105 declares itself the authoritative source and states Google cannot resolve cross-page @id; the national leaf prescribes exactly that pattern.

S3-07 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:131 "| `[Home_URL]#organization` | Organization (full) | HOME page only |"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:398 "- [ ] **Self-Contained Check:** Does every template include the organization entity on-page (not just a bare `@id` ref)?"
kind: contradiction
note: The ecommerce leaf defines the org on HOME only and validates homepage-only at line 250; the local leaf and libraries/schema-structured-data-guide.md:114 require the org entity on every page.

S3-08 | class: true | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md:136 "| `[Home_URL]#organization` | Organization (full) | HOME page only |"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:182 "- [ ] No cross-page `@id` references in generated templates"
kind: contradiction
note: The planning checklist also requires every page schema be self-contained (line 181); the national leaf's homepage-only org design fails both checklist items.

S3-09 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:150 "| FUNCTIONAL | WebPage | None | Cart, checkout, account, search results. Apply `noindex` — no rich schema needed. |"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:249 "- [ ] BreadcrumbList recommended on all pages"
kind: contradiction
note: Internal conflict in one file: BreadcrumbList is a rich-results schema recommended for all pages (also section 6, all pages), yet FUNCTIONAL pages get none. Unclear whether BreadcrumbList counts as rich schema here.

S3-10 | class: unsure | flags: byte-stable
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:51 "- `D2C` or `marketplace` or `B2B Commerce` with product catalog → **ECOMMERCE** scope"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:21 "    description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)"
kind: stale-fact
note: P0 detection also names B2B2C (line 50); the shared input enumeration omits B2B2C and B2B Commerce. This frontmatter description is duplicated verbatim across all six planning leaves, so a fix touches all of them.

S3-11 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:48 "2. Extract all pages with their template types (HOME, LOCATION, SERVICE, SERVICE-LOCATION, CUSTOM, SECONDARY)"
B: .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md:166 "| SERVICE-AREA | - | ✓ | LocalBusiness (compact) + Service + areaServed:AdministrativeArea |"
kind: stale-fact
note: The local template taxonomy includes SERVICE-AREA and SERVICE-AREA-COMBO (line 167) absent from the batch enumeration; may be intentionally illustrative, and other scopes use different type sets.

S3-12 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md:177 "The `## Summary` table in the emitted `meta-mapping.md` is generated by running `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta-mapping.md path>` after writing the mapping."
B: .claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:109 "bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest_path] [candidate_assignments_path] test-meta-tag-batch --batch-type meta-tags"
kind: stale-fact
note: The script exists at the quoted path, but every other invocation in the skill runs bun; node is only stale if bun is the sanctioned runner. Identical node line at meta-tag-generation.md:161 and ecommerce-meta-tag-generation.md:178.

S3-13 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:89 "**Skip to Output section for deliverable format.**"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:133 "## Output"
kind: stale-fact
note: The planning phase file ends at line 89 and has no Output section; the only one in the skill lives in the validation phase file. Looks like a dangling pointer from when the phases were split.

S3-14 | class: unsure | flags: none
A: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:144 "**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[project]-planning.md`"
B: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:155 "**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[domain].md`"
kind: contradiction
note: Two filename conventions in one section, reconcilable as planning-vs-validation naming, but no rule states that, and handoff.outputs.log_path overrides both anyway.

clean: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md
clean: .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md
clean: .claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md
