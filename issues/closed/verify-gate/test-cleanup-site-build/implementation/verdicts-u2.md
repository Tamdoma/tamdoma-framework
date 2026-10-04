# U2 verdicts — dev-build-astro test suites

Format: file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command

## emdash-kit (bun) — test:emdash-kit exit 0, 115 pass / 0 fail

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| adapters.test.ts / menuToNavigation spec rebuild | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / cssClasses rendering intent | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / NavPanels overrides cssClasses | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / children w/o panel -> dropdown | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / siteEntryToChrome four keys | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / blockToSectionProps _alt fold + camelCase | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / bare string image value | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / heroFromEntry snake_case fields | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / heroFromEntry camelCase + _alt | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / _alt inside repeater rows | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / null value with _alt sibling | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / non-object repeater items | keep | pass | self | n/a | bun run test:emdash-kit |
| adapters.test.ts / contract->map->seed->props round trip | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / EMDASH_BASELINE seven keys | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / exact-version pins | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / emdash == cloudflare pin | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / wrangler pin == deploy pin file | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / pattern-package dep block | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / pattern-package devDeps | keep | pass | self | n/a | bun run test:emdash-kit |
| baseline.test.ts / no @astrojs/sitemap mention | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / golden generated==expected | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / committed==generated | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / one row per contract role | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / hero pageFields shape | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / flat repeaters, shape-only omitted | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / image fields gain _alt sibling | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / repeater item text is markdown | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / listing roles text-only | keep | pass | self | n/a | bun run test:emdash-kit |
| block-map.test.ts / en+hr label coverage | keep | pass | self | n/a | bun run test:emdash-kit |
| cache-response.test.ts / draft publish + positive caching | keep | pass | self | n/a | bun run test:emdash-kit |
| cache-response.test.ts / cloudflare provider 404 vs 200 headers | keep | pass | self | n/a | bun run test:emdash-kit |
| fixture.test.ts / applied seed == seed-fill | keep | pass | self | n/a | bun run test:emdash-kit |
| fixture.test.ts / package deps == baseline map | keep | pass | self | n/a | bun run test:emdash-kit |
| fixture.test.ts / devDeps == baseline map | keep | pass | self | n/a | bun run test:emdash-kit |
| fixture.test.ts / engines.node == baseline | keep | pass | self | n/a | bun run test:emdash-kit |
| fixture.test.ts / lockfile workspace mirror + per-package pins (12 rows) | keep | pass | self | n/a | bun run test:emdash-kit |
| local-dev.test.ts / main+compat date+flags | keep | pass | self | n/a | bun run test:emdash-kit |
| local-dev.test.ts / binding names w/ local IDs | keep | pass | self | n/a | bun run test:emdash-kit |
| local-dev.test.ts / EMDASH_SITE_URL local origin | keep | pass | self | n/a | bun run test:emdash-kit |
| local-dev.test.ts / no deployed identity leak | keep | pass | self | n/a | bun run test:emdash-kit |
| queries.test.ts / 7 negative fixtures exit 1 w/ own code | keep | pass (7 codes) | self | negative/queries fixtures are the seeded breaks | bun run test:emdash-kit |
| queries.test.ts / ID array file path in finding | keep | pass | self | n/a | bun run test:emdash-kit |
| queries.test.ts / _valid exits 0 | keep | pass | self | n/a | bun run test:emdash-kit |
| queries.test.ts / scope param + block variants still caught | keep | pass (2) | self | ID_ARRAY_FILTER_SCOPE_* fixtures | bun run test:emdash-kit |
| queries.test.ts / inner scalar shadow stays silent | keep | pass | self | _valid_inner_scalar fixture | bun run test:emdash-kit |
| schema-slug.test.ts / hyphen->underscore, suffix, invalid throw, passthrough | keep | pass (4) | self | 2-offer invalid input is the seeded case | bun run test:emdash-kit |
| seed.test.ts / checkSelectOptions object+non-array+subfield cases | keep | pass (4) | self | inline invalid field lists | bun run test:emdash-kit |
| seed.test.ts / CLI negative fixtures each code under setup+fill | keep | pass (9 tests) | self | negative/seed fixture dirs are seeded breaks | bun run test:emdash-kit |
| seed.test.ts / SETUP_SEED_HAS_CONTENT clean under fill | keep | pass | self | n/a | bun run test:emdash-kit |
| seed.test.ts / BLOCK_RENDERER_MISSING via --registry and missing --registry | keep | pass (2) | self | BLOCK_RENDERER_MISSING fixture | bun run test:emdash-kit |
| seed.test.ts / _valid pass/fail mode matrix + no-mode nonzero | keep | pass (4) | self | _valid fixture | bun run test:emdash-kit |
| sitemap-builder.test.ts / 15 scenarios (paged walk, PARTIAL_WALK, drafts, site coll, noindex, null resolver, homeId->/, static routes, isCanonicalLocal x6, cacheHint union, renderUrlset) | keep | pass | self | SITEMAP_PARTIAL_WALK + canonical-drop inputs are inline breaks | bun run test:emdash-kit |
| site-settings.test.ts / literal tag, per-key reads, no batch readers | keep | pass (3) | self | n/a | bun run test:emdash-kit |
| worker-redirects.test.ts / 8 scenarios (absolute, query merge, off-site, miss, slash, 410, malformed, absolute invariant) | keep | pass | self | malformed destination input is inline break | bun run test:emdash-kit |
| worker-response.test.ts / 301 absolute Location + adapter fallthrough in real workerd | keep | pass (2) — this file needed workerd; bun install in site/ resolved it (miniflare dep, workerd@1.20260926.1) | self | miss route is the break | bun run test:emdash-kit |
| negative/ dirs (queries x13, seed x6) | keep | all consumed by queries/seed suites | self | they ARE the seeded breaks | bun run test:emdash-kit |
| site/ fixture app | keep | serves e2e, cache-response, worker-response | self | n/a | bun run test:emdash-kit |

