# Intake: assembly-finalize

## Scope

Chart 6 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #752, #754, #760, #762, #769, #775: page-assembly prep, batches, redirect continuity order, finalize verification, forms declaration and status pages. Several of them edit the inputs of the `page-assembly-finalize.md` recording family (signposts Findings). Recorded only in issues/chart/render-coverage-truth/CHART.md Off route: the `page-assembly.md` collection-entry step says "the entry's data file", not the mirror path (wording for this chart). Seed-decision forks for any mirror holding a `## Operator decision` heading are written by fresh A at import after the account check.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#752
- GitHub: Tamdoma/tamdoma-framework#754
- GitHub: Tamdoma/tamdoma-framework#760
- GitHub: Tamdoma/tamdoma-framework#762
- GitHub: Tamdoma/tamdoma-framework#769
- GitHub: Tamdoma/tamdoma-framework#775
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#752

# Page-assembly prep halts SCHEMA_FACTS_MISSING on finalize-generated noindex status pages, and the pre-page gate crashes on the mockup file the handoff passes

Source: Tamdoma/tamdoma-framework#752
URL: https://github.com/Tamdoma/tamdoma-framework/issues/752

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Items 1 and 2 were decided 2026-11-19. Item 1's reasoning was wrong and is corrected below. Item 3 was added 2026-11-20.

1. **Prep does not halt on the status pages.** `dev-build-astro/subroutines/prep/compute-batch-assignments.md` Step 2.2 halts `SCHEMA_FACTS_MISSING` only for an *indexable* planned route with no page unit. The noindex status pages that page-assembly finalize generates (`/thank-you`, `/form-error`, `scripts/generate-status-pages.mjs`) are named in the log instead. Correction: the 2026-11-19 note said post-build `schema-conformance` checks indexable routes only. That is wrong. The gate checks every planned route, noindex included (schema-machine plan D12, `schema-spine.test.ts` 'a planned noindex route is still checked', fixture `noindex-planned`). `post-build-gate.md` said 'per indexable route' and now says 'per planned route (noindex included) and per indexable unplanned route'.
2. **Mockup path as file or folder.** `scripts/lib/architecture/structure-checks.js` `checkComponentCoverage` reads a single HTML file when `--mockup-path` is a file. It walks the folder otherwise. `component-map.js` already accepted both.
3. **Generated status pages emit their planned graph.** On Buffalo Exterminators, finalize (handoff fdd621f8) failed `schema-conformance` with 14 findings on `/thank-you` and `/form-error`, because nothing rendered their planned graph. The fix keeps D12 and the plan unchanged:
   - `generate-status-pages.mjs` takes `--schema-facts <inject-schema-facts.ts output>`. A generated page at a planned route inlines that route's graph verbatim as its one `application/ld+json` script (escaped like page-assembly pages). A preserved page at a planned route without one reports `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`. Self-test fixture S covers both, plus an unplanned 404 that gets no graph.
   - `finalize/page-assembly-finalize.md` Step 8 runs the injector (facts.json as in prep Step 2.2) and passes its output. Step 9 now says finalize never *authors* a graph, and status pages inline the injector's graph.
   - Rejected: making the gate skip noindex routes. That reverses D12 and fails `schema-spine.test.ts`.

Not in scope: whether the schema planner should bind noindex status pages at all.

Done when: prep with a schema plan that binds `/thank-you` and `/form-error` reaches batch assignment, finalize's generated status pages pass `schema-conformance`, and `verify-astro-architecture.js <project> --mockup-path <file.html>` runs check 7.

## Observation

On 2026-11-19, local-business-website `page-assembly-prep` stopped twice:

1. `prep/compute-batch-assignments` Step 2.2 halted `SCHEMA_FACTS_MISSING:/thank-you` and `SCHEMA_FACTS_MISSING:/form-error`.
   - `schema-recommendations.md` (test-audit-technical-seo planning-local) binds every IA route, including the SECONDARY status pages. Its note 7 says "noindex pages keep their bound schema".
   - No page unit covers them, because page-assembly finalize generates them. So the halt could only be cleared by editing the SEO plan or inventing page units.
2. The pre-page gate's documented command (`phases/pre-page-gate.md` line 80) passes `--mockup-path <mockup-path>`. The handoff's `mockup_path` is a file (`.../mockups/final.html`). `checkComponentCoverage` called `walkFiles(file)`, which runs `readdirSync` on a file and crashes. The worker passed the folder to get past it.

