# Slot B independent opening map

Date: 2026-10-08. Destination inspected: `/home/ivan/Work/infra/tamdoma/framework`. `akrogon config` reports registered key `framework` and grounding index `docs/reference-index.md`. No A map was read. No repository/client file was edited. No authenticated or mutating API call was run. The public OpenAPI document was fetched with GET and inspected in memory, version `1.0.0`.

## Evidence tiers and scope

- **Operator**: intake in `map-brief-B.md:7-8` asks API setup through an existing mechanism, across current Formspark workspaces and blueprints. This is an objective, not evidence that the API supports every setup step.
- **Practitioner**: no named practitioner interview was supplied or conducted. Prior operator decisions below are operator evidence. Client code is inspected implementation evidence, not an interview.
- **Better-than-training**: all inspected code/contracts and official documentation below. All outside URLs checked 2026-10-08. Repository-relative paths resolve against the destination above. Client paths resolve against `/home/ivan/Work/personal/MDConsultingNY/`.
- **Model-knowledge**: no provider capability is accepted on this tier. Recommendations below are explicitly inferences from cited evidence. Remaining uncertainty is listed as fog or a required probe.

## Findings

**F1. Full API-only Botpoison provisioning is currently unsupported by the published Formspark contract.** API setup can replace manual form ID entry, but captcha secrets remain dashboard-only. Selecting a protection provider requires its secret to have already been stored on that form. No Botpoison public-key response property or captcha-secret input exists in the inspected OpenAPI. This is a material limit, not an implementation detail. Evidence: [API reference](https://documentation.formspark.io/api/reference.html), spamProtection section; [OpenAPI](https://api.formspark.io/public/v1/openapi.json), `/forms` POST request and `/forms/{formId}` GET/PATCH schemas. Botpoison's [documentation](https://botpoison.com/documentation/) and [REST verification API](https://botpoison.com/documentation/verifying-solutions/rest-api/) document challenge/verification, not management of key pairs. Search for an official management API found none. Do not infer that `/verify` creates keys.

**F2. Formspark workspace membership and paid entitlement are separate from framework workspace names.** API tokens are account-owned and can reach multiple provider workspaces. Each form operation needs an upgraded provider workspace. The operator must bind the client to a verified provider workspace ID. Evidence: [API tokens](https://documentation.formspark.io/api/api-tokens.html); [API overview](https://documentation.formspark.io/api/); OpenAPI `/workspaces` response fields `id`, `name`, `plan`, `submissionsQuota`. The analytics precedent resolves multiple GTM workspaces by Default/lowest ID (`.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md:80-99`). Copying that selection rule here could route client leads to another business. Recommendation: use the existing integration profile mechanism with explicit client/workspace binding.

**F3. The current flow is wiring, not provisioning.** `forms/formspark.md:19-31,45-55` requires an intake form ID and operator spam-state answer. It returns an entry to the caller, never writes `forms.yaml` (`:94-99`). Page assembly consumes offer-specific intake before wiring (`dev-build-astro/subroutines/phases/page-assembly.md:92-108`). Finalize merges by `(action, source)` and preserves other batches/offers (`subroutines/finalize/forms-declaration.md:62-77`). Recommendation: resolve/provision once before parallel page assembly, then keep existing wiring and single-writer finalize. Provisioning inside each page call risks one provider form per variant or parallel duplicate creation.

**F4. Existing declarations encode manual provenance and a misleading env expectation.** `forms-config.md:43,70-77` requires an existing operator intake artifact and rejects unknown fields. Its `key_env` is only a name, with no runtime env read (`:46`). Advertising blueprint `:1433-1435` nevertheless asks for `FORM_ACCESS_KEY` env storage. Management token, public form ID and Botpoison public key must be treated as different values. API setup must produce durable non-secret provenance compatible with consumers, not place the bearer token into `FORM_ACCESS_KEY` or browser markup.

**F5. “Works” currently has a protection-specific ceiling.** Validator `form-integration.md:86-89,140-145,175-186` skips live protected submissions and cannot PASS them with delivery evidence. Existing fixtures stub both Botpoison and provider traffic (`fixtures/formspark/formspark.spec.ts:21-45,69-81`). Provisioning read-back and successful stub tests cannot establish real delivery. Operator lock `issues/closed/formspark-submission-mode/chart/forks/submission-owner.md:19-21` chose deterministic tests and delivery-unverified protected forms. A stronger delivery criterion requires a new explicit decision and live-change grant.

**F6. Client installs have multiple transports and old layouts.** Read-only search found real form/forwarding source in the following client trees. No `forms.yaml` was found by `*/.spec/**/forms.yaml` enumeration. This bounded search does not establish absence outside those trees, nor that every source is currently deployed.

| Client/source | Inspected behavior | Consequence |
|---|---|---|
| `mdcny-website/website/src/components/form-elements/ContactForm.astro:25-26,97-98` and `navigation/BookCallModal.astro:33,104-105` | Native POST, public key attribute, imported SDK | Preserve protected frontend binding and endpoint |
| `mdcny-website/website/src/components/form-elements/MedSpaCaseStudyForm.svelte:7-8,689-713` | Explicit challenge, JSON submission, photo links | Adoption must account for AJAX protection and uploads |
| `corporate-site/website/src/components/form-elements/GeneralIntakeForm.svelte:217-220,268` | Custom JSON submit handler | Do not add native SDK ownership to it |
| `New Beauty Company Aesthetics Academy/src/components/sections/ContactGrid.astro:89-90` | Native POST, Astro.site redirect | Verify absolute origin and route |
| `Dr. V Wellness/src/components/ContactForm.astro:20-21` | Native POST, contact-page success query | Do not force a new status-page flow |
| `clinique-la-roya/website/src/components/sections/SectionContactForm.astro:23,51-53` | Passed/default endpoint, native POST | Adopt component input and source, not just literal HTML |
| `Archival Aesthetics/landing-pages/worker/index.ts:12,122-129,153-158` | KV storage then forwarding through env endpoint | HTML action alone does not find backend destination |
| `clinique-la-roya/landing-pages/worker/index.ts:45-52,131-152` | Prefix-specific provider destinations after KV storage | Preserve routing and separately verify provider acceptance |
| `Apollo House/landing-pages/iv-therapy-lp/src/components/form/FormLeadCapture.astro:22-23,40-41,61-62,125-132` and `src/data/landing-page.json:94-98,653-655` | Endpoint in props and content data, runtime redirect repair | Source/data reconciliation is needed before adoption |

Inventory included all text matches under the client root except dependencies, builds, env/key files, framework copies and logs. Additional docs-only matches are not assumed to be live forms. No client credentials were read.

**F7. An existing executable mechanism is available.** Integration contract `integrations/docs/integration-contract.md:18-35,54-78` supports credential profiles, command handlers, doctor and acknowledged writes. It does not require the session-exchange `auth` block. Formspark uses direct bearer auth, so blindly copying Lens `auth` would call a nonexistent exchange endpoint (`:39-52`). `integrations/docs/add-integration.md:3-15` describes adding a provider using this existing runner. An integration entry is a new provider implementation within an existing mechanism, not a new orchestration mechanism. Keep sequencing/HALT behavior in current subroutines, following `dev-lens-connector/SKILL.md:192-201`.

**F8. Current chart state differs from the brief's shorthand.** `issues/chart/form-uploads/CHART.md:6-15` still says no taken forks and lists Botpoison CSP as open. It has no handoff marker in the inspected file. `issues/chart/form-status-archetypes/CHART.md:13-24` is handed off. Existing CSP only contributes the configured Botpoison origin to script/connect directives and explicitly lacks a dedicated API host (`_shared/libraries/csp/scripts/write-policy.ts:146-157`). Treat upload/CSP ownership as unresolved until A verifies the actual leaf/landing state. Do not duplicate that work or assume it already fixes live challenge loading.

## Material forks

### D1. What does “API setup” include when protected creation cannot store secrets?

- **O1**: Automate supported discovery/create/settings, keep an explicit human secret bootstrap for protected forms. Preserves current protection. New protected forms still have a dashboard dependency.
- **O2**: Use already configured protected forms and automate adoption/read-back. Can remove repeated manual IDs and spam-state questions, but does not deliver arbitrary new protected creation. Public key must come from a durable known binding because the API does not return it.
- **O3**: Require complete protected provisioning and hold for a supported provider capability. Meets the stronger intention only after the gap is resolved. Do not promise completion against the current API.

Recommendation: present O1/O2 limits first and let the operator settle whether this fulfills the intake. No silent disabling of Botpoison or new proxy service. Evidence: F1, current library `_shared/libraries/formspark/INDEX.md:98-112`.

### D2. Which principal and client/provider workspace mapping owns changes?

- **O1**: Client-specific principal/profile with explicitly verified workspace ID. Smaller account reach, more credential setup.
- **O2**: Agency principal plus explicit workspace allowlist and client binding. Less token duplication, but compromised/misbound credentials reach more businesses.

Recommendation: whichever existing account ownership supports, never select first/name-only/lowest workspace. GET /me describes token scopes, not a user/account ID. Membership visibility plus owner-attested principal is needed. Evidence: F2; OpenAPI `/me` response and integration profiles `integrations/_internal/profiles.ts:43-59` (ambient env overrides env-file values).

### D3. What is provider form identity across pages, variants and offers?

- **O1**: One provider form per stable business purpose or offer, reused by its pages/variants. Keeps current offer intake behavior, aggregated submissions need their existing form/location/variant metadata.
- **O2**: One provider form per route/form instance. Better separation, more quota usage and migration work, potentially changes email routing/reporting.

Recommendation: preserve existing grouping during adoption. Choose the new-form rule explicitly. Names alone are not a proven unique identifier and no idempotency key was found. Replays must use persisted provider IDs and scoped read-back. Evidence: F3; offer reservation `prep/offer-reservation.md:87-90`; [API overview](https://documentation.formspark.io/api/) warns repeated POST creates duplicates.

### D4. Where should automatic provenance live?

- **O1**: Existing integration runner writes a parseable non-secret receipt at the existing intake path. Minimal caller disruption, but blueprint/schema wording must stop calling it operator-supplied, and prechecks must allow producer creation before requiring it.
- **O2**: Existing forms declaration becomes authoritative provisioned state. Less duplicate ID storage, but changes caller sequencing and source_ref contract, including strict schema and offer reservation.

Recommendation: O1 unless inspection of the actual integration save conventions finds a simpler compatible representation. Do not let both receipt and forms.yaml independently create provider resources. Evidence: F3/F4; advertising blueprint `:865,1049` currently requires intake before proceeding.

### D5. Adoption of existing resources or replacement?

- **O1**: Read current endpoints, verify account/workspace/settings, persist bindings, update only approved fields. Preserves submission history and live endpoints. Requires inventory of frontend/data/env/proxy routes.
- **O2**: Create replacements and cut endpoints over. Simplifies new-state rules, but can split history, strand old deployments, lose integrations and require manual secrets again.

Recommendation: O1. Explicitly lock fields owned by automation versus retained human/client settings. Notification lists replace wholesale, so blind “add recipient” can remove recipients. Existing custom templates/integrations should remain untouched unless selected. Evidence: F6; OpenAPI PATCH schema; [API reference](https://documentation.formspark.io/api/reference.html), PATCH and templates warnings.

### D6. Which evidence makes setup complete?

- **O1**: Provider settings read-back plus existing deterministic validation, preserving protected delivery-unverified WARN. Fits previous operator lock, cannot claim recorded real submission.
- **O2**: A separately authorized browser challenge submission and API read-back of a unique labeled marker. Proves provider storage for that tested path, changes the validator/live-traffic contract and consumes quota/notifications.

Recommendation: settle before promising “produces results”. For forwarded Worker paths, prove both local acceptance and provider persistence. Email inbox receipt is a separate criterion if requested. Evidence: F5/F6; OpenAPI submissions list excludes spam/deleted submissions. A 200 or redirect alone is insufficient under `_shared/libraries/formspark/INDEX.md:120-142`.

### D7. What exactly is fleet delivery?

- **O1**: Framework change plus representative isolated client-copy rehearsals, with inventory/adoption plan for each affected install. Proves framework compatibility, leaves actual client rollout pending.
- **O2**: Framework change and approved per-client adoption/build/deploy verification across the named fleet. Meets current-install delivery, requires destination-specific grants, credentials and installed framework updates.

Recommendation: ask for concrete fleet names and deployment scope. The brief allows client inspection only. No rollout is authorized for Slot B. Existing updater replaces framework-owned files, not arbitrary project form implementation (`admin-factory-update/SKILL.md:14-26`). Blueprint reach includes advertising `:1433-1435`, local-business `:190-194`, national-brand/ecommerce `:184-188`, global template `:106-110`, and offer-bound static/EmDash hubs (`page-assembly.md:85-108`). No-form blueprints must make zero provisioning calls. Satellite contact forms remain outside provider setup per `form-uploads/CHART.md:21`.

### D8. Does setup include autoresponders/templates/webhooks or only required form delivery?

- **O1**: Required endpoint, declared protection, agreed notifications and provenance only. Small scope, respects existing custom configuration.
- **O2**: Also configure selected outbound integrations/templates. Requires explicit values and proof of delivery to those destinations, adds irreversible visual-template replacement risk.

Recommendation: O1 unless the operator names additional required outputs. Evidence: OpenAPI form and template operations; client AJAX/photo and Worker flows in F6. Do not expand “etc.” into every supported API feature.

## Practitioner questions for A's operator round

- **Q1**: Are the currently used Formspark workspaces upgraded, and which actual account owns each client's forms? Evidence: F2. Membership/plan truth cannot be derived from local owner labels.
- **Q2**: Is one-time dashboard bootstrap acceptable for protected forms, or is complete Botpoison creation the non-negotiable outcome? Evidence: F1. This reshapes all remaining forks.
- **Q3**: Which existing forms must keep their ID, recipients, Botpoison pairing, webhook and historical submissions? Evidence: F6 and D5.
- **Q4**: Does “works” mean configured provider state, a stored real lead, or also a notification received by the client? Evidence: F5 and D6.
- **Q5**: Which fleet repositories and deployed routes are in scope, including corporate-site versus mdcny-website and landing-page Worker forwarding? Evidence: F6/D7. Similar source does not prove identical ownership or live deployment.

## Lifetime pitfalls and required design properties

- **R1 Cross-client routing**: explicit workspace/form binding with read-back before updates, not inferred by name. Avoid ambient profile credentials selecting another account. Evidence: F2, profiles.ts:43-59.
- **R2 Duplicate forms**: a timeout after POST may mean creation landed. Persist resource IDs/ownership markers before continuing, reconcile ambiguous writes rather than retry blindly. Parallel page wiring must not create. Evidence: API overview retries; F3.
- **R3 Unsafe cleanup**: deleting a form destroys its submissions. Never delete adopted production resources during rollback. New-workspace proof cannot have API-only cleanup because no DELETE workspace endpoint exists. Evidence: OpenAPI paths and [API tokens](https://documentation.formspark.io/api/api-tokens.html), dashboard-only workspace deletion.
- **R4 Drift and migration**: finalize's action/source merge appends when an endpoint changes, so old entries can remain. Choose replacement/adoption semantics before ID cutover. Preserve unrelated offer entries. Evidence: forms-declaration.md:62-77; schema provenance :68-77.
- **R5 False delivery claim**: SDK stubs, settings reads, local KV success and provider HTTP 200 are different evidence. Keep success criteria tied to the tested path. Evidence: F5/F6, INDEX.md:120-142.
- **R6 Challenge failure under CSP**: allow actual browser challenge traffic, avoid dual submit owners and verify one submission per click. Coordinate existing CSP owner. Evidence: F8; form-integration.md:55-58; Botpoison [HTML docs](https://botpoison.com/documentation/getting-started/html/).
- **R7 Credential lifecycle**: account tokens default to 90-day expiry, revocation is immediate, and token management is dashboard-only. Declare rotation owner and exact holder repo/env key. No bearer/secret keys in forms receipts, render output, URLs, argv or logs. Evidence: API tokens; secret-env/index.ts:35-60.
- **R8 Entitlement/quota/rate limits**: plan/form cap failures must identify the workspace and repair action. Shared-IP bursts can affect fleet runs. Bound concurrency and retries, preserve final problem details. No numerical rate limit was documented. Evidence: API overview rate limits; [API errors](https://documentation.formspark.io/api/errors.html) codes and workspaceId extension.
- **R9 Docs/schema disagreement**: API reference says automatic filtering is not configurable, but current spam-protection docs and OpenAPI expose `automaticSpamFilter`. Reference says notification `paused` is null, OpenAPI describes boolean for both kinds. Do not select assumptions silently. Avoid template/filter changes in minimal scope, otherwise probe with read-back. Evidence: API reference, [spam protection](https://documentation.formspark.io/setup/spam-protection.html), OpenAPI schemas.
- **R10 Long-lived fleet divergence**: snapshot update can stop on local framework edits, and source changes do not automatically alter deployed components. Record installed revision and actual deployment proof per chosen client. Evidence: admin-factory-update/SKILL.md:22-31; F6.

## Required API proofs before handoff, after needs/grants

All paths below use `https://api.formspark.io/public/v1`, JSON bodies and bearer auth privately loaded by the process. Call shapes are from the inspected OpenAPI. Nothing below was executed here except anonymous GET `/openapi.json`.

- **A1 Identity/discovery**: GET `/me`; paginated GET `/workspaces?limit=100[&startingAfter=<cursor>]`; paginated GET `/forms?workspaceId=<approved-id>&limit=100[...]`; GET `/forms/<known-id>`. Same credential profile as leaf. Record token name/scopes/expiry, operator-attested principal, workspace ID/plan, and form ownership. No customer submission payload needed. Wrong-account 404 is not proof that a production form is absent. Cursor values are opaque per [pagination docs](https://documentation.formspark.io/api/pagination.html).
- **A2 Create/read/update/delete**: in an approved existing upgraded workspace, POST `/forms` with `{"workspaceId":"<id>","name":"tamdoma-chart-proof-<unique>","description":"<ownership-marker>","notificationEmails":["<approved-test-recipient>"]}`. Record returned ID immediately. GET it, PATCH only selected supported settings, GET again. DELETE `/forms/<fixture-id>` then confirm absent with GET plus workspace listing whose visibility was proven beforehand. Same identity for creation and cleanup. Covers a single provider form, not account/team/billing setup.
- **A3 Protected setup**: on an explicitly owned disposable form, first demonstrate the expected rejection of PATCH `{"spamProtection":"BOTPOISON"}` without stored secret. Human then stores a disposable pairing in dashboard, PATCH again, GET confirms `BOTPOISON`. Obtain public key from the known pairing outside this API. Browser challenge proof is separate. Delete fixture and revoke/remove disposable Botpoison resources through a proven route. Do not create a pairing without declared cleanup. This cannot prove full API-only secret creation because that operation is absent.
- **A4 Delivery**: only after D6 permits it, submit one uniquely labeled synthetic lead to `https://submit-form.com/<fixture-id>` through the intended browser transport, including a real SDK solution for protected forms. GET `/forms/<fixture-id>/submissions` and find the marker in non-spam storage. Capture one submission, actual fields and final redirect/inline result. If inbox receipt is required, verify at the named test inbox separately. Delete fixture form and prove absence. For Worker routes, add a disposable local-storage cleanup route and inspect forwarded payload. Never use real patient/customer data.
- **A5 Replay/error/provenance**: rerun resolution against fixture and prove no second form; test missing credentials/scope/plan and ambiguous POST recovery with deterministic fixtures rather than manufacturing account errors through production writes. Exercise selected receipt/schema validation and preservation of unrelated declarations/offers. Atomic local save failure after provider creation must retain recoverable resource identity. Current schema/offer fixture contracts are cited in F3/F4.
- **A6 Conditional operations**: if D8 names templates, prove each selected GET/PUT/preview/DELETE route on a fixture and check paused state; preview proves rendering only. If D2 requires POST/PATCH workspace, approve a disposable workspace and name a human dashboard deletion owner, then authenticated listing read-back. Do not create an uncleanable workspace as the default proof. Every external CLI operation named in a leaf also needs its real call under chart-issues Take.

Proof records must include exact non-secret arguments, date/version, identity reference, target IDs, result, cleanup and limits. Disposable targets need cleanup on success and failure. A leftover fixture holds handoff. Prior no-live-protected-submission lock must be reconciled before A4.

## Human prerequisites and needs

These are pending, not discovered credentials. No request for secret values in chat.

| Code | Kind/owner | Exact action or need | Destination and done evidence |
|---|---|---|---|
| N1 | Human, Formspark account owner | Confirm business-to-provider-workspace ownership, upgrade each required free workspace through billing, grant needed membership | Recorded account/workspace binding, paid plan observed by A1. Billing/team stay dashboard-only per API tokens |
| N2 | Need, account owner | Create management token with `workspaces:read`, `forms:read`, `forms:write`; add `submissions:read` only for selected delivery proof. `workspaces:write` only if explicitly provisioning workspaces. Form deletion handles fixture submission cleanup, so `submissions:write` is not required by default | Proposed env name `FORMSPARK_TOKEN` in the declared holder repo/private env via existing profile mechanism. Name is proposed, not currently configured. A1 confirms scopes and expiry. Token creation/revocation is dashboard-only per API tokens |
| N3 | Human, Botpoison/Formspark owner | If protection is required, obtain matching public/secret pair and store secret on the target form in Formspark dashboard. Creation of a new protected form cannot bypass this | Public key in selected non-secret binding artifact. Secret remains provider-side. GET protection state plus challenge proof establishes pairing. F1 and Botpoison docs |
| N4 | Need, operator | Exact recipient, site origin, routes, per-form purpose and existing ID mapping where adopted | Existing intake/integration artifacts and forms declarations. Read-back and route checks. forms/formspark.md:26-34,67-75 |
| N5 | Approval, operator | Scoped grant naming principal/profile, paid workspace, fixture count/name/ownership marker, supported settings, quota/email effects, cleanup/recovery bounds and expiry | Authorization record before any mutating proof. Client rollout gets separate named targets. Brief forbids mutation in Slot B |
| N6 | Need, fleet owner | Selected client repos, installed framework revision, deployment credentials only for chosen rollout, approved test inbox and cleanup ownership for proxy/KV paths | Per-client target list and readiness inputs. Evidence F6/D7, updater and existing Worker code |

## Fog and handoff constraints

- Which published API capabilities are live under the intended identity remains unproven. OpenAPI GET is discovery, not an authenticated operation proof.
- Whether the provider's principal permissions restrict writable workspaces further than scopes requires the real identity read/proof cycle. Do not confuse scope reach with permitted client targets.
- No official Botpoison key-management API was found. No Formspark public-key recovery endpoint was found. Human bootstrap or an explicitly approved stronger requirement remains open.
- The form-uploads chart's actual handoff/leaf state needs verification because inspected CHART.md contradicts the supplied shorthand.
- Exact fleet/workspace/client deployment inventory is not yet owner-confirmed. This map establishes distinct source patterns, not current production behavior.

Recommended first fork: D1. It determines whether supported API setup plus explicit bootstrap satisfies the operator, before designing credentials, migration and proof work. Preserve the existing wiring/declaration mechanisms and production IDs unless the operator settles otherwise.
