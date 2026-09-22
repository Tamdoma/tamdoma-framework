# Brief: frontmatter-kind-enum

## What
`.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` `properties.kind.enum` holds exactly the 14 values of `CANONICAL_PAGE_KINDS` from `scripts/content-weaver-contract.ts`, and a test in `test/content-weaver-contract.test.ts` asserts the two are equal, so a `local_qa` page of kind `question_detail`, `topic_cluster` or `geo_cluster` passes post-weave front-matter validation.

## Why
The schema lists 11 kinds while the contract exports 14, so every `local_qa` page except `home` and `about` fails `subroutines/validation/post-weave.md:61`, and an agent under pressure may substitute an in-enum kind and corrupt page-kind data downstream (Tamdoma/tamdoma-framework#37).

## Done-criteria
1. `properties.kind.enum` in the schema file equals `CANONICAL_PAGE_KINDS` in content and order.
2. A test in `test/content-weaver-contract.test.ts` reads the schema file and asserts its `kind` enum deep-equals `CANONICAL_PAGE_KINDS`; the test fails when one value is removed from either side.
3. A front-matter object with `kind: "question_detail"` and the other required fields validates against the schema in that test.
4. `bun test ./.claude/skills/write-satellite-content/test/` passes.

Credentials: none.
