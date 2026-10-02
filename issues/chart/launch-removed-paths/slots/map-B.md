# New seeds: territory map B

The two seeds identify different defects in merged dependencies. There is also a confirmed empty EmDash unchanged-output proof that a status-only fix would leave behind. Fleet backup's current failure belongs to the existing capture-hang chart (#113). Recommend two new charts, for #119 and #120, plus continued work in #113. All fixes to merged work are new leaves. Resume the failed consumers at `check.fix` after their prerequisites land.

## Findings and owners

### F1 · #119: launch omits receipt-declared deletions

**Cause.** `.claude/skills/dev-build-emdash/scripts/write-profile.ts:520-535,633-635` replaces a data-backed static about page with collection routing and deletes `src/pages/about.astro`. The receipt records that deletion. `scripts/launch-core.ts:587-599` reads only `written_paths` and passes only those paths to `commitExactFiles`. The helper at `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:195-200` stages and commits exactly the supplied paths. It cannot commit a deletion it was never given.

**Real proof.** Under `issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/run1-launch-core-removed-paths-mismatch/`, `mismatch-stale-about-route.log:4-15` shows the pushed tree still containing about.astro, its unstaged deletion, its presence in `removed_paths`, anonymous `/about` returning 200 with zero bytes, and the stale layout throwing on missing SEO. `first-boot.log:4-8` records `FIRST_BOOT_COLLECTION_DRIFT` and the canonical mismatch. `evidence/conversion-receipt.json:110-130` records about.astro alongside removed dist artifacts.

**Owner.** Merged `emdash-launch`, whose `state.yaml:2` is `merged` under `issues/open/emdash-cms/emdash-build/`. Its brief criterion 4 explicitly names a written-path-only commit (`brief.md:33-34`). The defect therefore includes an inadequate original contract, not merely an implementation departing from that sentence. A new fix contract must cover the conversion's complete committed change. Do not reopen or rewrite the merged leaf.

**Fix outcome.** Launch commits receipt-declared writes and tracked removals in the same scoped conversion commit. A real temporary Git repository proves the removed static route is absent from the resulting tree, unrelated changes stay out, and the launched `/about` uses the collection route. Preserve the Access gate, import verification and token boundaries. Rerun first-boot using the original about-containing fixture.

**Material forks.** No new product choice is needed for this fix. Exact conversion scope and first-boot behavior already define the outcome. Receipt parsing, Git membership and repeated invocation are implementation questions, not grounds for an operator interview about whether deletions should count.

**Practitioner questions.** Does the commit prove the complete conversion rather than only files that still exist? Are removals tracked in Git, merely cleaned build artifacts, or already committed during recovery? Does a real Git test catch the omission rather than just assert the argument passed to a fake commit helper?

**Pitfalls.** Blindly appending every `removed_paths` string is insufficient: the recorded receipt includes dist files, and other projects may ignore those files. Use actual Git membership and preserve tracked removals without trying to stage nonexistent untracked cleanup artifacts. Filtering to existing filesystem paths would recreate this defect. Do not broaden to `git add -A` over the project. The report's “run 1 criterion 1” is a U7 substep, not leaf criterion 1. The blocked leaf obligation is principally criterion 10's real hub run. Removing about.astro from the fixture hides the source rather than proving this repair.

### F2 · #120: bring-up applies published-route liveness to a draft

