# Worker brief 2 — package-era-gates U2

## 1. Goal

Plan decision D2: catalog favicon planning in `favicon-assign.ts` excludes every site whose resolved renderer is at or above `PACKAGE_MIN_RENDERER`, at photo-gate and at build — package-era sites never consume a catalog mark.

## 2. Numbered acceptance criteria

1. In `planFavicons` (`scripts/favicon-assign.ts`), the `faviconTargets` filter gains `versionLt(version, PACKAGE_MIN_RENDERER)`; the existing `!versionLt(version, FAVICON_MIN_VERSION)` and `!hasSitePackage(siteRoot)` conjuncts stay.
2. The live-held record scan excludes a config site resolving package-era the same way it excludes `hasSitePackage` sites today: for non-target live sites the resolved version is the `renderer_version` field of `07-build/build-record.json` when present, else the current `RENDERER_VERSION` (imported from `./render-sites`, which `render-sites.ts` exports; `planFavicons` stays synchronous — read the record's `renderer_version` with `JSON.parse`/`readFileSync`, never `resolveRendererVersion` which is async). Recordless held sites are package-era by definition and are skipped without their record being read or corrupt-checked. For target sites the `input.targets` map supplies the version — never re-read the record for a site the map already names.
3. `PACKAGE_MIN_RENDERER` and `RENDERER_VERSION` come from `./render-sites` (no twin constants in `favicon-assign.ts`; there is already a `versionLt` import from it).
4. Planned test case passes: `criterion 3` in the `package-era gates` describe of `test/photo-gate.test.ts` (committed at HEAD) — two package-less Z-letter sites with all 24 Z marks held complete `runPhotoGate` with no `favicon-assignment.json` written for them.
5. Existing `planFavicons` behavior is unchanged for pooled sites: the `photo gate favicon pins` tests and the rest of the file's pooled favicon assertions still pass (the file is long; run at least the favicon-pins cases and report the run you did).

## 3. Read-first list

- Worktree: `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u2` (edit only here).
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `planFavicons` (`faviconTargets` filter ~line 208, live-held scan ~line 230), `readRecordedMark`, `faviconRecordPath`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `PACKAGE_MIN_RENDERER`, `RENDERER_VERSION`, `versionLt`, `resolveRendererVersion` (for reference only).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` `describe("package-era gates")` criterion-3 test and the `photo gate favicon pins` describe (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `scripts/favicon-assign.ts`. Shared test resource: none. Lands after: nothing — wave 1.

Shape: inside `planFavicons`, derive a per-site "package-era" predicate used by both the `faviconTargets` filter and the live-held scan:

```ts
const catalogEligible = (siteId: string, version: string | undefined): boolean => {
  const resolved = version ?? readRecordedRendererVersion(siteRoot(siteId)) ?? RENDERER_VERSION;
  return !hasSitePackage(siteRoot(siteId)) && versionLt(resolved, PACKAGE_MIN_RENDERER);
};
```

`readRecordedRendererVersion` is a small local that returns `JSON.parse(readFileSync(...build-record.json)).renderer_version` as string | undefined (missing file or missing field ⇒ undefined ⇒ current renderer ⇒ package-era ⇒ excluded). Do not call `parseBuildRecord` — the scan tolerates absent/malformed state for `hasSitePackage` sites already.

Update the file docstring's eligibility note (the "the bundle a site is pinned to decides whether its pages link" paragraph) in the same edit: catalog eligibility is pooled-renderer-only.

## 5. Do-not, reasons and exceptions

- Do not edit test files — a wrong or red planned test is a mismatch returned to A.
- Do not touch `photo-gate.ts`, `render-sites.ts`, `site-dist.ts`, `variant-assignment.ts` — sibling units/lanes own them.
- Do not change `FAVICON_MIN_VERSION` semantics for pooled sites or the reassign eligibility rule (`favicon_reassign` still requires live + `faviconTargets` + recorded mark).
- Do not add schema validation to the record read — a non-JSON or malformed build record resolves to undefined and is simply not a pooled holder (recorded mark eligibility is decided by `favicon-assignment.json` presence, not the build record).
- Do not run `akrogon verify` or `checks` — A owns those.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

Restated: the exceptions above are a revised brief from A and nothing else.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `planFavicons` end to end; add the predicate + import; apply to both spots.
3. Run the commands in section 7.
4. Commit your chunk in the worktree with a conventional message.

Advisory size: 1 file, under 20 turns.

## 7. Commands

Run in `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u2`:

- `akrogon run-check --name u2-peg3 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "outnumbering free catalog"`
- `akrogon run-check --name u2-favpins -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "favicon pins"`

The first builds its own fixture network (~2-4 min); the second is quicker. Report the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

PEG-3 green, favicon-pins cases green, one commit on detached HEAD; then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