## emdash-kit (playwright) — test:e2e:emdash-kit 15 pass (1.0m)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| e2e.spec.ts / routing and SEO head | keep | pass | self | n/a | bun run test:e2e:emdash-kit |
| e2e.spec.ts / security headers every page | keep | pass | self | n/a | same |
| e2e.spec.ts / image markup + media cache headers | keep | pass | self | n/a | same |
| e2e.spec.ts / flat sitemap, collection sitemaps 404 | keep | pass | self | n/a | same |
| e2e.spec.ts / entry pages render entry hero | keep | pass | self | n/a | same |
| e2e.spec.ts / home renders repeater block content | keep | pass | self | n/a | same |
| e2e.spec.ts / publish into empty collection lands in sitemap | keep | pass | self | n/a | same |
| e2e.spec.ts / non-self canonical drops, self stays | keep | pass | self | seeded canonical entries in-run | same |
| e2e.spec.ts / noindex + delete update sitemap | keep | pass | self | seeded seoPut/delete in-run | same |
| e2e.spec.ts / noindex about+home drop | keep | pass | self | seeded seoPut in-run | same |
| e2e.spec.ts / hyphenated offer slug via entryIds | keep | pass | self | n/a | same |
| e2e.spec.ts / unknown URLs real 404 | keep | pass | self | n/a | same |
| e2e.spec.ts / local origin; wrangler.jsonc byte-identical | keep | pass | self | hash assert is the break detector | same |
| e2e.spec.ts / admin branding; core-update latest null | keep | pass | self | n/a | same |
| e2e.spec.ts / fresh localId content=0 empty collection | keep | pass | self | n/a | same |
| e2e.spec.ts under bun test | keep | underBun guard skips spec registration; bun run picked 14 files/115 tests, no playwright leakage | self | n/a | bun run test:emdash-kit |

## mpa-navigation — test:mpa-navigation exit 0 (15 gates pass + negative phase)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| run.js / build+check+head-tags+playwright+15 gates aggregate | keep | all gates pass; script-execution failed at base in this env (shared browser-core profile pinned to foreign worktree adapter + live Chrome lock) — repaired by per-run BROWSER_CORE_RUNTIME_DIR scratch (/tmp/mpa-br-*, sun_path-safe) + pkill cleanup | self | mpa3 fail log + meta-test | bun run test:mpa-navigation |
| run.js / negative phase (canonical revert -> HEAD_TAG_MISMATCH) | keep | ran, expected mismatch observed | self | it IS the seeded break | bun run test:mpa-navigation |
| run.js / failure aggregation | keep | unchanged semantics proven by new meta-test: corrupted run reported both gate failures, exit!=0 | self | run-meta.test.mjs corruptions | node .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs |
| run-meta.test.mjs (new) | keep (new file, D4) | pass — copied scratch, deleted composition-maps + analytics-config.yaml, both 'gate failed:' names + nonzero exit | self | the two corruptions are the seeded breaks | node run-meta.test.mjs |
| e2e/mpa.spec.ts / native loads, bfcache, menus, forms, single measurement | keep | pass | self | n/a | bun run test:mpa-navigation |
| e2e/form-archetype.spec.ts / noindex archetypes, sitemap omit, formspark wiring, 302 redirect | keep | pass (4 tests) | self | n/a | bun run test:mpa-navigation |
| fixture app (src/, composition-maps, component-library, analytics-config.yaml, *.cjs) | keep | consumed by gates | self | n/a | bun run test:mpa-navigation |

