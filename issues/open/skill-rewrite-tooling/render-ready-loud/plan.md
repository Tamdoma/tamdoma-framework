# Plan: render-ready-loud

Slot A synthesis integrating positions-A, positions-B, rebuttal-A and rebuttal-B. Both forks resolved in B's favor on verified evidence; remaining synthesis choices settled below.

## Decisions

- D1. Export `standardPageSlugs(skillPath: string = iaSkillPath): Set<string>` and `export class RenderReadyTableError extends Error`. The parameter is named `skillPath` to avoid shadowing the module constant; the `:39` call stays `standardPageSlugs()`. The path constant itself is NOT exported — the proof harness passes its own checkout paths (rebuttal-B).
- D2. One error class with a `reason` field, discriminated union: `'missing-marker' | 'missing-table' | 'malformed-table' | 'unparseable-row' | 'no-slugs'`. Message contains the file path and the failing condition; exact prose is not pinned by tests.
- D3. The classification table must follow the `**Classification rules:**` marker with only blank lines between. Any other content before the first `|` line → `missing-table`. This removes the silent path where prose plus a later unrelated table is parsed (both slots verified live).
- D4. The first two `|` rows are validated as header + Markdown separator before the named header skip applies: header must split to exactly 2 cells; separator cells must match `/^:?-{3,}:?$/` after trim (permits `---`, `:---`, `---:`). Failing either → `malformed-table`. This checks that the skipped rows really are headers, not a new skip rule.
- D5. Every remaining row must split to exactly 2 cells — more or fewer → `unparseable-row` (today's `slice(1,3)` silently truncates extra cells and TypeErrors on missing ones). Skip rules in order: `pageType.includes('Named template')`; `condition === 'When uncertain'` (exact, trimmed). Any non-skipped row yielding no slug via the existing list-match / `pages?`/`Homepage`-suffix extraction → `unparseable-row`. Zero slugs after all rows → `no-slugs`.
- D6. Extraction regexes, `slugify`, the marker `includes` match, `taxonomyParticleViolations` and all verdict logic stay byte-identical. Filesystem errors (`readFileSync`) propagate natively, unwrapped.
- D7. Fail-first sequencing (rebuttal-B, D3): land the export + path parameter first with semantics unchanged, run the new negative tests and record their wrong results (empty/partial sets or unnamed `TypeError`), then land the parser fix and rerun. Missing-import collection failure is noted but is not the per-case fail-first evidence.
- D8. Pinned expectation is a literal `['home','about','pricing','404','privacy','terms','contact']` list in the test, independent of the parser (design K3). No production slug inventory.
- D9. Open limitation, preserved per rebuttal-B D2: a syntactically valid table missing a parseable data row returns a smaller set without error; only the pin test on the committed file detects it. Accepted and recorded, not worked around in the reader.

## Read first

- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` — reader `:56-77`, constant `:24`, call `:39`.
- `.claude/skills/arch-create-ia/SKILL.md:301-312` — marker at `:302`, table `:303-312`. Read only.
- `.claude/skills/test-content-quality/test/run-fixtures.ts:1066-1075` — render-ready fixture expectations for criterion 4.
- `package.json` — `hooks:selftest` (`bun test --isolate ./.claude/hooks/tests`), `test:content-quality`.
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`.
- `learnings/LESSONS.md` — relevant: use `./` prefix on targeted bun test paths.

## Interfaces

```ts
export class RenderReadyTableError extends Error {
  readonly reason: 'missing-marker' | 'missing-table' | 'malformed-table' | 'unparseable-row' | 'no-slugs';
  readonly path: string;
}
export function standardPageSlugs(skillPath?: string): Set<string>;
```

Callers: `taxonomyParticleViolations` (unchanged signature); future `rewrite-proof-harness` leaf calls it with explicit paths.

## Waves

Wave 1 (single unit): implement + test together.

- Owns: `.claude/skills/test-content-quality/scripts/render-ready-core.ts`, `.claude/hooks/tests/render-ready-core.test.ts` (new).
- Shared test resource: none — negative cases use `mkdtempSync` skill-file variants with teardown; the positive pin reads the real `SKILL.md` read-only.
- Dependencies: none.
- Docs: no agent or human doc is affected; internal script export only.

Test cases (one file):

1. `missing-marker` — variant without the marker throws `RenderReadyTableError` reason `missing-marker`, message includes path.
2. `missing-table` — marker then prose then a valid unrelated table throws `missing-table` (proves D3 binding).
3. `malformed-table` — separator row deleted; extra-cell data row covered under `unparseable-row`.
4. `unparseable-row` — condition reworded to `When uncertain about this page` (no named skip applies); row with 1 or 3 cells.
5. `no-slugs` — marker + headers + separator, zero data rows.
6. Valid table containing `Named template` and exact `When uncertain` rows parses without error.
7. Pin: `standardPageSlugs()` with explicit `arch-create-ia/SKILL.md` path AND no-arg default each return exactly the literal seven-slug set.

## Done-criteria → proof map

| Criterion | Proof | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Named error on missing marker / missing table / unparseable row | `bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts` — cases 1-5 fail before parser fix, pass after | Errors missing, unnamed, or wrong reason | seconds | reader change |
| 2. Seven-slug pin on today's file | same command — case 7 literal list | Table edit or parser drift changing the set | seconds | `SKILL.md` table or reader change |
| 3. Export + path arg + default call | same command — case 7 both call shapes | Export missing, path ignored, default broken | seconds | reader change |
| 4. Unchanged verdicts | `bun run test:content-quality` before and after; identical fixture pass/fail list recorded in report | Parse-behavior drift, early throw | minutes | reader or caller change |
| Suite integration | `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` after final edit | Test not discovered; harness/contract break | minutes; parity/contracts unknown | final code/test edits |

No `merge_checks` or whole-framework run is added; the brief does not name one. Not a slow-run leaf; no restart boundaries needed.

## Implementation notes

- 2026-10-05: the leaf worktree must have `bun install` run before merge checks. Without `node_modules`, Bun executes test runners from its global cache so most checks pass, while `import`/`tsc` resolution of real dependencies (`markdown-it`) fails — this produced red M1-M7 at B's first merge attempt with no cause in the leaf diff.

## Notes for review

- Design/brief agreement: "no table follows the marker" is read as D3's marker-bound placement, consistent with "malformed table" covering header loss.
- `akrogon status` shows no `Missing:` env entries; leaf needs no credentials, grants, env values or operator action.
