# Brief 1: Retire AJAX mode from Formspark wiring

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/ajax-mode-retirement`

## 1. Goal

Remove `ajax`/`mode` from the Formspark wiring surface per plan decisions
D1-D9. The validator keeps `ajax-json-headers`/`ajax-json-body` only as its
probe transport. Full removal, no refused-but-declared value, no compat shim.

## 2. Acceptance criteria

1. `formspark.md` has no `mode` input row, no AJAX branch in Step 3, no
   `INVALID_MODE` return, no `mode: ajax` usage example; version bumped to
   `2.0.0`. `grep -n "ajax\|mode" formspark.md` returns zero hits (case-insensitive).
2. `forms-config.md` has no `mode` row and no `mode: ajax` example; it gains
   validation rule 5: an entry carrying a field not in the declared table is
   a schema violation reported as `UNKNOWN_FIELD: <name>`. Version `2.0.0`.
3. `form-integration.md` Step 3 inspects only hand-written submission JS
   posting to a Formspark action and cites `no-raw-formdata`;
   `ajax-json-headers`/`ajax-json-body` appear only in Step 5 probe text.
   Version `2.1.0`.
4. `INDEX.md`: `ajax-json-headers`/`ajax-json-body` recategorized
   `wiring` -> `delivery-evidence` and reworded as probe transport (rule IDs
   unchanged); `no-raw-formdata` loses its "sanctioned AJAX recipe" tail;
   `control-fields` loses the "(static mode) or JSON keys (AJAX mode)"
   parenthetical; `botpoison` loses the "two protected modes" paragraph and
   the AJAX + declared branch incl. the `examples/ajax.html` source link;
   `status-header` keeps its AJAX-transport evidence sentence.
5. `ajax-botpoison.html`, `ajax-mixed.html`, `ajax-unprotected.html` deleted;
   the six spec cases `ajax unprotected`, `ajax botpoison`, `ajax botpoison
   challenge failure`, `ajax http failure`, `ajax double click`, `mixed`
   removed from `formspark.spec.ts`. Remaining 2 static cases pass under the
   fixture Playwright config; trace path recorded.
6. `bun run hooks:parity && bun run contracts:verify` green; zero hits for
   `grep -rn "mode: ajax\|INVALID_MODE" .claude/skills/`.
7. `_shared/subroutines/README.md:30` reads "static POST" not "(static POST
   or JS/AJAX)".

## 3. Read-first list

- `.claude/skills/_shared/subroutines/forms/formspark.md`
- `.claude/skills/_shared/schemas/forms-config.md`
- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/skills/_shared/libraries/formspark/INDEX.md`
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` (all)
- `.claude/skills/_shared/subroutines/README.md`
- `learnings/history/2026-09-18-playwright-test-shim-package.md` (shim recipe)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `formspark.md`: delete `mode` input row (:27), rewrite Step 3 (:57-71) to a
  single static path (`named-inputs` + `endpoint-shape` + `static-post` +
  `control-fields`, `botpoison` static binding only when Step 2 enabled),
  delete `mode: <static|ajax>` from the Step 4 yaml (:84), delete
  `HALT: INVALID_MODE` (:110), delete `mode: ajax` usage line (:119), fix
  "(in AJAX mode)" in Output (:99), drop "or JS/AJAX mode" from frontmatter
  description, version -> `2.0.0`.
- `forms-config.md`: delete `mode` row (:42), delete `mode: ajax` (:58), add
  rule 5 `UNKNOWN_FIELD: <name>` under Validation Rules, version -> `2.0.0`.
- `form-integration.md`: Step 3 — delete the "sanctioned emitted patterns"
  bullet (:51-53), reword the gate to hand-written submission JS only; keep
  `MIXED_SUBMISSION_OWNER` verbatim; keep Step 5 probe citation verbatim.
  Version -> `2.1.0`.
- `INDEX.md`: rule table — `ajax-json-headers`/`ajax-json-body` category
  `wiring` -> `delivery-evidence`; reword both rule bodies as the validator's
  probe transport (server-side direct POST), keep rule IDs; `no-raw-formdata`
  delete "though the sanctioned AJAX recipe is the JSON body from
  `ajax-json-body`" tail; `control-fields` delete "or JSON keys (AJAX mode)";
  `botpoison` delete "The two protected modes..." paragraph and the whole
  "AJAX + declared" block (:111-117) incl. the ajax.html source link (:125);
  keep `status-header` AJAX evidence sentence.
- Fixtures: delete the 3 `ajax-*.html` files; in `formspark.spec.ts` delete
  the six named test() blocks (two contiguous ranges :56-134 and :175-193 —
  delete bottom-up or match by test name). Keep `setupRoutes`, `fillForm`,
  stub loader, `serve.mjs`, `playwright.config.ts` unchanged.
- `README.md:30`: "(static POST or JS/AJAX)" -> "(static POST)".
- Shim: create gitignored `node_modules/@playwright/test/` shim package in
  the fixture dir re-exporting
  `/home/ivan/.local/share/mise/installs/npm-playwright/1.63.0/node_modules/.mise/playwright@1.63.0/node_modules/playwright/test.js`
  plus `node_modules/.bin/playwright` symlink to the global CLI
  (`/home/ivan/.local/bin/playwright`), per the lesson. Nothing committed.

## 5. Do-not, reasons and exceptions

- Do not touch `status-header`'s AJAX evidence sentence — it describes
  inspecting hand-written sites, not emitted wiring.
- Do not delete `MIXED_SUBMISSION_OWNER` or the `submit-form.com` route in
  `setupRoutes` — the gate and the zero-submit tripwire stay.
- Do not edit `meta-update-skill-subroutines` files or AREA.md — their
  `formspark` mentions are path examples, not mode semantics.
- Do not commit `node_modules/` or `test-results/` — both gitignored.
- Do not change rule IDs — `form-integration` cites them by ID.
- Do not add a `mode` compat shim or refused value — foreclosed by the taken
  fork. If any surface forces one, return a mismatch with evidence instead;
  the exception is a revised brief from B.

Restated: keep rule IDs and inspection surfaces; delete only emission-side
AJAX; mismatches come back as a mismatch return, not a scope change.

## 6. Ordered steps

1. `formspark.md` edits + version (crit 1).
2. `forms-config.md` edits + rule 5 + version (crit 2).
3. `form-integration.md` Step 3 + version (crit 3).
4. `INDEX.md` rule edits (crit 4).
5. Delete `ajax-*.html` + six spec cases (crit 5).
6. `README.md:30` (crit 7).
7. Shim + `npx playwright test` in fixture dir; record trace path (crit 5).
8. Greps from crit 1/3/6; paste results.

Advisory size: ~8 files edited + 3 deleted, under 40 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d && bun run hooks:parity && bun run contracts:verify`

Fixture: `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && npx playwright test`

## 8. Done-when, evidence and report

All criteria green; pasted grep results showing zero `mode: ajax` /
`INVALID_MODE` under `.claude/skills/`; pasted Playwright output showing 2/2
static cases pass with the `test-results/` trace path; pasted parity +
contracts output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
