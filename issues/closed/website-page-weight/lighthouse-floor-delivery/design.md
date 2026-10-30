# Design: lighthouse-floor-delivery

## Binding decisions, verbatim

Source: `issues/chart/website-page-weight/forks/page-weight.md`, section Taken and its corrections after the focused final-shape check (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. A later correction binds over the earlier line it names.

From Taken (A's pick under autopilot, 2026-10-29, `1a 2a 3a 4a 5a 6a`):

- Q4, 4a: `static-http.mjs` `serveStatic` negotiates `br` (quality 5) then `gzip` on 200 responses of compressible text types (html, css, js/mjs, json, svg, xml, txt, vtt) when `accept-encoding` allows, bodies of 50 bytes or more, `vary: accept-encoding`, after any HTML transform; Range responses and other types stay identity; header comment updated. Rejected: opt-in option (two measurement truths), gate-own server, gzip only, pre-compressed files, a runtime fail-closed encoding assertion (the server's own tests catch the regression). Standing dissent: B (opt-in). Capture consumers' `transferSize` becomes delivered size.
- Q5, 5a: a below-floor page runs up to two more times (stop once one passes), best score governs; every run line prints score, `benchmarkIndex` and the 1-minute load average; `benchmarkIndex <= 1000` on a below-floor run returns `LIGHTHOUSE_ENVIRONMENT` (not a floor verdict) at once; three below-floor runs stay `LIGHTHOUSE_FLOOR` with all runs printed; passing pages run once; `post-build-gate.md` routes the environment verdict to one quiet-machine rerun, then the operator. Reason: contention only adds time, cost falls on failing pages only, the vendor fast exit covers underpowered hosts. Rejected: slow-host signal alone (measured not to fire), median of N everywhere, a load-average threshold, evidence only. Standing dissent: B (wants a same-build quiet/contended probe first; declined for price, the residual is printed per run). Destination narrowed: one load-distorted run does not fail a page.
- Q6, 6a: one issue `website-page-weight`, leaves `photo-width-candidates` (#481) and `lighthouse-floor-delivery` (#482), parallel, both carrying both sources.

From the corrections:

- C F4: precedence: any below-floor run with `benchmarkIndex <= 1000` ends that page with `LIGHTHOUSE_ENVIRONMENT` at once, earlier runs printed; `LIGHTHOUSE_FLOOR` needs three below-floor runs all above 1000.

Excluded: Q1, Q2, Q3 and corrections C F1, C F2, C F3, C F5 belong to sibling leaf `photo-width-candidates` (photo candidates, image component, first-paint guard and its move to `serveStatic`).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: the server change is proven at its real boundary by `bun test --isolate ./.claude/skills/_shared/libraries/static-http.test.ts` reading raw response bytes and headers over a real loopback socket (a decoding client cannot prove wire bytes). The gate's run policy is proven by `bun run test:lighthouse-floor`: its verdict cases run below the runner on reports, so the rerun and precedence logic lives in an exported decision function fed sequences of real captured reports (the committed fixtures, with score or `environment.benchmarkIndex` edited in test only as hand-written edge input), while the suite's two real Lighthouse launches stay the only launches and now run against the compressing server; no criterion reads compression from a Lighthouse report, because the gate deletes its reports and the fixture page is too small for transfer to fall below resource size (A,C). Each new behavior shows one deliberate break turning its case red. Consumer suites of `serveStatic` that must still pass: `page-measure.test.ts`, `page-measure-lifecycle.test.ts`, `page-measure-full-id.test.ts`, `satellite-site-capture.test.ts`, `test-verify/test/file-format-capture.test.ts`, `test-verify/test/site-capture.test.ts`, `dev-render-satellite/test/package-menu.test.ts`, `menu-photo-release.test.ts`, impeccable `playback-probe.test.ts` and `motion-probe-visibility.test.ts`; a recorded expectation that asserts raw transfer sizes is re-recorded from a real run, never loosened. No outside call, no new machinery, no grant.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/static-http.mjs` (and its type declaration if present); `static-http.test.ts`; `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (`evaluatePage`, `main`, an exported run-policy function); `dev-build-astro/test/lighthouse-floor.test.ts` and `test/lighthouse-floor/` fixtures; `dev-build-astro/subroutines/phases/post-build-gate.md` (verdict list, checklist line, remedy for `LIGHTHOUSE_ENVIRONMENT`).

Changed state and its consumers:
- Compressibility is keyed by file extension (html, css, js, mjs, json, svg, xml, txt, vtt), because `.xml` and `.txt` are absent from the imported `LENS_MOCKUP_CONTENT_TYPES` table and fall back to `application/octet-stream`; their content types are unchanged and the Lens table is not edited (A,C).
- Responses of compressible text carry `content-encoding` when the client offers it. Consumers: every `serveStatic` caller (about 27 files). Browsers and `fetch` decode transparently; Node `http.get` sends no `accept-encoding` and keeps identity bytes. `finished-site-review/site-capture.ts` and `satellite-site-capture.ts` record `transferSize`, which becomes the compressed size. Range handling returns before compression.
- The gate prints new per-run fields and a new code. Consumer: `post-build-gate.md`, the only reader of the codes outside the gate and its test; exit stays non-zero on any non-pass. Open for the plan: where the 1-minute load average comes from on hosts without `/proc/loadavg` (`os.loadavg()` returns zeros on Windows).
- Open for the plan: the route line format change and the existing route-line assertion in `lighthouse-floor.test.ts`; `capture-fixture.mjs` provenance note that recaptured fixtures are served compressed.

Exclusions with owners: first-paint's move to `serveStatic` and the photo work belong to `photo-width-candidates`; the satellite audit's own Lighthouse gate (`test-audit-satellite-network`) is unchanged beyond serving, its environment verdict is out (chart Off route); `migrate-to-baseline.js`'s private server stays; no Lighthouse package patch, no load monitor, no load-average threshold.
