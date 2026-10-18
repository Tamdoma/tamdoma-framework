# Worker brief 3 — fixture composition maps + runner wiring (plan U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-roles-u3

## 1. Goal

Carry `composition_maps_path` through the render-coverage fixture runner so every data file's entries resolve consumers and roles from a committed composition map, and add per-fixture map artifacts. Plan decisions D2 and D4 (fixture half).

## 2. Acceptance criteria

1. `verify-fixtures.ts` copies a fixture's `composition-maps/` directory (when present at `<fixture>/composition-maps/`) into the tmp project and puts `composition_maps_path` into both the producer handoff `inputs` and the test-verify handoff `inputs`.
2. `ExpectedFixture` gains optional `unclassified` (a count, like `skipped_paragraphs`); `expectedMismatch` compares `report.unclassified.length`.
3. Every fixture directory under `kit/fixtures/` whose `project/` holds json data files gains `composition-maps/` artifacts such that each data file's section entries bind consumers/shapes from a map — maps are synthetic labelled artifacts modeled on the recorded `template-composition-v1` shape.
4. After this unit + worker-2's projection land together, `verify-fixtures.ts` runs green end-to-end (A runs that proof; your unit alone cannot run it green until worker 2 commits — see commands).

## 3. Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (your main file)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/` (11 fixture dirs; each `project/src/data/**/*.json`)
- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/composition.json` — the template-composition-v1 shape to model maps on (`$schema`, `pages[]`, `contentArea.sections[].{order,component,variant,consumer,shape,binding{consumer_id,sources,component,props,shown},conditional}`)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (`field_roles` — the roles your map `shape` values must satisfy)
- `.claude/skills/implement-issue/ponytail.md` — read before editing

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/**` (new `composition-maps/` trees + any `expected.json` updates)

Changes:

- `verify-fixtures.ts`:
  - After `cpSync(join(path,'project'), tmpProject)`, if `join(path,'composition-maps')` exists, `cpSync` it to `join(tmpProject,'composition-maps')` and include `composition_maps_path: join(tmpProject,'composition-maps')` in BOTH `producerHandoff.inputs` and `testVerifyHandoff.inputs`.
  - `ExpectedFixture.unclassified?: number`; in `expectedMismatch`, when defined compare `report.unclassified.length` with message `expected N unclassified fields, got M`.
  - Everything else unchanged.

- Fixture maps: for each fixture dir containing data json under `project/src/data/` (walk them), write `composition-maps/templates/<family>.json` — ONE map file per fixture whose `pages` array lists every data-file stem it covers (basename without `.json`), shaped:

```json
{
  "$schema": "template-composition-v1",
  "templateType": "fixture",
  "pageCount": <n>,
  "pages": ["<stem>", ...],
  "contentArea": {
    "sections": [ <one section per entry across all covered files, entries are per-page so include each page's entry keys> ]
  }
}
```

Each section: `{ "order": <n>, "component": "<entry.component or comp-fixture>", "variant": "base", "consumer": "<entry key = its data key>", "shape": "<best-fit vocabulary role>", "binding": { "consumer_id": "<key>", "sources": [], "component": "<same>", "props": {}, "shown": [] }, "conditional": false }`.

Shape assignment per entry: `comp-hero` → `hero`; entries whose `blocks[].shape` names a vocabulary `shape_kind` map to that role's name — else pick by fields present: `stats[]`→`stats`, `ctaText/ctaHref`→`cta`, `items[]`→`list-items`, `steps[]`→`process-steps`, `links[]`→`related-links`, `quote/attribution`→`callout`, images+items → `client-gallery`, default → `body-prose`. Per-file maps are per-page: sections belong to the page whose file carries the entry key — i.e. write ONE map file per data-file stem (`composition-maps/templates/<stem>.json` with `pages:[<stem>]`) when entries differ across files, or a single shared `family.json` when files share entry shapes — simplest is one `<stem>.json` per stem; `pages` need only contain that stem. Where several stems share identical entry shapes, one file with `pages:[stemA, stemB]` is fine. Your call — keep it minimal.

Special cases:
- `pass-secondary-archetypes`: `404.json`, `form-error.json`, `thank-you.json` are archetype files with no `sectionId` entries — they still need a map so the run doesn't fall to unclassified; give each stem a map whose `contentArea.sections` lists no matching entries BUT since entries are absent the map can hold an empty sections array. IMPORTANT: the runner still needs `composition_maps_path` present — supply the map files anyway.
- `pass-content-reference`: `intro` entry's block content `treatmentList` is a sibling-key reference — map `intro` as `body-prose` normally.
- `halt-missing-src-data`: no project at all; nothing to add.
- `halt-missing-page-map`: project exists, map needed too (halt order: context resolves composition_maps_path before pairing, so include maps).
- `expected.json`: add `unclassified` ONLY where a fixture intentionally carries a field outside the projection — none today; do not add it anywhere (all current fixtures must stay fully classified).

Also: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts` — read it; if it calls `runCoverage`/`extractDataFiles` with handoffs lacking `composition_maps_path`, that's worker-2's interface — you may NOT edit the test; note any expected-red in your report.

Must land first: nothing (interfaces you consume exist on HEAD). Feeds: A's fixture proof after worker 2 lands.

## 5. Do-not, reasons and exceptions

- Do not edit `data-extractor.ts`, `handoff.ts`, `types.ts`, `coverage-core.ts`, `matcher.ts` or any lib code — worker 2 owns those.
- Do not edit any test file (`collect-all.test.ts`, `halt-log.test.ts`, `composition-spine.test.ts`, `approved-render-coverage.test.ts`) — red there is a mismatch/report note, never a fix.
- Do not change fixture `project/` data or dist content, `expected.json` statuses/counts (except adding `unclassified` if a fixture truly needs it — none should), or `.page-bindings.json` — the maps must describe the committed data, not reshape it.
- Do not invent role names outside the 13 vocabulary roles.
- Do not commit changes outside owned paths.
- Restated: product code, tests, fixture data and expected outcomes are out; a map shape need that no owned file can satisfy returns as a mismatch.

## 6. Ordered steps

1. Read `verify-fixtures.ts`, a few fixture data files, the recorded composition, and `section-shape-contract.ts` (acceptance 1–3).
2. Edit `verify-fixtures.ts` (acceptance 1–2).
3. For each fixture with data jsons, derive entry keys per stem and write the `composition-maps/` tree (acceptance 3). Inventory first: `find kit/fixtures -path '*src/data*' -name '*.json'`.
4. Sanity-check maps parse: `bun -e 'JSON.parse(require("fs").readFileSync("<each>", "utf8"))'` or a quick loop.
5. Commit on detached HEAD: `feat(coverage-roles): fixture composition maps and runner wiring`.

Advisory size: verify-fixtures.ts + ~10 small map files, under ~24 turns.

## 7. Commands

- `akrogon run-check --name fixture-maps -- bun -e 'for (const f of process.argv.slice(1)) JSON.parse(require("fs").readFileSync(f,"utf8")); console.log("ok")' $(find .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures -name '*.json' -path '*composition-maps*')` — map JSON sanity.
- Do NOT run `verify-fixtures.ts` — it needs worker 2's `runCoverage` signature; A runs it post-merge. Running it now produces expected reds; if you run it anyway for information, report results as informational, not blocking.

## 8. Done-when, evidence and report

- Runner wiring + all fixture maps committed; map JSON parse check green; report lists per-fixture map files and any expected-red notes.
- Report file + return, four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
