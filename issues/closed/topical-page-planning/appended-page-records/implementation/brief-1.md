# Brief U1: new_article record shape in types and schemas

## 1. Goal

Land plan D1: `new_article` carries `subject`, `title`, `slug`, `group` with the article/blog_post split, in the TS type plus both JSON schemas (C1 groundwork for U2/U3/U4).

## 2. Numbered acceptance criteria

1. `UpdateIdea` splits `new_article` into two variants (section 4); `update-cycle.test.ts` passes with its helper returning the new shape.
2. `ledger.schema.json` accepts an article idea with string group and a blog_post idea with null group, and rejects article-with-null, blog_post-with-string, and missing `subject`; new assertions in `ledger-schema.test.ts` prove all five.
3. `drip-suggestions.schema.json` `$defs/new_article` enforces the same split; a pasted `bun -e` ajv probe proves one accept per variant plus one rejection per mismatch (article-null, blog-string).

## 3. Read-first list

- Plan D1 plus Interfaces in `plan.md` under the leaf folder
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (current `UpdateIdea`)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` lines 831-880 (`update_idea` def)
- `.claude/skills/write-satellite-publish-cadence/data/drip-suggestions.schema.json` (`$defs/new_article`)
- Copy pattern: existing `oneOf` entries in `ledger.schema.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the 3 source files above plus `test/update-cycle.test.ts` (helper only) and `test/ledger-schema.test.ts` (fixture plus new assertions). Prerequisites: none. No shared test resource. Consumed by U2/U3/U4 as the frozen shape.

Binding shape (copy verbatim):

```ts
export type UpdateIdea =
  | { kind: 'new_article'; idea_id: string; subject: string; title: string; slug: string; page_kind: 'article'; group: string; rationale: string }
  | { kind: 'new_article'; idea_id: string; subject: string; title: string; slug: string; page_kind: 'blog_post'; group: null; rationale: string }
  | { kind: 'refresh'; idea_id: string; slug: string; source_body_sha256: string; angle: string; rationale: string }
  | { kind: 'internal_link'; idea_id: string; slug: string; source_body_sha256: string; target_slug: string; anchor_text_options: string[] }
  | { kind: 'outbound_authority'; idea_id: string; slug: string; source_body_sha256: string; target_url: string; anchor_text_options: string[] }
  | { kind: 'dilutor_refresh'; idea_id: string; replace_url: string; candidate_urls: string[] };
```

- Ledger schema: replace the single `new_article` entry in `update_idea.oneOf` with two entries. Article entry: `page_kind: {const: article}`, `group: {type: string, minLength: 1}`, plus `subject/slug` `{type: string, minLength: 1}`; required adds `subject, slug, group`. Blog entry: `page_kind: {const: blog_post}`, `group: {type: null}`, same subject/slug. Both `additionalProperties: false`. No slug pattern in schema (code check owns it).
- Drip schema: same split inside `$defs/new_article` via `oneOf`, keeping `topic_tags`, `rationale`, `provenance` untouched on both branches.
- Test helper `articleIdea()` returns `{ kind: 'new_article', idea_id, subject: 'Subject '+id, title: 'Title '+id, slug: 'slug-'+id, page_kind: 'blog_post', group: null, rationale: 'r' }`. Ledger fixture idea becomes blog_post with `subject/slug/group:null`.

## 5. Do-not, reasons and exceptions

- Do not touch `run-drip-cadence.ts`, `network-plan.ts`, `prepare-briefs.ts`, `update-units.ts`, or any doc: U2/U3/U4/U6 own them; touching them causes cherry-pick conflicts.
- Do not add a slug pattern to either schema: the record-value check owns slug form (single source).
- Do not change any other idea kind or any `page_kind` enum outside `new_article`: scope is the record shape only.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay untouched because parallel waves share the lane; slug form stays in code because duplication is the defect class; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Update the two test files to the section 4 shape plus the five new ledger assertions, and watch them fail (criteria 1-2).
2. Split the TS type to green `update-cycle.test.ts` (criterion 1).
3. Split both schemas to green `ledger-schema.test.ts` and the ajv drip probe (criteria 2-3).
4. Run section 7 commands; repair only this unit's files. About 5 files, under 20 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun test ./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts
bun test ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts
bun run hooks:parity && bun run contracts:verify
```

Plus one inline ajv probe for the drip schema (write it with `bun -e`, paste the result). Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with section 7 commands pasted green. Report the ajv probe output verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
