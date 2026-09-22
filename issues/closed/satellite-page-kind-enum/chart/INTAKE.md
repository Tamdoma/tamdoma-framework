# Intake: satellite-page-kind-enum

## Scope
One leaf: make `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` `properties.kind.enum` equal `CANONICAL_PAGE_KINDS` and pin the equality with a test. Direct item, immediate handoff.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#37

## Source: Tamdoma/tamdoma-framework#37
# write-satellite-content front-matter schema rejects the three local_qa page kinds, blocking every local_qa site at the content-weave phase

Source: Tamdoma/tamdoma-framework#37
URL: https://github.com/Tamdoma/tamdoma-framework/issues/37

Unverified intake.

## Observation

`.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` declares `properties.kind.enum` with only 11 values:

`home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`

It omits `question_detail`, `topic_cluster` and `geo_cluster`.

Those three kinds are reported as canonical elsewhere in the same blueprint:

- `CANONICAL_PAGE_KINDS` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` lists all 14, including the three missing ones.
- The producing skill's own `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json` declares the same 14 at the network level, and maps the `local_qa` site type to `['home', 'question_detail', 'topic_cluster', 'geo_cluster', 'about']`.

Reported consequence: `arch-differentiate-satellite-anatomy` emits a sitemap whose page kinds `write-satellite-content` then refuses to validate. The two schemas disagree inside one blueprint.

Reported impact: any `local_qa` site is blocked at the content-weave phase. In the affected run, 38 of one site's 40 pages had no legal `kind` value — every page except `home` and `about`. The reporter notes that an agent under pressure to emit valid front matter may substitute an in-enum kind instead, which corrupts the page-kind data later phases and the network audit depend on, so the failure can pass as success.

## Location

Tamdoma framework, `satellite-network` blueprint, `per-site-content-weave` phase, skill `write-satellite-content`.

File: `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json`

Reported as framework-owned and present upstream:

```
git show refs/remotes/tamdomasource/HEAD:.claude/skills/write-satellite-content/data/page-frontmatter.schema.json
```

returns the 11-value enum.

## Reproduction

Run the `satellite-network` blueprint with any site whose `site_type` is `local_qa`. At the content-weave phase, validate any emitted page's front matter against `page-frontmatter.schema.json`. Pages of kind `question_detail`, `topic_cluster` or `geo_cluster` fail validation.

Reported frequency: reproduces on every `local_qa` site — two in the affected network, 70 pages between them.

## Expected behavior

The front-matter schema's `kind` enum should match `CANONICAL_PAGE_KINDS` exactly, all 14 values.

## Urgency

Reported as blocking for any operator using the `local_qa` site type, and silently data-corrupting if worked around rather than fixed.

Known workaround, applied downstream: add the three missing values to the enum. The reporter states that after this change the skill's own contract test suite passes and both `local_qa` sites wove correctly with their true sitemap kinds. The downstream edit is local only and is expected to be lost on the next framework update, so the reporter considers the fix to belong upstream.

## Agent findings
(A, verified 2026-09-22) `page-frontmatter.schema.json:23-37` holds 11 values. `scripts/content-weaver-contract.ts:8-23` exports 14. `subroutines/validation/post-weave.md:61` validates every page against the schema, so every `local_qa` page except `home` and `about` fails post-weave. `arch-differentiate-satellite-anatomy/data/sitemap.schema.json:99-101,417-418` maps `local_qa` to the three missing kinds. No existing test compares the schema enum to the constant (`test/content-weaver-contract.test.ts` uses `question_detail` only as a page_kind at :257,264). Report confirmed in full.
