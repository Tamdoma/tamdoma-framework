# Worker brief 1 — package-era-gates U1

## 1. Goal

Plan decisions D1 + D4: `runPhotoGate` renders no site that resolves at or above `PACKAGE_MIN_RENDERER` without a site-design package — that site still gets drop folders, `photo-request.md` and `photos.json` — and the three docs that describe per-site prepare state the new lane behavior.

## 2. Numbered acceptance criteria

1. In `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, the per-site prepare loop keeps `hasSitePackage` first (package lane `prepareSiteDist` + `commitPackageFavicon` unchanged), then skips with `continue` when `!versionLt(plan.rendererVersion, PACKAGE_MIN_RENDERER)`, then runs the pooled lane (`versionLt(plan.rendererVersion, FAVICON_MIN_VERSION)` ? `prepareSite` only : `verifyFaviconRecord` + `prepareSite` + `commitFavicon`) exactly as today.
2. `PACKAGE_MIN_RENDERER` is imported from `./render-sites` (same import statement or a new named member beside `RENDERER_VERSION`, `RenderNetworkHalt`, `resolveRendererVersion`, `versionDirFor`, `versionLt`); no twin constant is defined in `photo-gate.ts`.
3. Folders, `photo-request.md`, `buildPhotosDoc` validation and `photos.json` writes are untouched: every lane still reaches them.
4. Docs:
   - `subroutines/phases/photo-gate.md`: Procedure step 2 bullet (the "runs the frozen bundle's prepare mode" paragraph) becomes lane-aware — pooled sites keep the frozen-bundle prepare and catalog favicon behavior, package-era sites with a package keep the source-pipeline prepare and package favicon, package-era sites without a package get folders/request/`photos.json` only; Placement agent instructions say the placement agent reads `06-images/preview/<slug>.html` where one is rendered and the page markdown plus the target catalog otherwise; Output's artifact bullets distinguish per-lane outputs.
   - `SKILL.md` (~line 141): the "a package-less site at 1.12.0 or newer halts `SITE_PACKAGE_MISSING`" sentence is scoped to `network-build` (the halt stays true there) while the photo gate completes those sites without rendering.
   - `kit/quickref.md` (~line 17): "runs bundle prepare per site" becomes lane-aware wording.
5. Planned test cases pass: `criterion 1` and `criterion 2` in the `package-era gates` describe of `test/photo-gate.test.ts` (already committed at HEAD).

## 3. Read-first list

- Worktree: `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u1` (edit only here).
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — the per-site loop in `runPhotoGate` (the `for (const plan of plans)` block after `photo-request.md`), `SitePlan`, the existing render-sites import.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `PACKAGE_MIN_RENDERER`, `versionLt` exports.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` `describe("package-era gates")` — the assertions your change must satisfy (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `scripts/photo-gate.ts`, `subroutines/phases/photo-gate.md`, `SKILL.md`, `kit/quickref.md`. Shared test resource: none. Lands after: nothing — wave 1.

Change: inside `runPhotoGate`'s prepare loop, add the package-era skip between the `hasSitePackage` branch and the `FAVICON_MIN_VERSION` branch. Minimal shape:

```ts
if (hasSitePackage(plan.siteRoot)) { /* unchanged package lane */ }
if (!versionLt(plan.rendererVersion, PACKAGE_MIN_RENDERER)) continue; // package-era site without a package: folders/request/photos.json only
// unchanged pooled lane
```

The docstring at the top of `photo-gate.ts` may gain one sentence saying package-era sites without a package get no prepare; no other comment churn.

## 5. Do-not, reasons and exceptions

- Do not edit `test/photo-gate.test.ts` or any test file — planned tests are A's; a wrong or red planned test is a mismatch returned to A.
- Do not touch `favicon-assign.ts` or `render-sites.ts` — U2/U3 own them; editing creates cherry-pick conflicts.
- Do not weaken `SITE_PACKAGE_VERSION_UNSUPPORTED` (sub-floor packaged site must still halt through `prepareSiteDist`).
- Do not alter `planFavicons`'s `targets` argument, `ensureNetworkAssignments` inputs, or folder/request code.
- Do not run `akrogon verify` or any `checks` command — A owns those.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

Restated: the exceptions above are a revised brief from A and nothing else.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (flock-free local install is fine; if concurrent install errors appear, retry once).
2. Read the prepare loop; make the two-line change (import + `continue` guard); keep `hasSitePackage` first.
3. Update the three docs per criterion 4.
4. Run the commands in section 7; the PEG-1/PEG-2 tests go green, `criterion 3` and `criterion 4` stay red (U2/U3's work) — do not report those as your failures; report them as blocked-on-sibling only if they fail for a different reason than the red recorded below.
   - Expected reds not caused by your diff: `criterion 3` → `FAVICON_MARKS_EXHAUSTED`, `criterion 4` → `DESIGN_BINDING_UNRESOLVED`. `criterion 3` may turn green early if planFavicons' exhaustion check happens to skip — if it passes, note it, no repair needed.
5. Commit your chunk in the worktree with a conventional message, no test-file changes.

Advisory size: about 4 files, under 30 turns.

## 7. Commands

Run in the worktree `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u1`:

- `akrogon run-check --name u1-peg12 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "criterion 1"`
- `akrogon run-check --name u1-peg2 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "per-lane outputs"`

Each builds its own fixture network (~2-4 min). Report the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Both PEG-1 and PEG-2 tests pass; the three docs describe the lane behavior; one commit on detached HEAD; then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
