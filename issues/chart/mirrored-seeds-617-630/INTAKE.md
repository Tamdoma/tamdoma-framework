# Intake: mirrored-seeds-617-630

## Scope

Every mirrored seed not in an open or closed leaf's `sources` or any chart intake at 2026-11-13T21:10Z: #617 to #625 and #627 to #630. Handed to A by the operator's 2026-11-13T20:29:43Z changed list (C1 yes, "Chart everything you need to"). Grouping and destinations: pending map by fresh A, who may split them into several charts.

Split by A at the map, 2026-11-13 (slots/map-merged.md): this chart keeps #618, #619, #622, #625, #627, #629, #630. Moved to their own charts, each copying its Source section verbatim from here: #628 residual to purchase-decline-stop, #624 to live-dilutor-repair, #623 to menu-script, #617 to rewrite-sibling-check, #621 to skills-typecheck, #620 to website-url-rule. Their GitHub provenance moves with them; this chart's leaves carry only its own seven identities.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#617, moved to issues/chart/rewrite-sibling-check/INTAKE.md 2026-11-14
- GitHub: Tamdoma/tamdoma-framework#618
- GitHub: Tamdoma/tamdoma-framework#619
- GitHub: Tamdoma/tamdoma-framework#620, moved to issues/chart/website-url-rule/INTAKE.md 2026-11-14
- GitHub: Tamdoma/tamdoma-framework#621, moved to issues/chart/skills-typecheck/INTAKE.md 2026-11-14
- GitHub: Tamdoma/tamdoma-framework#622
- GitHub: Tamdoma/tamdoma-framework#623, moved to issues/chart/menu-script/INTAKE.md 2026-11-13
- GitHub: Tamdoma/tamdoma-framework#624, moved to issues/chart/live-dilutor-repair/INTAKE.md 2026-11-13
- GitHub: Tamdoma/tamdoma-framework#625
- GitHub: Tamdoma/tamdoma-framework#627
- GitHub: Tamdoma/tamdoma-framework#628, moved to issues/chart/purchase-decline-stop/INTAKE.md 2026-11-13
- GitHub: Tamdoma/tamdoma-framework#629
- GitHub: Tamdoma/tamdoma-framework#630
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#617

# batch-lane.ts rewrite refuses ecommerce units with SIBLING_HERO_MISSING because product and category pages have no `hero` section

Source: Tamdoma/tamdoma-framework#617
URL: https://github.com/Tamdoma/tamdoma-framework/issues/617

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`batch-lane.ts rewrite` stops before writing any handoff with `SIBLING_HERO_MISSING:<unit_id>` on an ecommerce site, so the documented selected-page rewrite lane cannot batch new pages added to a finished site.

- With `--units` set to 76 new units (66 products, 7 categories, 3 brand pages), it exits with `SIBLING_HERO_MISSING:kuharski-nozevi`.
- With `--units` restricted to the 66 product units, it exits with `SIBLING_HERO_MISSING:kuharski-noz-20-5-cm-xinzuo-b5s`.
- In a second attempt, a local fallback used each sibling's first non-breadcrumb section in place of `hero`. That fails `batch-lane: reason=context-over-limit skill=write-batch batch=8 size=321994 pages_needed=12 max_pages=10`, because every product under the flat `/proizvodi/` parent has about 140 siblings and each one carries its full `product-detail` block.

## Location

- `.claude/skills/_shared/scripts/batch-size-fit.ts:165`, `siblingHeroes()` as called from `rewriteBatchItems()`.
- Reached through `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite` (selected-page rewrite, `.claude/workflow/orchestrator/parallel.md:98-108`).
- Project Korvat (ecommerce-website blueprint), Linux.

## Reproduction

1. Finished ecommerce site with 120 written pages. Run a full write-content prep to 196 units: the 120 existing pages plus 76 new ones.
2. Run `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> 2026-11-12-korvat-fox-cw 1 <objective> <log-dir> content-writing write-batch --units <76 new ids>`.
3. It exits with `SIBLING_HERO_MISSING:kuharski-nozevi` every time.

Seen once on 2026-11-12. The same result is expected for any ecommerce site whose pages follow the ecommerce wireframes.

## Expected behavior

`rewrite` emits handoffs for the selected units on ecommerce sites, as it does on service sites, and the sibling payload stays within the batch size limit for flat product routes.

## Urgency

This blocks adding new pages to any finished ecommerce site through the documented rewrite lane. Plain `create` is no alternative, because it would also emit the untouched written pages.

Workaround used once: a temporary local patch at line 165 made a sibling without a `hero` section be skipped (`return []`), the same way a sibling without a page file is already skipped. `rewrite` then produced 21 handoffs covering exactly the 76 selected units, with empty `sibling_heroes`. The file was restored afterwards (git clean). The sibling repeat check for those pages then falls to the later write-review-copy pass.

## Suspected cause

- **Main condition:** `siblingHeroes()` reads `parseSections(page).get('hero')` for every route-parent sibling and throws `SIBLING_HERO_MISSING` when that key is absent. It assumes every written page has a section named `hero`.
- **Contributing condition 1:** ecommerce pages written to the framework's own wireframes never have a `hero` section.
  - `arch-create-wireframe/libraries/ecommerce-section-patterns.md:10` names the PDP lead section `product-detail`.
  - The Korvat category and brand pages open with `breadcrumb-trail` and then `listing-intro`.
  - write-content takes canonical section names from `wireframes_path`, which overrides the `<!-- section: hero -->` template in `write-content/subroutines/units/category-page.md:173`.
- **Contributing condition 2:** `.claude/hooks/tests/batch-lane-rewrite.test.ts` uses only service-page fixtures (sports-injury, pelvic-floor, post-surgical-rehab) that carry `hero` sections, so the ecommerce shape is not covered.
- **Contributing condition 3:** sibling scope is the route parent. Flat product routes give each product every other product as a sibling, so any lead-section substitute multiplies the payload.

Whose view: both, the reporter and the agent.

