# fix-G worker return (landed as lane commit e3d9ae0fb)

Worktree commit: b84b8e984 (cherry-picked clean). 51 files (47 new fixture-simple-banner files + 4 owned).

## Delivered (F4-remainder)

- `write-profile.ts`: new `extractConsentBanner` finds the `[data-consent-accept]` marker, walks to its direct
  body-child ancestor (rejects landmark ancestors); `extractLayoutMarkup` returns `{head, body, banner}` with the
  banner captured via `outerHTML` and removed before script collection (no double emit). Banner must be identical
  on every page or `""`.
- Kit layout: `ANALYTICS_BANNER` const + Fragment render after `</footer>`.
- New `test/fixture-simple-banner/`: real dist with banner + delegated consent wiring, `simple_banner` mode,
  local stub `GTM-BANN01`.
- Tests: banner assertions in `write-profile.test.ts`; new `simple-banner.test.ts` (full real chain + 16/16 gates).

## Evidence (worker-pasted)

- Red: pre-fix banner element absent (only orphaned wiring). Green: banner chain crawl-compare 0 issues,
  run-gates 16/16 incl. consent + script-execution; spine 2/2 (external_cmp regression); kit 113/113; parity
  17/17; contracts ok; typecheck clean. (Also fixed the shared `gtm.js` stub hardcoding `GTM-FIXT01`.)

## Limitations

- `/tmp` inode pressure during runs (used `$HOME` scratch). Port collision from a dead dev server (transient).
