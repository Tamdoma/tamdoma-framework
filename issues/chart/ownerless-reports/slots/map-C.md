# Territory map: ownerless-reports (slot C)

Baseline: `/home/ivan/Work/infra/tamdoma/framework` at `origin/main` `de118ad040` (working tree differs on `integrations/pagespeed/` only; inspected committed state via `git show origin/main:<path>`).

## Per-report assessment (20 reports)

### #677 — `GATE_DIST_ROOT_FOREIGN_BUILD` on pre-build-origin sites
1. **State on main:** Partly fixed; remaining half intentionally off-route. Closed leaves `issues/closed/build-origin-recovery/` (`.claude/hooks/infrastructure/verification-gates.ts:297-305`) name `kit/README.md` `Existing-site canonical repair` step 3 in the refusal, and `issues/closed/redirect-rebuild-route/` removed page-map/design-chain gates from `technical-seo-fix` `redirect-rebuild`. Remaining direct `build-verify` page-map gap was cut in `issues/chart/installed-site-recovery/CHART.md` (`## Off route`); `motion-coverage` parse error on an unused specimen was never reproduced.
2. **Destination:** None.
3. **Handling — Close now:** `Closed: build-origin-recovery added the missing-record repair pointer (kit/README.md Existing-site canonical repair step 3) in verification-gates.ts and redirect-rebuild-route took redirect-rebuild off page-map gates. Silently skipping page-map gates on direct build-verify is not safe because a gate cannot distinguish a pre-page-map site from a fresh site that skipped bindings. Re-file any motion-coverage parser error separately with the failing file.`
4. **Forks / pitfalls:** Adding a silent skip for missing `.page-map.json` invites false-green passes on fresh sites that broke assembly; keeping `#677` open leaves permanent unowned stock.

### #682 — Schema-value flags miss foreign host and bracketed placeholders
1. **State on main:** Still present. `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml:196` and `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts:28,548` have only `incomplete_entity` (presence check) and no `foreign-host` or `placeholder-value` rule. Parked in `issues/chart/site-output-signal/CHART.md` on late paid-capture need (now `signposts.md` N3).
2. **Destination:** `framework`.
3. **Handling — Re-check cut vs Wait on N3:** Under signpost 5a, check at chart open whether the deterministic extractor/rules leaf (`extract-schema-values.ts` + `schema-value-rules.yaml` emitting `foreign-host` and `placeholder-value` flags into `schema-values.json` and `findings.json`, proven on fixture crawl exports) can ship cleanly without modifying the triage-recording fixture; if a new flag kind requires updating `spider-findings-triage.md` and re-recording triage, wait on **N3**.
4. **Forks / pitfalls:** Shipping flags with no triage row risks unrouted `findings.json` items in live audits; comparing full host vs eTLD+1 (`www.` stripped vs subdomain mismatch) must avoid false positives on intentional brand subdomains (already resolved to `www.`-stripped host in `site-output-signal/forks/schema-host-placeholder.md`).

### #723 — Bare dot-directory `bun test` path runs no tests
1. **State on main:** Fixed in `framework` (`issues/closed/bun-test-path-args/`, `#669`); still present in **`akrogon`** (`/home/ivan/Work/infra/akrogon/src/run-check.ts` has no refusal for a bare dot-directory `bun test` argument written by an implement seat, `issues/chart/test-run-fixes/CHART.md` `## Off route`).
2. **Destination:** `akrogon` (`/home/ivan/Work/infra/akrogon`).
3. **Handling — Leaf (akrogon):** Refuse `akrogon run-check -- bun test <arg>` when `<arg>` is a repo-relative dot-directory path lacking `./` (e.g. `.claude/...`), printing the `./`-prefixed form; done-criterion: fixture `akrogon run-check -- bun test .claude/x.test.ts` exits non-zero naming the arg without invoking bun, while `./.claude/x.test.ts` runs normally.
4. **Forks / pitfalls:** Over-broad matching could reject real `-t` name filters that happen to contain a dot (e.g. `v1.0` or `--test-name-pattern`); match only positional arguments starting with `.` followed by `/` (e.g. `/^\.[^/]+\//`), never flags or values after `-t`/`--test-name-pattern`.

