# Brief U2: fit collector + write-profile wiring (leaf convert-route-families)

## 1. Goal

Wire `scanRouteFamilies` through the fit collector and write-profile (plan decisions D3, D5, D6, D8). Worktree: `/home/ivan/.akrogon/worktrees/framework/convert-route-families-u2`. Prerequisite landed: `scripts/lib/route-families.ts` (U1) exists on the lane — read its exports before editing.

## 2. Numbered acceptance criteria

1. `collectConvertFitFindings` calls `scanRouteFamilies(projectDir, input.compositionMapsDir, input.offerSlug)` once; its `findings` appear in the returned list via `sorted(...)` placed immediately after `importFindings`. `importFindings(projectDir, offerSlug, scan.skipDataImports)` skips `src/**` files whose posix rel path is in that set, replacing the `predictedWritePaths` call and the `src/pages/products/`/`src/pages/categories/` prefix check. `collectConvertFitFindings`'s signature, `ConvertFitInput`, and both call sites (`write-profile.ts`, `launch-core.ts`) are unchanged.
2. `convert-shared.ts` loses `predictedWritePaths` and `STATIC_FAMILIES` (moved to route-families); `offerRouteWrites` import and other exports stay.
3. `write-profile.ts`: after the fit check passes, `const families = scanRouteFamilies(projectDir, path.resolve(args.compositionMaps), args.offerSlug);` drives: the root `[slug]` write and its route rule from `families.pagesRouteWritten`; `dropAbout` from `families.aboutDropped`; the family loop over `families.families` where `kind === "collection"` (route path `src/pages/<dir>/[slug].astro`, `[COLLECTION]` → `family.slug`, route rule `/<dir>/[slug]`); `offerRouteWrites` unchanged; the storefront `rewriteStaticRoute` loop iterates dirs of `kind === "storefront"`; kept `adaptedRoutes` each pass through `rewriteStaticRoute` (non-null by construction; skip silently if null is returned anyway). `STATIC_FAMILIES` and the local `rewriteStaticRoute` leave the file; `rewriteStaticRoute` is imported from `./lib/route-families`.
4. `put` backstop (D8): inside `put`, when `rel` (posix form) starts with `src/pages/` and the file exists at `path.join(projectDir, rel)`, `existingRouteIsSsr(absPath)` → throw `CodedError("SSR_WRITE_REFUSED", "refusing to write over SSR route " + <posix rel>)`. Nothing else in `put` changes; the throw happens at staging, before the disk-write loop.
5. No behavior change for the current fixture: happy path still writes `src/pages/locations/[slug].astro` with `getEmDashEntry("locations"`, `'/locations/[slug]'` route rule, adapted products/categories routes, `src/pages/[slug].astro`, and no `about.astro`.

## 3. Read-first list

- `scripts/lib/route-families.ts` (U1's landed module — the interface)
- `scripts/lib/convert-fit.ts` (`collectConvertFitFindings` ordering, `importFindings`, `predictedWritePaths` use)
- `scripts/lib/convert-shared.ts` (`predictedWritePaths`, `STATIC_FAMILIES` to delete)
- `scripts/write-profile.ts` (fit check, `put`, root `[slug]` block, family loop, storefront loop, disk writes)
- `scripts/lib/offer-routes.ts` (`offerRouteWrites`, `pinSiteUrl`, `escapeJsString`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `scripts/lib/convert-fit.ts`, `scripts/lib/convert-shared.ts`, `scripts/write-profile.ts`. Interfaces consumed (from route-families.ts): `scanRouteFamilies`, `RouteFamily`, `existingRouteIsSsr`, `rewriteStaticRoute`, `STATIC_FAMILIES` (re-export for the storefront loop's skip list if needed — the loop iterates `kind === "storefront"` instead). `write-profile` keeps its `put(rel, content)` signature. U3 (same wave, disjoint files) consumes the module directly; nothing passes between you.

## 5. Do-not, reasons and exceptions

- Do not touch `launch-core.ts` or `ConvertFitInput` — the locked design forbids collector call-site changes.
- Do not touch tests, `build-seed.ts`, `fill-local.ts`, `export.ts`, `convert.md`, or `lib/route-families.ts` itself — a defect in the module returns a mismatch naming the function and the wrong result, never a fix inside this unit.
- Do not keep `predictedWritePaths` as a shim — the plan deletes it.
- A red planned test that is wrong returns a mismatch with the assertion and the real output.
- Restating: deviations need a mismatch return, not a wider diff.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read route-families.ts, then convert-fit.ts: insert the scan + findings wiring and switch `importFindings` to the skip set.
3. convert-shared.ts: remove `predictedWritePaths` + `STATIC_FAMILIES` and their now-unused imports.
4. write-profile.ts: swap the loops per criterion 3, add the `put` backstop, import `rewriteStaticRoute`/`existingRouteIsSsr`/`scanRouteFamilies`, delete the local function and `STATIC_FAMILIES`.
5. Typecheck: `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` on the three touched files plus `lib/route-families.ts` and `lib/convert-fit.ts` from the skill dir.
6. Run the targeted tests in section 7.
7. Commit your files in one commit.

Advisory: 3 files, under 40 turns.

## 7. Commands

- `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts .claude/skills/dev-build-emdash/scripts/write-profile.ts .claude/skills/dev-build-emdash/scripts/lib/route-families.ts`
- `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'route-families'` — all 9 new cases; report any red as evidence, never fix the test.
- `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'happy path|rerunning on converted output|offer slug writes offer routes|generated file edited'`
- `bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts`

## 8. Done-when, evidence and report

All three files changed, typecheck clean, `route-families` tests green or a red mismatch returned with output, commit id returned. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
