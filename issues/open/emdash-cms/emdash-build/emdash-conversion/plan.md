# Plan: emdash-conversion

Direct synthesis (debate off, no positions or rebuttals). Sources: `brief.md`, `design.md`, live checkout.

## Read-first

- `docs/reference-index.md` (grounding index top file)
- `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `learnings/LESSONS.md`
- `.claude/skills/dev-build-astro/kit/emdash/` (patterns, `block-map.json`, `labels/`, `local-dev.ts`, `schema-slug.ts`)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` (proven local EmDash fixture shape)
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`, `verify-script-execution.js`, `verification-gates.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (`resolveEmdashAccount`)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` near line 1218 (`loadAnalyticsHeaders`)
- `.claude/skills/_shared/libraries/secret-env.ts` (`readSecret`)
- `.claude/skills/_shared/constants/metadata-boundary.json`
- `.claude/skills/dev-build-redirects/SKILL.md` (script-lane skill frontmatter shape)
- `.claude/workflow/scripts/contracts-verify.ts` (`SCRIPT_LANE_SKILLS`)
- `issues/chart/emdash-cms/CHART.md` (spine stage table)

## Notes for review (brief vs design vs live)

- N1: brief criterion 1 names `docs/llm-context.md`, but the live file is `.claude/docs/llm-context.md`. Design does not pin the path. Implementation registers the live path (D10).
- N2: real agency env values (`TAMDOMA_EMDASH_FOOTER_LABEL`, `TAMDOMA_EMAIL_SENDER_DOMAIN`) are absent from `.env` (checked present/absent only, no values read). Not a blocker: brief states human-only prerequisites are none and the fixture uses fixed test values. Production runs need the operator to set the per-agency variables named by the registry.

## Decisions

- D1: scripts are TypeScript run with `bun`, under `.claude/skills/dev-build-emdash/scripts/`, with pure logic in `scripts/lib/`. Matches repo style (Bun runs `.ts` directly, no build step).
- D2: fixture is a new static client project under `.claude/skills/dev-build-emdash/test/fixture/` built from static kit patterns (two pages, one family with two entries, gallery image, form section, product route, file-like redirect, Croatian `lang`), plus a landing fixture with one `offer_slug` and `test/negative/` fixtures per failure code. It does not reuse the emdash-kit test site in place, because the kit site is already EmDash-shaped and this leaf must prove static-to-EmDash conversion.
- D3: `resolveDistDir(argv, projectPath)` lives in `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, imported by the 11 listed gates. Default `dist` keeps static behavior byte-identical.
- D4: every failure code in the brief gets its own negative fixture and test asserting code plus named detail (route/aspect, variable name, file). No shared negative fixture covers two codes.
- D5: e2e is Playwright, headless Chromium, trace on, no video, mirroring `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` conventions (dev-bypass sign-in, dismiss "Get Started").
- D6: `spine.ts` stages are `{name, owner, run}` with `run(prevOutput)` chaining; stage 1 runs the six convert scripts on the fixture, stage 2 runs the real local-to-local import of criterion 9. `spine-report.json` names each stage real with its source. Exits non-zero on first failed stage.
- D7: registration touches `package.json` (`test:emdash-conversion`, `test:e2e:emdash-conversion`, `spine:emdash`), `workflow/skill-dependencies.yaml` via `bun run generate:deps` (never hand-edited), `hooks/tests/skill-effort-pins.test.ts` (unpinned list, same lane as `dev-build-redirects`), `.claude/docs/llm-context.md` (one catalog row), and `workflow/scripts/contracts-verify.ts` (`SCRIPT_LANE_SKILLS` gains `dev-build-emdash`).
- D8: `written_paths` in `conversion-receipt.json` is an explicit list maintained by the convert scripts (each script reports its committed writes); the criterion 8 test fails on any script-written committed file missing from the list and on any gitignored entry in it.
- D9: local IDs are `emdash-src` for convert/fill/crawl/export and `emdash-dst-<run>` for the import target; the target is filled with `content=0` after `fill-local.ts` deleted `.emdash/seed.json`, so only `seed/seed.json` (schema only) applies.
- D10: the skill catalog row goes in the live `.claude/docs/llm-context.md` (see N1).
- D11: `loadAnalyticsHeaders` in `deploy-core.ts` gains only the `export` keyword on its declaration line; the overlap test diffs that file and fails on any other change.

