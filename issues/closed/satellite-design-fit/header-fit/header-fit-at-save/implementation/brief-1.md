# Brief 1 — header-fit-at-save U1: width list, judge move, stubbed callers

Worktree: `/home/ivan/.akrogon/worktrees/framework/header-fit-at-save-u1` (detached HEAD, creation commit `7227dadc81`).
Install dependencies there first: `bun install --frozen-lockfile --backend=copyfile`.

## 1. Goal

Plan decisions D1, D2, D8, D9 (one judge module, one exported width list, every suite caller of the save check stubbed). Sets up the exports U3 (a later unit) will import; you do NOT implement the measure itself.

## 2. Acceptance criteria

1. `satellite-site-capture.ts` exports `HEADER_MEASURE_WIDTHS = [360, 390, 1024, 1440] as const`; `stateCaptureJobs` builds its `header` state jobs from that list instead of the `[360, 390]` / `[1024, 1440]` literals.
2. `measuredStateFailures` exists exactly once, in a new module `.claude/skills/_shared/libraries/measured-state-failures.ts`, moved verbatim (with the private `isRecord` it uses); `verify-rendered-review.ts` imports it and its own copy is deleted.
3. `requireMeasuredJudged` derives its missing-capture phone set as `HEADER_MEASURE_WIDTHS.filter((w) => w < 1024)` instead of the `[360, 390]` literal.
4. `verify-rendered-review.test.ts` imports `measuredStateFailures` from `../../_shared/libraries/measured-state-failures` (keep the relative path the repo uses for `_shared/libraries` from that test dir).
5. Every spawn of `check-site-design.ts` in the listed files sets `SATELLITE_REVIEW_CAPTURE_STUB: '1'` in the child env (list in section 4). `runCheck` in `check-site-design.test.ts` and `check-site-design-reachability.test.ts` returns `{ status, out }` where `out` is stdout only (existing assertions pin stdout, so the stub's future stderr line can't reach them). The in-process `pinnedRendererViolations` call in `check-site-design.test.ts` (`an untested runtime halts...`, ~line 965) has `process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1'` scoped around it (set before, restore/delete after in finally).
6. `execChainDesignCheck`'s `childEnv` in `run-fixture-network.ts` carries `SATELLITE_REVIEW_CAPTURE_STUB: '1'`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `stateCaptureJobs` header loops (~lines 388-398); keep `nav-groups` jobs on `[1024, 1440]` as-is.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `measuredStateFailures` ~line 237, `requireMeasuredJudged` ~line 308 (`for (const width of [360, 390])`), its imports block (~line 60) already imports from `satellite-site-capture`.
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — import block, line ~11.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — `runCheck` ~line 45, in-process call ~line 965.
- `.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` — `runCheck` ~line 25.
- `.claude/skills/_shared/scripts/check-site-design-content.test.ts` — `spawnSync` ~line 26.
- `.claude/skills/_shared/scripts/check-site-design-network.test.ts` — `runNetwork` env ~line 183.
- `.claude/skills/_shared/libraries/site-design.test.ts` — `Bun.spawnSync` ~line 546.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — `spawnSync` ~line 142.
- `.claude/skills/dev-render-satellite/test/home-display-render.test.ts` — two `spawnSync('bun', [CHECK_CLI, siteRoot], ...)` ~lines 245, 317.
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` — `runSaveCheck` ~line 118.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `childEnv` in `execChainDesignCheck` ~line 850.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

Pattern to copy for env: `check-site-design-network.test.ts` already spreads `process.env` into spawn env — add the key there; for calls with no `env` option add `env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' }`.

## 4. Change list

Owns: the files in sections 3 plus new `.claude/skills/_shared/libraries/measured-state-failures.ts`. Chunks that must land first: none (wave 1). Shared test resource: none. Consumed output: none. Commit created at: `7227dadc81`.