## Location

- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Step 2.2 HALT conditions)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (schema-conformance scope)
- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md` (binds every page-plan route)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` (`checkComponentCoverage`)

## Reproduction

1. Any site with a form, so finalize emits status pages, whose SEO plan binds them.
2. Any handoff whose `mockup_path` is a file.

Frequency: every such run.

## Expected behavior

Prep and post-build agree on which routes need schema. The gate accepts the mockup path the handoff carries.

## Urgency

High for the first. It blocks page assembly with no repair owner. Medium for the second, which has a known workaround (pass the folder). Local fixes verified: the gate rerun with the file exits 0, and check 7 reports.

## Suspected cause

Supported hypothesis:
- The prep halt was written for "a planned route no unit builds = dropped page". Finalize-generated pages are a second producer it does not know about.
- The two schema checks were scoped independently: prep checks every planned route, post-build checks indexable routes only.
- The gate script assumed a folder while handoffs carry a file.

Whose view: agent.

Related reports:
- Tamdoma/tamdoma-framework#744 (family keys by templateType, also seen in this prep).
- Searched "SCHEMA_FACTS_MISSING" and "verify-astro-architecture mockup-path", all states, limit 6. None cover these.


## Source: Tamdoma/tamdoma-framework#754

# Page-assembly batches cannot wire Formspark: built form components take only an action URL, and batch workers may not read the receipt forms/formspark requires

Source: Tamdoma/tamdoma-framework#754
URL: https://github.com/Tamdoma/tamdoma-framework/issues/754

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator asked for systemic fixes with the lead agent's decisions recorded. Applied locally:

1. **Form components own the provider markup.**
   - `dev-build-astro/subroutines/phases/component-build.md` Step 4 gains rule 8. A component that renders a lead `<form>` takes one optional typed `formspark` prop `{action, botpoisonPublicKey, redirect, error, pageUrl}`. When the prop is set, it renders `method="post"`, the Botpoison binding, `data-source-fields`, the control and source hidden inputs (per `forms/formspark` Step 3).
   - Sections that embed the form forward the prop. Page assembly only passes the object.
   - Reason: the provider is chosen at page-assembly prep, after components are built, and batch workers cannot add markup inside a built component.
2. **Batch workers use the unit's `form_keys` row.** `_shared/subroutines/forms/formspark.md` Step 1 states that a worker which may not read the business folder resolves `form_id` and `botpoison_public_key` from its unit's `form_keys`. Prep stamps that row from `form-keys.yaml` only after provision reported the key `ready`.

Not in scope: the CSP grants for `unpkg.com`, `api.botpoison.com` and `submit-form.com`, which page-assembly finalize rebuilds after `forms.yaml` exists.

Done when: a fresh component build exposes the `formspark` prop on every lead-form component, and page batches wire Formspark with no residue.

## Observation

On 2026-11-19, local-business-website page-assembly round 1 (7 batches):
- Batches b2-b5 ended PARTIAL with the same residue. `BlockInspectionForm.astro` hard-coded `method=get` and took only `action`. Pages could not emit POST, `data-botpoison-public-key`, `_redirect`/`_error`/`_append` or the source fields.
- Every batch also logged `formspark-receipt` residue. `forms/formspark` Step 1 requires reading `.spec/shared/business/integrations/formspark.yaml`, which `dev-assemble-batch` forbids ("Never read or write ... business folder").
- Batch b1, running at the same time, edited the shared components itself: `BlockInspectionForm`, `SectionHero`, `SectionHeroImage`, `SectionCtaContactForm` and `BaseLayout`. That was outside a batch worker's scope, and other batches were running. It fixed the gap but left b2-b5's pages built against the old interface. They needed a second round.
- Also: `data.hero.action` (extracted from writer copy) overrode `formAction` in `SectionHero`, so a page's form target could come from copy instead of the provisioned key.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (Step 4)
- `.claude/skills/_shared/subroutines/forms/formspark.md` (Steps 1 and 3)
- `.claude/skills/dev-assemble-batch/SKILL.md` (worker scope)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (lines 95-100, invoking `forms/formspark`)

## Reproduction

Any website whose form block is a built component. It happens on every page batch with a provider-backed form.

