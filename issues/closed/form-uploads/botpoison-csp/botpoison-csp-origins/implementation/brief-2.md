# Sub-brief U3: fillSourceFields origin rewrite + mirror copies + docs

## 1. Goal

Implement plan.md decisions D5, D12, D13: the canonical fill script gains
the `_redirect`/`_error` origin-rewrite step, its two verbatim copies
mirror it, and the docs the plan names describe the new behavior.

## 2. Acceptance criteria

1. `.claude/skills/_shared/libraries/formspark/source-fields.html`'s
   `fillSourceFields` rewrites, inside the existing
   `form[data-source-fields]` loop, the origin of every present
   `input[name="_redirect"]` and `input[name="_error"]` to
   `location.origin`, preserving pathname + search + hash. Fields absent
   or unparseable are skipped without throwing (forms may lack them).
2. `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`
   (lines ~140-161) and
   `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html`
   keep their verbatim copy semantics: the same rewrite step added
   identically, nothing else changed.
3. Doc edits (small, surgical):
   a. `.claude/skills/_shared/libraries/formspark/INDEX.md` —
      rule `control-fields`: add that `_redirect`/`_error` must be
      absolute `<site_url>` URLs at emit time and the load-time fill
      script rewrites their origin to the served origin.
      rule `source-fields`: the fill script also rewrites `_redirect`/
      `_error` origins to `location.origin` (keeps absolute URLs).
      rule `botpoison`: the SDK fetches `https://api.botpoison.com`
      (why connect-src grants it).
   b. `.claude/skills/_shared/subroutines/forms/formspark.md` Step 3 —
      after the `_redirect`/`_error` sentence, note the emitted values
      stay absolute `<site_url>` and the fill script rewrites their
      origin to `location.origin` at load so one build works on every
      host.
   c. `.claude/skills/_shared/subroutines/validation/form-integration.md`
      `SOURCE_FIELDS_MISSING` paragraph — the fill script's surface now
      includes the `_redirect`/`_error` origin rewrite.
   d. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`
      contribution-model bullet (~line 58) — rewrite "contributes each
      form's `action` origin to `form-action` plus the Botpoison
      `unpkg.com` script/connect origins" to: each form's `action`
      origin AND `'self'` to `form-action`, plus Botpoison's
      `unpkg.com` script-src and `api.botpoison.com` connect-src origins.
   e. `.claude/skills/AREA.md` — the line saying the formspark suite runs
      "ad-hoc via `npx playwright test`" → the actual command
      `bunx playwright test --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts --project=chromium`
      from the repo root.
4. `bun run skills:scan && bun run sections:scan` exit 0.
5. `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`
   ends `[PASS]` for every case (DOC_CONTRACTS greps must not break).

## 3. Read-first list

- `.claude/skills/_shared/libraries/formspark/source-fields.html` — the
  canonical snippet (script inside `form[data-source-fields]` loop).
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`
  lines 139-165 — the mirror copy in a test fixture.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html`
  — second verbatim copy.
- The five doc files under criterion 3 — read the exact lines first.
- Skill dir `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (all files):

- `.claude/skills/_shared/libraries/formspark/source-fields.html`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html`
- `.claude/skills/_shared/libraries/formspark/INDEX.md`
- `.claude/skills/_shared/subroutines/forms/formspark.md`
- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`
- `.claude/skills/AREA.md`

The rewrite step (same shape as the existing loop; `form` is an
`HTMLFormElement`/element in the page DOM):

```js
for (const name of ['_redirect', '_error']) {
  const input = form.querySelector(`input[name="${name}"]`);
  if (input) {
    try {
      const target = new URL(input.value);
      target.host = location.host;
      target.protocol = location.protocol;
      input.value = target.href;
    } catch {
      // Unparseable emitted value: leave it; the checker flags it.
    }
  }
}
```

You may implement an equivalent; guard per-field so forms lacking the
inputs still run. Keep the script inline `<script is:inline>` shape.

Prerequisite: none.

## 5. Do-not, reasons and exceptions

- Do NOT change the `%%PAGE_URL%%` substitution contract, the
  `data-source-fields` marker, or any emitted `_redirect`/`_error`
  VALUE — emitted values stay `<site_url>` absolute; only their origin is
  rewritten at load.
- Do NOT edit `playwright.config.ts`, `formspark.spec.ts`, or
  `static-botpoison-origins.html` — they are committed already.
- Do NOT restate provider rules inside `formspark.md`; cite library rule
  IDs only (the doc says so).
- Do NOT touch tests beyond the two verbatim-copy files.
- A doc grep breaking `offer-forms/run-fixtures.ts` DOC_CONTRACTS → fix
  the doc wording to keep the literal, not the grep.
- Scope disagreement → return a mismatch, do not expand.

## 6. Ordered steps

Advisory: 8 files, under 40 turns.

1. `cd /home/ivan/.akrogon/worktrees/framework/botpoison-csp-origins-u2
   && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c
   'bun install --frozen-lockfile --backend=copyfile'`
2. Edit `source-fields.html` adding the rewrite step inside the form loop.
3. Mirror it identically in `BaseLayout.astro` and
   `static-botpoison.html`.
4. Apply the five doc edits.
5. Run the two commands in section 7.

## 7. Commands

- `bun run skills:scan && bun run sections:scan` — expect exit 0.
- `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  expect `[PASS]` lines + `offer-forms fixtures: all cases passed`.

## 8. Done-when, evidence and report

- One commit on this lane. Because
  `mpa-navigation/src/layouts/BaseLayout.astro` and
  `fixtures/formspark/static-botpoison.html` are test-matched paths,
  the commit message MUST end with, one per file:
  `Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro mirrored canonical fillSourceFields origin rewrite`
  `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html mirrored canonical fillSourceFields origin rewrite`
- Paste both command outputs.
- Report includes the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
