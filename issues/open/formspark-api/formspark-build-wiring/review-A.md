# Review A — formspark-build-wiring

Base: `26320418e678da3a4aef35bd15cb6c600ca84d1d` (AKROGON_BASE)
Reviewed head: `025c5bb2e45ff998077acb5e0bfad8f127c9712c` (13 commits: U1–U8, 4 A-side repair commits, 1 trailer-only commit)

## Scope read

Diff stat: 105 files, +2291/−385. Touched: shared forms contract (`forms/formspark` v3.0, `forms-config`, `form-integration`, `write-policy` FORM_FIELDS), `reserve-offer.ts` de-intake, action-check/check-candidate-bindings route+action provenance, new `prep/forms-provision` + `page-assembly-prep` route + `compute-batch-assignments` join + `page-assembly` `form_keys` wiring, finalize (`forms-declaration`, `page-assembly-finalize`, `generate-status-pages.mjs`), `unchanged-output.ts` decode, `deploy-core.ts` join gate (`FORM_RECEIPT_MISSING`/`FORM_RECEIPT_NOT_READY`), blueprints (advertising-landing-page + global template), proof harness (runner/checker/shim), `integrations/formspark/settings.ts` spam-words trim, `session-trace.ts` (launch env + file-based wait), `context-acceptance-consumer.ts` (releasable mutex). No `AREA.md` changed.

## Verification evidence (reused from implement, green at reviewed head)

- `hooks:parity` 23/0; `contracts:verify` ok; `hooks:typecheck` clean.
- `test:cf-workers-deploy` 354/354; `test:sb-offer-forms`/`offer-reservation`/`offer-scoping`/`offer-privacy` all pass; `test:action-check` 16/16; `check-formspark-build-wiring-proof.test.ts` 21/21; `csp-compiler`/`csp-spine` 35/35.
- Live proof: `.temp/proof-34b/consumer/.temp/formspark-build-wiring-proof/report.json` — 13/13 pass, ~100 s wall.
- Criterion 5: `.temp/formspark-build-wiring/submission-proof/` — POST carried `_botpoison` + label, 302 `formspark-status: ok`, `_redirect` `?form=site%2Fcontact` honored.
- Grant accounting: 1 form created (`J19fnerr6`) + deleted (204→GET 404); 1 labeled submission; retained fixtures GET + no-op PATCH only.
- Residue: `rg "form-access-key|FORM_INTAKE_MISSING|form_intake_path|intakePath" .claude/` → only the kept `--intake-root` flag name and recorded fixtures; `form-access-key` zero hits outside recorded transcript fixtures.

## Spot checks

- Join gate (`deploy-core.ts:1575`): fires only on non-empty `form_entries`; resolves `forms_source_ref` via `specRootedInputPath`; `FORM_RECEIPT_MISSING` on unset/missing file, `FORM_RECEIPT_NOT_READY` on unreadable receipt, missing keys (with `missing` context), or non-ready protection (with `protection` context). Matches D9.
- `runJoinPrep` schema keeps `forms_key_env`/`forms_source_ref` optional strings — receipt ownership doesn't break `offers-v1` consumers (R3 settled: field kept, join gate ignores it).
- `forms-declaration` step 3: `form_entries` = entry `form_key` verbatim; `key_env` declared-name-only.
- `settings.ts`: `loadSpamWords` trims — recorded hash, create payload, and API read-back now agree (proven: stripped hash `faa6af2a…` matches live read-back).
- Blueprints: `advertising-landing-page.md` + `_template.md` carry `prep/forms-provision`; website blueprints intentionally unedited (route doc carries the wiring, R2).

## Findings

**Nits**

- N1 `runSession` returns `exitCode: proc.exitCode ?? 0` when the child is a `/proc` zombie, so a session that died nonzero with parseable stdout is recorded as exit 0. Promotion evidence: a real claude session that crashes with a well-formed JSON result on stdout — not observed; current sessions exit 0.
- N2 `--intake-root` flag name in `check-candidate-bindings.js`/`action-check.js` is a leftover label (resolves the receipt path under a generic root). Renaming churns callers + fixtures for a label only; deferred.
- N3 `verdictCase`/`runCase` pool scheduling has no fixture test (21 checker tests cover pure helpers only); the live 13-case matrix is the evidence. A harness-only regression would surface as proof-run noise, not a shipped defect.

**Fixes:** none.

## Verdict

`nits` — every done-criterion carries green evidence at the reviewed head; no defect with a concrete consequence today.

## Operator actions

None.