## Expected behavior

Page batches wire forms without editing components or reading the business folder.

## Urgency

High. Without the local fix, every lead form ships as a GET to the page itself, and leads are lost silently. With the fix, round 2 is running for 9 template units.

## Suspected cause

Supported hypothesis: `forms/formspark` was written for landing pages, where the page itself holds the form markup. On component-first website builds the form markup sits inside a component built before the provider is known, and no phase was told to give that component a wiring interface. The receipt rule predates batch workers' path limits.

Whose view: agent and four batch workers (identical residue).

Related reports:
- Tamdoma/tamdoma-framework#17 (closed): Formspark submission-mode conflicts, a different mechanism.
- Searched "formspark component wiring" and "BlockInspectionForm OR form component formspark", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#760

# redirect-continuity runs before development-page-assembly-finalize in all website blueprints, so redirect-rebuild fails PAGE_MAP_BINDINGS_INVALID (no .page-bindings.json)

Source: Tamdoma/tamdoma-framework#760
URL: https://github.com/Tamdoma/tamdoma-framework/issues/760

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Consulted AGY (Gemini 4 Neon, high) and Claude Fable 5.2 (high). Both agree on the class and on rejecting phase reuse.

### Class
An extension phase reads files that a baseline phase after the anchor writes, and nothing declares that order. Composition only inserts after the named phase (`.claude/hooks/infrastructure/phase-actor.ts:469-477`). Second instance hidden by the crash: proposal, review and emission read `pages_root: website/src/pages` (`extension.yaml:25,36,47`), and finalize adds `404.astro`, `thank-you.astro` and `form-error.astro` there (`page-assembly-finalize.md:41,47,49`). So the old map was classified against an incomplete route set.

### Decided
1. Anchor fix: `after_phase: development-page-assembly-finalize` in local-business, national-brand and ecommerce blueprints. Applied locally.
2. Guard: one optional extension manifest field in `.claude/schemas/extension.schema.yaml`, `must_follow: [{skill, route}]`. redirect-continuity declares `must_follow: [{skill: dev-build-astro, route: page-assembly-finalize}]`. `.claude/workflow/scripts/contracts-verify.ts` checks every blueprint that offers an extension: any baseline phase matching a `must_follow` entry sits at or before the anchor. A blueprint with no matching phase passes (technical-seo-fix has no finalize phase).
3. Rejected: inferring order from declared inputs and outputs. dev-build-astro rebuild declares the whole project as input (`.claude/skills/dev-build-astro/subroutines/phases/rebuild.md:10`), so inference would refuse the correct anchor too.
4. Rejected: role-based anchors, phase memoization and checkpoint reuse after rewind. Phases do not declare complete input sets (see Class), so "inputs unchanged" cannot be proven, and a wrong skip ships stale output. `phase-precondition.ts` (hash-and-skip) stays unwired.
5. After a rewind, the redirect phases rerun. An unchanged `redirect-map-review` may be skipped with `CHECKPOINT OVERRIDE: SKIP` only when the rebuilt approved map is byte-identical to the one approved (`interaction-checkpoints.md:287`; the phase is not `approval_required`, `extension.yaml:28-31`). Otherwise the operator approves again.

Not in scope: page-map-writer behavior when bindings are absent, which stays a hard failure.
Done when: redirect-continuity declares `must_follow`, and contracts-verify fails a fixture blueprint that anchors it before `page-assembly-finalize` and passes the three website blueprints and technical-seo-fix.

### Consultant findings, not verified, kept for triage
- AGY: `extension-verify-gates.test.ts:245-247` checks contribution targets with `.some()`, so technical-seo-fix passes although it lacks `deployment-go-live`, which redirect-continuity contributes to (`extension.yaml:68-72`).
- AGY: `wrangler_config_path: website/wrangler.jsonc` (`extension.yaml:66`) is written later by deployment-prep, so `verify-redirect-continuity.ts:447` skips the Wrangler checks at this anchor.
- AGY, checked by the lead agent: `rewindChecked` (`hook-state-checkpoint.ts:1386-1391`) prunes checkpoint outcomes by saved `phaseIndex`. After reconcile-phase moves indexes, stale outcomes survive (`local-business-website:42:redirect-map-review:1795121178874` is still in `.hook-state.json`). Low impact, because nothing reads them.
- AGY: redirect-inventory runs as a forked skill (about 80K tokens) only to call one deterministic script (`prep/redirect-inventory.md:38-44`).