## Needed interfaces (exist, verified live)

- `emdash-kit` (merged): `kit/emdash/pattern-*` files, `pattern-package.emdash.json`, `block-map.json`, `labels/<lang>.json`, `toSchemaSlug` (`schema-slug.ts`), `checkSeed` (via `verify-emdash-seed.ts`), `startLocalEmDash` (`local-dev.ts`).
- L4 (merged): `resolveEmdashAccount(registry, config)` in `dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts`; registry fields `emdash.footer_label_env`, `emdash.email_sender_domain_env`.
- `readSecret` in `_shared/libraries/secret-env.ts`.
- `approved-redirect-map-v1` shape from `dev-build-redirects` (`/.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json`).
- Metadata boundary delimiter in `_shared/constants/metadata-boundary.json`.
- EmDash 1.0.1 CLI and dev server as used by the probe fixture.

## Ordered checklist

Each line names the file, what it proves, and its done-criterion.

1. `.claude/skills/dev-build-emdash/SKILL.md` (frontmatter per `meta-create-skill`, inputs, `convert`/`import`/`targeted/apply-change` routes; `targeted/apply-change` halts `IMPORTED_USE_UPDATE_MODE` after import receipt) — C1.
2. `.claude/skills/dev-build-emdash/subroutines/convert.md`, `subroutines/import.md`, `kit/quickref.md` (script order, halt on first non-zero exit, failure codes) — C1.
3. `.claude/skills/dev-build-emdash/verification-gates.json` (gates per design, `--dist-dir dist-emdash`, `--runtime emdash` for sitemap-shape; no `architecture-compliance`, `composition-coverage`, `mockup-prefix`) — C6.
4. `.claude/skills/dev-build-emdash/scripts/lib/redirect-split.ts` (exported split constant + regex `/\.\w{1,10}$/`, loop/chain/duplicate detection) — C3, C11.
5. `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` (`mapSectionsToSchema` per design signature, slugs via `toSchemaSlug`) — C3, C11.
6. `.claude/skills/dev-build-emdash/scripts/lib/labels.ts`, `lib/markdown-roundtrip.ts`, `lib/normalize.ts` (label lookup, Portable Text round trip, compare normalizer) — C3, C5, C11.
7. `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (`capturePage`, `comparePages` per design signatures, equality set, both-directions text check) — C5, C11.
8. `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (kit copy, config slots via registry env names + `readSecret`, one-line export overlap, chrome rewrite to props, `dist/` move, `.gitignore`, no value printed; `ENV_MISSING`, `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS`, `MIDDLEWARE_EXISTS`) — C2.
9. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (D11 one-line export only) — C2.
10. `.claude/skills/dev-build-emdash/scripts/build-seed.ts` (collections/blocks/site/menus/settings/redirect split, `seed/seed.json` + `.emdash/seed.json`, `block-registry.ts`, `static-routes.json`, `checkSeed` + `bunx emdash seed --validate`; all C3 codes) — C3.
11. `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (start via `startLocalEmDash`, dev-bypass, delete `.emdash/seed.json`, media upload + alt + sha1 check, `PUT` round trip + publish, manifest check, `entry-ids.json` with offers keyed by collection slug, `page-entry-map.json`; `MANIFEST_COLLECTION_MISSING`; token in memory only) — C4.
12. `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` (all routes + sitemaps + redirects + unknown URL into `dist-emdash/`, `.compare-report.json` with full equality set; `COMPARE_MISMATCH`, `TEXT_NOT_ON_STATIC`) — C5.
13. `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` + 11 gate edits + `verify-script-execution.js --base-url` + `verify-sitemap.js --runtime emdash` (flat urlset, per-collection count vs `page-entry-map.json` + `static-routes.json`, collection sitemap routes 404; `SITEMAP_COLLECTION_COUNT_MISMATCH`, `SITEMAP_COLLECTION_ROUTE_SERVED`) — C6.
14. `.claude/skills/dev-build-emdash/scripts/run-gates.ts`, `scripts/gate-script-execution.ts` (runner semantics `${key}` + `spawnSync(process.execPath)`) — C6.
15. `.claude/skills/dev-build-emdash/test/e2e.spec.ts` + low-contrast negative (Croatian labels in sidebar/picker/dropdown/selected/list, branding, contrast; `LOGO_CONTRAST_LOW`; trace path in report) — C7.
16. `.claude/skills/dev-build-emdash/scripts/export.ts` (`emdash site export --url --output --json`, `conversion-receipt.json` with `packageDigest`, steps, `run_seconds`, `written_paths`) — C8.
17. `.claude/skills/dev-build-emdash/scripts/import.ts` (exported `runSiteImport`, `TARGET_NOT_EMPTY` guard, analyze principals, target admin read, per-principal analyze with mapping, confirm on digest without `--map-principal`, `import-receipt.json` verified, entry ID resolution; `PRINCIPAL_UNMAPPED`, `IMPORT_BLOCKED`, `IMPORT_NOT_VERIFIED`, `ENTRY_ID_MISSING`) — C9.
18. `.claude/skills/dev-build-emdash/scripts/spine.ts` + `bun run spine:emdash` (D6) — C10.
19. `.claude/skills/dev-build-emdash/test/` unit tests (redirect split, block/label mapping with hyphenated offer slug and role, Markdown round trip incl. multi-line/table/non-ASCII/nested list, page-entry map shape, `comparePages` with one must-not-hide case per normalizer rule) — C11.
20. Registration (D7) + `package.json` scripts — C1, C10.

Docs affected, one line each:

- Agent doc `dev-build-emdash/SKILL.md`: new skill contract with inputs and three routes.
- Agent docs `dev-build-emdash/subroutines/convert.md`, `import.md`: script call order per route.
- Agent doc `dev-build-emdash/kit/quickref.md`: script list and failure codes.
- Agent doc `dev-build-emdash/verification-gates.json`: gate list for the EmDash crawl.
- Human doc `.claude/docs/llm-context.md`: one skill catalog row.
- Generated `workflow/skill-dependencies.yaml`: regenerated via `bun run generate:deps`.
- Test `hooks/tests/skill-effort-pins.test.ts`: skill added to the unpinned list.
- No `.env.example` change: agency variable templating belongs to L4/editor-access scope, not this leaf.

## Acceptance criteria (from brief, preserved verbatim in meaning)

C1: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` pass with the skill registered (pins, deps, llm-context) and `test:emdash-conversion` + `test:e2e:emdash-conversion` in `package.json`.
C2–C9: script behaviors and failure codes as in the checklist above.
C10: `bun run spine:emdash` runs stages 1 (real convert) and 2 (real local import), exits non-zero on failure, writes `spine-report.json` with real/recorded per stage; registered in `package.json` and blocking checks.
C11: `bun run test:emdash-conversion` passes the unit set in checklist item 19.

