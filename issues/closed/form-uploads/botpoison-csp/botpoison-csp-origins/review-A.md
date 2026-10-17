# Review A: botpoison-csp-origins

- Base: `efb654cb7` (origin/main at refresh)
- Reviewed head: `b6c7bfa29` (leaf `botpoison-csp-origins`)
- Artifacts read: brief.md, design.md, plan.md (+ Implementation notes),
  implementation/report.md, full diff `efb654cb7...HEAD`.

## Verdict: fix

One blocking finding (F1). Everything else verified green or checked
clean.

## Fix

F1 — `mpa-navigation` e2e fixture breaks: `form-archetype.spec.ts` asserts
the emitted `_redirect`/`_error` literal values on the rendered page, but
the new fill script rewrites them to the served origin.

- Realistic source: the leaf's own `test:mpa-navigation` suite
  (`framework:verify:rest-b`, part of `merge_checks` `verify`). Its
  `run.js` serves the built site on `http://127.0.0.1:<port>` while the
  fixture emits `http://localhost` `site_url` URLs.
- Consequence today: `test:mpa-navigation` fails —
  `form archetype pages › contact page carries static Formspark wiring`
  expects `http://localhost/thank-you/?form=fixture-contact`, receives
  `http://127.0.0.1:<port>/thank-you/?form=fixture-contact` (and the
  matching `_error` assertion). Reproduced live: built the fixture with
  `SITE=http://localhost bunx astro build`, served `dist-mpa` on
  `127.0.0.1:36809`, ran `MPA_BASE_URL=... bunx playwright test
  e2e/form-archetype.spec.ts` → 8 pass / 1 fail with the pasted output.
- Where: `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts`
  `REDIRECT_VALUE`/`ERROR_VALUE` constants and the assertions at ~lines
  87-88. The same spec's `submitFormspark` helper already rewrites the
  origin itself, so sibling submit tests stay green.
- Repair: expect the served origin + path — e.g. derive the expected
  value as `new URL(page.url()).origin + '/thank-you/?form=fixture-contact'`
  (and `/form-error/`), or assert `new URL(value).origin === origin`.
  `mpa-navigation/src/components/FormsparkForm.astro` emitted values
  stay `http://localhost` (correct fixture input; the runtime rewrite is
  the behavior under test).
- Criterion hit: merge-check `verify` green (a red `checks`/`merge_checks`
  command blocks by rule; scenario named by the leaf's own suite, not a
  done-criterion).

## Evidence run

- Live reproduction (above): `1 failed … carries static Formspark wiring`,
  `8 passed` — `mpa-navigation/e2e/form-archetype.spec.ts` on head.
- AREA.md pointer check: the one `AREA.md` in the diff
  (`.claude/skills/AREA.md`) names 17 paths; all exist on disk
  (`OK` for every listed path). Its edited line names the real
  invocation correctly.
- No documented-behavior drift elsewhere: `formspark/INDEX.md`,
  `formspark.md` Step 3, `form-integration.md`,
  `csp-security-guide.md` all describe exactly the shipped behavior
  (origin rewrite to `location.origin`, `api.botpoison.com` connect-src,
  `form-action 'self'`).

## Verified clean (no findings)

- `write-policy.ts`: `BOTPOISON_SDK_ORIGIN`/`BOTPOISON_API_ORIGIN` split
  exact; `'self'` pushed as bare source (compile.ts `renderSource`
  quotes it); form-action `'self'` contributed for EVERY form, matching
  design Taken 2a ("every declared form").
- `effective-policy.ts`: collector pushes `fetch` to
  `BOTPOISON_API_ORIGIN` on `data-botpoison-public-key` presence and
  `form` requests for `_redirect`/`_error` values through the existing
  `documentBase` machinery — relative values resolve to page origin,
  empty values dropped by `resolveRequestUrl`. `import.meta.main` guard
  keeps the write-policy import side-effect-free; no import cycle.
- `source-fields.html` rewrite preserves pathname/search/hash via
  `new URL` + `host`/`protocol` assignment; skips absent inputs and
  relative values (new URL throws → leave) matching the foreclosed
  path-only-return-link scope.
- Mirrors (`BaseLayout.astro`, `static-botpoison.html`,
  `static-botpoison-origins.html`) carry the same verbatim step.
- Fixture `playwright.config.ts` ESM repair is minimal and correct;
  spec's ORIGINS_POLICY literal mirrors the emitted directive order
  (default/script/style/connect/form-action/frame-ancestors/object/
  base-uri) plus `report-uri` for violation evidence.
- Report runs the planned tests through the exact commands `plan.md`
  names; the criterion-3 proof ran after the last fixture change
  (`b6c7bfa29`) so no stale-green concern.
- `checks` (`verify cheap`) green on `b6c7bfa29`:
  `implementation/check-cheap-1792098496418-3620679.log`.
- Criterion proofs on the committed head: csp-compiler 18/18,
  csp-effective-policy 40/40, Playwright 5/5
  (`implementation/check-formspark-playwright-1792098457578-3587101.log`).
- `Test-Change:` trailers present on every commit touching
  test-matched paths.
- No `Missing:` env lines; design names no credentials (none used).

## Nits

- N1: `csp-spine` stage-8 recorded capture still shows the OLD emitted
  header (`connect-src … https://unpkg.com`, `form-action
  https://submit-form.com`) because it is a historical live
  provenance capture — the replay still passes since it replays served
  state, not emitted state. Deferred: re-recording needs a live deploy
  which no current grant covers. Would promote if a reviewer decides the
  recording must mirror the new writer shape.

## Notes

- `debate: no` — no positions/rebuttals expected or reviewed.
- The A-corrected criterion-2a expectation is consistent with CSP3
  fallback semantics (`directiveChain('fetch')` =
  `['connect-src','default-src']`) and the suite's own pinned contract.
