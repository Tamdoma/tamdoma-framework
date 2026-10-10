# Implementation report — formspark-build-wiring

8 units, 4 waves, all merged to lane `formspark-build-wiring` (12 commits over base `26320418e`).

## Units

| Unit | Commit | Result |
|------|--------|--------|
| U1 shared form contract | `522756188` | `forms/formspark` v3.0 (form_key, Botpoison always, receipt source_ref); `forms-config-v1` +`form_key`; `write-policy.ts` FORM_FIELDS; csp fixtures receipt-based |
| U2 reserve-offer de-intake | `5df58bd9e` | `reserve-offer` drops `--intake`/`form_intake_path`; `forms_source_ref` = receipt path written only when actions declared |
| U3 provenance route+action | `a2b508df8` | `check-candidate-bindings.js`/`action-check.js` match normalized route + action; validator doc + `provenance-shared-form` case |
| U4 prep wiring | `05c38ec42` | new `prep/forms-provision` subroutine; `page-assembly-prep` route insert; `compute-batch-assignments` form_keys join; `page-assembly` offer wiring reads `form_keys` |
| U5 finalize + key transport | `20a24b55c` | `form_entries` = `form_key` verbatim; `generate-status-pages.mjs` key pass-through; `unchanged-output` `decodeURIComponent`; deploy-core decode test; offer-forms fixtures receipt-based |
| U6 deploy join gate | `b50ad78b4` | `runJoinPrep` gate: `FORM_RECEIPT_MISSING`/`FORM_RECEIPT_NOT_READY` on receipt entry `protection: ready`; 24 fixtures + 12 candidate HTML updated |
| U7 blueprints | `cb74cdf19` | `advertising-landing-page.md` + `_template.md` receipt-wiring updates |
| U8 proof harness | `ca2b498df` + 4 repair commits | runner + checker (21 tests) + fetch shim |

## A-side repairs during proof bring-up

- `98d08110a` `mkdir` before shim copy (`ENOENT`).
- `88adda0fc` Parallel pool: per-case trusted consumer roots (pool of 10, `--consumer-root` override → serial), `CALL_LOG` on launch env (`SkillLaunch.env` added to `session-trace`), seeds moved to `/.spec/shared/business/` (handoff-schema blocks `.temp`), `rerun_of` ordering preserved.
- `eba55ede3` `runSession` reads stdout/stderr via files + polls `proc.exitCode`/`/proc` (piped `proc.exited` missed exits under concurrent spawns); **integration fix**: `loadSpamWords` trims to the API-stored form (API strips trailing newline; untrimmed hash produced spurious `settings-drift` on every ready-path check — a create-then-rerun contract bug in `settings.ts`).
- `824eeeec6` `releaseConsumerMutex` per case — the FFI `flock` is held for process life; reusing a pool root without release blocks the main thread synchronously (root cause of the wedged run).

## Verification

- `hooks:parity` 23/0; `contracts:verify` ok; `hooks:typecheck` clean.
- `test:cf-workers-deploy` 354/354; `test:sb-offer-forms`, `test:sb-offer-reservation`, `test:sb-offer-scoping`, `test:sb-offer-privacy`, `test:action-check` all pass.
- `blueprint-phase-split` + `blueprint-call-refs` each pass alone; combined `bun test` of both fails 6 cases on base too (pre-existing test pollution, unrelated).
- Proof fixture tests: `check-formspark-build-wiring-proof.test.ts` 21/21.

## Live proof (done criteria)

13/13 cases pass in ~100 s wall time (serial estimate ~30–60 min; the serial first case measured ~9 min before being replaced by the pool run). Report: `.temp/proof-34b/consumer/.temp/formspark-build-wiring-proof/report.json`. Covered: get-only ready path (4 blueprint shapes + emdash + template-derived), zero-call cases (no-form, problems-before-api), `action-needed` halt (pending-path), WARN-only `recipients_confirmation_unknown` (recipients-warn), and reruns byte-identical (`ready-rerun` vs `local-business` baseline).

## Criterion 5 — labeled live submission

Headless Chromium (playwright 1.63, framework node_modules) on a locally served page emitted per the real `forms/formspark` v3.0 contract (`data-botpoison-public-key` from holder env, `action=https://submit-form.com/DflCxYxDi`, `_redirect/?form=` + `_error` + `_append=false`, named fields): submit → POST carried `_botpoison` token + labeled fields (`TAMDOMA VALIDATION TEST — ignore`, `akrogon-proof-formspark-build-wiring-1791626892166@localhost.invalid`) → response 302 with `formspark-status: ok` → browser landed on `_redirect` `?form=site%2Fcontact`. Artifacts: `.temp/formspark-build-wiring/submission-proof/` in the worktree.

## Grant accounting

- Forms created: 1 (`pending-path`, `akrogon-proof-20261010-10 - Website - Quote Request`, id `J19fnerr6`) — deleted by A (`DELETE` → 204, GET → 404 confirmed). Bound ≤3.
- Labeled submissions: 1 (criterion 5 above). Bound ≤3.
- Retained fixtures `DflCxYxDi`, `uNRYbCWJe`, `lVCzx1nRQ`, `nqyUz0BsP`: GETs + no-op `PATCH spamProtection BOTPOISON` only; no DELETE.

## Deviations and leftovers

- Brief-8 fixture IDs (`xN7w…`, `wZ8r…`) never existed in `readiness.yaml`; runner seeds the real retained set.
- `pending-path` paste+rerun leg intentionally skipped (Botpoison secret is dashboard-only); pending→ready transition already covered by `recipients-warn` (`pending:` seed → PATCH+GET → ready → WARN, no halt). Rerun semantics covered by `ready-rerun`/`two-offer-rerun`.
- `SkillLaunch.env` addition to `session-trace.ts` is additive; existing callers unaffected.
- `integration/formspark/settings.ts` trim fix changes recorded `custom_spam_words_sha256` for new forms only; existing receipts keep their recorded hashes.
