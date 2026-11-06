# Plan: loop-extra-pages

One `extra_pages` handoff input feeds one resolver in `stage-publish-set.ts`; the gallery links what the stager stages, and the evidence and font gates re-derive truth from the staged publish dir alone. No live Lens call, no `.spec` write: every proof is a local fixture run of the real scripts.

## Read first

- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `intendedHtmlFiles`, `localAssetRefs`, copy loop. Resolver and served→source map land here.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — `galleryVariantFiles` (deleted), `--files` restyle path, presentation validation.
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — `stagedFiles`, round>1 branch, `files[]` output.
- `.claude/skills/_shared/scripts/check-font-delivery.ts` — `checkDir`, `gateEntry`, `SELF_TEST_CASES`, `runSelfTest`.
- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — `mockupDependencyFiles` (present/missing/outside closure), navigation-vs-resource ref rule.
- `.claude/skills/_shared/scripts/active-set.ts` — `readActiveSet` (round-1 intent).
- `.claude/skills/dev-lens-connector/scripts/libraries/restyle-round.ts` — `classifyRoundFiles` (reviewed deps resolve under publishDir → already nested-page safe).
- `.claude/skills/dev-lens-connector/scripts/restyle-prepare.ts`, `restyle-publish-state.ts` — restyle reads `publish.json` `files[]` order.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `restyle.md` — Steps 2, 2.5, 2.6, 2.9, 6.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `inputs` `additionalProperties: false` forces the `extra_pages` declaration.
- `.claude/skills/dev-lens-connector/test/selection-publish.test.ts`, `restyle.test.ts`, `gallery-fonts.test.ts` — fixture style; `verify-connector-fixtures.ts` covers publish-staging/evidence/selection cases that must stay green.
- `docs/reference-index.md`, `learnings/LESSONS.md` (2026-09-12 doc-scope, 2026-09-26 design-amendment lessons).

## Decisions