## Observation

On Buffalo Exterminators (local-business-website), the `redirect-rebuild` phase dispatch (dev-build-astro, route `rebuild`, handoff `3e5eccc5`) ran `npm run build`. Every page built and the sitemap was written. Then `astro:build:done` crashed with `PAGE_MAP_BINDINGS_INVALID: cannot read website/.page-bindings.json`, exit 1. `dist/_redirects` had already been copied, byte-identical to `public/_redirects`, but the build did not finish.

## Location

- Blueprints: `.claude/workspaces/website/blueprints/local-business-website.md:308`, `national-brand-website.md:291`, `ecommerce-website.md:289` (`extension_points`)
- Extension: `.claude/extensions/redirect-continuity/extension.yaml` (phases redirect-inventory-crawl through redirect-continuity-verify)
- Build input: `website/page-map-writer.cjs:4` (`BINDINGS_FILE = '.page-bindings.json'`)
- Writer of that input: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:55`, `:287`

## Reproduction

1. Select the redirect-continuity extension on a website blueprint.
2. Walk through `development-page-assembly`. The next phase is `redirect-inventory-crawl`, not `development-page-assembly-finalize`.
3. Run the redirect phases through `redirect-rebuild`. The build fails at `astro:build:done` because `.page-bindings.json` does not exist yet.

Frequency: every run that selects redirect-continuity on a site whose page-map writer needs the bindings file.

## Expected behavior

The redirect rebuild builds a complete `dist/`. Continuity verify then checks the same page set that ships.

## Urgency

It blocks the blueprint walk at `redirect-rebuild`. Even if the build succeeded, `redirect-continuity-verify` would check a `dist/` that finalize changes afterward: the 404 page, the `/thank-you` and `/form-error` status pages and `robots.txt`. So a pass could certify a different build than the one that ships. Workaround: move the extension point, then reconcile the phase index and rewind to finalize (described above). The redirect review checkpoint then needs operator approval again.

## Suspected cause

Supported hypothesis (agent): the extension point was anchored to `development-page-assembly`, the last phase that writes page files. But `development-page-assembly-finalize` writes build inputs that the page-map writer requires (`.page-bindings.json`), plus status pages and robots that change `dist/`. The extension's own rebuild phase assumes a complete set of build inputs. Contributing: nothing checks that an extension phase which runs a build is anchored after every phase that writes build inputs.

Files read: the three blueprints' `extension_points`, `extension.yaml`, `page-map-writer.cjs`, `page-assembly-finalize.md`, `rewind-phase.ts`, `reconcile-phase.ts` (headers).

Not inspected: whether other extensions (journey-strategy-buildout, emdash-cms) have the same anchoring problem. Whether finalize's other outputs (CSP, forms config) affect redirect verify.

Related reports: #675 (closed; redirect-map-emission and existing `_redirects` lines, different defect), #678 (closed; rewind support, used here), #598 (closed; inventory when the old site is gone, also hit on this run and handled with URL lists). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-18 (limit 30), "redirect-continuity extension" (limit 8), "page-bindings" (limit 8).


## Source: Tamdoma/tamdoma-framework#762

# page-assembly-finalize ends VERIFICATION_FAILED on a formless site for thank-you.astro, form-error.astro and StatusPanel.astro, which outputs_written declares as conditional

Source: Tamdoma/tamdoma-framework#762
URL: https://github.com/Tamdoma/tamdoma-framework/issues/762

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

A DONE `page-assembly-finalize` run on an ecommerce site with no forms and a project-authored `404.astro` ends `VERIFICATION_FAILED` on 3 paths the subroutine produces only conditionally (Korvat, 2026-11-20, Linux):

```
Skill dev-build-astro blocked: VERIFICATION_FAILED — file: /website//src/pages/thank-you.astro, /website//src/pages/form-error.astro, /website//src/components/StatusPanel.astro, field: obligation, obligation, obligation
```

The subroutine's own `outputs_written` descriptions say these files are emitted "only when at least one collected form entry lacks thank_you_path", "only when collected form entries are non-empty", and "only when the project ships none" (StatusPanel is generated only when the generator runs). The run collected 0 form entries and did not run the generator, which matches the documented no-forms outcome.

## Location

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:47-52` (`outputs_written` thank-you, form-error, StatusPanel) and `:185-217` (generator steps).
- `.claude/hooks/infrastructure/deliverable-verification.ts:95-135` (`collectRouteObligations` turns every `outputs_written` path into a required obligation, with no condition) and check 4 around `:360-395`.

