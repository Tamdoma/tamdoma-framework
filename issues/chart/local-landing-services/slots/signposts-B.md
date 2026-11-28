# Signposts missed angles, slot B

Evidence tiers: `ran` = I ran the command on main. `read` = I checked the cited line on main. `agent` = a Haiku reader quoted the line on main, not re-checked by me. `report` = intake text only. Paths are under `.claude/` unless they start with `issues/` or `integrations/`.

## Signposts questions the draft misses

M1. Check main before charting each report. Every report cites release c0a508e25 and main has moved.
- Evidence: #914 is fixed on main. `skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:789` builds `idPrefix = rendered-review-<networkId>` (read). Commit `2c8ca105bf` "Scope rendered-review batch IDs to the network" is not an ancestor of c0a508e25 (ran `git merge-base --is-ancestor`).
- Evidence: #940's main contributing cause is gone. `skills/admin-factory-update/scripts/run-factory-update.ts:32,66,795-860` reads the incoming ref's runner with `git cat-file blob` and re-runs it (read :32 and :66, agent for the rest). `GIT_MAX_BUFFER` is at :24.
- Consequence: close #914 as fixed and drop it from satellite-repair-loop. #940 shrinks to two items: `gitTry` (:72-88) drops `error.code`, and SKILL.md `## Transition` (:35-37) has no route for an install stuck on the old updater. No framework code can reach an already installed old updater, so the second item is one doc paragraph.

M2. Reports with a working local fix: is the local diff the candidate? The draft says "Needs: none". That is wrong for charts 1, 3 and 4.
- Evidence: all seven #936 marker strings are absent on main and the tree is clean (agent: `emulate-mobile.ts`, `mobile-hold.ts`, `SERVICES_SECTION_MISSING`, `landing_services`, `services-links`, `comp-section-services-directory`, `NOT_MOBILE`). The proven edits exist only as uncommitted changes in the Tamdoma/yale-pest-control checkout (report). All 28 EmDash reports describe a local fix in MDConsultingNY/soris-pain-vascular-institute (report).
- Consequence: add a need for read-only paths to those two checkouts. #936 says "charting adds nothing of its own", so its leaves cannot be written without that diff. Add a question: (a, rec) the local diff is the starting candidate and charting only removes what main makes redundant, (b) redesign from the report text.

M3. Recurrence after a delivered fix needs a rule. Five reports recur after a closed fix: #921 after #635, #917 after #869 (rule 1.1.0, commit `8d71bdbe06`), #924 after #404, #892 after #197, #910 after emdash-convert-fit (`issues/chart/emdash-convert-fit/INTAKE.md:31`, agent).
- Consequence: add a question: (a, rec) each such leaf first names why the earlier proof passed, and fixes that, (b) patch the new symptom. Picking (a) changes the proofs of all five.

M4. Q3's list contradicts Q3's own rule. Rule (a) charts a report that shows a wrong result or a repeated manual step.
- #929 shows a wrong result: the audit named `HeroImage.astro`, which the slow pages do not render (report).
- #931 shows a wrong result: a false regression at the top of the report (report).
- #923 shows a repeated manual step: a one-off script calling `appendCycleIdeas` (report). `skills/admin-satellite-republish/scripts/republish.ts:99` writes `ideas: []` and the CLI takes only `networkId siteId --confirm` (agent). The only caller of `appendCycleIdeas` is `dilutor-opener.ts:985` (agent).
- Consequence: under rule (a) only #896 and #934 close. See M13 for the small fixes for #929 and #931.

## Wrong splits

M5. emdash-static-parity hides a second destination. #899, #908, #909 and #911 are launch, first-boot and acceptance checks, not convert parity. #900 feeds both.
- Evidence: `skills/dev-build-emdash/scripts/launch-core.ts:226` (logo), `verify-first-boot.ts:905-926`, `content-update.ts:848` with `run-acceptance.ts` holding no `try/finally`, `test/launch-sequence.test.ts:1193-1195` (all agent).
- Consequence: move those four to emdash-launch-fleet, or that chart's gate leaf and the parity chart will both edit `launch-core.ts`.

