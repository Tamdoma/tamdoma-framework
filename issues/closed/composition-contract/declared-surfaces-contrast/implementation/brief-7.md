# Brief U7 — built fixture site + end-to-end contrast proof

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u7` (run `bun install` there first). This worktree must contain waves 1-3 AND the U5 contrast script; verify `ls .claude/skills/test-verify/scripts/measure-text-contrast.ts .claude/hooks/tests/fixtures/declared-surfaces/recordings/` before starting — if absent, return a mismatch.

## 1. Goal

Criteria 4, 5, 6 (negative cases on real site), 9: a built Astro fixture site seeded ONLY from the U6 recordings' `output/` (never hand-written), measured end to end by `measure-text-contrast.ts` under Playwright (headless Chromium, trace on, no video). Plan decisions D5, D7.

## 2. Acceptance criteria

1. New `dev-build-astro/test/declared-surfaces/` Astro fixture project (mpa-navigation precedent): `package.json` (astro devDep per repo version), `astro.config.mjs`, `src/` (layout + pages covering every inventory kind the build emits: a custom page, a template/dynamic page, a secondary page, 404, thank-you, form-error), `build-origin.cjs` integration emitting `.build-origin.json` + `.build-published.json` (copy mpa-navigation's), and a `run.js`/playwright spec.
2. `seed.ts` (or seed step in run.js): copies tokens.yaml + design-system.md, composition JSON, and component sources from `.claude/hooks/tests/fixtures/declared-surfaces/recordings/*/output/` into the fixture's source dirs, then writes a `provenance.json` mapping every seeded file → `{recording, output_path, sha256}`. Seeding refuses to run when a needed recorded output is missing — no hand-authored tokens/compositions.
3. The site wires composition `background` states per the landed contract: one section inherits, one carries a declared name → emitted `bg-surface-<name>` class asserting emitted CSS exists, one `component_owned` section where the built HTML contains NO added background class, and one section over an image/gradient that the collector must report `unresolved`. A template page carries a deliberately low-contrast pair for the fail-then-fix proof.
4. A planted decoy `dist/` (no `.build-origin.json`, or a foreign build_id) beside the real `dist-declared/` proves `--dist-root` wins: running the script with the decoy as `--dist-root` exits with `DIST_ROOT_FOREIGN_BUILD`/`DIST_ROOT_NOT_FOUND` etc., and pointing at the real root passes.
5. Playwright spec (`e2e.spec.ts` or spec inside run.js flow, `playwright test` CLI, `--trace=on`, no video, output `.e2e-evidence`): run measure script against real dist → assert findings for the low-contrast template page name the route and producer; assert the image-backed section reports `unresolved` not fail/pass; assert every inventoried route was measured at both viewports in every emitted scheme (`coverage_basis` / report shape); apply the fix (adjust the seeded token/component value), rebuild, re-run → zero `fail` findings.
6. `package.json`: `"test:e2e:declared-surfaces": "playwright test .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/declared-surfaces/.e2e-evidence"` — NOT added to framework:verify:core (plan U7: slow e2e stays a named leaf proof).
7. `.claude/hooks/checksums.json` regenerated if any `.claude/hooks/**/*.ts` changed since U6 (run `bun .claude/hooks/scripts/generate-checksums.ts` after all edits).

## 3. Read-first

- `.claude/skills/dev-build-astro/test/mpa-navigation/` (entire fixture: run.js, astro.config.mjs, build-origin.cjs, playwright.config.ts, decoy-dist trick)
- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` (landed U5 script — CLI + report shape)
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/` (U6 outputs to seed from)
- `package.json` `test:e2e:*` lines 20-23 for the script-entry pattern
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

New files: the fixture project + seed script + spec + provenance manifest. Edits: `package.json` one script line; `checksums.json` regeneration only if needed.

Site design guidance (smallest site meeting the criteria): a 3-4 page Astro site where the layout/components read seeded composition JSON for section `background` resolution — implement the three-state resolution in the fixture's page template exactly as the landed `page-assembly.md` text describes (string → `bg-surface-<name>`, empty → inherit, `component_owned` → nothing). Emit surface CSS from seeded tokens.yaml (`--surface-<name>` + `--surface-<name>-<role>` vars, `.bg-surface-<name>` classes, `prefers-color-scheme: dark` block when tokens carry a dark scheme so the script measures both schemes).

## 5. Do-not

- Do NOT hand-write tokens.yaml/compositions/component sources in the fixture — everything seeded from recordings via seed.ts + provenance.json; wiring glue (layout.astro reading the composition, CSS emitter) may be hand-written, data files may not.
- Do NOT make `unresolved` findings fail the run; only `fail` findings do (script contract — verify, don't change).
- Do NOT edit measure-text-contrast.ts; if it misbehaves on the real site, return a mismatch with evidence.
- Do NOT add the e2e to `framework:verify:core` or `checks`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~15 files, ~70 turns; builds and browser runs take minutes)

1. Copy mpa-navigation skeleton; strip to minimal routes.
2. Write seed.ts reading recordings + provenance.json; wire layout/page rendering off seeded composition.
3. `bun install` + `bunx astro build` → `dist-declared/` with build-origin files; plant decoy `dist/`.
4. Playwright spec: fail-fix-pass sequence, unresolved, coverage, negative dist_root cases.
5. `bun run test:e2e:declared-surfaces` green; checksums regen if needed; section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u7 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

E2E green with evidence dir; all criteria proven or explicitly listed unverified; commit on the detached worktree. `Test-Change:` trailer if any existing test file changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
