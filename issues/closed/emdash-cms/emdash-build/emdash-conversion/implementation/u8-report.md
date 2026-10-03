# U8 worker return (landed as lane commit 3f701d9 + follow-ups)

Commit: 3f701d9438a3ead1c34d55f6a6e0d4fd44f3bf67

## Delivered

- `scripts/lib/contrast.ts`: pure `contrastRatio` (hex/rgb/oklch) + `assertLogoContrast` throwing `LOGO_CONTRAST_LOW` + `primarySvgFill`.
- `test/e2e.spec.ts`: Playwright headless, trace on, no video; real chain + reboot + dev-bypass sign-in + Get Started dismiss; Bun-skip proven; `EMDASH_CONVERSION_E2E_NEGATIVE=logo-contrast-low` negative mode.
- `test/contrast.test.ts` (8 pass), `test/negative/logo-contrast-low/`.
- O3 product fix (A-authorized): `pattern-emdash-middleware.ts` skips public security headers for `/_emdash` and `/_emdash/*`. Without it the strict site CSP breaks the admin SPA. Kit e2e site copy NOT mirrored (no parity test requires it); kit worker tests 10 pass.

## Follow-up U8r (F1 qualification)

e2e currently asserts Croatian only where the catalog provides it (block picker, entry form). Sidebar collection labels, kind dropdown/selected show English because: kit `labels/hr.json` lacks `pages/locations/site/kind/...` keys; `build-seed` hardcodes `site` labels + `kind` label/options `["standard","landing"]`; no logic consumes kind values (build-seed only). U8r adds catalog keys, routes hardcoded labels through the catalog, Croatianizes kind values, and asserts full Croatian.

## Evidence

- Skill dir: 127 pass after landing. `test:e2e:emdash-conversion`: 3 passed, 58s wall (+ negative mode 3 passed, 59s). Section 7 green.
