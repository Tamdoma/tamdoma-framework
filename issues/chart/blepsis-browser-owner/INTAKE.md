# Intake: blepsis-browser-owner

## Scope

Destination Tamdoma/blepsis: a browser_already_running refusal tells a dead or idle holder from a busy one, so arch-discover-providers is not stuck behind finished sessions (#959).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#959
- Operator: 2026-12-02 door session message 2 (verbatim in issue-loops/INTAKE.md and below)

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Source: Tamdoma/tamdoma-framework#959

# Shared blepsis browser stays open after its sessions finish, and the browser_already_running refusal names no owner, so arch-discover-providers halts with no way to tell idle from busy

Source: Tamdoma/tamdoma-framework#959
URL: https://github.com/Tamdoma/tamdoma-framework/issues/959

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

A satellite-network-v2 run (network `360wellness-houma-la-2026-12`, phase `network-research`, skill `arch-discover-providers`) halted three times on 2026-12-01 with the same error:

```
HALT: PROVIDER_MAPS_READ_FAILED: blepsis launch --headed refused browser_already_running (mode: headed, open pages: 5, port 38321). The dedicated blepsis profile is held by another session.
```

- The first halt happened while another agent session had the shared blepsis browser on a Google Maps tab for a Jacksonville, FL business (2 pages open).
- That session ended. The same browser then held tabs from two other sessions: a CosMedic LaserMD review site on workers.dev, and Korvat pages on two local dev servers and on workers.dev (5 pages open).
- The operator confirmed both of those sessions were finished. The browser stayed open with their tabs.
- A watcher polled `blepsis list_tabs` every 60 s for 3 hours and never saw the browser close. At the timeout, the tab set had been unchanged for 81 minutes.
- Two more reruns halted the same way. Following `search-providers.md` step 5, the skill ran no list, read or quit after the refusal.
- An agent's `blepsis quit` was denied by the auto-mode permission classifier, so only the operator can free the browser.

The parallel sessions can't see each other. Nothing tells a waiting session whether the browser's holder is still working or finished long ago.

## Location

- blepsis `launch` (`scripts/cdp-core.mjs` in Tamdoma/blepsis, around line 748-763).
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` step 5 (headed Maps read).
- Evidence log: `.spec/workspaces/seo/logs/architecture/arch-discover-providers/2026-12-01-network-research-360wellness-houma-la-2026-12.md` (Halt and Rerun sections).

## Reproduction

1. Session A runs any blepsis-using work, for example a Maps read or a rendered-site check, and ends without `blepsis quit`.
2. Session B runs `arch-discover-providers` for a network with a `review_or_comparison` site, so provider Maps reads are needed.
3. B's `blepsis launch --headed` is refused with `browser_already_running`, and B halts `PROVIDER_MAPS_READ_FAILED`.

Frequency: 3 of 3 runs on 2026-12-01 while other sessions' tabs were open.

## Expected behavior

Not provided as a specific design. The reporter expects parallel agent sessions not to block each other indefinitely on the one shared browser without knowing whether the holder is still active.

## Urgency

Medium. The network sat blocked for more than 3 hours across three halted runs. Each run costs about 85-90K subagent tokens. The workaround is for the operator to check `blepsis list_tabs`, confirm the holders are done, run `blepsis quit` and rerun the handoff.

## Suspected cause

Main condition: blepsis keeps one dedicated-profile browser per machine. `launch` takes no arguments except `--headed`, so a session can't start its own browser. The refusal in `cdp-core.mjs` (`findRunningBrowser` then `BrowserCoreError` with context `{ mode, pages, port }`) carries no owner session, pid or last-activity time.

Contributing conditions:
- Sessions that finish leave the browser running, and later sessions reuse the same browser by opening tabs.
- `search-providers.md` step 5 correctly forbids quitting a browser the invocation did not launch. With no owner signal, a waiting skill can't tell an abandoned browser from a busy one, so every case escalates to the operator.

Whose view: agent and reporter. The reporter's framing: multiple blepsis users aren't aware of each other's progress and cause delays.

Files read: `scripts/cdp-core.mjs` (launch refusal, in the local checkout at `/home/rudi/src/blepsis`, origin Tamdoma/blepsis, not this repo), `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, the run log named above. `scripts/migrate.mjs` reads `browser-core-*.owner.json` owner records with a pid, but `launch` was not seen to use any owner record.

Not inspected: whether the sessions that opened the CosMedic and Korvat tabs launched the browser or attached to an already-running one, and whether their skills' contracts require a quit at the end.

Related reports:
- Tamdoma/tamdoma-framework#689 (closed): same halt code, but a different mechanism. There, a pre-launch `list_tabs` started a headless browser in the same session.
- Tamdoma/tamdoma-framework#934 (closed): headed blepsis windows taking focus. It concerns the same headed Maps read, but a different defect.

Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 (limit 20), "browser_already_running" (limit 10), "blepsis browser held" (limit 10), "blepsis quit idle" (limit 10).

## Source: operator 2026-12-02 door messages during the browser-owner probes

test in the backgroun

this is annoying

## Agent findings

A's reading of the operator messages above (sent while headed probe windows opened on the operator's screen): no probe or test in this session opens a visible window; probes run headless. Scope: every chart of this session, and every leaf test this chart writes.

Shared opening map: issues/chart/issue-loops/slots/map-merged.md and the slot rebuttals beside it; dispositions in issues/chart/issue-loops/CHART.md `## Map`.

## Source: operator, door message 2026-12-05 (semi-autopilot)

"when this is done, let's continue charting everything that I owe you from yesterday and before. This time semi-autopilot mode, I only want to focus on singposts, but make them detailed and precise, so I contribute to the pathway of all forks." and, after the handed list was shown, "ok, conitnue"
