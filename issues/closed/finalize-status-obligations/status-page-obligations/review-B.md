# Review B | status-page-obligations

- Base: `ea587806d792505cbb3acd3741ce10b9dcdb6ba9`
- Reviewed head: `22a6202b92322c66812af66fe1fc81e26d20dfb6`
- Verdict: `fix`

## Fixes

### F1. Same-origin form targets outside the configured Astro base pass the gate

`.claude/skills/dev-build-astro/scripts/verify-form-declarations.js:82-97,136-141`

The Astro config kit supports a subdirectory deployment (`kit/pattern-astro-config-template.mjs:46-63`), and the real build-origin integration records the configured site and base (`kit/pattern-build-origin.cjs:74-93`). The sanctioned Formspark producer takes `site_url` as the origin and emits `<site_url>/thank-you/?form=<encoded-key>` and `<site_url>/form-error/` (`.claude/skills/_shared/subroutines/forms/formspark.md:29,88-99`). The source-fields rewrite preserves both paths. With a non-root base this markup points outside the deployed routes. The gate returns the same skip value for paths outside the base as for foreign origins. The finding filter drops both.

A local Astro static build with base `/docs`, the real build-origin integration and Step 3 form markup passed the declaration gate with one rendered and declared form. Astro preview returned 404 for `/thank-you/?form=site%2Fcontact` and `/form-error/`, and 200 for the corresponding `/docs/` paths. This violates criterion 3 and the documented gate behavior. Treat a missing same-origin path outside the base as a missing target and keep the foreign-origin skip. Prove the configured-base failure with the real CLI and preserve the valid prefixed path.

Evidence: `check review-b-subdirectory-preview: 0 implementation/check-review-b-subdirectory-preview-1795224319980-2705975.log`. The diagnostic exits zero after confirming the gate pass and both HTTP outcomes.

### F2. Criterion 3's finding identity has no sufficient test

`.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts:332-355`

The implementation emits route, action and target. The CLI cases and script self-test only require the `FORM_TARGET_NOT_BUILT:/` prefix. Dropping the action and target or hardcoding the route to `/` would leave the target tests and the recorded deliberate breaks green. Since criterion 3 requires the finding to identify the route, form and target, assert the full finding for the missing redirect and error cases, including a form on a non-root route. The fixture URL values and finding fields are fixed references.

## Verification

- Criteria 1 and 2 passed. The named Bun suite recorded 28 passes, including both formless cases and both missing-output cases (`implementation/check-deliverable-verification-1795224106679-2613765.log`). Test-first red evidence shows the two formless cases failing on the three former obligations (`implementation/check-deliverable-verification-red-1795224018197-2581132.log`).
- Criterion 3's planned npm command matches the configured isolated Bun runner and recorded 29 passes (`implementation/check-forms-declaration-1795224108798-2614176.log`). The test-first run failed the missing-target cases (`implementation/check-forms-declaration-red-1795224030627-2585657.log`). The whole-string and foreign-origin deliberate breaks failed the intended cases (`implementation/check-break-wholestring-1795224112083-2615067.log`, `implementation/check-break-foreign-1795224116008-2616267.log`). F1 and F2 are gaps beyond those passing assertions.
- The two planned commands ran after the final test and helper changes, with no planned tests skipped, filtered or disabled and no proof-command corrections. The configured `cheap` check returned 0 on the committed head (`implementation/check-cheap-1795224151681-2620635.log` and the implementation timing record). `git diff --check` was clean.
- The first subdirectory diagnostic stopped before the gate because of invalid Astro config syntax in my temporary fixture. The corrected build and local preview reproduced F1. Temporary projects were removed, and no grants or paid operations were used.
- Checked the finalize route and obligation reader, the Formspark producer, the build-origin writer, the `build-verify` registry and the post-build instructions. The retained finalize obligations and conditional generation still agree with the contract. The gate documentation describes the intended same-origin behavior breached by F1. The diff contains no `AREA.md` edits.

## Test-Change trailers

Both trailers are in `ae3dd58df3492308e36822a1643354daffddd9d5`. Both paths match the installed `src/test-files.ts` rule.

