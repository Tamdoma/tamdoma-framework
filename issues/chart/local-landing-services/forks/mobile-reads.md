# Mobile reads: how the reads tab gets held iPhone 16 emulation

## Question

Q1. Decision item 1 locks the result: every Google read runs as an emulated iPhone 16 in DevTools device mode, set through the skill's helpers, and save refuses a non-mobile page (`NOT_MOBILE`). claude-in-chrome, which the reads use (orchestrator.md browser policy, arch-competition-reader agent.md), has no emulation tool. How does the helper attach to the reads tab and hold the override?

### Carries

Lock: forks/seed-936.md `## Taken` item 1. Signposts Taken 5a (read-only charting observation), 8a (build from decision text). Maps: slots/map-A.md §1, slots/map-B.md K1 and B1-B3, slots/map-C.md F1 and charting observation 1.

## Findings

- (A,B,C) Nothing on main emulates (no `Emulation.*` call outside _shared/libraries/page-measure.mjs; serp-js.ts has no width). The helper must attach over CDP to the browser claude-in-chrome drives and stay attached, since an override ends when its client detaches (B K1).
- (B) Pick: attach through the chrome://inspect remote-debugging toggle, as the chrome-cdp skill does; the main session's prep step starts the hold, not the reader. (C) Pick: HTTP discovery on a debugging port with a loud `CDP_UNAVAILABLE`; fallback via DevToolsActivePort only if needed.

## Charting proofs

All on 2026-11-28, identity: the operator's machine, A's shell (t1xr), no credentials.

1. blepsis CDP emulation hold. Command: `blepsis open_tab about:blank`; `blepsis navigate <t> 'https://www.google.com/search?q=pest+control+ansonia+ct&hl=en&gl=us'`; `blepsis emulate_device <t> '{"width":393,"height":852,"deviceScaleFactor":3,"mobile":true,"touch":true,"maxTouchPoints":5,"userAgent":"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) ... Mobile/15E148 Safari/604.1"}'`; `blepsis reload <t>`; `blepsis eval <t> '<clientWidth, UA, #rso a h3 count, #footcnt>'`. Version: blepsis 0.1.0. Result: `{"w":393,"ua":"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like ","h3":0,"foot":false,"url":"https://www.google.com/sorry/index?..."}`: the override held across a reload; Google answered its unusual-traffic page, so the run stopped there (no solve, no retry). On `about:blank` the same call failed at the UA step (`action set_user_agent failed: Uncaught`) while metrics applied (clientWidth 980). Cleanup: tab moved to https://example.com/, `blepsis stop <t>`; no google.com tab left. Limits: blepsis drives its own headless profile (`/home/ivan/.blepsis/runtime/browser-profile`, pid 596457, `--headless=new --remote-debugging-port=0`), not the operator's Chrome; proves the CDP Emulation calls and the hold, not the attach to the reads browser, not mobile SERP markup.
2. Same browser? claude-in-chrome `tabs_context_mcp` + `navigate` tab 1948257241 to `https://example.com/?probe=chart936`; `blepsis list_tabs` did not list it. Result: claude-in-chrome runs in the operator's Chrome (pid 14041), blepsis in its own profile. Cleanup: tab closed (`tabs_close_mcp`). Limits: none beyond the two pids observed.
3. Operator Chrome debugging route. `~/.config/google-chrome/DevToolsActivePort` names port 36949 (file dated 2026-11-26T09:33:28); `ss -ltnp` shows chrome pid 14041 listening on 127.0.0.1:36949; `curl http://127.0.0.1:36949/json/version` returned empty. This is the chrome://inspect toggle mode, where Chrome shows an "Allow debugging" prompt once per tab on first attach (chrome-cdp SKILL.md "Chrome shows an 'Allow debugging' modal once per tab"). Not attached: the prompt needs the operator's click. Limits: the attach, the hold across claude-in-chrome navigation and the mobile SERP selectors (`#rso a h3`, `#footcnt`, page-2 overlap) stay unobserved.

