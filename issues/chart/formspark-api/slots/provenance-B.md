# Blind provenance/mechanism notes, Slot B

Date: 2026-10-08. Reviewed provenance Question/Carries and related Taken sections only. No A notes read. Only this return file changed. No .env values read, credential reveal, authenticated provider request or mutation performed.

## Q1. Where do token and authoritative agency current/pending state live?

### 1. Pick, reason and cost

**Pick: existing integration runner in each consumer, using one owner-held credential through the existing ambient profile mechanism and one explicit absolute path to agency state.** Do not assume the framework checkout is the running repository.

Proposed holder: operator-managed private `/home/ivan/Work/infra/tamdoma/framework/.env` entry `FORMSPARK_TOKEN`. Every participating build process receives that same entry privately in its startup environment. The new Formspark integration profile declares `credentials.api_key_env: FORMSPARK_TOKEN` and uses ambient input, like the inspected Lens profile. This is a proposed startup prerequisite, not something the current consumer install automatically supplies. Never have an agent print/source the entire .env or copy it into generated projects. Operator owns loading/reloading the named credential into build processes and rotation.

Proposed agency state: `/home/ivan/Work/infra/tamdoma/framework/.spec/shared/business/integrations/formspark-agency.yaml`, reached through a declared non-secret setting such as `settings.agency_state_path_env: FORMSPARK_AGENCY_STATE_PATH`. Every consumer receives the same absolute path. The holder repo/path is a recommendation to confirm, not a hardcoded assumption inside shipped code. An absent path/record halts with the owner bootstrap step. No consumer-local current/pending fallback.

This uses existing profiles/settings and an existing protected .spec artifact area. It adds a provider record/schema, not a service, global daemon, new credential store or new generic state framework. I did not find a general machine-wide integration state store in the inspected integration/workflow/skill code. Reusing orchestrator state or another provider's registry would give this state the wrong owner.

Integration commands own parsing and serializing that agency record. A shared lock on its canonical path serializes form-cap selection, form creation/read-back and rollover across consumer repos, not just page batches. Use atomic file replacement for durable saves, with a unique temporary file per operation. Existing Lens atomic-save code is a precedent, not a safe cross-process lock by itself. Release the lock when waiting for human upgrade, having durably recorded pending; resumed commands acquire it and reuse pending before any new POST. Keep current and old form assignments unchanged until pending is verified upgraded and usable. Submission exhaustion stays a replenishment halt under Taken.

Cost: participating processes need credential and state-path bootstrap once, and running processes need reloading during rotation. This works on the chosen shared filesystem. A second machine without that file/lock is a different deployment requirement, not permission to invent synchronization or independent agency records. Provider POST timeout/save-failure recovery still needs an explicitly proven reconciliation rule.

### 2. Rejected options

- **A token and current/pending copy in each consumer .env/.spec:** ordinary local credential use is supported, but copies do not implement the taken single authority. Tokens drift at rotation and state diverges at rollover. Reject as authority design.
- **Runtime state in integrations/formspark/config.yaml:** config is shipped framework-owned definition, not durable consumer/agency state. Local edits can block or be replaced by framework updates. Keep config declarative and state in protected .spec.
- **State in consumer .temp/integrations/formspark:** runner scratch is local to its cwd. Different consumers get different directories and scratch is not a durable agency authority.
- **Implicit ~/.config or XDG store:** no general implementation was found to reuse. A new hidden storage/credential mechanism contradicts the requested constraint and makes selection implicit.
- **Execute all work from the framework checkout with no project contract:** runner selects registry/artifacts by cwd. That would miss consumer versions and can write receipts in the wrong repo. An explicitly designed holder-side command with an exact consumer target is an alternative only if operator prefers it; it needs more target/save/proof contracts than ambient profile plus shared state.
- **Automatic Portal vault reveal as credential bootstrap:** inspected command returns revealed values in its result. It does not prove private env installation or safe no-output saving. Do not add credential retrieval scope merely because a vault tool exists.
- **Shared env_file path directly in copied config:** existing parser supports path.resolve semantics, so an absolute file could work technically. Reject as default because per-install config edits conflict with snapshot ownership or embed a machine-specific path in shipped config. Ambient profile is already used by Lens. If selected instead, its single holder path and update-preservation contract must be explicit.

