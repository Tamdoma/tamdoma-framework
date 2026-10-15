# Review A: recording-on-assert

Date: 2026-10-14. Phase: check.review. Head `fff3c81ca`. Verdict: fix.

## Fixes

### F1. Diagnostic traces do not survive the runner exit
`fixture-install/index.mjs:58-66` removes the fixture root on process exit, and the hero-small-h1 and action-activation runners write Playwright output inside `fx.fixtureDir` (action `run.js:100-114`). The diagnostic rerun prints trace paths that are gone once the command returns, so criterion 2 ("records and retains") is not met. The implementation report's criterion 2 claim checked traces before exit only.
