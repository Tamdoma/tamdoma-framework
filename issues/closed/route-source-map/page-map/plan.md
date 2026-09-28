# Plan: page-map

Direct synthesis (debate off). Design wins on conflict; none found.

## Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (gate + `--self-test` pattern)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (around line 255, kit copy step)
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `learnings/history/2026-09-12-derived-list-duplication-in-docs.md` (D9 keeps one archetype source)
- `learnings/history/2026-09-22-predictable-tmpfile-symlink.md` (D7 self-test uses `mkdtempSync`)
- `learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md` (no leaf slug in script paths)

## Interfaces

`.page-map.json` at built project root, array sorted by `route`, fixed key order:

```json
[
  { "route": "/services/plumbing", "data_file": "src/data/services/plumbing.json", "template": "src/layouts/BaseLayout.astro", "sources": ["src/data/services/plumbing.json", "src/layouts/BaseLayout.astro", "src/pages/services/[...slug].astro"] }
]
```

Entry: `{route: string, data_file: string|null, template: string|null, sources: string[]}`.
Paths are repo-relative POSIX (`/` separators). `sources` holds the route file plus the data and template
files (non-null only), sorted. Dynamic routes produce one entry per built route. `data_file: null`
covers kit-written pages with no project data (404, shared thank-you/form-error).

`.page-bindings.json` at project root: same entry shape in assembly order (writer sorts).

Writer CLI: `node page-map-writer.cjs <project-root>` reads bindings, writes `.page-map.json`.
Build hook in `astro.config.mjs`: `{name:'page-map', hooks:{'astro:build:done': () =>
writePageMap(fileURLToPath(new URL('.', import.meta.url)))}}`.

Shared TS API (`_shared/libraries/page-map/index.ts`):
`normalizeRoute(route: string): string`, `toRepoRelativePosix(projectPath, absPath): string`,
`readPageMap(projectPath: string): PageMapEntry[]` throwing coded `PageMapError`
(`MISSING_PAGE_MAP` absent/unreadable, `MANIFEST_SHAPE_MISMATCH` bad shape).

Codes: pairing reuses `PAIRING_UNMATCHED_FILE` (data file with no entry, or entry route with no
built page) and `PAIRING_AMBIGUOUS_ROUTE` (two entries claim one data file), adds
`MISSING_PAGE_MAP`. Gate findings: `PAGE_MAP_MISSING`, `PAGE_MAP_SHAPE_MISMATCH`,
`PAGE_MAP_MISSING_ROUTE:<route>`, `PAGE_MAP_EXTRA_ROUTE:<route>`,
`PAGE_MAP_DATA_ROUTE_MISMATCH:<file>`. `changelog-links` adopts `MISSING_PAGE_MAP` and the
shared lib; that leaf is the only downstream dependency.

## Decisions

- D1: Schema file is `dev-build-astro/kit/page-map.schema.json` (JSON Schema, criterion 1 shape).
- D2: Bindings are written by `finalize/page-assembly-finalize` to `[output_path]/.page-bindings.json`;
  one deterministic writer builds `.page-map.json` from them. Installed writer is a byte-identical
  copy of `kit/pattern-page-map-writer.cjs` (dependency-free CJS, runs under node in consumer projects).
- D3: Binding rules. Static page: one binding; `route` from IA url; `data_file` is the page data
  JSON or null; `template` is the imported layout `.astro` or null; `sources` is route file + data +
  template (non-null, sorted). Collection dynamic route: one binding per collection entry (entry slug
  to route, entry data file). Finalize kit pages (404, shared/per-form thank-you, form-error): bindings
  with `data_file` set only when a same-stem project data file exists, else null.
- D4: Shared route normalization, identical everywhere: trim, lowercase, ensure leading `/`, strip
  one `.html` suffix, strip trailing `/` unless root. TS consumers share it by import (D5); the
  installed writer and gate carry the same 10 lines because consumer projects cannot import framework
  code. Render fixtures run the real writer and pair through the shared reader, so drift fails fixtures.
- D5: New single-file `_shared/libraries/page-map/index.ts` owns `PageMapEntry`, `normalizeRoute`,
  `toRepoRelativePosix`, `readPageMap`. Pairing imports it now; `changelog-links` imports it later.
- D6: `pairDataFilesToRoutes(dataFiles, pages, projectPath)` reads the map via D5 and pairs each data
  file with the entry whose `data_file` equals its repo-relative POSIX path. Custom-map lookup,
  template-map lookup, and final-segment fallback are deleted. `CoverageContext` drops
  `composition_maps_path`; `handoff.ts` stops reading it.
- D7: `dev-build-astro/scripts/verify-page-map.js <project-root>` is the post-build gate: missing map,
  bad shape, dist route without entry, entry without dist route, declared top-level data `route`
  differing from its entry route. Exit 1 with `PAGE_MAP_*` findings on stderr. `--self-test` runs
  hermetic negatives in `mkdtempSync` dirs. Registered as blocking `development` gate `page-map`.
