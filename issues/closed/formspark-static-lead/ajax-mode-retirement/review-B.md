# Review B: ajax-mode-retirement

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Reviewed head: `edfe9af0d` — `ajax-mode-retirement: remove ajax mode from Formspark wiring surface`
Verdict: **nits**

Debate off (`debate: "no"`); no positions/rebuttals expected or read.

## Criteria check

1. `formspark.md` — `mode` row, AJAX Step-3 branch, `INVALID_MODE`, `mode:
   ajax` example all removed; Step 3 is a single static path; version 2.0.0.
   `grep -ni "ajax\|mode"` on the file: zero hits. PASS.
2. `forms-config.md` — `mode` row and example line removed; rule 5
   `UNKNOWN_FIELD: <name>` added, so `mode: ajax` fails naming `mode`.
   Version 2.0.0. PASS (doc-level schema; no executable validator exists —
   enforcement is `form-integration` Step 4 parsing, as designed).
3. `form-integration.md` Step 3 — inspects only hand-written submission JS
   posting to a Formspark action, cites `no-raw-formdata`;
   `ajax-json-headers`/`ajax-json-body` appear only at :99-100 (Step 5 probe
   transport). `MIXED_SUBMISSION_OWNER` kept verbatim. Version 2.1.0. PASS.
4. `INDEX.md` — `ajax-json-*` recategorized `wiring` -> `delivery-evidence`,
   reworded as probe transport, rule IDs unchanged; `no-raw-formdata` tail,
   `control-fields` parenthetical, `botpoison` AJAX branch + ajax.html source
   link removed; `status-header` AJAX evidence sentence kept (inspection of
   hand-written sites, not emitted wiring). PASS.
5. Three `ajax-*.html` deleted; six spec cases removed; 2 static cases pass
   (Playwright output pasted in report, 2/2, traces recorded under
   `test-results/`). `setupRoutes`/`fillForm`/stub/`serve.mjs`/config
   unchanged; `submit-form.com` route kept as zero-submit tripwire. PASS.
6. `bun run hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest`
   1498/0 — all run at head `edfe9af0d`. `mode: ajax` zero hits repo-wide.
   `INVALID_MODE` zero hits on the Formspark surface; 8 pre-existing hits
   remain in unrelated skills — see N1.

## Residual-reference sweep

- No caller passes `mode` to `forms/formspark` (`page-assembly.md` invokes it
  without inputs listed; `page-assembly-finalize.md` Step 9 collects entries
  without `mode`).
- Remaining `mode` hits in `form-integration.md` are browser/fallback mode —
  correct.
- `ajax-*.html` references survive only in `issues/closed/` historical
  artifacts — correct.
- `.claude/skills/AREA.md` fixture-suite line still accurate (suite exists,
  ad-hoc `npx playwright test`).
- Spec file: `Request` type, `stubModule`/`stubClassic` still used by
  `setupRoutes`; no dead imports.

## Findings

- N1 (Nit): done-criterion 6's literal repo-wide grep
  `INVALID_MODE` under `.claude/skills/` still hits 8 lines —
  `arch-create-analytics-config` plan/apply loader (2) and
  `write-network-link-plan` `INVALID_MODE_INVOCATION` (6), all pre-existing
  at base and unrelated to Formspark. Per the 2026-09-13 lesson on
  repo-wide criteria red at baseline, the criterion reads as scoped to the
  touched surface, which is clean; renaming foreign halt names is a
  surrounding refactor the scope rules ban. Report documents this.

## Verification evidence

- Diff inspected in full: 9 files, +30/−316.
- Blocking checks rerun by B at head: parity 17 pass/0 fail, contracts ok,
  selftest 1498 pass/0 fail.
- Playwright: 2/2 static cases green, trace paths in report.
