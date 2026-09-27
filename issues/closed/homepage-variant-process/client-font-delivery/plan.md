# Plan: client-font-delivery

Direct synthesis. `debate: no`, no positions or rebuttals. Built from `brief.md`, `design.md`, and live files in the worktree.

Brief vs design: no conflict. Design scope notes (T1-A parts owned by sibling leaves, `_variant-code/` owned by variant-code-carry) are followed as written.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `learnings/LESSONS.md` (relevant: plan-named-fixture-sibling-file 2026-09-18, bun-test-path-needs-dot-slash 2026-09-13, leaf-artifacts-authoritative-checkout 2026-09-13)
- `package.json` scripts (`framework:verify:core`, `hooks:verify:core`)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (self-test table near 239-243, `runSiteUrlSelfTest` pattern)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` (163-214)
- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` (full)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (shared-script style reference)

## Interfaces

- Note container, identical in variant `<script id="font-delivery">`, `_font-delivery.json`, `<project>/font-delivery.json`: `{assets_root, fonts: []}`.
- `assets_root` is relative to the directory holding the note: `assets` (variant), `_font-assets` (components), `public/fonts` (build).
- Font entry: `family`, `roles[]`, `faces[{weight_min, weight_max, style}]`, `variable_axes[{tag, min, max}]`, `language_coverage[]`, `source`, `files[{path, weight_min, weight_max, style}]`, `embed_url|null`, `license_evidence`, `access{status, evidence, owner}`, `chosen_by: client|variant`.
- `files[].path` is relative to `assets_root` and never changes across stages.
- CLI: `check-font-delivery.ts --dir <dir>`, `check-font-delivery.ts --self-test`.
- Output: `FONT_INPUT_MISSING family=<f> input=<license|kit-access|files> owner=<client|operator>`, `FONT_NOTE_STALE file=<file> family=<family>`. HALT literals `FONT_INPUT_MISSING`, `FONT_NOTE_STALE`.
- Build check reads `<project_path>/font-delivery.json` and inspects `dist/`.

## Decisions

- D1: Note schema follows design interfaces verbatim, including `chosen_by`. No extra fields.
- D2: Stages copy local files and change only `assets_root`. `files[].path` and face identity stay identical from variant to build.
- D3: `check-font-delivery.ts` is dependency-free bun TS. `--dir` reads every top-level `variant-*.html`, plus `final.html` and `_font-delivery.json` when present. No network calls.
- D4: Staleness compares CSS `font-family` names against note families. Generic families (`serif`, `sans-serif`, `monospace`, `cursive`, `fantasy`, `system-ui`, `ui-serif`, `ui-sans-serif`, `ui-monospace`) are excluded.
- D5: Input gates: `local` needs every file present under `assets_root`, extension `.woff2`/`.woff`/`.ttf`, and non-empty `license_evidence`. `provider-embed` needs `embed_url`, non-empty `license_evidence`, `access.status: granted`. `google` and `system` need nothing more.
- D6: Build check: for each declared face of `local` or Fontsource `google`, `dist` must hold an `@font-face` for that family covering the face weight range and style, with `src` pointing at a file present in `dist`. `provider-embed` or `google`-link needs a `<link href>` exactly equal to `embed_url`. `system` needs nothing. Missing note fails naming the file.
- D7: Weight match covers single weight (`400`), range (`100 900`), and variable axes. Style matches exactly (`normal|italic|oblique`).
- D8: Build fixtures live in `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/` as 10 named dirs (`google`, `licensed-local`, `hosted-kit`, `system`, `nested-local`, `wrong-kit-same-host`, `missing-weight`, `missing-file`, `undeclared-family`, `missing-note`). Self-test `--self-test-font-delivery` copies each to tmpdir like `runSiteUrlSelfTest` and each negative asserts its own message.
- D9: `font-setup.md` loads per `source` with no hardcoded weights or `latin` subset. Fontsource uses recorded `faces` + `language_coverage`; `<link>` to `embed_url` only when the package is missing. `local` writes `@font-face` for recorded faces only. `provider-embed` adds the exact `<link>` in `BaseLayout.astro`. `system` loads nothing.
- D10: Doc edits touch only the listed lines and sections. No adjacent cleanup or rewording.
- D11: `package.json` adds `test:font-delivery` (`node .../verify-astro-architecture.js --self-test-font-delivery`) and `test:font-inputs` (`bun .../check-font-delivery.ts --self-test`), both appended to `framework:verify:core`.
- D12: E2E is the two real self-test commands run on fixtures, logs under `.temp/homepage-variant-process/client-font-delivery/`. No browser run here.

