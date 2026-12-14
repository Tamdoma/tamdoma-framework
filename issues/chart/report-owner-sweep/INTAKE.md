# Intake: report-owner-sweep

## Scope

Each open report that no leaf's `sources` names (#649, #650, #787, #818, #819, #832, #863), plus #780 and #781, ends either closed with the delivering commit or leaf named, or owned by a leaf or a pending step that will close it. #780 and #781 wait on the operator (needs row N1).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#649
- GitHub: Tamdoma/tamdoma-framework#650
- GitHub: Tamdoma/tamdoma-framework#787
- GitHub: Tamdoma/tamdoma-framework#818
- GitHub: Tamdoma/tamdoma-framework#819
- GitHub: Tamdoma/tamdoma-framework#832
- GitHub: Tamdoma/tamdoma-framework#863
- GitHub: Tamdoma/tamdoma-framework#780
- GitHub: Tamdoma/tamdoma-framework#781
- Operator: door message 2026-11-25 (switch-on), door t1xr

## Source: Tamdoma/tamdoma-framework#649

# page-assembly-prep compute-batch-assignments cannot batch template-family pages: page-assembly wants one dynamic route per family, batch-lane refuses units sharing a path, and one unit per family exceeds the size limit

Source: Tamdoma/tamdoma-framework#649
URL: https://github.com/Tamdoma/tamdoma-framework/issues/649

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On an ecommerce site with 194 pages (7 custom, 5 secondary, and 182 template-family members: 150 product, 26 category, 6 collection), `dev-build-astro` route `page-assembly-prep` stops at `prep/compute-batch-assignments` without writing the page-assembly manifest or `_batch-assignments.yaml`. Two contracts conflict:

- `phases/page-assembly` (Page File Strategy Gate) says each resolved member of a named template family renders through one dynamic route, `src/pages/<collection>/[...slug].astro` with `getStaticPaths`, and records one binding per emitted entry.
- `batch-lane.ts` `validatePartition` refuses two units with the same `path` (`output_path collision`). So 150 product units cannot all name the one dynamic route file.
- One unit per family does not fit either. The product family's `schema_facts`, attached per unit by Step 4.2 (`schema_unit_ids`), would be about 490 KB in one unit, which `fit` refuses as `unit-over-limit`.

The only shape the batch lane accepts today is one page file per member (`src/pages/proizvodi/<slug>.astro`), which breaks the dynamic-route rule and gives 182 near-identical page files. A shop would then need a new file for every product added.

## Location

- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Steps 2.2, 4.2, 4.5, 4.6)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:140`, `:240`, `:256`
- `.claude/skills/_shared/scripts/batch-lane.ts:98`, `:138` (`validatePartition`, `output_path collision`)
- Consumer log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-prep-r2.md` (compute-batch-assignments section)

## Reproduction

Run `page-assembly-prep` on an ecommerce project whose family membership resolves template families with many members, with `schema_recommendations_path` bound. Deterministic.

## Expected behavior

Not provided by the reporter beyond: template-family members should be assembled through the one dynamic route per family that page-assembly prescribes, with the batch lane and schema facts accepting that shape.

## Urgency

Blocks page assembly (`development-page-assembly`, dev-assemble-batch) on ecommerce sites. Workaround planned on the consumer: build the three dynamic routes in an operator-approved side walk and batch only the custom and secondary pages, with repairs for family pages routed manually.

## Suspected cause

Agent view. The unit `path` contract in the batch lane assumes one page file per unit. The page-assembly contract for template families assumes one file per family. Schema facts are attached per unit row instead of being referenced from a per-route data file, so a family-sized unit exceeds the size limit.
Files read: the consumer r2 log, `compute-batch-assignments.md`, `page-assembly.md:140-148, 240-256`, `batch-lane.ts:98, 138`. These are installed copies in the consumer repo, not the destination source.
Not inspected: whether `dev-assemble-batch` has a family-route mode, and the render-verify unit derivation for family pages (`verify/render-coverage.md:63` mentions `templates/<family>.json`).
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: "dynamic route batch", "output_path collision", "page-assembly template family" (limit 6 each). See also #643 to #648 from the same site.

