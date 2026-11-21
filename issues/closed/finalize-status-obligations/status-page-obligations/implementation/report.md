# Implementation report: status-page-obligations (slot A, implement)

Serial-solo run (every plan wave holds one unit). No workers, no grants, no paid/live operations; `env_names` empty, no `Missing:` lines.

## Changed files and why

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — `outputs_written` drops `[output_path]/src/pages/thank-you.astro`, `[output_path]/src/pages/form-error.astro` and `[output_path]/src/data/pages/` (design pick 2a; conditional outputs that made a formless/offer-bound finalize fail check 4, #762). Body and checklist unchanged — the work stays, the obligations drop.
- `.claude/skills/dev-build-astro/scripts/verify-form-declarations.js` — gains `FORM_TARGET_NOT_BUILT:<route>:<action>:<target>`: `renderedForms` now captures `_redirect`/`_error` hidden-input values; `buildSiteContext` reads `site`/`base` from `dist/.build-origin.json`; `routeForTarget` resolves a target to a build route (absolute URL compared only on origin equality with `site`, rooted relative values compared directly, `base` stripped before compare, query/fragment ignored); foreign origins, unparseable values and protocol-relative values return null (not compared). `--self-test` gains `target-not-built`, `target-ok`, `target-foreign`, `target-relative` cases and a written `.build-origin.json`. Header comment updated.
- `.claude/skills/dev-build-astro/verification-gates.json` — `form-declarations` description names `FORM_TARGET_NOT_BUILT` and its origin scope.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate enumeration (line ~141) names the new finding; repair table gains a `FORM_TARGET_NOT_BUILT` row.
- `.claude/hooks/tests/deliverable-verification.test.ts` — new `page-assembly-finalize` block (U1, test commit `ae3dd58df3`).
- `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` — `builtProject` writes `site`/`base`-capable origin record; five new `GATE_CASES` (U2, same test commit).

## Commits

- `ae3dd58df3` test: criterion tests, red before product code (Test-Change trailers on both files).
- `22a6202b92` feat: the product change above.

Base: `ea587806d7` (origin/main at implement start; fetch after commit shows main unchanged — no rebase moved the branch).
Head: `22a6202b92`.

## Commands run

- `akrogon run-check --name deliverable-verification-red -- bun test --isolate ./.claude/hooks/tests/deliverable-verification.test.ts` — exit 1 at planning: the two new pass tests failed naming `src/pages/thank-you.astro`, `src/pages/form-error.astro`, `src/data/pages/` (kept log `check-deliverable-verification-red-1795224018197-2581132.log`).
- `akrogon run-check --name forms-declaration-red -- npm run -s test:sb-forms-declaration` — exit 1 at planning: `target-not-built`, `target-error-not-built`, `target-relative` failed with no `FORM_TARGET_NOT_BUILT` (kept log `check-forms-declaration-red-1795224030627-2585657.log`).
- `node .claude/skills/dev-build-astro/scripts/verify-form-declarations.js --self-test` — `[PASS]` after the script change (rerun again before commit).
- `akrogon run-check --name deliverable-verification -- bun test --isolate ./.claude/hooks/tests/deliverable-verification.test.ts` — exit 0, 28 pass (kept log `check-deliverable-verification-1795224106679-2613765.log`). Proves criteria 1 and 2.
- `akrogon run-check --name forms-declaration -- npm run -s test:sb-forms-declaration` — exit 0, 29 pass (kept log `check-forms-declaration-1795224108798-2614176.log`). Proves criterion 3.
- Deliberate break 1 (whole-string target compare, temp edit discarded): `akrogon run-check --name break-wholestring -- npm run -s test:sb-forms-declaration` — exit 1, `target-ok` + `target-not-built` + `target-error-not-built` red (kept log `check-break-wholestring-1795224112083-2615067.log`).
- Deliberate break 2 (foreign origins compared, temp edit discarded): `akrogon run-check --name break-foreign -- npm run -s test:sb-forms-declaration` — exit 1, `target-foreign` red (kept log `check-break-foreign-1795224116008-2616267.log`).
- `akrogon verify` — `verify leaf 22a6202b92...: green` (all `checks: cheap` commands pass on committed head).

## Criterion proofs

- C1 (formless + offer-bound finalize pass check 4): `deliverable-verification` suite, green on `22a6202b92` — `a formless page-assembly finalize passes check 4` and `an offer-bound finalize with page data only under src/offers/<slug>/data/ passes check 4`.
- C2 (missing 404/StatusPanel still fails naming the path): same suite, green — both failure tests pass.
- C3 (target finding): `forms-declaration` suite, green — `target-not-built`, `target-error-not-built`, `target-relative` report `FORM_TARGET_NOT_BUILT`; `target-ok` (absolute + query) and `target-foreign` (other origin) pass.

## check.fix round 1 (review-B `Handed to A`: F2)

B repaired its F1 (same-origin targets outside `base` now report as missing) on the reviewed head, commits `913715ece6` (reproduction) + `3c40ed101c` (fix). A repaired the handed item: F2 — target-finding identity was asserted by prefix only.

Repair commit `ed815ed93`: `GATE_CASES` target cases now assert the complete `FORM_TARGET_NOT_BUILT:<route>:<action>:<target>` finding (exact strings; finding count already pinned) — `target-not-built` exercises a non-root form route `/a`, `target-error-not-built` and `target-relative` assert full findings. Correction caught during commit: route in the finding is normalized (`/a`, not `/a/`) — fixed expectation, rerun green.

Deliberate break for the added assertions: temp edit dropping `:${form.action}:${target.value}` from the finding (valid syntax, restored) → `akrogon run-check --name checkfix-break-fields2` exit 1; red exactly on `target-not-built`, `target-error-not-built`, `target-relative` and B's base regression test (kept log `check-checkfix-break-fields2-1795224523576-2742091.log`). An earlier malformed break edit is not evidence (script crashed on parse, `check-checkfix-break-fields-1795224516255-2741257.log`).

Green rerun: `akrogon run-check --name forms-declaration-checkfix2 -- npm run -s test:sb-forms-declaration` — exit 0, 30 pass (kept log `check-forms-declaration-checkfix2-1795224532547-2743275.log`). C1/C2 proof unchanged (no touched inputs).

## Known limitations / unverified

- Unparseable or schemeless-non-absolute `_redirect`/`_error` values are not compared (plan D3; producer contract emits absolute URLs, malformed-link coverage is href-gate's).
- When `.build-origin.json` lacks a parseable `site`, absolute targets are not compared — the build's own origin cannot be established.
- No grants consumed; no model or outside stage; nothing left unverified among the leaf's criteria.