### 3. Evidence, tier, source, date

All repository paths relative to `/home/ivan/Work/infra/tamdoma/framework`; inspected 2026-10-08.

- **Operator:** provenance Question/Carries states builds run in consumer repos. Account-binding Taken requires one authoritative agency record and serialized rollover, but leaves token holder open. Coverage Taken limits delivery to new blueprint builds and excludes current client migration.
- **Better-than-training:** `integrations/_runner.ts:63-73,93-123,169-172` uses running repoRoot for registry/profile and local .temp artifacts; command handlers receive resolved envValues and settings.
- **Better-than-training:** `integrations/_internal/profiles.ts:24-28,43-59` resolves env_file relative to running repoRoot, picks profile from explicit flag/ambient/default and lets ambient values override file values. Documentation `integrations/docs/integration-contract.md:18-35` names the supported mechanism and credential/settings indexing.
- **Better-than-training:** consumer `/home/ivan/Work/personal/MDConsultingNY/clinique-la-roya/integrations/_internal/profiles.ts:24-28,43-59` has the same local resolution; its `integrations/lens/config.yaml:4-8` declares ambient credential names without env_file. Its `.env.example:17-29` lists Lens/Portal names. No secret values were inspected. These establish an installed mechanism, not actual credentials or inherited startup environment.
- **Better-than-training:** `admin-factory-update/scripts/run-factory-update.ts:290-310,321-338` excludes top-level .spec/issues but owns release files elsewhere. Thus shipped integrations definitions/scripts update; agency data in the proposed protected .spec holder stays outside that ownership. `scripts/root-files.ts:14` lists special merged root files and does not make integrations config a consumer-state exception.
- **Better-than-training:** `dev-lens-connector/scripts/libraries/review-state.ts:214-216` writes a temporary file then renames. It is an atomic-save precedent, not an inter-process serialization guarantee.
- **Better-than-training:** `integrations/portal/commands/pull-client-credentials.ts:36-49` reveals and returns credential values; no private save contract is demonstrated.

No practitioner interview or model-memory provider claim is used. Proposed locations are design choices, not existing configured state.

### 4. Pitfalls and what removes each

- **R1 Consumer uses wrong/local token:** explicit profile and owner-supplied ambient credential, doctor verifies effective scopes/visibility before writes. /me cannot identify account, so record owner attestation rather than claim token name proves principal.
- **R2 Independent rollover:** all consumers canonicalize and lock the same declared agency record. Two consumer processes at the cap must produce one pending ID; resume reuses it. Atomic rename alone is insufficient.
- **R3 Update overwrites live state:** keep runtime record and per-build receipts in protected .spec. Prove a consumer snapshot update preserves them and delivers integration code/env-name declarations. Do not edit shipped config locally for runtime IDs.
- **R4 Missing startup propagation discovered during build:** needs sheet names operator, holder, credential env and state-path env. Proof runs from two isolated consumer cwd roots with the same effective inputs and shared disposable state, without printing secrets. Presence alone is not effective-identity evidence.
- **R5 API creation lands but response/save is lost:** persist operation intent/ownership marker before POST, reconcile uncertainty under the shared lock before retry. Marker/name is not authority to choose arbitrary resources. If outcome cannot be established, halt with recoverable intent and owner repair rather than repeat POST.
- **R6 Secret rotation leaves old running processes:** owner installs replacement through a proven private save, reloads participating processes, proves scopes and visibility, then revokes old token. No scripts dump the holder file. Every secret-saving operation needs its scoped grant and preservation/no-output proof.
- **R7 Second-machine scope accidentally introduced:** record one-machine/shared-filesystem bounds and stop if the target lacks the declared authority. No distributed service added under this fork.

### 5. Questions this fork does not ask