## Source: Tamdoma/tamdoma-framework#650

# Framework checks and lessons keep making model quality calls by script; batch phases have no way to close on a recorded model judgment

Source: Tamdoma/tamdoma-framework#650
URL: https://github.com/Tamdoma/tamdoma-framework/issues/650

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Framework-side half of Tamdoma/akrogon#140. The akrogon seed owns the lifecycle rule that stops new proxies at charting, planning and review. This report covers what the framework itself holds:

1. **A batch phase can't close on a model judgment.** `advance-phase.ts` closes an execution phase only when every unit has a complete, current outcome or accepted residue (`.claude/workflow/orchestrator/parallel.md`, step 8). A model decision recorded with its reason has no complete-outcome form of its own. Designers therefore route uncertainty through a failed unit, a gate-bound checker finding and operator residue triage. The serp-wireframing record shows this step by step: "only a gate-bound checker problem covers a unit at close" (`issues/chart/serp-wireframing/forks/stops-locks-trust.md:47`). That is how the per-page THIN_READ stop (F5) came to exist.
2. **Lessons point the other way.** `learnings/LESSONS.md` lines 146, 148, 156, 172, 178, 214 and 243 state the "judge meaning, check literal paths" lesson. They keep gaining new cases in their history files (2026-09-30, 2026-10-01, 2026-10-08, repeated on 2026-11-04 and 2026-11-14) and never an Applied line. Lines 72 and 268 tell the reader the opposite. Line 268 (2026-10-29) moves a model call to "the deterministic floor". Slot D's single-pass count, low confidence: about 48 lines say add, tighten or keep a check, and 7 warn against one.
3. **Current instances.** #645: `check-extracted-entries.js` reports 42 findings on correct ecommerce data. #647: `verify-astro-architecture.js` fails 7 blocking checks on a correct build.
4. **A standing duty with no trigger.** The "Check reviews" pending step in `issues/chart/agent-latitude/CHART.md` says "Owner: operator, who asks for each listing or review ... Done when: never". The block ledger has been read once, on 2026-11-11, after the operator complained again. It does not see leaf-owned gates, planned tests or capture drivers, so it gives false cover.

Operator, 2026-11-17: "There should be no slop checks and tests." / "Everything that the model needs to decide should be loose, and not suffocated by endless tests." / "The intent is to never suffocate the agentic workflow with tests that go against the probabilistic nature of the agent. This has happened a while ago inside of the framework as well."

## Location

- Framework orchestrator: `.claude/workflow/orchestrator/parallel.md` and `.claude/workflow/scripts/advance-phase.ts` (batch close).
- `learnings/LESSONS.md` and `learnings/history/`.
- Chart `agent-latitude` pending steps.
- Checks named in #645 and #647.

## Reproduction

The latest case is serp-wireframing / wireframe-skill-revamp: four paid Buffalo capture attempts ran through the THIN_READ path before the gate was removed by the 2026-11-17 loose-judgment amendment (`issues/open/serp-wireframing/wireframe-skill-revamp/design.md`, "loose judgment"). Earlier cases: #389 (satellite-check-latitude), agent-latitude, halt-prose-match, writer-checker-rule-source.

## Expected behavior

- A unit whose model records a judgment and its reason (for example "facts-only, read too thin because ...") closes as a complete outcome. It needs no failed unit, checker finding or operator acceptance.
- Judgment lessons are retired by transfer into the akrogon rule from Tamdoma/akrogon#140 once it lands, with `Transferred` lines in their history files, not kept as Nits.
- #645 and #647 are judged under the same rule inside the existing framework-check-review chart, not in a second review chart.
- The agent-latitude "Check reviews" duty is dropped once akrogon#140's audit and review rules land.
- Real function checks stay: schema, references, checksums, spend, required records, security, accessibility minimums.
- No new scanner, registry or ledger.

## Urgency

High. It blocks paid runs and leaves repeatedly, and every chart that meets a quality concern rebuilds the pattern. Workaround: the operator asks for named checks to be removed after a blocked run.

## Suspected cause