## Verification map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1 | `bun run skills:scan --json && bun run hooks:typecheck && bun run framework:verify` | unregistered skill, broken contract, type error | minutes | any skill/registration edit |
| C2 | `bun .claude/skills/dev-build-emdash/scripts/write-profile.ts --project <fixture> ...` + negative fixtures | wrong slots, leaked secret, extra deploy-core diff, missed chrome/data import | seconds | write-profile or fixture edit |
| C3 | `bun .claude/skills/dev-build-emdash/scripts/build-seed.ts ...` + `checkSeed` + `bunx emdash seed --validate` + negatives | bad schema/options/slugs, redirect mis-split, lossy Markdown | seconds | build-seed, block-mapping, or fixture edit |
| C4 | `bun .claude/skills/dev-build-emdash/scripts/fill-local.ts --project <fixture>` + manifest negative | seed precedence, media/alt/hash, PUT/publish, manifest, ID map | minutes | fill-local or seed edit |
| C5 | `bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts ...` + negatives | crawl gap, normalizer hiding a real diff, one-direction text check | minutes | crawl-compare, compare.ts, or kit route edit |
| C6 | `bun .claude/skills/dev-build-emdash/scripts/run-gates.ts ...` + existing gate fixture suites | dist-dir regression on static gates, sitemap emdash rule gap | minutes | gate or run-gates edit |
| C7 | `bun run test:e2e:emdash-conversion` | wrong-language labels, missing branding, low-contrast logo | minutes | seed labels, branding, or admin flow edit |
| C8 | `bun .claude/skills/dev-build-emdash/scripts/export.ts ...` + written-paths test | unverified export, receipt missing run time or written paths | seconds | export or convert-script edit |
| C9 | `bun .claude/skills/dev-build-emdash/scripts/import.ts ...` (local-to-local) + negatives | non-empty target, unmapped principal, confirm-with-mapping, unverified receipt, missing entry | minutes | import.ts or seed edit |
| C10 | `bun run spine:emdash` | stage wiring, missing real/recorded marking, silent stage failure | minutes | spine.ts or any stage script edit |
| C11 | `bun run test:emdash-conversion` | mapping/split/round-trip/normalizer regression | seconds | lib or unit-test edit |

