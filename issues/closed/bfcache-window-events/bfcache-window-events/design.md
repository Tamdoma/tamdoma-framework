# Design: bfcache-window-events

## Binding decisions, verbatim

### Signposts (issues/chart/built-output-gates/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Gate evidence (issues/chart/built-output-gates/forks/gate-evidence.md, Taken)

A's picks under full autopilot, not operator words.

- F5: Q1 O1 without the mount function, Q2 O3.
  - `window` target in the kit layout, typed header, emdash layout, `libraries/{motion-mount-guide,astro-syntax-quickref,view-transitions-guide,prohibitions}.md`, `verify-mockup-prefix.js`, `migrate-to-baseline.js` and the MPA, emdash-kit and version-migration fixtures. `DOMContentLoaded` stays on `document`.
  - Check 23 drops its positive listener regexes and the self-test literal. It fails any `pageshow` or `pagehide` listener bound on `document`, says to bind it on `window`, and names `migrate-to-baseline.js` as the shortcut for kit-shaped lines. The migration rewrites only the kit's own lines, selects an existing router-free MPA layout with them, and a second run changes nothing.
  - `test/mpa-navigation/run.js` adds byte-equal drift checks in the `KIT_CONFIG_DRIFT` style for the observer and for the layout's lifecycle `<script>`, and the cast removal lands with them. The red proof runs the bfcache e2e alone on a fixture switched to `document`, and the browser assertion itself fails.
  - Dissent: B (migration rewrite is extra scope; stage kit code instead of comparing copies).

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`, `kit/typed-header-template.astro`, `kit/emdash/pattern-emdash-layout.astro`.
- `scripts/lib/architecture/motion-check.js` (Check 23) and the Check 23 self-test literal in `scripts/verify-astro-architecture.js`.
- `scripts/migrate-to-baseline.js`, `scripts/verify-mockup-prefix.js`.
- `libraries/motion-mount-guide.md`, `astro-syntax-quickref.md`, `view-transitions-guide.md`, `prohibitions.md`.
- `scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro` and `scripts/fixtures/raster-gate/offer-bound/src/layouts/BaseLayout.astro`, whose full-CLI self-tests expect exit 0 and would fail the new Check 23 ban (D,E).
- `.claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro` (C).
- `test/mpa-navigation/**` (layout, `NavMenu.astro`, `ContactForm.astro`, `src/scripts/motion-observer.js`, which becomes a byte copy of the kit observer (C), `run.js`, `e2e/mpa.spec.ts`), `test/version-migration/**` layouts, `test/emdash-kit/site/src/layouts/BaseLayout.astro`.

Consumers of the changed state:
- `test/mpa-navigation/run-meta.test.mjs` copies `test/mpa-navigation/` alone to a temp folder, so the fixture keeps its own observer copy and the drift checks run only when the kit file exists, as `KIT_CONFIG_DRIFT` does.
- `playwright.config.ts` keeps `channel: 'chromium'` and `ignoreDefaultArgs: ['--disable-back-forward-cache']`.
- `test:mpa-navigation` and `test:version-migration` exit 1 at head on the stale `sitemap-finalizer.cjs` fixture copy (Check 26 `SITEMAP_FINALIZER_STALE` and three `PREFLIGHT_UNRECOGNIZED_SHAPE` cases). That failure is outside this leaf. The leaf judges its own e2e specs and its own migration case and names that pre-existing failure in its report.
- `subroutines/phases/layouts.md` and `libraries/typed-nav-rendering.md` describe the lifecycle events without a target. Open for the plan: confirm they need no edit (D).
- The drift checks and the red run are the design of criteria 4 and 5. Existing menu, form and measurement assertions in `e2e/mpa.spec.ts` do not observe motion teardown or re-init, so the e2e gains that observation (B).
- Open for the plan: how the migration's shape classifier selects a router-free MPA layout with the old lines (`migrate-to-baseline.js` marker classification).

Excluded:
- A shared mount function in the observer (rejected in F5).
- Fixing the stale `sitemap-finalizer.cjs` fixture copies (off route).
