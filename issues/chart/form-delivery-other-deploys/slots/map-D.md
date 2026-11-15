# Map D: form-delivery-other-deploys

Slot D, 2026-11-13. Blind map. Sources: files inspected (path and function), Formspark public docs read 2026-11-13 (URLs in F12 to F15). Facts in F6 to F10 marked [E] were gathered by a Haiku Explore run and spot-checked by me only where marked [E+]. No .env file and no token value was read.

## Findings

Gate today

- F1. The gate is `runFormDeliveryGate` in `dev-cf-workers-deploy/scripts/deploy-core.ts`. It checks `path.join(project_root, assetsDirectoryFor(worker))`, the local wrangler assets directory, and halts `FORM_DELIVERY_DIST_MISSING` or `FORM_DELIVERY_FAILED`. Its only scope test is `workspaceIsWebsite`, a regex on `project_config_path` for `.spec/workspaces/website/infrastructure/deploy.yaml`. The check itself (`_shared/libraries/form-delivery/verify-form-delivery.ts` `verifyFormDelivery`) carries no workspace logic.
- F2. Three call sites: `runBringUp` (after the join return and the `runEmdashBringUp` return, not dry run), `runReviewDeploy` (website, static, not dry run), `runGoLive` (after the join return and the unconfirmed or dry-run return, website, static).
- F3. Landing-pages create deploys on the static runtime reach all three call sites and are stopped only by `workspaceIsWebsite`. Removing that one test covers them with no new code path.
- F4. Join deploys never reach the gate: `runBringUp` and `runGoLive` return `runJoinBringUp` and `runJoinGoLive` first when `deployModeFor` (`libraries/hub-check.ts`) says `join`.
- F5. In join mode nothing is uploaded by `deploy-core`. `runJoinPrep` records the local HEAD as `candidate_sha`, the operator (or `dev-build-emdash/scripts/end-offer.ts`, `pushProductionBranch`) pushes, Workers Builds deploys, and `runJoinBringUp` only asserts the branch head, polls the deployment (`pollJoinDeployment`) and fetches route statuses. So on a join, "before any external call on bring-up" is already after the code went live. The last point before the push is `runJoinPrep`.
- F6. `runJoinPrep` already builds the candidate commit in a throwaway worktree (`buildAtCommit`, `libraries/unchanged-output.ts`: `bun install --frozen-lockfile` and `bun run build`) and already launches headless Chromium (`launchTestBrowser`) for `captureSite`. `candidateDist` is discarded in the `finally`. That dist is built from the commit that Workers Builds will build, which is closer to what ships than the local dist the create routes check (design.md "Attachment: deploy routes", Limit).
- F7. `runJoinPrep` already halts `FORM_RECEIPT_MISSING` and `FORM_RECEIPT_NOT_READY` from the offer's `form_entries` and `forms_source_ref`. That proves the receipt, not the built form or the shipped CSP.

Producers