### #789 — PageSpeed collect takes one lab sample (~3 s swing)
1. **State on main:** Fixed for collection; no comparing consumer exists on main. Closed leaf `issues/closed/pagespeed-lab-samples/` (`origin/main:integrations/pagespeed/commands/collect.ts` `labPass`) samples up to 5 runs per URL/strategy, records every attempt + low/high spread in `pagespeed-samples.json`, and writes the median-LCP sample to `pagespeed.json`. Uncovered comparison half has no consumer on main (`issues/chart/seo-audit-lane/CHART.md` `## Off route`).
2. **Destination:** None.
3. **Handling — Close now:** `Closed: delivered by pagespeed-lab-samples, which collects up to 5 lab samples per URL and strategy, stores every sample and low/high spread in pagespeed-samples.json, and writes the median-LCP representative to pagespeed.json. No before/after comparison script exists on main to consume spread; file a new report if one is added.`
4. **Forks / pitfalls:** Building a speculative comparison consumer violates signpost "no extra code"; any future `#955` P2 sample-count change must preserve the multi-sample variance guarantee established here.

### #791 — Audit plans recommend CSP Report-Only, re-crawl still flags missing CSP
1. **State on main:** Fixed for triage guidance; crawl capture of Report-Only is a new capability needing a manual Screaming Frog GUI profile edit + digest (`issues/chart/seo-audit-lane/CHART.md` `## Off route`). Closed leaf `issues/closed/csp-report-only-wording/` updated `spider-findings-triage.md` so plans state a re-crawl does not confirm Report-Only and name a direct response-header check. (N4 is the separate paid triage re-record for `seo-audit-lane` generally.)
2. **Destination:** None.
3. **Handling — Close now:** `Closed: delivered for audit guidance by csp-report-only-wording (spider-findings-triage.md no longer claims a re-crawl confirms Content-Security-Policy-Report-Only and directs a response-header check). Capturing Report-Only inside Screaming Frog exports requires a manual GUI change to the approved .seospiderconfig profile and a new digest; file separately if that crawl capability is wanted.`
4. **Forks / pitfalls:** Keeping `#791` open behind N4 conflates a paid recording verification of already-landed wording with an unscheduled GUI profile change; if the operator wants `#791` tied to N4 instead, carry it on `triage-rule-edges-rerecord`.

### #795 — Analytics apply Google API (LOCK: `forks/decision-795-analytics-api-apply.md`)
1. **State on main:** Partly fixed. Code, tests, fixtures, and follow-on proof fixes landed in `issues/closed/analytics-apply-port/` (`.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`, `.claude/skills/_shared/libraries/google-api/index.ts`), `sources: []`. Locked `Done when:` still requires `"a live apply on a real container publishes and reads back clean"` (`issues/chart/analytics-port/forks/live-clause.md` `## Taken`).
2. **Destination:** `framework`.
3. **Handling — Wait on N5:** Keep `#795` open under signpost 4a (locked `Done when:`) until operator supplies **N5** (three `GOOGLE_OAUTH_*` keys in `.env` + grant for `buffalo-live-readback`), then hand off `analytics-live-readback/buffalo-live-readback` carrying `#795` in `sources`.
4. **Forks / pitfalls:** Closing `#795` now violates signpost 4a and `assets/autopilot.md` (A cannot cut a locked `Done when:`); when N5 arrives, verify Buffalo live version 10 has not drifted before running the write-refusing readback capture.

### #809, #810, #811 — Buffalo walk canonicals: variant parity, CSP embed notes, Tailwind v4 (LOCKS: `decision-809`, `decision-810`, `decision-811`)
1. **State on main:**
   - `#809`: Still present (`dev-build-astro/scripts/verify-variant-parity.ts` lacks `scrollbar-gutter` reset and per-scenario `viewport`). Ready draft: `issues/chart/truthful-gates/slots/leaves/parity-mockup-scope/`.
   - `#810`: Partly fixed — font discovery and output paths already landed in `issues/closed/csp-finds-fonts-and-outputs/`; embed note auto-discovery (`findEmbedNotes`) is still absent in `_shared/libraries/csp/scripts/write-policy.ts`. Ready draft: `issues/chart/truthful-gates/slots/leaves/csp-embed-notes/` (its `blocked-by: csp-finds-fonts-and-outputs` is already merged).
   - `#811`: Still present (`dev-build-astro/libraries/tailwind-integration.md` still uses `@layer utilities`, no `@utility` or `not-prose`). Ready draft: `issues/chart/truthful-gates/slots/leaves/tailwind-v4-guide/`.