Files read:
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (lines 130-185)
- `.claude/skills/_shared/scripts/batch-lane.ts` (rewrite, selectUnits, validatePartition)
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/skills/write-batch/SKILL.md:73`
- `.claude/skills/write-content/subroutines/units/category-page.md`
- `.claude/skills/arch-create-wireframe/libraries/ecommerce-section-patterns.md`
- `.claude/hooks/tests/batch-lane-rewrite.test.ts` (headers and test names)
- Korvat pages `category-pages/kuharski-nozevi.md`, `category-pages/xinzuo.md`, `product-pages/kuharski-noz-20-5-cm-xinzuo-b5s.md`

These are the framework copies vendored into the consumer repo, not the framework source.

Not inspected: whether other ecommerce or national blueprints' wireframes ever emit a `hero` section, and whether `write-batch` relies on non-empty `sibling_heroes` for rewrite units beyond the log section at `write-batch/SKILL.md:73`.

Related reports: Tamdoma/tamdoma-framework#187 (closed), about sibling-block repetition in write-content service copy. It is the likely origin of the sibling repeat check, a different defect. Searched Tamdoma/tamdoma-framework, all states: the filing account's reports since 2026-11-10 (limit 30), "SIBLING_HERO_MISSING" (limit 10, none), and "sibling heroes rewrite" (limit 10).

## Source: Tamdoma/tamdoma-framework#618

# test:factory-update fails in every consumer repo: release-strip workflow-step reads .github/workflows/release-branch.yml, which releases strip since #250, so framework:verify rest-b is always red

Source: Tamdoma/tamdoma-framework#618
URL: https://github.com/Tamdoma/tamdoma-framework/issues/618

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

In a consumer repo on release 16d679d841006c0f235cd8fa9ad7a153f105e2e9 (Linux), `bun run test:factory-update` fails:

```
FAIL workflow-step: ENOENT: no such file or directory, open '<consumer root>/.github/workflows/release-branch.yml'
FAILED (1):
FAIL release-strip.fixtures.ts
```

Because of this, `framework:verify` exits 1 in stage `framework:verify:rest-b`. satellite-network-v2 content-finalize then reported it as LOG_RESIDUE ("framework:verify passing: exited 1 in stage framework:verify:rest-b"), and the operator had to triage it. The other 39 rest-b scripts pass when run one at a time.

Also seen: interrupted or failed factory-update runs left `/tmp/factory-transition-*` folders behind, each a full clone of the consumer repo (3.7 GB, 2.2 GB and 1.4 GB, 7.3 GB total). `/tmp` is tmpfs on this machine, so this used RAM and filled the tmpfs quota. Later rest-b tests (test:committed-site-env, test:drip-cadence, test:mpa-navigation, test:e2e:hero-small-h1) then failed with `EDQUOT` or `bun install ... exited 1`. All four passed after the folders were deleted.

## Location

- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`, Criterion 2 `workflowStep()`
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` and `transition-five.fixtures.ts` (temp clones)
- Command: `bun run framework:verify`, or directly `bun run test:factory-update`

## Reproduction

1. In any consumer repo installed from a release, run `bun run test:factory-update`.
2. It fails every time with the ENOENT above.

## Expected behavior

`test:factory-update` passes in consumer repos. Fixture temp clones are removed even when a fixture fails.

## Urgency

`framework:verify` is red in every consumer. Every phase that checks it (for example satellite content-finalize) reports residue that the operator must accept by hand. The leaked clones can use several GB of RAM-backed /tmp and break unrelated tests. Workaround: accept the residue, and run `rm -rf /tmp/factory-transition-*`.

## Suspected cause

Main: `workflowStep()` reads the live file `path.join(WORKTREE_ROOT, ".github/workflows/release-branch.yml")`, where `WORKTREE_ROOT` is the repo root (`fixture-harness.ts:24`). Since #250, `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts:15` (`["issues", ".github/workflows/release-branch.yml"]`) removes that file from every release, so no consumer has it. The check can only pass in the framework source repo.

Contributing (leak): `transition-single.fixtures.ts` creates `tmpRoot` with `mkdtempSync(path.join(tmpdir(), "factory-transition-"))` (line 33), clones `LIVE_ROOT` into it (line 54), and calls `rmSync(tmpRoot, ...)` only on its last line (line 160), with no `finally`. Any thrown error or kill leaves the full clone behind. `transition-five.fixtures.ts:33` uses the same pattern (its cleanup was not read).

Whose view: both (reporter saw the failures, agent read the code).

Files read: release-strip.fixtures.ts (lines 1-110), release-build.ts (lines 1-40), fixture-harness.ts (WORKTREE_ROOT, cleanupPair), transition-single.fixtures.ts (tmpRoot, clone, rmSync lines). These are installed copies in the consumer repo, not the destination source.

Not inspected: the rest of transition-five.fixtures.ts, and whether the source repo's CI runs this test only in the framework checkout.

Related reports: Tamdoma/tamdoma-framework#250 (closed; its fix added the strip this test now trips on). Tamdoma/tamdoma-framework#190 (closed; an earlier consumer-only failure of test:factory-update, from a different cause: a space in the path). Tamdoma/tamdoma-framework#460 (closed; same class: a test that assumes framework-only state fails in consumers). Searched Tamdoma/tamdoma-framework, all states: "release-branch.yml", "release-strip", "release-strip workflow-step", "factory-update consumer" (limit 8-10 each), plus my own reports since 2026-11-10 (limit 30).

## Source: Tamdoma/tamdoma-framework#619

# test:satellite-network-plan fails in the framework repo and in consumers: artifact-contracts "no file references its path" git-greps the whole tree, and issues/ records name the retired link-plan schema path

Source: Tamdoma/tamdoma-framework#619
URL: https://github.com/Tamdoma/tamdoma-framework/issues/619

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

`bun run framework:verify:rest-b` exits 1. The only failing script is `test:satellite-network-plan` (264 pass, 1 fail):

```
(fail) one link-plan schema > the write-network-link-plan copy is gone and no file references its path
error: expect(received).toBe(expected)
- ""
+ "issues/closed/client-link-footprint/chart/slots/client-link-rule-B.md:94:...
+ issues/closed/client-link-footprint/one-client-link/plan.md:67: ...
+ issues/history/leaf-migration/satellite-producer-contracts/... (32 lines)
```

Every match is under `issues/`. Outside `issues/`, `git grep -F 'write-network-link-plan/link-plan.schema.json' HEAD -- ':!issues'` finds nothing. On framework `main` (aeb0b7f82), the same `git grep -l` finds 26 files, so the test should fail there too.

This is why satellite-network-v2 content-finalize records `framework:verify` residue in stage rest-b. The earlier residue note blamed `test:factory-update` (#618), which is now fixed locally. This test is the remaining failure.

## Location

- `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts:160-171`, test "the write-network-link-plan copy is gone and no file references its path"
- Command: `bun run test:satellite-network-plan`, run inside `framework:verify:rest-b`
- Seen on release 16d679d841006c0f235cd8fa9ad7a153f105e2e9 in a consumer repo (Linux). That consumer tracks 7143 files under `issues/`, added before releases started dropping it.

## Reproduction

`bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` in any checkout whose `issues/` contains the closed client-link-footprint or leaf-migration records. It fails every time.

## Expected behavior

The test fails only when live framework files reference the retired path, not closed issue records.

## Urgency

`framework:verify` stays red, and every phase that checks it reports residue the operator must triage. Workaround: none short of a local edit.

## Suspected cause

The test runs `git grep -n --fixed-strings 'write-network-link-plan/link-plan.schema.json'` from `WORKTREE` with no pathspec. Closed issue records under `issues/` (client-link-footprint, legacy-route-retirement, satellite-network-simplify, history/leaf-migration) name that path as history, so the grep can never be empty while those records are in the tree.

Contributing: consumers that were set up before `RELEASE_DROPS` stripped `issues/` (#250) still track `issues/`, and releases never remove it.

Whose view: agent.

Files read: artifact-contracts.test.ts lines 160-171, in both the installed consumer copy and `tamdomasource/main`. The installed copy is not the destination source. Neither copy's history was inspected.

Not inspected: whether framework CI runs this test, or excludes `issues/` some other way.

Related reports: Tamdoma/tamdoma-framework#618 (open; another rest-b test that fails in consumers, from a different cause). Tamdoma/tamdoma-framework#250 (closed; added the `issues/` strip). Searched Tamdoma/tamdoma-framework, all states: "artifact-contracts", "link-plan.schema.json git grep", "write-network-link-plan copy is gone", "satellite-network-plan test" (limit 6 each), plus my own reports since 2026-11-10 (limit 30). None covers this failure.

## Source: Tamdoma/tamdoma-framework#620

# Website URL rule change: every URL flat or at most 2 levels, no /services/ prefix; old 3-level combo exception is written in 5 places

Source: Tamdoma/tamdoma-framework#620
URL: https://github.com/Tamdoma/tamdoma-framework/issues/620

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

The operator set a new URL rule for every website buildout blueprint (2026-11-12):

1. Every URL is flat or at most 2 levels deep. No URL has 3 levels.
2. The `/services/` prefix is removed from the URL structure. A service page is `/<service>/`, not `/services/<service>/`.
3. A page that used to be third level, such as a service in a town, is `/<service>/<town>/` (preferred) or `/<service>-<town>/`. Example: `/botox/summit-nj/`, never `/services/botox/summit-nj/`.

The framework states the opposite today: local sites get 2 levels with a 3-level exception for SERVICE-LOCATION and SERVICE-AREA-COMBO pages under `/services/<service>/<town>/`, national sites get 3 to 4 levels, e-commerce 3 to 5. In the Buffalo Exterminators project the approved IA followed the old rule and produced 64 three-level URLs (`/services/<pest>/<town>-ny/`, `/services/commercial-pest-control/<slug>/`).

## Location

Paths are under `.claude/` in the consumer repo (vendored release d44697f320ba). Found by two read-only searches; lines marked (checked) were opened by the filing agent.

Rule text (the same rule is written in 5 places and must change together):
- `skills/arch-create-ia/kit/contracts.md:68-74` "URL Depth Rules" table; `:20-21` template registry "(PLB, 3-level URL)", "(SAB, 3-level URL)"
- `skills/arch-create-ia/kit/process-local.md:115` "All URLs max 2 levels except combo pages (3 levels allowed)." (checked); `:134` checklist; `:31,38,81,88` combo pages "(3-level URLs)"
- `skills/arch-create-ia/subroutines/structure/url-design.md:22-27` "Local (max_depth: 2, exception: 3)", example `/services/botox/summit-nj/`; `:29-38` national and e-commerce depths
- `skills/test-audit-deliverable/libraries/rules/architecture.md:39-42` audit rule "URLs max 2 levels (except combo pages = 3 levels allowed)", High severity (checked)
- `skills/_shared/libraries/r1-r7-execution-method.md:164` (also `:82,150,197`)

`/services/` prefix as a rule:
- `skills/arch-create-ia/subroutines/mapping/plb-locations.md:52-65,72-74` and `mapping/sab-service-areas.md:71-92`: "`/services/[service-slug]/` (flat structure)", combo example, "3-level URL allowed"
- `skills/arch-create-ia/kit/process-local.md:25-26,75-76,146`: services are direct children of `/services/`; category hubs at `/services/<category>/`
- `skills/arch-create-ia/libraries/location-page-guide.md:49-55`: "create a 3-level SERVICE-LOCATION page: `/services/{service}/{city}/`"
- `skills/arch-create-ia/kit/architecture-template-physical-location-business.md:36-40`, `architecture-template-service-area-business.md:38-42`, `subroutines/output/site-tree-diagram.md:58-79`: trees with `/services/[slug]/`

National and e-commerce depth:
- `workspaces/website/blueprints/national-brand-website.md:698` "Deeper URL hierarchy (3-4 levels vs 2-3)" (checked)
- `workspaces/website/blueprints/ecommerce-website.md:709,717` "max 3-5 levels"
- `skills/arch-create-ia/kit/process-national.md:16,129-136,155`; `subroutines/mapping/solution-hierarchy.md:56,111`
- `skills/arch-create-ia/kit/process-ecommerce.md:16,36-42,127,159`; `subroutines/mapping/product-catalog.md:92,119`; `libraries/ecommerce-ia-guide.md:21-28`
- `workspaces/website/blueprints/local-business-website.md` has no depth number; it delegates to arch-create-ia (`:332,711`)

Downstream templates and examples that carry the old pattern:
- `skills/test-audit-technical-seo/kit/schema-recommendations-template.md:168-171,185,215-218` (`[site-url]/services/[service-slug]/[city-slug]/`); `libraries/site-architecture-guide.md:19-20,55-63` (allows 4 levels, flags only 5+)
- `skills/write-content/kit/templates.md:17`, `kit/quickref.md:90`, `subroutines/prep/init-manifest.md:135`, `subroutines/prep/extract-unit-specs.md:346,399` (`route: /services/[slug]/`)
- `skills/design-create-compositions/SKILL.md:311-335`, `kit/contracts.md:281-319`, `subroutines/prep/page-planner.md:143-241`
- `skills/dev-build-astro/libraries/content-separation-patterns.md:36,112-173`, `subroutines/prep/shared-data-prepass.md:87-129`, `subroutines/phases/whole-skill-default.md:388,1048`
- `workflow/scripts/run-batch-lane-trace.ts:104,110,302` (writer prompt "under route /services/<unit_id>"), `run-unit-outcome-proof.ts:168,223-224`, `run-extract-worker-reads-proof.ts:150-151,253`, `run-internal-gate-function-proof.ts:363-364`
- `skills/_shared/scripts/batch-size-fit.ts:146-160`: `routeParent` groups batch siblings by parent route; with flat service URLs all service pages share parent `/`
- Fixtures and tests containing `/services/` routes: about 447 files under `hooks/`, 157 under `skills/dev-build-astro`, 31 `test-audit-technical-seo`, 18 `test-verify`, 16 `design-create-compositions`

Satellite network (separate system, decision needed): `skills/arch-differentiate-satellite-anatomy/url-rules.md:15-17` "must not exceed depth 3", `data/sitemap.schema.json:80,109`, `scripts/generate-sitemap.ts:811,832`, `test/acceptance.test.ts:106`; consumers assume depth-2 pages exist (`workflow/scripts/lib/satellite-trial-cases.ts:23,58-61`, `run-satellite-live-replay.ts:485-503`).

## Reproduction

Run `arch-create-ia` for a local business with service-by-town pages. The IA places them at `/services/<service>/<town>/` and reports them as "the allowed exception". Every run.

## Expected behavior

One URL rule for all website buildout blueprints (local, national, e-commerce): flat or at most 2 levels, no `/services/` prefix, service-by-town at `/<service>/<town>/`. The IA skill, the architecture audit rule pack, the technical SEO templates, the writer route templates and the proof scripts all state and check the same rule.

## Urgency

Operator-requested rule change. Until it lands, every new website IA follows the old rule and has to be corrected by hand through a business record (workaround used in Buffalo Exterminators: `/.spec/shared/business/goals/url-structure.md` plus an IA revision). The architecture audit pack also passes 3-level combo URLs.

## Suspected cause

No defect. The rule is written by hand in five places plus templates, so the change needs one source or a coordinated edit.
Open points the change must settle:
- Whether `/services/` stays as a hub page URL only, and where category hubs (`category_hub_pages`, `/services/<category>/`) go when services are top level.
- Top-level `/<service>/` slugs share one namespace with every other root page; the IA URL-uniqueness check must cover collisions.
- Whether `/locations/<city>/`, `/near/<town>/` and `/service-areas/<area>/` keep their prefixes (they are already 2 levels).
- How deep national solution/feature and e-commerce catalog URLs flatten.
- Whether the satellite network (depth cap 3, depth counted with home = 0) is in scope.
- "Levels" means path segments in arch-create-ia (`/services/botox/` = 2) but depth with home = 0 in satellite code; the new rule should name one count.
View: reporter (rule) and agent (locations).
Files read: the lines marked (checked) above; all other locations come from two subagent searches of the vendored copy under the consumer repo's `.claude/`, not the destination source.
Not inspected: `.claude/docs`, `.claude/shared`, `.claude/schemas`, `.claude/guides`, `.claude/agents`; individual fixture files; `data/parent-child-rules.json`; the IA URL-uniqueness implementation.
Related reports: none found. Searched Tamdoma/tamdoma-framework, author reports since 2026-11-10 (limit 30) and query "URL depth levels", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#621

# New .claude/skills scripts are type-checked by no configured check: skills:typecheck is a fixed file list

Source: Tamdoma/tamdoma-framework#621
URL: https://github.com/Tamdoma/tamdoma-framework/issues/621

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-13-skills-typecheck-fixed-list.md

Unverified intake.

## Observation

Leaf keyword-duplicates (base `a6f4f7379a`, head `9f9fcb0f10`) added `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` and changed `.claude/skills/write-content/scripts/map-unit-types.ts`. Neither file is type-checked by any configured check. The implementer ran a direct `tsc --strict` on the new file by hand instead.

## Location

`package.json` scripts `skills:typecheck` and `hooks:typecheck` (`tsconfig.hooks.json`), run by `framework:verify:cheap`.

## Reproduction

Add a new `.ts` file under `.claude/skills/<skill>/scripts/` with a type error. Run `bun run framework:verify:cheap`. Not run during review; inferred from the configuration below.

## Expected behavior

Every `.claude/skills/**/*.ts` script is type-checked by a configured check.

## Urgency

No known shipped type error. Impact: a type error in a new or unlisted skill script passes verify silently. Workaround: append the file to the `skills:typecheck` list or run `tsc --strict` on it by hand.

## Suspected cause

`skills:typecheck` passes an explicit file list to `tsc`, and `tsconfig.hooks.json` `include` covers only `.claude/hooks/**/*.ts`, `.claude/workflow/**/*.ts` and one ambient `.d.ts` (and excludes `.claude/**/tests/**`). A new skill script is covered only if someone appends it to the list.
View: agent (check-issue slot B on leaf keyword-duplicates).
Files read: `package.json` (`skills:typecheck`, `hooks:typecheck`, `framework:verify:cheap`), `tsconfig.hooks.json`.
Not inspected: `tsconfig.skills.json` usage (its `include` names `.claude/skills/**/*.ts`, but no configured script was seen invoking it with `-p`). A script running `tsc -p tsconfig.skills.json` in verify would disprove this.
Related reports: Tamdoma/tamdoma-framework#212 (closed; pre-merge checks omitted typechecks entirely, a different scope). Searched Tamdoma/tamdoma-framework, all states, "skills:typecheck file list" (limit 10, none) and "typecheck skills scripts" (limit 10), plus own reports since 2 days back (limit 40).

## Source: Tamdoma/tamdoma-framework#622

# Rendered-review rubric pin test red on main: stub and distinct-15 recordings bound to a revision without the photo-carry rubric

Source: Tamdoma/tamdoma-framework#622
URL: https://github.com/Tamdoma/tamdoma-framework/issues/622

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t "pin the current rubric"` fails on main at `0345a2e6e9`:

```
error: distinct-15 recording bound at 3f6e2e05cdbd does not contain the current rubric; re-record it
(fail) rendered-review case machinery > recording revisions pin the current rubric
 0 pass
 1 fail
```

The test stops at the first recording. `stub` is bound to the same revision. The rubric blob at `3f6e2e05cd` is `af73e79e03`, while main's `rendered-satellite-review.md` is `42e4f2df23`. The `photo-carry` recording's `source_revision` `f252d0ab9a` is not contained in any remote branch (a pre-rebase SHA), so it resolves only where that object happens to exist locally.

Seen by leaf label-lines' merge seat (solo attempt a8ba7fbf-de2b-4dd6-be7f-97ea061a1edb) while judging a red on its rebased head `c93d89ec0f`. Base compared: `0345a2e6e9`. No retry was run because the result is deterministic (blob comparison). Kept log: `issues/open/label-lines/label-lines/implementation/check-merge-main-pin-1794533166358-3689029.log`.

## Location

`.claude/workflow/scripts/check-unit-outcome-proof.test.ts` ("recording revisions pin the current rubric"), with recordings under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15,photo-carry}/recording/evidence.json`.

## Reproduction

On a fresh checkout of main, run the command above. It fails every time.

## Expected behavior

Every rendered-review recording's bound revision (`re_derived.revision` or `source_revision`) resolves on the default branch and contains the current rubric bytes.

## Urgency

Any leaf that changes the rubric or adds a rendered-review case cannot get this proof green after rebasing onto main until every recording is re-bound. `framework:verify:cheap` does not run this test file, so configured checks stay green.

## Suspected cause

Supported hypothesis (agent): commit `258bc65a48` (photo-carry) changed the rubric, but no commit on main re-bound the `stub` and `distinct-15` recordings, which stay at `re_derived.revision` `3f6e2e05cd`. photo-carry's own recording kept a `source_revision` from before its rebase. The test file is outside the configured checks, so nothing at merge caught it.
Files read: `check-unit-outcome-proof.test.ts` (pin test), the three `evidence.json` files on main, `git diff b0af639281 origin/main` of the rubric.
Not inspected: whether `stub`/`distinct-15` judgments could change under the photo-carry rubric text.
Related reports: none found (Tamdoma/tamdoma-framework, searches "rubric pin recording", "check-unit-outcome-proof", "photo-carry recording", "rendered-review recording", state all, limit 10, plus own reports since 2026-11-11).

## Source: Tamdoma/tamdoma-framework#623

# Satellite renderer prints one byte-identical inline menu script on every page of every site: same 477-byte string on 172 built sites across 21 networks, not covered by #503

Source: Tamdoma/tamdoma-framework#623
URL: https://github.com/Tamdoma/tamdoma-framework/issues/623

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

Observed 2026-11-13 on network `new-beauty-st-johns-fl-2026-11` (blueprint `satellite-network-v2`, 15 sites, built with renderer 1.16.1), while the operator asked for a footprint review before approving the network at `network-human-gate`.

Every page of every site carries the same inline script directly after `<details class="site-menu">`. The `<script>…</script>` element is 477 bytes and byte-identical on 15/15 sites (one md5 across all home pages). It is on every page, for example 16 of 16 pages on site-1 and 15 of 15 on site-8. It starts:

```
<script>(function () {var menu = document.currentScript.previousElementSibling;if (!menu) return;document.addEventListener("keydown", function (event) {if (event.key !== "Escape" || !menu.open) return;menu.open = false;
```

The same string is not limited to one network. Counted over the built `site-N/07-build/dist/index.html` files of every satellite network on the reporter's machine: 172 sites in 21 networks, belonging to different clients, carry the identical script (same md5). 30 sites in 4 networks carry no inline script, and 10 sites carry other variants.

The rest of each site differs: layouts, fonts, photos and most class names are per site (550 distinct class names network-wide, 21 shared by all 15). The script is the longest exact string shared by every page.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:250` `packageMenuHtml`, which appends the script as a fixed string literal (line 259 holds `var menu = document.currentScript.previousElementSibling;`). The same literal is present in release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (renderer 1.17.2).
- Built output: `seo/satellite-network/<network>/site-N/07-build/dist/**/index.html`.

## Reproduction

1. Build any site-design package site whose chrome uses the labelled site menu.
2. `grep -o '<script>[^<]*</script>' site-N/07-build/dist/index.html | md5sum` for every site.
3. The hash is the same on every site and every page.

Frequency: every site and page checked in this network, and 172 of 212 built sites across the networks counted.

## Expected behavior

No executable string that is identical on every page of every satellite site, across networks of different clients. For example the menu keeps working through native `<details>` with no script, or the behaviour ships in a form that is not one fixed inline literal.

## Urgency

One exact-match string ties every site in a network together and ties networks of different clients to each other, so finding one site's source is enough to match the others. The operator is holding approval of a 15-site network over footprint findings. Workaround: none inside the framework, because the string is renderer-owned and a dist edit makes the build stale.

## Suspected cause

Supported hypothesis: `packageMenuHtml` writes the script as a constant with no per-site input, and the function comment calls it "the sanctioned self-locating script", so every package render emits the same bytes. The #503 decision (chart `renderer-output-signatures`, pick 1a) removed renderer-only text and kept a named list of standard-shaped items unchanged (head order, `robots.txt`, loc-only sitemap, skip link, breadcrumbs, `text-role-*` carriers, token variable names, 16-hex asset hashes). The inline script is in neither the #503 observation list nor that kept list, so it was not judged there. No wider claim is made about the kept items: they are still present here on 15/15 sites (33 shared token names, identical `robots.txt` and sitemap format) by that recorded decision.
Whose view: agent, from the operator's footprint question.
Files read: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (lines 240-275, in the consumer checkout at release 07fdc535), built dist HTML of this network, `issues/chart/renderer-output-signatures/forks/output-signatures.md` at `tamdomasource/main`, body of #503. The cross-network count read only built `index.html` files of sibling consumer checkouts on the same machine, which are not the destination source.
Not inspected or would disprove: whether any shipped package relies on the script for a behaviour native `<details>` lacks beyond Escape-close and focus-leave-close; whether a search engine uses inline script text for site clustering (not measured, an assumption); the 4 networks without the script were not checked for renderer version.
Related reports: Tamdoma/tamdoma-framework#503 (closed, delivered by package-output-signatures: same family, renderer-owned shared output; its list does not include the inline script), #471 (closed: hard-coded menu toggle markup), #500 (closed: only a collapsed details menu). Searched Tamdoma/tamdoma-framework, all states, limit 5-6: "inline script identical", "fingerprint", "satellite footprint", "footprint network", "class names shared"; plus the reporter's own reports created since 2026-11-11 (limit 40).

## Source: Tamdoma/tamdoma-framework#624

# A live satellite network cannot replace one dilutor that the liveness check reports as challenge: predeploy-dilutor-swap skips deployed sites after recording the withdrawal, so a rebuild halts DILUTOR_LIVENESS_UNVERIFIED with no targeted repair

Source: Tamdoma/tamdoma-framework#624
URL: https://github.com/Tamdoma/tamdoma-framework/issues/624

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

Network `new-beauty-st-johns-fl-2026-11` (blueprint `satellite-network-v2`, 15 sites, all `current_state: live`, release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5) was re-entered at `network-build` to move every site to renderer 1.17.2 with `run-sites.ts --network new-beauty-st-johns-fl-2026-11 --upgrade <renderer-upgrade.json>`. Three unchanged runs on 2026-11-13 (r12, r13, r14) halted the same way:

```
HALT NETWORK_BUILD_FAILED site=site-8
DILUTOR_LIVENESS_UNVERIFIED: https://jaxpubliclibrary.org/about-library outcome challenge, reason challenge, status 403 (1 attempt)
```

The URL is cited on site-8 `concierge-cosmetics-aesthetics` and `thank-you`. The other 3 dilutor URLs on site-8 returned 200. The operator opened the page by hand and confirmed it is live and correct. The same URL passed the check in two earlier builds (2026-11-12), so the host's bot challenge comes and goes and is now steady.

Sites 1 to 8 rebuilt on 1.17.2. Sites 9 to 15 were never rendered, and the network comparison never ran, so the whole network cannot reach review or the gate.

No targeted repair exists for a deployed site:

- `predeploy-dilutor-swap.ts` is documented for never-deployed networks only (runbook: "deployed networks keep publish cadence as their only swap path"). Its `main` writes the `withdrawn_dilutors` entry first, then `loadSwapContext` splits sites with `deployedSiteIds`, and ideas are planned only for `ctx.neverDeployed`. On this network it would record the withdrawal and plan no idea for site-8. A later `verify-network` then flags site-8 pages that still link a withdrawn URL. The command was not run here for that reason.
- `write-satellite-publish-cadence` is the deployed-network route, but it produces a network-wide drip proposal over five classes (new articles, refreshes, internal links, outbound links, dilutor refreshes) for every site. It is not a single-URL repair.
- The liveness check has no operator-verified outcome. `audit-core.ts` throws `DILUTOR_LIVENESS_UNVERIFIED` for any `challenge` row.

## Location

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`: withdrawal write before `loadSwapContext`)
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:128-135` (`deployedSiteIds` split into `neverDeployed` / `deployedSites`)
- `.claude/workspaces/seo/satellite-network/runbook.md:47` (never-deployed scope, publish cadence as the only deployed path)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1151-1234` (challenge detection and halt)
- Workflow: `satellite-network-v2` re-entered at `network-build` for a renderer upgrade on a live network

## Reproduction

1. Take a fully deployed network where one dilutor's host answers the audit fetch with a Cloudflare challenge (`cf-mitigated: challenge`, 403).
2. Re-enter at `network-build` and run the renderer upgrade.
3. The citing site's audit halts `DILUTOR_LIVENESS_UNVERIFIED` and later sites are never built.
4. Look for a single-URL swap for that live site. `predeploy-dilutor-swap.ts` plans nothing for deployed sites, and publish cadence plans the whole network.

Frequency: 3 of 3 runs on 2026-11-13, after 2 passes the day before.

## Expected behavior

A deployed network can replace one dilutor URL on its citing live sites through a narrow, sanctioned route (for example the same withdrawal and `dilutor_refresh` idea `predeploy-dilutor-swap.ts` plans, opened on the site's update-cycle entry), and the rebuild then continues. Alternatively, the swap command refuses on a deployed network before it writes any withdrawal.

## Urgency

Blocks the whole 15-site rebuild and its redeploy, which carries already-approved photo replacements. The operator rejected widening the change to a network-wide drip. Known workarounds: wait and retry in case the challenge lifts, or rework content through blueprint entry at a content phase, which is not yet confirmed to touch only site-8.

## Suspected cause

Supported hypothesis: #362 was delivered as `satellite-predeploy-dilutor-swap`, scoped to never-deployed networks, and live networks were left to publish cadence. The contributing condition is that a renderer upgrade re-runs the full per-site audit, including liveness, on a live network, so a dilutor whose host starts challenging the checker after deploy blocks the upgrade with no repair sized to it. A second condition is the write order in `predeploy-dilutor-swap.ts`: the withdrawal is recorded before the deployed/never-deployed split, so running it on a live network leaves a withdrawal with no idea.
Whose view: agent, with the operator's hand check of the page.
Files read: `predeploy-dilutor-swap.ts` (lines 1-110), `dilutor-opener.ts` (deployed split), `runbook.md` lines 47-63, `audit-core.ts` lines 1089-1234, `write-satellite-publish-cadence/SKILL.md` and `subroutines/phases/per-site.md`, the r12-r14 build logs.
Not inspected or would disprove: whether `admin-satellite-republish` plus a hand-added `dilutor_refresh` idea on the site's open cycle entry is supported (no documentation found), and whether blueprint entry at `content-review` reworks only the sites with pending ideas.
Related reports: Tamdoma/tamdoma-framework#362 (closed, delivered by satellite-predeploy-dilutor-swap: same halt, never-deployed scope only), #313 (closed: challenge detection and probe identity), #517 (closed: live-site redeploy route), #523 (closed: never-deployed swap without candidates). Searched Tamdoma/tamdoma-framework, all states, limit 6: "predeploy-dilutor-swap deployed", "dilutor swap live site", "withdrawn dilutor deployed", "publish cadence dilutor"; plus the reporter's own reports created since 2026-11-11.

## Source: Tamdoma/tamdoma-framework#625

# test:lighthouse-floor "real run" fails when the checkout path contains a space: the test reads the printed lighthouse CLI path with /lighthouse=(\S+)/

Source: Tamdoma/tamdoma-framework#625
URL: https://github.com/Tamdoma/tamdoma-framework/issues/625

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

`bun run test:lighthouse-floor` fails in a consumer checked out at `/home/rudi/Work/Erica/Doctor Lanna`:

```
(fail) real run: a passing page exits zero and prints version, chrome, throttling and the resolved CLI path
error: expect(received).toContain(expected)
Expected to contain: "node_modules"
Received: "/home/rudi/Work/Erica/Doctor"
```

It fails when run alone, so machine load is not the cause.

## Location

- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts:279-281`
- The printing side: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js:198` (`console.log('lighthouse-floor: lighthouse=' + cliPath)`)
- Seen on release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (Linux), inside `framework:verify:rest-d`

## Reproduction

Check out a consumer at a path that contains a space, then run `bun run test:lighthouse-floor`. It fails every time.

## Expected behavior

The test reads the whole printed path, spaces included.

## Urgency

`framework:verify` is red for every consumer whose path contains a space. Workaround: a local edit.

## Suspected cause

The test captures the path with `/lighthouse=(\S+)/`, which stops at the first space, so the captured value never reaches `node_modules`. The gate prints the full path, so only the test is wrong.

Whose view: agent.

Files read: lighthouse-floor.test.ts lines 270-282 and verify-lighthouse-floor.js line 198, both installed consumer copies (not the destination source).

Not inspected: whether other tests use `\S+` on printed paths.

Related reports: Tamdoma/tamdoma-framework#190 (closed; the same space-in-path class, in test:factory-update and test:cf-pages-deploy). Searched Tamdoma/tamdoma-framework, all states: "lighthouse-floor", "lighthouse space path" (limit 5 each), plus my own reports since 2026-11-11.

## Source: Tamdoma/tamdoma-framework#627

# hooks:selftest "print-plan builds the recorded research inputs" fails in any consumer with uncommitted changes: the replay driver refuses a dirty tree (dirty-worktree), and a consumer mid-blueprint always has one

Source: Tamdoma/tamdoma-framework#627
URL: https://github.com/Tamdoma/tamdoma-framework/issues/627

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

`bun run hooks:selftest` fails one test in a consumer that is mid-blueprint (satellite-network-v2, phase content-finalize), on release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (Linux):

```
error: [run-satellite-live-replay] dirty-worktree: refusing to build a replay consumer from an uncommitted tree:
 M .spec/orchestrator/state.md
 M .spec/schema.md
 M .spec/workspaces/seo/orchestrator/state.md
 M seo/satellite-network/<network>/_content-manifest.yaml
?? seo/satellite-network/<network>/site-*/04-content/...
(fail) print-plan builds the recorded research inputs before planning
  at .claude/hooks/tests/satellite-live-replay-cases.test.ts:126:49
```

It fails when run alone.

## Location

- `.claude/hooks/tests/satellite-live-replay-cases.test.ts:118-126`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:184-185` (`git status --porcelain` non-empty throws `DirtyWorktreeError`)
- Command: `bun run hooks:selftest`, part of `framework:verify:core`. It runs, for example, in write-satellite-content's finalize verification, mid-blueprint.

## Reproduction

In a consumer with any uncommitted change (for example, blueprint state written but not yet step-committed), run `bun run hooks:selftest`. It fails every time.

## Expected behavior

`framework:verify` passes in a consumer mid-blueprint.

## Urgency

`framework:verify` is red whenever the consumer has uncommitted work, which is always the case while a phase runs. Workaround: a local edit.

## Suspected cause

The test spawns `run-satellite-live-replay.ts --print-plan` with cwd set to the live repo. The driver's consumer builder refuses any non-empty `git status --porcelain` by design. The test assumes a clean tree, which holds in framework CI but not in a consumer mid-phase.

Whose view: agent.

Files read: satellite-live-replay-cases.test.ts lines 15-30 and 95-130, satellite-replay-consumer.ts lines 64-67 and 184-185, installed consumer copies (not the destination source).

Not inspected: other tests that call the replay driver against the live repo.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "print-plan dirty-worktree", "satellite-live-replay dirty" (limit 5 each), plus my own reports since 2026-11-11.

## Source: Tamdoma/tamdoma-framework#628

# satellite-network-v2 buys each satellite domain in a separate per-site dispatch minutes apart, and the series of small charges gets the operator card declined (billing_auth_failed on two accounts)

Source: Tamdoma/tamdoma-framework#628
URL: https://github.com/Tamdoma/tamdoma-framework/issues/628

Origin repo: MDConsultingNY/ethos-training-academy

Unverified intake.

## Observation

On 2026-11-13, network `ethos-training-academy-2026-q4` (5 sites, 5 Cloudflare accounts, approved at `network-human-gate` with caps network 75 / account 15) entered `per-site-domain-purchase`. Following the blueprint's `route: per-site`, each site was dispatched as its own `dev-cf-domain-purchase` run, one after another.

- site-1 `injectorpathway.com` on account `5610a2de…` failed.
- site-2 `firstsyringenotes.com` on a different account `81b94f33…` failed about 4 minutes later.

Both registration-status polls returned:

```
"state":"failed","error":{"code":"billing_auth_failed","message":"Failed to charge your payment method"}
```

Both were reported as `CF_HOSTING_ACCOUNT_BILLING_FAILURE`. `lookupExisting` confirmed neither domain was registered, so nothing was charged. Sites 3 to 5 were held back.

The operator reports that buying each domain separately, as a run of small 11.17 USD charges spread over several minutes, gets the credit card flagged by the bank. The operator asks that the blueprint buy all approved domains for a network at once, right after approval.

## Location

- Blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, phase `per-site-domain-purchase` (`skill: dev-cf-domain-purchase`, `route: per-site`)
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md`
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: `runRendererPurchase` (per-site loop) and `registerDomainRequest` (line 297)

## Reproduction

1. Approve a 0.4.0 network with several `new`-mode sites at `network-human-gate` with caps.
2. Run `per-site-domain-purchase` as the blueprint routes it: one `route: per-site` dispatch per `site_id`.
3. Each registration is a separate charge, minutes apart. In this case the first two were declined with `billing_auth_failed`.

Frequency: seen once, on the first two attempts in this network. The operator says it is a recurring bank fraud-flag pattern.

## Expected behavior

After approval, one purchase pass registers every approved domain of the network together (issued back to back in a single run), instead of one dispatch per site spread over minutes. The per-site route stays for resume and repair of a single site.

## Urgency

Purchases are blocked until the operator clears the card with the bank and retries, and the domain names stay unprotected in the meantime. Workaround: the operator confirms with the card issuer, then the remaining sites are retried. A retry is safe because the domains are confirmed unregistered.

## Suspected cause

Suspected. The blueprint pins `route: per-site` for the main purchase phase. But `per-site.md` describes that route as "Use this route for targeted resume or repair of one `site_id`". So the normal path dispatches one forked worker per site, each with its own startup, approval check, availability recheck and registration poll. That spaces the charges several minutes apart. The `default` route (`phases/per-network`, `runRendererPurchase`) already covers every pending site in one run, but the blueprint doesn't use it.

Contributing: `registerDomainRequest` turns a failed terminal state into `CF_REGISTRATION_REJECTED` with only `terminal_status`, and drops `result.error.code` (`billing_auth_failed`). The billing cause only showed up through a separate status lookup.

Whose view: the operator (bank flag, requested change) and the agent (route reading, error-code loss).

Files read: the blueprint phase list, `subroutines/phases/per-site.md`, `libraries/purchase-approval.ts` lines 240-320. These are the consumer's vendored framework copy, not the destination source.

Not inspected / would disprove: the bank's actual decline reason. Whether a single back-to-back pass avoids the flag has not been tested. Whether Cloudflare offers a multi-domain registration call.

Related reports:
- Tamdoma/tamdoma-framework#613 (closed): it moved per-site workers off `runRendererPurchase` because that function buys every pending site. This report asks for that all-sites behavior as the normal path.
- Tamdoma/tamdoma-framework#580 (closed): per-site dispatches overlap at step-commit.

Searched Tamdoma/tamdoma-framework, all states: the author's reports since 2026-11-11 (limit 30), "domain purchase per-site" (limit 10) and "billing_auth_failed" (limit 10, none found).

## Source: Tamdoma/tamdoma-framework#629

# test:factory-update fails in every consumer on release 07fdc535a8: bun-pin-drop and project-wrangler fixtures publish a release from a clone of the live tree, which in a consumer carries .spec/ and .claude/installed-release (refusal: reserved)

Source: Tamdoma/tamdoma-framework#629
URL: https://github.com/Tamdoma/tamdoma-framework/issues/629

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

After updating a consumer to release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5, `bun run test:factory-update` fails two fixtures (run alone, Linux):

```
Error: update run failed: exit=1 err=refusal: .claude/installed-release reserved
refusal: .spec reserved
    at .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts:123:13
FAIL bun-pin-drop.fixtures.ts
...
    at .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts:69:13
FAIL project-wrangler.fixtures.ts
```

The other fixtures pass.

## Location

- `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts:62-77` (`git clone -q WORKTREE_ROOT frameworkDir`, then `publishRelease(frameworkDir)`)
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` (same shape, with `LIVE_ROOT`)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:304-315` (`reservedPaths`: `.spec`, `issues`, and the marker)

## Reproduction

In any consumer installed from a release that tracks `.spec/` files (this one tracks 5773) and `.claude/installed-release`, run `bun run test:factory-update`. It fails every time.

## Expected behavior

`test:factory-update` passes in consumers.

## Urgency

`framework:verify` is red in every consumer, so phases that check it record residue. Workaround: a local edit.

## Suspected cause

Both fixtures treat a clone of the live tree as the framework repo and publish a release from it. In a consumer, that tree tracks `.spec/` and `.claude/installed-release`. The release builder drops only `issues` and `.github/workflows/release-branch.yml` (`RELEASE_DROPS`), so the published release contains reserved paths, and the updater refuses it. The framework checkout has neither path, so the fixtures pass there.

Whose view: agent.

Files read: bun-pin-drop.fixtures.ts lines 1-125, project-wrangler.fixtures.ts lines 1-40, run-factory-update.ts lines 300-315, run-fixtures.ts, installed consumer copies (not the destination source).

Not inspected: whether consumers without tracked `.spec/` hit only the marker refusal.

Related reports: Tamdoma/tamdoma-framework#618 (open; same class, factory-update fixtures that assume the live tree is the framework repo). Searched Tamdoma/tamdoma-framework, all states: "bun-pin-drop", "project-wrangler fixture", "installed-release reserved" (limit 5 each), plus my own reports since 2026-11-11.

## Source: Tamdoma/tamdoma-framework#630

# test:cf-pages-deploy "wrangler runs the project-local binary with a wrangler-free PATH" fails when bun is not in /usr/bin or next to node: pathWithoutWrangler drops bun, and the fixture wrangler shim runs bun

Source: Tamdoma/tamdoma-framework#630
URL: https://github.com/Tamdoma/tamdoma-framework/issues/630

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

`bun run test:cf-pages-deploy` fails one test in a consumer on release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (Linux, bun installed by mise at `~/.local/share/mise/installs/bun/1.4.3/bin/bun`), when run alone:

```
DeployHalt: WRANGLER_VERSION_MISMATCH: <tmp>/dev-cf-pages-deploy-wrangler-local-bin-*/node_modules/.bin/wrangler: line 3: bun: command not found
  context: { exit_code: 127 }
(fail) wrangler runs the project-local binary with a wrangler-free PATH
```

## Location

- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:1727-1730` (`pathWithoutWrangler`)
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:79` (fixture shim: `#!/usr/bin/env sh ... bun "<shim>" "$@"`)

## Reproduction

On a machine where `bun` lives outside `/usr/bin` and outside node's directory (for example mise, asdf or ~/.bun), run `bun run test:cf-pages-deploy`. It fails every time.

## Expected behavior

The test passes wherever bun is installed.

## Urgency

`framework:verify` is red on such machines. Workaround: a local edit.

## Suspected cause

`pathWithoutWrangler` returns only `/usr/bin`, node's directory and the extra directories. The fixture's `node_modules/.bin/wrangler` shim runs `bun`, which is then not on PATH, so it exits 127. The function also computes a filtered `dirs` list that it never uses, which suggests the PATH was meant to keep non-wrangler directories.

Whose view: agent.

Files read: deploy-core.test.ts lines 70-80 and 1720-1760, installed consumer copy (not the destination source).

Not inspected: other tests that build a minimal PATH.

Related reports: Tamdoma/tamdoma-framework#590 (closed; wrangler PATH resolution in dev-cf-pages-deploy, a different defect). Searched Tamdoma/tamdoma-framework, all states: "wrangler-free PATH", "pathWithoutWrangler" (limit 5 each), plus my own reports since 2026-11-11.

## Source: operator 2026-11-13T20:29:43Z answers and changed list

- Operator answer 2026-11-13T20:29:43Z, door t3k, verbatim: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
  - C1 yes, read with "Chart everything you need to": every mirrored seed not in an open or closed leaf's `sources` or any chart intake is added to the handed list (changed list).

## Agent findings

Opening map 2026-11-13 by A, B, C, D: slots/map-merged.md. #622 is not fixed for a fresh checkout (bound commit 97d9a9ebb51d is on no branch). #628's main ask is delivered; its residual moves to purchase-decline-stop.