- D8: `collectContentStrings` skips a `content` string matching `/^[A-Za-z_$][A-Za-z0-9_$]*$/` when the
  same record has an own property of that name holding a non-null object or array; recursion into the
  referenced value is unchanged, so its `blocks[].content` is still censused.
- D9: SECONDARY extraction is slug-scoped, not structural (legacy template prose stays untouched). The
  archetype set is `kit/nonindexable-archetypes.json` segments plus `404`, loaded at runtime through
  the `repo-paths` resolver (single source of truth, no inlined list); missing file halts
  `MISSING_INPUT`. For data files whose stem is in the set, additionally collect every `content`
  string at any depth (D8 still applies) plus strings under `eyebrow`, `title`, `lead`, `heading`,
  `body` outside the `meta` subtree and outside `blocks[]` element objects.
- D10: `verify-fixtures.ts` copies each fixture `project/` to `.tmp/project`, runs the real kit writer
  on the copy when `.page-bindings.json` exists (nonzero exit fails the fixture run), then runs
  coverage against the copy. No writer run without bindings: `halt-missing-src-data` keeps halting
  `MISSING_INPUT` at extraction. New `halt-missing-page-map` fixture (data plus dist, no bindings)
  proves the named halt.
- D11: `package.json` gains `test:page-map` running the gate verifier with `--self-test`, wired into
  `framework:verify:core` after `test:extract-template-family`.
- D12: No SKILL.md frontmatter, handoff schema, or credential changes. Brief names no credentials.

## Checklist

Foundation (ordered; F2 and F3 parallel after F1):

- [ ] F1 `dev-build-astro/kit/page-map.schema.json` (new): criterion 1 shape. Criterion: schema
      validates the D-interfaces example and rejects a `data_file: 5` entry. (criteria 1)
- [ ] F2 `_shared/libraries/page-map/index.ts` (new, strict-clean TS): D5 API. Criterion: `readPageMap`
      on a missing file throws `MISSING_PAGE_MAP`; on a shape violation throws
      `MANIFEST_SHAPE_MISMATCH`; `normalizeRoute('/About/index.html') === '/about'`. (criteria 3)
- [ ] F3 `dev-build-astro/kit/pattern-page-map-writer.cjs` (new) plus installed-copy contract: reads
      `.page-bindings.json`, writes `.page-map.json` sorted by route with fixed key order; throws
      `PAGE_MAP_BINDINGS_INVALID` on malformed bindings; usable as required function and as
      `node writer.cjs <project-root>` CLI. Criterion: two runs on shuffled bindings are byte-identical.
      (criteria 1, 2)

Coverage (after F2):

- [ ] C1 `render-paragraph-coverage/scripts/lib/route-pairing.ts`: D6 rewrite; delete `customMapRoute`,
      `templateMapsContainSlug`, `finalSegmentMatch`, `HOME_SLUGS`. Criterion: no remaining reference to
      composition maps or final segment in the file. (criteria 3)
- [ ] C2 `render-paragraph-coverage/scripts/lib/types.ts`: add `MISSING_PAGE_MAP` to `HaltCode`.
      (criteria 3)
- [ ] C3 `render-paragraph-coverage/scripts/lib/coverage-core.ts`: pass project map path into pairing.
      (criteria 3)
- [ ] C4 `render-paragraph-coverage/scripts/lib/handoff.ts`: remove `composition_maps_path` from
      `CoverageContext` and its reader. (criteria 3)
- [ ] C5 `render-paragraph-coverage/scripts/lib/data-extractor.ts`: D8 reference skip plus D9 archetype
      pass. Criterion: existing `pass-data-comments-emphasis` semantics unchanged (nested non-blocks
      `content` in a non-archetype file still uncensused). (criteria 4)
- [ ] C6 `.claude/hooks/tests/validate-handoff-schema.test.ts`: remove the stale
      `render-paragraph-coverage/scripts/lib/handoff.ts:composition_maps_path` allowlist line (scan fails
      on stale entries). (criteria 6)

Gate (after F1):

- [ ] G1 `dev-build-astro/scripts/verify-page-map.js` (new): D7 checks plus `--self-test` negatives
      (map missing a dist route; data `route` disagreeing with the map). Self-test uses `mkdtempSync`
      and cleans up; no leaf slug in paths. (criteria 2, 5)
- [ ] G2 `dev-build-astro/verification-gates.json`: add blocking `development` gate `page-map` with
      `args ["${project_path}"]`. (criteria 2)

Fixtures (after F3, C1-C5; rewrite `verify-fixtures.ts` first):

- [ ] X1 `render-paragraph-coverage/scripts/verify-fixtures.ts`: D10 copy plus real-writer invocation;
      stop writing `composition_maps_path` into handoffs. (criteria 5)
- [ ] X2 Migrate `pass-restored`, `pass-data-comments-emphasis`,
      `fail-dropped-paragraph-nonfirst-route`: add `.page-bindings.json`, delete `composition-maps/`
      dirs; `expected.json` assertions unchanged. (criteria 3, 5)
