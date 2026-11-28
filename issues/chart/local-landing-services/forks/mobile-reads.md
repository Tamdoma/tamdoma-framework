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

## Taken

Not taken. The chart waits on late row N2 (signposts `## Needs`): the attach to the operator's Chrome is the decision's means and cannot be proven without the operator allowing debugging once. A cannot cut a locked done-test (autopilot.md), so the chart parks rather than cutting item 1.