- F8 [E]. The landing-pages blueprint (`workspaces/landing-pages/blueprints/advertising-landing-page.md`, frontmatter `phases`) dispatches `dev-cf-workers-deploy` three times: `deployment-prep`, `deployment-bringup`, `deployment-go-live`. It has no review-deploy phase. `development-forms-declaration` runs after `development-page-assembly-finalize` and before `deployment-prep`. [E+] The blueprint has no `build-verify` phase and no `forms_path` (my grep: one hit for those words, none a phase).
- F9. The merged leaf added `development-build-verify` after `development-forms-declaration` to the three website blueprints and `global/_template` because `forms.yaml` is written after the only build and nothing recompiles the CSP (design.md "Producer: compile before the build that ships"). It left `landing-pages/advertising-landing-page` unchanged on purpose. So the same producer gap is open on landing pages today. Extending the gate without the producer phase would make a compiler-owned landing page with a Botpoison form halt at bring-up with no in-blueprint remedy. Unproven for a real project: see observation P1.
- F10 [E]. Landing forms come from the same producer as website forms: subroutine `_shared/subroutines/forms/formspark.md` writes `action="https://submit-form.com/<id>"`, `data-botpoison-public-key` and the unversioned `https://unpkg.com/@botpoison/browser` script. Low confidence on the website wiring being line-for-line the same.
- F11 [E+]. EmDash projects carry no forms by construction: `dev-build-emdash/scripts/lib/convert-fit.ts` `formsFindings` refuses a project whose `forms.yaml` lists forms, and `add-offer.ts` sets `formEntries: []`. EmDash pages render in the Worker at request time and headers come from Worker code, not `_headers` [E]. The static check cannot read them. The emdash-add-offer extension runs `prep` and `bring_up` with `join_stage: draft`, which requires runtime `emdash` (`runJoinBringUp`). So an add-offer join has no form to check today. The join that carries forms is a static hub with `offer_slug` bound in the blueprint's own three deploy phases.

Formspark allowance

