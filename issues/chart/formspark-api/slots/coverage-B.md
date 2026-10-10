# Blind coverage notes, Slot B

Date: 2026-10-08. Question reviewed: coverage Q1 and Carries only. Related spam-protection: Taken only. No A notes/Findings read. No repository file edited except this return. No live provider mutation or submission performed.

## Q1: What targets must delivered work cover and prove?

### 1. Pick, reason and cost

**Pick: a combination with an explicit target inventory.** Cover every framework blueprint path that can wire Formspark, the approved Formspark workspace/form bindings those paths use, and named existing client installs that already use Formspark. Treat these as three columns of one coverage inventory, not synonyms for “workspace.” The operator should confirm the concrete client/provider target list before the leaf contract is final.

The original request says current Formspark workspaces **as well as** all blueprints. Framework-only work cannot establish compatibility or successful adoption in current installs. Provider-workspace-only work cannot establish that generated pages get correct IDs, declarations, protection wiring and routes. Client-only work leaves future blueprint builds dependent on manual intake.

Cost: more than a shared-subroutine edit. Each named client needs source/installed-revision inventory, verified provider ownership, an approved adoption path, and target-specific checks. A framework snapshot update does not automatically rewrite or deploy existing client form components. Existing protected forms remain untouched under the Taken protection decision, so adoption must preserve their IDs and settings. Actual deployment is a separate explicitly selected deliverable, not permission inferred from read-only client inspection.

**Proposed contract boundary:** automation must work through all affected framework routes; each named current install must either complete the agreed adoption/verification or remain explicitly pending, never counted as delivered because a representative fixture passed. If the operator wants only framework support now, record that as a deliberate narrower delivery choice.

**Proof boundary:** without new live-submission authorization, complete provider setup requires protected-state PATCH/read-back after the human paste, plus consumer execution and deterministic browser/provenance evidence. Label that “configured and wiring verified; live delivery unverified.” It cannot honestly mean a real lead was recorded. Coverage selection does not itself authorize live submissions or change the existing validator lock.

### 2. Rejected options and reasons

- **Framework blueprints only:** acceptable only if explicitly chosen as the present delivery scope. Reject as the default interpretation because it excludes inspected current clients using Formspark, and the intake asks for both current use and blueprints.
- **Formspark provider workspaces only:** reject. Account/API state can be correct while rendered pages point to the wrong ID, protection wiring is missing, or frontend/Worker transport drops data. Provider workspaces are identity boundaries, not build-consumer proof.
- **Existing client installs only:** reject. It does not remove manual intake from future blueprint builds or prove shared-route support.
- **Every workspace visible to the token:** reject. Visibility is not ownership selection or a live-change grant. An agency token can reach multiple businesses. Target only owner-confirmed workspace IDs/forms linked to selected builds/clients.
- **All clients found on disk, with automatic replacement/deployment:** reject. Local source does not prove current deployment, intended ownership or mutation scope. Existing protected forms are locked unchanged. Preserve approved bindings rather than creating replacement IDs by default.
- **One shared fixture as evidence for every blueprint/client:** reject. A common implementation allows transport tests to be shared, but every affected blueprint needs its actual dispatch/handoff path exercised. Every named client/provider binding needs its own verification. A source grep or a hand-coded model cannot prove the agent subroutine executes.

### 3. Evidence, tier, source and date