- Which owner-held repo/path is the actual authority, and how are the chosen agent launch processes supplied/reloaded with only the needed env entries? The mechanism exists, startup propagation is not established.
- Are builds required on another machine or hosted runner? That changes shared-path/lock sufficiency.
- Which already-installed locking primitive will the implementation use, and can its real CLI operation be proven before handoff? The required function is settled; a new generic locking framework is unnecessary.
- Which operations retain their recorded pending state after a failed API/save step, and how does the owner reconcile an ambiguous POST without arbitrary name selection? Exact API lifecycle recovery needs its own proof.

## Q2. Where do form IDs and protection evidence live, and when is provisioning done?

### 1. Pick, reason and cost

**Pick: the Formspark integration is the sole provisioner and receipt writer; existing forms/formspark remains the wiring subroutine; provisioning happens once in a single-writer preparation step before page batches and before any missing-intake precheck.** Extend an existing relevant preparation subroutine/route, not a new top-level workflow. Provision only when the build's declared page/form inventory contains Formspark forms. No-form controls perform no provisioning.

Keep the existing source_ref paths for minimal caller disruption: shared `/.spec/shared/business/integrations/form-access-key.txt` and offer-specific `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`. Replace operator-entered content with a schema-parsed machine receipt at those paths. The filename need not dictate format. Existing intake has no pinned parseable shape, so define one canonical shape and update callers/validation/prechecks together rather than support silent guess-parsing.

Receipt entries need stable logical form key, client/owner, provider form ID, verified workspaceId, Botpoison public key when selected, and provisioning/protection status. A file can contain more than one logical form entry when the selected identity rule requires it. A non-secret pending entry preserves a created ID across the dashboard pause; it does not count as ready. After the paste, PATCH and read-back confirm BOTPOISON, then integration marks that entry ready. Never store Botpoison secret or bearer token in the receipt. One pair per client is carried as an approved public-key binding, not something recovered from Formspark's API.

Page workers consume ready entries by stable key and pass form_id/source_ref/public key plus verified protection state to shared wiring. Replace its repeated dashboard-state question with the selected setup/read-back contract. Wiring returns forms-config entries; finalize remains the sole forms.yaml writer. forms.yaml references the receipt, while the receipt is authoritative for provisioned provider resources. Do not let forms.yaml independently create resources.

Cost: old “operator intake” wording and presence-only gates must be corrected in schema/validator/blueprints/offer-reservation callers. Website blueprints need the same explicit non-offer receipt resolution; API creation alone does not supply caller data. Identity/granularity of logical forms is still open and must be settled before receipt schema is final. Existing clients stay outside this migration, so do not add an unrequested legacy-shape fallback.

### 2. Rejected options

- **Provision within every forms/formspark page call:** parallel pages/variants can create duplicates and repeat human pauses. Central preparation resolves resources once, wiring uses its result.
- **Make forms.yaml provisioned-resource authority now:** it is written after assembly and preserves entries from other batches. Moving creation there is too late for ID-dependent markup and conflicts with the existing writer contract. It also needs a larger schema/caller rewrite.
- **New canonical filename plus compatibility copies:** adds two provenance locations and drift. Keeping current paths with one parsed receipt removes the manual step without duplicating facts.
- **Put machine receipt into integrations definition files or generated public files:** updates can replace the former, users can read the latter. .spec source receipts are existing provenance locations and survive framework updates.
- **Keep “file exists” as complete precheck:** a pending receipt can exist before protection is ready. Parse readiness and selected ID/workspace/key binding, not filename alone.
- **Treat current agency workspace as existing form location on rerun:** rollover affects future allocations only. Existing receipt workspaceId remains authoritative for its form even after current changes. Read back that form in its recorded workspace; do not recreate or move it.

### 3. Evidence, tier, source and date

