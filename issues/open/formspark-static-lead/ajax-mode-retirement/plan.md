# Plan: ajax-mode-retirement

Debate off (`debate: "no"`); synthesized directly from brief and locked design.
Operator fork `ajax-retirement.md` taken 2026-09-18: "1a delete ajax" — full
removal; a refused-but-declared `ajax` schema value is foreclosed.

## Decisions

- **D1** — `mode` is deleted outright, not deprecated. No compatibility shim,
  no refused-but-declared value. A `forms.yaml` carrying `mode: ajax` or
  `mode: static` fails schema validation as an unknown field. Accepted
  breakage: existing consumer `forms.yaml` files carrying `mode` need a manual
  one-line deletion; no migration path is built (design: no consumer repo is
  read or edited).
- **D2** — `forms-config.md` gains an explicit unknown-field validation rule
  so criterion 2's "named error naming the field" is satisfiable. Current
  rules 1-4 cover undeclared actions, dead `source_ref`, missing file, and
  `spam_protection` values only; nothing rejects an extra field. New rule:
  a per-form entry carrying a field not in the declared table is a schema
  violation reported as `UNKNOWN_FIELD: <name>`. With `mode` removed from the
  table, `mode: ajax` fails naming `mode`.
- **D3** — `forms/formspark.md` drops the `mode` input row, the AJAX branch
  of Step 3, the `mode:` line in the Step 4 entry template, `HALT:
  INVALID_MODE`, the `mode: ajax` usage example, and "(in AJAX mode)" in
  Output. Step 3 collapses to a single static path: `named-inputs` +
  `endpoint-shape` + `static-post` + `control-fields`, plus the `botpoison`
  static binding only when Step 2 resolved enabled. Frontmatter description
  loses "or JS/AJAX mode". Version 1.0.0 -> 2.0.0 (required input removed;
  convention: `form-integration` went 1.0.0 -> 2.0.0 on a breaking change in
  cfc59b38c).
- **D4** — `forms-config.md` drops the `mode` row from the per-form table,
  `mode: ajax` from the example, and adds the D2 rule as validation rule 5.
  Version 1.0.0 -> 2.0.0 (required field removed).
- **D5** — `validation/form-integration.md` Step 3 keeps both gates but
  rescopes: the `no-raw-formdata` gate inspects only hand-written submission
  JavaScript posting to a Formspark action (the "sanctioned emitted patterns"
  bullet is deleted — no sanctioned AJAX emitter remains); the
  `MIXED_SUBMISSION_OWNER` gate stays verbatim — a hand-written handler plus
  `data-botpoison-public-key` is still the double-submit class from
  Tamdoma/tamdoma-framework#23. Step 5's probe transport citation of
  `ajax-json-headers`/`ajax-json-body` stays verbatim. Version 2.0.0 -> 2.1.0.
- **D6** — `libraries/formspark/INDEX.md` retires AJAX wiring rules:
  `ajax-json-headers` and `ajax-json-body` move from category `wiring` to
  `delivery-evidence` and are reworded as the validator's probe transport
  (rule IDs unchanged — `form-integration` cites them by ID). `no-raw-formdata`
  loses its "sanctioned AJAX recipe" tail clause. `control-fields` loses the
  "(static mode) or JSON keys (AJAX mode)" parenthetical. `botpoison` loses
  the "two protected modes" paragraph and the whole AJAX + declared branch
  including the `examples/ajax.html#fetch-with-botpoison` source link; the
  surviving text states the SDK is the sole submitter and
  `data-botpoison-public-key` must never coexist with a submit handler.
  `status-header` keeps its AJAX-transport evidence sentence — it describes
  inspection of hand-written sites, not emitted wiring.
- **D7** — Fixture deletions: `ajax-botpoison.html`, `ajax-mixed.html`,
  `ajax-unprotected.html`, and the six spec cases at `formspark.spec.ts:56-134`
  and `:175-193` (ajax unprotected, ajax botpoison, ajax challenge failure,
  ajax http failure, ajax double click, mixed). The two static cases stay.
  `setupRoutes`, `fillForm`, the stub loader, `serve.mjs`, and
  `playwright.config.ts` stay unchanged — the `submit-form.com` route remains
  as the tripwire asserting static cases fire zero AJAX submits.
- **D8** — `_shared/subroutines/README.md:30` description loses "(static POST
  or JS/AJAX)" -> "static POST". The only other `formspark` mentions in
  `.claude/skills/` are path examples in `meta-update-skill-subroutines` and
  the AREA.md fixture note — no `mode`/`ajax` semantics, untouched.
