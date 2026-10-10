# Slot B coverage disagreements

Date: 2026-10-08. Read only `coverage-merged.md` for this exchange. Evidence references are from B's completed independent inspection on 2026-10-08. No new provider call or other repository edit.

## F1. O1's reason repeats the unsupported client conclusion

“No client install uses forms/formspark wiring today” is not established. The merged Evidence section correctly says provenance and deployment state are unproven. Missing forms.yaml cannot establish which skill built a site. “Existing client forms already exist, so there is nothing to set up” also does not follow: existing IDs do not establish correct ownership, protection pairing, recipients, current configuration or compatibility with the proposed mechanism.

Correction: O1 may be offered as a deliberately limited scope, with current client adoption deferred. Its reason should be reduced scope and preservation of client sites, not an unproven claim that those sites need nothing. Silence about client names leaves the broader scope unresolved rather than choosing O1.

Evidence: operator, original intake asks current Formspark use “as well as all the blueprints,” received 2026-10-08. Better-than-training, read-only client source inspection: `mdcny-website/website/src/components/form-elements/ContactForm.astro:25-26,97-98`; `Archival Aesthetics/landing-pages/worker/index.ts:12,153-158`. These prove source patterns, not build provenance or deployment. B's bounded `*/.spec/**/forms.yaml` search found none and did not establish absence everywhere.

## F2. O2 understates the selected-client proof needed for B's recommendation

Recording an ID and reading provider state is discovery/binding evidence. It does not establish that the selected client can use the new mechanism through its actual project path. O2 is correctly tagged “B partial,” but the round must explicitly state its proof ceiling. B's recommendation includes agreed client adoption/build/browser verification, with actual deployment separate. Code changes are not mandatory, but “no site code change” cannot replace consumer verification.

Correction: either label O2 “record and verify existing client/provider bindings only, client consumer compatibility unproven,” or include the agreed per-client consumer rehearsal with existing endpoints/settings preserved. Let the operator choose the result being delivered. Do not treat O3's rewire/redeploy package as the only way to verify existing client compatibility, or imply rewiring is needed for every client.

Evidence: better-than-training, `dev-build-astro/subroutines/phases/page-assembly.md:92-108,200` and `finalize/forms-declaration.md:62-69` require caller inputs, artifact resolution and declaration merge. `corporate-site/website/src/components/form-elements/GeneralIntakeForm.svelte:217-220,268` and `clinique-la-roya/landing-pages/worker/index.ts:45-52,131-152` show client-specific transports outside a simple static action binding. All inspected 2026-10-08.

## F3. Technical-SEO zero-call control needs its original condition

“Technical-seo-fix … must make zero Formspark calls” is too broad. B recommended zero provisioning calls for **unrelated** SEO fixes. A targeted fix that explicitly concerns form integration may legitimately use the approved mechanism. Calling dev-build-astro does not by itself authorize form setup, but neither does the blueprint name prohibit it.

Correction: “An unrelated technical-SEO targeted fix must make zero Formspark calls.” Keep the shared mechanism conditional on actual form-related work and explicit target binding.

Evidence: better-than-training, `.claude/workspaces/website/blueprints/technical-seo-fix.md:20-25`, inspected 2026-10-08, dispatches targeted `apply-change`, not the ordinary page-assembly path. This supports the unrelated-work negative control, not a blanket prohibition.

## F4. API availability does not by itself close the website ID-source gap

“A real gap the API closes” treats an implementation requirement as an established result. The API supplies provider IDs, but the producer still needs a client/workspace binding, persistence and a handoff into each blueprint's actual caller. The website blueprints do not currently declare that source rule. The missing rule must be settled in the mechanism/provenance design and proven by consumer execution.

Correction: “A real caller/source-resolution gap the integration must close and prove.” Attribute that gap to B without claiming the new API already solves it.

Evidence: better-than-training, `_shared/subroutines/forms/formspark.md:26-29,131-135` requires caller-extracted ID and source_ref; `dev-build-astro/subroutines/phases/page-assembly.md:200` invokes shared wiring without specifying a non-offer ID source. Local/national/ecommerce blueprint inspection found no form_id/form-access-key source rule. Read 2026-10-08. The operator-named API documents provider creation, not framework handoff or provenance.