## Reproduction

On a site with no forms and its own `404.astro`, run `page-assembly-finalize` to DONE. Every time.

## Expected behavior

The documented no-forms outcome passes completion verification without operator acceptance.

## Urgency

This blocks `development-page-assembly-finalize` on every formless site that authors its own 404. Workaround: accept the 3 checker problems with `record-residue-acceptance.ts`, then close with `advance-phase.ts`, because the recheck still blocks (filed separately). The alternative, generating thank-you and form-error pages for forms that do not exist, ships dead pages.

## Suspected cause

Agent view. `outputs_written` has no way to mark an entry as conditional, and `collectRouteObligations` treats every entry as unconditional. The condition lives only in prose. The same pattern was fixed one file at a time in #245 (forms.yaml and offers.yaml), #338 (_batch-assignments.candidate.yaml) and #454 (form-keys.yaml). The shared condition in the verifier remains.
Files read: the installed copies above in the consumer repo (not the destination source), and the consumer log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-korvat-development-page-assembly-finalize-r3.md`.
Not inspected: how #245, #338 and #454 were fixed in source (the closing comment reads "delivered by draft-handoff-identity").
Related reports: Tamdoma/tamdoma-framework#454, #338 and #245 (closed). Same mechanism, each on a different file. Searches: "collectRouteObligations", "outputs_written conditional", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#769

# forms-declaration builds forms.yaml from agent-transcribed form_entries, which every finalize and batch log shortened (source: "<route>" for 117 routes)

Source: Tamdoma/tamdoma-framework#769
URL: https://github.com/Tamdoma/tamdoma-framework/issues/769

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The fix below was designed with two consultants (AGY Neon and Claude Code Fable 5.2 high) over two design rounds and one code review, and is the solution. Applied locally on Buffalo Exterminators.

### D1. A script writes forms.yaml

- New `dev-build-astro/scripts/declare-forms.ts` is the only writer of `deliverables/development/forms/forms.yaml`. It builds one `forms-config-v1` entry per distinct route of each `form-keys.yaml` row (`/x` and `/x/` are one route), using the Formspark receipt for `name`.
- Every receipt entry must be `protection: ready`, with the row's `form_id` and `owner` and a `workspace_id`. Otherwise it fails `RECEIPT_ENTRY_NOT_READY`.
- Offer rows (`owner: offer/<slug>`) get `key_env` from `formsKeyEnvFor` and `thank_you_path: /<slug>/thank-you`. Site rows get neither.
- A run replaces every entry owned by its scope (`site`, or `offer/<slug>` with `--offer-slug`) plus every entry whose `form_key` it declares. A removed or renamed form leaves nothing behind, and other offers' entries stay.
- With `--offer-slug` it sets that offer's `form_entries` in `offers.yaml`. An unreserved slug fails `OFFER_NOT_RESERVED`.
- All checks run before the first write, and every write is atomic.
- `finalize/forms-declaration` now runs this script. Its `form_entries_log` input is removed.

### D2. A post-build gate checks forms.yaml against the built pages

- New blocking gate `form-declarations` (`scripts/verify-form-declarations.js`) on route `build-verify` only. forms.yaml does not exist yet at page-assembly-finalize.
- It compares the built pages with forms.yaml in both directions, per (route, action), for Formspark entries only.
- Findings:
  - `FORM_ROUTE_NOT_BUILT`, `FORM_DECLARED_NOT_RENDERED`, `FORM_UNDECLARED`, `FORM_NOT_POST`
  - `FORM_DUPLICATE_ENTRY`
  - `FORM_ACTION_UNWIRED` (a leaked deferred `action="formspark"` marker)
  - `FORMS_YAML_INVALID`
- `forms_path` is now a required input of `phases/build-verify`. Every blueprint with build-verify already binds it.
- The existing `form-integration` validation runs only in the landing-pages blueprint. Website builds had no form-declaration check at all.

### D3. Agents no longer transcribe the per-route list

- `finalize/page-assembly-finalize` Step 6 emits one `form_entries` item per distinct `form_key` and lists no routes. It still feeds `generate-status-pages.mjs --forms` and the finalize CSP pre-check.
- `prep/forms-provision` now says `routes` is the source of every per-route forms.yaml entry, and that offer forms also record every reserved `/<slug>/v/<variant>` route.

### Verification

- `hooks:verify` passes (5501 pass, 0 fail). `test:sb-forms-declaration` passes 9/9, including the gate self-test. `test:sb-offer-forms` passes.
- On this site, the script wrote 117 entries and the gate reports "ok (117 entries, 117 rendered forms)".
- A forms.yaml holding the old shortened entry fails with 117 `FORM_UNDECLARED` and 1 `FORM_ROUTE_NOT_BUILT`.
- Gate tests changed:
  - `gate-route-binding-live-list` now expects the enabled gate set per route.
  - `gate-route-binding-replay` excludes the new gate, because the recording predates it.

Not in scope:
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` still passes `form_entries_log` and patches the old sentences (around lines 1254, 1952-1990, 2089). It is a paid live-model proof outside hooks:verify and needs re-recording.
- `test/offer-forms/run-fixtures.ts` still re-implements the old merge.
- Stale prose: `_shared/subroutines/forms/formspark.md:125-130`, `_shared/schemas/forms-config.md:17-19,93-96` and `page-assembly.md:205` still say per-page entries are collected and merged into forms.yaml.
- Known gate limits, not seen on this site:
  - A template form section marked `conditional: true` and skipped on a member would fail `FORM_DECLARED_NOT_RENDERED`, because forms-provision records every `pages[]` route.
  - Two projects sharing one workspace forms.yaml would fail `FORM_ROUTE_NOT_BUILT` on each other's entries.
