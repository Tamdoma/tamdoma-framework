# Worker A report: dev-render-satellite scripted deletion

## Commits (worktree cut-heavy-satellite)
- aa8d6d2fc0 commit 1: 33 test-file deletions, 33 Test-Change trailers, one per file.
- 68f25f4354 commit 2: helpers render-fixture-run.ts, photo-fixtures.ts, favicon-draw.ts, text-gate-fixture.ts, fixtures/photos/ (2 jpgs) and scripts/renderer-sweep-gate.ts; 6 Test-Change trailers for the test/ files, none for the gate script per spec.

## Deleted test files with land-log file_seconds (heavy-cases.json)
- run-render-sites.test.ts: 99.07s
- favicon-e2e.test.ts: 70.61s
- package-desktop-nav.test.ts: 35.65s
- operator-photos-e2e.test.ts: 28.92s
- package-output-signatures.test.ts: 26.49s
- text-gate.test.ts: 18.37s
- photo-gate.test.ts: 17.12s
- jsonld-slot-fill.test.ts: 13.18s
- site-package-render.test.ts: 9.86s
- dilutor-liveness-prepass.test.ts: 9.45s
- home-display-render.test.ts: 7.41s
- page-measure-case-browser.test.ts: 6.34s
- local-qa-answer-attribution.test.ts: 5.83s
- site-address-binding.test.ts: 4.33s
- new-pooled-refusal.test.ts: 3.39s
- render-frozen-titles.test.ts: 2.13s
- renderer-pair-release.test.ts: 1.98s
- render-frozen-tight-list.test.ts: 1.88s
- fixture-once.test.ts: 1.6s
- render-frozen-nav.test.ts: 1.57s
- frozen-contact-package.test.ts: 1.53s
- persona-bounds.test.ts: 1.39s
- package-nav-groups.test.ts: 1.32s
- package-scriptless-menu.test.ts: 1.28s
- link-states-stylesheet.test.ts: 0.95s
- package-freeze.test.ts: 0.92s
- menu-photo-release.test.ts: 0.88s
- photo-display-bound.test.ts: 0.68s
- site-dist-frontmatter.test.ts: 0.43s
- package-menu.test.ts: 0.39s
- home-display-freshness.test.ts: 0.21s
- site-dist-photos.test.ts: 0.1s
- site-dist-client-link.test.ts: 0.03s
TOTAL removed: 375.29s

## Catcher lines (one per file)
- run-render-sites.test.ts: deleted | catcher: text-gate refusal side covered by network-text.test.ts gateNetworkText routing; deploy-preflight refusals none — render-fidelity class removed by design
- favicon-e2e.test.ts: deleted | catcher: none — render-fidelity class removed by design
- fixture-once.test.ts: deleted | catcher: none — render-fidelity class removed by design
- operator-photos-e2e.test.ts: deleted | catcher: none — render-fidelity class removed by design
- dilutor-liveness-prepass.test.ts: deleted | catcher: none — render-fidelity class removed by design
- jsonld-slot-fill.test.ts: deleted | catcher: none — render-fidelity class removed by design
- site-address-binding.test.ts: deleted | catcher: none — render-fidelity class removed by design
- site-package-render.test.ts: deleted | catcher: none — render-fidelity class removed by design
- photo-gate.test.ts: deleted | catcher: none — render-fidelity class removed by design
- new-pooled-refusal.test.ts: deleted | catcher: none — render-fidelity class removed by design
- frozen-contact-package.test.ts: deleted | catcher: none — render-fidelity class removed by design
- render-frozen-titles.test.ts: deleted | catcher: none — render-fidelity class removed by design
- render-frozen-tight-list.test.ts: deleted | catcher: none — render-fidelity class removed by design
- render-frozen-nav.test.ts: deleted | catcher: none — render-fidelity class removed by design
- renderer-pair-release.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-freeze.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-nav-groups.test.ts: deleted | catcher: none — render-fidelity class removed by design
- persona-bounds.test.ts: deleted | catcher: none — render-fidelity class removed by design (persona schema-drift halt is renderer-internal input validation, not identity)
- local-qa-answer-attribution.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-desktop-nav.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-menu.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-scriptless-menu.test.ts: deleted | catcher: none — render-fidelity class removed by design
- menu-photo-release.test.ts: deleted | catcher: none — render-fidelity class removed by design
- link-states-stylesheet.test.ts: deleted | catcher: none — render-fidelity class removed by design
- photo-display-bound.test.ts: deleted | catcher: none — render-fidelity class removed by design
- page-measure-case-browser.test.ts: deleted | catcher: none — render-fidelity class removed by design
- home-display-render.test.ts: deleted | catcher: none — render-fidelity class removed by design
- package-output-signatures.test.ts: deleted | catcher: none — render-fidelity class removed by design (licence_path refusals are build input validation, no identity/money/data-loss risk)
- home-display-freshness.test.ts: deleted | catcher: none — render-fidelity class removed by design
- site-dist-client-link.test.ts: deleted | catcher: none — render-fidelity class removed by design
- site-dist-frontmatter.test.ts: deleted | catcher: none — render-fidelity class removed by design
- site-dist-photos.test.ts: deleted | catcher: none — render-fidelity class removed by design
- text-gate.test.ts: deleted | catcher: .claude/skills/_shared/libraries/network-text/network-text.test.ts verified — gateNetworkText routing describe at line 464 covers repeated writer body text across sites, missing package stylesheet input failure, and verbatim client dossier identity text non-exemption

## renderer-sweep-gate.ts
- Last commit holding the gate BEFORE deletion: 0b723d6b34 (feat(renderer-sweep-trigger): gate script deciding the frozen renderer sweep run)
- No product-script import verified (git grep over scripts/ and renderers/: nothing). Remaining references after deletion: package.json and .claude/hooks/tests/verify-on-demand.txt — both forbidden for me to edit, owned by the orchestrator.

## Verification
- Heavy-machinery grep: zero hits in fixture-ctx.ts and zero in any surviving *.test.ts. ALL remaining hits are inside record-expectations.ts (render.js spawn/read, renderSiteDist), which the door order keeps verbatim as the product-called recorder (scripts/freeze-renderer.ts); its test record-expectations.test.ts exercises only pure aggregation helpers, no heavy paths.
- akrogon run-check: `check area-render-lanes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-area-render-lanes-1796629216475-2179891.log` — exit 0, 92 pass / 0 fail, 625 expect() calls, 10 files, 2.74s.
- Timeout grep `},\s*[0-9]{5,})`: NO HITS — nothing to strip.

## NOT deleted and why
- test/fixtures/photo-generate/: SURVIVOR photo-generate.test.ts reads site-01-response.json / site-02-response.json from it (join(HERE, "fixtures", "photo-generate")). Door order says delete it, but also says if a surviving file imports one, do NOT delete, report instead. Kept.
- test/fixture-ctx.ts, test/fixture-ctx.test.ts, test/fixtures/renderer-expectations/: kept per door order (other areas import fixture-ctx; record-expectations reads renderer-expectations).
- record-expectations.ts / record-expectations.test.ts: kept verbatim per door order despite caller table listing record-expectations.test.ts as delete-candidate — operator door order lists it in SURVIVORS.
- All 10 survivors intact: body-h1, favicon-marks, fixture-ctx, photo-gate-completion, photo-generate, profile-assignment, record-expectations, render-page, render-pinned-runtime, variant-assignment.
