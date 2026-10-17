# Plan: convert-fit-check

Slot A synthesis, `debate: no` — built directly from brief and locked design. Chart: `issues/chart/emdash-convert-fit` (sources #186, #233). Exclusions owned by sibling leaves convert-route-families, project-block-rows, emdash-header-parity stay excluded; this leaf's collector is where their findings land later.

## Acceptance criteria (from brief)

- AC1: `write-profile` on a project with a computed `siteTitle`, no `site-chrome.json`, an `@data/` alias import and a `forms.yaml` entry exits 1 and lists all four findings with file and fix; project/workspace trees unchanged except one appended failure record in `.emdash/steps.jsonl`, prior records intact.
- AC2: `runLaunchPreflight` on the same project refuses with the same findings; deploy config and evidence dir byte-unchanged.
- AC3: a tsconfig `paths` alias resolving into `src/data` is a finding naming file and alias; an unresolvable alias is a finding naming it. Base revision passes both silently.
- AC4: an integration/adapter/vite plugin beyond the kit static config is a finding by name; an unreadable `integrations` value is a finding; a recorded `worker.uploads` is a finding.
- AC5: BaseLayout, home, 404, sitemap routes, `src/worker.ts` holding imports the kit replacement drops are findings; a `src/components/**` file outside `CHROME_FILES` importing chrome JSONs is a finding.
- AC6: a section role with no block-map row and a mapped block with a missing component file are findings before any write.
- AC7: the clean fixture converts with zero findings and unchanged output; a converted fixture rerun has zero findings; an edited generated file is a finding on rerun.
- AC8: `subroutines/convert.md` and `subroutines/launch/launch-preflight.md` pass the new inputs and describe the fit check, the single findings list and each code's fix.

## Decisions

- D1: Collector module `scripts/lib/convert-fit.ts`, export `collectConvertFitFindings(input: { projectDir: string; deployConfigPath: string; compositionMapsDir: string; offerSlug: string | null }): FitFinding[]`, `FitFinding = { code: string; path: string; detail: string; fix: string }`. Read-only and synchronous: it never throws for a checkable condition — loader `CodedError`s (COMPOSITION_INVALID, deploy config parse) become findings. `path` is project- or workspace-relative as applicable.
- D2: Refusal shape is one `CodedError` whose message carries the refusal code then one line per finding. write-profile's refusal code is `CONVERT_UNFIT` ("conversion fit check failed"), launch-preflight's is `LAUNCH_PREFLIGHT_FAILED` (its existing wrapper). Finding codes keep today's names where they exist: `SITETITLE_MISSING`, `BRAND_FILE_MISSING`, `MIDDLEWARE_EXISTS`, `DATA_IMPORT_REMAINS` (now also alias-resolved), `ROLE_UNMAPPED`, `BLOCK_RENDERER_MISSING`. New codes: `SHARED_DATA_MISSING` (site-chrome.json / navigation.json absent or unreadable), `STATIC_BUILD_EVIDENCE` (no dist dir, `.build-origin.json` missing or without `site`, missing `csp-policy.json` or root `.page-map.json`), `ALIAS_UNRESOLVED`, `ASTRO_CONFIG_EXTRA`, `ASTRO_CONFIG_UNREADABLE`, `WORKER_UPLOADS`, `FORMS_DECLARED`, `FORMS_YAML_INVALID`, `REPLACED_FILE_EXTRA`, `CHROME_DATA_OUTSIDE_REWRITE`, `GENERATED_FILE_CHANGED`, `DEPLOY_CONFIG_INVALID`.
- D3: Shared module `scripts/lib/convert-shared.ts` holds what write-profile and the collector both use so check and writer cannot drift: `CODE_EXTENSIONS`, `GENERATED_MIDDLEWARE_MARKER`, `CHROME_FILES`, `KNOWN_SHARED_IMPORTS`, `listFilesRecursive`, `importSpecifiers`, `isUnderDir`, `staticDistDir`, `readBuildOrigin`, `extractSiteTitle`, `rewriteChrome`, `loadCustomCompositions`, `loadTemplateCompositions`, `TemplateComposition`, plus `predictedWritePaths(projectDir, offerSlug): Set<string>` (the src-rel paths write-profile overwrites or removes: worker.ts, middleware.ts, live.config.ts, Sections.astro, BaseLayout, index/404/sitemap routes, src/pages/[slug].astro when pages data or data-backed about, removed about.astro, <family>/[slug].astro, offer routes) and `convertWrittenHashesPath(projectDir)` + `readConvertWrittenHashes`/`writeConvertWrittenHashes` (`.emdash/written-hashes.json`, `{path: sha256}`, written for all `writes` keys except `.gitignore`, `package.json`, `bun.lock` — merged or install-owned files stay unhashed).
- D4: write-profile `main` order: parse args, run collector, throw `CONVERT_UNFIT` on any finding, then `resetStepRecords`, then unchanged flow. Dead guards stay deleted (their codes live on as finding codes): the `MIDDLEWARE_EXISTS` throw becomes the collector's same-named finding, `SITETITLE_MISSING`/`BRAND_FILE_MISSING` become findings, the `DATA_IMPORT_REMAINS` final-scan block is removed (the collector scans pre-write src files excluding `predictedWritePaths`). write-profile writes `written-hashes.json` after `bun install` and before `writeRemovedPaths`.
- D5: tsconfig alias resolution reads only `compilerOptions.paths` (plus `baseUrl` when present, defaulting to the tsconfig dir) from `<project>/tsconfig.json`. A specifier matching a `paths` key whose target resolves (extension probes `.ts/.astro/.json/...`, `index.*`) into `src/data` is `DATA_IMPORT_REMAINS` naming file and specifier; matching a key with no resolvable target is `ALIAS_UNRESOLVED`; matching no key is a package import, skipped (today's `spec.startsWith(".")` rule unchanged for the rest).
- D6: astro.config comparison source is `dev-build-astro/kit/pattern-astro-config-template.mjs` read at runtime: allowed integration names = identifier calls plus `name:` object literals in its `integrations:` array; allowed vite plugins = identifier calls in `vite.plugins`; allowed adapter names = none. Project `astro.config.mjs` is extracted the same way; each name not in the allowed set is one `ASTRO_CONFIG_EXTRA` finding (detail names integration/adapter/vite plugin); `integrations:` present but not an array literal is `ASTRO_CONFIG_UNREADABLE`.
- D7: Replaced-file check allowlist per file = specifier basenames imported by that file's emdash replacement pattern (`kit/emdash/pattern-emdash-*.astro/ts`) plus a small carried set covering what conversion preserves: specifiers resolving under `src/data`, basenames `comp-*.astro`, `BaseLayout.astro`, `Header.astro`, `MobileNav.astro`, `Footer.astro`, `motion-observer.js`. Anything else on `src/worker.ts`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `src/pages/404.astro`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[collection].xml.ts` is `REPLACED_FILE_EXTRA` naming file and specifier.
- D8: Rerun detection stays the middleware marker. On rerun the collector skips astro-config and replaced-file checks (those files are generated) and instead diffs `.emdash/written-hashes.json` against live contents; any changed or missing recorded file is `GENERATED_FILE_CHANGED`. Missing hash file on rerun: check skipped (documented limitation, below). All other checks run in both forms.
- D9: `forms.yaml` path derives from the deploy config path alone: `dirname(dirname(deployConfigPath)) + /deliverables/development/forms/forms.yaml`, matching `deploy-core`'s `formsYamlPathFor`/`specRootForConfig` layout. `deploy-core.ts` gains `export const formsYamlPathForConfig = (configPath: string): string` with the existing `formsYamlPathFor(handoff)` delegating to it; the collector uses the exported helper. A non-list `forms` or invalid YAML is `FORMS_YAML_INVALID`; any entry is `FORMS_DECLARED` citing #269.
- D10: `runLaunchPreflight` gains required `compositionMapsDir`; collector runs after the registry/config/secret/import-guard/brand checks, immediately before the deploy-config write. `--composition-maps` becomes required for `--preflight` in `parseLaunchArgs` and usage text.
- D11: write-profile gains required `--composition-maps`; `spine.ts` `CONVERSION_STEPS` passes `<project>/inputs/composition-maps`. `subroutines/convert.md` passes it and notes write-profile runs the same check when preflight was skipped; `launch-preflight.md` gains the `composition_maps_path` input, the flag, and the check description; the finding-code/fix table lives in `convert.md` with launch-preflight.md pointing at it. `SKILL.md`'s launch-preflight row gains "fit check" wording.
- D12: Role/renderer check mirrors build-seed exactly: `custom/*.json` (all pages incl. offer) plus `templates/*.json` except `products`/`categories`; role via `sectionRole`; `hero` sections skip the row check; a non-hero role with no kit `block-map.json` row is `ROLE_UNMAPPED`; the section's own `component` (for mapped roles and hero) missing under `src/components/` is `BLOCK_RENDERER_MISSING`; `blockType: null` rows contribute no renderer requirement. `COMPOSITION_INVALID` loader throws become findings, not halts.
- D13: Test-Change trailers needed at implement: `test/write-profile.test.ts` (`baseArgs` gains `--composition-maps`), `test/launch-preflight.test.ts` (fixture gains `compositionMapsDir`, committed with this plan), `test/route-cli.test.ts` (three preflight CLI calls gain the flag). Today's commit adds new cases only and carries the trailer naming them.
- D14: `worker.uploads` recorded = `config.worker.uploads` present (design shape `{bucket_name}`); detail names the bucket; fix points at clearing it or staying static until #269.

## Implementation notes

- 2026-10-16 check.repair: verify carried home components against the parsed home composition and scan rewritten chrome content, as design's Replaced files and Data imports contracts require.
- 2026-10-16 check.repair: parse supported tsconfig JSONC syntax and compare active layout imports against the static kit pattern, as design's Data imports and Replaced files contracts require.

## Open limitation (real, kept)

- Rerun drift detection needs `.emdash/written-hashes.json`, which only exists for conversions produced by this revision or later. A project converted by an older revision reruns clean of the drift check; the other checks still run. Acceptable: hash coverage starts at this revision.

## Interface changes

- `runLaunchPreflight(input)` — `RunLaunchPreflightInput` + `compositionMapsDir: string`; throws `LAUNCH_PREFLIGHT_FAILED` listing findings before the deploy-config write.
- `launch-core.ts` CLI `--preflight` — required `--composition-maps <dir>`; usage strings updated.
- `write-profile.ts` CLI — required `--composition-maps <dir>`; refuses `CONVERT_UNFIT` (exit 1) before any write and before `resetStepRecords`.
- `deploy-core.ts` — new export `formsYamlPathForConfig(configPath)`.
- `build-seed.ts` — imports `loadCustomCompositions`, `loadTemplateCompositions`, `TemplateComposition` from `lib/convert-shared` (moved, unchanged behavior).
- Dependent leaves convert-route-families / project-block-rows append findings into `collectConvertFitFindings` — entry inputs unchanged.

## Checklist and waves

Wave 1 — U1 libraries:
- Owns: `scripts/lib/convert-shared.ts` (new), `scripts/lib/convert-fit.ts` (new), `scripts/build-seed.ts` (import move only), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (formsYamlPathForConfig export).
- No shared test resource; must land before U2/U3.

Wave 2 — U2 write-profile route, U3 launch-preflight route (disjoint paths, parallel):
- U2 owns: `scripts/write-profile.ts` (collector call, arg, hashes, dead-guard removal), `scripts/spine.ts` (CONVERSION_STEPS argv), `subroutines/convert.md`, `test/write-profile.test.ts` (`baseArgs` flag), `test/negative/write-profile/` (none — fixtures already committed).
- U3 owns: `scripts/launch-core.ts` (input field, CLI flag, collector call), `subroutines/launch/launch-preflight.md`, `SKILL.md` (row wording), `test/route-cli.test.ts` (three `--preflight` calls gain `--composition-maps`), `test/launch-preflight.test.ts` (none — committed today).
- Shared test resource: none (separate fixture copies, separate files).

Docs touched (agent docs): `subroutines/convert.md`, `subroutines/launch/launch-preflight.md`, `SKILL.md`. No human docs outside the skill are affected.

## Verification map

| Criterion | Proof | Command | Size | Rerun trigger |
|---|---|---|---|---|
| AC1 | `write-profile` refusal lists all four codes, exit 1, tree hash equal, steps.jsonl = prior records + one `write-profile` failure record (both seeded and unseeded variants) | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "unfit fixture refuses once"` and `-t "unfit refusal with no prior"` | seconds | collector or write-profile order changes |
| AC2 | `runLaunchPreflight` throws `LAUNCH_PREFLIGHT_FAILED` listing the findings; deploy config string and evidence dir listing identical | `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts -t "fit check"` | seconds | launch-core call-site moves |
| AC3 | `@data/` into src/data → `DATA_IMPORT_REMAINS` naming Badge.astro + specifier; `@data/no-such-thing` → `ALIAS_UNRESOLVED` | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "tsconfig paths alias"` (covers both test names' prefix) | seconds | tsconfig resolution changes |
| AC4 | `ASTRO_CONFIG_EXTRA` names mdx/node/vite-plugin-inspect; `ASTRO_CONFIG_UNREADABLE` on non-literal integrations; `WORKER_UPLOADS` names fixture-uploads | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "astro config"` and `-t "worker.uploads"` | seconds | kit config template changes |
| AC5 | `REPLACED_FILE_EXTRA` names BaseLayout.astro + CartDrawer; `CHROME_DATA_OUTSIDE_REWRITE` names PromoBar.astro | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "kit replacement drops"` and `-t "chrome files"` | seconds | replaced-file or chrome-file set changes |
| AC6 | `ROLE_UNMAPPED` names mega-banner, `BLOCK_RENDERER_MISSING` names comp-no-such-file, no middleware written | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "unmapped roles"` | seconds | loaders or block-map shape changes |
| AC7 | collector returns [] on clean fixture and on converted fixture; edited 404 → `GENERATED_FILE_CHANGED` on rerun | `bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` and `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "edited after conversion"` | minutes (bun install) | hash recording or rerun detection changes |
| AC8 | docs carry the flags and the findings table | `grep -n "composition-maps" .claude/skills/dev-build-emdash/subroutines/convert.md .claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md` plus `grep -n "CONVERT_UNFIT\|fix" .claude/skills/dev-build-emdash/subroutines/convert.md`; doc description judged at review | seconds | doc rewrites |

Existing tests kept green by design, not re-planned: `write-profile.test.ts` existing cases (env, brand, middleware, data-import negatives assert their code inside the CONVERT_UNFIT line list), `spine.test.ts` (argv basenames only), `route-cli.test.ts` (flag added at the three preflight call sites).

## Red evidence at base (this pass)

All recorded through `akrogon run-check`, logs under `implementation/`:

- c1-unfit-multi-finding: exit 1; base halts `SITETITLE_MISSING` first, `CONVERT_UNFIT` never printed.
- c1-unfit-no-prior-steps: exit 1, same first-failure halt.
- c2-preflight-refusal: exit 1; `runLaunchPreflight` succeeded on the unfit fixture (no check exists).
- c3-alias-data-import: exit 1; run exits 0 — alias import slips past the guard (the #186 skip).
- c3-alias-unresolved: exit 1; run exits 0.
- c4-astro-config-extra: exit 1; run exits 0.
- c4-astro-unreadable: exit 1; run exits 0.
- c4-worker-uploads: exit 1; run exits 0.
- c5-replaced-file-extra: exit 1; run exits 0.
- c5-chrome-outside: exit 1; run refuses only via `DATA_IMPORT_REMAINS`, no `CONVERT_UNFIT`/chrome finding.
- c6-role-block-findings: exit 1; run exits 0 (build-seed would stop first-issue, after writes).
- c7-clean-fixture-zero-findings: exit 1; module `scripts/lib/convert-fit` missing.
- c7-rerun-zero-findings: exit 1; same missing module.
- c7-drift-finding: exit 1; rerun exits 0 on the edited generated file.
