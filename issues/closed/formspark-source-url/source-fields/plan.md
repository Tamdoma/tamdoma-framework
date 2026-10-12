# Plan: source-fields

Debate off (`debate: "no"`); synthesized directly from `brief.md` and `design.md`.
No env values named by the design; nothing operator-gated.

## Decisions

- D1 — The library rule `source-fields` in `.claude/skills/_shared/libraries/formspark/INDEX.md`
  plus its snippet file `source-fields.html` are the only definition of the seven
  fields and fill semantics. `forms/formspark` cites the rule ID;
  `validation/form-integration` checks the same names; the offer-forms
  DOC_CONTRACTS grep ties the docs to the literal. Writer and checker share one rule.
- D2 — Snippet file shape: plain HTML the fixtures can embed verbatim — seven
  `<input type="hidden" name="...">` elements inside the form, with
  `%%PAGE_URL%%` as the build-time substitution point for `page_url`'s static
  `value`, plus one `<script is:inline>` element emitted outside the form. The
  script reads `location.href`, writes `landing_url` to one sessionStorage key
  only when absent (first write wins, never overwritten), parses the five
  `utm_*` values from the landing URL's query, and fills every form on the page
  that carries the inputs. One branch only handles a throwing storage access:
  `landing_url` falls back to `location.href` and `utm_*` parse from it.
- D3 — Fill happens at page load, never on submit, so Botpoison SDK submission
  and slow devices carry the fields. No field name starts with `_`; `_append`
  stays `false`. Without JavaScript every field except `page_url` stays empty;
  `page_url` holds the build-time URL.
- D4 — `validation/form-integration` gains one always-on static inspection
  beside `MIXED_SUBMISSION_OWNER`: FAIL `SOURCE_FIELDS_MISSING` naming file and
  form when a rendered Formspark form lacks any of the seven named inputs or
  the fill script. No browser, no consent.
- D5 — Version bumps: `forms/formspark` 3.0.0 → 3.1.0,
  `validation/form-integration` 2.1.0 → 2.2.0.
- D6 — No new machinery. Criteria 1-4 and 6 run in the existing mpa-navigation
  Playwright fixture (FormsparkForm.astro + form-archetype.spec.ts, run by
  `test:mpa-navigation`); criterion 5 runs in the existing formspark validation
  fixture (`bunx playwright test` in its folder); criteria 7-8 run in the
  existing offer-forms DOC_CONTRACTS + wiring assertions
  (`test:sb-offer-forms`). The Formspark POST is stubbed by `page.route` and the
  request body is the boundary — no live Formspark submission.
- D7 — The `data-source-fields` marker on the form is what the fill script and
  the static inspection use to bind script to inputs: the script fills forms
  carrying the inputs, the inspection accepts a form carrying inputs plus a
  script. Marker chosen so "any of the seven named inputs or the fill script"
  is checkable as a pair on the same form.

## Read-first

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — provider rule table and section format
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 emission site, version bump
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3 static gate where `SOURCE_FIELDS_MISSING` lands
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:39` — inline-script posture already allowed; no CSP change
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — DOC_CONTRACTS shape, wiring model, assertion site
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro` — fixture form the snippet lands in
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts` — red browser proofs (criteria 1-4, 6)
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` — static-botpoison.html + formspark.spec.ts (criterion 5)

## Interfaces

- Field names exactly: `page_url`, `landing_url`, `utm_source`, `utm_medium`,
  `utm_campaign`, `utm_term`, `utm_content`.
- `%%PAGE_URL%%` substitution token in `source-fields.html`.
- `data-source-fields` form attribute binding inputs to fill script.
- `SOURCE_FIELDS_MISSING` constant in form-integration Step 3.

## Waves

### Wave 1

**U1 — Library rule + snippet.** Owns
`.claude/skills/_shared/libraries/formspark/INDEX.md` (rule row: category
wiring, severity required; new section) and new
`.claude/skills/_shared/libraries/formspark/source-fields.html` per D2.
Unblocks the offer-forms snippet read (file must exist before U4's model runs
green) and is the literal every DOC_CONTRACTS checks.

**U2 — forms/formspark + validation/form-integration docs.** Owns
`.claude/skills/_shared/subroutines/forms/formspark.md` (Step 3: emit rule
`source-fields` on every Formspark form including offer pages and Botpoison
forms; version bump) and
`.claude/skills/_shared/subroutines/validation/form-integration.md` (Step 3:
`SOURCE_FIELDS_MISSING` per D4; version bump). Disjoint paths from U1; the two
docs cite the rule ID, they do not depend on its text landing first.

### Wave 2

**U3 — mpa-navigation fixture.** Owns
`.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro`
(emit the snippet: seven hidden inputs, `data-source-fields` marker, static
`page_url` = `pageUrl(...)` build URL) plus the page files that mount it,
`.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/index.astro` and
`about.astro` (see Implementation notes). Turns the five committed e2e reds
green. Needs U1's snippet as the authoritative source to mirror. Shared test
resource: the fixture's built site — none shared with U4.

**U4 — validation fixture markup.** Owns
`.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html`
(seven hidden inputs, marker, static `page_url`, inline fill script) — the spec
already committed asserts all seven fields in the SDK POST. Needs U1's snippet
as source. Disjoint from U3.

