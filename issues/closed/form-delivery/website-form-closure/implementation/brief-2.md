# Brief U2 — deploy seam + halt codes (website-form-closure)

Worktree: `/home/ivan/.akrogon/worktrees/framework/website-form-closure-u2` (detached at HEAD `630fd1b454` which contains the U1 library and U3 docs already; install deps: `bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Wire the committed `verifyFormDelivery` check into dev-cf-workers-deploy's three deploy routes behind a `verifyFormDelivery?` dependency seam, and register the two new halt codes end to end. Plan decisions D7 + halt codes (from plan.md "Files" / "Needed interfaces").

## 2. Numbered acceptance criteria

1. `scripts/deploy-core.ts` exports `verifyFormDelivery` added to the three dependency types: `GoLiveDependencies.verifyFormDelivery?: typeof verifyFormDelivery`, `ReviewDeployDependencies.verifyFormDelivery?: typeof verifyFormDelivery`, `BringUpDependencies.verifyFormDelivery?: typeof verifyFormDelivery`; import `verifyFormDelivery` and `FormDeliveryReport` (type-only) from `../../_shared/libraries/form-delivery/verify-form-delivery`.
2. Gate behavior (all three routes): compute `distPath` via `resolveDeployPathField(deployConfig.build?.path, ["dist", "build.path", "static"])`; if `!distPath || !(await pathExists(distPath))` → `halt("FORM_DELIVERY_DIST_MISSING", "form delivery check cannot run: the configured build output is missing", PHASE_LABEL, { dry_run: dryRun, build_path: buildPath ?? null })`; else `const report = await deps.verifyFormDelivery?.(distPath) ?? await verifyFormDelivery(distPath)` — when the report has `findings.length > 0` → `halt("FORM_DELIVERY_FAILED", "form delivery check reported N finding(s)", PHASE_LABEL, { findings: JSON.stringify(report.findings), dist_root: report.dist_root, policy_status: report.policy_status })`.
3. Sites: `runBringUp` — after the emdash `return` and before `assertWranglerVersion()`, guarded `workspaceIsWebsite(worktree) && !dryRun`. `runReviewDeploy` — compute `dryRun` before `resolveTransportRemote` (currently computed after), gate guarded `!dryRun && workspaceIsWebsite(worktree)` after `readProjectConfig` and before transport resolve. `runGoLive` — guarded `workspaceIsWebsite(worktree) && runtime === "static"` after the `!confirmed || dryRun` return and before `assertUploadKitWorkingBytes`/`turnReviewModeOff`. `workspaceIsWebsite` and `pathExists` already exist in the file — find them, don't recreate.
4. `scripts/libraries/halt-codes.ts` gains `"FORM_DELIVERY_FAILED"` and `"FORM_DELIVERY_DIST_MISSING"` in `HALT_CODES`; `data/deploy-error.schema.json`'s `code` enum gains both.
5. Docs: `kit/quickref.md` adds a row for both codes (match row style, message column like other rows); `SKILL.md` "The pipeline halts when" section gains a line `static deploy of a website workspace with build output missing (FORM_DELIVERY_DIST_MISSING)` and a line for findings `(... FORM_DELIVERY_FAILED)`; `subroutines/phases/bring-up.md`, `review-deploy.md`, `go-live.md` each gain the gate in their ordered-step narrative where the code order is described, and their Halt table gains `FORM_DELIVERY_DIST_MISSING` / `FORM_DELIVERY_FAILED` rows naming the condition (match existing row style).
6. The committed "form delivery gate" test block in `test/deploy-core.test.ts` (already on this HEAD, added by A) passes. Do not edit the test file.

## 3. Read-first list

- `test/deploy-core.test.ts` — the `describe("form delivery gate")` block at the end: exact expected halt codes, context keys, skip conditions, and which call sites inject `verifyFormDelivery` fakes. Read it all first.
- `scripts/deploy-core.ts` — `runBringUp` (~line 3163, emdash return ~3188, `assertWranglerVersion` call), `runReviewDeploy` (~line 2659: `readProjectConfig`, `resolveTransportRemote`, the `dryRun`/`confirmed` consts after it), `runGoLive` (~line 3814: `confirmed`, `dryRun`, the `!confirmed || dryRun` return, `turnReviewModeOff`); `workspaceIsWebsite`, `resolveDeployPathField`, `pathExists`, `halt`, `readProjectConfig` — read their definitions.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts` — exported names to import.
- `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` (code enum), `kit/quickref.md` (halt table), `SKILL.md` (halt list), `subroutines/phases/{bring-up,review-deploy,go-live}.md` — the docs surfaces.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths:
- `scripts/deploy-core.ts`
- `scripts/libraries/halt-codes.ts`
- `data/deploy-error.schema.json`
- `kit/quickref.md`
- `SKILL.md`
- `subroutines/phases/bring-up.md`
- `subroutines/phases/review-deploy.md`
- `subroutines/phases/go-live.md`

(paths under `.claude/skills/dev-cf-workers-deploy/`)

Prerequisites: U1's library is already on this HEAD — import it directly. Shared test resource: `deploy-core.test.ts` is read-only for you (A owns it; the top-of-file `mock.module` line for the library is already there — do not touch tests).

Interface: `verifyFormDelivery(distRoot: string) => Promise<FormDeliveryReport>`; `FormDeliveryReport { dist_root, policy_status, pages, findings: {page, form_index, form_action, reason, detail, violations}[], violations, aborted_requests, skipped_forms, limits }`.

## 5. Do-not, reasons and exceptions

- Do NOT edit `test/deploy-core.test.ts` or any test file — planned tests are A's; a wrong expectation returns a mismatch.
- Do NOT edit the form-delivery library, blueprints, or dev-build-astro files — landed by other units.
- Do NOT change behavior for dry/unconfirmed/emdash/non-website/worker paths — the tests prove no observable change; the gate must run only under the stated guards.
- Do NOT wrap the call in try/catch or add fallbacks — halt propagates; a checker crash should surface.
- Do NOT add halt codes or docs beyond the two codes and the named files.
- Moving `dryRun`/`confirmed` const computation earlier in `runReviewDeploy` is required — keep the expressions identical (the test file may snapshot nothing about order, but keep semantics byte-identical).

Exception: a revised brief from A authorizes a scope change; otherwise return a mismatch naming the conflict, evidence and smallest correction.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the test block fully; locate every seam call site the tests exercise.
3. Edit `deploy-core.ts`: import, three dependency-type keys, `defaultGoLiveDependencies` gets no change (callers pass or default — check the test's `deps` usage: `defaultGoLiveDependencies` object may need `verifyFormDelivery` omitted so `?.` fallback reaches the real import; the tests mock the module so the real import resolves to the fake), three gate blocks.
4. Edit `halt-codes.ts` and `deploy-error.schema.json`.
5. Edit the five docs surfaces.
6. Run the targeted commands (section 7); iterate until green.
7. Commit only your owned changes on the worktree HEAD (message: `feat(dev-cf-workers-deploy): form delivery seam and halt codes`).

Advisory size: ~8 files, under 50 turns.

## 7. Commands

- `akrogon run-check --name u2-form-delivery-block -- bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery"`
- `akrogon run-check --name u2-deploy-core-regression -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Cite each printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The 16-case form-delivery block passes and the full file stays green; all owned files land; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
