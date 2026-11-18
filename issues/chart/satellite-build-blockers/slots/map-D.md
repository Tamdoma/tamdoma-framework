# Map D: satellite-build-blockers

Slot D, 2026-11-18, framework HEAD fbc38bcc00, blepsis HEAD 324776f. Paths are relative to the framework repo unless they start with `blepsis:`. Scratch files: /tmp/satellite-build-blockers-d/.

## 1. Reproduction at head

- F1 #686 exists at HEAD. Shown by scratch test `/tmp/satellite-build-blockers-d/repro686.test.ts` (`AFF=site-2 MODE=B bun test --isolate ./repro686.test.ts`), which calls the real `previewSiteDraws` on the pilot-trials fixture with site-3 changed to `review_or_comparison` and the topn/comparison pool tripled.
  - Cycle-free draw, site-2: `leak-detection-services-b, leak-detection-services, tank-water-heater-sizing, meter-check-vs-moisture-mapping, meter-check-vs-moisture-mapping-b`.
  - Update draw, site-2 affected, later peer site-3 holds 7 records of the same kinds: `leak-detection-services-b, drain-specialists, leak-detection-services, camera-inspection-vs-dye-test, acoustic-vs-infrared-leak-detection`. Same persona cell in both draws.
  - Control: `AFF=site-3` (last same-type site) redraws its recorded picks exactly.
- F2 #686 scope is narrower than the report says. The repro runs with no ownership record. On a live network `network-plan.ts:1198-1199` passes `pools/topic-ownership.json` when it exists, the generator then keeps only owned records (`generate-sitemap.ts:596`), and one id cannot have two owners (`topic-ownership.ts:103`). So record picks shift only on live networks planned before commit 4c80198511 (no ownership file). Inspection only, medium confidence.
- F3 The client network was not checked. `/home/ivan/Work/personal/MDConsultingNY/New Beauty Company Aesthetics Academy` holds no `00-network` folder (`find /home/ivan/Work -maxdepth 9 -name 00-network` finds only a Stopsol fixture).
- F4 #689 exists at HEAD, in blepsis by design. `blepsis:scripts/cdp-core.mjs:3254-3256` (`list`) calls `getWsUrl()`. `getWsUrl` launches when no pinned browser answers (`cdp-core.mjs:496-527`), and `launchBrowser` defaults to headless (`cdp-core.mjs:737`). A later `launch --headed` is refused `browser_already_running` (`cdp-core.mjs:749-763`). Not run, to avoid starting a browser. The blepsis design names it: `blepsis:issues/closed/hidden-tabs/headless-default/design.md:26` "`getWsUrl` (which auto-launches)".
- F5 #695 exists at HEAD for the request shape. `audit-core.ts:1143-1146` and `probe-source.ts:25` pass no headers. `bun /tmp/satellite-build-blockers-d/srv695.ts <probe-source.ts>` against a loopback server that answers 500 unless Accept holds `text/html`: probe-source printed `http_status: 500`, headers received were `accept: */*`, `user-agent: Bun/1.4.4`, and the same URL returned 200 with an HTML Accept. `dilutor-probe-identity.test.ts` passes 2 of 2 at HEAD, so both probes send that set.
- F6 #695 on the real host was not reproduced. The intake names no URL. The report also says the same URL passed for two other sites in the same run with the same headers (INTAKE.md, #695 Observation), so the Accept header may not be the only cause. Low confidence on the real host.
- F7 No report is already fixed at HEAD.

## 2. Mechanism