- F12. Docs, "Limits and plans" (https://documentation.formspark.io/troubleshooting/limits-and-plans.html, read 2026-11-13): free 250 submissions and 10 forms, upgraded 50,000 submissions per bundle and 100 forms, all per workspace, bundles never expire. Past the balance there is "a small buffer", then submissions "are held back rather than discarded" (shown under Overflow), and "past a further limit, new submissions are discarded". Buying a bundle releases held ones. No size is given for either limit. No low-balance alert is mentioned.
- F13. Docs, "Common issues" (https://documentation.formspark.io/troubleshooting/common-issues.html, read 2026-11-13): submit endpoint 402 "Workspace is out of submissions", 403 spam protection, 404 form gone. "Every accepted copy spends one submission", so bot duplicates spend the balance.
- F14. Public API (https://documentation.formspark.io/api/ and https://api.formspark.io/public/v1/openapi.json, read 2026-11-13): `GET /workspaces` returns `id`, `name`, `plan`, `submissionsQuota`. No documented field for forms count or a forms limit. `POST /forms` answers 403 for "a limit was reached". Requests are limited per IP. The API needs an upgraded workspace except `/me` and `/workspaces`.
- F15. Whether `submissionsQuota` is the remaining balance or the purchased total is not documented. Model knowledge only: the name suggests remaining. Searches run: "Formspark documentation submissions limit reached 402 workspace out of submissions", "Formspark API read workspace submissions remaining balance forms limit per workspace pricing".
- F16 [E+]. The framework already reads both numbers, at provision time only: `integrations/formspark/provision-run.ts` halts `workspace-no-quota` when `submissionsQuota <= 0` and `form-cap` when the `GET /forms?workspaceId=` count plus missing forms exceeds `FORM_LIMIT = 100`. `integrations/formspark/commands/doctor.ts` reads `plan`, `submissionsQuota` and `formCount`. Key names: `FORMSPARK_TOKEN`, `FORMSPARK_WORKSPACE_ID`. So the intake line "no key for that exists today" is wrong as written: the key and the read exist, what is missing is a threshold above zero and a reader after the form goes live.
- F17 [E]. The receipt `/.spec/shared/business/integrations/formspark.yaml` (`integrations/formspark/receipt.ts`) records `workspace_id` per entry. Live forms can sit in more than one workspace over time (the `form-cap` remedy is "create a new workspace"), so one env workspace id does not name every workspace with live forms.
- F18. Static POST is the locked transport. On 402 the visitor lands on Formspark's page, the site sees nothing, and no deploy run happens. No build-time or deploy-time check can observe a balance that runs out between deploys.

Consumers of a wider gate

- F19 [E]. `dev-cf-workers-deploy/test/deploy-core.test.ts` has cases named "outside the website workspace never invokes" that rewrite the fixture to the landing-pages config path, plus EmDash skip cases. The first group must flip.
- F20. Other callers of the three routes: `dev-build-emdash/scripts/launch-core.ts` (`runPrep`, `runBringUp`, EmDash), `end-offer.ts` (`runPrep`, push, `runBringUp`, join), `dev-cf-workers-setup/scripts/setup-core.ts` smoke bring-up (design.md "Consumers of changed state"). `satellite` deploys: not inspected which route they use. The lock says satellite forms stay as they are, so a gate with no workspace test needs proof it does not reach them.

## Forks

- Q1. What decides that the gate runs on a create deploy?
  - O1 (recommended). Runtime `static` only. Delete `workspaceIsWebsite`. Fewer parts, and any future workspace is covered by default. Risk: reaches satellite or other static deploys if they use these routes (F20), which the lock forbids changing.
  - O2. An allow-list: website and landing-pages. Keeps the regex and the next workspace ships unchecked again.
  - O3. A deny-list for satellite only, if F20 shows satellites use these routes.
- Q2. Where does the join check run?
  - O1 (recommended). In `runJoinPrep`, over `candidateDist`, before the discard, static runtime only. Zero extra builds, it is the last point before the push, and it reuses the code the create routes use. It also covers `end-offer.ts`.
  - O2. In `runJoinBringUp` over the local dist. Runs after the push (F5), so it reports a dead form that is already live.
  - O3. Both. Redundant.
- Q3. On a join, which forms fail the run?
  - O1 (recommended). Every form in the candidate dist. The hub and the new offer share one `_headers`, and a running offer's dead form is the same lead loss. Risk: a join can halt on a running offer's old defect the joining operator did not cause. That is a real defect, and the unchanged-output gate already proves the candidate did not change it.
  - O2. Only forms on the offer's own `routes`. Needs a route filter in the shared check, which today has none.
- Q4. Does the landing-pages blueprint get the producer phase?
  - O1 (recommended). Yes: `development-build-verify` after `development-forms-declaration` with the same three keys as the website blueprints. Signpost 4a, producer before check.
  - O2. Gate only. Every compiler-owned landing page with a Botpoison form halts at bring-up until someone rebuilds by hand (F9).
- Q5. EmDash.
  - O1 (recommended). Stay skipped by the runtime test, named in the report. No forms exist there (F11). When #269 lifts the refusal, that leaf owns the check, since the static check cannot read Worker-rendered pages.
  - O2. Build a request-time check now. No subject to test.
- Q6 (N9). Who reads the allowance after go-live?
  - O1. Operator only: a dashboard look on a named cadence. No parts. Formspark documents no alert (F12), so it depends on memory. This is today's state and it is what N9 says fails.
  - O2 (recommended). One scheduled read with the existing code: `integration formspark doctor` (or its read function) over every `workspace_id` in the receipts, failing below a floor on `submissionsQuota` and above a ceiling on form count. Needs a home for the schedule and a place the result reaches the operator. The read is two GETs per workspace on a key that exists.
  - O3. Read at every deploy and provision only, with a floor above zero. Cheap, same code, but silent between deploys (F18). Works as the "first cheap point" half of O2, not as a watch.
  - O4. A per-form webhook or the notification mail as a heartbeat. Cannot tell "no leads" from "dropped leads".
- Q7 (N9). Where does the schedule live, if Q6 is O2?
  - O1. A consumer-repo cron or CI job. The framework ships the command, the consumer runs it.
  - O2. The operator's machine (systemd timer or a Claude scheduled routine). One place for all clients, since receipts sit per consumer repo and the token is the operator's.
  - O3. A Cloudflare Worker cron. New deployable part and a token stored in Cloudflare.
  - No recommendation without the operator: it decides where a token may live.
- Q8 (N9). What are the floor and ceiling?
  - A floor needs the burn rate. One number for all (for example 10 percent of a bundle, 5,000) or days of runway from two reads. Days of runway needs stored history, which is a second part. Recommended: one fixed floor and form ceiling of 90, both constants beside `FORM_LIMIT`.

## Pitfalls

- R1. Gate without producer (Q4 O2) turns a silent defect into a blocked deploy with no remedy in the landing blueprint.
- R2. `buildAtCommit` output may differ from the local dist in whether `_headers` exists (it is built from committed `public/_headers`). A candidate dist with no `_headers` reports `policy_status: no_headers` and passes forms unrestricted. Same limit as the create routes, but name it.
- R3. Join halts on a running offer's old defect (Q3 O1). The halt text must say which route and that it predates the candidate, or the operator cannot tell.
- R4. Fix forward (signpost 6a): a live landing page with a hand-written `_headers` or a working form must not fail its next deploy. The check's verdict is the form outcome, not violations, so a working form passes. Prove on a real landing consumer dist before handoff (P1).
- R5. `end-offer.ts` runs join prep to end an offer. A new halt there blocks ending an offer for a form defect. On EmDash it is skipped (Q5), on a static hub it would run. Decide knowingly.
- R6. `submissionsQuota` meaning (F15). A floor on a total-purchased number never trips. Prove before any threshold ships (P3).
- R7. The held-then-discarded behavior (F12) means a 402 is not instant loss, but the size of the buffer is unknown. Do not design around the buffer.
- R8. A watch on `FORMSPARK_WORKSPACE_ID` alone misses older workspaces that still hold live forms (F17).
- R9. Spam spends the balance (F13). A burst can empty a workspace between two daily reads. The floor must leave room, and no read cadence removes this.
- R10. The Botpoison loader on pages is unversioned while the check serves a pinned 1.2.0 recording (F10, website-proof Taken round 1 item 6). Wider attachment means more sites rest on that gap. Unchanged by this chart, still open.
- R11. The form cap of 100 is read from docs and a constant, and the API has no limit field (F14). If Formspark changes it, `FORM_LIMIT` is stale and only a 403 on `POST /forms` shows it.
- R12. A scheduled read that fails quietly (expired token, IP limit) looks the same as "all fine" unless a missing run is itself visible.

## Proposed split

- L1. Create deploys (destination `dev-cf-workers-deploy` and the landing blueprint). Scope by runtime (Q1), add `development-build-verify` to `advertising-landing-page` (Q4), flip the "outside the website workspace" tests, update the scope lines in SKILL.md and the phase subroutines. No external operation: the check intercepts every host. Proof before handoff, P1 and P2.
- L2. Join deploys (destination `dev-cf-workers-deploy` `runJoinPrep`). Run the shared check over `candidateDist` (Q2, Q3). Depends on L1 only for the scope rule and the injectable seam shape, so it can follow L1 or share its leaf if small. No external operation beyond what `runJoinPrep` already calls (`githubClient.getBranchHead`, `runHubCheck`), both before the check or unchanged.
- L3. Allowance watch (destination `integrations/formspark`, N9). Floor and ceiling constants, a read over receipt workspaces, the schedule home from Q7. Independent of L1 and L2. External operations: `GET https://api.formspark.io/public/v1/workspaces` and `GET /forms?workspaceId=` with `FORMSPARK_TOKEN`. Needs the operator's answer to Q7 before a leaf.

Observations to make before handoff

- P1 (L1). Run `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist>` over one real landing-pages consumer dist with a form. It is local, free and shows whether F9 is real and whether R4 holds.
- P2 (L1). Grep which deploy routes satellite networks call, to settle Q1 and F20.
- P3 (L3). One `bun run integration formspark doctor` read (two GETs, no write, no submission spent) compared with the dashboard's remaining count, recorded as a real reply. Settles F15. A second read after one known real submission settles it without the dashboard.
- P4 (L2). One `runJoinPrep` dry observation on a static hub fixture: confirm `candidateDist` holds `_headers` and the offer's form page (R2).
