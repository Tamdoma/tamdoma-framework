# Review A: client-font-delivery

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `621b9c025e6c5d5ff0b9276fd60a40ad0cf12cef`
Phase: check.review, slot A. `debate: no` — no positions/rebuttals to read.

## Verification evidence

- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` rerun at head: 11/11 PASS (AC8-AC10).
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-font-delivery` rerun at head: 10/10 PASS (AC5).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`: 288 pass, 0 fail — the removed `font-setup:design_system_path` allowlist entry matches the rewritten frontmatter input `font_delivery_path`.
- E2E logs exist at `.temp/homepage-variant-process/client-font-delivery/test-font-{delivery,inputs}.log`, both showing all-PASS output (AC15).
- `package.json`: `test:font-delivery` + `test:font-inputs` appended to `framework:verify:core` (AC6, AC10).
- No `AREA.md` files in the diff; `docs/reference-index.md` names no touched file, nothing stale.

## Code review

- `check-font-delivery.ts`: `--dir` scans top-level `variant-*.html` + `final.html` + `_font-delivery.json` (D3). D5 gates correct: local = files exist + `.woff2/.woff/.ttf` + license; provider-embed = embed_url + license + `access.status: granted` (N2: missing embed_url reports `kit-access`); google/system ungated. D4 staleness scans `<style>` blocks and `style=""` attrs, splits on commas, strips quotes, excludes the exact generic list (N5). Output literals `FONT_INPUT_MISSING`/`FONT_NOTE_STALE` match the interface; exit 1 on gaps, no network calls.
- `checkFontDeliveryEvidence` rewrite: missing note fails naming the file (N4, AC4); per-face coverage `weightMin <= face.weight_min && weightMax >= face.weight_max` with exact style match (D7); src must resolve inside `dist` and exist (D6); provider-embed and link-path google require `<link href>` exactly equal to `embed_url`; undeclared dist `@font-face` families flagged. `walkFiles` returns [] on missing dir, so a missing `dist` fails declared faces per N4.
- Self-test fixtures: 11 input dirs + 10 build dirs, each negative asserting its own message substring (D8, N6). Nested-path case covered at both variant and components stages (AC10).
- Doc edits match the locked line scope: components (AC1), mockups (AC2), font-setup per-source loading with no hardcoded weights (AC3, D9), Step 6.6 / Step 2.9 / Step 6.1 gates with both HALT literals (AC11-AC13), CSP/tailwind/performance per-source origins (AC7). SKILL.md catalog row updated to `font_delivery_path`.

## Scope check

- `variant-assembler.md` Step 6 Google Fonts row and `design-create-mockup/kit/contracts.md` lines 44/54/84 remain Google-only, but sibling designs assign them: rendered-variant-review owns Step 6 (its D15 drops the row) and design-facts-only's exclusion assigns the contracts.md lines to the leaves rewriting those files. Not this leaf's defect.
- `design-create-mockup/kit/pattern-mockup-template.html` and `variant-builder.md` Google lines belong to isolated-variant-workers scope.

## Findings

Nit N1: `check-font-delivery.ts --dir <file>` (a path that exists but is not a directory) crashes with an uncaught `ENOTDIR` stack instead of a usage error. Only reachable through caller misuse; the documented callers pass directories. Not blocking.

No Fix findings. All 15 acceptance criteria verified against the diff and live runs.

## Verdict

`nits`

## Merge pass (slot A)

- Rebase: `621b9c0` onto `origin/main` `e0deac18a` clean, no conflicts. Resolved head `9627ec509`.
- Checks post-rebase (AKROGON_BASE `e0deac18aea800087cf1519a89e6496379fc2d34`):
  - `bun run hooks:parity` — 17 pass, 0 fail
  - `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated)
  - `test` (parity + contracts) — same green runs
  - `test_changed` — parity + contracts green
  - `bun run hooks:selftest` — 1574 pass, 0 fail
- Learning recorded: `learnings/LESSONS.md` + `learnings/history/2026-09-23-cli-dir-arg-existssync-passes-file.md` (nit N1), left uncommitted in the registered checkout for the operator.