- M1 #686. Update mode seeds `excludedRecordIds` from every peer before any affected site draws (`site-draws.ts:863-866`) and passes it to the generator (`site-draws.ts:1138`). The generator removes excluded records before the draw (`generate-sitemap.ts:593-600`). `jointSelection` shuffles the whole pool (`generate-sitemap.ts:443-444`, `drawWithoutReplacement` at `:265-272`), so pool size changes both the picks and the number of random values consumed. At plan time the same site saw only records of sites drawn before it (`site-draws.ts:1199-1202` adds per site in config order). `checkDrift` then halts correctly (`network-plan.ts:348-357`, called at `:1669`).
- M2 All-peers exclusion is a recorded decision, not a slip: `issues/closed/topical-page-planning/page-records/implementation/brief-6f.md:5` "peer record exclusion must cover ALL peers regardless of config order". It is right for a fresh site and wrong for a site that already holds a recorded sitemap.
- M3 QA has the same shape. Question, topic and geo-scope sets are seeded from all peers (`site-draws.ts:867-874`) and filtered before the draw (`generate-sitemap.ts:570-592`). Geo scopes have no ownership filter (`generate-sitemap.ts:590-592`), so `geo_cluster` picks can shift even with an ownership record. `issues/chart/recorded-plan-fit/CHART.md:25` already records that such replans "can halt on pool size; no report". Inspection only.
- M4 #689. Three texts disagree about the first op. The connector's typical flow starts with `blepsis list_tabs` (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`, `### Typical flow`) and never says a control op starts a hidden browser. `search-providers.md:16` requires `blepsis launch --headed` but not as the first op. The blepsis error says "Run blepsis quit to close it first" (`cdp-core.mjs:761`) while `search-providers.md:16` says "Never quit a browser this invocation did not launch" (decided in `issues/closed/fork-tool-boundary/providers-maps-read/plan.md:98`). A worker that follows the connector cannot recover inside the run.
- M5 #695. The probe sends one request shape and maps a persistent 5xx to `dead` (`audit-core.ts:1168-1179`). #313 removed the fake user agent and rejected a fuller browser header set (`issues/chart/dilutor-liveness/forks/liveness-agreement.md:48`). Accept was never discussed. It appears once, as an observation (`liveness-agreement.md:34`).
- M6 The three reports do not share one code mechanism. They share one pattern: a halt verdict computed from state the step does not own (peer sitemaps, a remote server's header rule, the browser's global mode), with a halt as the only exit.

## 3. Systems