2. **Destination:** `framework`.
3. **Handling — Wait on N6:** Every lock states verbatim: `"That fix becomes canonical in the framework after the operator verifies the walk's results."` Under signpost 4a that is an explicit precondition inside three counted operator decisions, not a follow-up routine. Hold all three drafts until **N6** is supplied, then re-audit against current `origin/main` (check `standing-design` path, `skills:typecheck`, and `csp-embed-notes` against landed `csp-finds-fonts-and-outputs`) and hand off in parallel.
4. **Forks / pitfalls:** Handing off before N6 violates three operator decisions (`assets/autopilot.md`); re-audit `tailwind-v4-guide`'s devDependency pins and `verify-variant-parity.ts` line drift when N6 clears.

### #848 & #858 — SubagentStop refusals for missing worker log (#848) and running own shell (#858)
1. **State on main:** Partly fixed; refusal halves still absent. `issues/closed/walk-stop-truth/` landed `halt-record` (`NO_LOG: returned without its log` rename) and `shell-stall-notice` (queues notice for handed-back `shell-running`). The `SubagentStop` refusal halves (pre-judging with `evaluateAgentStop` before `recordAgentStop`, refusing missing log or handed-back `shell-running`) were cut in `issues/chart/walk-stop-truth/CHART.md` `## Off route` because the 1-session `claude -p` host probe (`stop-refusal-probe`, `walk-stop-truth/forks/step-outcome.md` `## Charting proofs`) was denied by the host permission layer. `.claude/skills/dev-render-satellite/subroutines/phases/run.md` still has no foreground-wait instruction (rejected as prose-only in `step-outcome.md`).
2. **Destination:** `framework`.
3. **Handling — Wait on missing Needs row (or Close if host permanently forbids nested `claude -p`):** Add a needs row for host permission to run the 1-session `claude -p` `SubagentStop` probe (currently omitted from `signposts.md` `## Needs`), OR if nested `claude -p` is permanently unavailable on this host, close both naming `walk-stop-truth` (`halt-record` + `shell-stall-notice`) and stating the unprovable harness boundary.
4. **Forks / pitfalls:** Shipping an unproven `SubagentStop` refusal risks infinite stop-hook loops if the harness cannot re-enter or stop a background shell (`step-outcome.md` Q4); adding per-skill prose (`run.md`, `test-audit-deliverable/SKILL.md`) repeats the `#731` prose whack-a-mole.

### #852 — `dev-cf-domain-purchase` hard-codes `auto_renew: true`, omitted from approval & log
1. **State on main:** Substantially fixed; remaining fields unobservable. Closed epic `issues/closed/satellite-spend-shown/renewal-shown/renewal-at-approval/` updated `admin-satellite-approve/scripts/resolve-gate.ts` to show and cap live registration + yearly renewal before approval and `dev-cf-domain-purchase/scripts/purchase-domains.ts:156` to log `auto_renew_requested` and quoted renewal. `auto_renew_returned`/`expires_at` (`domain-purchase-core.ts:160,839`) were cut because no recorded Cloudflare registrar reply contains them (`issues/chart/satellite-live-edge/CHART.md` `## Off route`).
2. **Destination:** None.
3. **Handling — Close now:** `Closed: delivered by satellite-spend-shown/renewal-at-approval (approval now quotes and caps live registration plus yearly renewal, and purchase_log.json records auto_renew_requested and quoted renewal). auto_renew_returned and expires_at were cut because no recorded Cloudflare registrar response carries them; re-file if live API replies expose those fields.`
4. **Forks / pitfalls:** Parsing speculative API fields without a live observation risks breaking valid purchase logs; dead optional type keys in `domain-purchase-core.ts:160,839` are harmless.

