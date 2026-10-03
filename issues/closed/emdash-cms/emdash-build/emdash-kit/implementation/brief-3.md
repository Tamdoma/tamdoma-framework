# Brief U3: block map generator and labels

## 1. Goal

Generate `block-map.json` from the section-shape contract with a `--check` mode, and ship the en/hr label catalogs. Plan decisions D2, D10 plus note N1; acceptance AC3.

## 2. Numbered acceptance criteria

- U3.1: `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts` reads `SECTION_SHAPE_VOCABULARY` from `.claude/skills/_shared/schemas/section-shape-contract.ts` as its sole source and writes `kit/emdash/block-map.json` with one row per role (13 rows): `{ role, blockType, pageFields, fields: [{ name, type, required, markdown? }] }`. `hero` has `blockType: null`, page fields, and `fields: []`; every other role has `blockType` equal to the plain role string (N1, for example `body-prose`).
- U3.2: Field mapping is exactly: take each contract `fields` path, drop the exact path `blocks[].shape`, take the leaf segment (after the last `.`, `[]` stripped), dedupe by leaf name. Drops: `related-links` drops `*href`, `child-listing` drops `*href`, `service-area-grid` drops `*links`. Types: leaf `media_path` becomes `{ type: "image" }` plus a sibling `{ name: "<leaf>_alt", type: "string" }`; leaves in `{ body, content, answer, description, text }` get `markdown: true`; everything else is `{ type: "text" }` (strings elsewhere are `{ type: "string" }` only for `_alt` siblings and `label`-style short fields: `label`, `title`, `headline`, `ctaText`, `ctaHref`, `quote`, `attribution`, `question`, `step`, `slot`, `county`, `value`). A field is `required` iff its path's top segment (before `.` or `[`) is in the role's `required_fields`.
- U3.3: `bun .../generate-emdash-block-map.ts --check` exits 0 when the committed map equals regenerated output and non-zero after a one-line hand edit. A golden test pins the full 13-row output; tests also assert the five shape rules (one row per role, hero page-fields, `_alt` siblings, Markdown item text, text-only rows for the three listing roles).
- U3.4: `kit/emdash/labels/en.json` and `kit/emdash/labels/hr.json` are flat maps keyed by block/field slug covering every row `blockType` and field name in the map.

## 3. Read-first list

- `plan.md` D2, D10, N1, AC3 (leaf folder, read-only reference)
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `.claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` CLI style (`--check` flag, exit codes, usage on wrong args).

## 4. Change list and needed interfaces

This unit owns (no prerequisites): `scripts/generate-emdash-block-map.ts`, `kit/emdash/block-map.json`, `kit/emdash/labels/en.json`, `kit/emdash/labels/hr.json`, `test/emdash-kit/block-map.test.ts` (all under `.claude/skills/dev-build-astro/`).

The mapping table in U3.2 is the contract; document it verbatim in the generator header. Consumed output for `emdash-conversion`: the committed map plus labels; record the row count and the hero/pageFields shape in the report.

## 5. Do-not, reasons and exceptions

- Do not derive slugs in the generator: slug derivation lives solely in `toSchemaSlug` (N1). Exception: none.
- Do not hand-edit `block-map.json`: it is generated output, and `--check` must fail on drift. Exception: none; change the generator.
- Do not read any source besides the contract: a second source reintroduces drift. Exception: none.
- Do not touch other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no slug logic here; map is generated; contract is the only input; own files only; mismatches come back to A.

## 6. Ordered steps

1. Write `block-map.test.ts` first (golden output built by hand from U3.2 for at least 3 roles plus all five shape-rule assertions), run red. (~5 files, under 24 turns.)
2. Implement the generator (default writes the map, `--check` compares and exits), run the golden green for all 13 roles.
3. Prove `--check` both ways from the shell (exit 0; temp-copy hand edit exits non-zero).
4. Write both label catalogs covering every slug, extend the test to assert coverage, run green, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` and `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U3.1-U3.4 hold with pasted results, including both `--check` exits.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
