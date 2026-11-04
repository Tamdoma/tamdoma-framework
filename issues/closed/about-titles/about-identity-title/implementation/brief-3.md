# Brief W2.U2 — frozen-persona staging (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u3`
(run `bun install --frozen-lockfile --backend=copyfile` there before tests).

## 1. Goal

Land plan decision D9's staging half: `stagePersonasFor` in
`record-expectations.ts` shapes personas to each frozen bundle's persona
schema so old renderers validate the live generator's output. Today it
filters top-level keys against `schema.properties`; once
`editorial_identity.about_title` exists on emitted personas, old frozen
schemas (whose `editorial_identity` is `additionalProperties:false`
without `about_title`) reject the staged copy and every old-version
expectation run halts. Shape `editorial_identity` (and any nested object
whose frozen schema is closed) to the frozen schema, the same way the
top level is shaped.

## 2. Numbered acceptance criteria

1. `stagePersonasFor` produces a staged persona that validates against
   each frozen bundle's `persona.schema.json`, including a persona that
   carries `editorial_identity.about_title` (the field is stripped for
   bundles whose schema lacks it).
2. Every field the bundle reads (`persona_id`, `business_name`,
   `brand_archetype`, `temperament`, `editorial_identity`'s five old
   fields) survives unchanged when the frozen schema admits it.
3. Original bytes are still restored after render (existing behavior,
   unchanged).
4. If the frozen schema's `editorial_identity` is open
   (`additionalProperties` absent/true), `about_title` is kept — the
   shaping is schema-driven, not a hard-coded strip.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` —
  `stagePersonasFor` (:468-494, filters top-level keys against frozen
  `schema.properties` and rewrites `_schema_version`), its two call
  sites (:616, :892 — both `packageMode ? new Map() : stagePersonasFor(...)`),
  `readJson` helper.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` —
  `buildFixtureSites` emits personas with the live generator.
- A frozen bundle's persona schema for reference:
  `.claude/skills/dev-render-satellite/test/fixtures/renderers/<v>/assets/.claude/skills/arch-define-entity/data/persona.schema.json`
  (list the versions dir; oldest bundles predate `editorial_identity`
  or mark it `additionalProperties:false`).
- `.claude/skills/arch-define-entity/data/persona.schema.json` (lane
  HEAD) — the live shape, optional `about_title` (W1.U1 landed it).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: W1.U1's schema field is already on the
lane HEAD; this unit is independent of W2.U1.

Paths this unit owns:

- `.claude/skills/dev-render-satellite/test/record-expectations.ts`
  (`stagePersonasFor` and any small helper it needs — keep it local).

Interface: none exported — the helper's signature stays
`(versionDir, siteRoots) => Map<string, string>` (original-bytes map).

Suggested minimal shape (smallest correct diff wins): inside
`stagePersonasFor`, after filtering top-level keys, for each object-typed
`properties.<k>` in the frozen schema that has
`additionalProperties: false`, filter the staged value's keys against
that nested schema's `properties` (drop when the staged value is not a
plain object; recurse is NOT needed — `editorial_identity` has no
nested objects). If the file already has a general "shape value to
schema" helper, reuse it.

Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, expectation JSON, or frozen bundle —
  `record-expectations.ts` is recorder machinery, not a test file; the
  frozen schemas and `renderer-expectations/*.json` are inputs/outputs
  owned by other units. Exception: none.
- Do NOT change `stageContactPairsFor`, `renderAllAndHash`, or the
  package-mode path — package bundles read personas raw. Exception:
  none.
- Do NOT alter what `_schema_version` is stamped to — it mirrors the
  frozen const today. Exception: none.
- Do NOT run `--record` — re-recording is wave 3 after fixture bytes
  land. Exception: none.
- Return a mismatch (named requirement + evidence + smallest brief
  correction) instead of changing scope; the exception is a revised
  brief from A.

Restated: one helper edit inside the recorder file; no test/expectation/
bundle edits; no re-record runs; mismatches returned not worked around.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Inspect two frozen bundles' persona schemas — confirm
   `editorial_identity.additionalProperties === false` in at least one
   and note whether any bundle's schema lacks `editorial_identity`
   entirely (top-level filter already handles that).
3. Implement nested shaping in `stagePersonasFor` (criteria 1,2,4).
4. Prove it: run the verify-side path for one frozen version
   (`--record` is forbidden, but a read-only verification run or a
   scratch invocation of `stagePersonasFor` over a seeded persona with
   `about_title` + the oldest versionDir is fine — a throwaway script,
   not committed). Show the staged persona validates where it failed
   before.
5. Run the targeted test files named below.
6. Commit `record-expectations.ts` alone.

Advisory size: 1 file, about 10 turns.

## 7. Commands

- `akrogon run-check --name staging -- bun test ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts`
- `akrogon run-check --name frozen-titles -- bun test ./.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts`

If either file does not exist, substitute the closest renderer test
(`ls .claude/skills/dev-render-satellite/test/*.test.ts` and pick those
exercising `stagePersonasFor`'s render path) and name the substitution
in the report.

Cite each printed `check <name>: <exit> <path>` line in the report.
Do NOT run `akrogon verify` or the full changed-tests command — A owns those.

## 8. Done-when, evidence and report

- Targeted commands exit 0; scratch validation shows a persona carrying
  `about_title` validates against a frozen schema lacking the field
  (paste the before/after of the staged shape, not the whole file).
- One commit touching only `record-expectations.ts`; return the commit
  id.
- Commit message: `feat(about-identity-title): shape editorial_identity
  to frozen persona schemas` (or similar); no Test-Change trailer
  (recorder machinery is not a test file under the path rule — verify
  against `src/test-files.ts` in the installed akrogon if unsure, and
  say which you found).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
