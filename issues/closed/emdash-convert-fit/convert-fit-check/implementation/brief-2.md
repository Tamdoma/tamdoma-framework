# Brief 2 — write-profile fit wiring (unit U2, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/convert-fit-check-u2
Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree before testing.
The wave-1 unit already landed: `scripts/lib/convert-shared.ts` and `scripts/lib/convert-fit.ts` exist and are committed on the HEAD your worktree detached from. Read them first; do not modify them — a gap or defect there is a mismatch return.

## 1. Goal

Wire the collector into write-profile before its first write, move its duplicated helpers onto the shared module, require `--composition-maps`, record generated-file hashes, and update the convert route doc + spine runner. Plan decisions D2, D4, D11, D13.

## 2. Acceptance criteria

1. `write-profile --project P --deploy-config D --analytics-config A --registry R --composition-maps M` on a clean fixture exits 0 and behaves exactly as before (all existing assertions unchanged).
2. Without `--composition-maps` it exits 2 `USAGE`.
3. On a fixture with any finding it exits 1 printing one `CONVERT_UNFIT:` error listing every finding line, before `resetStepRecords` and before any file write.
4. A successful run writes `.emdash/written-hashes.json` ({rel: sha256} over every `writes` key except `.gitignore`, `package.json`, `bun.lock`) after `bun install`, before `writeRemovedPaths`.
5. `spine.ts` write-profile step argv carries `--composition-maps <project>/inputs/composition-maps`.
6. `subroutines/convert.md` shows the flag and documents the fit check, one findings list, and the fix per finding code.
7. `test/write-profile.test.ts` `baseArgs` gains `--composition-maps`; every test in that file passes.

