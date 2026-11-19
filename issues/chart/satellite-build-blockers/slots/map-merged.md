# Merged map: satellite-build-blockers

Sources: map-A.md, map-B.md, map-C.md, map-D.md, map-E.md (2026-11-18, framework fbc38bcc00, blepsis 324776f). Tags name the slots whose own map says the line.

## Reproduction at head

- #686 present (A,B,C,D,E). Real-generator repros: B (`/tmp/satellite-build-blockers-b/draw.ts`, `qa.ts`), C (`runPlan --preview` halts `PLAN_DRIFT: site-2 ... leak-detection-services`), D (`previewSiteDraws` on pilot-trials with a second review site), E (unpicked exclusions move 9 of 10 article picks). Last same-type site redraws exactly (D).
- #686 QA half is real (B,C,D,E). Geo scopes move even with `topic-ownership.json` bound, because geo scopes have no ownership partition (C,D). Record picks move only on networks planned without an ownership file (D, medium confidence).
- #689 present (A,B,C,D,E). `getWsUrl` auto-launches headless (`blepsis:scripts/cdp-core.mjs:464-528`, `:737`). C ran it in an isolated runtime: `list_tabs` exit 0 and pin `mode: headless`, then `launch --headed` exit 1 `browser_already_running`, cleanup `blepsis quit` exit 0. B: with a missing binary `list_tabs` fails `browser_launch_failed`, so it tries to launch. Auto-launch is intended and tested in blepsis (A,B,D,E).
- #695 present (A,B,C,D,E). Loopback server answering 500 unless Accept holds `text/html`: both probes send `accept: */*`, `user-agent: Bun/1.4.4`; audit halts `DILUTOR_LIVENESS_FAILED dead status-500 attempts 2`; HTML Accept gets 200 (B,C,D,E). The intake names no URL, so the real host is not reproduced; it also answered 200 earlier in the same run (B,C,D,E, low confidence that Accept is the only cause).
- No report fixed at head (A,B,C,D,E).

## Mechanism

- #686: update mode seeds record and QA exclusions from all peers before any draw (`site-draws.ts:863-874`); the generator filters pools before seeded draws (`generate-sitemap.ts:585-600`), and `jointSelection` shuffles whole pools, so pool size moves picks and random consumption (A,B,C,D,E). All-peers exclusion was a recorded decision for fresh sites (`issues/closed/topical-page-planning/page-records/implementation/brief-6f.md:5`) (D). Slugs already avoid it by draw-then-replace plus `retained_url_slugs` (A,C,E).
- #689: one profile, one browser; the first op of any kind sets the mode (A,B,C,D,E). The connector doc teaches `blepsis list_tabs` as step 1 (`browser-automation.md` Typical flow) and claims "blepsis does not auto-spawn Chrome on attach" (`:223`), false at head (B,C,D,E). blepsis's own error says "Run blepsis quit" while `search-providers.md:16` forbids quitting (D).
- #695: two hand copies of one request (`audit-core.ts:1143`, `probe-source.ts:25`) held equal by `dilutor-probe-identity.test.ts`, which does not assert the Accept value (B). #313 removed a fake browser UA, not HTML content negotiation (B,D,E).
- Shared root: none in code; one shape: a verdict depends on context nobody chose or recorded (A,D,E).

## Systems

