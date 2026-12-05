# Map, slot A: parked-needs

Written 2026-12-03, before reading map-B.md or map-C.md. Framework main HEAD is 7277b65be1. Sources: three Explore reads (#795, #848/#858, #855/#856) that I spot-checked at the cited lines, the Buffalo stash diff, and the earlier charts' CHART.md and slots/leaves.

## Main finding

Four of the eight reports already have drafted leaves in earlier charts. Those drafts were waiting only on an operator need that this session's answers now supply:
- truthful-gates/CHART.md:67: "wait: N3 pending (operator verification of the Buffalo walk's results) — next: on the operator's words, hand off csp-embed-notes, parity-mockup-scope, tailwind-v4-guide from slots/leaves/". N6 ("they seem to be good, but you can always check if they need to be improved") supplies N3.
- analytics-port/CHART.md:55: "wait: N1 pending (three GOOGLE_OAUTH_* keys and the grant for buffalo-live-readback) … drafts in slots/leaves/buffalo-live-readback/ and slots/leaves/analytics-live-readback.ISSUE.md". N5 ("they're already there. I approve the buffalo-live-readback") supplies N1.

So charts 1 and 4 resume their earlier charts: re-audit each draft against HEAD, then hand it off. No fresh charting. That is the 2a/S2a reading: the earlier design is the base, and it changes only where main moved under it.

## Per report

### #809 variant parity (truthful-gates draft parity-mockup-scope)
- Main: not fixed. verify-variant-parity.ts on main has the same blob as the stash base (`git rev-parse stash@{0}^:<path>` equals `HEAD:<path>`). The stash's 107-line script diff therefore applies cleanly.
- Docs differ from the stash base on main: contracts.md, component-construction.md, post-build-gate.md, plus the fixture folders except fail-layout-box. Those hunks are ported by hand.
- Item 8 (a client-review footer change leaves `_variant-code/` stale) is not in the stash. The truthful-gates destination says parity "names the `_variant-code/` owner", so the draft may already hold it. The re-audit checks this.
- Pitfall: the six new fixtures come from a client walk. Removed by: the re-audit greps them for Buffalo names, phone numbers and copy (6a/5a limit 3). Any client text is replaced with synthetic text before handoff.

### #810 CSP font and embed (truthful-gates draft csp-embed-notes)
- Font half: landed in a0b0d4ef78. `_shared/libraries/csp/discovery.ts` `discoverFontDeliveryNotes`. Its header says "csp-embed-notes adds embed-note discovery to this module after N3".
- Embed half: open on main. write-policy.ts still takes `--embed`, and setup.md:88 and build-verify.md:160-165 still disagree.
- The stash's `findEmbedNotes` lives in write-policy.ts. On main its home is discovery.ts (one home, both callers read it). The stash's write-policy hunks will not apply as written, because main dropped `--font-delivery`. The leaf ports the behaviour, not the bytes.
- Watchpoint: Buffalo commit 96fc42a5b changes write-policy.ts:311 to allow `data:` sources. That is a different defect with no report, so it is off route unless the re-audit finds it in #810's text.

### #811 Tailwind v4 role classes (truthful-gates draft tailwind-v4-guide)
- Main: not fixed. tailwind-integration.md:9,73,123,124 still uses `@layer utilities`.
- The Buffalo fix 0c0770e0a touches only site files (app.css:181-186 `@utility text-role-*`, plus three components). The leaf changes the guide plus any kit template that emits role classes. The re-audit greps the kit for emitters.

### #795 analytics API port (analytics-port drafts)
- The port landed: 5fe7237ca2 (copy) and f699ac723f (deletions), on 2026-11-22. Only the `Done when:` live apply remains: "a live apply on a real container publishes and reads back clean". Seed-795's Findings (taken R2) say a rerun on Buffalo's container publishes nothing.
- Pitfall P795-1: apply-gtm-api.ts:532 calls `ensureKeyEvents` before the plan on every run, including readback-only. It POSTs any missing GA4 key event (:359-364). That conflicts with the draft's guard run ("throws on any POST"). It is also a live write that 5a's limit 1 does not name.
  - Options: (a) read the key events first with a GET, and treat a missing key event as a needs row, like a publish; (b) count a key-event POST as part of the approved readback.
  - I pick (a). It keeps 5a exact and needs no code change: the guard client already refuses the POST, so the guard run itself is the check.
- Pitfall P795-2: the CLI run has no write guard and publishes if the plan is not readback-only. Removed by: order the guard run first, so the CLI run happens only after the guard run proved `readback-only`, `matched: true`. A different result stops and becomes a needs row (5a).
- Watchpoint N5: key presence in the framework `.env` is checked by name only, at the presence check (CHART.md:54 last saw all three missing).

### #848 fork skipped its log, and #858 invented wait loop (walk-stop-truth, off route)
- Main: SubagentStop never blocks (`subagentstop-skill.ts:18` "Always exits 0"). A missing log is recorded as a blocked `NO_LOG` completion (skill-completion.ts:331-352). The "killed run" wording is gone, except for dead-session closes (hook-state-tracking.ts:1688).
- walk-stop-truth/CHART.md:29 cut the stop refusal at handoff because the host probe was denied. N8 now allows named-tool nested launches (`run-check … claude -p "<prompt>" --model claude-haiku-5-5 --allowedTools Skill`, proven 2026-12-03).
- #858: dev-render-satellite run.md:36 is the bare `run-sites.ts --network` command. No script owns the wait, so the worker chooses one. Under 4a the fix is that the script owns the wait (it blocks to completion or prints a resumable status).
- Fork W1, for #848: refuse at SubagentStop before `recordAgentStop` (the earlier design, probe first), or keep the recorded NO_LOG block and close #848 as fixed by another design.
  - I pick the probe first. One bounded nested run (Haiku, named tools) answers whether a SubagentStop block makes the fork write its log. If the block works, the leaf is the refusal. If the probe shows no effect, #848 closes on the NO_LOG record with the probe as evidence.
- Fork W2, for #858: script-owned wait in run-sites.ts, or a generic rule in the fork contract. I pick the script. The free choice exists only at this step.

### #856 research read sibling client folders (satellite-state-truth)
- Main: the file-tool route is closed. pretool-read.ts:156-190 `scopeAllows` landed in b361cb7adb and 7751577f72. The Bash route is open, and Bash isolation was off route (satellite-state-truth/CHART.md:23).
- Fork R1 (the ownerless map left it at "close (A, C) vs leaf (B)"):
  - (a) Close #856 on the read scope.
  - (b) Leaf: build-pools freezes only observations whose source matches the session's own captures (`captures/<sha256(url)>.json`). That removes the reason a copied entry harms, whatever tool copied it.
  - (c) A Bash path guard.
- I pick (b). It is 4a's "remove the free choice at the step the framework owns". (c) is a guard stacked on a host setting, and (a) leaves a copied fact able to freeze.
- Check first: build-pools.ts:831-832 checks only an https `source_url` and `observed_at`. The leaf's red test is a pool observation with no matching capture that freezes today.
- N9 lets the chart read sibling folders to confirm the copied entries. Fixtures stay synthetic.

### #855 http and www redirects (satellite-live-edge, off route)
- Main: nothing exists. No `always_use_https`, no www route, and url-smoke never requests http or www (validation/url-smoke/index.ts:80-97).
- The design is recorded in satellite-live-edge/forks/edge-redirects.md: a `_redirects` static-assets Worker on www, plus `always_use_https` at first deploy, plus a two-request edge check. It was cut for having no write grant and no recorded deploy.
- N7 declined test deploys, and 5a forbids any Cloudflare change.
- Fork E1:
  - (a) Ship only the check. url-smoke or liveness requests `http://apex` and `https://www.apex` and fails on no 301 to the https apex. It runs on the next real deploy at no extra cost, so the defect shows by name.
  - (b) Ship the full design, proven on a fake API and `wrangler dev`.
  - (c) Keep #855 off route.
- I pick (a), with (b)'s Worker and settings code still held. A fake-API-proven zone write that no deploy has run is code stacked on an unproven call. C dissented on shipping fake-proven Cloudflare code. The check turns the next deploy into the proof, and its red result is the trigger for (b).

## External operations each leaf names
- analytics-live-readback: GET calls against the Tag Manager and GA4 Admin APIs on GTM-WM22RG2N and property 423666683, plus the guard run, under the approved grant. Charting proof: the presence check plus a dry run of the guard client on a recorded fixture.
- #848 probe: one nested `claude -p` Haiku run with named tools, paid under the standing grant. Charting proof: the run itself.
- #855 check: none at charting. On a real deploy it makes two unauthenticated GETs.
- All others: local only.

## Split and order
This keeps 7a's five charts. Each one resumes the earlier chart folder named here, with a resume mode entry, instead of opening a new folder, because the drafts and fork history live there:
1. truthful-gates: re-audit and hand off parity-mockup-scope, csp-embed-notes and tailwind-v4-guide.
2. satellite-state-truth: fork R1, then the build-pools provenance leaf.
3. walk-stop-truth: the probe, then forks W1 and W2.
4. analytics-port: re-audit the two drafts against P795-1 and P795-2, presence check, then hand off.
5. satellite-live-edge: fork E1, then the edge check leaf.

Charts 1 and 4 are cheap, so under "a ready handoff goes before new research" they could go first. I keep 7a's order because chart 4 holds the one live call, and it is safer at the end of the session, with the other leaves landed.

## Low confidence
- Item 8 coverage in parity-mockup-scope is not read yet.
- The #856 copied-entry mechanism (Bash cat versus WebSearch reuse) is unconfirmed (INTAKE.md:12).