M6. #892 and #906 are one cause, and an earlier chart already named it.
- Evidence: `skills/admin-emdash-fleet/scripts/run-health.ts:51,68` spawns each child in `site.repo_root` (read). Five children then pass `process.cwd()` to Wrangler: `health-site.ts:131`, `write-heartbeat.ts:28`, `write-health-heartbeat.ts:27`, `run-watch-install.ts:180`, `run-alert-test.ts:86` (agent). Bun loads `.env` from that same cwd (`run-health.ts:93` comment, agent). Launch writes `EMDASH_TOKEN` to the project root (`launch-core.ts:760`, agent). `appRoot` exists at `libraries/fleet.ts:45` (agent). `issues/chart/emdash-fleet-unattended/CHART.md:23` recorded it as "New seed for the operator" (read).
- Consequence: one leaf. Spawn children in `site.appRoot`. That fixes Wrangler and the token with no edit to the five children. Check at charting which other secrets the children read from the repo-root `.env`, because that decides where the one `.env` home is.

M7. #927 is not a one-skill fix, and a held chart owns the area.
- Evidence: 17 positional skills use `$ARGUMENTS` once, inside a sentence, with no labeled line (agent table). `issues/chart/skill-lane-argument-kind/` is held since 2026-09-15 with no leaf and names `admin-activate-workspace` at `INTAKE.md:28,40,110` (agent).
- Consequence: read that chart's hold reason before picking. The fix is one labeled argument line applied to every positional fork skill, not a change to one skill.

M8. #921, #922 and #925 touch a builder that satellite-content-lane changed this week.
- Evidence: commits `c97d49f444` "Share satellite allowlists and planned page inputs" and `71ea31b128` (ran `git log`). `issues/chart/satellite-content-lane/CHART.md:54` records #921 and #922 as "separate outcomes" and owns #876 (agent).
- Consequence: check that leaf's state first. If it is still open, the two charts collide in `content-weaver-contract.ts`.

## Shared mechanisms one fix could remove

M9. The EmDash kit repeats decisions the static build already made. That is one cause behind #883, #884, #893, #894 and #910.
- Evidence: `skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:91` hard-codes `trailingSlash: 'never'` and has no `vite` key, while the static template imports Tailwind (`kit/pattern-astro-config-template.mjs:24,89`) (agent). Six route files each carry two `trailingSlash: "never"` literals, four carry `new Response("Not Found", { status: 404 })`, and they share about 50 of 79 lines (agent).
- Consequence: I agree with the draft's "one kit config" leaf, with two additions. The config values come from the approved build, not new constants. One shared route helper for menus, title and 404 replaces the copies, so #883's title rule and #894 are each fixed in one place.

M10. `staticDistDir` has two opposite orders on main. #900 is a deletion.
- Evidence: `skills/dev-build-emdash/scripts/lib/convert-shared.ts:79-85` tries `dist` first. `build-seed.ts:160` and `lib/label-expectations.ts:96` try `dist-static` first. `crawl-compare.ts:228` hard-codes `dist-static` (all agent).
- Consequence: keep one function, `dist-static` first, and delete the other lookups. The report's claim that build-seed reads the wrong build does not match main's `build-seed.ts:160` (low confidence, agent).

M11. #888 is the root of the check problems in #887 and #910. Order it first.
- Evidence: `crawl-compare.ts:246` starts `astro dev` (`kit/emdash/local-dev.ts:150`). `lib/normalize.ts:84-102` exists only to strip dev-server script tags (agent).
- Consequence: comparing the production build lets that strip code be deleted. Decide the banner strip of #887 only after that, because the banner exists only in production output.

M12. Three hand-written retries exist for one failure kind. #913 and #920 would add two more.
- Evidence: liveness halts on any non-200 inside the loop (`skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts:201-214`). url-smoke requests once (`url-smoke/index.ts:161-183`). Both wrap `pinnedFetch` in their own address-failover loop (agent). The dilutor fix `07245a811b` wrote its own spacing in another skill (ran `git log`). `issues/chart/dilutor-connection-retry/CHART.md` recorded #913 as outside its list (read).
- Consequence: one small "GET until 200 within the budget, retry on thrown error or 5xx" helper beside `pinnedFetch`, used by liveness and url-smoke. Check whether the dilutor probe can use it too.
- Also missed: #913 reports a doc and code conflict. `SKILL.md:205` says a terminal failure rolls `deploying` back. `scripts/deploy-core.ts:620-631` keeps `deploy_pending.json` for reconcile (agent). The rerun reconciled correctly (report), so fix the sentence, not the code.