- Handover inventory still emits one row per entry, so this site gets 117 rows for one form.

Done when: forms.yaml on every website and landing build is written only by a script from form-keys.yaml plus the receipt, and a build whose rendered Formspark forms differ from forms.yaml fails before deploy.

## Observation

On Buffalo Exterminators (2026-11-20), one form key `site/quote` renders on 117 routes. No log held the 117 per-route entries that `finalize/forms-declaration` was meant to merge into forms.yaml:

- Batch logs: `.spec/workspaces/website/logs/development/dev-assemble-batch/2026-11-19-pa-be-r1-b1.md` (around line 46) has `source: "/bed-bugs (and 16 /bed-bugs/<town> member routes)"`.
- Finalize logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-bca4dd79-dcb5-4d55-82a3-535eed73c259.md` (lines 35-45) and `…fdd621f8-….md` (lines 73-80) have one entry with `source: "<route>"   # 117 routes`.

A faithful forms-declaration run would have written one entry with source `<route>`. The finalize agent rebuilt the 117 entries from `form-keys.yaml` by hand, but only for its CSP pre-check.

## Location

`dev-build-astro`:
- `finalize/page-assembly-finalize` Step 6
- `finalize/forms-declaration`
- `phases/build-verify`
- `local-business-website` phase `development-forms-declaration` (same in national, ecommerce and landing-pages)

## Reproduction

Any site where one template form key renders on many routes. Seen once, on every log that lists the entries.

## Expected behavior

forms.yaml holds one entry per rendered (route, action), and a mismatch fails the build before deploy.

## Urgency

High. A wrong forms.yaml flows into CSP compile, deploy and handover. Workaround: none before this fix, other than hand-building entries.

## Suspected cause

- Main condition: every field of a forms.yaml entry is a pure function of the form-keys row, the route and the receipt entry, yet the framework had agents copy them into logs as prose. One template page renders many routes, so the worker makes one wiring call and naturally summarizes the routes.
- Contributing condition: no website-blueprint check compared forms.yaml with the built pages. `form-integration` runs only on landing pages.
- Whose view: agent and both consultants.
- Files read:
  - `dev-build-astro/subroutines/finalize/{forms-declaration,page-assembly-finalize}.md`
  - `prep/forms-provision.md`
  - `_shared/subroutines/forms/formspark.md`
  - `_shared/schemas/forms-config.md`
  - `scripts/reserve-offer.ts`
  - `integrations/formspark/receipt`
  - the blueprints named above
  - the logs above
