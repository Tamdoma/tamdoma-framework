# Implementation report: ajax-mode-retirement

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Head: `edfe9af0d` — `ajax-mode-retirement: remove ajax mode from Formspark wiring surface`

One delegated unit (brief-1.md) covered the whole checklist; worker return
folded in below. B added two one-line polish edits to `formspark.md`
(frontmatter grammar, Output bullet wrap) before the full-suite run.

## Changed files and reasons

- `.claude/skills/_shared/subroutines/forms/formspark.md` (1.0.0 -> 2.0.0):
  removed `mode` input row, collapsed Step 3 to the single static path,
  removed `mode:` from the Step 4 entry template, removed
  `HALT: INVALID_MODE`, removed the `mode: ajax` usage line, fixed Output and
  frontmatter wording. Criterion 1.
- `.claude/skills/_shared/schemas/forms-config.md` (1.0.0 -> 2.0.0): removed
  the `mode` row and `mode: ajax` example line; added Validation Rule 5 —
  an entry carrying a field not in the declared table is a schema violation
  reported as `UNKNOWN_FIELD: <name>`. Criterion 2.
- `.claude/skills/_shared/subroutines/validation/form-integration.md`
  (2.0.0 -> 2.1.0): Step 3 `no-raw-formdata` gate rescoped to hand-written
  submission JS posting to a Formspark action; deleted the
  sanctioned-emitted-patterns bullet; `MIXED_SUBMISSION_OWNER` and the Step 5
  probe transport citation kept verbatim. Criterion 3.
- `.claude/skills/_shared/libraries/formspark/INDEX.md`:
  `ajax-json-headers`/`ajax-json-body` recategorized `wiring` ->
  `delivery-evidence` and reworded as the validator's probe transport (rule
  IDs unchanged); `no-raw-formdata` lost the sanctioned-AJAX-recipe tail;
  `control-fields` lost the mode parenthetical; `botpoison` lost the
  two-protected-modes paragraph, the AJAX + declared block, and the
  `examples/ajax.html` source link; `status-header` AJAX evidence sentence
  kept. Criterion 4.
- Deleted `ajax-botpoison.html`, `ajax-mixed.html`, `ajax-unprotected.html`
  and the six spec cases (`ajax unprotected`, `ajax botpoison`, `ajax
  botpoison challenge failure`, `ajax http failure`, `ajax double click`,
  `mixed`) from `formspark.spec.ts`. `setupRoutes`, `fillForm`, stub loader,
  `serve.mjs`, `playwright.config.ts` unchanged. Criterion 5.
- `.claude/skills/_shared/subroutines/README.md:30`: "(static POST or
  JS/AJAX)" -> "(static POST)". Criterion 6/7.
- Gitignored shim (not committed): fixture `node_modules/@playwright/test`
  package re-exporting the global playwright `test.js` plus `.bin/playwright`
  symlink, per `learnings/history/2026-09-18-playwright-test-shim-package.md`.

## Commands run

- `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && npx playwright test`
  ```
  Running 2 tests using 1 worker
    ✓  1 [chromium] › static unprotected navigates exactly once (184ms)
    ✓  2 [chromium] › static botpoison: SDK sole submitter, navigates once with _botpoison (173ms)
    2 passed (745ms)
  ```
  Trace artifacts (config trace: on, video: off):
  `test-results/formspark-static-unprotected-navigates-exactly-once-chromium/trace.zip`,
  `test-results/formspark-static-botpoison-307df-vigates-once-with-botpoison-chromium/trace.zip`
- `AKROGON_BASE=bb020aacf... bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=bb020aacf... bun run contracts:verify` — `contracts: ok`
  (24 pre-existing warns in `test-audit-backlink-portfolio` malformed
  `outputs_written`, unrelated).
- `AKROGON_BASE=bb020aacf... bun run hooks:selftest` — 1498 pass, 0 fail.
- `grep -n -i "ajax\|mode" .claude/skills/_shared/subroutines/forms/formspark.md` — zero hits.
- `grep -rn "mode: ajax" .claude/skills/` — zero hits.
- `grep -n "ajax-json" .claude/skills/_shared/subroutines/validation/form-integration.md` — only :99-100, Step 5 probe text.
- `grep -rn "INVALID_MODE" .claude/skills/` — 8 hits, all pre-existing and
  unrelated: `arch-create-analytics-config` plan/apply loader (2) and
  `write-network-link-plan` `INVALID_MODE_INVOCATION` (6). Zero on the
  Formspark surface.

## Known limitations

- Criterion 6's literal repo-wide `INVALID_MODE` grep is not satisfiable
  without renaming unrelated halt names in `arch-create-analytics-config`
  and `write-network-link-plan` — out of scope per the no-surrounding-refactors
  rule. The Formspark surface is clean; the criterion's intent (no Formspark
  `INVALID_MODE` remains) is met.
- Existing consumer `forms.yaml` files carrying `mode` now fail schema
  validation as `UNKNOWN_FIELD: mode` — accepted breakage per design (no
  consumer repo is read or edited; no migration path).
- The `mixed` double-submit regression case is deleted with the AJAX
  fixtures; `MIXED_SUBMISSION_OWNER` remains the detection surface for that
  class on hand-written sites.
- `forms-config-v1` has no executable validator; criterion 2's named error is
  the schema's rule-5 text consumed by `form-integration` Step 4 parsing.

## Unverified criteria

None.