- S1 Redraw of recorded state (reinforcing). Stock: deployed sitemaps. Each update cycle derives them again from seed, pools and peers, and `checkDrift` halts on any difference. Every generator input that depends on peers then breaks live networks, and each break was patched with one more carry: kept personas (`site-draws.ts:669-723`), recorded contact pair (`:951-958`), `retained_url_slugs` (`:1154-1161`), snapshot titles (`:1185-1197`), idea replay (`:505-516`). `learnings/LESSONS.md:46`, `:231` and `:239` are three lessons about the same guard. Record picks and QA picks are the next two carries. A redraw of a deployed site can only return the recorded pages or halt, so it adds no information. Removing the redraw for recorded sites ends the loop and lets the carries be deleted.
- S2 One probe shape as a verdict (under-correcting balance). The only correction is one retry (`audit-core.ts:1186-1192`), which fixes timing, not request shape. Each citing site probes the same URL again in the pre-pass and in the audit (`render-sites.ts:753-768`), so one inconsistent server gets many chances to halt a build. A probe-once cache was put off route (`issues/chart/dilutor-liveness/CHART.md:25`). The remedy for a false `dead` is a permanent network-wide withdrawal (`check-dilutor-liveness.md`, Halt Conditions), and nothing flows out of the withdrawn stock (seed #706).
- S3 Op order over shared global state. Browser mode is set by the first blepsis op of any process on the host and cannot be changed without `quit`. The framework expresses the headed need as prose order. A miss costs a whole run (80K to 200K tokens, INTAKE.md #689 Urgency) and an operator action. No loop returns the browser to the needed mode.
- S4 Fixture blind spot. The pilot-trials network has one site per type (`partner_business`, `review_or_comparison`, `info_or_blog`, `local_qa`), so no existing test can see two sites competing for one pool. #686 passed merge verify for that reason.

## 4. Forks

- D1 #686, how a recorded site gets its pages in update mode.
  - O1 Seed exclusions from earlier peers only. Contradicts M2, breaks for a site added by a later plan run (it excluded all existing peers when planned), keeps S1.
  - O2 Add two more carries (recorded record ids and QA picks, like `retained_url_slugs`). Works for the reports. Keeps S1 and leaves the pool-size random shift (M1) for the next draw added after `jointSelection`.
  - O3 (pick) An affected site with a recorded sitemap does not call `generateSitemap`. Its recorded sitemap is the draw result and seeds the exclusion sets like a peer. Only sites with no recorded sitemap draw, under the all-peers exclusion. The slug-retention and title carries become deletable. Could break: the fit binding hashes drawn titles (`site-draws.ts:1185-1188`), and the recorded source can be the artifact copy when no snapshot exists (`site-draws.ts:897-903`). The leaf design must name what still catches a pool or config change after deploy. `checkDrift` stays for the files the plan writes (persona, link plan, dilutors). If the design finds a consumer that needs the fresh draw, fall back to O2.
- D2 #686 proof (4a). Passing case: two same-type sites, the earlier one affected, update draw equals recorded pages (the scratch fixture shows the shape). Failing case: a staged change to a recorded page still halts `PLAN_DRIFT`. Add one `local_qa` pair for M3.
- D3 #695 request shape.
  - O1 Add `Accept: text/html,application/xhtml+xml,*/*;q=0.8` as a literal in both probes. Two hand copies kept equal by a test.
  - O2 (pick) One exported request-header constant in one module, imported by `audit-core.ts` and `probe-source.ts`. The equality assertion in `dilutor-probe-identity.test.ts` stays as the loopback proof, its "runtime default" wording goes, and one case is added: a server that answers 500 to `*/*` is live. An always-500 server stays dead. No browser user agent, so #313's decision holds.
  - O3 Map 5xx to `unverified`. Rejected: it changes what blocks and belongs with #706.
- D4 #689 owner and fix.
  - O1 (pick) Framework leaf, text only. `search-providers.md` says `blepsis launch --headed` is the first blepsis op of the invocation and that any earlier op starts a hidden browser. The connector doc says the same once, and its typical flow stops teaching `list_tabs` as a safe first step for steps that need a mode. Could invite: prose can be skipped again. Evidence that it works is 1 of 1 run (INTAKE.md #689).
  - O2 Blepsis: `list` stops auto-launching. Breaks callers that rely on list-first to start a browser, which the connector flow teaches today.
  - O3 Blepsis: `launch --headed` replaces an idle hidden browser. Idleness cannot be proven, and another step may hold its tabs.
  - O4 Framework script that owns launch, reads and quit. New code for one step.
  - The never-quit rule stays (M4).
- D5 Leaf split (7a), all three in the framework repo: L1 `recorded-site-carry` (#686 with M3), L2 `probe-request-shape` (#695), L3 `headed-launch-first` (#689). No shared files between leaves. Blepsis gets a seed, not a leaf (X2).
- D6 No new check in any leaf (3a). L1 deletes replay code, L2 edits one request, L3 edits text.

## 5. Pitfalls

- P1 Fixing #686 with the earlier-peers rule lets a fresh affected site pick a later peer's record. Removed by O3, which keeps all-peers exclusion for fresh sites.
- P2 A #686 test on the existing fixture passes without the fix (S4). Removed by the two-same-type-sites fixture in D2.
- P3 Claiming #686 covers all live networks. F2 limits record picks to networks without an ownership file. The leaf should prove both regimes or state the limit.
- P4 Claiming the client's build is cured by the Accept header (F6). The leaf proves the property on a loopback server. A live probe of the client URL needs the URL and no grant beyond a read.
- P5 Adding the Accept header to one probe turns the identity test red. Removed by the shared constant in D3 O2.
- P6 Turning L3 into a hook or lint on op order. That adds a check with no evidence it can read (3a). Keep it as text.
- P7 Validating L1 by rerunning `network-plan.ts --preview` on the client network. That needs an operator grant row and the artifacts are not on this host (F3).
- P8 O3 for D1 changes preview output for live networks. The plan and the preview share `previewSiteDraws` (`network-plan.ts:1202`), so one change covers both and no second copy exists.

## 6. Outside the intake

- X1 Seed #706 touches the same functions (`fetchDilutorOnce`, `dilutorOutcome`) but a different class (`challenge`, 403). Its hosts return 403 to curl with a browser user agent (`issues/seeds/706-*.md`, Observation), so L2 does not fix it. Land L2 first. #706 then changes the verdict and remedy, not the request.
- X2 Blepsis seed candidates: no status op that reads without launching, the `browser_already_running` text tells the caller to quit (`cdp-core.mjs:761`), and the pin does not record whether a launch was explicit or automatic (`cdp-core.mjs:540`).
- X3 `predeploy-dilutor-swap.ts` withdraws a URL network-wide with no undo, so any false `dead` or `challenge` costs a source for good (#706).
- X4 `generateSitemap` draws geo scopes for every page kind entry (`generate-sitemap.ts:689`), so random consumption depends on pool sizes in more places than the record draw.
- X5 The connector description still says "Attach-first CDP control to the operator's real Chrome" (`browser-automation.md:6-7`), while blepsis launches a dedicated profile (`cdp-core.mjs:744`).
- X6 #631 fixed anchor charging (`issues/closed/peer-anchor-count/anchor-peer-charge/brief.md:9`), not draws. It only made the #686 halt reachable.