Supported hypothesis, door A plus consultants B, C and D, blind review 2026-11-17. Earlier framework fixes changed the checks that already existed and left the creation paths alone:
- satellite-check-latitude removed named checks and rejected a general sweep "(scope)" (`forks/test-pinning.md:15`).
- agent-latitude changed admission in one satellite segment and left widening and reviews as operator pending steps. Its pilot still produced 11 form-only rounds against 6, with 8 from one deterministic log-facts check (`issues/closed/agent-latitude/new-rules-pilot/implementation/labels-new.md:223,231`).
- halt-prose-match anchored a text match instead of removing it (`forks/halt-signal.md:31`, dissent).
- The batch-close rule (item 1) is the framework's own reinforcing loop. Any quality worry has to become a gate-bound finding before a phase can close around it.

Whose view: agent, four seats agreeing, with operator words quoted.

Files read: the paths above, plus `issues/chart/{verifier-boundaries,agent-latitude,satellite-check-latitude,halt-prose-match,writer-checker-rule-source,copy-judgment-convergence,serp-wireframing}`.

Not inspected:
- `advance-phase.ts` code beyond the parallel.md rule text.
- Whether an existing outcome field could already carry a recorded judgment. The plan should check this first and reuse it if so.

Related reports:
- Tamdoma/akrogon#140: the lifecycle rule, the main fix.
- #389, closed: earlier satellite case.
- #645 and #647, open: current instances.
- #115: tests pinned to incidental details.
- #640, open: lesson-retirement test red. It is related only in that lessons are touched, a different defect.
- Searched Tamdoma/tamdoma-framework, all states: the author's issues from the last 2 days (limit 30), and the keywords "model judgment check" and "deterministic judgment". None covers this.

## Source: Tamdoma/tamdoma-framework#787

# dev-cf-workers-deploy bring_up sets only SITE on the Workers Builds trigger and starts the first build in the same run, so a site whose build needs other build variables cannot be brought up

Source: Tamdoma/tamdoma-framework#787
URL: https://github.com/Tamdoma/tamdoma-framework/issues/787

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step `deployment-bringup` (2026-11-20, Linux). The skill stopped before any Cloudflare call (hook then reported `NO_LOG`). Reason found by the worker: `bring_up` creates the production Builds trigger, calls `client.setTriggerBuildEnvironment(productionTriggerUuid, "https://<canonical_host>")`, and a few lines later calls `client.triggerBuild(...)` in the same run. `setTriggerBuildEnvironment` writes exactly `{ SITE: site }`. The site's `astro build` needs two more build variables (`PUBLIC_SHOPIFY_STORE_DOMAIN`, `PUBLIC_SHOPIFY_STOREFRONT_TOKEN`, declared in the Astro `env.schema` and read by a `prebuild` Storefront snapshot), so the first build would fail, and there is no point between trigger creation and first build where the operator can add variables in the dashboard. `prep` proved this build closure beforehand (clean clone, empty environment: the prebuild stops on the missing variable) but has no input to carry the finding into `bring_up`.