- Related reports:
  - Tamdoma/tamdoma-framework#754 (open). Formspark wiring markup in batches, a different defect.
  - #14 and #245 (closed). Earlier forms.yaml write and empty-case failures.
  - Searched Tamdoma/tamdoma-framework, all states: my reports since 2026-11-18 (limit 30) and "forms-declaration form_entries" (limit 8).

## Source: Tamdoma/tamdoma-framework#775

# generate-status-pages.mjs ships a generic light StatusPanel with undefined surface classes, so status pages hide the transparent over-hero header

Source: Tamdoma/tamdoma-framework#775
URL: https://github.com/Tamdoma/tamdoma-framework/issues/775

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted; D1 from Fable, D2 placement from AGY).

- D1. `generate-status-pages.mjs` no longer ships a panel design. `STATUS_PANEL_SOURCE` and its write are removed, and so is `components_written` in the report. At its start the generator halts `STATUS_PANEL_MISSING: <path> does not exist; author it from the design's opening hero component before generating status pages` when `src/components/StatusPanel.astro` is absent.
- D2. StatusPanel is a project component. finalize/page-assembly-finalize Step 8 authors it before running the generator when the project ships none, built on the opening hero component of the site's plainest pages (privacy or terms), never a generic light panel. It takes one `data` prop rendering `hero` (eyebrow, title, lead), `block` (heading, body) and `data.home`, and uses defined tokens and existing components only.
- D3. Tests follow the new contract. The generator self-test fixtures carry a panel by default, and the new fixture P (no panel) halts and writes nothing. The `verify-astro-architecture.js` not-found self-test writes a minimal panel first. The lead-trigger fixture projects `owned-none` and `shared-gtm` gain a minimal `src/components/StatusPanel.astro`.

Verification: generator self-test PASS (53 ok), `test:sb-arch-source-checks` 404-emitted-passes PASS, `test:lead-trigger` ok, `hooks:verify` exit 0 (5499 pass, 0 fail). On Buffalo Exterminators the panel was rebuilt on `SectionHeroMinimal` through dev-build-astro apply-change (handoff 7baaf036), the rebuild (handoff 475d7179) passed all 19 gates, and the render-verify finished-site review (handoff 2bb22879) confirmed from new 360 and 1440 screenshots that the status page header defect is fixed.

Not in scope: an `elementsFromPoint` upgrade of the contrast check (the finished-site review already caught this defect), status page copy, and oklch/oklab color parsing in the contrast script.

Done when: no status page can ship on a panel the design did not provide, and a project with no panel stops in finalize with `STATUS_PANEL_MISSING` instead of getting a generic one.

## Observation

On Buffalo Exterminators, the development-render-verify finished-site review (2026-11-20, screenshots at 360 and 1440) found `/404`, `/thank-you` and `/form-error` opening on a light generic panel. The site header is transparent with a white logo, links and menu button over a dark hero until scroll, so on these pages the header was invisible. The panel used `bg-surface-base` and `bg-surface-elevated`, which the design system does not define.

## Location

`.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (wrote `src/components/StatusPanel.astro` from a built-in template when missing), run by `subroutines/finalize/page-assembly-finalize.md` Step 8.

## Reproduction

Run finalize on any site whose design has a transparent header over a dark hero and whose project has no `StatusPanel.astro`. Open `/404`.

## Expected behavior

Status pages open on the design's own hero so the header reads the same as on every other page.

## Urgency

Every site with an over-hero header ships status pages with an unreadable header. The contrast gates did not catch it. Workaround: hand-author the panel per site.

## Suspected cause

Supported hypothesis (agent and both consultants): #247's fix gave the generator a built-in panel so architecture Check 2 would pass. That panel is design-neutral, so it cannot match any real design's header contract, and its classes reference tokens no design system defines.

Files read: `generate-status-pages.mjs`, `verify-astro-architecture.js`, `page-assembly-finalize.md`, `website/src/components/StatusPanel.astro` (old), `website/src/components/heroes-banners/SectionHeroMinimal.astro`, `website/src/pages/privacy.astro`.

Related reports: Tamdoma/tamdoma-framework#247 (closed, the change that added the built-in panel), #752 (open, status pages in page-assembly prep). Searched Tamdoma/tamdoma-framework, all states, "generate-status-pages StatusPanel" and "StatusPanel status pages header" limit 6, and author @me since 2026-11-18 limit 30.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".
