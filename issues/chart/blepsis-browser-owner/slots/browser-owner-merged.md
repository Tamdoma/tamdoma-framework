# Merged notes: browser-owner

Sources: browser-owner-B.md, browser-owner-C.md, A's own reading 2026-12-02 (blepsis HEAD 75f1c16, framework HEAD 538f99ce31).

## Loops

- L1 leak (B,C): control commands start a headless browser when none answers (`cdp-core.mjs:553`), `open_tab` adds windows (`:3392`), nothing closes a tab (`Target.closeTarget` only in `render.mjs:430`), daemons exit on idle but leave tab and browser (`:2674-2705`).
- L2 global balance (A,B,C): the only release is `quit`, which closes every session's pages (`:908-959`), so `search-providers.md` step 5 forbids it to non-launchers and the classifier denied it in #959. The operator is the only balancing actor.
- L3 ownership at the wrong level (B,C): every non-launch command already shares the browser (`getWsUrl`, `:518-552`). Only `launch` claims the whole browser and refuses (`:799-811`). In #959 the holder was headed, the mode the caller needed.

## Q1

- 1c share, own the tab (A,B,C). Cuts L3. All three #959 halts run, including the one where the other session was really busy.
  - Needs a tab-close command (B,C): `close_tab <target>` stops that target's daemon and runs `Target.closeTarget`.
  - Needs framework text change in `search-providers.md` step 5, the batch-tab paragraph and the read-end paragraph, plus `browser-automation.md` (B,C): use the returned target, finish with `close_tab`, never `quit`.
  - Where the new behavior lives. A: on a new `open_tab --headed`, leaving `launch` unchanged. B,C: on `launch` (same mode returns a target instead of refusing). A's reason: blepsis is used from its local checkout (`readlink -f $(command -v blepsis)` → `/home/ivan/Work/infra/blepsis/blepsis`), so a blepsis landing is live at once, and no cross-repo `blocked-by` exists. If `launch` starts sharing, the current framework text sees success, picks "the first `about:blank`" (maybe another session's) and ends with `blepsis quit` "for the browser this invocation launched", closing other sessions' pages until the framework leaf lands. With `open_tab --headed`, old text plus new blepsis behaves exactly as today. Cost: `launch` keeps its refusal for whole-browser callers (operator logins).
  - Fresh browser: when none runs, `open_tab --headed` launches headed and hands back the launch's own window as the caller's target, so no stray `about:blank` (C P5).
- 1a report only, rejected (A,B,C): leaves L2, needs a new activity write per command, and a daemon is per tab, not per session.
- 1b reclaim when no daemon, rejected (A,B,C): no daemon is not idle. An operator typing a login, a tab between `open_tab` and its first target command, and a session that launched in step 5 and is still in its WebSearch steps 6-7 (B) all have zero daemons. A had proposed 1b with a browser-age bound and withdraws it: the headed operator-login case has no age signal.
- 1d per-session browsers, rejected (A,B,C): Maps needs the dedicated profile's cookie choice (`search-providers.md` read-end paragraph). Isolation already exists via `BLEPSIS_RUNTIME_DIR` + `CDP_PROFILE_DIR` for callers that do not need logins (`page-measure.mjs:920,1037`).

## Q2

- 2a plus lazy release at the headed request (C, A). Nothing closes on a timer. A headed request that finds a headless browser with no live daemon runs the existing `quitBrowser` and launches headed. With a live daemon it refuses and names the live daemon targets. One process, one decision, at the only moment the idle headless browser costs anything. Never touches a headed browser.
  - Cost (C): a headless tab with no live daemon is lost when a headed request arrives (session paused past 20 minutes, or the gap between `open_tab` and its first target command). That session gets `target_not_found` and reopens.
- 2c close a headless browser when its last daemon idles out (B). Cuts the implicit-launch leak on its own.
  - Against (C, and B's own pitfalls 1-2): a browser started by `list_tabs` or `open_tab` never has a daemon, so the trigger never fires; "last daemon" is a check across detached processes where two exiting together each see the other; `stop` exits a daemon without the idle timer; a fix needs a browser-level timer, a new actor.
- 2b close every browser on last-daemon idle, rejected (A,B,C): closes an operator's headed window mid-login.

## Evidence

- `cdp-core.mjs:799-811` refusal `{mode, pages, port}` for any running browser (A,B,C).
- `cdp-core.mjs:2936` owner record `{adapter_path, pid, started_at}`, no activity time (B,C).
- `cdp-core.mjs:3320-3331`, `:3384-3486` `list` and `open` start no daemon (B,C).
- `cdp-core.mjs:3078-3127` `stopDaemons` reads targets from `pages.json`, which can be stale (B,C).
- `tests/integration/hidden-tabs.test.mjs:67-126` several `newWindow, background` targets draw and scroll at once, hidden browser (B).
- Framework `3a3457e744` (2026-11-29) moved Maps reads into the launch tab because headed `open_tab` per provider stole focus (#934) (B). Under 1c one window opens per session, not per provider.
- `0b9849fc73` (2026-11-09) introduced the headed Maps read. No recorded reason that Maps needs headed rather than a non-headless user agent (A, answering C's QC1).

## Pitfalls and what removes each

- Old caller quits a shared browser (A,B,C): removed by keeping `launch` unchanged (A) and by the framework leaf replacing `quit` with `close_tab`.
- Stale owner or socket files read as live (B,C): liveness is a socket connect over `browser-core-*.sock` in the runtime dir, not `pages.json` and not the owner file alone.
- Mode `unknown` (B,C): treated as a mismatch that refuses, never as headless.
- Two sessions start a browser at the same moment (B): Chrome allows one process per profile. Open for the plan: the loser of the race shares the winner's browser instead of failing.
- Focus on a second headed window (B,C, unverified): `background: true` kept; one window per session.
- Shared `pages.json` prefixes go ambiguous (C): callers use the full target ID that `open_tab` prints.
- Two Maps sessions share one profile and IP, captcha may come sooner (C, unverified): the read already halts on captcha.

## Open questions, recorded only

- QC1 / A: could the Maps read run headless with a normal user agent? It would remove the mode conflict. It needs live Google reads to prove and belongs to the framework's Maps design, not #959.
- B Q5.1: should `list_tabs` stop starting a browser? Under the lazy release an implicit headless browser no longer blocks a headed request, so #959 does not need it.
- B Q5.2: non-login checks (the CosMedic and Korvat sessions) should use isolated runtime dirs. Their skills are unknown; recorded for the operator.

## Where slots differ

- D1 1c on `open_tab --headed` (A) vs on `launch` (B,C).
- D2 Q2 lazy release at the headed request (A,C) vs 2c headless self-close (B).
