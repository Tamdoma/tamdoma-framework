# fix-A worker return (landed as lane commit 1bdb5cf6e)

Worktree commit: c013b7c1e (cherry-picked clean). 14 files, owned paths only.

## Delivered (F2 + F4 + F9)

- F2: `defaultRegistryPath` falls back to `<config>/../../../shared/infrastructure/deploy-accounts.yaml`
  (deploy-core derivation); sibling first, `--registry` wins. Production-shaped layout test exits 0 without flag.
- F4: write-profile extracts script/noscript common to every built `dist/` page (head/body split) and injects
  verbatim via `set:html`; kit layout emits zero tracking (no granted default, no `/gtm.js` stub, `resolveGtmId`
  deleted). Fixture lifted to approved deny-first (`external_cmp`, default denied, eu): consent default, CMP
  bridge, `gtm.start` IIFE, stub, noscript — identical in BaseLayout + all 7 dist pages.
- F9: generated middleware carries a marker; rerun tolerates own marker + `dist-static/` + rewritten layout
  (siteTitle recovered from astro.config `siteName`, lang from generated layout). Hand-written middleware still
  halts. `apply-change.md` documents rerun; test proves convert-then-rerun byte-identical layout.

## Evidence (worker-pasted)

- Full skill dir: 152 pass (355.9s); spine ok stages=2; run-gates 16/16 incl. consent/analytics/script-execution
  (23.4s real browser); kit 111 pass; section 7 green; tsc clean.

## Limitations (accepted)

- Only script/noscript common to ALL dist pages preserved; page-specific scripts intentionally dropped;
  non-script banner DOM would not carry (fixture uses script-only `external_cmp`).
- Layout markup read from rendered dist HTML; `dist` must exist at write-profile time (unchanged requirement).