- **D9** — Playwright run uses the shim mechanism from
  `learnings/history/2026-09-18-playwright-test-shim-package.md`: a gitignored
  `node_modules/@playwright/test` shim package re-exporting the global
  playwright `test.js` (mise install at
  `~/.local/share/mise/installs/npm-playwright/1.63.0/.../playwright/test.js`)
  plus a `.bin/playwright` symlink. Nothing is committed; `package.json` is
  untouched.

## Read-first

- `.claude/skills/_shared/subroutines/forms/formspark.md` — primary edit
- `.claude/skills/_shared/schemas/forms-config.md` — `mode` row :42, example :58
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3 :44-63, probe :100-103
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — rule table + `botpoison` :95-125
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` — delete :56-134, :175-193
- `.claude/skills/_shared/subroutines/README.md:30` — description
- `learnings/history/2026-09-18-playwright-test-shim-package.md` — shim recipe
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifacts live in the registered checkout's issues/ tree
- `issues/chart/formspark-static-lead/forks/ajax-retirement.md` — taken fork

## Interfaces

- `forms-config-v1` per-form entry: `provider`, `form_id`, `name`, `owner`,
  `action`, `source`, `source_ref` required; `spam_protection` optional
  (`botpoison` only). No `mode`.
- `forms/formspark` inputs: `form_id`, `form_name`, `owner`, `source_ref`
  required; `field_mapping`, `botpoison_public_key` optional. No `mode`.
- `forms/formspark` returns: `DONE`, `HALT: MISSING_INPUT`,
  `HALT: CONFLICTING_INPUT`. No `INVALID_MODE`.
- Schema violation name: `UNKNOWN_FIELD: <name>`.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/skills/_shared/subroutines/forms/formspark.md` — D3 edits + version 2.0.0 | 1 |
| 2 | `.claude/skills/_shared/schemas/forms-config.md` — D2, D4 + version 2.0.0 | 2 |
| 3 | `.claude/skills/_shared/subroutines/validation/form-integration.md` — D5 + version 2.1.0 | 3 |
| 4 | `.claude/skills/_shared/libraries/formspark/INDEX.md` — D6 | 4 |
| 5 | Delete `ajax-*.html` (3 files) and spec cases :56-134, :175-193 — D7 | 5 |
| 6 | `.claude/skills/_shared/subroutines/README.md:30` — D8 | 6 |
| 7 | Fixture `node_modules` shim — D9, then run suite | 5 |

## Verification

1. `bun run hooks:parity && bun run contracts:verify` — green.
2. `grep -rn "mode: ajax\|INVALID_MODE" .claude/skills/` — zero hits.
3. `grep -rn "ajax" .claude/skills/_shared/subroutines/forms/formspark.md .claude/skills/_shared/schemas/forms-config.md` — zero hits; `grep -n "ajax" .claude/skills/_shared/subroutines/validation/form-integration.md` — hits only inside Step 5 probe transport citations.
4. Fixture suite: `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && npx playwright test` — 2/2 static cases green under headless Chromium, trace on, video off; record the `test-results/` trace path in the implementation report.
5. Negative test (doc-level): a `forms.yaml` entry carrying `mode: ajax` violates the new rule 5 — `UNKNOWN_FIELD: mode`. There is no executable schema validator; `forms-config-v1` is enforced by `validation/form-integration` Step 4 parsing, so the criterion is met by the named rule text plus a walkthrough of the Step 4 parse path in the report.
6. `grep -rn "ajax" .claude/skills/_shared/libraries/formspark/INDEX.md` — remaining hits only in `ajax-json-headers`/`ajax-json-body` rule IDs/bodies, `status-header` evidence text, and doc-source URLs.

## Risks

- **R1** — Sibling leaves `thank-you-page-archetype` and
  `thank-you-lead-trigger` are both at plan.synthesis and edit the same
  `formspark.md` Step 3 region. Design says hunks are separate, no ordering;
  whichever leaf merges second rebases. Brief line numbers (:57-71, :110,
  :119) may drift after a sibling merge — match hunks by content, not line.
- **R2** — `formspark.spec.ts` deletions are two contiguous ranges; after
  deleting :56-134 the :175-193 range shifts. Delete bottom-up or re-locate
  by test name.

## Open limitations

- Existing consumer `forms.yaml` files carrying `mode` break with no
  migration path — accepted per D1/design (no consumer repo is read).
- The `mixed` double-submit regression case is deleted with the AJAX
  fixtures; the `MIXED_SUBMISSION_OWNER` static gate remains the detection
  surface for that class on hand-written sites.