M13. The technical SEO reports mostly need text removed or one path declared, not new machinery.
- #926: `workspaces/website/blueprints/technical-seo-fix.md:121` is the only manual phase that asks for a log (agent, keyword grep, low confidence). Delete "and logs" from the intent. Do not add a manual branch to `validate-orchestrator-work.ts:258-273`.
- #930: `workspaces/seo/blueprints/live-site-audit.md:87` binds `outputs.deliverable_dir` in one sentence. `technical-seo-audit.md:73` names the same kind of path but does not bind it (agent). Add the bind sentence. No resolver change.
- #931: no before/after comparison code exists. `prior_audit_path` is declared in 9 subroutines and used by none, and `scripts/rank-pagespeed.ts` has no compare logic (agent). `issues/chart/seo-audit-lane/CHART.md:28` already chose to build no comparing consumer (read). The fix is one rule in the analysis text: lab numbers from two runs are never stated as a regression or tied to a commit.
- #929: one triage row for head-loaded GTM, plus "name the component from the failing page's LCP element" (`subroutines/validation/spider-findings-triage.md:151-153`, agent).
- #928: no JSON-LD required-property validator exists (agent). The re-crawl already found the error (report). Cheapest proof: the plan's proof for an added schema node is the structured-data check, not a `@type` string match.

M14. #917 and #918 are the same subject, verdict stability. Both can use the existing input-key carry.
- Evidence: photo verdicts carry by `photoInputKey`, which hashes rule text and version (`skills/_shared/libraries/satellite-review-records.ts:505-528`, agent). The variety unit has `carry_path: null` (`prepare-rendered-review.ts:348`, agent). The cap is `DESIGN_REPAIR_ALLOWANCE = 1` (`_shared/libraries/homepage-design.ts:16`, agent).
- Consequence for #918: carry a pair's verdict while both sites' build, dist and package hashes are unchanged. Do not add a second cap rule. Do not key it on the capture manifest hash, or it repeats #924.
- Consequence for #917: the rule text has no resolution or crop step (`skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:97`, agent). A rule version bump changes every `input_key`, so every photo on every live network is judged again at its next round. State that cost under Q4.

M15. #924 comes from the measurement hash covering its own source files.
- Evidence: `measurementIdentity` hashes `MEASUREMENT_SOURCE_FILES`, which includes `prepare-rendered-review.ts` (`_shared/libraries/satellite-site-capture.ts:99-102,602`, agent). Prep recaptures the peer (`prepare-rendered-review.ts:322`) and emits no unit (`:658`). Verify requires the capture manifest hash to match (`verify-rendered-review.ts:935-940`) (agent).
- Consequence: any edit to those files stales every peer on every live network. Smallest fix: peer freshness in verify uses build, dist and package hashes only. That deletes one comparison and removes the resume dead end. The alternative of opening peer units costs a review per peer per framework update.

M16. #919 can be fixed by deleting a condition and a special route.
- Evidence: `skills/design-satellite-homepage/scripts/design-prep.ts:944-949` skips the manifest rewrite when `phase_entered_at` is unchanged and no unit is new, which left a stale pending unit. `workflow/scripts/advance-phase.ts:508-517,735` closes a zero-unit manifest. `SKILL.md:54` step 7 routes zero-handoff entries around the gate through `enter-blueprint --at network-build` (all agent).
- Consequence: if prep always writes the manifest from the units it owes, zero handoffs gives `units: []`, `advance-phase` closes, and step 7's second route is deleted. Check first why the skip exists (#702 pruned dispatched handoffs).

M17. #915 and #916: nothing reads `photo-request.md` by program.
- Evidence: the only script hit is the writer (`skills/dev-render-satellite/scripts/photo-gate.ts:524-525`). The prepare loop at :533-555 runs before the reply branch at :621 (agent).
- Consequence: the draft's "one scoped write" should be the smallest of two. Either build the request from every site instead of `targets`, or skip the request write when `--reply` is given. Whether the reply half needs `prepareSiteDist` output is not established. Settle that before picking.

M18. #921: delete the fallback instead of adding a check.
- Evidence: `skills/arch-discover-providers/scripts/topic-facts.ts:469` falls back to the URL host. `skills/write-satellite-content/scripts/content-weaver-contract.ts:1435` says "No name is ever derived from a URL host", yet `verify-network.ts:632` and `assemble-page.ts:364` pass fact publishers into the allowlist as `extra` (agent).
- Consequence: make `publisher` required in citations (`subroutines/discovery/search-pools-citations.md:36`, `scripts/build-pools.ts:654`) and remove the hostname fallback. A missing name then fails at research, before writing.
- #925 depends on #922: adding `comparison` to `TOPIC_PAGE_KINDS` (`topic-facts.ts:36`) and one input to `page-kind-comparison.md` is two small edits, but the brands stay rejected until excerpt names are allowed.

