# Plan: frontmatter-kind-enum

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md. No brief/design conflict found.

## Decisions

- **D1 — Enum edit**: Append `question_detail`, `topic_cluster`, `geo_cluster` to `properties.kind.enum` in `data/page-frontmatter.schema.json`, in `CANONICAL_PAGE_KINDS` order, touching only that array. 11 → 14 entries.
- **D2 — Test style**: Add `assertTest` block(s) in `test/content-weaver-contract.test.ts` using the existing `readJson` helper (`fs.readFileSync` + `JSON.parse`, repo root relative). No `Bun.file`, no new helper.
- **D3 — Equality assertion**: `assert.deepEqual(schema.properties.kind.enum, [...CANONICAL_PAGE_KINDS])` in one assertion. Covers content and order (criterion 1 + 2 first clause). The "fails when one value removed from either side" clause is a property verified by mutation during implementation, not a second committed test.
- **D4 — Criterion 3 validator**: Use the `Ajv2020` instance pattern already in the test file (`new Ajv2020({ allErrors: true, strict: false, validateFormats: false })`), compile the frontmatter schema, validate a full front-matter object with `kind: "question_detail"`. The design's enum-membership fallback is not needed: a validator exists.
- **D5 — Fixture object**: Full required-field object per schema `required`: `slug` matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `kind: "question_detail"`, non-empty `title`, `meta_description` 1–180 chars, non-empty `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`. No `placed_links` (schema `not.required`).
- **D6 — Exclusions (locked)**: No change to `scripts/content-weaver-contract.ts`, `arch-differentiate-satellite-anatomy`, `subroutines/validation/post-weave.md`, `kit/quickref.md`, or any other schema property. No build-time generation of the schema (foreclosed fork in `forks/enum-source.md`).

## Read-first

- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` — the `kind` enum (11 entries, target of D1)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:8-23` — `CANONICAL_PAGE_KINDS` (14 entries, source of truth)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — `assertTest`/`readJson`/`Ajv2020` patterns to reuse
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` — step 2 validates front matter against the schema
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json` — sitemap `page_kind` enum lockstep precedent (already deep-equal to `CANONICAL_PAGE_KINDS`)
- `issues/chart/satellite-page-kind-enum/forks/enum-source.md` — locked fork: equality pinned by test, no generation
- `learnings/LESSONS.md` — `bun test` needs `./` path prefix (2026-09-13)

## Interfaces

- `CANONICAL_PAGE_KINDS` from `scripts/content-weaver-contract.ts` — readonly 14-tuple, imported in test via existing `require`.
- `data/page-frontmatter.schema.json` `properties.kind.enum` — string array read from disk via `readJson`.
- `Ajv2020.compile(schema)` / `validate(data)` — already a test dependency, reused for criterion 3.

## Acceptance criteria

1. Schema `properties.kind.enum` equals `CANONICAL_PAGE_KINDS` in content and order.
2. Test in `test/content-weaver-contract.test.ts` reads the schema file and asserts deep equality; fails when one value is removed from either side.
3. A front-matter object with `kind: "question_detail"` plus required fields validates against the schema in that test.
4. `bun test ./.claude/skills/write-satellite-content/test/` passes.

Credentials: none. No env vars named by brief or design; no presence check required.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` | `kind.enum` gains the 3 missing kinds in canonical order (AC1) |
| 2 | `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | New `assertTest` deep-equals schema enum to `CANONICAL_PAGE_KINDS` (AC2) |
| 3 | `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | Same or second `assertTest` validates a `question_detail` front-matter object via Ajv (AC3) |

No agent or human doc is affected; owned surfaces are the schema enum and test assertions only.

## Verification

1. `bun test ./.claude/skills/write-satellite-content/test/` — passes (AC4; note `./` prefix per 2026-09-13 lesson).
2. Mutation A: temporarily delete one entry from schema `kind.enum`, rerun the suite, confirm the new test fails; restore.
3. Mutation B: temporarily assert against `CANONICAL_PAGE_KINDS.slice(0, 13)` (or drop one constant entry), rerun, confirm failure; restore. Proves AC2 second clause on both sides.
4. Confirm the `question_detail` Ajv validation passes inside the suite (visible as its `ok -` line), and confirm no other file changed via `git --no-pager status --short`.

## Open limitation

Equality is pinned at test time only. Between test runs the schema and the constant can drift silently; the locked fork explicitly forecloses build-time generation, so the pin depends on the suite running.
