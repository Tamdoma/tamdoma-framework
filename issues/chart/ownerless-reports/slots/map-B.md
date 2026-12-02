# Opening map, slot B (ownerless-reports)

Blind. Base: framework `origin/main` de118ad040. Facts gathered by read-only agents on `git show origin/main:`; I spot-checked the lines marked (checked). No commit on main and no leaf `state.yaml` cites any of the 20 numbers. GitHub issue state was not read. Nothing was built or run except one local `bun test` call (#723).

## Summary

| Handling | Reports |
|---|---|
| Close now (6) | #789 #791 #852 #893 #896 #954 |
| Leaf now, framework (6) | #677 #682 #856 #953 #955 #956 |
| Leaf now, akrogon (1) | #723 |
| Wait on a pending need (4) | #795 (N5), #809 #810 #811 (N6) |
| Wait, no needs row yet (3) | #848 #858 (paid host probe, or the 5a cut in F-848), #855 (grant for one recorded custom-domain deploy) |

## Per report

### #677 build-verify refuses old sites
1. Partly fixed. Landed: the refusal names the manual repair (`.claude/hooks/infrastructure/verification-gates.ts:311-313`, commit 4f9efde11d), and the reported route `redirect-rebuild` no longer reaches the gates (`.claude/extensions/redirect-continuity/extension.yaml:49-55`, `dev-build-astro/subroutines/phases/rebuild.md:26`, commit 35456f79a5). Left: a direct `build-verify` on a site set up before build-origin still refuses until a person does `kit/README.md:578` step 3. `admin-factory-update/SKILL.md` has no migration. `PAGE_MAP_MISSING` (`scripts/verify-page-map.js:52`, checked) and `MOTION_JS_PARSE_ERROR` (`_shared/libraries/motion-vocabulary/index.js:559`) are present but were never reproduced on an old site.
2. Framework.
3. Leaf, sources #677: the build entry writes `.build-published.json` itself, so no site needs the per-site integration. Done: a fixture site without `pattern-build-origin.cjs` in its `astro.config.mjs` builds through `build-entry.ts` and passes the dist-root gate with no hand edit.
4. Forks. F-677a: who writes the record. The build entry (754625f4cb says it owns website builds) removes the install step for every site. `framework:update` editing a consumer's `astro.config.mjs` adds a migration that can collide with local edits (#956). If the entry writes it, `pattern-build-origin.cjs` and README step 3 are deleted in the same leaf. I did not read `build-entry.ts` for this; the leaf's first check is whether an Astro hook is the only place the needed facts exist. F-677b: page-map and motion halves get reproduced on a pre-build-origin fixture inside this leaf. Not reproduced means dropped with that evidence in the close, not carried. Pitfall: the closed leaf `build-origin-recovery` has `sources: []`, so its commits never closed #677.

### #682 schema flags miss off-domain and placeholder values
1. Still present. Flag union unchanged (`test-audit-technical-seo/scripts/extract-schema-values.ts:60-65`), empty means only `""` (`:234`), no host or placeholder rule in `data/schema-value-rules.yaml`.
2. Framework.
3. Leaf, sources #682, cut per 5a: add the two flags in the extractor and their rule rows. Done: a fixture with an off-domain `url` and `"[Email]"` yields two `schema-review` findings in `findings.json` through `ingest-spider-findings.ts` (`:563,566` already emit from flags).
4. Forks. F-682a: the earlier park (site-output-signal `CHART.md:11,62`) said new flags hit triage's `unclassified-finding` rule and the matching triage row needs a paid recorded run (N3). The report's Expected stops at `findings.json`, which a script test proves. If the triage row cannot be proven without the paid run, the row ships as text with the leaf and N3 covers only its recording. F-682b: `technical-seo-loop/forks/signposts.md:33` says a standing "3b" answer removes the cost reason. I did not read 3b. If it is an operator grant, N3 is already answered. Pitfall: a placeholder rule that matches by bracket pattern will flag real values like `[Company] Ltd`. Keep the rule list in the YAML, one home.

### #723 bare-path `bun test` runs no tests
1. Partly fixed in framework. `package.json` scripts refuse a bare dot-path (`.claude/hooks/tests/verify-aliases.test.ts:286-287`, commits fa19f863cd, 857618a2d7). Local run today, bun 1.4.5: `bun test .claude/.../collect-all.test.ts` exits 1 and prints "To treat the ... filter as a path, run bun test ./..." (checked). Left: commands written into briefs and plans are run by akrogon, and `src/run-check.ts` has no bare-path refusal (grep, checked).
2. Akrogon.
3. Leaf in akrogon, sources Tamdoma/tamdoma-framework#723: `run-check` refuses a `bun test` argument that names an existing path without `./` or `/`. Done: a check command with a bare path fails with a line naming the `./` form, and the same command with `./` runs.
4. Forks. F-723a: the exit-0 case in the report (a bare path that matches some other test name) is the only harmful one. The refusal must test "argument is an existing file or folder", not "starts with a dot". Five framework fixtures still hold bare paths (`.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json:74` and four more). They are recordings, so they stay. Pitfall: this needs the akrogon chart to accept a cross-repo source.

### #789 PageSpeed one-sample comparison
1. Partly fixed. Landed: samples and spread (`integrations/pagespeed/commands/collect.ts:618,620`, `shared.ts:364-384`, `rank-pagespeed.ts:80` attaches `lcp_spread`, commits 14bb7a362a and seven more). Left: a before/after comparison that respects spread. No step on main compares two runs (`seo-audit-lane/CHART.md:28`).
2. None.
3. Close now. Comment: "Each lab reading now takes several samples and records their spread (`collect.ts` `runPsiSlot`, `shared.ts` `spreadOfSamples`), and the ranked output carries `lcp_spread` (`rank-pagespeed.ts`). Landed by leaf pagespeed-lab-samples. No step on main compares two runs, so nothing can read a one-sample difference as a change. A comparing step, when one is built, reads `lcp_spread`."
4. Forks. F-789a: needs row N4 (paid re-record of the triage-rule-edges family) falls away for #789 with this close. Check that draft before dropping the row. `seo-audit-lane/forks/pagespeed-samples.md` records a standing dissent. Pitfall: #955 changes the same function `labPass`. Its proposal P2 (stop at 3 samples) would change the sample rule at `collect.ts:618` and is out of scope by the #955 lock.

### #791 crawl cannot tell missing CSP from Report-Only
1. Partly fixed. Landed: triage text says Report-Only is not confirmed by a re-crawl and the plan names a direct response-header check (`subroutines/validation/spider-findings-triage.md:128`, commits 4f5d671888, a914813330, 08ba98ca1b). Left: the crawl column still cannot tell the two apart (`scripts/ingest-spider-findings.ts:32`). Capturing the header needs a person to change the approved Screaming Frog profile in the GUI (`seo-audit-lane/CHART.md:27`).
2. None.
3. Close now. Comment: "The crawl export cannot distinguish a missing Content-Security-Policy from a Report-Only one, and capturing that header needs a manual change to the approved crawl profile. The triage step no longer treats a re-crawl as proof for this finding and plans a direct response-header check instead (`spider-findings-triage.md`, leaf csp-report-only-wording). The wrong conclusion the report describes can no longer be recorded as confirmed."
4. Forks. F-791a: if `findings.json` still words the finding as "missing" for a Report-Only site, the smaller fix is one read-only header request in the ingest step, with no GUI and no paid run. I did not read the ingest wording. A decides close versus that leaf. N4 falls away for #791 either way.

### #795 Google API analytics apply
1. Partly fixed. Reference code, tests and blueprint defaults are on main (commits 5fe7237ca2, f699ac723f, `arch-create-analytics-config/scripts/apply-gtm-api.ts:555` publish, `:563` readback). Left: the lock's `Done when:` clause "a live apply on a real container publishes and reads back clean" from the framework copy.
2. Framework.
3. Wait on N5 (three `GOOGLE_OAUTH_*` keys and the buffalo-live-readback grant). 4a keeps it open. On N5: re-audit and hand off the draft `analytics-port/slots/leaves/buffalo-live-readback` with sources #795.
4. Forks. F-795a: `analytics-port/forks/live-clause.md` took reading R2 under autopilot (the 2026-11-20 Buffalo run counts as the publish). Per 3a that is not an operator answer, so R1 or R2 goes on the same needs row. Tests and gates were not run in this map. Pitfall: the Search Console connector is out of scope by the lock.

### #809 variant parity, #810 CSP compile, #811 Tailwind guide
1. #809 still present, all seven checker defects (`dev-build-astro/scripts/verify-variant-parity.ts:124,130,246-247,54,179,176`), checker last changed 2026-11-14. #810 partly fixed: font notes are discovered by the writer (`_shared/libraries/csp/scripts/write-policy.ts:403-404`, commit a0b0d4ef78) and the docs now agree on `--embed` (`build-verify.md:165`, `setup.md:88`). Left: embeds are still caller-passed (`write-policy.ts:351,406`, `dev-build-astro/scripts/build-entry.ts:216`). #811 still present (`libraries/tailwind-integration.md:9,73,84,123-124`, no `@utility`, no `not-prose`).
2. Framework.
3. Wait on N6 (operator verifies the Buffalo walk). All three locks make the fix canonical only "after the operator verifies the walk's results". That condition is the operator's own act, not a routine, so 4a's routine branch does not apply. On N6: re-audit and hand off the three drafts in `truthful-gates/slots/leaves/` (`parity-mockup-scope`, `csp-embed-notes`, `tailwind-v4-guide`).
4. Forks. F-809a: the walk's diff is not in this checkout (working tree clean for the checker and fixtures). The draft's "byte-for-byte copy of the walk files" needs the Buffalo checkout as a named source, or the criterion cannot pass. F-810a: the #810 lock says "The font part is not fixed", and main fixed it the same day. Remaining check: a site that has only the design-stage `_font-delivery.json`, which `csp/discovery.ts:13-16` never discovers. F-810b: draft criterion 3 "no `--embed` caller remains" now removes a contract four docs and `csp-compiler.test.ts:413,460,468` state. Embed-note discovery should delete the flag and those callers in the same leaf, not add a second input. The draft's blocker `csp-finds-fonts-and-outputs` has landed. F-811a: `tailwind-integration-reference.md:93,119,232` holds a second copy of the role-class block. The draft already deletes it. One question to the operator can answer N6 for all three: "Do the Buffalo walk's results stand?"

### #848 forked audit wrote no log, #858 leftover wait shell holds the phase
1. Both partly fixed. #848: the record now reads `NO_LOG: returned without its log` (`.claude/hooks/posttool/skill-completion.ts:328-332`, commits 9a7869f793, 317ea29a24) and still blocks (`:352`). Nothing forces the log before the worker returns (`subagentstop-skill.ts:18` "Always exits 0"). #858: one notice names the running shell (`hook-state-tracking.ts:2110-2124`, commit c6d5d5b45f). The phase still waits on the shell (`:1990`) and `dev-render-satellite/subroutines/phases/run.md` still has no wait guidance (checked).
2. Framework.
3. Wait. `walk-stop-truth/CHART.md:29` decided a stop refusal at SubagentStop for both and cut it because the host probe is paid and was denied. No row on this session's needs sheet covers it. Add one row: "grant one paid host probe: does a SubagentStop block hold a worker". One leaf then carries both reports.
4. Forks. F-848: a 5a cut may avoid the paid probe. The hook's own decision (given a recorded stop event with no log or a running shell, return block) is provable by a local test on a recorded event. Only "the host honours block" needs the probe, and the host's hook documentation is a free read (6a). A decides if documentation plus local test is enough. F-858: per-skill wait prose was rejected in `forks/step-outcome.md:35-41` (past mistake 4). Keep it rejected. The class is "a handed-back worker's shell holds completion", and the stop boundary removes it for every skill. Pitfall: #848 and #858 share one mechanism. Two leaves would write the same hook twice.

### #852 auto-renew not shown or logged
1. Fixed against the report's Expected. The gate prints yearly renewal and the auto-renew line before caps (`admin-satellite-approve/scripts/resolve-gate.ts:246,250`), caps bind the renewal total (`domain-purchase-core.ts:770-775`), the log records `auto_renew_requested` (`dev-cf-domain-purchase/scripts/purchase-domains.ts:156`). Commits c43608add1, d32de22d33, leaf renewal-at-approval. Not done: `auto_renew_returned` and `expires_at` are in the schema and type but nothing writes them. Expected does not ask for them.
2. None.
3. Close now. Comment: "The approval gate now prints each domain's yearly renewal, the renewal total and a line saying every domain registers with auto-renew on, and the spend caps bind the renewal total (`resolve-gate.ts`, `domain-purchase-core.ts`). The purchase log records the renewal quote and `auto_renew_requested` for every outcome (`purchase-domains.ts`). Landed by leaf renewal-at-approval. The registrar's returned value and expiry date are not logged, because no recorded reply carries them."
4. Forks. F-852a: `admin-satellite-network-decommission/scripts/teardown-core.ts:68` types a field nothing writes (checked: the hit is a type line). The schema fields `data/purchase-log.schema.json:59-61` are the same dead surface. Removing them is a no-source cleanup, outside this chart unless A wants it. Pitfall: the old chart kept #852 open for the returned half. This close judges that half as not part of the report.

### #855 satellite http and www do not redirect
1. Still present. `always_use_https` appears nowhere, routes come only from `customDomains` (`_shared/libraries/cf-workers-deploy/index.ts:112`), url-smoke requests only URLs the dist emits (`dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts:80,117`).
2. Framework.
3. Wait. The design is recorded (`satellite-live-edge/forks/edge-redirects.md`, `CHART.md:29`) and needs one recorded custom-domain deploy with a satellite deploy token. That is a live outside change (6a). Add a needs row for that grant.
4. Forks. F-855a, a disagreement with a literal reading of 3a: 3a says a cut that still holds "closes naming that chart" and names #855. The cut holds only as a wait. The defect reproduces and is visible to visitors, and 1a closes only fixed, duplicate or not-a-defect. I read it as: the report stays open on a needs row. If A reads 3a as a close, the comment must say the fix is designed and waits on a grant. Pitfall: the www redirect, `always_use_https` and the two-request check were decided to travel together. Do not split them.

### #856 research built from another client's network
1. Partly fixed. Read, Grep and Glob are bounded for forked workers (`.claude/hooks/pretool/pretool-read.ts:226`, commit b361cb7adb, leaf worker-file-read-scope). Left: the skill still has Bash (`arch-discover-providers/SKILL.md:8`), and `build-pools.ts:715-716` checks only an entry's own fields.
2. Framework.
3. Leaf, sources #856: `build-pools.ts` and `build-providers.ts` freeze only entries backed by a capture written in this network's own `captures/` folder this run. Done: an observation file with a valid https `source_url` and no matching capture halts with a named code, and the same file with its capture freezes.
4. Forks. F-856a: which boundary. Read isolation for Bash needs a consumer-only sandbox settings home, and the operator's `additionalDirectories` holding the parent folder voids it (`satellite-state-truth/CHART.md:23`). That is a machine setting only the operator changes, and it guards one route. The Expected is "reuse of another client's research is not recorded as complete", which the freeze step can enforce for every route. I did not read how captures are written, so the leaf's first check is whether every pool entry already has a capture. If not, the fallback is a needs row for the sandbox settings. Pitfall: a provenance check that a worker can satisfy by copying a sibling's capture files proves nothing. Tie captures to the session, not only to the folder.

### #893 EmDash build links two stylesheets
1. Still present by config (no chunking option in `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:94-99`). Not built, so "two links" is unverified.
2. None.
3. Close now, naming chart emdash-static-parity (3a, the cut holds). Comment: "Decided not to fix. The split changes the request count, not what renders. The only option observed to merge the site CSS in Vite 8 (`manualChunks`) also links the site stylesheet, Tailwind preflight included, on `/_emdash/admin`, which is worse than the second request. Judged in chart emdash-static-parity and again on current main."
4. Forks. F-893a: the report's own local fix is that same `manualChunks` option. A consumer who keeps it will hit a local-edit stop at update (#956). Pitfall: a later Vite or EmDash release may offer a safe option. The close does not record a watch for it.

### #896 fleet alert sender
1. Not a defect. The sender is derived by design (`admin-emdash-fleet/scripts/run-watch-install.ts:62`), and the report says "No defect" under Suspected cause (INTAKE `## Suspected cause`, checked).
2. None.
3. Close now. Comment: "Not a defect. The alert sender is built from the CMS sender domain and the account label by design (`run-watch-install.ts`). The report records a local change that adds an optional `emdash.alert_sender` registry. No expected behaviour was given and nothing fails. A request to make the sender configurable can be filed as its own report."
4. Pitfall: the local change will stop `framework:update` as a local edit (#956).

### #953 claim scanner splits "$1,800"
1. Still present. The same pattern `/\d+(?:\.\d+)?/g` sits at `write-satellite-content/scripts/content-weaver-contract.ts:860,1047,1083,1143,1177` (two checked) plus a variant at `:1063`.
2. Framework.
3. Leaf, sources #953: one number-reading function that accepts thousands separators, used by all six sites. Done: a fact "$1,800" binds to page text "$1,800" as one number 1800, and "1, 2" still reads as two numbers.
4. Forks. F-953a: whether "1,800" and "1800" count as the same number when the fact and the page differ in form. Yes is the simpler rule. Pitfall: the report's "three to four" side effect was not checked. No earlier chart or leaf exists for this report.

### #954 Lens resolve rejects a manifest for one old-shape entry
1. Still present and deliberate. `integrations/lens/closure-proof.ts:262-263` throws for an old single-pair mockup entry, every round is parsed (`:382,354`), and `dev-lens-connector/subroutines/connectors/resolve.md:83-85` documents the round-1 restart. Written 2026-11-24 (commits 1542ffbd30, e668518cd0, 7fbf625094).
2. Consumer (the site repo named in the report). No framework change is asked by the lock.
3. Close now. Comment: "By design, with a decision for this project. The resolver rejects a retired single-pair mockup entry on purpose and points to the documented recovery (`resolve.md` Pre-upgrade mockup recovery). Decision 2026-12-01 by a maintainer: on this project the one legacy entry is converted by hand through design-create-mockup instead of running that recovery. No framework change follows from the decision."
4. Forks. F-954a: the report's Expected (a legacy entry in a closed round should not block later rounds) contradicts the 2026-11-24 design. The lock picks a per-project remedy and is silent on the framework. If A reads the lock as leaving the framework question open, the question for the operator is one line: "Should a closed round's old-shape entry stop resolving later rounds?" F-954b: `design-create-mockup` documents no hand-conversion route (grep only), so the next site with this entry repeats the report. Pitfall: the hand conversion happens in a consumer repo this chart does not own.

### #955 PageSpeed speed review
1. Still present on main: the lab pass is serial (`integrations/pagespeed/commands/collect.ts:585-594`, `:778-779`). The decided change exists only as uncommitted edits in the main checkout (three files under `integrations/`, checked with `git status`).
2. Framework.
3. Leaf, sources #955: commit the operator's port as decided (six URLs at a time, one URL's mobile and desktop in turn, CrUX alongside the lab pass). Done: the collect test shows URLs overlapping while one URL's two calls never overlap, and `integrations/tests/pagespeed.test.ts` passes.
4. Forks. F-955a: the leaf works in its own worktree from `origin/main`, so the diff must be carried in as the leaf's input. After land, the main checkout's uncommitted copy conflicts with the pull. The operator's checkout needs those three files reset then. F-955b: `collect.ts:507` writes a shared `${samplesPath}.tmp`. With six calls in flight the leaf must show writes do not interleave. The README line "one collect per run folder" covers only two processes. F-955c: closing #955 on this leaf drops the other proposals in the report. The lock says "Not in scope", so the close comment lists them as not taken. Pitfall: the #789 sample rule (`:618`) must behave the same inside the pool.

### #956 `framework:update` stops on local edits the release already fixed
1. Partly fixed. Stop 1 (`consumer-path`, exit 1) and the double print are gone (commit f694f3b19f, `run-factory-update.ts:40`). Left: any path where the consumer's HEAD differs from the installed base is a local edit (`:402-405`, `:414-415`, checked) and stops the run (`:1113-1115`), including paths the release changed.
2. Framework.
3. Leaf, sources #956: a locally edited path that the incoming release also changed takes the release version and is listed, without stopping. A locally edited path the release did not change still stops. Done: a fixture with one edit of each kind exits 2 naming only the second path, and `--check` prints the first as superseded.
4. Forks. F-956a, the main one: the lock gives no test for "fixed in a different way", and bytes cannot show intent. The three-way rule above (base, local, incoming) matches the report's Expected line "Only edits the release does not cover should block" and adds no new input. Its cost: a release that changed the file for an unrelated reason overwrites the local edit. The consumer repo's git history keeps the old file, and the superseded list names it. The alternative, a per-release list of fixed reports matched to local edits, adds a registry and a human to maintain it. I pick the three-way rule. F-956b: today a local edit on a file the release did not touch is also written back to the base version under `--overwrite` (`:402` pushes a write). The leaf keeps that. Pitfall: #677, #893 and #896 all leave local edits in consumers. This leaf decides how each meets the next update.

## Proposed split

One chart per destination, after this chart's closes.

- C1, this chart's handoff (7a, closes first): close #789 #791 #852 #893 #896 #954 with the comments above. Record needs rows: N5 keeps #795, N6 keeps #809 #810 #811, new row for the SubagentStop probe (#848 #858), new row for the recorded custom-domain deploy (#855). N3 narrows per F-682a. N4 falls away if A accepts the #789 and #791 closes.
- C2, framework chart: leaves #955, #953, #956, #677, #682, #856. All six are independent and can run side by side. No shared file among them. #955 goes first because its diff already exists. #956 before #677 only if F-677a picks the updater as the installer. With the build entry as the writer there is no dependency.
- C3, akrogon chart: one leaf for #723.
- Waiting drafts need no new chart. On an answered need the door re-audits and hands off the existing draft: `buffalo-live-readback` (#795), `parity-mockup-scope` (#809), `csp-embed-notes` (#810), `tailwind-v4-guide` (#811). #848 and #858 become one leaf on their row. #855 becomes one leaf on its row.
- No consumer chart. #954's hand conversion is the consumer project's own work under its decision.

## Disagreements and limits

- D1: 3a's "closes naming that chart" for #855 (F-855a). I keep it open on a needs row.
- D2: N6 stays a human step. The three locks name operator verification as the condition (4a's routine branch does not fit).
- D3: the old charts kept #852 and #789 open for parts the reports' Expected text does not ask for. I close both.
- Limits: tests and builds were not run. I did not read `build-entry.ts`, the ingest wording for #791, how captures are written for #856, or technical-seo-loop's "3b". Each is named as the first check of its leaf or fork.