All repository paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`. Client paths are relative to `/home/ivan/Work/personal/MDConsultingNY`. Current repository/docs inspection: 2026-10-08. Client examples were inspected read-only in B's opening pass on the same date.

**Operator:** `issues/chart/formspark-api/INTAKE.md`, Source section, read 2026-10-08: original instruction requires current Formspark workspaces and all blueprints, and names the actual API documentation. The agent-written Scope paragraph does not replace that original instruction. `forks/spam-protection.md`, Taken, read 2026-10-08: operator chose API steps plus one human secret paste per protected form, PATCH/read-back, one pair per client, existing protected forms untouched. `issues/closed/formspark-submission-mode/chart/forks/submission-owner.md:19-21`, read 2026-10-08: operator chose deterministic validation with protected delivery unverified.

**Better-than-training: blueprint reach and current form ID source.**

| Target path | Reach inspected | Current ID source and coverage consequence |
|---|---|---|
| Advertising landing page, unbound | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:130-151,1433-1435`; `dev-build-astro/subroutines/phases/page-assembly.md:200` | Blueprint requires shared `/.spec/shared/business/integrations/form-access-key.txt` (`:402,425,1049`). Shared wiring's example extracts ID there (`_shared/subroutines/forms/formspark.md:120-135`). Exercise automatic artifact production before these prechecks, then wiring/finalize/validation. |
| Advertising landing page, offer-bound | Same blueprint `:865,1435`; page-assembly `:92-108` | ID comes from `offers.yaml.forms_source_ref`, normally `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt`. Missing artifact HALTs. Exercise two offers and multiple variants without shared-ID fallback or re-creation per page. |
| Local-business website | `.claude/workspaces/website/blueprints/local-business-website.md:169-194`; page-assembly `:200` | Reaches shared batch assembly and finalize. No `form_id`/`form-access-key`/Formspark source rule found in this blueprint. Wiring still requires caller-extracted ID and source_ref (`forms/formspark.md:26-29,131-135`). Source resolution is a real integration gap, not proof that shared landing-page intake is mandated here. |
| National-brand website | `.claude/workspaces/website/blueprints/national-brand-website.md:163-188`; page-assembly `:200` | Same required caller input and missing blueprint-specific ID rule. Must exercise its own handoff/dispatch route with declared source resolution. |
| Ecommerce website | `.claude/workspaces/website/blueprints/ecommerce-website.md:163-188`; page-assembly `:200` | Same required caller input and missing blueprint-specific ID rule. Cover only Formspark-backed forms, not commerce-platform forms by assumption. |
| Global blueprint template | `.claude/workspaces/global/blueprints/_template.md:93-110` | Template includes shared assembly/finalize. No bespoke ID resolution found. Validate template instantiation reaches the mechanism and supplies required binding, not just that placeholder prose mentions forms. |
| Offer on static or EmDash hub | `dev-build-astro/subroutines/phases/page-assembly.md:79-108` | Same offer-specific receipt and static prerendered pages on both hub types. Hub runtime/build differences warrant one offer consumer rehearsal on each type. This does not imply native CMS editor forms use this subroutine. |
| Technical SEO fixes | `.claude/workspaces/website/blueprints/technical-seo-fix.md:20-25` | Calls dev-build-astro only through targeted apply-change. Skill name alone does not establish normal form-assembly reach. An unrelated SEO fix must not provision forms. |

Blueprint phase `development-page-assembly` uses `dev-assemble-batch`, whose `SKILL.md:13-25` binds page units to the parent's `phases/page-assembly`. Merely testing a direct dev-build-astro call misses this dispatch boundary.

**Better-than-training: declaration/proof limits.** `dev-build-astro/subroutines/finalize/forms-declaration.md:54-69` merges by `(action, source)`, preserves other batches and stamps offer env names without reading values. `_shared/subroutines/validation/form-integration.md:70-89,92-115,140-145` defines provenance, protected no-probe WARN and consented unprotected probes. `fixtures/formspark/formspark.spec.ts:21-45,69-81` intercepts SDK/provider requests, so tests prove local wiring only. `dev-build-astro/test/offer-forms/run-fixtures.ts:9-24` explicitly runs a wiring model plus real reservation, not the actual agent-executed wiring subroutine. Retain it as a regression test, not the sole acceptance evidence.

**Better-than-training: distinct current client paths.** `mdcny-website/website/src/components/form-elements/ContactForm.astro:25-26,97-98` has native protected wiring; `MedSpaCaseStudyForm.svelte:689-713` explicitly challenges then JSON-posts; `corporate-site/website/src/components/form-elements/GeneralIntakeForm.svelte:217-220,268` posts JSON; `Archival Aesthetics/landing-pages/worker/index.ts:12,153-158` persists a lead then forwards through an env endpoint; `clinique-la-roya/landing-pages/worker/index.ts:45-52,131-152` routes by form prefix. These are independent coverage shapes. The opening enumeration found no `*/.spec/**/forms.yaml`, which establishes neither generating skill nor current deployment.

