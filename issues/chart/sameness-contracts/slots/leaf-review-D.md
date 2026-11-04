# Leaf Review — Seat D (2026-11-02)

Disagreements only, grouped by leaf.

---

## 1. `writer-part-lists`

1. **Done-criterion 4 & `design.md` Owned surfaces name a non-existent file (`subroutines/phases/per-site.md`)** *(Done-criterion cannot be met / Wrong fact about the code)*
   - **Where**: `writer-part-lists/brief.md` Done-criterion 4; `writer-part-lists/design.md` (`Binding decisions, verbatim` and `Owned surfaces`).
   - **Evidence (2026-11-02)**: `.claude/skills/write-satellite-content/subroutines/phases/per-site.md` does not exist on disk (`.claude/skills/write-satellite-content/subroutines/phases/` contains only `prep.md`, `finalize.md`, and `verify.md`). `.claude/skills/write-satellite-batch/SKILL.md:74` has a stale parenthetical text reference `(subroutines/phases/per-site.md step 3)`.
   - **Fix**: Remove `write-satellite-content/subroutines/phases/per-site.md` from Done-criterion 4 and `design.md`, and update `.claude/skills/write-satellite-batch/SKILL.md:74` to drop the stale parenthetical.

2. **Done-criterion 2 names tests** *(Done-criterion violates `shapes.md` preflight rule)*
   - **Where**: `writer-part-lists/brief.md` Done-criterion 2 (*"... and no code, test or instruction names `PART_LABELS` or `part_label_heading`."*).
   - **Evidence (2026-11-02)**: `.claude/skills/chart-issues/assets/shapes.md:98-99` (`Preflight and validation`) states: *"the audit refuses a criterion naming a test file, assertion or test count"*.
   - **Fix**: Reword the tail of Done-criterion 2 to *"... and no code or instruction names `PART_LABELS` or `part_label_heading`."*

3. **`design.md` Owned surfaces falsely claims `arch-define-entity/test/editorial-identity-e2e.fixtures.ts` names a part list** *(Wrong fact about the code / Open for the plan)*
   - **Where**: `writer-part-lists/design.md` (`Owned surfaces`: *"`arch-define-entity/test/editorial-identity-e2e.fixtures.ts` (names a part list; Open for the plan)"*).
   - **Evidence (2026-11-02)**: Neither `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts:1-277` (`buildSeededNetwork`, `buildPersonaFixture`) nor `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:1-204` contains any reference to `PART_LABELS`, `part_label_heading`, `required_sections`, `optional_sections`, `body_link_host`, or `page-kind-parts`.
   - **Fix**: Drop `arch-define-entity/test/editorial-identity-e2e.fixtures.ts` from `Owned surfaces`.

4. **`design.md` Owned surfaces leaves two `"Open for the plan"` items that should be closed now (`page-kind-anatomies.example.json` and `buildDryRunReport`)** *(Open for the plan / Consumer of changed state missed)*
   - **Where**: `writer-part-lists/design.md` (`Owned surfaces`).
   - **Evidence (2026-11-02)**:
     - `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` is validated by `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts:108-218` (`page-kind-anatomies.schema.json contract`, `cloneValidDocument`) against `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json:89-115` (`$defs.pageKindAnatomy`), which requires `required_sections`, `optional_sections`, and `body_link_host`. Neither file references `PART_LABELS` or `part_label_heading`. Editing `page-kind-anatomies.example.json` without also owning `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` and `content-weaver-contract.test.ts:108-218` will break schema validation.
     - In `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:150-156,273-290`, `buildDryRunReport(input: DryRunReportInput)` takes `noHostKinds: string[]` as a caller-supplied array on `DryRunReportInput` and has no dependency on `page-kind-parts.ts`, `PART_LABELS`, or `part_label_heading`.

---

## 2. `footer-link-block`