M19. #891: the same single-page read sits in six list functions.
- Evidence: `skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:356-365` reads one page with a comment saying so. `listPaginated` (:178) is page-number based. `listWorkerScripts`, `listDeployments`, `listWorkerDomains`, `listBuildTokens` and `listEmailSendingSubdomains` are single requests (agent).
- Consequence: the Q5 probe should record which of those endpoints paginate, so one cursor-aware `listPaginated` closes the class.

M20. #902 and #903 belong in `proveGate` itself, and #901 depends on #902.
- Evidence: `access-gate.ts:281` counts any non-Access-redirect as passed. `:300` sets the proof with no write. The caller `run-access-gate.ts:84-85` writes after prove, the launch path does not (agent).
- Consequence: `proveGate` requires 200 on the authed probe and writes its own record, and the caller write is deleted. An expired token then fails with a true reason, which is half of #901. #904 (low confidence): `launch-core.ts:1308` looks for a registry only beside the deploy config, while the report's registry is in `.spec/shared/infrastructure/`. Fix the default lookup, not the doc flag.

M21. #935 needs no CSP or 304 probe.
- Evidence: `skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:34-39` forwards the request as is and copies the upstream headers (agent).
- Consequence: in review mode, forward the request without `If-None-Match` and `If-Modified-Since`, and answer rewritten HTML with `cache-control: no-store` and no `etag`. That covers both directions the report asks for. Check that the deploy header checks in `deploy-core.ts` accept `no-store` on review HTML (not inspected).

## Confirmed still open, with the smallest fix

M22. #911 is red on main.
- Evidence: ran `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` through the reader: fails at `:1194`, `Received: undefined` (agent ran).
- Consequence: delete the doc-row assertion. It checks wording that commit e52c06553 removed on purpose. A red test on main is also a merge-gate question, outside these nine charts.

M23. #933 and #940 are one small leaf in one skill.
- Evidence: 14 sites concatenate stdout and stderr under `skills/admin-factory-update/test/` (agent, listed by grep). `failBoth` (`run-factory-update.ts:60-63`) now writes stderr only, so the name is stale (agent).

M24. #912 is not a duplicate of the waiting #708 leaf.
- Evidence: `issues/chart/independent-fixes` covers closure reading the writer file (agent). `pair` is set only in `skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:358-379`. The mockup side uses `writer-extractor.ts`. `matcher.ts:24` checks label and body anywhere in the page, with no adjacency (agent).
- Consequence: have the mockup writer extractor call the same `labelBodyPair`. Accept the loose match knowingly.

## Facts that touch the locks

M25. #936 (not arguing it).
- `skills/_shared/scripts/batch-size-fit.ts:67-74` always writes `mode: 'blueprint'` with a phase. The phase-sequence rule passes `mode === 'direct'` (`hooks/infrastructure/enforcement/rules/phase-sequence.ts:30`). No hook rule names mini-blueprint (agent). So item 4 is "emit the mode the walk uses", and it lands in the shared batch-lane that five skills call.
- `skills/arch-research-keywords/scripts/keyword-research.ts:361-362` tolerates a missing `geo-areas.md`. `skills/arch-create-wireframe/scripts/verify-section-traceability.ts:125` fails on it at finalize. No creator of the file was found in the four skills searched (agent).
- Item 5 (guarantee wording) names no framework file. It is a Yale business record, so under Q4 it is recorded only.

M26. #938 (not arguing it).
- The unlocked background shows the orchestrator-write guard blocks every writer except the owning skill on `meta-mapping.md`, and `planning-ecommerce` requires `page_plan_path` and `wireframes_path` (report). So the targeted path must be a route of `test-audit-technical-seo` whose inputs are only the named rows.
- Commit `e5229aeda3` made `meta_mapping_path` the build's bound source and dropped the prepass meta-lookup step (ran `git log`). Check that Korvat's hand-edited `meta-lookup.json` workaround still describes main before using it as evidence.

## Inputs
Read in full: the draft, both seed files, all nine INTAKE.md files. Code facts came from three Haiku readers with path:line. I re-checked the lines marked `read` or `ran`. Not read: tests, `.env` files, the two consumer checkouts.