**Better-than-training: provider boundaries.** [Formspark API feature page](https://formspark.io/features/public-api/), [API overview](https://documentation.formspark.io/api/#api), [API tokens](https://documentation.formspark.io/api/api-tokens.html) and [API reference](https://documentation.formspark.io/api/reference.html), checked 2026-10-08: token reaches member workspaces subject to scopes, form operations require paid workspaces, form state and submissions are different reads, captcha secret bootstrap remains outside the API. These named operator sources support API coverage, not live behavior under our eventual identity.

**Better-than-training: rollout/exclusions.** `.claude/skills/admin-factory-update/SKILL.md:14-31` replaces framework-owned paths and can stop on local edits. `issues/closed/publisher-identity-contact/contact-page/design.md:5-8,17` locks satellite contact forms to no Formspark or inbox. They need exclusion/no-call evidence, not provisioning.

No named practitioner report is claimed. No provider capability is inferred from model memory.

### 4. Pitfalls and what removes each

- **Coverage defined by ambiguous “workspace”:** inventory rows name framework workspace/blueprint, client repo/project/routes, Formspark account/workspace/form IDs, and chosen evidence. Operator confirms rows before grants and handoff.
- **Website builds retain manual ID dependency:** demonstrate the selected producer hands parsed ID/provenance into each website's actual assembly handoff. Missing/conflicting binding must halt before wiring or provisioning in the wrong account. Do not invent a fallback shared ID.
- **One proof mistaken for all consumers:** run a minimal valid seeded consumer sequence for each of the five blueprint paths, including actual prep/batch/finalize dispatch and emitted form/declaration checks. Use at least one form-bearing page and one no-form control. Template gets a concrete instantiated consumer. Record the mechanism version and artifacts. Full unrelated design/content phases need not be rerun.
- **Duplicate creation across variants/offers or reruns:** run the offer path with two independently bound offers, index plus a variant each, on static and EmDash hub fixtures. Verify resolution is reused, unrelated entries preserved and rerun does not create another provider form. Provider creation/read-back proof is on a disposable form with the leaf identity and approved target.
- **Mocks mistaken for delivered leads:** separate evidence categories. Deterministic runs prove markup, one submit owner, payload/redirect and provenance. API reads prove provider settings/ownership. Neither proves live submission, challenge acceptance or inbox receipt.
- **Protected forms counted ready before paste:** per adopted protection decision, the operator-owned dashboard paste is pending until done, then PATCH/read-back is required. Do not describe uncompleted protected creation as working. Existing protected forms remain unchanged.
- **Per-target claims without per-target evidence:** every selected provider binding gets authenticated ownership/settings read-back. Every selected client gets the agreed adoption/build/browser verification. Reuse the common transport suite, but do not use it to waive individual bindings or routes. If rollout is selected, record deployed revision and actual served route evidence as well.
- **Silent expansion to production submissions:** preserve the existing protected no-probe contract. If “produces results” requires a stored live lead, open a separate criterion/authorization question naming endpoint, recipient, synthetic marker, quota/email effects and cleanup. Verify the marker through API submissions read-back. A browser-protected live submission also changes current validator permission, which presently forbids it. Inbox receipt is an additional criterion if selected.
- **Client forwarding falsely counts as provider delivery:** isolate frontend acceptance, local KV persistence and Formspark storage in proof records. No new live lead means provider delivery remains unverified for these routes too.
- **Provisioning on no-form or unrelated paths:** zero-call/no-new-resource controls for no-form pages, unrelated technical-SEO targeted fixes and excluded satellites.
- **CSP failure masked by stub:** coordinate the carried form-uploads CSP owner. Stubbed SDK tests do not prove real challenge traffic loads under served CSP. Live browser challenge verification requires its own approved target/traffic contract.

### 5. Questions the fork does not ask

- What exact client/provider inventory does the operator mean, including corporate-site versus mdcny-website, and which projects are currently deployed? Coverage combinations cannot be measured until names are fixed.
- Does existing-client coverage mean adoption/build compatibility or deployment of the adopted configuration? Do not treat either as implicit.
- Does “produces results” require a provider-stored lead or also an email received in the target inbox? If only configuration/wiring proof is selected, retain delivery-unverified wording.
- Will the operator separately authorize live delivery proof, including protected browser submission, or keep the existing deterministic-only lock? This is distinct from the coverage target selection.
- Which existing mechanism supplies ID/provenance on the three website blueprints and concrete template instances? They share wiring but do not currently name a specific ID intake source. Record this for the provenance/mechanism fork rather than invent it here.
- How are multiple form instances sharing one provider ID represented and validated? Existing merge keys use `(action, source)` while provenance wording expects one matching action entry. The offer multi-page proof must resolve this functionally, without silently dropping declarations. Evidence: forms-declaration.md:63; form-integration.md:70-72.

Recommendation to A: settle the concrete target combination here, then settle the delivery criterion separately. Do not reopen the taken protection choice or turn a scope answer into submission/deployment authorization.
