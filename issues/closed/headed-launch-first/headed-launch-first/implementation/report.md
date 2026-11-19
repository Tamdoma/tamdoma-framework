# Implementation report: headed-launch-first

Serial-solo implement, slot A, 2026-11-18. Plan: `plan.md` (D1–D4). Head
`a6cb52fea` on base `513133c1e` (refreshed onto `origin/main` at pass start;
rebase clean, no conflicts). One commit, instruction text only.

## Changed files and reasons

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`
  — D1: `blepsis launch --headed` moved from inside the per-provider Maps
  paragraph to its own step 4, immediately after the empty-set early exit and
  before WebSearch, so it is the first blepsis command of the invocation and
  runs exactly once. Its `browser_already_running` refusal is written as the
  occupied-profile status check: halt `PROVIDER_MAPS_READ_FAILED` with the
  same repair (wait on the step using the default profile, or the operator
  closes the idle browser; mode alone does not establish ownership) and no
  list, no Maps read, no quit. Steps renumbered 4–8 → 5–9; the per-provider
  read paragraph now reads providers "through the launched browser". The
  never-quit rule and the per-provider `stop` / end-of-batch `quit` rule are
  unchanged.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — D2:
  launch row Arguments now `[--headed]` with headless-default /
  `--headed` windowed and `browser_already_running` refusal noted; Typical
  flow starts with `blepsis launch --headed` (step 0 comment names the
  implicit-headless trap); Drive-a-live-tab starts with
  `operation: launch --headed`; the false `:223` claim replaced by the
  implicit-launch rule (control commands that connect — `list_tabs`,
  `open_tab`, target commands — start the dedicated browser headless;
  `quit`, `stop`, `version`, `--self-check`, render commands start none);
  error table: `chrome_not_found` and `invalid_port_file` rows replaced by
  `browser_already_running`, `incompatible_override`, `port_unreachable`,
  `invalid_version_response` — the codes blepsis 324776f actually throws on
  the launch/discovery path (`chrome_not_found` is defined at
  `cdp-core.mjs:237-245` but has no throw site; `invalid_port_file` has no
  definition). `quit` stays out of `## Canonical Operations` (not in
  `CANONICAL_BROWSER_OPS`; `checkConnectorDocMatchesAdapter` would flag it).
- No other doc edited — D4 confirmed: `.claude/docs/browser-default.md` and
  `kit/quickref.md` carry no auto-spawn claim.

## Commands run

- `bun install --frozen-lockfile --backend=copyfile` — worktree setup (deps
  were absent on first proof attempt during plan.synthesis).
- `git fetch origin && git rebase origin/main` — refresh; base
  `38d6fe11` → `513133c1e`, head `a6cb52fea`.
- `check c3-connector-agreement: 0` — `bun test --isolate
  ./.claude/hooks/tests/pack-registry.test.ts`, 56 pass on head `a6cb52fea`
  (log `implementation/check-c3-connector-agreement-1795032910722-2264462.log`).
  Proves criterion 3: the ops table still equals `CANONICAL_BROWSER_OPS`.
- `check browser-default-chain: 0` — `bun test --isolate
  ./.claude/hooks/tests/browser-default-chain.test.ts`, 4 pass on head
  `a6cb52fea` (log `implementation/check-browser-default-chain-1795032912153-2265555.log`).
  Guards the connector doc's `blepsis` entrypoint line.
- `akrogon verify` — green on head `a6cb52fea` ("verify leaf a6cb52fea89586b55c276e830618d5e82c1dd542: green"); runs the configured `cheap` set on a fresh checkout.

## Criterion status

- C1 (Maps startup sequence): prose criterion for the reviewing seat's
  reading, per standing design. The sequence now is: config → cities →
  empty-set exit → `blepsis launch --headed` (first blepsis command, once,
  refusal = occupied-profile status check halting
  `PROVIDER_MAPS_READ_FAILED`, no list/read/quit) → WebSearch → client obs →
  per-provider Maps reads → `stop` per provider → `quit` only for the
  browser this invocation launched. Cold profile: launch succeeds, reads
  proceed. Occupied: launch refuses, invocation halts.
- C2 (connector launch claims): prose criterion; every launch-behavior
  statement now matches `cdp-core.mjs` `getWsUrl` (`464-528`, implicit
  headless launch) and `launchBrowser` (`734-826`, `--headed`, refusal at
  `760-764`), cross-checked against
  `blepsis/tests/integration/launch.test.mjs:133-160` and readiness proof
  P689-1.
- C3 (connector agreement): green, `check c3-connector-agreement: 0` above.

## Known limitations / unverified

- Criteria 1 and 2 carry no mechanical test by design (no literal-string
  pin, signpost 4a); correctness is the reviewing seat's read of the prose
  against blepsis source. The blepsis-side behavior is evidenced by
  readiness P689-1 and `launch.test.mjs`, not re-run in this leaf.
- Doc corrections list only the discovery/launch codes relevant to the
  replaced rows; other thrown-but-undocumented codes
  (`browser_close_failed`, `cdp_timeout`, `daemon_start_failed`,
  `target_not_found`, `event_timeout`) were out of the design's named rows
  and are left undocumented as before.

## Environment / blockers

None. No `Missing:` lines on `akrogon status`; no credential, paid or live
operation used; grants empty, no count lines needed. No worker worktrees
(serial-solo). No lesson found.
