# Brief-1: frontmatter-kind-enum schema + test (single unit)

## 1. Goal

`data/page-frontmatter.schema.json` `properties.kind.enum` holds exactly the 14 `CANONICAL_PAGE_KINDS` in order, pinned by a test that also validates a `question_detail` front-matter object. Plan decisions D1–D6.

## 2. Numbered acceptance criteria

1. Schema `kind.enum` deep-equals `CANONICAL_PAGE_KINDS` in content and order (11 → 14 entries).
2. `test/content-weaver-contract.test.ts` reads the schema from disk and asserts the deep equality; a temporary removal of one value on either side makes the test fail (mutation evidence pasted, then restored).
3. The test validates a full front-matter object with `kind: "question_detail"` against the schema via Ajv and passes.
4. `bun test ./.claude/skills/write-satellite-content/test/` passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` (target enum)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` lines 1–30 (`CANONICAL_PAGE_KINDS`, already `require`d by the test)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — copy the existing `assertTest("canonical page kinds stay lockstep ...")` block and the `readJson`/`Ajv2020` patterns
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reuse before writing)
- Open the grounding index only if this list has a gap.

## 4. Change list and needed interfaces

- `data/page-frontmatter.schema.json`: append `question_detail`, `topic_cluster`, `geo_cluster` to `properties.kind.enum`, in this order, after `topic_hub`. No other key changes.
- `test/content-weaver-contract.test.ts`: add `assertTest` block(s):
  - `const schema = readJson(".claude/skills/write-satellite-content/data/page-frontmatter.schema.json")`, then `assert.deepEqual(schema.properties.kind.enum, [...CANONICAL_PAGE_KINDS])`.
  - `const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false })`, `ajv.compile(schema)`, validate object: `slug: "why-short-cycling"`, `kind: "question_detail"`, `title`, `meta_description` (1–180 chars), `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id` (all non-empty strings); assert valid, no `placed_links` key.
- Interfaces: `CANONICAL_PAGE_KINDS` (already imported), `readJson(relativePath)` (existing helper), `Ajv2020` (already required).

## 5. Do-not, reasons and exceptions

- Do not edit `scripts/content-weaver-contract.ts` (the constant is the source of truth; the schema follows it).
- Do not edit `arch-differentiate-satellite-anatomy`, `subroutines/validation/post-weave.md`, `kit/quickref.md`, or any other schema property (locked exclusions, D6).
- Do not add helpers, `Bun.file` reads, or new validator deps (existing `readJson`/`Ajv2020` cover it; smallest diff wins).
- Do not generate the schema from the constant at build time (foreclosed fork).
- Do not weaken an acceptance criterion or change scope/interface on your own; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: the constant is truth, exclusions are locked, existing patterns suffice, generation is foreclosed, scope changes need B. Exception restated: only a revised B brief authorizes deviation.

## 6. Ordered steps

1. Test first (AC2, AC3): add the `assertTest` block(s) to `content-weaver-contract.test.ts`. Run the targeted command → expect RED (schema still has 11). Paste the failure.
2. Schema fix (AC1): append the 3 kinds. Rerun → expect GREEN. Paste the `ok -` lines.
3. Mutations (AC2 second clause): temporarily delete one entry from the schema enum → rerun → confirm fail → restore; temporarily change the assertion to `CANONICAL_PAGE_KINDS.slice(0, 13)` → rerun → confirm fail → restore. Paste both failures and the final green run.
4. Run the `test_changed` command from section 7. Repair within this brief if red.

Advisory size: about 2 files and under 8 turns (each file costs a read, an edit, a test run). Work clearly beyond this returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted (red/green + AC4):

```bash
bun test ./.claude/skills/write-satellite-content/test/
```

Changed tests (run after green):

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

No other suite; B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold, both mutations demonstrated fail-then-restored, `test_changed` is green, and `git --no-pager status --short` shows only the two intended files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
