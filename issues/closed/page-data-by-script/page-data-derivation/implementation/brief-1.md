# Sub-brief 1 — U1: vocabulary + contract-driven files (wave W1)

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-derivation`
The leaf's full contract is `plan.md` at that path — read D1–D3, D10, D15 first; they are binding. Worktree: see section 4.

## 1. Goal

Rewrite `_shared/schemas/section-shape-contract.ts` so `SECTION_SHAPE_VOCABULARY` is the one prop contract (plan D1–D3), repoint the three production files that key off it, and regenerate the committed block map. Done-criteria: brief criterion 1 (all of it) and the `PROP_NOT_IN_ROLE` contract surface.

## 2. Acceptance criteria

- `component_props` per role is a `Record<propName, PropKind | CollectionSpec>`; `extractor_projection` absent from every entry; no `blocks[]`/`blocks[].*` path in any `fields`/`field_roles`/`required_fields`; `required_fields` = `hero:['heading']`, `stats:['stats']`, `related-links:['items']`, `child-listing:['items']`.
- Role table = plan D3 exactly (copied below). New roles `testimonials`, `office-directory`, `tv-appearances` added.
- `lib/composition/constants.js` `DATASOURCE_OWNED_DEFINING_PROPS`: `related-links` `['links']` -> `['items']` (nothing else changes there).
- `lib/composition/section-contract.js`: replace `NARRATIVE_FIELD_PATHS_BY_ROLE` with D3's mapping verbatim; `splitTitleDescription`, `firstLink`, `entryInventory` untouched.
- `generate-emdash-block-map.ts` reads the new `component_props` map; regenerate `kit/emdash/block-map.json`; `--check` passes.
- Greens: `bun run test:emdash-kit`, `bun test --isolate .claude/hooks/tests/section-field-roles.test.ts`, `bun run test:canonical-data-sources`, `bun run test:section-required-fields`, `bun test --isolate .claude/hooks/tests/scan-section-shape-alignment.test.ts`, `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check`.
- `bun run test:section-content-purity` still green.

## 3. Read-first

- `plan.md` D1–D3, D10 (leaf path above).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (the file you rewrite, 256 lines).
- `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts` (consumes `component_props` list today).
- `.claude/skills/dev-build-astro/scripts/lib/composition/constants.js`, `section-contract.js` (`NARRATIVE_FIELD_PATHS_BY_ROLE`).
- `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` (EXPECTED_MAP is the spec for generated rows — it was hand-built to D3; your generated map must equal it).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list, interfaces, wave record

Owned paths (no other unit touches these): the five files above plus regenerated `kit/emdash/block-map.json` (a generated artifact, not a test file). Do NOT touch: `test/**` files (another unit's commit already updated them — run them, don't edit; a red you cannot fix by faithful implementation returns as mismatch), `extract-template-family.ts`, `check-extracted-entries.js`, `verify-composition-coverage.js` (later units).

Prereqs landed: none (wave 1). Worker worktree created at commit: 4a73f6cc2caab3b0aef9e64e67dd6ae167c3acf9.

Vocabulary schema (D2): prop kinds = `heading | lead | prose | collection | ordered-steps | prose-units | links | quote | rows | groups | gallery`. A collection prop is `{kind:'collection', item_fields:[...], required?:[...]}`; scalar props are the bare kind string. `groups` is a collection whose `item_fields` include a nested `items` spec: `{kind:'collection', item_fields:['heading'], nested:{items:{kind:'collection', item_fields:['title','content','href']}}}` — pick a shape the loader can validate and the block-map generator can consume; the tests pin behavior, not your type names.

Role table (D3, authoritative — props each role may bind):

| role | props | item_fields |
|---|---|---|
| hero | heading, content, cta, ctaText, ctaHref, subheadline, eyebrow, formTitle, submitLabel | cta:{text,href} |
| cta | heading, body, content, ctaText, ctaHref | — |
| body-prose | heading, content, intro, eyebrow, items | items:{heading?,content} (prose-units) |
| section-intro | heading, body | — |
| list-items | heading, intro, content, items | {title,content,href,label,value} |
| testimonials | heading, intro, items | {content,attribution,author,source,detail,rating} |
| office-directory | heading, intro, items, outro | {name,href,address,phone,phoneHref,hours,rating} |
| tv-appearances | heading, intro, items | {heading,href,linkText} (no thumbnail) |
| faq | heading, items, outro | {question,answer} |
| process-steps | heading, content, steps | {title,content} |
| related-links | heading, intro, items | {title,href,content}, required:['href'] |
| child-listing | heading,intro,items,outro,groups | items{title,href,content}; groups{heading,items{title,href,content}} |
| client-gallery | headline, subhead, photos | {heading,caption,src,alt,width,height,candidates} |
| stats | stats | {value,label} |
| callout | quote, attribution | — |
| service-area-grid | eyebrow, headline, subhead, items | {county,links} |

`field_roles`: every `href`/`phoneHref`/`links` leaf = `link`; `src`/`alt`/`width`/`height`/`candidates`/`treatment`/`slot`/`media_path` = `asset`; all copy leaves = `copy`. `fields[]` per role = exactly the prop+item names above (they must cover every NARRATIVE path — the loader throws otherwise).

`NARRATIVE_FIELD_PATHS_BY_ROLE` (D3): `body-prose: ['content','intro','items[].content']`, `section-intro: ['body']`, `list-items: ['intro','content','items[].content']`, `child-listing: ['intro','outro','items[].content']`, `testimonials: ['intro','items[].content']`, `office-directory: ['intro','outro']`, `faq: ['outro','items[].answer']`, `process-steps: ['content','steps[].content']`, `related-links: ['intro']`, `client-gallery: ['subhead','photos[].caption']`, `cta: ['body','content']`, `hero: ['content']`, `callout: ['quote']`.

## 5. Do-not

- No edits under `test/` or `hooks/tests/` or `kit/emdash/labels/` (test-side files already updated; a red you can't satisfy returns as mismatch). Reason: tests are locked post-planning. Exception: none for you — return mismatch.
- Do not change `componentRequiresShape`/`SHAPE_OPTIONAL_CATEGORIES` or delete `splitTitleDescription` (check-extracted-entries still imports it).
- Do not touch `check-extracted-entries.js`, `verify-composition-coverage.js`, `extract-template-family.ts` (other units own them).
- Keep the loader's existing validation API surface (`loadSectionShapeVocabulary`, `componentRequiresShape`, `SHAPE_OPTIONAL_CATEGORIES`, `NARRATIVE…` stays in section-contract.js). Downstream readers must not break.
- No `git stash` (shared across worktrees); set work aside via WIP commit + `git reset --soft <creation commit>` then one final commit.
- Restated: change only owned files; a red you cannot satisfy by faithful D3 implementation (e.g., EXPECTED_MAP disagrees with a D3-faithful map) is a mismatch return, not a license to edit tests.

## 6. Ordered steps

1. Rewrite `section-shape-contract.ts` per D2/D3 (types + loader validation; keep exported function names).
2. `constants.js` one-word edit.
3. `section-contract.js` NARRATIVE table swap.
4. Rework `generate-emdash-block-map.ts` to consume the `component_props` map (`item_fields` -> repeater sub-fields; `required` marks -> required sub-fields; keep SHORT_LEAVES/MARKDOWN_LEAVES semantics as the test expects — read `block-map.test.ts` first). Run it to regenerate `kit/emdash/block-map.json`; `--check` must pass.
5. Run section-7 commands; all green or return mismatch listing the failing test and your reading.
Advisory: ~6 files, ~40 turns.

## 7. Commands

Run each via `akrogon run-check --name <label> -- <cmd>` from the worktree root, cite the `check <label>:` lines:
- `bun install --frozen-lockfile --backend=copyfile` (first, plain)
- `bun test --isolate ./.claude/hooks/tests/section-field-roles.test.ts`
- `bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts`
- `bun run test:canonical-data-sources`
- `bun run test:section-required-fields`
- `bun run test:section-content-purity`
- `bun run test:emdash-kit`  (runs ~110–160s; use `timeout`-style patience — if the shell kills at 120s, rerun it directly and cite that output plus note the run-check timeout)
- `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check`

## 8. Done-when / report

All section-7 commands green (or documented mismatch returns), one commit containing only owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and `check` lines with exit codes>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