**Cause.** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1442-1456` puts the joining offer and existing offers into the same required-200 set. `runJoinBringUp:1739-1765` applies it before publication. The kit's `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro:35-56` queries the recorded entry and returns 404 when no publicly visible entry is returned. The failed leaf's locked order creates a draft, deploys its routes, compares the signed preview, and only then publishes (`design.md:232-244`; `plan.md:38,46-49`).

**Real proof.** In `emdash-offer-join/implementation/hub-run/join-spec-evidence/`, `workers-bring-up.json:7-33` records deployment `7790dcdd-f7ed-41b1-be78-58663647f4f8`, three autumn-promo routes at 404, the existing spring-sale routes at 200 and setup at 200. `workers-deploy-error.json:3-9` identifies those draft routes as the failure. This is a lifecycle mismatch, not evidence that another delay would make the draft public.

**Owner.** Merged `offer-join-deploy`, confirmed at `issues/closed/landing-multi-offer/offer-join-deploy/state.yaml:2`, owns join bring-up and its route-status policy. The route template's draft privacy should remain intact. Any new producer/consumer interface also needs a named producer: the add-offer orchestration in the still-unmerged consumer. Do not make a new fix leaf depend on that consumer first merging, which would create a cycle.

**Fix outcome.** Distinguish deployed route readiness from published public content. Existing running offers and static joins retain their required liveness. Draft routes cannot pass anonymously by exposing draft content. Signed preview fidelity still blocks publish, and anonymous served checks still block completion afterward.

Research: better-than-training · [EmDash maintainers, Querying Content](https://docs.emdashcms.com/guides/querying-content/) and [Preview Mode](https://docs.emdashcms.com/guides/preview/), read 2026-10-02 · Ordinary rendering sees published content, while a valid token authorizes the matching draft · Preserve draft privacy and compare before publish. These current docs explain the mechanism, but do not substitute for a probe against the exact pinned version used by the hub.

### F3 · #120's related join guarantee: prep succeeds without comparing existing EmDash routes

**Cause.** `deploy-core.ts:1617-1622` captures the live and candidate static dist directories. `unchanged-output.ts:139-152` discovers only emitted HTML files. EmDash renders content at request time. `compareSites:709-710` records known routes absent from both captures as `notBuilt`, rather than a comparison failure. The concrete result is a successful prep with none of the existing EmDash pages compared.

**Real proof.** `emdash-offer-join/implementation/hub-run/join-spec-evidence/unchanged-output.json:2-9` says `pass: true`, `routesCompared: 0`, with setup, spring-sale and its alt variant in `notBuilt`. The report independently records this at `implementation/report.md:158`. The report's later before/after running-offer captures do not establish the pre-push gate.

**Owner and contract.** `offer-join-deploy` owns `runJoinPrep`, `captureSite` and `compareSites` (`issues/closed/landing-multi-offer/offer-join-deploy/design.md:93,97`). The consuming leaf repeats the binding guarantee that existing rendered pages and loaded assets remain unchanged (`emdash-offer-join/design.md:9`). This is distinct from F2 and should be a separate fix outcome, carried into the #120 chart because it is another confirmed failure of the same EmDash join integration.

**Fix outcome.** Compare each required existing route in both actual runtimes before the production push, with normalized HTML and loaded response bytes preserved. Missing required-route evidence is a failed proof. Do not replace this with a numeric minimum-route-count gate. A changed existing page or loaded asset must prevent approval, and the faithful two-offer case must pass.

**Practitioner questions.** What content and bindings does the candidate runtime read? Are both versions rendering the same approved content snapshot? Can the candidate be exercised without mutating the live site's data? Does an absent required route fail, including a gate that discovers no HTML?

**Pitfalls.** Allowing draft 404s fixes F2 but leaves F3 untouched. A post-publish comparison discovers damage after the pre-push guarantee has already failed. Recorded comparator fixtures can prove comparison logic, but cannot establish that SSR capture is wired to the real runtime. Do not use production D1/R2 as disposable staging resources.

### F4 · Fleet backup: a required capture test fails on both leaf and base

**Current failure.** `issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/state.yaml:34-38` records a blocked `check.fix`: capture failed on the leaf and detached base ab700d4cc. The decisive repeat is `implementation/report.md:194-210`: the whole deploy-core test file exited 1 on both trees with 238 pass and 1 fail. Different fixtures failed: 07-changed-js-file on the leaf and 13-wrong-sitemap-host on base. A targeted 04 fixture passed. The initial interrupted base run and a wrapper reporting exit 0 despite a failed test are weaker evidence and must not be presented as completed green runs.

**Earlier fleet repairs are not the current cause.** `review-B.md:320-334` resolves F1–F8 and retains only N1 as nonblocking. `review-A.md:65-76` agrees on the integrated hook repairs. `review-B.md:343-353` then records the red required framework gate. The earlier settings/edit blocker and env-template instruction blocker were resolved (`review-B.md:101-103,228-230`).

**What is established.** The failing capture code is outside the fleet leaf's diff. `unchanged-output.ts:527` is the reported viewport await, with a closed page/context/browser message after the test timeout and dangling-process kill. That tail does not establish the original stall or prove a spontaneous Chromium crash. Source inspection also finds swallowed body errors and pending body collection (`:507-534`), server acquisition before browser cleanup ownership (`:584-595`), and server close sequenced after an awaited browser close (`:605-606`). These are relevant trace points, not a proven explanation of this particular stall.

**Coverage by #113.** Yes. `issues/chart/capture-hang/INTAKE.md:19-34,49-53` describes the same gate-wiring family, changing failed fixture IDs, isolated passes and the same capture implementation. `CHART.md:9-11` already has browser-coverage and capture-bounds forks, both untaken. Add this stronger leaf/base evidence to that territory rather than creating another capture chart. Its merged code owner is also `offer-join-deploy`.

**Lock conflict to correct before handoff.** #113's existing destination says “within budget” and capture-bounds asks for bounded waits. The current no-clock/no-watchdog/no-elapsed-trigger lock forecloses turning those phrases into new deadlines. Trace completion, failure and ownership events first. The remedy must follow the evidence, preserve the asset guarantee and release owned resources, not raise a timeout, retry until green, or cap repairs.

Research: better-than-training · [Playwright Browser lifecycle](https://playwright.dev/docs/api/class-browser#browser-event-disconnected) and [Page crash events](https://playwright.dev/docs/api/class-page#page-event-crash), read 2026-10-02 · Disconnection can mean intentional closure or crash, and page crashes cause operations to throw · Record lifecycle ordering before labeling the closed-target tail a crash. These events provide diagnostic evidence, not a cure for an unexplained wait.

## Material operator forks

### Q1 · What proves the newly deployed draft is ready before publish?

- **1a (recommended)** Bring-up validates a declared, verified draft stage: anonymous draft routes must remain private, existing running routes remain live, and the existing next phase proves signed preview fidelity before publication. The producer of the stage and its receipt/entry read-back must be explicit. A missing route can still return 404, so bring-up success alone does not prove rendering.
- **1b** Bring-up also checks signed draft rendering on each joining route, before the existing preview comparison. This catches missing deployed routes earlier, but introduces preview authority into deploy and repeats some proof. Define token handling and the producer interface before contracting it.

Both options preserve published-route 200 checks afterward and the static join contract. Reject a global “EmDash may 404” rule or treating draft routes as optional. `deploy-core.ts:1458-1466` already promotes emitted optional routes back to required, so merely renaming these routes optional is not even a complete remedy. Publishing before preview violates the current locked order. Check the policy's effect on the existing off-site end-offer deploy path (`brief.md:62`) rather than assuming every joining route is always a draft.

### Q2 · How should the pre-push gate render an EmDash candidate?

- **2a (recommended to probe first)** Run the live-commit and candidate builds through an isolated local EmDash runtime with the same verified content/media snapshot. Compare the required routes and loaded assets before push. This avoids introducing a hosted staging lifecycle if local execution proves the deployed rendering contract sufficiently.
- **2b** Use an isolated Cloudflare preview runtime with separate data/media resources and the same snapshot. This offers closer platform fidelity, but adds provision, binding, credential and cleanup obligations. No production data may be changed by the proof.

Neither method is yet proven by the inspected gate artifacts. Do not promise either in a leaf until its real operation probe succeeds. Local-versus-deployed fidelity is the material choice, not whether empty comparison can pass. Keep this as a separate #120 fix outcome from Q1.

Research: better-than-training · [EmDash deployment guide](https://docs.emdashcms.com/deployment/cloudflare/), read 2026-10-02 · Named preview environments need their own bindings and resources · Hosted preview is not just adding a hostname, and resource isolation must be demonstrated.

### Q3 · Which #113 cases need a browser for their named guarantee?

- **3a (recommended)** Keep real browser integration for loaded-asset discovery, URL/dist equivalence and representative runtime wiring. Exercise pure comparison and normalization cases with captured data where their obligation does not require another browser. Name the surviving real proof for each moved case.
- **3b** Keep real browser capture in every gate-wiring fixture. This retains the present scope but requires fixing its lifecycle and resource ownership without relying on isolated reruns.

This is the existing browser-coverage fork. Do not choose fixture coverage solely from runtime or fixture counts. Its decision cannot remove proof of responsive or script-loaded assets.

### Q4 · After tracing the stall, who owns capture resources?

- **4a** Keep per-capture browser ownership and repair the traced failure/cleanup path. Prefer this if the trace identifies a specific await or leaked resource and shared process ownership would add complexity.
- **4b** Share a browser within the suite/run and create isolated contexts for captures. Prefer this only if tracing establishes repeated process creation/resource pressure as a cause. Context isolation is documented by Playwright, but it does not prove this will fix the stall.

No recommendation between these yet. The existing chart itself carries “stage trace first” (`capture-bounds.md:6-8`). Collect stage entry/exit, response completion/errors, page/browser lifecycle and cleanup ordering under the failing whole-file context. Do not add a timed watchdog to compensate for missing evidence. A machine-only prerequisite remains possible, but no inspected trace establishes one or justifies killing unrelated browser processes.

## Split and delivery order

| Leaf | Chart and source | Independently checkable outcome | Code owner and dependencies |
| --- | --- | --- | --- |
| L1 · launch conversion commit | New chart for #119 | Receipt-declared tracked deletions reach the commit and original-fixture first-boot passes | New fix for merged `emdash-launch`. Independent of L2/L3 implementation. |
| L2 · staged join liveness | New chart for #120 | Draft-stage join can reach preview without weakening existing/static/published-route checks | New fix for merged `offer-join-deploy`. Settle Q1 and name any producer adaptation needed when the consumer resumes. |
| L3 · EmDash unchanged-output proof | Same #120 chart, carrying F3 | Existing required routes and loaded assets are actually compared before push | New fix for merged `offer-join-deploy`. Settle Q2 and complete its operation probes. Independent product outcome from L2. |
| L4 · capture failure | Existing #113 chart | Traced capture failures propagate correctly and owned resources are released while loaded-asset proof remains | New fix for merged `offer-join-deploy` after Q3/Q4 and stage evidence. Fleet waits on this outcome. |

L1, L2 and the investigation/design of L3/L4 can proceed in parallel in isolated worktrees. Shared files require integration review, not an invented dependency. L3's actual capture proof depends on a functioning capture path. Every leaf still needs a complete green `framework:verify` at merge under taken 2c, so the current capture failure may block any of these deliveries. Prior isolated passes or the earlier 72-step measurement cannot waive that barrier. Prioritize #113's trace because it affects delivery across the batch.

The operator owns charting and issue artifacts. Implementers change code, tests and their named docs, never `issues/`. The operator records any required contract refinement outside the implementation branch. `failed-leaf-routing/fix-routing.md:15-18` binds new fix leaves and resumption at the failed phase. No merged leaf reopens.

## Resume the consumers

- **R1 · emdash-offer-join.** After L1/L2 and the nonempty pre-push proof are merged and integrated, the operator restores `check.fix`, for example `akrogon phase emdash-offer-join check.fix` without a slot. The seat integrates the fixed dependencies and performs any explicitly contracted producer adaptation in its own scope. D14 still forbids fixing the merged owners inside this leaf (`plan.md:51`).
- **R2 · U7 proof.** Both previous hubs were deleted with listing proof (`implementation/report.md:163-165`), so their receipts cannot resume against nonexistent resources. Provision a fresh hub using the original about-containing fixture, not the run-2 workaround. Prove launch/first-boot, the existing-offer baseline, draft join readiness, signed preview comparison, publish and anonymous served fidelity, then end the second offer with `gone`. Keep criteria 10 and 12's receipts, manifest reads, traces/captures and cleanup listings. Any later repair requires final-commit proof. Existing criteria and checks remain blocking.
- **R3 · emdash-fleet-backup.** After #113's remedy lands, the operator restores its recorded failure phase, `check.fix`, and the seat integrates the fix, confirms the relevant changed proof, and follows normal review/merge routing. Its functional repairs remain intact. The merge seat fetches/rebases and runs every configured check plus the complete framework gate before push. No backup-owner repair or criterion waiver follows merely from the failure being red on base.

## Probe and handoff limits

Existing artifacts establish real failures and cleanup, not successful repaired operations. Before contracting an external operation, record a real call with the leaf's identity, exact method/CLI and inputs, pinned version, date, observed result, cleanup and proof limits. L1 needs the real committed/deployed deleted-route result. L2 needs draft anonymous behavior, matching signed preview behavior and later public behavior on the actual hub. L3 needs its chosen runtime/binding/data-isolation path. Keep bearer preview tokens and credential values out of model-visible evidence. Credentials come from the existing registry/client env names, never from account-label guesses.

No external mutation, suite run, lifecycle transition or issue edit was performed for this map. No peer map was read. Remaining uncertainty is the #113 stall mechanism, the Q1 stage interface and the Q2 runtime proof. Those hold the relevant handoff rather than being left for an implementer to guess.
