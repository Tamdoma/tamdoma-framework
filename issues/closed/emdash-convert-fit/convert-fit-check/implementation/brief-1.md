# Brief 1 — convert-fit collector and shared module (unit U1, wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/convert-fit-check-u1
Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree before testing.

## 1. Goal

Create the read-only convert fit collector and the shared module feeding it, per plan decisions D1, D3, D5–D9, D12, D14. Both entry points (write-profile, launch-preflight) wire in later units; this unit only builds the library and moves the helpers.

## 2. Acceptance criteria

1. `collectConvertFitFindings` exists at `scripts/lib/convert-fit.ts` and returns `[]` on `test/fixture` copied to scratch.
2. `build-seed.ts` still loads compositions identically after its loaders move to `scripts/lib/convert-shared.ts` (existing test stays green).
3. `deploy-core.ts` exports `formsYamlPathForConfig(configPath)` returning `dirname(dirname(configPath))/deliverables/development/forms/forms.yaml`, and its private `formsYamlPathFor(handoff)` delegates to it (same result as today).

## 3. Read-first

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (helpers to move: `CODE_EXTENSIONS`, `GENERATED_MIDDLEWARE_MARKER`, `CHROME_FILES`, `KNOWN_SHARED_IMPORTS`, `CHROME_PREAMBLE`, `rewriteChrome`, `listFilesRecursive`, `importSpecifiers`, `isUnderDir`, `staticDistDir`, `readBuildOrigin`, `extractSiteTitle`)
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` (move `loadCustomCompositions` :191, `loadTemplateCompositions` :202, interface `TemplateComposition` :116; composition scan loop ~:556)
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` (`CodedError`, `sectionRole`, `CustomComposition`, `CompositionSection`)
- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` (`BlockMapRow`)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (allowed astro config surface)
- `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (kit role rows)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`formsYamlPathFor` ~:340, `readUploadDeclaration` ~:346, `offersYamlPathFor` :1537, `specRootForConfig` :1535)
- `.claude/skills/dev-build-emdash/test/convert-fit.test.ts` (the test your unit turns green)
- `.claude/skills/dev-build-emdash/test/negative/write-profile/` (fixture folders the collector must find)
- ponytail.md in this skill folder

## 4. Change list and interfaces

### `scripts/lib/convert-shared.ts` (new)

Move (don't copy) the write-profile helpers listed above — write-profile keeps compiling because unit 2 rewires its imports; for THIS unit leave write-profile.ts untouched and re-export nothing (write-profile's own copies stay until U2; your module is standalone). Also move build-seed's two loaders + `TemplateComposition`, and change build-seed.ts to import them from `./lib/convert-shared` (delete the local defs; its `CodedError` import already comes from `./lib/offer-content`).

`CodedError` usage inside moved code: import it from `./offer-content`.

New exports:

```ts
export function predictedWritePaths(projectDir: string, offerSlug: string | null): Set<string>
```

