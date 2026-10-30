# Brief 4 — U4: fixture data migrations (composition-page-map, wave 2)

## 1. Goal

Plan D9 (implement revision): migrate every committed fixture record to the new contracts — `.page-bindings.json` bindings carry `unit_id`, `.page-map.json` entries carry `unit_id`, and coverage/architecture consumers get `.page-map.json` where composition maps exist.

Worktree: `/home/ivan/.akrogon/worktrees/framework/composition-page-map-u4` (checked out at the leaf HEAD which includes the landed U1–U3 product code; install deps there first).

Contracts now enforced (read these files in your worktree):
- Writer: `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` refuses `.page-bindings.json` entries missing `unit_id` (`PAGE_MAP_BINDINGS_INVALID`) and copies `unit_id` into `.page-map.json`. Binding shape: `{route, unit_id, data_file, template, sources[]}`.
- Gate: `verify-page-map.js validateEntries` emits `PAGE_MAP_SHAPE_MISMATCH` when `.page-map.json` `unit_id` is absent/not string-or-null.
- Coverage (`verify-composition-coverage.js`): with `--composition-maps-path`, a missing `.page-map.json` halts `PAGE_MAP_MISSING`; custom `composition.page` resolves `data_file` by route; template `pages[]` members resolve `data_file` by `unit_id`.
- Arch checks 16–18 resolve pages through `.page-map.json` `sources` and components through `_component-map.json` `astroComponent` (a filename or path ending in `.astro`, matched against the page file's resolved imports), honoring `status` (`matched`/`inline`/`needs-creation`).

## 2. Acceptance criteria

1. `test/mpa-navigation/.page-bindings.json` (currently `[]`): populate with the fixture's real bindings — `index`, `about`, `contact` (each with its `src/pages/*.astro` source and `src/data/pages/*.json` data file; routes `/`, `/about`, `/contact` as the fixture names them) and status pages `404`, `thank-you`, `form-error` with `unit_id: null` and `data_file`/`template` null as the binding semantics allow. The fixture's own `src/pages`/`src/data` files decide `sources`/`data_file`.
2. `fixtures/writer-proof/render/site/.page-bindings.json`: `unit_id`s `water-heater-repair`, `water-heater-plans` (per `recordings/writer/handoff.json` units).
3. `fixtures/composition-spine/stage11-site/.page-bindings.json`: `unit_id`s `plumbing`, `drain-cleaning` (per `recordings/stage-10/inputs/composition.json` `pages[]`).
4. The 13 `.page-bindings.json` files under `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/`: each binding's `unit_id` = the fixture's declared member id (the binding route's last non-empty segment); status pages (`404`, `form-error`, `thank-you`) → `null`.
5. The 8 committed `.page-map.json` files under `.claude/skills/dev-build-emdash/test/` and `finished-site-review` recordings: add `unit_id` per entry — finished-site-review uses `index`, `services-drain-clearing`, `services-water-main-repair`, `products-drain-jetter`; status pages `null`; other maps per each fixture's own manifest/route semantics.
6. `reader-consistency` fixture project (the project the re-aimed test builds — find it via `.claude/hooks/tests/reader-consistency.test.ts`; it materializes into the test or a fixture dir): ensure any committed `.page-map.json`/`_component-map.json` inputs carry `unit_id`/`astroComponent`-with-`.astro`. If it builds maps inline, no data change needed — verify and report.
7. NEW `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/expected/.page-map.json`: single entry `{route: '/services/plumbing/', unit_id: 'plumbing', data_file: 'src/data/services/plumbing.json', template: 'service', sources: []}` (the only `expected/` tree a test runs coverage on; no src/pages exists there).
8. NEW `.claude/hooks/tests/fixtures/deferred-gates-enable/project/.page-map.json`: five custom entries — `page: '/'` → `{route: '/', unit_id: 'index', data_file: 'src/data/pages/index.json', template: null, sources: ['src/pages/index.astro']}`, same pattern for `about`, `contact`, `noindex`; `/404` → `unit_id: null`. UPDATE the fixture's `_component-map.json`: each `astroComponent` gains the `.astro` suffix (`HeroSection` → `HeroSection.astro`) and `status: 'matched'`.
9. NEW `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/project/.page-map.json`: one custom entry `{route: '/', unit_id: 'homepage', data_file: 'src/data/pages/home.json', template: null, sources: ['src/pages/index.astro']}` — the recording replays coverage and must find the page map.
10. No `.page-map.json` added to `extract-template-family-fixtures/*/expected/` other than `pass-template-shared-source-slices` (the runner compares produced data only), none to `synthetic-faq-lead-ins`.

## 3. Read-first

- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` — the enforced binding shape
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — its `src/pages`, `src/data`, `.page-bindings.json`
- `.claude/hooks/tests/fixtures/writer-proof/render/site/.page-bindings.json` and `recordings/writer/handoff.json`
- `.claude/hooks/tests/fixtures/composition-spine/stage11-site/.page-bindings.json`
- `find .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures -name .page-bindings.json` (13 files)
- `find .claude -name .page-map.json` for the 8 committed maps (dev-build-emdash test trees, finished-site-review recordings)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Pure JSON data edits + 3 new JSON files. Entry schema (required keys): `route` (string), `unit_id` (string|null), `data_file` (string|null, repo-relative), `template` (string|null), `sources` (array of repo-relative `src/` paths). Validate every edited/added file with `node -e "JSON.parse(...)"` or python json load.

## 5. Do-not

- Do not edit `.ts`/`.js` code, tests, or runner scripts — data files only. A handles test materializers; runner scripts need no `.page-map.json` writers.
- Do not invent unit ids: use each fixture's own records (manifest units, handoff units, composition `pages[]`, route slugs). If a fixture's records name no id, use the route's last segment; status pages get `null`.
- Do not touch the three `page-map-writer.cjs` copies (already synced by another unit).
- Do not write or edit tests — a red or wrong planned test is a mismatch returned to A.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing that change. Restated: these exclusions bind; the only override is a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Enumerate all 18 `.page-bindings.json` and 8 `.page-map.json` targets (`find`); read each fixture's records for unit ids.
3. Migrate bindings (criteria 1-4) and maps (criterion 5).
4. Check criterion 6 (reader-consistency inputs).
5. Create the three new `.page-map.json` files + the `_component-map.json` fix (criteria 7-9).
6. Run each committed bindings file through the kit writer's dry check where a project exists: `node .claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs <fixture-project>` only where the fixture is a real project root — else validate JSON shape manually. Run `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` (must stay green).
7. Commit all changed data files in one commit.

Advisory size: ~25 files, under 40 turns.

## 7. Commands

Targeted: `cd /home/ivan/.akrogon/worktrees/framework/composition-page-map-u4`:
- `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test` (green)
- `bun test ./.claude/hooks/tests/writer-proof.test.ts` (your criterion-2 fixture should turn the two `proof render` failures green)
- `bun test ./.claude/hooks/tests/template-shared-source.test.ts` (your criterion-7 map unblocks it — other failures there may be pre-existing; report what you see)
- `bun test ./.claude/hooks/tests/internal-gate-function.test.ts` (your criterion-9 map should turn the pre-page replay green)

## 8. Done-when, evidence and report

All committed records satisfy the new writer/gate/consumer contracts; the named test failures go green; commit on detached HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