- Redraw-and-carry loop on deployed sitemaps: each peer-dependent input drifted and got its own carry (kept persona, contact pair, `retained_url_slugs`, snapshot titles); records and QA are the next two (A,C,D,E). Three lessons name the same guard (`learnings/LESSONS.md:46,231,239`) (D,E). Existing fixtures have one site per type, so no test saw two sites competing for one pool (D,E).
- Query mutates the singleton it inspects; recovery needs ownership data the pin lacks; autoMode denies `blepsis quit` (C,E).
- One probe shape mints a permanent verdict; the only remedy withdraws the source network-wide (#706) (C,D,E). Each citing site re-probes the same URL in pre-pass and audit (C,D).

## Q1 · #686: how does a deployed site get its pages in an update cycle?

- **1a** A snapshot-covered affected site does not redraw: its recorded drawn pages are the draw result, and its ids seed exclusions for later affected sites; only cycle ideas append. Sites with no recorded sitemap draw as today under all-peers exclusion (A,C,D,E; C adds config-order exclusion plus trailing-peer collision retry for uncovered sites). Cost: the two pool-mutation tests (`network-plan.test.ts:1671`, `:1687`) pin "changed pools halt PLAN_DRIFT" for deployed sitemaps and must be rewritten to the property (A,C); `record_draws` and the fit hash become recorded-derived (D,E).
- **1b** Keep the redraw, reconstruct the historical exclusion prefix for a snapshot-covered draw, keep all-peers for fresh draws (B). Keeps the pool-mutation negative controls. Cost: a site added by a later plan run excluded all existing peers when planned, so the prefix is not its history (D); the redraw stays as a loop input.
- **1c** Add retained record and QA picks per position, like slugs (A,D,E as rejected). Keeps the loop; joint selection makes retention the subtlest change (E).
- Differ: B says copying the snapshot makes the sitemap drift check compare a page with itself and hides pool mutation; A,C,D,E say a deployed page set is authoritative and pools are frozen after plan (`network-plan.ts:1194-1198`), and checkDrift stays for staged files and appended pages.

## Q2 · #689: where is the headed-launch trap removed?

- **2a** Framework only: `search-providers.md` makes `blepsis launch --headed` the first blepsis op and treats its own `browser_already_running` as the status check; the connector doc's Typical flow and `:223` claim tell the truth that any control op starts a hidden browser (B,D). Never-quit stays. Cost: relies on the model reading the instruction; 1 of 1 pass with that instruction.
- **2b** blepsis `list_tabs` never launches, plus framework doc and the 7 list-first callers repointed (A,C). Cost: breaks a documented, tested blepsis contract; `build-check.md` would silently fall back to static mode if not repointed (C); two repos with no cross-repo blocked-by.
- **2c** blepsis adds a `status` op that never launches; framework repoints probes after it lands; recovery allows quitting a browser the invocation caused (E). Cost: a new op (signpost 3a) and a cross-repo order.
- **2d** `launch --headed` replaces an idle hidden browser (rejected by A,D,E): idleness and ownership cannot be proven.

## Q3 · #695: what request do the two probes send?

- **3a** One exported header constant with `Accept: text/html,application/xhtml+xml,*/*;q=0.8`, no browser UA, imported by `fetchDilutorOnce` (every redirect hop) and `probe-source.ts`; the identity test stays as the loopback proof with its "runtime default" wording corrected; one Accept-sensitive server reads live, one always-500 server still reads dead after 2 attempts (A,B,C,D,E; B states the policy without naming a module). C adds `application/xml;q=0.9` and pre-pass URL dedup in `render-sites.ts`.
- **3b** Literal header in both files, keep the pinning test (reporter's patch) (A,D,E as rejected).
- Rejected by all who named them: 5xx to unverified, a second header-shape retry, a browser UA.

## Split

- Three standalone framework issues, one leaf each, no blocked-by, under Q2a (B,D). Q2b/2c add a blepsis leaf (A,C,E).

## Pitfalls and what removes each

- Fixture with one site per type passes without the fix: two same-type sites with the affected one first, plus a local_qa pair (A,B,D,E).
- Fresh affected site picking a later peer's record: keep all-peers exclusion for uncovered sites (B,D).
- Appended `new_article` on a replayed site: cover one appended-article cycle (B,E).
- Claiming the client host is cured by Accept: the leaf proves the property on loopback only (B,D,E).
- Adding a hook or lint on op order: none, text only (D).
- `list_tabs` status probes in other subroutines branch on an unreachable `chrome_not_found` (C,E): recorded or deleted.

## Outside the intake (recorded only)

- #706 shares `dilutorOutcome` but is a challenge/403 class; Q3 does not fix it (A,B,C,D,E).
- `~/.blepsis/runtime` leaks `render-*` directories (A); detached blepsis daemons left by halted forks (C); blepsis error text says quit (D); pin does not record explicit vs auto launch (D,E).
- Evidence rows record no request headers (E); `fetchDilutorOnce` never cancels bodies (C); `probe-source.ts` final_url via follow vs audit manual walk (A).
- `previewSiteDraws` skips ownership when `live` (C); geo-scope pools are not partitioned by ownership (C,D).
- Dead `chrome_not_found` branches in `form-integration.md`, `page-speed.md`, `build-check.md` (C,E).
