# Brief U4 — formspark validation fixture markup for criterion 5

Worktree: /home/ivan/.akrogon/worktrees/framework/source-fields-u4

Prerequisite landed: canonical snippet
`.claude/skills/_shared/libraries/formspark/source-fields.html` and the
committed red spec `formspark.spec.ts` case `static botpoison: SDK submits
the seven source fields`.

## 1. Goal

Implement plan.md U4: `static-botpoison.html` carries the source-fields
markup so the committed red test — the Botpoison SDK submitting all seven
fields — goes green.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html`
   gains the `data-source-fields` attribute on its `<form>` and the seven
   hidden inputs inside it with exact names `page_url`, `landing_url`,
   `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`.
   `page_url`'s static `value` is the page's own URL
   `http://127.0.0.1:8123/static-botpoison.html` (what `%%PAGE_URL%%`
   resolves to for this fixture).
2. The snippet's fill script (the `<script is:inline>` element from
   `source-fields.html`) is emitted verbatim before `</body>`. In this plain
   HTML fixture keep `is:inline` written literally — it is inert here and
   keeps the snippet byte-identical to what Astro emits.
3. `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && bunx playwright test`
   passes all three tests: the two pre-existing static tests stay green and
   `static botpoison: SDK submits the seven source fields` turns green.
4. `static-unprotected.html` is not touched — criterion 5 covers the Botpoison
   path only, and the unprotected fixture's contract is unchanged.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html` — the edit site.
- `.claude/skills/_shared/libraries/formspark/source-fields.html` — copy inputs + script verbatim.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` — the committed proof; do not edit.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/botpoison-stub.mjs` — SDK stub behavior (delegated submit listener, `native form.submit()`).

## 4. Change list and needed interfaces

Owns:
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html` (edit)

Interfaces (fixed): `data-source-fields` marker, the seven names, storage key
`landing_url`, `is:inline` literal.

Prerequisite: U1's snippet file. Wave 2, parallel to U3 (disjoint paths, no
shared resource — U3's playwright run uses its own fixture server on a random
port; this one uses 8123 via its own `webServer`).

## 5. Do-not, reasons and exceptions

- Do not edit the spec, the stub, `serve.mjs`, `static-unprotected.html`, or
  anything outside the one owned file — a red spec after correct markup is a
  mismatch.
- Do not reorder the Botpoison script tag or add a submit handler — the SDK
  must remain the sole submitter (library rule `botpoison`); a handler would
  trip `MIXED_SUBMISSION_OWNER`.
- Do not invent different field names or values — the spec asserts exact
  values from the landing URL query.
- Return a mismatch instead of widening scope; only a revised brief from A
  authorizes it.

Restated: edits outside `static-botpoison.html` return as mismatches with
evidence; only a revised brief authorizes them.

## 6. Ordered steps

1. Read static-botpoison.html, source-fields.html, and the spec's new test
   (AC1-2).
2. Edit static-botpoison.html (AC1-2).
3. Run the fixture spec (section 7) — all three green (AC3).
4. Run the changed-test command (section 7).

Advisory size: 1 file, under 8 turns.

## 7. Commands

Fixture proof:
```bash
cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && bunx playwright test
```

Changed tests:
```bash
AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

## 8. Done-when, evidence and report

ACs hold; fixture spec exits 0 (3 passed); `test_changed` exit 0. Commit the
one file with message `test(source-fields): botpoison fixture carries source fields`
— include the `Test-Change:` trailer only if you edit an existing test file
(you should not need to). Report the commit ID plus the playwright summary.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
