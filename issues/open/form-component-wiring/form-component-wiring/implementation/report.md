# Implementation report: form-component-wiring

Base `4b7d31ea58` (AKROGON_BASE). Committed head `105f681366`. Delegated run, wave 1 = 3 doc units; the criterion-1 test artifact was committed by A at plan time (`8ae3a83f03`).

## Refresh

- Implement open: fetch+rebase onto `origin/main` `4b7d31ea58` — no movement, base == AKROGON_BASE.
- After wave landing: fetch+rebase — up to date, no movement.

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — D1: Step 4 rule 8 (`formspark` prop contract incl. `fileUploadField` carrier per library `upload-field` rule) + one validation-checklist line. Worker U1, `eb3f8fc332` (pick of `487d555e18`).
- `.claude/skills/_shared/subroutines/forms/formspark.md` + `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — D3/D5: Step 1 restricted-worker clause (verbatim Buffalo port), Step 3 re-read sentence replaced with `form_keys` resolution. Worker U2, `d67449ffdf` (pick of `2b33455743`).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — D4: step 6, offer paragraph, `offer_slug` description, checklist line rewritten to `form_keys` resolution + one `formspark` object passed to the component. Worker U3, `73a4f7f069` (pick of `0304341197d`).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — A repair `105f681366`: `test:sb-offer-forms` doc-contract pins literal `/.spec/shared/business/integrations/formspark.yaml` in that file; the offer paragraph now names the canonical receipt path scoped to unrestricted callers while keeping `form_keys` resolution for the restricted batch path. No test file touched (no trailer owed).
- Test artifact (A, plan phase, `8ae3a83f03`): `test/lead-trigger/` `formspark-wired` fixture project, `e2e/formspark-wired.spec.ts`, `run.js` entry + provider stub accepting same-origin absolute `_redirect`. Committed before product edits with `Test-Change:` trailers.

## Worker returns (folded)

- U1 `487d555e185cbee8a54cf73492490de473bcc272`: rule 8 + checklist, two insertions, self-checks `check diff: 0`, `check grep: 0` (`implementation/check-diff-…577624.log`, `check-grep-…577742.log`). All criteria verified.
- U2 `2b3345574388baba888871987c1ac15c5c1241dc`: clause + sentence, `check formkeys-clause: 0`, `check rereads-gone: 0`. All criteria verified.
- U3 `0304341197de450450db2a8a5210efdab957ab4a`: four surfaces, `check no-receipt-clause: 0`, `check formspark-prop: 0` (`check-no-receipt-clause-…579011.log`, `check-formspark-prop-…579130.log`). All criteria verified.
- All three worker worktrees removed after cherry-pick.

## Commands run and proof results

- `check lead-trigger-c1: 1 implementation/check-lead-trigger-c1-1795236573568-491160.log` (plan pass; spec authoring error — DOM attribute reads of fill-rewritten inputs; fixed in spec)
- `check lead-trigger-c1-rerun: 0 implementation/check-lead-trigger-c1-rerun-1795236599410-503888.log` (plan pass; green)
- `check lead-trigger-c1-break: 1 implementation/check-lead-trigger-c1-break-1795236628148-513399.log` (deliberate break red, restored)
- `check doc-grep-c2: 0 implementation/check-doc-grep-c2-1795236801347-596511.log` — criterion-2 adjunct greps on `73a4f7f069`
- `check sb-offer-forms: 0 implementation/check-sb-offer-forms-1795236858454-611505.log` — repair confirmation on `105f681366`
- `check lead-trigger-c1-final: 0 implementation/check-lead-trigger-c1-final-1795236812479-597000.log` — criterion-1 proof `npm run -s test:lead-trigger` on `73a4f7f069` (~4 min wall); inputs unchanged by `105f681366` (doc-only), result carries
- `akrogon verify` on `73a4f7f069`: red — `test:sb-offer-forms` doc-contract missing the receipt literal (receipt `f906f059-6c9a-4361-b099-e4d32dd6e4ad`); repaired by `105f681366`
- `akrogon verify` on `105f681366`: **green** (`verify leaf 105f681366503b6542f23d2ffeb3b4a60853861c: green`, ~12 min wall)

## Criteria

- Criterion 1: `npm run -s test:lead-trigger` green (`lead-trigger-c1-final`, commit `73a4f7f069`); fixture shows prop contract, wrapper forward and upload carrier with one deliberate break shown red at planning. Rule 8 lands in `component-build.md`.
- Criterion 2: doc greps green (`doc-grep-c2`); `form_keys` resolution present, no receipt re-read or "current ready receipt" remains in `page-assembly.md`/`forms-provision.md`; prop object named in step 6 and checklist. Reviewing seat reads the sections per plan.

## Known limitations / unverified criteria

- CSP grants for `unpkg.com`/`api.botpoison.com`/`submit-form.com` remain out of scope (#754 Not in scope).
- The two re-record leaves capture the changed worker prompt under needs row N1; their inputs hold no form (F5), nothing here depends on them.
- `D2` (fileUploadField as optional member of the `formspark` prop) is recorded in `plan.md` as an extension of the verbatim five-field shape, per rebuttal F10.
- No unverified criteria.

## Grant/count lines

None — leaf carries no grants; no paid or live launches this pass.

## check.fix pass (2026-11-21)

B handed one item: criterion-1 hidden-input `type` assertions (B F3 remainder). B's own repairs landed first and were carried through the refresh.

### Refresh

- Prior base `4b7d31ea58`, prior head `c78ea72cf09`; handed-off base `2d63973411`, handed-off head `adf426ea8b` — all 11 leaf commits replayed cleanly, diff `24 files, +1154/-43` identical in stat to the recorded handoff.

### Repair

- Spec extension `5e55b938fc` (test commit, `Test-Change` trailer): hidden-type assertions on `_redirect`/`_error`/`_append`, the seven `SOURCE_FIELDS`, `crtezi` carrier and `_email.template.title` on `/contact` and the `/quote` wrapper path.
- Deliberate break shown red: `_redirect` as `type="text"` → `check lead-trigger-hidden-red: 1 implementation/check-lead-trigger-hidden-red-1795237429177-949412.log` (both form tests fail `Expected "hidden" Received "text"`); restored before the test commit.

### Proof

- `check lead-trigger-c1-checkfix: 0 implementation/check-lead-trigger-c1-checkfix-1795237446640-959360.log` on `5e55b938fc` (~4 min wall).
- `akrogon verify` on `5e55b938fc`: green (~12 min wall).
- B's repair-commit run evidence (`check sb-offer-forms-b-repaired: 0`, `check lead-trigger-b-carrier-red: 1`, `check lead-trigger-b-repaired: 0`) stands from `review-B.md`; the doc-grep criterion-2 adjunct remains green in substance — the repaired docs now name the stamped row and finalize-mounted scripts.

## check.fix pass 2 — merge attempt 20d73cb7 (2026-11-21)

- Rejected merge run `43c21fbf-de07-4b83-88b3-d7fce82efa8d` for attempt `20d73cb7-3961-457e-ae0f-c04e8b6941ec`, base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`, head `de1392ab0fcc1de624065646ddb6047d216747f7`. The receipt's `bun run framework:verify` exited 1. The `verify-aliases` failure reported `unwired: [".claude/skills/dev-build-astro/test/lead-trigger/e2e/formspark-wired.spec.ts"]` in `implementation/check-verify-1795240246314-1864489.log`. The same merge run's `test:lead-trigger` step passed its three Formspark cases and legacy projects.
- Narrow reproducer from the repository root used `AKROGON_BASE=4a8ce7e31d bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` for both runs. Base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697` and rejected head `de1392ab0fcc1de624065646ddb6047d216747f7` reproduced the unwired error in `check verify-aliases-red: 1 implementation/check-verify-aliases-red-1795240425839-2350660.log`. The same base and head `4e630fcfca3dda5e8c2b7391bb512d223d62630f` passed after adding the path exemption in `check verify-aliases-fixed: 0 implementation/check-verify-aliases-fixed-1795240429965-2357609.log`.
- Leaf `akrogon verify` then passed only the configured `cheap` check on `4e630fcfca3dda5e8c2b7391bb512d223d62630f`, receipt `76c4c3ea-764d-4e7c-b150-393deba442fe`. The separate `npm run -s test:lead-trigger` review proof ran the full browser suite on that same head in `check lead-trigger-b-coverage-review: 0 implementation/check-lead-trigger-b-coverage-review-1795240556021-2473663.log`.

## check.repair after merge-red review (2026-11-21)

- On base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`, `70eabe267d166d8987626994ce1593b03937d03a` added the reproduction for the coverage gap in `4e630fcfca`. The kept command `env AKROGON_BASE=4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` exited 1 with missing coverage in `check verify-aliases-registration-red: 1 implementation/check-verify-aliases-registration-red-1795240684142-2597703.log`.
- The same command and base with repaired head `13222baf7e2e898ad013d2aa89160698335dfec8` passed all 34 cases in `check verify-aliases-registration-fixed: 0 implementation/check-verify-aliases-registration-fixed-1795240746312-2620826.log`. Temporarily removing the Formspark project from the runner, while keeping the file and reachable alias, returned 1 and named the spec unwired in `check verify-aliases-registration-removed: 1 implementation/check-verify-aliases-registration-removed-1795240768505-2627384.log`. The runner was restored byte for byte.
- The same repaired base and head passed the planned `npm run -s test:lead-trigger` in `check lead-trigger-b-registration: 0 implementation/check-lead-trigger-b-registration-1795240788338-2630942.log`. The configured leaf check `akrogon verify` passed separately under receipt `2b75730f-3458-47e9-a421-028288ce872e` with `implementation/check-cheap-1795240816261-2636355.log`.
