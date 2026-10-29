# Unit 4 — freeze renderer 1.13.0 and re-record drifted expectations

## 1. Goal

Plan decision D7 (leaf `contact-form-profiles`): freeze the current renderer source as `renderers/1.13.0/` via `freeze-renderer.ts` (never hand-edited), then re-record expectations only for versions the changed fixtures/draw actually moved, so `test:renderer-expectations` is green end to end.

## 2. Numbered acceptance criteria

1. `RENDERER_VERSION` is already `"1.13.0"` (unit 2 owns the bump); `.claude/skills/dev-render-satellite/renderers/1.13.0/render.js` exists, produced by `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, with `closure.json` and `runtimes.json` written by the script, and `test/fixtures/renderer-expectations/1.13.0.json` recorded by the script's own `--record` pass.
2. `bun run test:renderer-expectations` (package script; runs `record-expectations.ts` over every shipped `renderers/<v>/`) exits 0. Any older version failing only because the committed fixture packages/contact draw legitimately changed gets re-recorded with `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <version>`; a failure from the change breaking real behavior is a mismatch, not a re-record.
3. `bun test` over `dev-render-satellite/test` files that resolve `RENDERER_VERSION`/frozen versions is green (`package-freeze.test.ts`, `renderer-pair-release.test.ts`, `site-package-render.test.ts`, `render-pinned-runtime.test.ts`, `record-expectations.test.ts`, `fixture-once.test.ts` as applicable in this checkout).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — refuses re-freeze; auto-runs `record-expectations.ts --record`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `--record <v>` and verification modes; `stageContactPairsFor` normalizes pairs a frozen bundle's embedded vocabulary lacks to `minimal`.
- `package.json` — `test:renderer-expectations` and `test:render-satellite` scripts.
- `.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` — the recorded-expectations assertions the new version must satisfy.
- Skill folder `ponytail.md` in your instructions folder.

## 4. Change list and needed interfaces

- `.claude/skills/dev-render-satellite/renderers/1.13.0/` — new directory produced by freeze-renderer (render.js + closure.json + runtimes.json; assets per the script's package-mode rules).
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.0.json` — written by the freeze's `--record`.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/<v>.json` for any other version the full verify shows legitimately drifted (expected: package-mode versions whose committed fixture contact templates changed — 1.12.0, 1.12.1 — and pooled versions ≤1.7.3 if the new draw/profile set changed what `stageContactPairsFor` substitutes into the fixture briefs).

## 5. Do-not, reasons and exceptions

- Do not edit any `renderers/<v>/` content by hand — the script is the only writer.
- Do not re-record a version whose failure is caused by broken behavior — that is a mismatch with the failing output as evidence.
- Do not edit any test file: a planned test that is wrong or red returns a mismatch.
- Do not bump `PACKAGE_MIN_RENDERER` or touch source `.ts` outside the freeze output and expectation JSONs.
- A mismatch names the conflict + evidence and returns instead of changing scope.

## 6. Ordered steps

1. `bun install` in your worktree if `node_modules` is absent.
2. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — produces `renderers/1.13.0/` and records `1.13.0.json`.
3. `bun run test:renderer-expectations` — first pass; collect the list of failing versions.
4. For each legitimately-drifted version: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <v>`.
5. Re-run `bun run test:renderer-expectations` until green; run the section-7 bun test files.

Advisory size: generated files only, ~25 turns (expectation verifies are slow — give each command room to finish; do not sleep-poll).

## 7. Commands

- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `bun run test:renderer-expectations`
- `bun test ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/record-expectations.test.ts ./.claude/skills/dev-render-satellite/test/fixture-once.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

`renderers/1.13.0/` frozen, `test:renderer-expectations` green, listed tests green; commit the generated renderer dir + expectation JSONs with a `feat(contact-form-profiles): freeze renderer 1.13.0`-style message (no Test-Change trailer — generated artifacts only). Return commit ID + report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
