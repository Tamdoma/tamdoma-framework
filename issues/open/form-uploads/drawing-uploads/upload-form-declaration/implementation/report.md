# Implementation report: upload-form-declaration

Base: `f7ecb5119` (origin/main after refresh; leaf first based on `53a93507b`, refreshed onto `3bbc65b06`, then `f7ecb5119` when botpoison-csp-origins landed — the design's predicted file-overlap in `formsContributions`).
Head: `764e5e352` (branch `upload-form-declaration`).

Delegated run — one wave, three workers (u1/u2/u3 worktrees, all removed).

## Commits

| Commit | Content |
|---|---|
| `f53f553d4` | Red criterion tests (synthesis-era, replayed): runner CASES upload-ready/upload-unclear + `site/quote` fixture map; offer-forms doc-contracts + upload model + `upload-field` fixture; csp-compiler tests; Playwright `upload.spec.ts`/`upload-serve.mjs`/`upload-page.html` |
| `a81c04e05` | Test repairs from U2 mismatch report: SNIPPET depth, CSP-violation assert moved before submit navigation, `variants: ["a"]` (reserveOffer rejects empty), `emitOfferPages` extracted so the byte-diff check has no `forms.yaml` side effect |
| `399bbfafb` | U1: `attachment field: <name>` declaration in forms-provision, FORMSPARK_INPUT_PROBLEMS collection, `file_upload_field` row + stamped-row doc + page-assembly Step 6 forward |
| `c8896e87f` | U2: `upload-field.html` canonical snippet, INDEX `upload-field` rule + `named-inputs` exception + `_email.template.footer` show/hide note, forms/formspark input+emit+entry, form-integration Step 3 labels, forms-config 2.2.0 |
| `ac32c1b9f` | U3: `FORM_FIELDS` + `connect-src 'self'` contribution |
| `c362304f7` | Runner header comment naming the upload cases |
| `b42b9d8bd` | Test repair: `connect-src 'self'` presence assertion after botpoison origins landed (connect-src now also carries api.botpoison.com) |
| `1fc955c20` | Test repair: dropped duplicated ESM `__dirname` fix — botpoison leaf had already landed the same fix in playwright.config.ts |
| `764e5e352` | Test repair: named worker fixture arg (lint noEmptyPattern) |

## Worker returns (folded)

- **U1** `610903d7c` → `399bbfafb`: three pipeline docs; doc-contracts for all three PASS. Clean return.
- **U2** `8f84fea4` → `c8896e87f`: snippet + INDEX + formspark + form-integration + forms-config 2.2.0; returned four mismatches against A's committed test files (all verified real, repaired in `a81c04e05` — listed above).
- **U3** `6204d13e` → `ac32c1b9f`: write-policy; csp tests + tsc green. Noted suite is 19 not 20 tests (doc nit in brief only).

## Proof results (on head `764e5e352`, base `f7ecb5119`)

| Criterion | Command | Result |
|---|---|---|
| 1 | `bun --env-file=<holder>/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --cases upload-ready,upload-unclear` | **PROOF: pass** — upload-ready get-only with `file_upload_field: crtezi` on the `site/quote` row; upload-unclear `FORMSPARK_INPUT_PROBLEMS`, zero calls, no form-keys write. `check proof-upload-cases: 0 …/check-proof-upload-cases-1792100985442-3752459.log` |
| 2–4 | `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` | All doc-contracts PASS + `[PASS] upload-field` (incl. 7 negative uploadChecks, entry `file_upload_field`, byte-identical emit-minus-snippet). `check offer-forms-upload: 0 …/check-offer-forms-upload-1792101021549-3970791.log` |
| 5 | `bun test ./.claude/hooks/tests/csp-compiler.test.ts` | 20/20 pass — `connect-src 'self'` contribution + unknown-field rejection. `check csp-upload: 0` (green run after `b42b9d8bd`) |
| 6 | `./node_modules/.bin/playwright test upload.spec.ts` in the formspark fixture | **10/10 pass**, zero CSP violations under the write-policy-generated header; real `upload-worker.mjs` answers `/_uploads` over fake bindings; real URL-encoded submit body carries space-joined links. `check upload-browser: 0 …/check-upload-browser-1792101037847-4020890.log` |

Grant reuse: readiness `grants[0]` — GETs on retained `DflCxYxDi` only, 2 cases once concurrently, get-only/zero budgets. The synthesis red run and this green run each consumed the grant once; no writes, no submissions, nothing outside it.

`akrogon verify` on committed head `764e5e352`: **green** (`verify leaf 764e5e352ff79138821812524038c044de214a0c: green`; cheap log `check-cheap-1792101180908-551168.log`).

## Refreshes

1. `53a93507b` → `3bbc65b06` (effort-guard commits) before wave 1.
2. `3bbc65b06` → `f7ecb5119` (botpoison-csp-origins merged) after wave 1 — touched shared `write-policy.ts`/`playwright.config.ts`/fixture pages; repairs `b42b9d8bd` + `1fc955c20`, all proofs rerun green.
3. check.fix pass: `git fetch + rebase origin/main` on `2a864af85` — already up to date, no-op.
4. check.fix (F4) pass: `git fetch + rebase origin/main` on `0dbf54be4` — already up to date, no-op.

## check.fix pass (2026-10-15, slot A)

Input: review-B `Handed to A` — F3 + A1 (B repaired F1/F2 on `2a864af85`, verified 12/12 playwright + offer-forms + verify).

| Finding | Repair | Commits | Evidence |
|---|---|---|---|
| **F3** `validateUploadPage` missed hidden source-field collisions | Model now counts inputs named like the declared field (`!== 1` → `field-name`), covering both hidden-source and ordinary collisions; new fixture case `field-collides-with-hidden-source-field` uses the real hidden `page_url` source field | `bee63e2b4` | Red before: `check fixa-f3-red: 1` (old model returned `[]`). Green after: `check fixa-f3-green: 0`, `check fixa-a1: 0` |
| **A1** criterion 2 doc tie missing for `finalize/forms-declaration` | Doc gains verbatim-merge statement naming `file_upload_field`; `DOC_CONTRACTS` gains the literal | `0dbf54be4` (doc), `bee63e2b4` (literal) | `[PASS] doc-contract subroutines/finalize/forms-declaration.md` in `fixa-a1` |

Proof reruns: `offer-forms-upload` (inputs `run-fixtures.ts`/`fixture.json`/`forms-declaration.md` changed) green; other criteria unchanged since last green — criterion 1 inputs (`forms-provision.md`, runner) unchanged; criterion 5 unchanged since `b42b9d8bd` green; criterion 6 unchanged since B's repaired-head `repair-B-upload-browser` 12/12 green (`upload-field.html`, spec, config untouched by A repairs).

`akrogon verify` on `0dbf54be4`: **green** (`check-cheap-1792101729021-3259288.log`).

## check.fix pass 2 (2026-10-16, slot A) — F4, red merge ending

Recorded command (merge attempt `761b2319-97ac-43c6-95df-72a658fe98d2`): `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''` — red on rejected head, failing unit `test:port-parallel` (`port-parallel.test.ts:60`).

- Rejected run: base `f7ecb5119`, head `0dbf54be4`.
- Reproducing command (narrowest): `bun test --isolate --timeout=600000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts` — red on `0dbf54be4` (`check fixa-f4-red: 1 …/check-fixa-f4-red-1792102324658-1619403.log`): copied fixture run discovers `upload.spec.ts`, fails on `write-policy.ts` module-not-found under the temp dir.
- Repair `ea6b297e3` (`playwright.config.ts`): `upload.spec.ts` is discoverable only when its repo-side dependencies (canonical snippet, kit worker/settings, write-policy) exist beside the fixture; copied runs discover `formspark.spec.ts` only. No test skipped in-repo.
- Rerun: base `f7ecb5119`, head `ea6b297e3` — reproducing command green (`check fixa-f4-green: 0 …/check-fixa-f4-green-1792102338448-1656053.log`); planned upload proof rerun green 12/12 (`check fixa-upload-browser: 0 …/check-fixa-upload-browser-1792102344794-1658465.log`).
- `akrogon verify` on `ea6b297e3`: **green** (`check-cheap-1792102375789-1678861.log`).

## Wall time (minutes-size commands)

- Proof run (criterion 1, live `claude -p` sessions ×2): ~5 min.
- `akrogon verify`: ~4 min.
- Playwright `upload.spec.ts`: ~3 s per run.

## Known limitations / unverified criteria

- `upload.spec.ts` failure variants drive the real request through `page.route` stubs (429/404/405/non-JSON/abort); only the success and first-leg-mixed paths traverse the real worker — per the committed contract.
- `validateUploadPage` treats any non-hidden same-name input as a collision (hidden source-field vs carrier indistinguishable in markup); the doc rule remains normative.
- None unverified.