Restart boundaries (local runs are minutes-long, not hours): each script reruns independently against a fresh fixture copy; `fill-local`/`crawl-compare`/e2e/import take a new local ID or port per run; the spine reruns from the failed stage by rerunning that stage's script command. No checkpoint files are needed beyond per-script outputs.

## Open limitation

The live import against the deployed site behind the Access gate is proven only in `emdash-launch`. This leaf proves the same `runSiteImport` path local-to-local. First-production `run_seconds` over 10 minutes becomes a new seed issue per verification 1a revised, not a fix in this leaf.

## Dependencies (ordering only)

- `emdash-kit` and `emdash-deploy-profile` are merged; their interfaces above are consumed directly. No wait.

## Implementation notes (2026-09-30, appended at implement)

- IN1: the `emdash-compare` gate script is `scripts/verify-emdash-compare.ts`. It reads `dist-emdash/.compare-report.json` and exits non-zero on any issue. Refines checklist items 3 and 12; owned by the crawl-compare unit.
- IN2: `LOGO_CONTRAST_LOW` is raised by the e2e run through pure `scripts/lib/contrast.ts` (logo vs admin header background). Refines C7; owned by the e2e unit.
- IN3: `lib/markdown-roundtrip.ts` imports `markdownToPortableText`/`portableTextToMarkdown` from root `emdash/client`. Root `package.json` gains exact devDependency `emdash: 1.0.1` with a drift test asserting it equals `EMDASH_BASELINE.emdash`. Owned by the build-seed unit (wave 2, after registration lands) to avoid same-file wave conflicts. Refines checklist items 6 and 10.
- IN4: tests that mutate the fixture copy it to a scratch dir first; the committed fixture stays pristine.
- IN5: `bun run spine:emdash` is run by A in the final pass with evidence in the report; the global checks map has no per-leaf slot.
- IN6: `test:emdash-conversion` runs `bun test` over the whole skill `test/` dir (unit plus real local-run script tests); `e2e.spec.ts` skips under Bun like the kit e2e.
- IN7: workers run the section 7 changed-test command plus `bun test` on their owned test paths for red/green evidence, since the resolved `test_changed` covers only hooks/contracts.

### Operator note 2026-10-01 for round 2 (F1 / C1)
origin/main c5ff8786e fixes the base lint and the 2 skills:typecheck errors. In round 2:
1. Rebase the lane onto origin/main.
2. Delete `.claude/skills/dev-build-astro/test/emdash-kit/site/node_modules` and fix the test that leaves it behind (write under a temp dir or clean up), with a commit.
3. Run `bun run framework:verify` and record exit code and wall time in report.md.
C1 is not waived. If C1 is still red after this, end the pass with `akrogon phase emdash-conversion failed --reason "C1 red: <cause>" --slot A`. Do not hand off.