`.env.production` cannot carry the values either: `site-url-check.js:68` enforces `SITE_ENV_FOREIGN_KEY: .env.production may hold only the SITE key`.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3323` (set environment) and `:3348` (`triggerBuild`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:332-334` (`setTriggerBuildVariables(triggerUuid, { SITE: site })`)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js:68`
- `deploy.yaml` / the prep and bring_up handoff inputs have no field for extra build variables.

## Reproduction

1. Build an Astro site whose build reads a build-time variable other than `SITE` (any headless Shopify site built on the blueprint: Storefront domain and public token).
2. Run `deployment-prep`, push, approve the checkpoint.
3. Run `deployment-bringup`. Every time: the first Workers Build has only `SITE`.

## Expected behavior

`bring_up` can set the build variables the site's build needs before the first build. Suggested fix: an optional list of build variable NAMES in `deploy.yaml` (written by `prep`, e.g. `worker.build_env: [PUBLIC_SHOPIFY_STORE_DOMAIN, PUBLIC_SHOPIFY_STOREFRONT_TOKEN]`), whose values `bring_up` reads from the process environment and merges with `SITE` in the one `setTriggerBuildVariables` call (production and preview triggers), halting `MISSING_ENV` with the name when one is absent, values redacted like tokens. `prep` could fill the list from the Astro `env.schema` keys it already sees while proving the build closure. A rerun of `bring_up` should also not drop variables it did not set.

## Urgency

Blocks `deployment-bringup` for every site whose build needs a variable besides `SITE`. Workaround used on Korvat (operator decision): the two public values go into a tracked file in the site repo that the build loads itself. That only works because both values are public; a site with a secret build variable has no workaround inside the framework. Not verified: whether a `bring_up` rerun overwrites variables an operator added to the trigger by hand.

## Suspected cause

Supported hypothesis: `setTriggerBuildEnvironment` was written for static sites whose only build-time input is the site URL, and bring-up has no step boundary between trigger creation and the first build.
Whose view: agent (worker read of the code, lead re-read of the cited lines).
Files read: the three files above in the consumer repo's installed framework copy (framework update of 2026-11-19), not the framework source repository.
Not inspected: `setTriggerBuildVariables` body (merge or replace semantics), the preview trigger path, the emdash runtime profile.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, own reports since 2026-11-18 limit 30, and "bring_up build variables" limit 8).

## Source: Tamdoma/tamdoma-framework#818

# Thin town pages could not show their nearby-town links as tiles, because a composition section cannot take its heading from writer copy and its tiles from canonical route data

Source: Tamdoma/tamdoma-framework#818
URL: https://github.com/Tamdoma/tamdoma-framework/issues/818

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-22.

- The browser review flagged town pages whose service-area section was one sentence instead of town tiles.
- The town list exists as canonical route data (`location-family-routes`). The section's heading and intro come from writer copy.
- The compositions run found it could not bind both: "The service-area-map town tiles cannot be bound to `location-family-routes` without a component change and a composition contract change." (compositions log `2026-11-22-116e69d0-…md:25`). Its fix needs a `routes` prop on the component and a contract change that lets a route projection sit beside a writer source (same log, line 100).
- The thin town pages kept a one-sentence note with inline town links.

## Location

- `.claude/skills/design-create-compositions/kit/contracts.md:75`: "`content_source` or `dataSource`: Exactly one content authority." A `content_source` may list several writer sections, but it cannot be combined with a `dataSource`.
- `.claude/skills/design-create-compositions/kit/contracts.md:81`: the canonical projections, including `location-family-routes`.

## Reproduction

1. Bind a service-area section on a town template that needs a writer heading and intro plus the canonical town list as tiles.
2. The contract allows `content_source` or `dataSource`, not both.

Frequency: every local site with town or geo pages that show nearby towns.

## Expected behavior

A section can take its heading and intro from writer copy and its tiles from a canonical route projection.

## Urgency

Low to medium. Pages render. Thin town pages show a sentence where a designed list of towns belongs.

## Suspected cause

Supported hypothesis: the one-content-authority rule (`contracts.md:75`) has no case for writer framing plus canonical items.

Whose view: agent and the design-create-compositions run of this walk.

Files read: `contracts.md:70-85`, compositions log `116e69d0` lines 25 and 100.

Not inspected: `.claude/docs/canonical-data-sources.md`, the component's props.

Related reports:
- none found. Searched "dataSource content_source", "service area tiles", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#819

# A rating removed from the site by operator decision stayed in 129 writer unit specs and the business record, so a later rewrite can bring it back

Source: Tamdoma/tamdoma-framework#819
URL: https://github.com/Tamdoma/tamdoma-framework/issues/819

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, 2026-11-21.

- Operator decision D8 removed the Sanborn "Rated 5.0 on Google" text from the site. A dev-build-astro apply-change run did it in `website/src` (log `2026-11-21-cacb9df6-…md:19,23,30`).
- The writer unit specs still carry it. `.spec/workspaces/website/context/writing/buffalo-exterminators/unit-specs/{lockport,wheatfield,ticks-sanborn-ny}.yaml` hold "Rated 5.0 on Google" in their meta description (line 10) and `google_rating: 5.0 stars from 14 Google reviews` (line 100 in the first two, line 98 in the third). 129 unit specs contain the "Sanborn office 5.0 from 14" source fact.
- The business record still has it: `.spec/shared/business/locations/sanborn-ny/info.md:10`.
- The same log says a write-content rerun from these specs could bring the text back (`cacb9df6-…md:63`).

## Location

- `.claude/skills/write-review-copy/subroutines/lanes/website.md:12`: facts are read from the unit spec.
- `.claude/workflow/orchestrator/parallel.md:105`: a rewrite re-specs only the selected pages.

## Reproduction

1. Remove a fact from built pages by review or apply-change.
2. Rerun write-content on a page whose spec or record still holds it.
3. The fact comes back.

Frequency: every site with a client-review walk that removes a fact.

## Expected behavior

A fact removed by an approved decision does not come back on a later rewrite.

## Urgency

Medium. Nothing breaks now. A later rewrite can undo an approved removal without notice.

## Suspected cause

Supported hypothesis: the change landed in the output only. The specs and the record a writer reads on the next run keep the old fact, and nothing clears it. A rewrite re-specs the selected pages from the record (`parallel.md:105`), so prep would likely copy the rating back even if the specs were cleaned. Specs not selected keep it as is.

Whose view: agent and Claude Fable (an approved change lives in one layer only).

Files read: dev-build-astro log `cacb9df6`, three unit specs, `sanborn-ny/info.md`, `lanes/website.md:10-26`, `parallel.md:103-107`.

Not inspected: write-content prep code that builds unit specs from records, so "prep copies the rating back" is inferred.

Related reports:
- none found. Searched "unit spec stale fact", "removed fact rewrite", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#832

# An SEO plan H1 change never reached the built pages, because the hero H1 is stored three times and page data reads the writer copy, and the H1 gate checks only count

Source: Tamdoma/tamdoma-framework#832
URL: https://github.com/Tamdoma/tamdoma-framework/issues/832

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- The operator asked for the H1s that repeat the Google rating to be rewritten. test-audit-technical-seo changed 19 H1 rows in `meta-mapping.md` (log `.spec/workspaces/website/logs/testing/test-audit-technical-seo/2026-11-22-455f3973-55a1-465a-9e5d-350ca60ddf44.md:27-47`). Its check passed.
- data-extraction-finalize then found none of the 19 new H1s in the page data. Each page takes its H1 from the `#` line of its writer page, and the writer pages still held the old H1s (for example `depew.md` "Depew Pest Control With Over 1,500 Google Reviews"). Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-c7ca0489-1b53-43ef-a162-0f75a8dd1e88.md`.
- To ship 19 H1s, the walk needed an SEO plan run, a copy review run to copy each H1 into the writer page, 19 pages of agent re-extraction, finalize and a build.
- The build's `h1-meta-content` gate would have passed with the old H1s. It checks only that each page has exactly one non-empty H1.