## lead-trigger — test:lead-trigger exit 0

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| run.js / dist assembly + stub POST server + playwright leg | keep | ok | self | n/a | bun run test:lead-trigger |
| e2e/lead.spec.ts / one generate_lead per form key per session (4 sub-legs a-d) | keep | pass | self | reload/goto legs are negative cases | bun run test:lead-trigger |
| site/ + gtm-stub.js fixture | keep | consumed | self | n/a | bun run test:lead-trigger |

## version-migration — test:version-migration exit 0

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| run.js / bun.lock resolution probe | keep | PASS | self | synthetic sha512 bun.lock is the break | bun run test:version-migration |
| run.js / origin-astro5 positive (applied, comparison pass, routes/sitemap/forms/analytics, step flags, changedFiles, lockfile) | keep | PASS | self | dry-run snapshot diff is the mutation break | bun run test:version-migration |
| run.js / origin-astro6 positive | keep | PASS | self | same | bun run test:version-migration |
| run.js / origin-missing-scripts -> PREFLIGHT_NO_BUILD_SCRIPT | keep | PASS | self | the negative fixture IS the break | bun run test:version-migration |
| run.js / origin-half-upgraded -> MIGRATION_ORIGIN_UNBUILDABLE | keep | PASS | self | same | bun run test:version-migration |
| run.js / origin-unrecognized-config -> PREFLIGHT_UNRECOGNIZED_SHAPE | keep | PASS | self | same | bun run test:version-migration |

## Orphans (D2: guard real guarantees — keep, note for wave-2 registration)

| file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command |
|---|---|---|---|---|---|
| offer-forms/run-fixtures.ts / doc-contract greps x2, missing-intake halt, two-offer merge | open (mixed; see U5) | runs unchanged; test-local models and doc-literal checks lack real-workflow agreement evidence | real reserveOffer guarantees remain kept in offer-reservation | n/a (no removal) | `bun run test:sb-offer-forms` |
| offer-privacy/run-fixtures.ts / doc-contract, vendor-purpose split (shared+own legs) | open (mixed; see U5) | runs unchanged; test-local models and doc-literal checks lack real-workflow agreement evidence | real reserveOffer guarantees remain kept in offer-reservation | n/a (no removal) | `bun run test:sb-offer-privacy` |
| offer-reservation/run-fixtures.ts / formsKeyEnvFor + clean + 3 collision kinds | keep (register wave-2: data guarantee — offers.yaml integrity) | all pass | self | 3 collision fixtures are seeded breaks | bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts |
| offer-scoping/run-fixtures.ts / doc-contracts x10, two-offer isolation, media parity, unbound parity | open (mixed; see U5) | runs unchanged; test-local models and doc-literal checks lack real-workflow agreement evidence | real reserveOffer guarantees remain kept in offer-reservation | n/a (no removal) | `bun run test:sb-offer-scoping` |
| kit/pattern-page-url.test.ts / 16 scenarios incl collision pairs + PAGE_URL_SITE_MISSING | keep (register wave-2: SEO/canonical URL guarantee; canonical+og:url+twitter:url consumers) | 16 pass | self | collision-pair + empty-site inputs are breaks | bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts |

## Notes
- workerd (brief §2.4): root cause = site/node_modules absent in fresh worktree; bun install inside test/emdash-kit/site/ restores it (workerd is miniflare's pinned dep). worker-response.test.ts and e2e.spec.ts self-install on demand when node_modules is absent. No package.json edit needed; verdict keep with wiring repaired.
- e2e.spec.ts bun inclusion: benign — underBun guard skips describe; counted in bun's 14-file run but registers zero playwright tests. Playwright registration intact.
- mpa-navigation env fix: BROWSER_CORE_RUNTIME_DIR scoped to /tmp/mpa-br-* (NOT os.tmpdir() — daemon unix socket would exceed sun_path 107), Chrome spawned under it killed via pkill -f on the unique profile path; scratch rm'd in finally.
