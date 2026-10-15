# Criterion 6 captures — check.fix F3 (A)

Head: `f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f`. Host cleaned first: removed stale `/tmp/swi` (pre-leaf layout), three `pm-` pairs and three leaked browsers left by the group-killed lanes earlier this session (`stopBrowsersByProfiles` exact-token stop, then `removeBrowserRuntime`). Baseline before every capture: no `/tmp/bc-sb-*`, `/tmp/bl.*`, `/tmp/swi`, `/tmp/mpa-br-*`, `/tmp/page-measure-*`; no `/run/user/1000/pm-*` links. Minted identities were observed by a live `readlink` poller during each run; the run-check run root itself is removed on clean exit.

## 1. `akrogon run-check --name bsr-c6-banner2 -- bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`

Result: 1 pass / 0 fail, all gates green (37.3s). Log: `implementation/check-bsr-c6-banner2-<ts>.log`.

```text
minted during run: /run/user/1000/pm-dd90a083 -> /var/tmp/akr-1000/6855/6d613a31/run-jiV71Z/bc-sb-xcWqhk
after:  link-gone /run/user/1000/pm-dd90a083
        dir-gone  /var/tmp/akr-1000/6855/6d613a31/run-jiV71Z/bc-sb-xcWqhk
        /tmp:  no bc-sb-* bl.* swi mpa-br-* page-measure-* entries
```

## 2. `akrogon run-check --name bsr-c6-swi -- bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts`

Result: 10 pass / 0 fail (3.95s). Log: `implementation/check-bsr-c6-swi-<ts>.log`.

```text
minted during run: /run/user/1000/pm-7d0fd2c7 -> /var/tmp/akr-1000/6855/6d613a31/run-lSXxxz/swi-TsZFoX
after:  link-gone /run/user/1000/pm-7d0fd2c7
        dir-gone  /var/tmp/akr-1000/6855/6d613a31/run-lSXxxz/swi-TsZFoX
        /tmp:  no residue; /tmp/swi stays absent (the old fixed parent is gone by design)
```

## 3. `akrogon run-check --name bsr-c6-mpa -- bun run test:mpa-navigation`

Result: 10 Playwright cases + all 13 gates pass, negative builds rejected as expected, `mpa-navigation: ok`, rc=0 (~72s). Log: `implementation/check-bsr-c6-mpa-<ts>.log`.

```text
minted during run: /run/user/1000/pm-c1615bab -> /var/tmp/akr-1000/6855/6d613a31/run-GiWVE9/mpa-br-QFJS4w
after:  link-gone /run/user/1000/pm-c1615bab
        dir-gone  /var/tmp/akr-1000/6855/6d613a31/run-GiWVE9/mpa-br-QFJS4w
        /tmp:  no mpa-br-* or other leaf anchors
        /proc scan for user-data-dir=...mpa-br: only the capture shell's own cmdline (comm=bash);
        run root run-GiWVE9 removed entirely, so no browser process can hold the profile
```

Criterion 6 outcome: the three commands run their browser/scratch work entirely inside their run-check TMPDIR, each minting one `pm-<8hex>` link → real dir pair that is removed with the pair; no `/tmp` anchor is created by any of them and no browser survives mpa-navigation.