- `measured-state-failures.ts`: copy `measuredStateFailures` + its `isRecord` verbatim from `verify-rendered-review.ts` (keep `export function`, `Record<string, unknown>` signatures, the comment block above it). The file is TypeScript, no `.mjs`.
- `verify-rendered-review.ts`: delete the moved function and `isRecord` if it becomes unused (check other uses first — it is used at ~line 145/149/262 too, so keep `isRecord` there; only the judge moves). Add imports: `measuredStateFailures` from the new module, `HEADER_MEASURE_WIDTHS` added to the existing `satellite-site-capture` import. Replace `for (const width of [360, 390])` with `for (const width of HEADER_MEASURE_WIDTHS.filter((w) => w < 1024))`.
- `verify-rendered-review.test.ts`: remove `measuredStateFailures` from the `../scripts/verify-rendered-review` import; import it from `../../_shared/libraries/measured-state-failures`. It stays the only import from the new module.
- `satellite-site-capture.ts`: add `export const HEADER_MEASURE_WIDTHS = [360, 390, 1024, 1440] as const;` near `CAPTURE_WIDTHS`; replace the two header loops with `for (const width of HEADER_MEASURE_WIDTHS)`.
- Env/stub edits per section 2.5. `check-site-design.test.ts` `runCheck`: `{ status, out }` with `out: proc.stdout.trim()` and spawn env `{ ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' }`. `check-site-design-reachability.test.ts` `runCheck`: same change. All other spawn sites: add the env key only.

## 5. Do-not

- Do not implement the header-fit measure, touch `pinned-renderer-check.ts`/`check-site-design.ts` (the product files), or `site-design.ts` rules text — owned by other units.
- Do not write or edit test expectations; env/scaffolding edits to the listed test files only. A planned test staying red is a mismatch to return, not to fix.
- Do not touch `record-homepage-chain.ts` (deliberately unsets the stub — verified).
- Never run `git stash`; set work aside as a WIP commit, then `git reset --soft 7227dadc81` and make one commit before returning.
- A conflicting requirement (e.g. an import path that cannot resolve) returns as a mismatch with evidence; do not redesign.

## 6. Ordered steps

Advisory: ~12 files, under 60 turns.

1. New module + move judge; update verify-rendered-review imports and width filter (criteria 2, 3).
2. `HEADER_MEASURE_WIDTHS` in capture lib + `stateCaptureJobs` fold (criterion 1).
3. Update `verify-rendered-review.test.ts` import (criterion 4).
4. `runCheck` splits + env in `check-site-design.test.ts` / `check-site-design-reachability.test.ts`; scoped env around the in-process call (criteria 5).
5. Remaining env edits (criterion 5): content, network, site-design, design-instructions, home-display (x2), package-output-signatures, `run-fixture-network.ts` childEnv.
6. Run the commands in section 7; fix only your own code's failures.

## 7. Commands

Run from the worktree, keeping output via `akrogon run-check --name <label> -- <cmd>`:

- `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` (measurement-identity + stub-shape tests)
- `bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`
- `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`
- `bun test --timeout=30000 ./.claude/skills/_shared/libraries/site-design.test.ts`
- `timeout --signal=KILL 75s bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (fixture chain, exercises the stubbed spawns end to end)
- `bun run lint` may flag touched files; `tsc --noEmit -p tsconfig.skills.json` covers the moved judge.

Note: `./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` is expected RED (3 failures) — it is the criterion test for a later unit; do not touch it and do not report its red as yours.

## 8. Done-when, evidence, report

Each criterion green under section 7; one commit on the worktree HEAD (message `feat(header-fit-at-save): one header-width list, shared measured-state judge, stubbed save-check callers`) carrying `Test-Change:` trailers — one line per changed existing test file: `check-site-design.test.ts`, `check-site-design-reachability.test.ts`, `check-site-design-content.test.ts`, `check-site-design-network.test.ts`, `site-design.test.ts`, `design-instructions.test.ts`, `home-display-render.test.ts`, `package-output-signatures.test.ts`, `verify-rendered-review.test.ts` (env/scaffolding edits or import home only; no expectation changed). Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
