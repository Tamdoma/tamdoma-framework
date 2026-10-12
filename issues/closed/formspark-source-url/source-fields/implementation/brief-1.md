# Brief U1 — Formspark library rule `source-fields` + canonical snippet

Worktree: /home/ivan/.akrogon/worktrees/framework/source-fields-u1

## 1. Goal

Implement plan.md D1 and D2 for leaf `source-fields`: the library rule
`source-fields` in the Formspark provider index is the sole normative
definition of the seven hidden fields and the fill semantics, and the new
snippet file `source-fields.html` is the canonical markup every emitter cites.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/formspark/INDEX.md` rules table gains one
   row `source-fields | wiring | required` with source `observed-behavior`
   (it is our wiring rule, not a provider doc fact; cite the design, not a
   formspark.io section — follow the `botpoison` row's pattern but there is no
   external doc; write the source cell as `internal-contract`).
2. `INDEX.md` gains a `## source-fields` section stating: the seven exact
   field names; fill happens at page load, never on submit; `page_url` is the
   full `location.href` of the form page and its static `value` is the
   build-time URL (site_url + route) so a no-JS submit is never blank;
   `landing_url` is the first URL opened in the tab, stored in
   `sessionStorage` under one key, first write wins, never overwritten by
   later pages; the five `utm_*` fields parse from `landing_url`'s query; a
   parameter-free landing still records `landing_url`; a throwing
   sessionStorage access takes exactly one fallback branch — `landing_url` =
   `location.href`, `utm_*` parsed from it, the form still submits; no field
   name starts with `_`; a pointer to `source-fields.html`.
3. New file `.claude/skills/_shared/libraries/formspark/source-fields.html`
   holds the canonical markup: the six non-`page_url` hidden inputs with empty
   `value`, the `page_url` hidden input with `value="%%PAGE_URL%%"` (the
   substitution token emitters replace with `<site_url><route>`), the form
   attribute `data-source-fields` noted in a comment as the marker the form
   carries, and one `<script is:inline>` element (emitted outside/after the
   form) that:
   - reads `location.href`;
   - reads/writes `sessionStorage` key `landing_url` only when absent (first
     write wins), wrapped in one `try` so any throw lands in the single
     fallback branch: `landing = location.href`;
   - parses `utm_source|utm_medium|utm_campaign|utm_term|utm_content` from
     `new URL(landing).searchParams`, empty string when absent;
   - for every `form[data-source-fields]` on the page, sets `page_url` to
     `location.href` (full URL with query), `landing_url` to the stored/
     fallback value, and each `utm_*` field to its parsed value.
   Keep the script dependency-free, idempotent, and ~20 lines; one function,
   `document.addEventListener('DOMContentLoaded', fill)` plus an immediate
   call for the already-loaded case is not required — place it as an inline
   script and rely on emitters putting it after the form. Simpler: run it
   immediately since emitters emit it after the inputs exist.
4. `run-fixtures.ts` DOC_CONTRACTS passes for the INDEX.md literals:
   `source-fields` and all seven field names appear verbatim in INDEX.md.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — copy the
  `botpoison`/`no-raw-formdata` section style (rule table row, then a
  `## <rule_id>` section).
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — the
  DOC_CONTRACTS literals and the `%%PAGE_URL%%` substitution the model performs.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts`
  — the constants `SOURCE_FIELDS`/`UTM_VALUES`/`LANDING_QUERY` the browser
  proofs assert.

## 4. Change list and needed interfaces

Owns:
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (edit)
- `.claude/skills/_shared/libraries/formspark/source-fields.html` (new)

Interfaces other units consume (do not change names):
- Field names exactly: `page_url`, `landing_url`, `utm_source`, `utm_medium`,
  `utm_campaign`, `utm_term`, `utm_content`.
- `%%PAGE_URL%%` substitution token inside `page_url`'s `value`.
- `data-source-fields` marker attribute on the `<form>`.
- `sessionStorage` key name: `landing_url`.

No prerequisite unit. Wave 1.

## 5. Do-not, reasons and exceptions

- Do not edit `forms/formspark.md`, `form-integration.md`, fixtures, or specs —
  U2-U4 own those; scope creep here collides on shared files. Exception: a
  revised brief from A.
- Do not add JS files, imports, modules, or dependencies — the snippet is
  inline static markup per D2; bundling breaks the `is:inline` contract.
- Do not write or edit tests — the committed red tests are A's; if you believe
  one is wrong, return a mismatch with evidence.
- Do not make `landing_url` overwrite on later pages — first write wins is a
  locked design decision; violating it fails criterion 2.
- Return a mismatch instead of changing the interface names above; the
  exception is a revised brief from A authorizing the change.

Restated: out-of-scope edits return as mismatches with evidence; the only
authorization to widen scope is a revised brief from A.

## 6. Ordered steps

1. Read INDEX.md and the two files in the read-first list (AC1-3).
2. Write `source-fields.html` (AC3). Green check: it parses as HTML when
   embedded; manually eyeball that all seven `name="..."` literals appear.
3. Edit INDEX.md: add the rules-table row and the `## source-fields` section
   (AC1-2).
4. Run the changed-test command (section 7) and confirm the INDEX.md
   doc-contract line is the only one of the three new ones that can pass now;
   formspark.md/form-integration.md contracts stay red until U2 (that red is
   expected — report it, do not "fix" it).

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

Targeted spot check (not a substitute): `grep -c 'utm_source' .claude/skills/_shared/libraries/formspark/INDEX.md` ≥ 2 (table row + section); the snippet file contains `%%PAGE_URL%%` and all seven `name="..."` literals.

## 8. Done-when, evidence and report

All four acceptance criteria hold; `test_changed` exit 0 (doc-contract reds for
the two other units are expected and not part of test_changed anyway — it runs
hooks:parity + contracts:verify only). Commit the two files on the worktree's
detached HEAD with message `feat(source-fields): add library rule and canonical snippet`
and report the commit ID.

Changed files and reasons:
- .claude/skills/_shared/libraries/formspark/source-fields.html (new) — canonical
  markup per AC3: seven hidden inputs (page_url carries %%PAGE_URL%%), the
  is:inline fill script (single try around sessionStorage, fallback
  landing = location.href, utm_* parsed via new URL(landing).searchParams,
  fills every form[data-source-fields]).
- .claude/skills/_shared/libraries/formspark/INDEX.md (edited) — rules-table
  row `source-fields | wiring | required | internal-contract` (AC1) and
  `## source-fields` section stating all AC2 semantics.

Tests run:
- `akrogon run-check --name 'test_changed' --leaf <leaf dir>` with
  AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c — exit 0. hooks:parity
  23 pass / 0 fail; contracts:verify warnings only (pre-existing, unrelated
  test-audit-backlink-portfolio outputs_written warnings). The --leaf flag was
  required because this unit worktree is not the leaf's registered worktree;
  check log copied to implementation/check-test_changed-1791721456016-166864.log.
- `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  doc-contract INDEX.md [PASS]; formspark.md and form-integration.md stay
  [FAIL] as expected for U2/U3.
- Spot checks — `grep -c 'utm_source' INDEX.md` = 2; snippet contains
  %%PAGE_URL%% and all seven name="..." literals.

Known limitations: none known.

Unverified criteria: none. The fill script's runtime behavior is proven by the
browser proofs owned by other units, not re-run here.
