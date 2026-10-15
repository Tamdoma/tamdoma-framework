# Redraft check, slot D (framework main 176e96f2d)

My 10-14 findings are all resolved and every framework cite I checked matches main. Three remaining points:

1. browser-socket-runtime design.md:88 puts `realpathSync(runtimeDir)` inside `bc`, whose promise never rejects today (`page-measure.mjs:313-316` resolves a `spawnError` status on failure). A broken link (the K9 case design.md:29 accepts) makes `realpathSync` throw, so `bcOk` callers get a rejection instead of `false`. State which: resolve a non-zero status naming the missing target, or throw.
2. browser-socket-runtime criterion 4 (brief.md:17) says a launch with bad `XDG_RUNTIME_DIR` "creates nothing under `/tmp`", but the helper contract (design.md:67-70) mints `mkdtemp` first and states the `XDG_RUNTIME_DIR` check with no order. Say the check runs before `mkdtemp`, or the implementer has to pick between that and removing the dir on throw.
3. blepsis cites in browser-socket-runtime design.md are off by one on current `cdp-core.mjs`: `chromeSpawnEnv` is :563-565 (TMPDIR at :564, cited :562-564 at brief.md:4 and design.md:102), the detached spawn is :628-629 (cited :627-628 at :99), and :174 (cited at :102) is a `RUNTIME_DIR` use, not an env read; the env reads are :68 and :300. No work changes, only the cites.
