# Brief-2: frozen 1.0.1 tight-list test

## 1. Goal

Prove the tight-list fix through the frozen 1.0.1 bundle, not the source. Plan decisions: D4 (spawn `render.js`, assert on dist HTML).

## 2. Numbered acceptance criteria

- C1: New `test/render-frozen-tight-list.test.ts` builds a real fixture site, adds one page whose body holds a tight list (`- **A** b c.\n- **D** e f.\n`), renders it through `renderers/1.0.1/render.js`, and asserts on that page's dist HTML: no `<p[\s>]` inside any `<li>…</li>` span, and equal counts of `<p[\s>]` and `</p>`.
- C2: Fail-first evidence: the same flow pointed at `renderers/1.0.0/render.js` fails the C1 assertion (old bundle lacks the fix). Paste the failing output from a temp run; do not commit a 1.0.0 assertion.
- C3: The test runs under `bun test` in `./test/` with no extra wiring and passes.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — copy the `renderWithVersion` spawn pattern and the `extendSite` 4-write pattern (sitemap + markdown + schema + slot-plan).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `makeRunRoot`, `linkOrSandboxClaude`, `buildFixtureSites`, `siteRootOf`, `fixtureSiteUrl` exports.
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts` — request JSON shape `{site_root, site_id, site_url, seed}`, stdout `{renderer_version, written}`.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` tight-list case — copy the assertion shape (`<li>` scan, open/close counts).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff wins.
- Open the index only on a gap in this list.

## 4. Change list and needed interfaces

- New file only: `.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts`.
- Run root: fixed `.temp/frozen-tight-list` subdir (distinct from sibling suites), removed before and after (try/finally). Render only `site-1` through the bundle; assert `renderer_version` in stdout is `1.0.1`; read `dist/leak-detection-basics/index.html` (or the chosen new slug) for C1.
- Chunks that must land first: brief-1 (frozen `1.0.1/render.js` exists at this worktree's HEAD). Paths this unit owns: the new test file. Shared test resource: none (own `.temp` subdir). Consumed output: `renderers/1.0.1/render.js` from brief-1.

## 5. Do-not, reasons and exceptions

- Do not import source `markdownBodyToHtml` for the assertion; the point is the frozen bundle. Exception: none.
- Do not grep `render.js` text; behavior evidence only, vanity checks are forbidden. Exception: none.
- Do not touch any other test, script, or fixture; units 1, 3, 4 own them. Exception: revised brief from B.
- Do not commit `.temp/` output or the temp 1.0.0 fail-first run. Exception: none.
- Do not call the paid Anthropic API (subscription only). Exception: none.
- Restated: scope and the frozen-bundle rule are locked; the way past one is a mismatch return with evidence, and the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. `bun install` in the worktree, then read the `renderWithVersion` + `extendSite` patterns. (Setup.)
2. Write the C1 test first. Run it against `1.0.1` to show green. (File: new test; criteria C1/C3.)
3. Temp-run the same flow against `1.0.0` to show the assertion failing; paste the output, delete temp artifacts. (Criterion C2.)
4. Re-run the committed test file once more, run the section-7 gate, `git add` only the new file, commit, return the commit ID with the section-8 report.

Advisory size: about 1 file, under 8 turns.

## 7. Commands

Changed-test gate (run before returning, with this exact base):

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175 bun run hooks:parity && bun run contracts:verify
```

Targeted iteration (run in the worktree; do not run the whole `test:render-satellite` suite, sibling files land separately and B runs the full suite):

```bash
bun test ./.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts
```

## 8. Done-when, evidence and report

Done when C1–C3 hold, the gate passes, and only the new test file is committed. Paste the green run, the temp 1.0.0 red run, and the gate result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