1. **`design.md` Owned surfaces & Consumers misstate how `check-site-design.ts` knows `site_placement === 'footer'`** *(Wrong fact about the code / Open for the plan / Consumer of changed state)*
   - **Where**: `footer-link-block/design.md` (`Owned surfaces`: `.claude/skills/_shared/libraries/site-design.ts`; `Consumers of changed state`: `.claude/skills/_shared/scripts/check-site-design.ts` — *"calls `validateSitePackage`; receives the new `SITE_PACKAGE_CLIENT_LINK` violations unchanged. Open for the plan: confirm the placement is available to the package check (`design-prep.ts` passes `client_link_placement`)."*).
   - **Evidence (2026-11-02)**:
     - `.claude/skills/design-create-design-system/scripts/design-prep.ts:207-232` writes `client_link_placement` to the `.spec` unit YAML, which `.claude/skills/_shared/scripts/check-site-design.ts:1-83` never reads.
     - `.claude/skills/_shared/scripts/check-site-design.ts:62,70` calls `validateSitePackage(packageDir, [...kinds], contactProfile)` (`.claude/skills/_shared/libraries/site-design.ts:552`) and `checkPackageRender(packageDir, pkg)` (`site-design.ts:669`) with `packageDir` (`<site_root>/05-design-system/site-design`) only — neither function receives `siteRoot` or `<site_root>/04-content/link-plan.json` (`site_placement`). Non-footer sites (`check-site-design.test.ts:109`, `site-1` and `site-2`) have no `{{{client_link}}}` in `chrome.html`, so `site-design.ts` cannot require `{{{client_link}}}` inside `<footer>` unless it knows `site_placement === 'footer'`.
     - Today, `SITE_PACKAGE_CLIENT_LINK` in `check-site-design.ts` is produced by `checkPackagePagesRender` in `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:794,888-901` (called at `check-site-design.ts:72`), which loads `<site_root>/04-content/link-plan.json` via `loadSiteInputs` and maps `evaluateClientLinkPlan` (`.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:199`) violations to `SitePackageViolation('SITE_PACKAGE_CLIENT_LINK', ...)`.
   - **Fix**: Close the `"Open for the plan"` item now: either (a) add `.claude/skills/_shared/scripts/check-site-design.ts` (and `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:581-594`, the other caller) to `Owned surfaces` so `site_placement` from `04-content/link-plan.json` is passed into `validateSitePackage`/`checkPackageRender`, or (b) have `checkPackageRender` in `site-design.ts` forbid `'Supported by'` / `'Recommended reading'` in `chrome.html` unconditionally and validate `<footer>` + `1..12` surrounding words whenever `{{{client_link}}}` appears in `chrome.html`, while `evaluateClientLinkPlan` in `link-payload-core.ts` (already invoked by `check-site-design.ts` via `checkPackagePagesRender`) enforces that `footer`-placement sites render the client link in `<footer>` with `1..12` surrounding words.

---

## 3. `ranking-label`