### #855 — Satellite deploys end live with `http://` 200 and `www.` unresolved
1. **State on main:** Still present. No `always_use_https` setting or `www.` redirect/check exists in `.claude/skills/dev-cf-domain-purchase/`, `dev-cf-pages-deploy/subroutines/validation/`, or `_shared/libraries/cf-workers-deploy/`. Cut in `issues/chart/satellite-live-edge/CHART.md` `## Off route` for lack of a live Cloudflare deploy-token / write grant (`forks/edge-redirects.md` `## Taken`).
2. **Destination:** `framework`.
3. **Handling — Wait on missing Needs row (Cloudflare write grant):** Add a needs row for a throwaway-zone Cloudflare deploy-token grant (omitted from `signposts.md` `## Needs`) to run the `always_use_https` + `www.` custom-domain charting proof before handing off the design in `satellite-live-edge/forks/edge-redirects.md`.
4. **Forks / pitfalls:** Handing off `url-smoke` checks for `http://` -> `https://` and `www.` before the deploy step sets them would break every satellite deploy; shipping the deploy write without a live proof violates `SKILL.md` `## Take` and risks unrecorded Workers leaking past teardown (`teardown-core.ts` must know about any `www` redirect Worker).

### #856 — Satellite `network-research` worker read sibling client repos
1. **State on main:** Partly fixed — file-tool route closed, Bash sandbox route outside framework. Closed leaf `issues/closed/satellite-state-truth/worker-read-scope/worker-file-read-scope/` extended `pretool-read.ts` to `Read|Grep|Glob` and blocks any path outside `repoRoot()`, `rootSpecDir()`, symlinked `.claude`/`node_modules`, and own session folders. Bash read isolation cannot live in `.claude/settings.json` (shipped verbatim by framework) and is voided when host `additionalDirectories` holds `/home/ivan/Work` (`issues/chart/satellite-state-truth/CHART.md` `## Off route`).
2. **Destination:** None.
3. **Handling — Close now:** `Closed: file-tool cross-client reads (Read, Grep, Glob, including symlinks and ../ globs) are blocked by satellite-state-truth/worker-file-read-scope (pretool-read.ts). Bash-level filesystem isolation between sibling client folders cannot be enforced in framework-shipped .claude/settings.json while the host grants additionalDirectories over the parent Work folder; that boundary belongs to host sandbox configuration.`
4. **Forks / pitfalls:** Adding regex Bash-command path parsing is trivially bypassable and adds brittle hook code; prose-only reminders in `arch-discover-providers/SKILL.md` are unenforceable.

### #893 — EmDash build links two render-blocking stylesheets
1. **State on main:** Still present, intentionally not fixed. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` has no Vite CSS chunking override. `issues/chart/emdash-static-parity/CHART.md` `## Off route` showed Vite 8's bundling option leaks site CSS (including Tailwind preflight) onto `/_emdash/admin`.
2. **Destination:** None.
3. **Handling — Close now:** `Closed: not fixing under current Vite 8 behavior. Combining site CSS into one chunk puts site styles and Tailwind preflight onto /_emdash/admin, breaking admin rendering, while the extra ~7 KB stylesheet does not affect rendered page output (emdash-static-parity Off route). Re-open if Vite/EmDash isolates admin CSS.`
4. **Forks / pitfalls:** Forcing `manualChunks` or `cssCodeSplit: false` breaks the EmDash admin UI on every converted site.

### #896 — Fleet watch alert sender fixed to CMS sender domain
1. **State on main:** Not a defect (by design). `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts:62` intentionally derives `FROM_EMAIL: alerts@${input.senderDomain}` and `FROM_NAME: ${input.accountLabel} alerts`; the report itself states `"No defect"`. Only stayed open on a retired close needs-row (`issues/chart/emdash-launch-fleet/CHART.md` `## Off route`).
2. **Destination:** None.
3. **Handling — Close now:** `Closed: not a defect — watch-install derives the alert sender from the account's verified CMS sender domain and account label by design. Re-file as a feature request with requirements if a separate per-agency alert_sender registry field is wanted.`
4. **Forks / pitfalls:** Adding an optional `alert_sender` without fleet-wide teardown/validation requirements adds unrequested complexity.

