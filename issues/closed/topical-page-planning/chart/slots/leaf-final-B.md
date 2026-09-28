## R1 · Title rules remain undefined outside the record-backed kinds

Earlier R1 is only partly resolved. `page-records.brief.md:16` still deletes `titleize` globally. Criterion 1 supplies records for four kinds, and criterion 4 supplies QA titles. Neither defines titles for `service`, initial `blog_post`, `about`, `contact`, `service_city`, `geo_cluster` or `provider_review`. They currently share `display_title: titleize(rawSlug)` at `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:479`. The parent rules were settled, but this title-source choice was dropped without a reason.

Replace the title-removal sentence in criterion 4 with:

> Record-backed pages take titles from their records. QA questions take titles from question text and topic clusters take titles from topic text. Remove title-from-slug for those kinds. Other kinds retain their current display-title rules. Do not delete their shared title helper until those callers have an explicitly specified replacement.

If global removal is intended, record those remaining title sources before handoff instead of leaving the implementer to invent them.

## R4 · The shared validator still conflates pool validation and appended-record validation

Earlier R4 requested separate validation contexts, and R6 requested the root blog post's group value. Both remain unspecified. `page-records.brief.md:14` gives the shared validator parent-record and group-minimum checks. `appended-page-records.brief.md:15` requires every new idea to pass it, while line 16 permits a blog post directly under `/`. That root has no group-bearing parent record under `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json:10`. The required `group` value at appended criterion 1 is undefined for this allowed case. An individual appended record also cannot establish the research pool's minimum child counts.

Replace the validator interface in both designs and the corresponding criteria with:

> Share the record-value checks for subject, title, slug form, reserved slugs and copy bans. Pool build separately validates research provenance, routing metadata, parent references, group minimums and combined inventory size. Append planning validates uniqueness against the reserved network inventory and resolves an article's group against that site's persisted sections. Research pool minimums do not apply to an individual appended idea. A root-parented `blog_post` has `group: null` and requires no group-bearing section. An `article` requires a nonempty group. The idea schemas and types encode that distinction. Test one appended article without requiring a new batch of sibling records, and a root-parented blog post with a null group.