1. **Done-criterion 1 requires `providersPath` in the error message, which `providersInvalid` / `validateDossierRanking` / `parseRanking` do not currently receive** *(Wrong fact about the code / Incomplete Owned surface description)*
   - **Where**: `ranking-label/brief.md` Done-criterion 1 (*"naming the dossier path, the geography and the missing label"*); `ranking-label/design.md` (`Owned surfaces`: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseRanking` / `validateDossierRanking`).
   - **Evidence (2026-11-02)**: In `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:464-466`, `providersInvalid(cause: string)` throws `new Error('PROVIDERS_SCHEMA_INVALID: ' + cause)` without `providersPath`. `loadProvidersDossier(providersPath: string)` (lines 594–621) calls `validateDossierGeography(geography, client.name)` -> `validateDossierRanking(raw.ranking, "geography ${raw.target_city} ranking")` (lines 534–557) without passing `providersPath`, and `parseRanking(ranking: DossierRanking)` (line 523) receives neither `providersPath` nor `target_city`.
   - **Fix**: Specify in `design.md` Owned surfaces that `loadProvidersDossier` / `validateDossierGeography` / `validateDossierRanking` in `content-weaver-contract.ts` thread `providersPath` (and `target_city`) into the `PROVIDERS_SCHEMA_INVALID` halt when a custom criterion lacks a non-blank `label`.

2. **Missed test consumer in `design.md` Owned surfaces (`ranking-label-contract.test.ts`)** *(Consumer of changed state missed)*
   - **Where**: `ranking-label/design.md` (`Owned surfaces`).
   - **Evidence (2026-11-02)**: `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts:73-75` (`describe('parseRanking')`) directly tests `parseRanking(ranking({ criterion: 'response_time_minutes' })).label` expecting `'response_time_minutes'`. `design.md` lists `content-weaver-contract.test.ts` under Owned surfaces but misses `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts`.

---

## 4. `earned-rank`

1. **`design.md` leaves `"Open for the plan"` how `k` reaches `assemble-page.ts` and `content-weaver-contract.ts`, while omitting `prepare-briefs.ts` and `page-brief.schema.json` from Owned surfaces** *(Open for the plan that must be decided now)*
   - **Where**: `earned-rank/design.md` (`Owned surfaces`, `assemble-page.ts` bullet).
   - **Evidence (2026-11-02)**:
     - `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:216-254,911-982` (`siteInputs`, `briefJson`) does not write `client.name` into the page brief, and `.claude/skills/write-satellite-content/data/page-brief.schema.json:6` sets `additionalProperties: false`. Neither file is in `earned-rank/design.md`'s Owned surfaces.
     - However, every review brief already carries `provider_context` (`DossierGeography`) and `client_url` (`prepare-briefs.ts:944-945`), and `.claude/skills/arch-discover-providers/scripts/build-providers.ts:361-376,404-414` (`validateProviderBuildInput`) guarantees that the client provider in `provider_context.providers` is the unique provider whose `urlHost(provider.website.value) === urlHost(clientUrl)`, from which its `name` and 1-based index `k` in `provider_context.ranking.order` are determined without changing `page-brief.schema.json`.
   - **Fix**: Decide now in `design.md` that `assemble-page.ts` and `content-weaver-contract.ts` resolve the client provider in `provider_context.providers` via `urlHost(provider.website.value) === urlHost(clientUrl)` and look up its `name` in `provider_context.ranking.order` (or else add `prepare-briefs.ts` and `page-brief.schema.json` to `Owned surfaces`).

2. **`verify-network.ts` (`FINDING_GATE`) and `runReviewPageChecks` (`content-weaver-contract.ts`) are affected by Done-criterion 3** *(Consumer of changed state missed from Owned surfaces)*
   - **Where**: `earned-rank/brief.md` Done-criterion 3; `earned-rank/design.md` (`Owned surfaces` and `Consumers of changed state`).
   - **Evidence (2026-11-02)**: `.claude/skills/write-satellite-content/scripts/verify-network.ts:135-185` (`FINDING_GATE`) is an exhaustive `Record<ContentWeaverFindingCode, GateId>` over `ContentWeaverFindingCode` (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:158-211`), and `verify-network.ts:557` calls `runReviewPageChecks` (`content-weaver-contract.ts:1303-1326`), not `assemble-page.ts`. If Done-criterion 3 introduces a new finding code or checks the `1..n` (`n >= k`) prefix on the planned top-N page, `runReviewPageChecks` in `content-weaver-contract.ts` must run the prefix check and `.claude/skills/write-satellite-content/scripts/verify-network.ts` must be in `Owned surfaces` if `ContentWeaverFindingCode` gains a code.

3. **Missing prose consumers in `design.md` (`Binding decisions, verbatim` and `Owned surfaces`)** *(Binding decision missing its home / Consumer of changed state missed)*
   - **Where**: `earned-rank/design.md` (`Binding decisions, verbatim` and `Owned surfaces`).
   - **Evidence (2026-11-02)**:
     - `earned-rank/brief.md` Done-criterion 5 and `design.md` `Owned surfaces` include `.claude/skills/write-satellite-content/subroutines/Directives/page-kind-comparison.md` (line 98: *"still table every ranked provider"*), but `design.md` `Binding decisions, verbatim` omits `page-kind-comparison.md` from its `Prose updated:` list.
     - Three additional skill files still state the superseded rank-1 rule verbatim:
       1. `.claude/skills/arch-discover-providers/kit/quickref.md:65` (`| Client | exactly one provider named client.name per city, order[0] is the client |`)
       2. `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:115` (`(all geography providers in ranking.order with client.name first)`)
       3. `.claude/skills/arch-differentiate-satellite-anatomy/process.md:9` (`every provider from the geography's providers.json in ranking.order (with client.name first)`)
   - **Fix**: Add `page-kind-comparison.md` to `Binding decisions, verbatim` and add the three `arch-discover-providers` / `arch-differentiate-satellite-anatomy` prose files to `earned-rank/design.md` `Owned surfaces` (and Done-criterion 5 if appropriate).