src-relative (posix `/` separators, prefixed `src/`) paths write-profile overwrites or removes: always `src/worker.ts`, `src/middleware.ts`, `src/live.config.ts`, `src/components/Sections.astro`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `src/pages/404.astro`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[collection].xml.ts`; `src/pages/[slug].astro` when `src/data/pages/*.json` exists or `src/pages/about.astro` imports under `src/data` (reuse `importSpecifiers`+`isUnderDir`); `src/pages/about.astro` under the same data-backed condition; `src/pages/<family>/[slug].astro` for every pages subdir except `products`, `categories`, and `offerSlug`; when offerSlug !== null also `src/pages/<offerSlug>.astro` and everything under `src/pages/<offerSlug>/`.

```ts
export function convertWrittenHashesPath(projectDir: string): string  // <project>/.emdash/written-hashes.json
export function readConvertWrittenHashes(projectDir: string): Map<string, string> | null  // null when file absent
export function writeConvertWrittenHashes(projectDir: string, hashes: Map<string, string>): Promise<void>
```

Hash format: `{ "<posix rel path>": "<sha256 hex>" }`, sha256 of file bytes.

### `scripts/lib/convert-fit.ts` (new)

```ts
import type { CodedError } from "./offer-content"; // for narrowing only
export interface FitFinding { code: string; path: string; detail: string; fix: string }
export interface ConvertFitInput { projectDir: string; deployConfigPath: string; compositionMapsDir: string; offerSlug: string | null }
export function collectConvertFitFindings(input: ConvertFitInput): FitFinding[]
```

Synchronous, read-only (fs reads only, no writes). Never throws for a checkable condition: a `CodedError` or ENOENT/parse failure inside a check becomes a finding for that check.

Checks, each producing one finding per problem `{code, path, detail, fix}` — detail names the concrete item, fix says how to resolve it:

1. `MIDDLEWARE_EXISTS` — `src/middleware.ts` exists and does not contain `GENERATED_MIDDLEWARE_MARKER`.
2. Rerun flag = middleware exists AND contains the marker.
3. `SITETITLE_MISSING` — first run only: `src/layouts/BaseLayout.astro` has no literal `siteTitle` (use `extractSiteTitle`, catch its CodedError → finding). On rerun this is covered by hash drift — skip.
4. `SHARED_DATA_MISSING` — `src/data/shared/site-chrome.json` or `src/data/shared/navigation.json` absent or not parseable JSON (both forms).
5. `BRAND_FILE_MISSING` — parse site-chrome.json; `logo.src` not a string starting `/images/brand/`, or `public<logo.src>` missing, or neither `public/images/brand/favicon.svg` nor `.png` exists (skip when site-chrome missing — that finding already stands).
6. `STATIC_BUILD_EVIDENCE` — `staticDistDir(projectDir)` returns null; or `readBuildOrigin` returns null (missing `.build-origin.json` or no `site`); or root `csp-policy.json` absent; or root `.page-map.json` absent.
7. `ROLE_UNMAPPED` / `BLOCK_RENDERER_MISSING` — load `custom/*.json` + `templates/*.json` with the shared loaders (loader CodedErrors become `COMPOSITION_INVALID` findings for that file, continue). For every section in every custom page and every template whose `templateType` is not `products`/`categories`: role = `sectionRole(section, file)`; skip role check when role === `"hero"`; otherwise look up the role in kit `dev-build-astro/kit/emdash/block-map.json` (read once) — absent row → `ROLE_UNMAPPED` naming file + role + fix (add a block-map row or rename the shape). When the row exists and `section.component` is a non-empty string, `src/components/<component>.astro` must exist else `BLOCK_RENDERER_MISSING`; hero sections get the same component-file check. Mirror build-seed `recordSections` exactly: the component-file check applies only to hero sections and sections whose role row has non-null `blockType`, and only when `section.component` is a non-empty string; sections with unmapped roles produce only `ROLE_UNMAPPED`, no component check. One `BLOCK_RENDERER_MISSING` per missing component name (first section file citing it in `path`).
8. `DATA_IMPORT_REMAINS` / `ALIAS_UNRESOLVED` — for every file under `src/` with extension in `CODE_EXTENSIONS`, skip when: (a) under `src/pages/products/` or `src/pages/categories/`; (b) in `predictedWritePaths(projectDir, offerSlug)`; (c) basename in `CHROME_FILES` under `src/components/` AND `rewriteChrome(source)` returns non-null. For each `importSpecifiers` entry: relative `.` specifier resolving under `<project>/src/data` → `DATA_IMPORT_REMAINS` naming file + specifier + fix. Non-relative specifier matching a `compilerOptions.paths` key in `<project>/tsconfig.json` (absent tsconfig → no alias matching): resolve the `*` wildcard target against `baseUrl` ?? tsconfig dir; try the literal target plus extensions `.ts .tsx .js .mjs .cjs .astro .svelte .json` and `/index.*` — resolved path under `src/data` → `DATA_IMPORT_REMAINS` naming file, specifier and resolved path; no target existing → `ALIAS_UNRESOLVED` naming file + specifier + fix. Specifier matching no `paths` key → package import, skip.
9. `CHROME_DATA_OUTSIDE_REWRITE` — for every `src/components/**` `CODE_EXTENSIONS` file whose basename is NOT in `CHROME_FILES`: any `importSpecifiers` entry resolving under `src/data/shared/` → finding naming file + specifier + fix (move chrome reads into Header/MobileNav/Footer or pass props).
10. `FORMS_DECLARED` / `FORMS_YAML_INVALID` — forms path = `formsYamlPathForConfig(deployConfigPath)` imported from `../../dev-cf-workers-deploy/scripts/deploy-core`. Missing file → nothing. Invalid YAML or `forms` present but not an array → `FORMS_YAML_INVALID`. Otherwise one `FORMS_DECLARED` finding per array entry (detail names the entry's `name` or index) citing EmDash has no forms (#269), fix = remove the forms or stay on the static runtime until #269.
11. `WORKER_UPLOADS` — deploy config parses (invalid YAML/missing file → `DEPLOY_CONFIG_INVALID` finding) and `worker.uploads` is present → finding naming `bucket_name` when present; fix = remove the recorded upload bucket or keep the static runtime (#269).
12. First run only: `ASTRO_CONFIG_EXTRA` / `ASTRO_CONFIG_UNREADABLE` — read `<project>/astro.config.mjs` (absent → no findings). Extract the `integrations:` value; if it is not an inline `[...]` array literal → `ASTRO_CONFIG_UNREADABLE`. Inside the array collect each `identifier(...)` callee name and each `name: 'x'` object-literal name; collect `adapter: <ident>(...)`; collect `vite: { plugins: [...] }` callee names. Read the allowed names the same way from `dev-build-astro/kit/pattern-astro-config-template.mjs` at runtime (never a hardcoded list). Each project name not in the allowed set → one `ASTRO_CONFIG_EXTRA` finding naming the item and its kind (integration/adapter/vite plugin).
13. First run only: `REPLACED_FILE_EXTRA` — for each existing file among `src/worker.ts`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `src/pages/404.astro`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[collection].xml.ts`: every `importSpecifiers` entry is allowed iff its basename matches one imported by that file's emdash replacement pattern (read `kit/emdash/pattern-emdash-*.astro|ts` for the matching pattern at runtime), OR resolves under `src/data`, OR basename matches `comp-*.astro`, `BaseLayout.astro`, `Header.astro`, `MobileNav.astro`, `Footer.astro`, `motion-observer.js`. Anything else → finding naming file + specifier.
14. Rerun only: `GENERATED_FILE_CHANGED` — `readConvertWrittenHashes(projectDir)`; when non-null, each recorded path whose live file is missing or whose sha256 differs → finding naming the path. Absent hash file → skip.

Ordering of findings: run checks in the listed order, findings within a check in sorted path order.

Type-checking the new files: run `bunx tsc --noEmit --skipLibCheck` constraints only via the repo's skills typecheck if cheap; otherwise ensure the file compiles by running the test below (Bun resolves imports at run time).

## 5. Do-not

- Do not touch `write-profile.ts`, `launch-core.ts`, `spine.ts`, any test file, any doc — other units own those.
- Do not add fallbacks or silent catches; a check that cannot read its input produces a finding, never a swallowed error outside the listed finding rules.
- Do not write or edit any test; a planned test that stays red once your code is correct is a mismatch, return it.
- Do not widen `formsYamlPathForConfig` into a workspace search; it is the dirname derivation above only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

Restated: your owned paths are only `scripts/lib/convert-shared.ts`, `scripts/lib/convert-fit.ts`, `scripts/build-seed.ts` import lines + deleted loader defs, and `deploy-core.ts`'s two lines. Everything else returns a mismatch.

## 6. Ordered steps

1. Read the listed files. (~4 reads)
2. Write `convert-shared.ts` with moved helpers + new hash/predicted functions.
3. Write `convert-fit.ts`.
4. Edit `build-seed.ts`: delete `loadCustomCompositions`, `loadTemplateCompositions`, `TemplateComposition`, import them from `./lib/convert-shared`.
5. Edit `deploy-core.ts`: add `export const formsYamlPathForConfig` and delegate `formsYamlPathFor`.
6. Run the targeted commands.
Advisory size: ~5 files, under 40 turns.

## 7. Commands

Run inside the worktree:

```bash
bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts -t "current-kit fixture"
bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "upload" 
```

(`convert-fit.test.ts -t "current-kit fixture"` must be green — clean fixture returns []. The other convert-fit case, the rerun test, needs the U2 flag and stays red in your unit — expected, report it as unverified-by-design, not a mismatch.)

## 8. Done-when, evidence and report

- `collectConvertFitFindings` returns [] on the clean fixture (paste the green result).
- build-seed test green; deploy-core upload tests green.
- Commit your chunk on the detached HEAD; return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