### #953 — Satellite claim-binding splits `"$1,800"` into `1` and `800`
1. **State on main:** Still present. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:860,1047,1083,1143,1177` all use `/\d+(?:\.\d+)?/g`, splitting comma-grouped numbers on both dossier and page sides.
2. **Destination:** `framework`.
3. **Handling — Leaf (framework):** Extract one shared number-scanner helper in `content-weaver-contract.ts` matching comma-grouped numbers (`/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g`, normalizing commas away before comparison) and use it at all five scan sites (`:860`, `:1047`, `:1083`, `:1143`, `:1177`); done-criterion: fixture dossier claims containing `"$1,800"` and `"12,500"` bind cleanly against page text `"$1,800"` and `"12,500"`, reject mismatched figures (e.g. `"$1,900"`), and no longer emit spurious `"1"` / `"800"` tokens.
4. **Forks / pitfalls:** Naive `/\d[\d,]*(?:\.\d+)?/g` swallows prose list commas like `"1, 2, 3"` or trailing commas `"in 2026, patients"` — require strict 3-digit grouping `(?:,\d{3})+` (not followed by another digit) so list punctuation never merges distinct numbers. Note the second observation in `#953` (`"three to four"` because digit `4` matched a dossier figure) is existing digit-matching behavior, not comma splitting; keep scope on comma-grouped parsing unless a fork expands it.

### #954 — Lens resolve rejects mockup manifest on one legacy closed-round entry (LOCK: `forks/decision-954-hand-convert-legacy-entry.md`)
1. **State on main:** Still present. `integrations/lens/closure-proof.ts:261-269,321,354` validates every entry in every round and intentionally rejects single-pair `applied_text`/`replaced_text` on mockup `applied_content`, pointing to `resolve.md#pre-upgrade-mockup-recovery`. Lock covers only the one-off hand conversion on `cosmediclasermd`.
2. **Destination:** None (if closed as retired pre-upgrade shape) or `framework` (if active-round validation is chosen).
3. **Handling — Material fork (rec: Close now, alt: small framework leaf):**
   - **Option A (rec, no extra code / no old-shape fallback):** Close now: `Closed: the single-pair mockup applied_content shape was retired by #708 and closure-proof.ts intentionally fails loud with a recovery pointer (resolve.md#pre-upgrade-mockup-recovery) rather than carrying a legacy parser fallback. The one-off conversion on cosmediclasermd unblocked that project; new rounds all emit replacements.`
   - **Option B (small framework leaf):** Validate `replacements` strictly on the resolving/latest round (or migrate closed rounds cleanly) so future manifest schema tightening never blocks later rounds on already-closed historical rounds.
4. **Forks / pitfalls:** Option A costs one manual skill rewrite per still-active pre-`5ab08952` mockup review; Option B weakens whole-manifest integrity checks or introduces a permanent legacy-shape fallback that outlives the migration window.

### #955 — PageSpeed lab sampling takes ~5 h (LOCK: `forks/decision-955-pagespeed-concurrency.md`)
1. **State on main:** Still present on `origin/main` (`de118ad040`: `integrations/pagespeed/commands/collect.ts:554,639,778-779` runs `labPass` serially and `fieldPass` after `labPass`). An uncommitted port (`be742d9ba`, 3 files, +94/-20) already sits in the framework working tree (`integrations/pagespeed/commands/collect.ts`, `README.md`, `integrations/tests/pagespeed.test.ts`). Lock scopes this leaf strictly to P1 (pool of 6 URLs, mobile/desktop sequential per URL) and P4 (CrUX field pass concurrent with lab pass); P2, P3, P5–P9 are explicitly **`Not in scope:`**.
2. **Destination:** `framework`.
3. **Handling — Leaf (framework):** Implement the locked 6-worker `labPass` pool + concurrent `fieldPass` in `integrations/pagespeed/commands/collect.ts` and `README.md` (cleanly reconciling the uncommitted working-tree diff, respecting `Not in scope` on P2–P9); done-criterion: stubbed-fetch tests in `integrations/tests/pagespeed.test.ts` prove at most 6 URLs in flight, per-URL mobile/desktop sequential order, concurrent `fieldPass` execution, clean `HoldError`/quota settlement with no dangling writes, and `bun run test:pagespeed` / `framework:verify:core` pass.
4. **Forks / pitfalls:** (a) Uncommitted working-tree edits in `integrations/pagespeed/` must be reconciled/clean before merge (leaf branches build from `origin/main`, so uncommitted edits in the main checkout risk dirty-tree friction or confusion); (b) QA notes Q-A..Q-E in `#955` (`INTAKE.md`) — especially Q-B (stopping remaining strategies quickly on `HoldError`), Q-C (cross-API hold behavior), and Q-E (do not state unverified 60/100s quota as fact in code comments); (c) concurrent `pagespeed collect` processes clashing on `pagespeed-samples.json.tmp` (P8) is out of scope per the lock and should stay excluded.