## Acceptance criteria

- AC1: Components copy variant note local files to `_font-assets/`, write `_font-delivery.json` with `assets_root: "_font-assets"` and unchanged `files[].path`; library loads from the note; the two tokens.yaml font lines are gone.
- AC2: Mockups load from `_font-delivery.json`; the five Google-import lines are gone.
- AC3: `font-setup.md` reads the note, copies to `public/fonts/`, writes `<project>/font-delivery.json` with `assets_root: "public/fonts"`, per-source loading, no hardcoded weights.
- AC4: Build check enforces D6, fails without note.
- AC5: Build self-test matrix passes 5 pass fixtures and fails 5 negative fixtures, each with its own message.
- AC6: `test:font-delivery` exists and runs in `framework:verify:core`.
- AC7: CSP guide lists per-source `font-src`/`style-src`; tailwind and performance docs no longer present Google as the only external path.
- AC8: `--dir` enforces D5, prints `FONT_INPUT_MISSING` with family/input/owner, exits non-zero, never probes network.
- AC9: `--dir` prints `FONT_NOTE_STALE` with file/family on CSS-vs-note mismatch, exits non-zero.
- AC10: `--self-test` covers all four sources passing, missing file, empty license, `.otf`, missing `embed_url`, `access.status: missing`, nested path passing at variant and components stages with same path, repaired variant adding a font with missing file, `final.html` stale font, empty `fonts` passing. `test:font-inputs` exists in `framework:verify:core`.
- AC11: `variant-assembler.md` Step 6.6 runs the script on the mockups dir, halts with the two HALT literals, never swaps silently.
- AC12: `publish.md` Step 2.9 runs the script on the staged serving set before upload, same HALT literals.
- AC13: `whole-skill-mockup-refine.md` Step 6.1 updates the working-copy note when a design edit changes fonts.
- AC14: `test:font-delivery`, `test:font-inputs`, `hooks:verify`, `skills:scan`, `contracts:verify` exit 0.
- AC15: E2E logs from the two real commands exist under `.temp/homepage-variant-process/client-font-delivery/` with exit codes recorded.

## Ordered checklist

Order is review ease only. No execution dependency exists.