## Location

- `.claude/skills/write-content/kit/contracts.md:76,295`: "Hero H1 canonical source: `inputs.seo.h1` (the meta-mapping H1)". write-content copies it into each unit spec and then into the writer page `#` line.
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts:2,50`: the meta-mapping H1 is copied into unit specs at prep.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:22-30`: findings are `META_H1_EMPTY` and `META_H1_DUPLICATE` only.

## Reproduction

1. Change an H1 in `meta-mapping.md` after writing.
2. Re-extract, finalize and build.
3. The built page keeps the old H1, and every gate passes.

Seen once, on 19 routes.

## Expected behavior

A page's H1 has one stored home. A change to it reaches the built page through the build alone, with no copy review or agent re-extraction.

## Urgency

Medium. An approved SEO change silently does not ship, and shipping it costs a full repair round. Workaround: a copy review run copies each H1 into the writer page, then the pages are re-extracted.

## Suspected cause

- Supported hypothesis (agent): the H1 is stored three times (meta-mapping, unit spec, writer page `#` line). Only the last one feeds page data, and no check compares it with the first.
- Files read: the files above and the two logs.
- Not inspected: whether titles and meta descriptions take the same route (they appear to be read from meta-mapping at build time).
- Related reports: #826 (agent extraction of template pages; same pattern of a stored copy only an agent can refresh), #819 (one fact copied into 129 unit specs), #808 (review changed meta-mapping H1 cells, the reverse direction), #707 (H1 keyword source, different defect). Searched Tamdoma/tamdoma-framework, all states, queries "H1 meta-mapping", "meta-mapping writer H1" and "h1-meta-content", limit 6.