- **D1 — One resolver in `stage-publish-set.ts`.** `publishPages(variantsDir, round, extraPagesPath?, statePath?)` returns `PublishPage[]` (`{sourceRoot, sourcePage, servedPath}`): round 1 → active-set artifacts (`sourceRoot = variantsDir`, `servedPath = variantsDir`-relative artifact path); round >1 → `final.html` plus each extra entry's pages at `<served_prefix>/<page>` in input order. `extra-pages.json` = `[{root, served_prefix, pages[]}]`; each `page` is a relative `.html` path (same lexical rules as `--files`: no `/` start, no scheme, no `..`); `served_prefix` is a non-empty relative dir, no `..`, no leading `/` or `_`. Passing `--extra-pages` with `round = 1` halts. `intendedHtmlFiles` delegates (new optional `extraPagesPath`) and returns `servedPath`s — it already covers round 1, so `generate-gallery.ts`'s `galleryVariantFiles` is deleted and the gallery calls `intendedHtmlFiles` (criterion 7: same reader). `generate-gallery` gains `--extra-pages`, passed through verbatim; `--files` unchanged for restyle.
- **D2 — Stager builds one served→source map before any copy.** Entries: `index.html` → `variantsDir/index.html`; `_font-delivery.json` → itself when present; for every `PublishPage`, itself plus each `mockupDependencyFiles(sourceRoot/sourcePage, sourceRoot)` member, served at `<page's served dir>/<dep rel to sourceRoot>` (so per-root deps land under `served_prefix`, `variants_dir` deps stay `variantsDir`-relative). Page closures apply never-staged ext/dir filters to non-page members and record them in `skipped`. Halts before copy naming the served or source path: a served path already mapped to a *different* source file; a served page path that collides with an existing `variants_dir` file (criterion: "a `variants_dir` file"); a missing or root-escaping closure member (`MockupDependencyError` message names the abs path); an `.html` closure member that is not the page itself ("enters only as another page's dependency"). Two pages sharing one source dep map it once (same source → no collision). Copy mechanics (temp + rename) unchanged.
- **D3 — publish.md owns the input lifecycle.** When `extra_pages` is present: serialize verbatim to `<deliverable_dir>/_lens-review/extra-pages.json` and append `--extra-pages <that path>` to Steps 2 and 2.5. When absent: delete `extra-pages.json` and pass no flag. Step 2 states the per-round rule (no carry-forward, omission unpublishes). Step 2.6 names gallery-link equality + `files[]` order. Step 2.9 calls `--publish-dir`. Step 6: state writes come from evidence `files[]` (already true).
- **D4 — Evidence derives links from the staged gallery.** Loop rounds (`round > 1`): card links = `<a data-variant-card>` `href` values in document order, `./` stripped, `decodeHtml` applied; the staged `.html` set minus `index.html` must equal the linked set exactly, `final.html` among them. `files[]` order: linked HTML pages in card order, then all remaining staged files sorted. `review: none (refine round)` unchanged; round-1 evidence unchanged.
- **D5 — `check-font-delivery.ts --publish-dir`.** New `checkPublishDir(dir)`: walk all `.html` recursively, in sorted order; root `_font-delivery.json` is parsed first, `assets_root` resolves against `dir`, and its families join every page's coverage (same coverage shape as `--dir`); each embedded note's `assets_root` resolves against the page's own directory; only the relative path `index.html` gets the gallery-index treatment (uncovered-family `FONT_INPUT_MISSING input=note`, `SYSTEM_FAMILIES` exemption); nested `index.html` is a normal page; finding `file=` values name the path relative to `dir`. `--dir` behavior unchanged (top-level scan only; embedded `assets_root` against `dir` — identical for top-level pages). `--self-test` runs both `dir` and `publishDir` case lists.
- **D6 — Declarations.** `extra_pages` optional input in `lens-connector-handoff.schema.json` (`array` of `{root: string minLength 1, served_prefix: string minLength 1, pages: array of string minLength 1}`, `required` all three, `additionalProperties: false`), SKILL.md `connectors/publish` optional inputs, publish.md frontmatter `inputs.optional` (`type: array`).

## Interfaces

```ts
// stage-publish-set.ts
export interface PublishPage { sourceRoot: string; sourcePage: string; servedPath: string }
export function publishPages(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): PublishPage[]
export function intendedHtmlFiles(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): string[]

// generate-gallery.ts CLI: [--extra-pages <path>] appended verbatim to the resolver call; galleryVariantFiles removed.

// check-font-delivery.ts
export function checkPublishDir(dir: string): CheckResult   // CLI: --publish-dir <dir>, exclusive with --dir
interface SelfTestCase { dir?: string; publishDir?: string; recording?: string; ok: boolean; expect: string }

// <deliverable_dir>/_lens-review/extra-pages.json: [{root: string, served_prefix: string, pages: string[]}]
```

Consumers: `restyle-prepare` / `restyle-publish-state` already replay `files[]` order and resolve reviewed deps under `publishDir` — no change; Lens upload/Step 3 and Step 5 round-trip unchanged (grant-only, out of scope); `variant-assembler` / `whole-skill-mockup-refine` keep `--dir`.

## File/criterion checklist

### Wave 1 (three disjoint units, no shared resource, no landed prerequisite)

- **U1 — pages pipeline** (criteria 1, 3, 4, 7):
  `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`,
  `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`.
- **U2 — evidence gate** (criteria 2, 5):
  `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`.
- **U3 — publish-dir font gate** (criterion 6):
  `.claude/skills/_shared/scripts/check-font-delivery.ts`,
  `.claude/skills/_shared/scripts/fixtures/font-delivery/publish-*/` self-test fixtures and `publishDir` `SELF_TEST_CASES`.

### Wave 2

