# Brief U8: contrast lib and admin e2e (emdash-conversion)

## 1. Goal

Implement pure `scripts/lib/contrast.ts` and the Playwright admin-branding run `test/e2e.spec.ts` proving brief C7 on the filled local fixture. Plan decisions: D5. Plan IN2 included here.

## 2. Numbered acceptance criteria

1. `lib/contrast.ts` exports a pure `contrastRatio(fg, bg): number` (WCAG relative-luminance ratio) plus `assertLogoContrast(logoColor, headerBg, min): void` throwing `LOGO_CONTRAST_LOW` below the minimum. Unit tests pin the ratio on known pairs (black/white, one mid pair) and the throw boundary.
2. `test/e2e.spec.ts` is a Playwright run (headless Chromium, trace on, no video) on the filled local fixture (real convert chain through fill-local in setup, scratch copy): admin signs in through dev-bypass, dismisses the "Get Started" dialog, and asserts Croatian labels in the sidebar, block picker, a select field's dropdown, its selected value, and list view (rows load, not "Collection not found"); admin shows configured site name, logo, favicon, footer label; logo meets the contrast check via `lib/contrast.ts` against the admin header background. The trace path goes in the written report.
3. The spec skips under Bun exactly like the kit e2e (`underBun` guard + `Bun.write`/`spawn`/`spawnSync` shims for `startLocalEmDash`), so `bun test` over the skill dir stays green.
4. A low-contrast-logo fixture fails `LOGO_CONTRAST_LOW` (unit-level through `assertLogoContrast` on the fixture's logo/header colors, plus the e2e asserting the failure when pointed at it).
5. The dev token stays in memory and is never printed or written; committed fixture files are byte-identical after the run (entry-ids placeholders restored like the kit e2e).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (copy the Bun-guard preamble, dev-bypass sign-in, dialog dismissal, entry-ids restore pattern)
- Landed U3 fixture (brand files, Croatian labels source), U4/U6 scripts (convert chain for setup)
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test` (existing contrast-check precedent; reuse its ratio math if suitable)
- Design admin-branding S3: labels in sidebar/list/picker/dropdown/selected once options are plain strings; "Get Started" dismissed first

## 4. Change list and needed interfaces

Owned paths: `scripts/lib/contrast.ts`, `test/e2e.spec.ts`, `test/contrast.test.ts`, `test/negative/logo-contrast-low/`.
Landed prerequisites: U3, U4, U6. Consumed output: convert chain CLIs; fixture brand/label paths.
Binding facts: Playwright runs headless Chromium with `--trace=on` and no video via `bun run test:e2e:emdash-conversion`; trace output goes under the skill test dir; `admin.footerLabel`, `siteName`, `logo`, `favicon` come from the converted fixture config.

## 5. Do-not, reasons and exceptions

- Do not stub admin auth or the dev server; the standing rule requires the real dev-bypass admin. Exception: none.
- Do not commit trace output or evidence files; record the trace path in the report only. Exception: none.
- Do not edit the fixture in place; convert a scratch copy. Exception: none.
- Do not print the dev token. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: real browser plus real server, no committed traces, scratch only, no token output; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree plus `bunx playwright install chromium` only if the browser is missing (check first; do not install globally); read kit e2e, U3/U4/U6 reports (all criteria).
2. Contrast unit tests first, then `lib/contrast.ts` (C1, C4 unit half).
3. e2e spec per C2 with the Bun-guard preamble copied from the kit; low-contrast run (C2-C4).
4. Run `bun test` on owned non-spec paths (spec must skip), the Playwright command, and the section 7 command (C5).
Advisory size: about 5 files, under 30 turns. Browser run takes minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted `bun test` results, Playwright results with trace path, and the section 7 command. Commit only owned paths (no traces); return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