## 3. Read-first

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (whole file — you rewire it)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts`, `lib/convert-fit.ts` (wave-1 output)
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` (`CodedError` — reuse this one)
- `.claude/skills/dev-build-emdash/scripts/spine.ts` `CONVERSION_STEPS` (~:172)
- `.claude/skills/dev-build-emdash/subroutines/convert.md`
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` + `test/negative/write-profile/*` (already committed — read to know expected finding output)
- ponytail.md in this skill folder

## 4. Change list and interfaces

### `scripts/write-profile.ts`

- `parseArgs`/`Args`: required `--composition-maps` (both `--flag value` and `--flag=value` forms, matching existing style); missing → `CodedError("USAGE", ...)` listing it among required flags.
- Delete the local `CodedError` class; import it from `./lib/offer-content`. Delete local `CodedError`-only duplicates now owned by convert-shared: `CODE_EXTENSIONS`, `GENERATED_MIDDLEWARE_MARKER`, `CHROME_FILES`, `KNOWN_SHARED_IMPORTS`, `CHROME_PREAMBLE`, `rewriteChrome`, `listFilesRecursive`, `importSpecifiers`, `isUnderDir`, `staticDistDir`, `readBuildOrigin`, `extractSiteTitle` — import them from `./lib/convert-shared`. Keep file-local: `parseArgs`, `readRegistryFile`, `defaultRegistryPath`, `extractConsentBanner`, `extractLayoutMarkup`, `jsStringLiteral`, `rewriteStaticRoute`, `extractHtmlLang`, `findJsonLdGraph`.
- `main`, in order:
  1. `const args = parseArgs(...)`, `const projectDir = path.resolve(args.project)` — unchanged.
  2. NEW: `const findings = collectConvertFitFindings({ projectDir, deployConfigPath: path.resolve(args.deployConfig), compositionMapsDir: path.resolve(args.compositionMaps), offerSlug: args.offerSlug })`; if `findings.length > 0` throw `new CodedError("CONVERT_UNFIT", "conversion fit check failed:\n" + findings.map(f => "- " + f.code + " " + f.path + ": " + f.detail + " — fix: " + f.fix).join("\n"))`.
  3. `resetStepRecords(projectDir)` — moves AFTER the collector call.
  4. Middleware read: keep reading `src/middleware.ts` for the rerun flag, but delete the `MIDDLEWARE_EXISTS` throw (collector owns it).
  5. Delete `SITETITLE_MISSING`-throwing `extractSiteTitle` call site? No — keep calling the shared `extractSiteTitle` for the first-run branch (collector guarantees it succeeds); delete the three `BRAND_FILE_MISSING` throws (collector owns them; keep the `logoSrc`/`faviconSrc` computations — they feed the config template). Keep rerun `siteName` extraction as is.
  6. Delete the `DATA_IMPORT_REMAINS` final-scan block: the `overwritten` set stays ONLY for `dropAbout` bookkeeping (`overwritten.add(about.astro)`)? No — `overwritten`/`finalContent`/`dataDir` exist solely for the deleted scan; remove all three. (Check `overwritten` has no other use before deleting — it does not.)
  7. After `bun install` succeeds and before `writeRemovedPaths`: build `Map<rel, sha256>` over every `writes` key except `.gitignore`, `package.json`, `bun.lock`, hashing the bytes just written at `path.join(projectDir, rel)`; `await writeConvertWrittenHashes(projectDir, map)` (from convert-shared). Use `node:crypto` createHash.
- Failure-code docstring at file top: add `CONVERT_UNFIT`.

### `scripts/spine.ts`

`CONVERSION_STEPS` write-profile argv: append `"--composition-maps", path.join(p, "inputs", "composition-maps")`.

### `subroutines/convert.md`

- Step 1 command gains `  --composition-maps <composition_maps_path>`.
- After the command add the fit-check paragraph: write-profile runs the same read-only fit check launch-preflight runs (needed because the route can run without preflight); any finding prints one `CONVERT_UNFIT` error listing every finding and exits 1 before any write and before step records reset.
- Add a `Finding codes` table: each code, what trips it, the fix: `SITETITLE_MISSING` (literal `siteTitle` const needed in BaseLayout), `SHARED_DATA_MISSING` (restore src/data/shared/site-chrome.json|navigation.json), `BRAND_FILE_MISSING`, `STATIC_BUILD_EVIDENCE` (rebuild the static dist; needs dist with .build-origin.json site, root csp-policy.json, .page-map.json), `MIDDLEWARE_EXISTS` (remove hand-written src/middleware.ts), `DATA_IMPORT_REMAINS` (move the import off src/data; only product/category routes keep data imports), `ALIAS_UNRESOLVED` (fix the tsconfig paths target or remove the import), `ASTRO_CONFIG_EXTRA` (remove the integration/adapter/vite plugin — the EmDash kit config replaces the config), `ASTRO_CONFIG_UNREADABLE` (make integrations an inline array literal), `REPLACED_FILE_EXTRA` (move the component/behaviour off the file the kit replaces), `CHROME_DATA_OUTSIDE_REWRITE` (move chrome data reads into Header/MobileNav/Footer or pass props), `ROLE_UNMAPPED` (add a kit block-map row or rename the composition shape), `BLOCK_RENDERER_MISSING` (add src/components/<name>.astro), `FORMS_DECLARED` (EmDash has no forms; stay static until #269), `FORMS_YAML_INVALID`, `WORKER_UPLOADS` (EmDash has no uploads; #269), `DEPLOY_CONFIG_INVALID`, `GENERATED_FILE_CHANGED` (a file write-profile generated changed; restore it or delete it and re-run clean), `COMPOSITION_INVALID`.

### `test/write-profile.test.ts`

`baseArgs` only: append `"--composition-maps", path.join(projectDir, "inputs", "composition-maps")`. This is a committed planned-test change — your commit must carry `Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts adds --composition-maps to baseArgs for the new required flag; no existing expectation changed`.

## 5. Do-not

- No collector changes, no new findings, no test expectation edits beyond the `baseArgs` line.
- Do not touch launch-core.ts, launch docs, SKILL.md, route-cli.test.ts — that is the sibling unit.
- write-profile must still print `wrote:`/`removed:`/`env names:`/`write-profile: ok` identically.
- No fallback if the collector module is missing; a wrong interface is a mismatch return.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A.

## 6. Ordered steps

1. Read convert-shared/convert-fit + write-profile.
2. Rewire write-profile (imports, arg, collector call, deleted guards, hash write).
3. Edit spine.ts argv.
4. Edit convert.md.
5. Edit baseArgs.
6. Run targeted commands.
Advisory: ~5 files, under 35 turns.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts
```

Both must be fully green (the second includes the rerun + drift coverage). Also run once and report:

```bash
bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts -t "write-profile" 2>/dev/null || bun test ./.claude/skills/dev-build-emdash/test/spine.test.ts
```

(Use whichever form exercises the conversion stage; spine may be slow — report wall time.)

## 8. Done-when, evidence and report

- write-profile.test.ts fully green; convert-fit.test.ts fully green.
- `CONVERT_UNFIT` refusal shows all findings at once (the unfit-fixture test proves it).
- Commit on your detached HEAD; return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
