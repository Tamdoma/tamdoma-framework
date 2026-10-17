# Slot B: Greenfield IDs

Blind notes, 2026-10-17, inspected main `07eda7897`. No peer greenfield notes read and no live Google call made. Recommendations below preserve election-home Taken 1a/2a. All timings are estimates, not measurements. No recorded model-dollar costs were available.

## 1. Pick, reason and cost

**O1: Before the build, the operator creates and publishes an empty web GTM container in the client's Google account, then supplies its public ID during info-gathering. Keep GTM as the default and retain ga4-direct as an explicit override.**

An empty container is a bootstrap, not completed analytics. The framework already builds around a stable GTM public ID. Obtain that real ID before its first consumer, save it through the allowed info-gathering business writer, and use the same container for later configuration and redeploys. Include publication in the human prerequisite: the existing build gate demands that the GTM loader executes. Merely creating a container and copying its ID is not sufficient proof.

This is the simplest no-OAuth path. The operator needs a Google login and authority to create/publish within the intended GTM account. The framework needs neither OAuth nor a GA4 parent account for this bootstrap. A live website URL is not an input to the container-create body in the current resolver. Account selection and naming belong to the human task. If the account does not exist, its creation/access is a prerequisite owned by the operator, not something the existing container endpoint handles.

Info-gathering saves `gtm.container_public_id` at `/.spec/shared/business/integrations/google-analytics.yaml`. The build writes its existing `src/data/analytics.public.json` sink from that source. Do not put the ID only in a run receipt, and do not have preflight write the business file. The manual Google operation is the operator's own action, not implied authorization for a future framework API call. Before the later analytics apply run, the orchestrator still asks apply/decline and records that run's election as already settled.

For a GTM site, **the build does not need a GA4 measurement ID**. GA4 still needs one for actual tracking and the declined manual-import file. Separate these deadlines:

| Stage | Needed resource | Owner and record |
|---|---|---|
| Info-gathering, before build | Published web GTM container and its public ID | Operator creates/publishes. Allowed business writer records public ID. |
| Build | Same GTM public ID | Build reads business source and writes project sink. No GA4 browser ID is required for the GTM branch. |
| After staging bring-up, before final analytics setup | Existing GA4 property/stream, or inputs to create them | Explicit elected run can create missing GA4 resources. Declined run requires operator-created GA4 resources before generating a usable import. |
| After creation | GA4 property ID and stream/measurement identity | Analytics writer records API results in its deliverables. Parent returns those confirmed public facts to the allowed info-gathering writer before later dependent runs. Preflight remains read-only for business files. |
| Production go-live | Intended configuration published, with the appropriate existing verification | Use the original GTM public ID. No site rebuild is needed solely because the GA4 measurement ID was configured inside that same GTM container. |

The late business-record update must be an explicit info-gathering reentry with a bounded update to confirmed IDs, not a fictitious phase label or an undeclared post-apply write. The leaf must establish that reentry path. If the lifecycle cannot support it, collect operator-created GA4 IDs during initial info-gathering instead of claiming outputs.json alone closes persistence. That is a sequencing choice to settle, not an automatic runtime fallback.

**Required repair for either manual or automatic early GTM creation:** replace the resolver's coupled “all existing/all greenfield” decision with independent resource needs. Existing GTM plus missing GA4 is a normal state. Reuse the GTM container, create only missing GA4 property/stream on an elected run, and validate parent account, website URL and other external create inputs before any mutation. The current preflight instead sees the GTM ID and requires an existing GA4 property, so it cannot execute this shape.

GA4 creation may stay at the current post-bring-up apply phase. That phase is before production go-live, not necessarily “after launch.” The present stream request uses the verified workers.dev URL. Decide whether that staging URL is the intended stream metadata or whether the known production URL should be supplied. Google documents defaultUri as a domain or empty, so a publicly serving production site is not an API prerequisite established by that field. Do not widen this into URL-policy changes without a decision.

Cost: human account selection and UI work, with model-assisted intake and deterministic ID/file validation. Estimate 5–10 minutes for container creation/publication with access ready, plus 1–3 minutes for recording/checking the ID. Account access delays are unbounded. Later manual GA4 creation adds an estimated 5–10 minutes if required. No new model call is intrinsic to copying/validating the ID. Conversation model cost is unrecorded.