## Source: Tamdoma/tamdoma-framework#863

# Satellite site-design headers overflow or break at phone width on 7 of 10 sites after passing check-site-design; the brand and labeled menu toggle do not fit at 360px

Source: Tamdoma/tamdoma-framework#863
URL: https://github.com/Tamdoma/tamdoma-framework/issues/863

Origin repo: MDConsultingNY/vein-center-doctor

Unverified intake.

## Observation

On network `vein-center-clifton-nj-2026-11` (renderer 1.18.1), the design phase saved packages for 10 sites and the phase closed after `check-site-design.ts`. Rendered review then found phone header defects on 7 sites:

- Sites 1, 3, 5, 6, 7 and 10: the header toggle ran past a 360px viewport by 40, 25, 42, 66, 25 and 56px, so every page scrolled sideways. Reported selectors include a fixed-width `.site-logo` and a `flex-shrink: 0` brand beside the labeled `.site-menu > summary`.
- Site 4: the wordmark broke mid-word ("Circulatio / n Notes") at 360px.

Labels included "Guide sections", "Prep lists", "Question desks", "Journal sections", "Comparisons" and "Symptom checks".

## Location

Blueprint `satellite-network-v2`, phase `network-homepage-design`. `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/_shared/scripts/check-site-design.ts`, `.claude/skills/_shared/libraries/site-design.ts`.

## Reproduction

1. Run `network-homepage-design` for a 10-site network.
2. Run `check-site-design.ts`. It passes.
3. Build and run the rendered review at 360px.

Frequency: 7 of 10 sites on one network.

## Expected behavior

A saved site-design package fits its header at 360px, or the design phase reports that it does not.

## Urgency

Moderate. Rendered review catches it, so it does not ship, but it spent the one design repair allowance on 7 sites. Sites 7 and 10 then had later defects recorded as `design-blocked`, which needed an operator redesign request. Workaround: let rendered review find it and run design repairs.

## Suspected cause

Supported hypothesis: nothing at save time measures phone width. A search for `360`, `overflow`, `viewport` and `phone` in `check-site-design.ts` and `site-design.ts` had no matches, and a search of `site-design.md` for `360` and `overflow` showed no header-fit rule. The final gate in `site-design.md` relies on `check-site-design.ts`, which also runs the frozen renderer in prepare mode. The renderer owns the labeled toggle while each package sets its brand width.

Whose view: agent.

Files read (installed consumer copies of cddfcc1, not the destination source): `site-design.md` in part, the searches above, `08-review/repairs.json`, and the rendered-review logs for rounds 1 to 5.

Not inspected or would disprove: the bundle's prepare-mode checks, shared design libraries the units load, and whether the packages were designed on an older framework release than cddfcc1.

Related reports: Tamdoma/tamdoma-framework#344 (closed, broken phone headers before the site-design phase existed), #334, #335 and #364 (closed, sideways scroll at 360px from other causes). Searched Tamdoma/tamdoma-framework for own reports since 2026-11-21 (limit 50) and by keyword "header overflow phone", "site-menu overflow", "horizontal scroll phone", "overflow 360", "check-site-design", "site-design phone", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#780

# Legacy admin-fetchmerge SKILL.md survives the update and still merges tamdomasource/main with full history, bringing in .github/workflows/release-branch.yml, which blocks git push without the workflow scope

Source: Tamdoma/tamdoma-framework#780
URL: https://github.com/Tamdoma/tamdoma-framework/issues/780

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

A consumer with a pre-release framework copy ran `/admin-fetchmerge`, as the transition note in `.claude/workflow/orchestrator.md` ("run your previous updater one last time before this release") directs. The legacy SKILL.md step 2 runs `git merge tamdomasource/main --allow-unrelated-histories`.