- `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts adds page-assembly-finalize check-4 cases (formless pass, offer-bound pass, missing 404/StatusPanel fail) red before the outputs_written drop (brief criteria 1-2)`. The cited criteria justify the added cases. The two formless cases were red before the drop, and the existing required-output behavior held on both heads.
- `Test-Change: .claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts adds FORM_TARGET_NOT_BUILT gate fixtures (bad redirect, bad error, ok absolute+query, foreign origin, relative) and a writable build-origin site field, red before the script change (brief criterion 3)`. Criterion 3 and plan D3 justify the added cases and the build-origin fixture input. Existing expectations were preserved. F2 identifies the missing assertion.

## 2026-11-21 check.repair

F1 repaired. Regression commit `913715ece6f1b91d0d97b9917635d894c60d4e2c` exercises a same-origin redirect missing the configured `/docs` base and a valid base-prefixed error URL in the same form. Fix commit `3c40ed101c0178f13e2c55be371df49bfabc1ee6` reports out-of-base paths as missing and keeps the deployed path comparison for in-base targets. Only the form-target finding calls the changed predicate.

- Before the fix, `check repair-b-form-base-red: 1 implementation/check-repair-b-form-base-red-1795224444996-2728284.log`. The added case was the only failure. The gate returned success and an empty finding.
- On the repaired head, `check forms-declaration: 0 implementation/check-forms-declaration-1795224470671-2731799.log`. The planned `npm run -s test:sb-forms-declaration` suite passed all 30 tests, including the new case and the original correct-query and foreign-origin cases.
- C1/C2 retain their green proof because their test and inputs were untouched. `git diff --check` passed. This pass used local fixtures and no grants.

### Handed to A

- F2 (also A's N1). Correct the existing criterion 3 expectations using the current `GATE_CASES` and `runGate` CLI fixture. The missing redirect and missing error cases must verify the complete finding, including the form action and exact target. Exercise at least one non-root form route so its source is also proven.

## 2026-11-21 check.review after check.fix

- Base: `ea587806d792505cbb3acd3741ce10b9dcdb6ba9`
- Prior reviewed head: `22a6202b92322c66812af66fe1fc81e26d20dfb6`
- Reviewed head: `ed815ed9395ba10cdbe2824a5d6693e9d58a8f27`
- Verdict: `ready`

Reviewed the repair diff from the prior reviewed head. The base stayed the same. A's repair changes the existing CLI fixture expectations, including the redirect on `/a`. No documented behavior changed in A's repair.

- F1 confirmed. The out-of-base same-origin redirect produces a finding, the valid base-prefixed error produces none, and the foreign-origin case still passes.
- F2 confirmed. The redirect, error and relative cases require the full route, action and target through the shared table's prefix matcher. The out-of-base regression compares the entire finding. All four paths use the same product formatter.
- Repeated A's deliberate break against the committed test inputs because its saved break used the earlier `/a/` expectation. Dropping action and target from the formatter made all four assertions fail, including the redirect on `/a`. Restoring the script made the planned npm suite pass all 30 tests. Kept evidence: `check review-b-current-finding-break: 1 implementation/check-review-b-current-finding-break-1795224627719-2776381.log` and `check forms-declaration: 0 implementation/check-forms-declaration-1795224635805-2776800.log`.
- The configured `cheap` check was green on the same commit (leaf receipt `05c6a682-3791-4cbf-b475-2ed17f46234d`, log `implementation/check-cheap-1795224568306-2746490.log`). Criteria 1 and 2 retain their existing evidence. The repair changes no runner or configuration. The worktree is clean and `git diff --check` passed.

### Repair Test-Change trailers

- `913715ece`: `Test-Change: .claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts adds the subdirectory case proven by Formspark Step 3, the Astro config kit and the real build and preview in review-B.md F1 (brief criterion 3)`. The test reproduces the observed deployment failure and proves the valid prefixed target in the same invocation.
- `ed815ed93`: `Test-Change: .claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts review-B F2: target-not-built/error-not-built/relative cases now assert the complete route:action:target finding with target-not-built exercising a non-root form route; no existing expectation changed`. The fixture expectations were strengthened in place. F2 and criterion 3 supply the reason, and the rest of the CLI cases still run.
