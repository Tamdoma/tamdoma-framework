# Leaf review, Slot B

Disagreements only. Reviewed all six draft leaves, their four files, the Taken decisions and current source at `4d6c1ff7f`. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fa4cc077-206c-4bad-afb2-152feba64df5/scratchpad/c1/`.

## F1. Old-outcome redispatch has no implementation owner

**Affected:** `unit-path-authority/design.md`, Q1's old-record policy; `design-attempt-identity/design.md`.

**Failure:** a designer has already saved package revision N and its operator request records that revision as consumed. Its outcome becomes stale after the coordinate fix. Current prep classifies the package as unchanged, skips the site, prunes its handoff and emits no unit. The new id format does not help because no dispatch is admitted. Q1 promises stale units redispatch, but the path leaf owns only manifest/item construction in prep and the identity leaf owns naming, not stale-unit selection.

**Evidence:** `design-prep.ts`, `isConsumed`, `operatorRedesign`, the `repair === 'not-repair'` skip branch and `pruneHandoffs`; prep does not consult `unfinishedUnits`. `_shared/scripts/unit-outcomes.ts`, `unfinishedUnits`, can identify stale units but has no dispatch responsibility. `design-satellite-homepage/SKILL.md`, **Phase lane**, sends a zero-handoff entry straight to network-build.

**Correction:** assign recovery scheduling to one leaf and name its interaction with consumed requests and existing package revisions. Add an observable stale-outcome → fresh real handoff/result criterion. Preserve history and the collision guard. Do not leave this as an assumed consequence of changing the evaluator or id string.

## F2. The identity leaf requires mutually exclusive prep stages in one invocation

**Affected:** `design-attempt-identity/brief.md`, criterion 1.

**Failure:** the criterion asks for “a design-prep run that admits a new plan and new site designs.” A run that admits a plan exits before site classification. Q3 explicitly retains that staged behavior. The implementer cannot satisfy the literal criterion without breaking the agreed workflow.

**Evidence:** `design-prep.ts`, missing-directions plan branch, writes only network-plan then exits; Taken Q3 says invalid directions also emit no site units.

**Correction:** make this a sequence: planner prep/admission against old DONE logs, valid directions supplied, then site prep/admission against legacy site logs. Each stage should demonstrate its own noncolliding identity.

## F3. The renderer leaf refers to a chrome brief that does not exist

**Affected:** `renderer-target-chrome/design.md`, owned surfaces and changed-state consumers; brief criterion 1.

**Failure:** `prepare-briefs.ts` creates page briefs and batch handoffs, not a per-site chrome brief. The chrome writer is the parent prep skill after that script returns. Adding a renderer field to page briefs does not deliver it to this writer. The design neither declares a chrome artifact/interface nor owns the prep procedure that must read it.

**Evidence:** `prepare-briefs.ts`, `main` and `briefJson`, emit page-unit specs; `write-satellite-content/subroutines/phases/prep.md`, **Chrome copy**, reads persona and sitemap directly and then writes chrome. Its path is absent from the renderer leaf's ownership.

**Correction:** name the emitted target/nav-contract artifact or existing handoff field, its exact consumer and read point. Include the prep procedure and any required schema in this leaf's ownership. Criterion 1 must prove the actual chrome-writing context receives the resolved result, not only that an unused file contains it. Qualify roots expectations to sites pinned below the routes threshold; already-built package sites must keep their routes contract.

## F4. Per-site target preservation is unspecified against a single-version intent

**Affected:** `renderer-target-chrome/design.md`, target algorithm and unchanged-consumer claims.

**Failure:** the intent format has one `to_version` for its entire `site_ids` list. The design requires retaining a site's higher existing target while newly admitted sites get RENDERER_VERSION, but gives no rule for different targets in the same intent. Keeping the higher scalar changes the newly admitted site's chosen version. Replacing it lowers the old target. Current prep also includes every affected package site in the generated intent, even when that site was not selected for redesign.

**Evidence:** `render-sites.ts`, `resolveRendererVersion`, applies the one scalar to every listed site before consulting build pins; `design-prep.ts`, `designedSiteIds` and final upgrade writer. `run-sites.ts`, `photo-gate.ts`, `check-chrome-set.ts` and `verify-network.ts` consume the same scalar/list shape.

**Correction:** settle the intent's scope and mixed-target behavior before handoff. Exclude unadmitted built sites from new target changes. Specify how an existing higher target is preserved, including when it comes from a build record rather than an intent. If mixed targets are refused, define that refusal and its no-partial-write result. If representation changes, assign all readers to the same leaf instead of declaring them reusable unchanged.

## F5. Contact repair lacks a dispatch consumer, route contract and coverage owner

**Affected:** `contact-form-fact/design.md`, the unresolved display-copy reuse claim.

**Failure:** the existing display-copy detour is a direct `write-satellite-content` dispatch to the specific `display-copy` route. That skill has no general contact-repair route. The repair-capable worker is `write-satellite-batch`. The lane currently dispatches only plan, display-copy, photo and site-design work. Emitting another JSON file will not make it run or make phase completion wait for it. The proposed instruction to stop if no reusable route exists postpones a known handoff gap into implementation.

**Evidence:** `design-prep.ts`, `displayCopyHandoff` and prep result fields; `write-satellite-content/SKILL.md`, mode enum and routes; `write-satellite-batch/SKILL.md`, `batch.repairs.paragraphs` and repair reads. `design-satellite-homepage/SKILL.md`, **Phase lane**, enumerates the dispatches and zero-handoff close. `record-design-step.ts`, `STEPS`, has no new contact step.

**Correction:** specify the admitted handoff using the existing repair-capable worker: skill/mode, contact unit type, paragraph repair kind, body/spec/evidence paths, unique unit ids, manifest and current-outcome binding. Own the Phase lane consumer and its ordering before design/close. State which existing spend-log step records this work or own the necessary change. Give one leaf responsibility for all of this. No new test machinery is needed.

## F6. First-package-only admission misses existing broken package sites

**Affected:** Taken Q6; `contact-form-fact/brief.md`, criteria 2–3 and What.

**Failure:** #440's sites already have site-design packages and contradictory body/meta copy. A new prep run sees an existing package cycle. A newly requested redesign advances to another cycle. The criterion explicitly excludes sites already in a package cycle, so neither path repairs those reported sites. The criteria also prove only brief/unit emission, not that an admitted repair can update body/meta and become complete/current before design proceeds.

**Evidence:** `design-prep.ts`, `readPackage`, `currentCycle` and SiteUnit construction, derives the next cycle from the existing package. `site-package-render.ts`, `checkPackagePagesRender`, does not judge or repair retained contact prose. The original #440 state already contains the form and package, not merely a pending first-package transition.

**Correction:** amend Taken Q6 and the leaf together to cover existing packages whose contact copy has not been checked against the new fact. Bind one-time repair admission to that fact's completion/input revision rather than package existence alone. Add an observable real repair/assembly/outcome criterion covering contradictory body and meta, unchanged consistent copy, and no repeat after current completion. Follow standing-design's recorded-output/grant rules for any model stage that criterion actually needs. A declared emitter-only boundary cannot support the stronger “retained copy repaired” completion claim.

## F7. The carried locks are not self-contained

**Affected:** draft designs' **Locks carried**, particularly renderer-target-chrome and contact-form-fact.

**Failure:** the bullet names B-frozen without its answer and abbreviates B-contact/B-built. A receiving implementer cannot recover the retained-frozen-renderer restriction or the full deferred-contact decision from the leaf alone. These are binding obligations, not optional background links.

**Evidence:** chart-issues `assets/shapes.md`, **Leaf files**, requires each design to be self-contained and copy applicable binding answers with reasons and foreclosed alternatives. The named renderer-package-cutover locks retain frozen renderers solely for existing rebuilds, forbid automatic redesign, and keep forms with connection deferred.

**Correction:** carry the actual applicable locked decisions into each affected leaf. Explicitly exclude unrelated locks instead of listing their names as though their meaning had been copied. No wording test is required.