Docs checklist: INDEX.md rule section (U1), formspark.md Step 3 (U2),
form-integration.md Step 3 (U2). No other agent or human doc affected —
`integrations/formspark` provisioning carries no field schema and stays out of
scope per design exclusions.

## Criterion → proof map

Test files committed at `97faa85e5` before product code.

| # | Criterion | Test | Proof command | Intended red observed | Size | Rerun trigger |
|---|-----------|------|---------------|----------------------|------|---------------|
| 1 | UTMs + landing_url captured once, page_url = submit page | `form-archetype.spec.ts` › `landing params are stored once and submitted from a later page` | `bun run test:mpa-navigation` | `expect(fields.get('page_url')).toBe(contact)` — null | minutes | any change to FormsparkForm.astro, snippet, spec |
| 2 | First-write-wins; new tab restarts | `later page views keep first landing values; a new tab restarts` | `bun run test:mpa-navigation` | `submitted field utm_source` — null | minutes | sessionStorage logic, spec |
| 3 | Param-free landing → landing_url = first URL, empty utm_*, submits | `a parameter-free landing records that URL and empty utm fields` | `bun run test:mpa-navigation` | `fields.get('landing_url')).toBe(origin + '/about')` — null | minutes | fill-script parse branch |
| 4 | No JS → page_url = build-time URL, never blank | `without JavaScript the form submits page_url from the build-time URL` | `bun run test:mpa-navigation` | `fields.get('page_url')).toBe('http://localhost/contact')` — null | minutes | static `page_url` value |
| 5 | Botpoison SDK submits all seven | `static botpoison: SDK submits the seven source fields` | `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && bunx playwright test` | `page_url` — null (1 failed, 2 passed) | seconds | static-botpoison.html, stub |
| 6 | Storage throws → landing_url + utm_* from current URL, submits | `storage-unavailable falls back to the current page URL` | `bun run test:mpa-navigation` | `fields.get('landing_url')` — null | minutes | fallback branch |
| 7 | forms/formspark instructs emission on every form | DOC_CONTRACTS `../_shared/subroutines/forms/formspark.md` + snippet-input/markup assertions in runCase | `bun run test:sb-offer-forms` | `doc-contract ... formspark.md missing: "source-fields", ...` | seconds | formspark.md, wiring model |
| 8 | form-integration defines `SOURCE_FIELDS_MISSING` always-on check | DOC_CONTRACTS `../_shared/subroutines/validation/form-integration.md` | `bun run test:sb-offer-forms` | `doc-contract ... form-integration.md missing: "SOURCE_FIELDS_MISSING", ...` | seconds | form-integration.md |

Deliberate-break check (standing design): drop one hidden input or the storage
write → criterion 1 or 2 test fails. Verified during implement by a manual
break, not a committed case.

Environment note: `test:mpa-navigation` needs `TMPDIR=/tmp` on this worktree —
the scratch root path under `~/.akrogon/scratch/` overflows Chromium's
singleton-socket path limit (unrelated infra, observed as a launch error, not
a test red; all 14 fixture gates pass under `/tmp`).

Restart boundaries: U1→U2 are doc-only (no runner needed); U3/U4 each rerun
their own fixture proof. `test:mpa-navigation` is the slow proof (~minutes:
fixture install, astro build, 10 specs, 14 gates); `test:sb-offer-forms` and
the formspark fixture spec are seconds.

## Implementation notes

- 2026-10-11 — **Superseded by the check.fix correction below.** Original
  reasoning kept for history: the committed e2e tests land on `/` and
  `/about`, which mounted no Formspark form; per-form capture could not
  record their URLs.
- 2026-10-11 (check.fix, review-B F1) — Per-form-only capture is corrected:
  B proved with a live browser that a landing on a page without a Formspark
  form leaves sessionStorage empty, so the form page records itself as
  `landing_url` and loses the landing UTMs — contradicting the locked
  "first URL opened in the tab" decision and criteria 1-3. Corrected rule:
  the snippet's `<script is:inline>` is emitted once per page site-wide
  (layout level: end of `<body>`, so forms below it exist when it runs),
  while the seven hidden inputs and `data-source-fields` marker stay
  per-form in the form markup. `forms/formspark` instructs both: the
  per-form inputs (unchanged) and the page-level script emission — in Astro
  the layout carries it; offer pages and non-layout fixtures emit it per
  page with the form. `source-fields.html` keeps the inputs + script together
  as canonical markup; INDEX.md documents the site-wide script. Consequence
  for fixtures: `FormsparkForm.astro` reverts to inputs+marker only,
  `BaseLayout.astro` emits the script once before `</body>`, and the
  index/about mounts added under the superseded note are reverted so the
  e2e tests prove capture on genuinely form-less pages (the stronger proof
  B's repair requires: entry on a page without a form, submit on another).
- 2026-10-11 (check.fix, review-B F2 follow-up) — `framework:verify:cheap`
  gained `test:sb-offer-forms` (B's `0d1bb0e06`), so
  `verify-aliases.test.ts`'s `fastBaseline` expectation lists it; corrected
  with the F2 citation.
