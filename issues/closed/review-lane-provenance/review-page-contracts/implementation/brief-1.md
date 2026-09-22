# Brief 1: arch-discover-page-schema data files (template, mapping, slots, schema, fixtures)

## 1. Goal

Replace the fabricated reviewer/rating schema shape with Organization + WebPage/about-LocalBusiness and delete the reviewer pool. Plan decisions D1, D2, D3 (data half).

## 2. Numbered acceptance criteria

1. `templates/review-provider.json` `@graph` is exactly two nodes: Organization publisher (`@id` `{{site.base_url}}#publisher`, name `{{persona.business_name}}`, url `{{site.base_url}}/`) and WebPage (`@id`/`url` from `{{site.base_url}}{{page.path}}`, `name` `{{page.display_title}}`, `about` an inline `{"@type": "LocalBusiness", "name": "{{provider.name}}", "url": "{{provider.website}}"}`, `description` `$ref content-weaver:page_description`). No `Review`, `Person`, `reviewRating`, `reviewBody`, `#review`, `#reviewer`, or `seeded.review.author.name` string remains.
2. `mapping.json` review `provider_review` cell is `top_entity: Organization`, `entities: ["Organization", "WebPage", "LocalBusiness"]`; `forbidden_entities_per_site_type.review_or_comparison` gains `{"type": "Review", "scope": "any_depth", "exceptions": []}` and `{"type": "Person", "scope": "any_depth", "exceptions": []}`; the LocalBusiness entry keeps `top_level` scope with its exception path changed to `payload[*].about`. Topn_list and comparison cells untouched.
3. `slots.md` and `schema.schema.json` slot enum drop `content-weaver:review_rating_value`; `name-pools/reviewers/` is deleted; `knownSchemaType` keeps `Review`/`Person`.
4. `fixtures/examples/review_or_comparison.example.json` provider_review page regenerated in the new shape with a real provider website URL distinct from the satellite URL, no Review/Person/rating nodes; the file validates against `schema.schema.json` (ajv draft 2020-12).
5. The five-pattern grep over the touched data files returns nothing: `grep -rn "reviewRating\|review_rating_value\|#reviewer\|REVIEWER_POOL\|name-pools/reviewers" templates/review-provider.json mapping.json slots.md schema.schema.json fixtures/examples/review_or_comparison.example.json` from the skill dir (SKILL/process/entity-intake still match until brief-2).

## 3. Read-first list

- `.claude/skills/arch-discover-page-schema/templates/review-provider.json`
- `.claude/skills/arch-discover-page-schema/mapping.json` (review cells, forbidden list)
- `.claude/skills/arch-discover-page-schema/slots.md`
- `.claude/skills/arch-discover-page-schema/schema.schema.json` (slot enum only)
- `.claude/skills/arch-discover-page-schema/fixtures/examples/review_or_comparison.example.json` (provider_review page)
- Copy pattern: `.claude/skills/arch-discover-page-schema/templates/review-comparison.json` (Organization + WebPage shape).
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- Rewrite `templates/review-provider.json` per criterion 1 (keep `template_id: review-provider`, `page_kind: provider_review`).
- Edit `mapping.json` per criterion 2 (JSON only).
- Delete one line in `slots.md`; delete one enum entry in `schema.schema.json`; `rm -rf name-pools/reviewers/`.
- Regenerate the `sunward-air-review` page in `fixtures/examples/review_or_comparison.example.json`: entities `["Organization", "WebPage", "LocalBusiness"]`, Organization publisher, WebPage with `about: {"@type": "LocalBusiness", "name": "Sunward Air", "url": "https://www.sunwardair.example/"}`, page_description `$ref`. Keep `_schema_version`, hash, other pages byte-identical.
- No new interfaces. No code.

## 5. Do-not, reasons and exceptions

- Do not touch SKILL.md, process.md, or entity-intake.md (brief-2 owns them); reason: split ownership avoids edit collisions; exception: none.
- Do not remove `Review`/`Person` from `knownSchemaType`; reason: schema generality, minimal diff per D3; exception: none.
- Do not touch any other template or fixture; reason: locked scope excludes other site types; exception: none.
- Do not change scope or interfaces on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: docs belong to brief-2, enums stay, other templates stay, and any scope/interface surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Rewrite the template (criterion 1); verify by rendering mentally against `review-comparison.json` field conventions.
2. Edit mapping, slots, schema enum; delete the reviewers dir (criteria 2-3).
3. Regenerate the example provider_review page (criterion 4).
4. Validate the example against the schema with a throwaway ajv run and paste the result (criterion 4); run the criterion-5 grep.
5. Run section 7 command.

Advisory size: about 6 files and under 24 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted grep output, pasted ajv validation output, and pasted section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
