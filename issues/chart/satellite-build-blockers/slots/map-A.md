# Map A: satellite-build-blockers

Read 2026-11-18 at framework HEAD fbc38bcc00 and blepsis HEAD 324776f. Client origin repos (new-beauty-company-aesthetics, drc360) are not checked out on this host (`git remote get-url` over /home/ivan/Work/personal/MDConsultingNY found neither), so reproduction is by inspection; a fixture repro is listed as a charting probe.

## 1. Reproduction at head

- #686 present. `site-draws.ts:863-866` seeds `excludedRecordIds` from every peer before any affected site draws; `site-draws.ts:1138` passes it as `excluded_record_ids`; `generate-sitemap.ts:593-600` drops excluded records from `recordPool` before `jointSelection` (`generate-sitemap.ts:429-460`) draws by seeded order over the whole pool length. Same pattern for QA question/topic/geo-scope sets (`site-draws.ts:867-874`, filters at `generate-sitemap.ts:580-592`). Not fixed by #631. Confidence high by inspection; no fixture run yet.
- #689 present, cause confirmed in blepsis. `cdp-core.mjs:464-528` `getWsUrl`: with no live pinned browser, every CDP op calls `launchImpl` = `launchBrowser`, which defaults to headless (`cdp-core.mjs:737`, `--headless=new` at :793). `list_tabs` is a CDP op, so it starts a headless browser. This is intended and tested (`tests/unit/discovery.test.mjs:172-303`, `tests/integration/launch.test.mjs:160`). `search-providers.md:16` requires `blepsis launch --headed` and halts on `browser_already_running` but does not say launch must be the first op.
- #695 present. `audit-core.ts:1136-1166` `fetchDilutorOnce` calls `fetch(current, { redirect: 'manual', signal })` with no headers; `probe-source.ts:25` the same. `dilutorRetryable` (:1168) retries 5xx, `dilutorOutcome` (:1172-1179) maps a final 5xx to `dead`. `dilutor-probe-identity.test.ts:1-8` pins both probes to the runtime default identity. The report's URL is not in any checkout here; the Accept effect needs one real GET pair at charting.

## 2. Mechanism