1. New `.claude/skills/_shared/scripts/check-font-delivery.ts` (AC8, AC9): arg parse `--dir`/`--self-test`, note readers, D5 gates, D4 staleness scan, exact output lines, non-zero exit on any gap.
2. New `.claude/skills/_shared/scripts/fixtures/font-delivery/` (AC10): one dir per self-test case above, each case grepped in its named dir (per 2026-09-18 lesson), hand-made variant folders and component-shaped folders for the nested-path stage check.
3. Rewrite `checkFontDeliveryEvidence` in `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` 163-214 (AC4): read `<project>/font-delivery.json`, implement D6/D7, keep return shape `{ok, files, message}`.
4. New fixtures `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/` + `--self-test-font-delivery` in `verify-astro-architecture.js` self-test table (AC5): 10 named dirs, tmpdir-copy pattern, per-case expected message assertion.
5. `package.json` (AC6, AC10, AC14): add `test:font-delivery` and `test:font-inputs`, append both to `framework:verify:core`.
6. Rewrite `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` frontmatter/Input/Process/Step 7 (AC3): read `_font-delivery.json`, per-source D9 loading, copy + note write, preload data per path.
7. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` lines 760 and 1035 (AC3): point font loading and BaseLayout preload consumption at the note and per-source outputs.
8. `.claude/skills/design-create-components/subroutines/build/component-construction.md` 71-72 (AC1): replace tokens.yaml font lines with note read, file copy, `_font-delivery.json` write.
9. `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` 141 (AC1): same replacement in Step 3.
10. `.claude/skills/design-create-components/kit/contracts.md` after Naming Convention 392-402 (AC1): new `_font-delivery.json` section (location beside `_component-map.json`, `assets_root`, load-from-note rule).
11. `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` 150 and 196 (AC2): load fonts from `_font-delivery.json`, drop Google-import requirement.
12. `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` 187 (AC2): same replacement.
13. `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` 105 (AC2): replace `fonts.googleapis.com` check row with note-evidence check.
14. `.claude/skills/design-create-mockup/kit/contracts.md` 115 (AC2): replace Google-import checklist line.
15. `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` new Step 6.6 between 180 and 181 (AC11): run script on mockups dir, HALT literals with script output.
16. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` new Step 2.9 after Step 2.6 before Step 3 (AC12): run script on staged `<publish_dir>`, same HALT literals.
17. `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` new Step 6.1 between 161 and 163 (AC13): update working-copy note when a design edit changes fonts or loading.
18. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` 23, 72, 125, 143, 159-161 (AC7): per-source `font-src`/`style-src` table and examples.
19. `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` 150-166 (AC7): font loading section covers local/Fontsource/embed/system, no Google-only framing.
20. `.claude/skills/dev-build-astro/libraries/performance-checklist.md` ~755-765 origins-list area (AC7): fonts row no longer names Google as the only external path.
21. E2E run + report (AC15): run both real commands, save logs under `.temp/homepage-variant-process/client-font-delivery/`, record paths and exit codes.

## Agent and human docs affected

- `component-construction.md`: agent build step now reads the font note instead of tokens.yaml fonts.
- `design-create-components/.../whole-skill-default.md`: agent phase step now reads the font note.
- `design-create-components/kit/contracts.md`: agent contract adds the `_font-delivery.json` section.
- `whole-skill-page-mockups.md`: agent phase loads mockup fonts from the note.
- `page-builder.md`: agent build step loads page fonts from the note.
- `page-assembler.md`: agent finalize check verifies note evidence, not a Google link.
- `design-create-mockup/kit/contracts.md`: agent checklist drops the Google-import line.
- `variant-assembler.md`: agent gains blocking Step 6.6 font-input check.
- `dev-lens-connector/.../publish.md`: agent gains blocking Step 2.9 pre-upload font check.
- `whole-skill-mockup-refine.md`: agent gains Step 6.1 note sync on font edits.
- `font-setup.md`: agent build phase implements per-source loading from the note.
- `dev-build-astro/.../whole-skill-default.md`: agent phases point at note-based font loading.
- `csp-security-guide.md`: human and agent reference for per-source CSP origins.
- `tailwind-integration-reference.md`: human and agent reference for per-source font loading.
- `performance-checklist.md`: human checklist no longer Google-only for fonts.

## Verification

Run from the worktree root. All exit 0 except the negative-fixture assertions inside the self-tests, which assert failure per case.

- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` — AC10 matrix green.
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-font-delivery` — AC5 matrix green.
- `bun run test:font-delivery` and `bun run test:font-inputs` — AC6, AC10 wiring.
- `bun run hooks:verify`, `bun run skills:scan`, `bun run contracts:verify` — AC14.
- `grep -rn "google_fonts_url\|fonts.googleapis.com" <touched skill docs>` — confirms only intentional per-source mentions remain (AC1, AC2, AC7).
- E2E: save both self-test outputs to `.temp/homepage-variant-process/client-font-delivery/` and record paths plus exit codes — AC15.

## Open limitation

Kit access is never probed over the network. The recorded `access.status` is the gate, so a stale `granted` needs the named owner to fix it. Visual font rendering stays with rendered-variant-review and the build's own verification.

## Dependencies

None. Fixtures are hand-made variant folders, component folders, and Astro-like `dist` trees.

## Credentials

None. No env vars. A provider kit URL is not a secret. No `.env` check needed.

## Implementation notes (2026-09-23)

Refinements only. No locked decision changes.

- N1 refines D2/D5: an HTML-embedded note resolves files as `<dir-of-HTML>/<assets_root>/<files[].path>`. A `_font-delivery.json` note resolves as `<dir-of-JSON>/<assets_root>/<path>`.
- N2 refines D5: provider-embed with missing or empty `embed_url` reports `input=kit-access`.
- N3 refines D5: a local file with a disallowed extension reports `input=files`.
- N4 refines D6: the rewritten `checkFontDeliveryEvidence` drops the old `@theme --font-heading` gate and the no-dist skip. The note is the authority. A missing note fails and names the file.
- N5 refines D4: scan `<style>` blocks and `style=""` attributes. Split each `font-family` value on commas, strip quotes and whitespace, check every non-generic name against the note.
- N6 refines D8: each of the five negative build fixtures asserts its own message substring.