- The merge brought in about 44,800 files and 12,000 commits of framework history (issues/, learnings/, shared/, integrations/, reports), with 205 conflicts (200 under `.claude/`).
- It included `.github/workflows/release-branch.yml` and 5 history commits touching `.github/workflows/`. `git push origin main` was then rejected: `refusing to allow an OAuth App to create or update workflow .github/workflows/release-branch.yml without workflow scope`. Deleting the file in a new commit does not help, because GitHub checks every pushed commit. The consumer had to rebuild the merge as a single-parent snapshot commit without the history.
- After a later `bun run framework:update`, `admin-fetchmerge/SKILL.md` is listed as `unresolved-retired` and kept, so the old merge-main instructions stay invocable in the consumer.

## Location

`.claude/skills/admin-fetchmerge/SKILL.md` (legacy consumer copy, step 2), `.claude/workflow/orchestrator.md` transition note, `tamdomasource/main` `.github/workflows/release-branch.yml`.

## Reproduction

1. Consumer with a framework copy from before the release branch (no `.claude/installed-release`).
2. Run `/admin-fetchmerge` as documented.
3. Resolve conflicts and `git push origin main` with a token lacking `workflow` scope: rejected.
4. Run `bun run framework:update --check`: `unresolved-retired: .claude/skills/admin-fetchmerge/SKILL.md`.

## Expected behavior

The transition path never merges `main` (framework history and CI) into a consumer, and the retired legacy skill stops being invocable after the update.

## Urgency

Every older consumer following the transition note can end up with framework CI and history in its repo, and a blocked push. Workaround: rebuild the merge commit as a single-parent snapshot without `.github/`, then delete `admin-fetchmerge/` by hand.

## Suspected cause