- **U4 — declarations and subroutine docs** (independent; deferred by wave capacity):
  `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`,
  `.claude/skills/dev-lens-connector/SKILL.md`,
  `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`,
  `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md`.

Test code is already committed in this pass: `.claude/skills/dev-lens-connector/test/extra-pages.test.ts` (new), `test/selection-publish.test.ts` (galleryVariantFiles→intendedHtmlFiles pivot, Test-Change trailer), `fixtures/font-delivery/publish-*/` plus the `SELF_TEST_CASES` rows they need.

Docs checklist: `publish.md`, `restyle.md`, `SKILL.md` — one edit each per D3/D5/D6 (publish.md frontmatter input, Step 2 serialization + per-round rule, Steps 2/2.5 flags, 2.6 text, 2.9 flag, Step 6 text; restyle.md Step 2.9 flag; SKILL.md optional input). No other doc is affected; `integrations/lens/README.md` prefix contract unchanged.

## Done-criteria verification

| # | Criterion result | Observation + command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Gallery `final.html` then extras in input order; staged set = gallery + final + `<served_prefix>/<page>` + layout deps + `_font-delivery.json` | Build tmp fixture: `final.html` + extra root with `pages: [zeta.html (refs ../assets/a.css → ../brand.svg), alpha.html]`, `served_prefix: pages`, presentation carrying `font_delivery`. `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts -t 'gallery links'` asserts card-href order; `'staged set'` asserts exact `readdirSync(recursive)` set; `'font note'` asserts staged `_font-delivery.json`. | seconds | any staging/gallery/resolver change; replays the same tmp fixture, no model or outside stage |
| 2 | `files[]` = staged HTML in gallery order then rest; restyle keeps pages and card order | Same test file: `'files order'` spawns `check-review-evidence.ts --round 2` and asserts `files[]` path order `[final.html, pages/zeta.html, pages/alpha.html, …sorted rest]` (non-alphabetical page order makes order observable); `'restyle order'` builds a `_lens-review`+`_lens-publish` fixture (`publish.json` `files[]` in gallery order), runs `restyle-prepare.ts` + `restyle-publish-state.ts`, asserts card order and `files[]` order stable. | seconds | evidence ordering or restyle-path change |
| 3 | Loop round without `extra_pages` = today's set | Existing: `verify-connector-fixtures.ts` `publish-staging-clean-set`, `publish-evidence-refine-round`, `publish-staging-refine-missing-final` + `selection-publish.test.ts` `loop-round gallery retains final.html` — unchanged assertions. | seconds | staging change |
| 4 | Stager halts naming the path: missing page/ref, escaped ref, closure-only `.html`, served-path collision (gallery/final/font note/variants_dir file/other entry), `extra_pages` in round 1 | `'staging halts'` table in `extra-pages.test.ts`: 7 spawn cases asserting non-zero, named path in output, and zero files copied (`existsSync(out)` false / pre-existing sentinel preserved) — missing page, `../escape.css`, undeclared `.html` in closure, collide `final.html`, collide `index.html`, `served_prefix` colliding with a `variants_dir` asset, same served path from two entries, round-1 flag. | seconds | resolver/map change |
| 5 | Evidence fails linked-unstaged and staged-unlinked | `'evidence gate'` cases: staged gallery linking `gone.html` → exit 1; staged `pages/alpha.html` absent from cards → exit 1. | seconds | card-link extraction change |
| 6 | `--publish-dir` fails nested stale/missing note + missing font files (page-dir `assets_root`), passes correct; `--dir` unchanged | `fixtures/font-delivery/publish-nested-stale` (no note on nested page → `FONT_NOTE_STALE file=pages/nested.html`), `publish-nested-missing-files` (note whose `assets_root` resolves under `pages/` → `FONT_INPUT_MISSING … input=files`), `publish-nested-pass` (embedded note + fonts under `pages/assets/` → exit 0). `bun test … -t 'font gate'` spawns `--publish-dir`; parity = `check-font-delivery.ts --self-test` runs old `dir` cases unchanged plus new `publishDir` cases (`bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`). | seconds | font-check or fixture change |
| 7 | Round 1 set + same picker for gallery and stager | Existing `selection-*` cases in `verify-connector-fixtures.ts` and `selection-publish.test.ts` (gallery/stager both feed `intendedHtmlFiles` after the pivot); `extra_pages` on round 1 halts per criterion 4 cases. | seconds | active-set/resolver change |