- **Operator, read 2026-10-08:** original intake requires existing mechanism; spam-protection Taken requires per-form paste then read-back before protection counts; coverage Taken requires real blueprint consumer proof, two offers and replay without duplicates; account-binding Taken preserves each form's workspaceId across shared-workspace rollover.
- **Better-than-training, inspected 2026-10-08:** `_shared/subroutines/forms/formspark.md:26-34,45-55,94-99,131-135` requires caller ID/source_ref, currently asks dashboard state, returns declarations and explicitly says intake shape is not pinned.
- **Better-than-training:** `_shared/schemas/forms-config.md:43-46,68-86` defines source_ref, strict fields, env-name-only key_env and single-writer rule. `_shared/subroutines/validation/form-integration.md:63-89` follows rendered→declared→intake and skips protected delivery probe. These consumers must accept generated receipts while retaining delivery-unverified limits.
- **Better-than-training:** `dev-build-astro/subroutines/phases/page-assembly.md:92-108,200` reads offer intake before shared wiring; `finalize/forms-declaration.md:62-77` merges action/source and preserves other offers. `prep/offer-reservation.md:77,87-89` records receipt path and declared env name; it does not provision.
- **Better-than-training:** `dev-build-astro/SKILL.md:287-295` has an existing page-assembly-prep route ending in compute-batch-assignments. This is a candidate existing preparation window, not evidence it precedes every current intake check. Advertising blueprint `:402,425,865,1049,1433-1435` contains earlier manual intake requirements that must be placed after generation or revised to let preparation generate it. Local/national/ecommerce blueprint searches found no defined ID source despite shared assembly reach.
- **Better-than-training:** operator-named [API reference](https://documentation.formspark.io/api/reference.html) and [OpenAPI](https://api.formspark.io/public/v1/openapi.json), inspected in earlier independent passes on 2026-10-08: form reads return workspaceId/protection state but no Botpoison public or secret key. These facts require a distinct known client public-key input and private dashboard secret source.

### 4. Pitfalls and what removes each

- **R8 Preparation is unreachable because intake precheck fires first:** trace each actual blueprint entry/precheck/route. Generate receipt before its first consuming gate. Update the advertising prerequisites and website handoff inputs, not just wiring documentation.
- **R9 Existing file falsely satisfies protected readiness:** discriminated pending/ready receipt, schema parsed once at boundary. Only ready entries wire. Missing paste remains a named human prerequisite, never downgraded to unprotected success.
- **R10 Consumer generates a second form on resume:** stable logical key and persisted pending ID, read-back against that ID/workspace, no API creation in page batches. Test pause/resume, replay, variants and two offers with one allocation per chosen identity.
- **R11 Rollover invalidates old forms:** agency current selects new allocations only. Per-form receipt keeps original workspaceId. Replayed work verifies its original binding; exhausted quota on that workspace asks replenishment, not reallocation.
- **R12 Receipt/declaration mismatch:** validator parses selected receipt entry and verifies declared ID/owner/action against it, not mere existence. No extra fields sneaked into strict forms.yaml. Shared action across pages needs action+source-aware matching consistent with finalize's key.
- **R13 Public key inferred from enabled state:** provider read-back establishes BOTPOISON selection only. Key comes from the selected client pairing. Successful read-back cannot prove the public/secret pairing accepts a real challenge; report the existing protected delivery-unverified ceiling unless separate live proof is chosen.
- **R14 Agent-generated files have no reviewable owner/save operation:** producer contract declares exact receipt path/schema, preserves unrelated entries, writes atomically, emits no secrets. Charting proves private secret save separately from ordinary non-secret receipt writes.
- **R15 Model fixtures masquerade as execution:** existing `dev-build-astro/test/offer-forms/run-fixtures.ts:9-24` models wiring. Keep it for regression but prove each affected blueprint with actual prep/batch/finalize and artifacts, including no-form and two-consumer shared-state replay controls.

### 5. Questions this fork does not ask

- What is stable logical form identity: per purpose, offer or route? It determines receipt entries and reuse. Do not hide that choice in schema design.
- At which exact earliest phase are Formspark needs known for every blueprint, including offer reservation? A route label alone does not prove it runs before intake gating.
- Where does each client's first Botpoison public-key binding originate and how is its secret supplied privately for the taken paste? Formspark cannot supply either through this API. Missing key-pair bootstrap is an anticipated need/human step.
- What definitive source is used if a build repo is cloned without its durable .spec receipt? Do not recreate blindly; agree recovery against persisted authority/provider resources.
- Does a receipt's pending creation require a replay journal separate from the file? Prefer the receipt itself where adequate, avoiding duplicate resource state.