- #686: plan time excludes only records of sites drawn earlier in config order; update mode excludes all peers, earlier and later. A smaller pool changes `drawWithoutReplacement(random, pool, pool.length)` output, so the seeded picks move. Slugs already solve this by drawing over the unfiltered pool and replacing held picks, plus `retained_url_slugs` for snapshot sites (`generate-sitemap.ts:652-675`); records and QA have neither. `checkDrift` (`network-plan.ts:348-380`) then refuses correctly.
- #689: blepsis discovery launches on demand with the default mode. One shared default profile means one browser, so the first op of any kind fixes the mode for the run. The framework instruction relies on op order.
- #695: probe verdict depends on runtime default request headers. Two hand copies of the same request (`audit-core.ts`, `probe-source.ts`) held equal by a test.
- Shared root: none in code. All three share one shape: a verdict depends on an input nobody chose (pool contents of later peers, first op's default mode, runtime default headers).

## 3. Systems

- Stock of "mirror" logic: `site-draws.ts` replays network-plan's draws and says so in comments ("Mirror of network-plan's kept-persona scan" :693, "Mirror the plan's snapshot-carry retitle" :1185). Each recorded field gets its own carry rule: kept persona (never draws), recorded contact pair (:954-958), `retained_url_slugs`, snapshot title carry. Records and QA were missed. Every new drawn field is a new chance to forget a carry, then PLAN_DRIFT halts with no recovery (dead end, signpost 5a). Removing the redraw for snapshot-covered sites removes the class: the recorded page set is the draw, as kept personas already are.
- Balancing loop with no recovery: PLAN_DRIFT detects but the operator cannot repair the generator from a client repo. DILUTOR_LIVENESS halts and the only route withdraws the source (#706, recorded only).
- Probe duplication: two fetch copies plus a test pinning them equal is signpost 2a's "one contract, many copies". One shared request removes the test's reason to exist.
- Hidden side effect: a query op (`list_tabs`) that creates a browser. Every model that checks "is a browser up?" first creates the problem it checks for. Fixing the instruction leaves the trap for every other caller.

## 4. Forks

- F-686 shape.
  - a (pick) A snapshot-covered affected site replays its recorded drawn pages verbatim (records, QA, slugs, titles) like a kept persona; only cycle ideas append pages. Its recorded ids still enter the exclusion sets for later affected sites. Removes the per-field carries for that case. Could break: a cycle that should redraw a deployed site (none found; pools are frozen after plan, `network-plan.ts:1194-1198`). Invites: the drift check on drawn pages becomes a self-comparison; keep it as the guard for other staged files and appended pages, delete nothing else.
  - b Add `retained_record_ids` and retained QA picks per position, like slugs. Smaller diff, adds a fourth carry rule, keeps the class.
  - c Use plan-time exclusions (earlier sites only) in update mode, then replace held picks. Matches slugs, but a non-snapshot affected site could still move.
- F-689 owner and shape.
  - a (pick, low confidence) blepsis: `list_tabs` (and any read-only op) never launches; with no browser it reports none and exits non-zero with a launch hint. Framework instruction adds "launch first" as plain guidance. Removes the trap for every caller. Could break: callers relying on `list_tabs` to auto-launch (framework grep finds only `search-providers.md` and the connector doc using launch; needs a full caller scan).
  - b framework only: `search-providers.md` makes `blepsis launch --headed` the first blepsis op and treats its own `browser_already_running` as the status check. Text-only, relies on the model; the reporter's 1-of-1 pass used this.
  - c blepsis `launch --headed` replaces an idle auto-launched headless browser. Needs ownership proof blepsis does not have.
- F-695 shape.
  - a (pick) One shared probe request module (headers incl. `Accept: text/html,application/xhtml+xml,*/*;q=0.8`, no browser UA) imported by `fetchDilutorOnce` and `probe-source.ts`; the identity test is replaced by one boundary test that a server returning 500 for `*/*` and 200 for HTML reads live. Deletes a copy.
  - b Reporter's patch: add the header in both files, keep the pinning test.
- Split: three standalone issues, one leaf each, no blocked-by. #686 and #695 in framework; #689 in blepsis if F-689a, plus no framework leaf unless the instruction change is wanted (then a second small framework leaf or a step bundled in the blepsis leaf is impossible across repos).

## 5. Pitfalls

- #686: QA exclusions for `local_qa` sites move the same way; the leaf's proof needs a local_qa case too. Removed by F-686a covering every drawn field.
- #686: topic-ownership `owned_stock` (`site-draws.ts:1116`) also filters pools before draws on live updates; a replay ignores it for snapshot sites, which is right because the deployed page set wins.
- #686: the fixture must have a later peer holding records from the same pool; a single-peer fixture never reproduces. Done-criterion uses a 3-site fixture with the affected site in the middle.
- #689: a blepsis change reaches the framework only through the installed blepsis checkout; the framework leaf, if any, cannot depend on it by blocked-by across repos.
- #689: never quit a browser the invocation did not launch stays; the fix must not add a quit path.
- #695: the server may answer inconsistently (report: 200 earlier in the same run). Charting probe: one GET pair (`*/*` vs HTML Accept) against the named URL, if it can be found; otherwise the done-criterion uses a loopback server only.
- #695: `probe-source.ts` uses redirect follow and reads title; the shared part is the request headers and timeout, not the redirect walk.

## 6. Outside the intake

- `~/.blepsis/runtime/` holds thousands of `render-*` directories (listing 2026-11-18); render temp dirs are never removed. blepsis defect, recorded only.
- #706 (challenge attestation) shares `dilutorOutcome`; F-695a does not change challenge handling. Recorded only.
- `probe-source.ts:36` stamps `final_url` from `response.url` while the audit walks redirects manually; a redirected citation can differ between sourcing and audit. Not observed failing.