### #956 — `framework:update` stops on local edits the release fixed another way (LOCK: `forks/decision-956-update-allows-release-fixed-edit.md`)
1. **State on main:** Partly fixed on `origin/main`: Stop 1 (`consumer-path` exit 1 refusal) is **already gone** on `origin/main` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:398-406` now routes `i === undefined && h !== undefined` to `localEdits`, and `failBoth` at `:60-63` writes to stderr once). Stop 2 (`localEdits` pure blob comparison at `:404-406,414-416`, with only all-or-nothing `--overwrite`) is **still present**.
2. **Destination:** `framework`.
3. **Handling — Dedicated framework chart (design fork needed before leaf):** Because blob comparison in `planUpdate` (`run-factory-update.ts:354-439`) cannot deterministically prove semantic equivalence ("fixed another way"), this needs a real chart fork around the lock (`"framework:update has to allow for a local edit that the release already fixed in a different way. A local edit like that must not stop the update"`).
4. **Forks / pitfalls:**
   - **Fork 1 (Mechanism):** (a) **Selective path acceptance + agent/skill triage**: `run-factory-update.ts` supports accepting specific superseded paths (`--accept <path>...` or `--overwrite-paths <file>`) while keeping uncovered local edits untouched (or recording an explicit disposition), paired with `admin-factory-update/SKILL.md` classifying each `localEdits` hunk against the incoming release before accepting only proven-covered ones; vs (b) **Release-side provenance/superseded metadata** (fails when consumer edits were never seeded upstream, as in Stopsol's uncommitted "add issues" commits); vs (c) **Three-way git merge** (auto-merging framework files silently corrupts schemas/contracts when both sides fixed the same bug differently).
   - **Pitfall:** Any path that silently discards a local edit without verifying upstream coverage wipes real consumer fixes (Stopsol's L9, L16, L18, L21, L23–L25), while keeping all-or-nothing `--overwrite` violates the operator lock. Also clarify whether `--accept` updates `.claude/installed-release` cleanly when uncovered local edits remain vs requiring uncovered edits to be seeded first.

## Proposed split and order (per signpost 7a: closes first, one chart per destination)

1. **Closes first (at `ownerless-reports` handoff review — zero leaves, 7–8 reports):**
   - Close now: `#677`, `#789`, `#791`, `#852`, `#856`, `#893`, `#896` (plus `#954` if Option A is picked).
2. **Ready charts (independent, run in parallel / priority order; zero pending operator needs):**
   - **`pagespeed-concurrency`** (`framework`, locked `#955`): 1 leaf (`integrations/pagespeed/`). Note: clean/reconcile the uncommitted working-tree port on `integrations/pagespeed/` after landing.
   - **`satellite-claim-numbers`** (`framework`, `#953`): 1 leaf (`content-weaver-contract.ts` comma-grouped number helper).
   - **`akrogon-run-check-bun-path`** (`akrogon`, `#723`): 1 leaf (`src/run-check.ts` bare dot-directory `bun test` refusal).
   - **`update-superseded-edits`** (`framework`, locked `#956`): 1 chart with 1–2 design forks on `admin-factory-update` (`run-factory-update.ts` + `SKILL.md`).
   - *(Optional, only if `#954` picks Option B)* **`lens-legacy-rounds`** (`framework`, `#954`): 1 leaf (`integrations/lens/closure-proof.ts`).
3. **Cut-check chart (check before parking on N3):**
   - **`schema-host-placeholder`** (`framework`, `#682`): check if deterministic extractor/rules can land cleanly under signpost 5a without paid N3 triage re-recording; if not, park on **N3**.
4. **Waiting charts (hold until operator supplies needs rows; add two missing rows to `signposts.md` `## Needs`):**
   - **`analytics-live-readback`** (`framework`, `#795`): waits on **N5** (`GOOGLE_OAUTH_*` keys + grant).
   - **`buffalo-walk-canonicals`** (`framework`, `#809`, `#810`, `#811`): 3 drafted leaves in `truthful-gates/slots/leaves/`, wait on **N6** (operator walk verification).
   - **`subagent-stop-refusals`** (`framework`, `#848`, `#858`): needs a **new Needs row** for host `claude -p` probe permission (or close if permanently unavailable on this host).
   - **`satellite-edge-redirects`** (`framework`, `#855`): needs a **new Needs row** for a throwaway-zone Cloudflare deploy-token write grant.
