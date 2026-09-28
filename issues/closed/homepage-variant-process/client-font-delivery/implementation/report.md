# Implementation report: client-font-delivery

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Head: `621b9c025e6c5d5ff0b9276fd60a40ad0cf12cef`
Mode: delegated, six sequential workers (briefs 1-6 in `implementation/`), plus two one-line B repairs.

## Changed files and reasons

New code:
- `.claude/skills/_shared/scripts/check-font-delivery.ts` — `--dir` input and staleness gates plus `--self-test` (brief 1, AC8-AC10).
- `.claude/skills/_shared/scripts/fixtures/font-delivery/*` — 11 named input-check fixture dirs (brief 1).
- `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/*` — 10 named build-check fixture dirs plus README matrix (brief 2, AC5).

Rewritten checks:
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` — `checkFontDeliveryEvidence` enforces the note against `dist` (brief 2, AC4).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `--self-test-font-delivery` flag (brief 2, AC5).

Wiring:
- `package.json` — `test:font-delivery` and `test:font-inputs`, both appended to `framework:verify:core` (brief 3, AC6/AC10).

Build-side docs:
- `dev-build-astro/subroutines/phases/font-setup.md` — per-source loading from the note (brief 4, AC3).
- `dev-build-astro/subroutines/phases/whole-skill-default.md` — two lines repointed at the note (brief 4).
- `dev-build-astro/libraries/csp-security-guide.md`, `tailwind-integration-reference.md`, `performance-checklist.md` — per-source origins, no Google-only framing (brief 4, AC7).
- `dev-build-astro/SKILL.md` — one-line B repair: font-setup catalog row now names `font_delivery_path` and the new description (diff-made-stale, 2026-09-19 lesson).

Components and mockups docs:
- `design-create-components/.../component-construction.md`, `.../whole-skill-default.md`, `kit/contracts.md` — note read, file copy, new section (brief 5, AC1).
- `design-create-mockup/.../whole-skill-page-mockups.md`, `.../page-builder.md`, `.../page-assembler.md`, `kit/contracts.md` — Google-import lines replaced (brief 5, AC2).
- `design-create-mockup/.../variant-assembler.md` (Step 6.6), `dev-lens-connector/.../publish.md` (Step 2.9), `design-create-mockup/.../whole-skill-mockup-refine.md` (Step 6.1) — gates and note sync (brief 6, AC11-AC13).

Test allowlist (one-line B repair):
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — removed stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entry `dev-build-astro/phases/font-setup:design_system_path`; the font-setup rewrite dropped that input and the test's own message prescribes removal.

## Commands run with results

Feature (exit 0 each):
- `bun run test:font-inputs` → 11/11 `[PASS]`, summary `[PASS] font delivery fixtures verified`.
- `bun run test:font-delivery` → 10/10 `[PASS]`, summary `[PASS] font delivery fixtures verified`.

Blocking (exit 0 each):
- `bun run hooks:verify` → green after the allowlist repair (first run: 1545 pass, 1 fail on the stale entry above; rerun fully green).
- `bun run skills:scan` → `compliant=82 exempt=0 failures=0`.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, untouched by this leaf).
- `bun run sections:scan` → COMPLIANT, violations=0.
- `bunx biome lint` on the four touched code files → clean.

Worker regression: each worker ran `AKROGON_BASE=661df57... hooks:parity && contracts:verify` green (hooks:parity 17/17).

Greps:
- `google_fonts_url` absent from all touched subroutine docs. Remaining hits repo-wide in touched skills are `design-create-mockup/kit/pattern-mockup-template.html` (variant-builder template, owned by isolated-variant-workers scope) and commented examples in `dev-build-astro/kit/pattern-layout-template.astro`.
- `fonts.googleapis.com` in touched docs only in intentional per-source CSP examples.

E2E artifacts (AC15), real invocations, both exit 0:
- Worktree `.temp/homepage-variant-process/client-font-delivery/test-font-inputs.log`
- Worktree `.temp/homepage-variant-process/client-font-delivery/test-font-delivery.log`

## Known limitations

- Kit access is never probed; recorded `access.status` is the gate (plan open limitation).
- Input check scans `font-family` only, not `font:` shorthand or `@import` URLs; identical violation lines are deduplicated.
- Build check parses numeric `font-weight` only; `normal|bold` keywords do not match numeric faces. `local()` src entries do not count as dist evidence.
- `publish.md` Steps 2.5/2.6 do not exist yet (rendered-variant-review owns them); Step 2.9 sits between Step 2 and Step 3 at the correct anchor.
- `design-create-mockup/kit/contracts.md` lines 44, 54, 84 still carry Google Fonts lines; out of this leaf's locked line scope (sibling scope).
- `hooks:verify` regenerates `.claude/hooks/tests/context-loading-coverage.md` on every run from base drift (unrelated skills); the side-effect edit was reverted to keep this diff minimal.
- CSP relaxed-example annotations use `#` comments in a plain-text header block; the normative per-source mapping is in the directives table.

## Unverified criteria

None. AC1-AC15 all verified: doc hunks inspected by B, both self-test matrices green, AC14 gate set green, E2E logs saved.