Condition checks (each condition the decisions can reachably break, red shown at planning):

- D2 served↔source pairing — conditions: missing/escaping/closure-html halt before copy; collision halt names path; shared dep stages once. Cases T4a–T4h: all red at base (flag ignored → exit 0, or wrong error). Fixture break proven by construction: `gone.html` never written, `../escape.css` outside root, `embed.html` inside root undeclared.
- D4 equality — condition: symmetric difference fails both directions. T5a unlinks by deleting a staged page; T5b unlinks by generating the gallery without the flag — both red at base.
- D5 per-page `assets_root` — condition: root-resolution would false-pass `publish-nested-missing-files` (font lives only under `pages/assets/`). Red at base: `--publish-dir` hits the usage error today.
- D1 ordering — `files[]` order observable only because fixture page order ≠ alphabetical (`zeta` before `alpha`); sorted output is red at base.
- Round-1/loop invariants (criteria 3, 7) — held by existing cases whose assertions are unchanged; the resolver preserves `intendedHtmlFiles` round-1 semantics verbatim, so no new break case is needed beyond criterion-4's round-1 flag halt.

## Red evidence recorded at planning

- `check extra-pages-tests: 1 implementation/check-extra-pages-tests-1793877174001-1391445.log` — 17/18 red at base: all `--extra-pages` flags are ignored (staging runs today's final-only set, gallery links only `final.html`), evidence prints `files[]` alphabetically (`_font-delivery.json`, `final.html`, `index.html`, `pages/...` — not gallery order), linked-unstaged and staged-unlinked both exit 0, `--publish-dir` exits 2 (usage), `extra_pages` fails the handoff schema (`additionalProperties`). The restyle test passed at base and stays as a guard: restyle already replays `publish.json` `files[]` order, which is why criterion 2's red rests on the evidence-ordering case.
- `check font-self-test: 1 implementation/check-font-self-test-1793877176212-1392774.log` — `ReferenceError: checkPublishDir is not defined` at `runSelfTest`; the four `publish-*` cases are unimplemented.
- `check selection-publish-pivot: 0 implementation/check-selection-publish-pivot-1793877176491-1392899.log` — pivot to `intendedHtmlFiles` keeps round-1 green at base.
- `check connector-fixtures: 0 implementation/check-connector-fixtures-1793877179815-1393956.log`, `check connector-bun-tests: 0 implementation/check-connector-bun-tests-1793877180520-1394640.log` — untouched suites green at base.

## Notes

- No `Open for the plan:` questions exist in design.md; all design choices are locked.
- Design vs brief: none conflict; the brief's "duplicate round-1 page picker … removed" is realized by deleting `galleryVariantFiles` (D1).
- `verify-connector-fixtures.ts` needs no edits — existing cases keep passing and meta-test enumerates none by name.
- Credentials: none named by the design; `akrogon status` shows no `Missing:` lines.
- Reusable lesson check: the 2026-09-26 "design amendment after plan" and 2026-09-12 "doc claim scope" lessons apply — the plan checklist names every doc line the design's ownership note lists (publish.md Steps 2.6/6, restyle.md 2.9, SKILL.md input row, schema).

## Implementation notes

- 2026-11-05 check.repair B, F2: check HTML dependencies against the complete declared page set before rejecting them, as design 3a's staging correction requires refusal only for HTML entering through a closure instead of the recorded pages. This supplies the declared-page membership step omitted from D2.