4. Operator Chrome attach and hold, 2026-12-14, identity: the operator's Chrome (pid 5622, DevToolsActivePort 36949), A's shell, operator clicked "Allow" (N4 answered "a1 allow in chrome"). Command: chrome-cdp `scripts/cdp.mjs open 'https://example.com/?probe=chart936'` (target 355B52ED); `evalraw Emulation.setDeviceMetricsOverride {393x852, dpr 3, mobile}`, `Emulation.setTouchEmulationEnabled {maxTouchPoints 5}`, `Emulation.setUserAgentOverride {iPhone OS 18_0 UA, platform iPhone}`; `nav` to `https://www.google.com/search?q=pest+control+ansonia+ct&hl=en&gl=us`; `eval` measures. Result: real results page, no unusual-traffic page; clientWidth 393, iPhone UA; `#rso a h3` = 0 and no `#footcnt` (mobile markup differs: titles are SPAN headings, organic links found as `#rso a[href^=http]` not on google hosts, 40 anchors), page 2 sits behind a `Next` DIV, not an anchor. Then an in-page navigation by the page itself (not by the CDP client) to `q=termite+inspection+ansonia+ct`: clientWidth 393, iPhone UA, pointer coarse, 19 organic links, so the override held across a navigation another client starts while the daemon stays attached. Cleanup: tab moved to https://example.com/, daemon stopped. Limits: claude-in-chrome was not connected at the time, so a navigation by claude-in-chrome itself was not observed (the in-page navigation stands in for it); footer place and page-2 overlap selectors on mobile stay for the leaf.

5. 2026-12-14 (fresh A, t4vv): `cdp.mjs open 'https://www.google.com/robots.txt#chart936-probe'` opened target F045E2E3; the first `evalraw` answered "Daemon failed to start — did you click Allow in Chrome?". Not attached. The tab was later closed in Chrome (gone at the 2026-12-14 retry); the next attempt opens a fresh tab. Planned: set the iPhone overrides, load `pest control ansonia ct` and `&start=10`, run the walk's CITY_JS scripts 1-2 (built into the scratchpad from the Yale Pest serp-js.ts), record `r`, `f`, `w` and the page-2 overlap.

## Findings (2026-12-14)

Findings: slots/merged/open-forks-notes-1.md (notes A, B; rebuttal open-forks-rebuttal-1). Evidence: the Ansonia walk's `emulate-mobile.ts`, `mobile-hold.ts` and page-script diff (Yale Pest working tree), proofs 3 and 4. Standing dissent: none.

## Taken

A's pick under full autopilot, 2026-12-14, not operator words. The reader navigates its tab to a google.com marker URL and runs `emulate-mobile.ts --marker <text>`, which starts `mobile-hold.ts` detached: it reads Chrome's `DevToolsActivePort`, opens the browser websocket, requires exactly one page target whose URL holds the marker, attaches flattened, sets iPhone 16 metrics (393x852, dpr 3, mobile), the iPhone user agent and touch, prints `ready <targetId>`, and exits on detach, socket close or a 4 h cap. The page scripts read titles from `#rso a [role=heading]`, the place from the short ` - ` line of `#sfooter` (polled up to 5 s after load), and `w: innerWidth` on script 1; save refuses `NOT_MOBILE` when `w` is missing or over 500 and drops page-2 links already on page 1 (page 2 loads by URL, `start=10`). The agent def, SKILL.md, read-google.md and the orchestrator browser paragraph name the helper as the one allowed browser-settings change and `DevToolsActivePort` as the one profile file read. Decided by the decision text (item 1 names these helpers) and proofs 3-4. Rejected: main-session prep (cannot name the reader's tab), HTTP discovery (empty in toggle mode, proof 3), blepsis or browser-automation (another profile, proofs 1-2), the chrome-cdp skill's script (not in the framework), clicking Next.

Earlier note (2026-11-28, superseded by proof 4): the chart waited on the Allow click to prove the attach.

Waits on proof 5: the page scripts on a real iPhone-emulated Google page (late row N12, notice /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.d115e9e8-0518-4a68-b3e9-572d34527844.json).