Retaining ga4-direct adds no new mechanism or model call. Deterministic branch selection remains tied to an explicit override. Estimate less than 0.1 minute of branch-selection overhead. Its cost is maintaining the already-supported branch and requiring a GA4 measurement ID before a direct-mode build. GTM remains the default for new sites. Removing the override is not needed to fix this chart's end-to-end apply flow.

## 2. Rejected options, reasons and costs

**O2: Framework creates and publishes the empty container before build.** Viable when early OAuth is a deliberate product requirement, but not my default for a chart that must work without OAuth. It adds a new pre-build mutation run, its explicit apply/decline election, a creation receipt, retry/recovery behavior and a transfer to the existing business writer. It must require GTM parent-account identity, client/container naming, edit and publish capability before changing Google. A later post-bring-up apply is a separate run with a new election. Decline cannot create the bootstrap anyway, so the operator UI path remains necessary.

Cost: model-guided execution around deterministic API operations and receipt parsing. Estimate 1–3 minutes for election, 1–5 minutes for API bootstrap and verification when OAuth is ready. First-time OAuth/account setup adds an estimated 10–30 minutes, excluding access delays. Model dollars unrecorded. It can break retries by creating duplicate containers or by treating an empty bootstrap publication as an already-completed analytics deployment. Choose it only if reducing repeated manual onboarding justifies this extra lifecycle, not because credentials happen to exist.

**O3: Ship without analytics, apply later, then rebuild and redeploy.** This turns one prerequisite into two build/deploy cycles and an incomplete first release. It requires an explicit analytics-absent state across provider injection and gates, creates a period without tracking, and still needs durable ID transfer through the allowed writer. Current apply-config halts on a missing ID and the runtime gate expects the declared provider to execute. Skipping those checks is not this option's implementation.

Cost: model-guided orchestration plus deterministic build/deployment/gates. Estimate an additional 5–20 minutes for a second build/deploy/verify cycle, excluding human wait. API creation still needs OAuth and parent-account inputs on an elected run. A declined run still needs manual resource creation. Model dollars unrecorded. A deliberate analytics-free launch could be a separate operator decision, but should not become the implicit result of missing IDs.

**O4: Remove ga4-direct and require GTM everywhere.** It removes a supported branch but does not produce the missing GTM ID or fix partial resource resolution. Direct-mode existing sites would need a container migration, changed injected scripts, CSP/provider review and proof against duplicate tracking. That is broader than CHART.md's destination. The operator's “maybe” is a question, not authorization to retire the mode.

Cost: deterministic single-provider selection after migration, with model-guided migration/review. Estimate less than 0.1 minute selection overhead per future run, but 10–30 minutes per existing site's migration validation, excluding resource setup and build time. Model dollars unrecorded. If explicitly selected, make migration and all reader/test changes part of a separately scoped retirement contract. Do not delete only the enum and leave old configs silently interpreted as GTM.

**O5: Create GTM and GA4 manually during initial info-gathering.** A coherent alternative if avoiding later info-gathering reentry matters more than postponing GA4. This removes mixed creation from that client's later apply, but requires the intended site URL/property settings earlier and more operator work before the site exists. It is not required by the GTM build itself. Human judgment/UI plus deterministic record validation. Estimate 10–20 minutes with account access ready, model dollars unrecorded. Prefer this over inventing a business-write exception if the lifecycle has no supported reentry.

## 3. Evidence and affected-reader inventory

All evidence below was read on 2026-10-17. Repository findings are **better-than-training: primary code** unless marked otherwise. Paths under `A/` mean `.claude/skills/arch-create-analytics-config/`, `D/` means `.claude/skills/dev-build-astro/`, and `W/` means `.claude/workspaces/website/blueprints/`.

### Deciding evidence

