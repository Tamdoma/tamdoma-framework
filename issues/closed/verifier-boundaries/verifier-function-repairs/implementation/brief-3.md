# Brief U3: consent lifecycle — real loader/consent detection + marker finding moved

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u3`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decision D5. Plan wave 1, unit U3. Issue #170.1.

## 1. Goal

`verify-consent-lifecycle.js` detects real loader and consent operations from parsed markup — never bare strings — and the consent-marker presence check stops blocking (stays a printed finding).

## 2. Acceptance criteria

1. `hasAnalyticsOutput` no longer uses `content.includes('googletagmanager.com/gtm.js')`-style substring tests. Parse each built HTML file with `node-html-parser` (already used by `verify-sitemap.js`; add the import) and detect a loader only when:
   - any `<script>` element's `src` attribute matches `googletagmanager.com/gtm.js` or `googletagmanager.com/gtag/js` (attribute substring match is enough), OR
   - any inline script body contains a loader URL with an id parameter: `googletagmanager.com/(gtm\.js|gtag/js)[^'"<>\s]*\bid=` — this is the dynamic-kit-loader positive (the `j.src='...gtm.js?id='+i` line in kit `gtm.md`).
   A `gtag('consent', 'default'` or `gtag('consent', "default"` or `...,'update'...)` call inside a `<script>` body also counts as analytics output (the consent-operation leg). Mentions inside strings passed to `querySelector`, comments, or non-script markup never count.
2. `findConsentDefaultBlocks`, `hasSimpleBannerAcceptWiring` and `hasCmpBridge` are scoped to `<script>` element bodies only (they currently scan raw file content). `hasConsentAcceptMarker` uses `root.querySelectorAll('[data-consent-accept]')` (or equivalent DOM query), not `content.includes('data-consent-accept')`.
3. `CONSENT_ACCEPT_MARKER_MISSING` stops blocking: it is still printed (as a review finding) but no longer forces exit 1. Other findings keep blocking. Final line when only review findings exist: `consent-lifecycle: ok` plus the review line(s) printed; exit 0.
4. Fixture `simple_banner-missing-marker-fail` is deleted (its negative expectation is superseded by the brief's outcome: marker absence is a finding). Fixtures stay for every other case including `simple_banner-cosmetic-marker-fail`, `simple_banner-reject-only-fail`, `simple_banner-expression-listener-fail` — these exercise the wiring check, not the marker.
5. New fixture `loader-mention-pass`: `dist/index.html` contains the thank-you.astro-style selector `document.querySelector('script[src*="googletagmanager.com/gtm.js"]')` inside a `<script>` body and no real loader and no consent calls; no `analytics-config.yaml`; expected exit 0 ("no analytics output"). Optionally also include a `gtag('consent'` mention inside a JS string (not a call) to pin the no-substring rule — only if you can do it without weakening the detector.
6. New fixture `dynamic-loader-detected` (or fold into an existing pass fixture): a page whose only analytics signal is an inline script body containing `googletagmanager.com/gtm.js?id=` assignment (kit-style), no `analytics-config.yaml` → `CONSENT_MISSING_CONFIG` exit 1 proves the loader leg works.
7. All other existing fixtures keep their exit codes; self-test list updated for deleted/added fixtures.

## 3. Read-first

- Plan `plan.md` D5.
- `verify-consent-lifecycle.js` (whole file — 350 lines), fixtures under `scripts/fixtures/consent-lifecycle/` (`simple_banner-denied-pass/dist/index.html` for shape, `analytics-missing-config-fail`).
- `.claude/skills/dev-build-astro/kit/thank-you.astro` (`:31` selector string is the false positive) and `subroutines/analytics/gtm.md` (`:167-170` is the dynamic loader positive).
- `node-html-parser` usage: `verify-sitemap.js` `parse()`/`querySelectorAll` pattern.
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/**` (delete `simple_banner-missing-marker-fail/`, add `loader-mention-pass/`, add one `missing-config` fixture or extend `analytics-missing-config-fail` — its dist already has a real loader? Check first: if `analytics-missing-config-fail/dist/index.html` already uses `?id=` loader, criterion 6 needs only the mention fixture)

Interface note: none — file is self-contained.

## 5. Do-not, reasons, exceptions

- Do NOT relax `hasSimpleBannerAcceptWiring`, `hasCmpBridge`, `verifyDefaultBlocks`, `CONSENT_*` signal checks — they are functional bindings and keep blocking; only detection scoping (script bodies) and the marker verdict change.
- Do NOT parse HTML with regex for script extraction; use `node-html-parser` already in scope for sibling verifiers. If a dependency problem appears (e.g. node can't resolve it from this script), return a mismatch with the resolution error — do not vendor or re-implement.
- Do NOT touch `verify-offer-tracking.ts` — the `[data-consent-accept]` click binding stays (plan D5).
- Do NOT change fixture exit codes beyond the deleted/added cases.
- Conflicting requirement or missing dependency → return mismatch with evidence; exception is a revised brief from A.

Reasons restated: wiring/region checks are the kept function; string presence is what moved; the click binding in offer-tracking is the "real binding" the design preserves.

## 6. Ordered steps (≈2 files + fixtures; ~15 turns)

1. Read `verify-consent-lifecycle.js` fully; read `thank-you.astro` and `gtm.md` detector shapes; inspect `analytics-missing-config-fail/dist/index.html` to see whether its loader uses `?id=`.
2. Rewrite `hasAnalyticsOutput` + script-body-scoped detection helpers (`scriptBodies(content)` returning inline script texts, `loaderScripts(root)` for src checks). Keep `parse()` per file once — don't parse twice per file.
3. Scope `findConsentDefaultBlocks` and listener checks to script bodies; switch marker check to DOM query.
4. Split findings into `blocking` vs `review` lists; `CONSENT_ACCEPT_MARKER_MISSING` pushes to review. Print review findings (stderr) then verdict: `consent-lifecycle: ok` when blocking empty (print ` (N review finding)` note on the ok line for traceability), else `CONSENT_LIFECYCLE_FAILED: N findings` exit 1.
5. Fixtures: delete `simple_banner-missing-marker-fail`; add `loader-mention-pass` (dist/index.html with the selector-string script, real `.build-origin.json` not needed — check whether the verifier reads it; it does not); adjust `analytics-missing-config-fail` fixture HTML to use the `?id=` loader form if it currently relies on bare `gtm.js` (inspect first). Update self-test case list.
6. Run `bun run test:sb-consent-lifecycle` until green; also run `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <fixture> --dist-root <fixture>/dist` manually on `loader-mention-pass` to confirm exit 0, and on `analytics-missing-config-fail` for exit 1.
7. Commit. Existing fixture files under `fixtures/` changed/deleted need `Test-Change:` trailers (one trailer per changed existing test-typed path, or directory-level for the deleted fixture dir naming the deleted expectation and its brief source — brief outcome "consent regex presence stops blocking"). New fixture files need no trailer. Report commit id.

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
bun run test:sb-consent-lifecycle
```

## 8. Done-when, evidence and report

`test:sb-consent-lifecycle` green including `loader-mention-pass` exit 0 and a dynamic-loader negative still failing closed; `simple_banner-missing-marker-fail` deleted with reason; commit id reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
