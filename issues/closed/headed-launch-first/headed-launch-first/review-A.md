# Review A: headed-launch-first

Slot A, check.review, 2026-11-18. Base `513133c1e`, reviewed head `a6cb52fea`
(`git diff origin/main..HEAD`: 2 files, `search-providers.md`,
`browser-automation.md`). Read plan.md, design.md, report.md, both changed
docs whole, and blepsis `cdp-core.mjs`/`blepsis.mjs`/`launch.test.mjs` at
`324776fa2b83126fc6c755368b78539172a3fd96` (blepsis HEAD).

## Criterion readings (prose criteria, per standing design)

### Criterion 1 — Maps startup sequence (`search-providers.md`)

Read the sequence on both profiles:

- **Cold profile** (no dedicated browser): steps 1–3 run config read, city
  collection and the empty-set exit. Step 4 runs
  `blepsis launch --headed` — the first blepsis command, stated verbatim
  ("No blepsis command runs before this step, and it runs exactly once").
  No `list_tabs`/`open_tab`/read precedes it, so no implicit headless
  browser can occupy the profile first (the #689 trap). Launch succeeds,
  then WebSearch (5), client observation (6), per-provider Maps reads (7)
  follow inside the launched headed browser; `stop` per provider, `quit`
  once at the end only for the launched browser. Matches.
- **Occupied profile** (a dedicated-profile browser already up, any mode):
  step 4's launch throws `browser_already_running`
  (`cdp-core.mjs:760-764`), the step halts `PROVIDER_MAPS_READ_FAILED` with
  the occupied-profile repair (wait on the owning step, or the operator
  closes the idle browser; mode alone does not establish ownership) and the
  text runs no list, no Maps read, no quit — matching "the invocation halts
  … and runs no list, no Maps read and no quit". The never-quit rule stands
  in both the step ("this invocation never quits a browser it did not
  launch") and the read paragraph ("run `blepsis quit` only for the browser
  this invocation launched"). Matches.
- Launch count: "runs exactly once" + refusal-halt means no second launch on
  either profile. Matches.

### Criterion 2 — connector launch claims (`browser-automation.md`)

Every statement about when blepsis starts a browser, checked against
`cdp-core.mjs` 324776f:

- Launch row (`:39`): `[--headed]` args, headless default / windowed
  `--headed`, `browser_already_running` refusal — matches `launch`
  dispatch (`3282-3300`, `headless: args[0] !== '--headed'`) and
  `launchBrowser` refusal (`760-764`). Correct.
- Typical flow comment (`:93-94`): "any control command would otherwise
  start the dedicated browser headless" — matches `getWsUrl` (`524-528`,
  pin check then `launchImpl()`, headless by `headless` default in
  `launchBrowser:738`). `list_tabs`, `open_tab`, and every `NEEDS_TARGET`
  op reach `getWsUrl` (`3254`, `3321`, `3439`→daemon→`2547`). Correct.
- Drive-a-live-tab (`:196-198`): `operation: launch --headed` first, with
  the implicit-headless rule named. Correct.
- Notes (`:234`): control commands that connect launch headless; `quit`
  (`3266-3277`, `quitBrowser` never calls `getWsUrl`), `stop` (`3422`,
  `stopDaemons` reads `pages.json` only), `version`, `--self-check`
  (`3242-3252`, prints JSON, returns), and render commands (separate
  isolated Chrome via render.mjs) start none. Correct per source.
- No line claims blepsis never auto-spawns: the old `:223` claim is gone;
  the only `auto-spawn`/`spawn` hits are "spawned command" (transport) and
  the Prerequisites "run `blepsis launch` once" (a real launch op, not an
  auto-spawn denial). Verified: `ChromeNotFoundError` has no throw site
  anywhere in `scripts/`; `invalid_port_file` is undefined. The corrected
  rows name `browser_already_running` (`760-764`),
  `incompatible_override` (`470-584`), `port_unreachable` (`437-446`),
  `invalid_version_response` (`455-566`), all thrown. Correct.

### Criterion 3 — connector ops table agreement

`check reviewA-c3: 0` — `bun test --isolate
./.claude/hooks/tests/pack-registry.test.ts`, 56 pass on reviewed head
(log `implementation/check-reviewA-c3-1795032985418-2304060.log`). The ops
table has no `quit` row (grep: 0 hits inside `## Canonical Operations`);
published ops match `CANONICAL_BROWSER_OPS`. The implement pass also ran
`check c3-connector-agreement: 0` and `check browser-default-chain: 0` on
`a6cb52fea`, plus `akrogon verify` green.

## Findings

No Fixes.

Nits (non-blocking, recorded for the record):

- N1 `Drive-a-live-tab` writes `operation: launch --headed` with the flag
  inside the operation field where sibling invocations use a bare canonical
  op name and carry args in a separate field. No consumer parses this field
  (grep of hook registries shows none), so it teaches the right CLI and
  reads cleanly; the inconsistency is stylistic. Deferred: no realistic
  harm today; a parser ever consuming `- operation:` would promote it.
- N2 `search-providers.md` step 4 keeps WebSearch after the launch, so an
  occupied profile halts before WebSearch (good), while the doc still
  narrates reads "for the whole batch" against the one browser — consistent
  with the pre-existing contract, not a defect.
- N3 Prerequisites still says "A Chrome-family browser running with remote
  debugging enabled" as a requirement although control commands auto-launch
  — pre-existing conservatism, unchanged by this diff, no criterion hit.

## Checks / evidence

- `check reviewA-c3: 0` (cited log above).
- `git diff origin/main..HEAD` read in full; both files read whole at head.
- blepsis source read at `324776f`: `getWsUrl` 464-528, `launchBrowser`
  734-826, `findRunningBrowser` 628-667, `quitBrowser` 860-910,
  `stopDaemons` 3012-3050, dispatch 3240-3440, `NEEDS_TARGET` 3167-3174,
  `blepsis.mjs` `COMMAND_MAP`/`main`/`runSelfCheck`, `launch.test.mjs`
  133-203.
- Report's recorded proofs rerun-consistent; no proof-command corrections
  needed; no test files in the diff (no `Test-Change:` trailer owed).
- No AREA.md in the diff. No lesson line claimed or removed.
- Grants: none; no paid/live operation launched this pass; `akrogon status`
  shows no `Missing:` env.

## Verdict

`ready`