- **operator:** `issues/chart/analytics-apply-declined/forks/election-home.md`, Taken 1a and 2a, dated 2026-10-17. Per-run election, known public IDs through info-gathering, and no preflight business write are fixed. `CHART.md`, Destination, includes a no-OAuth branch. These favor a usable manual bootstrap and exclude credential-based permission.
- **operator:** `slots/greenfield-brief.md`, verbatim correction dated 2026-10-17, asks about absent GTM/GA4 and possibly always GTM. It opens this choice rather than settling provider retirement.
- **primary code:** `D/subroutines/analytics/apply-config.md:128–142` selects only GTM public ID for GTM and only measurement ID for direct mode. A GTM build does not read both IDs.
- **primary code:** `A/subroutines/api/check-credentials.md:125–149` classifies any supplied resource as existing and then requires both GTM and GA4 property. `A/subroutines/api/resolve-target.md:135–173` either resolves GA4 or creates GTM and GA4 together. Partial state is the missing case.
- **primary code:** `D/verification-gates.json:141–148`, `D/scripts/verify-script-execution.js:39–46,417–431` require a provider global and completed loader request during build. `.claude/skills/dev-build-emdash/verification-gates.json:213–224` delegates the same kind of check through its wrapper. A real-looking ID alone cannot prove readiness.
- **primary code:** `W/local-business-website.md:229–255` orders bring-up, analytics preflight/execute, client review, then go-live. This corrects “creates after launch” in the fork findings. `:1223` passes workers.dev as website_url.
- **primary code:** `A/kit/templates/outputs.json.j2:7–20` records created container/property/stream identity. `A/subroutines/output/write-deliverables.md:141–161` writes outputs.json but does not persist IDs in the business source. The inspected apply phase has no automatic ID-driven rebuild. This is a traced gap, not a claim about every unrelated redeploy path.
- **primary code:** `.claude/hooks/validation/business-write-gate.ts:244–262,320–338` is the actual current path. The brief's `.claude/hooks/pretool/business-write-gate.ts` does not exist. The current implementation also has a declared-business-output exception at :320. This fact does not reopen the lock: my proposal uses info-gathering and never gives preflight that exception. Project-init's later branch permits blank-template creation, not arbitrary late resource updates.
- **primary code:** `W/local-business-website.md:15–18` names info-gathering as a manual user checkpoint. Do not invent a dedicated info-gathering skill that is not present.
- **better-than-training: primary documentation:** [Google containers.create](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers/create), read 2026-10-17, takes an account parent and requires container-edit OAuth. This supports distinguishing container bootstrap from GA4/URL setup. [Google publishing instructions](https://support.google.com/tagmanager/answer/14842769?hl=en), read 2026-10-17, distinguishes saving a version from publishing it. The leaf must verify an empty bootstrap actually satisfies the existing runtime gate rather than assume create implies serving.
- **better-than-training: primary documentation:** [Google WebStreamData](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties.dataStreams), read 2026-10-17, defines measurementId and defaultUri, with defaultUri permitting an empty value. The current framework supplies website_url, but the API documentation does not establish a requirement that the site already be launched.

No external case study decides this repository's ownership boundary. API behavior is grounded in Google's primary documentation. No live operation proof was performed under this brief.

### Readers of container type and measurement identity

This inventory distinguishes active readers from declarations, producers and fixture expectations. It covers direct `container.type` and `ga4.measurement_id` references plus the inspected aliases (`container_type`, `ga4_measurement_id`, desired-state `measurement_id`, public sink key). Removing ga4-direct does **not** remove measurement-ID consumers inside GTM.

| Surface | Reader/dependency and relevant locations |
|---|---|
| Analytics requirement and provider decisions | `A/subroutines/prep/analyze-requirements.md:205,318,391`; `decisions/container-type.md:33,53,75,90`; `decisions/clarity-decision.md:52`. Explicit direct override, Clarity incompatibility, sink-key production. |
| Analytics orchestration | `A/SKILL.md:211,216–219,303,314,352,389,419`. Provider decisions, declined-GTM branch and public measurement propagation. |
| Preflight and target resolver | `A/subroutines/api/check-credentials.md:119,125,274`; `api/resolve-target.md:139–145,173`. Business measurement/property identity and resolved stream measurement. |
| Planning | `A/subroutines/planning/generate-desired-state.md:27,32,51,118,135`; `planning/plan-summary.md:98`. Desired state carries GA4 identity even with GTM. |
| Deliverable generation | `A/subroutines/output/write-deliverables.md:84,90,234,254,267`; `output/security-hints.md:68`; `output/clarity-config.md:69`. Branch output, CSP and manual-import requirements. |
| Normal manual import | `A/subroutines/apply/declined-import.md:71,78,108,148`; `A/scripts/serialize-gtm-import.js:114,151,439`. Required public measurement value and tag rewriting. |
| Offer import and tracking | `A/subroutines/apply/offer-import-preflight.md:92,124,129`; `A/scripts/prepare-offer-import.js:186–192,227,236`; `scripts/verify-offer-tracking.ts:200,318–321`. Measurement identity persists across shared offers. These remain GTM consumers if direct mode is retired. |
| Analytics completion gates | `A/scripts/verify-analytics-apply.js:144–150`; `scripts/verify-gtm-import.js:117,311,598,737–758`. Direct declined pass/no-import behavior differs from GTM. `A/verification-gates.json:11,21` invokes the verifier family. |
| Schema and reference contracts | `A/kit/config-schema.yaml:35,49`; `kit/contracts.md:171,197,272,276,307,334,336,494`; `kit/quickref.md:16,31,147,151`. Type enum, provider sink mapping and measurement requirements. |
| Analytics templates and mapping | `A/kit/gtm-templates/ga4-config-tag.json:8–9`, `ga4-event-tag.json:8,32`; `kit/templates/gtm-desired-state.json.j2:6,24–25`, `outputs.json.j2:20`, `implementation-guide.md.j2:13`; `libraries/goal-event-mapping.md:191,205`. These GA4 tags remain needed inside GTM. |
| Build route selection | `D/SKILL.md:206,320,335,370–371`; `D/kit/ownership-record.md:45`; `D/subroutines/analytics/consent-lifecycle.md:101`. Direct entry is routed and guarded, not an unused template. |
| Build providers and ID sink | `D/subroutines/analytics/gtm.md:107,111`; `analytics/ga4-direct.md:110,114,145–195`; `analytics/apply-config.md:128–142,180,205,233,290`. Direct ID is injected into gtag calls. |
| Build/runtime gates | `D/scripts/verify-analytics-id.js:65,85`; `D/scripts/verify-script-execution.js:39–46,298–319`; `D/verification-gates.json:118,141`. EmDash uses Astro verifiers and `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts`, rather than owning a new direct-mode schema. |
| Status/lead event transport | `D/scripts/generate-status-pages.mjs:173`; `D/kit/status-lead.js:33`; `D/kit/thank-you.astro:35`. Derived direct transport still needs removal/migration if the mode is retired. |
| Blueprint business-ID requirements | `W/local-business-website.md:1551`, `national-brand-website.md:1513`, `ecommerce-website.md:1443`. Require business measurement ID and obsolete stored election. Advertising offer flow consumes shared IDs through prepare-offer-import, not a separate direct-provider decision. |
| Hook contract tests | `.claude/hooks/tests/analytics-config-contracts.test.ts:119,398`; `.claude/hooks/tests/inject-context.test.ts:881–886`. Assert obsolete business election and direct provider/sink contracts. Change semantic expectations with the selected contract, not just prose. |
| Analytics fixtures | `A/test/run-fixtures.ts:218,304`; `test/fixtures/consent-jurisdiction/record-clarity-on-ga4-direct/requirements.json:3`; `scripts/verify-gtm-import.js:990,1163`; `scripts/fixtures/gtm-import/declined-ga4-direct-pass/analytics-config.yaml:2`; `scripts/fixtures/analytics-apply/{plan-only-pass,existing-incomplete-pass,declined-pass}/analytics-config.yaml:2`. Direct behavior is exercised. |
| Build fixtures and event tests | `D/scripts/fixtures/script-execution-gate/ga4-pass/analytics-config.yaml:3` and its `src/data/analytics.public.json:2`; `scripts/fixtures/analytics-id/empty-undefined-fail/analytics-config.yaml:3`; `test/mpa-navigation/analytics-config.yaml:4`; `test/lead-trigger/run.js:50`; `test/lead-trigger/e2e/distinct-ga4.spec.ts:19`. |

All table rows: **better-than-training: primary code**, inspected 2026-10-17. Data-only GTM import fixtures also carry measurement IDs throughout `A/scripts/fixtures/{gtm-import,offer-import}/`. Those are not ga4-direct readers and must not be removed merely because they contain GA4 identifiers. The unrelated CSS AST `container.type` use in dev-render-satellite is not analytics.

### Stale preconditions and docs to fix within this chart

- **D1:** `W/ecommerce-website.md:1442–1443`, `national-brand-website.md:1512–1513`, `local-business-website.md:1551`: remove stored business election requirements and distinguish build-time GTM ID from branch-specific GA4 prerequisites. Existing measurement IDs still matter for declined import, not universally for GTM build admission.
- **D2:** `W/local-business-website.md:1253,1743`, `national-brand-website.md:1178`, `ecommerce-website.md:1164,1607`: keep OAuth conditional on the elected run, but revise “creates resources after website is live” to reuse the bootstrap container and create only missing resources after bring-up. Carry the explicit handoff election.
- **D3:** `A/kit/contracts.md:61,321,345`: automatic apply when credentials exist and all-existing/all-greenfield readiness are stale under the choices. `A/SKILL.md:209,419` and `api/resolve-target.md:155–181` also describe coupled creation.
- **D4:** `A/kit/quickref.md:151`, `output/clarity-config.md:69`, `kit/contracts.md:336`: retain real measurement-ID requirements for the declined import, but explain who creates/saves missing GA4 before that run. `planning/plan-summary.md:98` cannot promise a GA4 measurement ID from a GTM-only browser sink.
- **D5:** The three website blueprints' info-gathering instructions and their handoff into development must name the human bootstrap task and published-container readiness. The apply-to-next-phase instructions must name receipt transfer through info-gathering if GA4 is created later. A sentence telling the operator to hand-edit YAML is not that writer path.

Evidence for D1–D5: **better-than-training: primary code**, named locations inspected 2026-10-17, and **operator** election-home Taken 1a/2a dated 2026-10-17.

## 4. Pitfalls and concrete removals

- **R1: Container ID exists but build still fails.** Operator publishes the empty bootstrap. Existing loader/global gate proves execution. A leaf done criterion must exercise an empty published container through this gate when authorized. Under this no-live-call brief that proof is pending, not assumed passed.
- **R2: Early GTM ID forces an impossible “existing GA4” prerequisite.** Check GTM and GA4 resource needs separately. Test GTM-existing/GA4-missing, both-existing, property-existing/stream-missing, and missing external create inputs. Resolve matching streams explicitly rather than silently accepting the first stream of the wrong property/site.
- **R3: IDs disappear after apply and a rerun creates duplicates.** Record resource identities as creation succeeds, preserve partial results, and transfer confirmed public IDs through the allowed writer. On retry reconcile exact recorded resource identity before creating again. A lost response after a remote creation requires reconciliation, not a blind repeated POST.
- **R4: Bootstrap publication trips ALREADY_CONFIGURED.** Keep an empty bootstrap distinct from a completed analytics publication. The current resolver at `:127–130` rejects a matching Tamdoma signature. Do not stamp bootstrap as a fully configured version or remove the protection for real completed configurations.
- **R5: Declined means “no Google resources needed.”** Decline prevents framework Google calls. It does not fabricate a GA4 measurement ID for serializer `:114`. Operator creates the missing GA4 resources and supplies IDs before import generation. If that human step is not done, name the prerequisite and keep the import unfinished.
- **R6: Treat a passing GTM-loader check as proof of GA4 collection.** Empty-container readiness proves script execution only. Preserve later configured-tag/analytics verification and current consent behavior. Do not claim the bootstrap collects events.
- **R7: Applying a resolved measurement ID leaves earlier desired-state tags stale.** Bind the produced measurement ID into actual desired-state tag parameters before publish, then validate. Inspect this path in the execution leaf instead of accepting a top-level ID field as sufficient.
- **R8: GA4 on a direct site is postponed past its first build.** The override still requires its real measurement ID before the build. Make the intake dependency provider-specific. Retaining direct mode does not permit an empty sink.

Evidence for R1–R8: **better-than-training: primary code**, deciding-evidence and reader-table locations above, inspected 2026-10-17. Proposed removals are recommendations, not claims that those repairs already exist.

## 5. Missing questions

- **Q1:** Is the operator willing to own empty-container creation/publication for no-OAuth clients? If not, the choice needs an early elected API bootstrap plus an explicit outcome when that election is declined. None of the options can manufacture a real Google ID without someone creating the resource.
- **Q2:** Can the workflow reenter info-gathering solely to persist newly created public IDs and then resume? This is the decisive persistence question for leaving GA4 creation later. If not, choose all required GA4 resources before build or separately settle the lifecycle change. Do not reopen the business-write gate implicitly.
- **Q3:** Should the GA4 stream describe the final production domain or the verified workers.dev staging URL currently passed by the blueprint? Resource creation does not require production launch, and calling both URLs “website_url” hides a decision.
- **Q4:** Does “always GTM” mean the default for new clients or removing a supported mode from existing projects? My pick is the former. The latter needs explicit migration scope and should be separated from this chart's apply repair.