Agent view. The legacy SKILL.md is a consumer-side file the release no longer ships, so the updater keeps it (`unresolved-retired`), and its text targets `tamdomasource/main`, not `release`. #250 stripped the workflow from the release snapshot only; `main` still carries it.
Files read: consumer `.claude/skills/admin-fetchmerge/SKILL.md`, release `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (forward shim), `.claude/workflow/orchestrator.md`, `git ls-tree tamdomasource/main .github`.
Not inspected: how the updater decides to keep vs remove retired skill folders on a markerless consumer.
Related reports: Tamdoma/tamdoma-framework#250 (workflow in release snapshot, closed; this is the main-merge path), #107 (legacy transition failures, closed), #255 (retired files kept on markerless adoption, closed). Searched Tamdoma/tamdoma-framework, all states, "fetchmerge", "release-branch.yml workflow", limit 6.

## Source: Tamdoma/tamdoma-framework#781

# First framework:update on a markerless consumer still refuses every pre-release framework file as unmatched-overlap (378 refusals on release b47623a), with no flag to adopt them

Source: Tamdoma/tamdoma-framework#781
URL: https://github.com/Tamdoma/tamdoma-framework/issues/781

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

On a consumer with a framework copy from January 2026 (no `.claude/installed-release` marker), the release updater (`run-factory-update.ts` from `tamdomasource/release` b47623a0343819b99223740f501c739aa2b1e5a2) run with `--check` printed 378 `refusal: <path> unmatched-overlap` lines and exited 1. Examples: `.claude/settings.json`, `.claude/schemas/skill.schema.yaml`, `.claude/agents/README.md`, 58 files under `.claude/skills/dev-build-astro/`, 54 under `arch-create-analytics-config/`.

The refused files are old framework versions. Their blobs are absent from the release's shipped set, and the only local edits were the framework's own `tamdoma-` to prefix renames. `--overwrite` does not clear refusals, so the only way forward was a full git merge of the framework.

## Location

`bun run framework:update` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `planUpdate` markerless branch, lines ~370-386 in release b47623a).

## Reproduction

1. Consumer whose framework predates the release branch, no `.claude/installed-release`.
2. Fetch `tamdomasource`, extract `run-factory-update.ts` and `root-files.ts` from `tamdomasource/release`, run with `--check` from the consumer root.
3. Hundreds of `unmatched-overlap` refusals, exit 1.

## Expected behavior

A supported adoption path for markerless consumers whose framework files are older framework versions, for example an explicit adopt or overwrite option for owned paths.

## Urgency

Blocks the snapshot updater for every consumer older than the shipped-history window. Workaround: merge the framework by hand (see the related report on legacy fetchmerge), after which the updater runs clean.

## Suspected cause

Agent view. In the markerless branch, a path that differs from the incoming release and whose blob is not in `shipped` is refused. `shipped` only covers release-branch history, so pre-release framework copies can never match, and refusals are hard stops not affected by `--overwrite`.
Files read: release `run-factory-update.ts` (`planUpdate`, refusal handling, `--overwrite` path), `admin-factory-update/SKILL.md`.
Not inspected: how far back the `shipped` set reaches.
Related reports: Tamdoma/tamdoma-framework#107 (same refusals, 614 lines, closed; this is a recurrence on a later release), #565 (consumer value never shipped, closed, different path). Searched Tamdoma/tamdoma-framework, all states, "unmatched-overlap", "markerless adoption", limit 6.

## Source: operator door message 2026-11-25 (switch-on)

"Let's do all of them. Full autopilot mode. Slot b consultant: agy neon high effort, slot c consultant: pi muse wonder full 1.0. Default lifecyle slots. Full autopilot mode. w-framework watcher agent is ready so nudge as you hand off. Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Answering A's offer in the door (t1xr, 2026-11-25): (1) check the seven open reports no leaf owns (#649, #650, #787, #818, #819, #832, #863), close the delivered ones and chart the rest; (2) chart the seven new reports #876 to #882; (3) the operator's yes or no on #780 and #781. A's reading: "all of them" hands all three; option 3 needs the operator's own yes or no, so it is needs row N1, not an A pick. Reports #883 to #911, pulled at 2026-11-25T10:36:12Z after the offer, are not handed; A asked the operator whether to add them.

## Agent findings

Each identity here is already in an earlier chart's INTAKE.md and in no leaf's `sources` (checked 2026-11-25 by exact identity over issues/open and issues/closed): #649 #650 extraction-lane, #787 workers-deploy, #818 thin-and-geo-templates, #819 #832 one-home-per-fact, #863 satellite-design-fit, #780 #781 framework-update-legacy (#650 also framework-model-judgment). The operator handed them again on 2026-11-25, so this chart resolves each without reassigning the earlier chart's record: close with evidence, or name the leaf or pending step that owns it. #818, #819 and #832 carry seed decisions already taken in their charts (thin-and-geo-templates/forks/seed-818.md, one-home-per-fact/forks/seed-819.md, seed-832.md); the account check is not re-run.

## Source: operator door message 2026-11-25 (needs answers)

n1 close, n3 yes

## Source: operator door message 2026-11-25 (N2 and N4)

n2 <- that account info is in .env in the variables. Get it through bun so you don't read directly. 

N4 <- do it yourself.

## Source: operator door message 2026-12-01 (switch-on)

Reply to A's plan (A1 look at report-owner-sweep and local-landing-services and resume or end each; A2 close the no-owner reports that are already fixed or duplicates with the reason; A3 chart what is left with #953-#956; A4 commit the akrogon chart folder; consultants B t4mt and C t4mv kept), verbatim:

"go, autopilot, full automated mode."

Earlier in the same conversation, verbatim: "We need a pipeline that removes the human from the loop as much as possible. But at the same time, it needs to be elegant and clear without cramming on more unnecessary code. If anything, we should remove redundant code."

## Source: operator, door message 2026-12-05 (semi-autopilot)

"when this is done, let's continue charting everything that I owe you from yesterday and before. This time semi-autopilot mode, I only want to focus on singposts, but make them detailed and precise, so I contribute to the pathway of all forks." and, after the handed list was shown, "ok, conitnue"

## Source: operator door message 2026-12-13 (needs answers, 2026-12-13T08:35:30Z)

n1 - done | n2 - https://tamdoma.ai | n6 - no, make it an option still. We can choose between the two | n3 yes | n4a | n4b | n7 yes |

## Source: operator door message 2026-12-14 (needs answers and continue)

a1 allow in chrome | a2 you do it yourself | a3 I put them all in the .env (both primeindexer and monkeyindexer | o2

ok, go