- [ ] X3 New `pass-nested-shared-final-segment`: `/botox-filler/claim-thank-you/` and
      `/hydrafacial/claim-thank-you/` each pair through the map (the exact brief failure). (criteria 5)
- [ ] X4 New `pass-collection-dynamic-no-route-field`: collection data file without top-level `route`
      pairs to its nested dist route. (criteria 5)
- [ ] X5 New `pass-content-reference`: block with `"content": "treatmentList"` plus a structured
      `treatmentList` object; the literal is not reported missing and the listed copy passes.
      (criteria 4, 5)
- [ ] X6 New `pass-secondary-archetypes`: form-error, 404, and thank-you data files with flat prose
      keys (`eyebrow`/`title`/`lead`/`heading`/`body`) pair through the map and pass. (criteria 4, 5)
- [ ] X7 New `halt-missing-page-map`: data plus dist with no bindings halts `MISSING_PAGE_MAP`.
      (criteria 3)

Docs and wiring (parallel with X2-X7):

- [ ] W1 `package.json`: D11 script plus chain wiring. (criteria 5, 6)
- [ ] W2 `dev-build-astro/subroutines/phases/page-assembly.md`: batch workers return one binding per
      page (D3) in the batch result, mirroring the `forms-config-v1` collection pattern; dynamic
      branches record one binding per collection entry. (criteria 2)
- [ ] W3 `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`: collect bindings into
      `.page-bindings.json`, emit bindings for kit-written pages, install the writer byte-identical,
      ensure the config hook, extend `outputs_written` and the validation checklist. (criteria 2)
- [ ] W4 `dev-build-astro/kit/pattern-astro-config-template.mjs`: add the `page-map` integration block.
      (criteria 2)
- [ ] W5 `dev-build-astro/subroutines/phases/whole-skill-default.md`: copy
      `kit/pattern-page-map-writer.cjs` beside the config at materialization (same step as the
      sitemap/site-url copies; otherwise `astro dev` breaks on the config import). (criteria 2)
- [ ] W6 `dev-build-astro/subroutines/phases/verification-gates.md`: Gate 3 page-map section, gate
      command, failure-recovery row, and report-template row. (criteria 2)
- [ ] W7 `render-paragraph-coverage/INDEX.md`: rewrite Contract, Pairing, and Exit Codes for map-only
      pairing and `MISSING_PAGE_MAP`. (criteria 3)
- [ ] W8 `test-verify/subroutines/verify/render-coverage.md`: update the Read block and both halt-code
      lists; leave the repair-unit paragraph (line 62) untouched. (criteria 3)

## Verification

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` passes
  with all migrated plus X3-X7 fixtures.
- `bun run test:page-map` passes (gate `--self-test` negatives fail with named codes).
- `bun run hooks:parity && bun run contracts:verify` passes (criterion 6).
- `tsc --noEmit -p tsconfig.skills.json` reports no error naming a touched file (config is red at
  baseline; only touched-file cleanness is required).
- Grep proves removal: no `composition_maps_path` under `render-paragraph-coverage/scripts/`, no
  `finalSegmentMatch` anywhere, no `composition-maps` dir under render fixtures.

## Affected docs (one line each)

- `page-assembly.md`: batch result gains per-page bindings (W2).
- `page-assembly-finalize.md`: bindings collection plus writer install (W3).
- `verification-gates.md`: Gate 3 page-map gate (W6).
- `whole-skill-default.md`: fresh-project writer copy (W5).
- `pattern-astro-config-template.mjs`: `page-map` build hook (W4).
- `render-paragraph-coverage/INDEX.md`: map-only pairing contract (W7).
- `render-coverage.md` (test-verify): handoff reads and halt codes (W8).
- `validate-handoff-schema.test.ts`: stale allowlist line removed (C6, test not doc).
- `verification-gates.json` and `package.json`: registry entries (G2, W1).

## Implementation notes (2026-09-28)

- D10 refinement: `verify-fixtures.ts` invokes the writer with
  `Bun.spawnSync([process.execPath, writerPath, tmpProject])` where `writerPath` resolves to the
  committed `dev-build-astro/kit/pattern-page-map-writer.cjs`; `.tmp/project` is a recursive copy
  removed after each fixture, so the writer output never pollutes the fixture tree.
- D4 clarification: the shared normalization also strips one trailing `/index` segment after the
  `.html` strip (and maps empty to `/`). This is required by the plan's own F2 criterion
  (`normalizeRoute('/About/index.html') === '/about'`) and matches `routeFromFile` semantics
  (`*/index.html` is the parent route). All three carriers (shared lib, gate, and any future
  reader) implement the identical rule.
- D7 refinement: `verify-page-map.js` derives dist routes with the same `routeFromFile` rules as
  `render-paragraph-coverage/scripts/lib/html-files.ts` (`index.html` to `/`, `*/index.html` to
  trailing-slash route, else `/path.html`), then applies D4 normalization before comparing to entries.

## Open limitation

Project-authored pages added outside page assembly produce `PAGE_MAP_MISSING_ROUTE` until rebuilt
through assembly; the gate is fail-closed by design and there is no hand-edit path for bindings.
