# Plan: page-brief-construction

Leaf of chart writer-checker-rule-source. Slot A synthesis from `brief.md` and
`design.md` in this folder. All proofs free and in-process; no model stage, no
env values (akrogon status: no `Missing:` lines).

## Decisions

- **D1. One construction, new module.** `.claude/skills/write-satellite-content/scripts/page-brief.ts`
  exports `pageBrief(siteId, inputs, fields, update, topicFacts, rankedWindow)`
  returning the brief object (shared fields plus the caller's `update`). It is a
  pure builder: schema validation stays at the two call sites that already own
  it (prep's `PREP_BRIEF_SCHEMA_INVALID`, verify's `REPAIR_BRIEF_SCHEMA_INVALID`),
  so neither error path changes. Chosen over inlining in prepare-briefs.ts so
  verify-network does not import prep's whole module graph.
- **D2. Prep keeps its call shape.** `briefJson` becomes a thin wrapper:
  `JSON.stringify(pageBrief(siteId, inputs, fields, update, topicFacts, inputs.windowsBySlug.get(fields.slug)), null, 2) + '\n'`
  then the existing `validateBriefSchema` + halt. `SiteInputs` and
  `windowsBySlug` stay prep-side. Criterion 5 depends on the field order and
  value list staying exactly today's.
- **D3. Verify's page path calls the same construction.** `repairBrief`'s copied
  branch, both synthesized branches, every shared-field override after them
  (`proper_noun_allowlist` rebuild, `client_link` projection, `ranked_window`
  block, `client_url`/`client_name`/`planned_topn_slug` block, hub `children`
  block) and the `voiceFields` helper are deleted. What survives: the display
  and chrome early returns, `topic_bindings`, and the `update` block. The saved
  prep brief is read only for `briefWindow(prep)` (D5).
- **D4. `main` validates every construction output.** The
  `validatePageBrief`/`REPAIR_BRIEF_SCHEMA_INVALID` guard widens from
  `bucket.page_unit` to page units plus `dilutor_choice` buckets — one
  construction means one shape, and the choice brief stops escaping the guard
  that caught nothing today (a 1.1.0 persona's `about_title` in
  `site.editorialIdentity` produces an invalid choice brief at base). Chrome and
  display branches untouched.
- **D5. Window is the only carried-over field.** `ranked_window` resolves
  `briefWindow(prep) ?? (kind === 'topn_list' ? windows.get(bucket.unit_id) : null)`
  and passes to the construction as its window arg; the construction emits it
  only for `page_kind === 'topn_list'`. Saved briefs supply nothing else.
  `pageUnitType` keeps its own prep-brief→frontmatter→article resolution: it
  names the repair entry's `unit_type`, which is outside the shared brief.
- **D6. Fields derive sitemap-first, frontmatter fallback.** For a manifest
  page the sitemap row (`sitemapFields` shape: slug, page_kind, url_path,
  title, subject) wins; a manifest page with no sitemap row falls back to
  frontmatter (`kind`→`url_path`→`title`→ defaults `article`/`/slug`/`slug`),
  which keeps today's synthesized-branch sources when the sitemap cannot
  supply them. Dilutor-choice fields keep today's synthesized values
  (`{slug, 'dilutor_choice', '/', 'Dilutor choice <bucket.slug>'}`).
- **D7. Dilutor-choice shares the page construction.** The smaller hand-built
  choice brief is deleted; the choice unit's dilutor list comes from the same
  `dilutorsBySlug` source as every other unit (empty for the synthetic slug).
  Its `update` block is built by verify's existing non-page branch, unchanged.
- **D8. Existing tests updated where the new rule replaces a stale one**
  (details under test changes below).
- **D9. No doc, schema, or instruction-file change.** The page brief schema
  already declares every emitted field and permits `dilutor_choice`; no field
  the construction writes is absent from it, so the design's schema-extension
  branch never fires.

### D6 shared-field list (answer to the design's first open question)

Every field comes from the construction on current records; only
`ranked_window` reads the saved brief (D5):

| Field | Source record | Notes |
|---|---|---|
| `_schema_version`, `site_id`, `slug`, `page_kind`, `url_path`, `title`, `subject` | sitemap → frontmatter fallback | `subject` only from sitemap |
| `schema_payload_path` | constant | |
| `dilutors` | `dilutors.json` via `dilutorsBySlug`, projected to `{url,title}` | criterion 1 fix: the projection also strips `source`/`verified_at` which the raw `loadDilutors` rows carry at verify |
| `children` | sitemap (hub kinds only) | |
| `proper_noun_allowlist` | rebuild from allowlist + sitemap row + facts + dilutors/citations/regions | |
| `topic_facts` | `topic-facts.json` | |
| `provider_context`, `client_name` | dossier geography | `client_name` only when geography non-null |
| `client_url`, `planned_topn_slug` | link plan (`planned_topn_slug` ?? `rank_topn_slug`) | now on every page kind, matching prep |
| `ranked_window` | saved brief → verify assignment | topn_list only |
| `editorial_identity` | persona, five-field projection | drops `about_title` |
| `direction` | `editorial-direction.json`; absent file → key omitted | never emitted for `dilutor_choice` |
| `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` | persona | `voiceSeed` projection |
| `contact_pair` | sitemap contact page | |
| `supplied_facts`, `client_link` | config facts / link plan `body` placement | |
| `update`, `topic_bindings` | repair-only: caller, not the construction | verify attaches |

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`briefJson`, `siteInputs`, `sitemapFields`, `clientLinkFor`, `briefWindow`)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`repairBrief`, `voiceFields`, `loadSite`, `briefWindow`, `rankedInventory`, `main`'s compose/validate/write block)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`projectWriterClientLink`, `buildPageProperNounAllowlist`, `loadProvidersDossier`)
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` (`loadDirection` halts on absent file; verify must keep its `existsSync` guard)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`DilutorEntry` carries `source`/`verified_at`)
- `.claude/skills/write-satellite-content/test/{verify-network,prepare-briefs}.test.ts`, `run-in-process.ts`, `direction-fixture.ts`
- `learnings/LESSONS.md` — no matching lesson for this mechanism.

## Needed interfaces

```ts
// scripts/page-brief.ts (new)
export interface BriefLinkPlanEntry { slug: string; client_link?: ClientLink }
export interface PageBriefInputs {
  sitemap: Sitemap;
  linkPlanBySlug: Map<string, BriefLinkPlanEntry>;
  dilutorsBySlug: Map<string, { url: string; title: string }[]>;
  persona: Persona;
  direction: DirectionDoc | undefined;
  geography: DossierGeography | null;
  allowlist: string[];
  suppliedFacts: SuppliedFacts | undefined;
  clientUrl: string;
  clientName: string;
  plannedTopnSlug: string | null;
  citations: FrozenCitation[];
  regions: string[];
}
export interface BriefFields { slug; page_kind; url_path; title; subject? }
export function pageBrief(
  siteId: string,
  inputs: PageBriefInputs,
  fields: BriefFields,
  update: Record<string, unknown> | null,
  topicFacts: Map<string, TopicFactsPage>,
  rankedWindow: RankedWindow | null | undefined,
): Record<string, unknown>
```

prep's `SiteInputs` is structurally a superset (its `direction: DirectionDoc`
narrows the optional field, `windowsBySlug` is extra and unused inside
`pageBrief`). Verify adds two private helpers: `pageBriefInputsFor(site,
inputs)` building the adapter (`linkPlanBySlug` from `site.linkPlan.pages`,
dilutors projected to `{url,title}`, `clientUrl`/`clientName`/`plannedTopnSlug`
from `site.linkPlan` + `inputs.dossier`) and `briefFieldsFor(site, bucket)`
implementing D6/D7's field derivation.

## Implementation checklist (serial-solo: one unit, A implements)

1. `scripts/page-brief.ts`: new module, the construction moved verbatim from
   `briefJson` (field order preserved) with `direction` optional and the
   window passed in.
2. `scripts/prepare-briefs.ts`: `briefJson` delegates (D2); delete the moved
   body; `SiteInputs`/`windowsBySlug` stay.
3. `scripts/verify-network.ts`: `repairBrief` page/choice path rewired (D3,
   D5-D7); `voiceFields`, the three old bases and dead overrides deleted;
   `main`'s validation widened (D4).
4. Tests: changes below committed before product code.

No agent or human doc is affected: code only, no instruction text, schema
unchanged.

## Test changes

File: `.claude/skills/write-satellite-content/test/verify-network.test.ts`

- **T1 (criterion 1).** New case: site with `dilutors.json` assigning dilutors
  to `page-01`, no saved prep brief, finding planted via stale manifest
  `bodyHash`; assert repair brief `dilutors` equals the assigned list.
- **T2 (criteria 2, 3).** New case, one run: pages `page-01` (saved brief
  planted stale: `title 'Old Title'`, `dilutors: []`, direction `briefDirection('stale')`),
  `page-02` (no saved brief), `topics` hub + `topic-child`, `contact`
  (sitemap post-edited with `contact_pair`). Assert every shared field equals
  the hand-computed fixture value (title/kind/url_path/subject from sitemap,
  dilutors projected, children, allowlist contents, provider_context,
  client_url, planned_topn_slug, identity projection, direction from the
  file, voice fields, contact_pair, topic_facts when planted) for saved and
  unsaved alike; assert `topic_bindings`/`update` untouched by the rule.
- **T3 (criterion 3).** New case: `top-a` topn page with saved brief carrying
  `ranked_window {2,2}` while the run assignment would draw `{1,2}`; assert
  the repair brief keeps `{2,2}`.
- **T4 (criterion 4).** New case: persona `editorial_identity` planted with
  `about_title` (real 1.1.0 shape); a stale-choice `dilutor_choice` bucket;
  assert the choice repair brief passes `validateBriefSchema`. Copied and
  synthesized page cases already assert `validateBriefSchema` in
  `repair-brief-projection`.
- **T5 (criterion 5).** In `prepare-briefs.test.ts`: `prep writes the
  base's briefs byte for byte` — rebuild the baseline fixture (two sites:
  site-1 whole-sitemap + site-2 open cycle with pending `new_article` and
  `dilutor_refresh` units), run `prepareBriefsMain`, compare every
  `04-content/briefs/*.json` byte for byte against
  `test/fixtures/page-brief-baseline/<site>/<slug>.json` generated by running
  the identical fixture through the base `d41fd0ce3f` code.
- **U1.** `repair spec equals the prep brief direction and voice fields`:
  write `editorial-direction.json` with a reader_purpose distinct from the
  saved brief's planted direction; assert repair `direction` equals the
  file's projection and voice fields equal the persona's.
- **U2.** `a repair for a contact page keeps the stored brief
  contact_form_fact and validates` rewritten: saved brief planted with
  `contact_form_fact` and `bogus_planner_field`; assert neither reaches the
  repair brief and it still validates — the new rule is that stale fields
  drop, not ride.
- **U3.** `a schema-invalid composed repair brief halts verify…`: replace the
  `bogus_planner_field` plant (now dropped by D5) with a manifest row slug
  `'bad slug'`: legal in `weave-manifest.schema.json`, refused by the brief
  schema's slug pattern; same halt assertions.
- **T6 (criterion 6).** Deliberate-break proof runs at implement time (the
  construction does not exist yet): temp-edit the construction's `dilutors`
  line to `[]`, rerun T1 and T5, record both red outputs in
  `implementation/report.md`, revert.

## Done-criteria → observation

All runs are `akrogon run-check --name <label> -- bun test --isolate
./.claude/skills/write-satellite-content/test/<file>` from the worktree;
runner exists at `AKROGON_BASE` (bun:test toolkit, run-in-process). Rerun
trigger for every criterion: any change under `write-satellite-content/`
touching brief content, plus the `cheap` merge gate already running
`test:satellite-content`.

### C1 — repair brief carries assigned dilutors without a saved prep brief

- Observation: repair brief file `briefs/repairs/page-01.json` `dilutors`
  field; before = `[]`, after = the `dilutors.json` assignment projected to
  `{url,title}`. Catches the `DILUTOR_LINK_MISSING` non-convergence: a repair
  writer told nothing about links the checker requires. Command: T1.
  Size: seconds.
- Condition check: decision that can break it is D3/D7's input adapter
  (`dilutorsBySlug` not loaded or keyed wrong) → T1's assertion fails
  directly. Red at base, natural (base emits `[]`).

### C2 — shared fields equal the one construction's values for every page kind

- Observation: every shared field of repair briefs for article, hub,
  contact, topn, dilutor_choice pages, saved-brief and synthesized, equals
  hand-written expected values from the fixture records. Catches a second
  construction drifting from the first (the failure class of #572). Command:
  T2. Size: seconds.
- Condition check: D5's "only the window is carried" can break "current
  records" if any field still copies the saved brief → U1's planted-stale
  direction fails at base; D6's source order can break it if frontmatter
  wins over sitemap → T2's stale-`title` assertion fails at base.

### C3 — window kept, records refreshed, no-direction site survives

- Observation: repair brief `ranked_window` is the saved `{2,2}` not the
  assigned `{1,2}`; `direction` equals the mutated file not the saved stale
  slice; a no-direction-file site's synthesized brief validates with no
  `direction` key. Command: T3 + T2's no-direction page. Size: seconds.
- Condition check: D5's window precedence `briefWindow(prep) ?? assignment`
  is the only decision that can invert the order → T3, red shown by temp-edit
  `windows.get` first at planning (recorded below). "Saved briefs not
  rewritten": traced — `repairBrief` writes only under
  `briefs/repairs/`; `briefs/<slug>.json` is read-only in verify (only
  `briefsOf`/`briefWindowAt` read it). "No-direction still works": traced —
  `loadSite` already tolerates the absent file; construction omits the key
  on `undefined`.

### C4 — all three repair brief shapes pass the existing schema

- Observation: `validatePageBrief(brief)` true for a copied-path, a
  synthesized-path and a dilutor-choice repair brief. Catches a repair input
  the writer cannot read. Command: T4 plus the two `validateBriefSchema`
  assertions already in `repair-brief-projection` (`bun test --isolate
  ./.claude/skills/write-satellite-content/test/verify-network.test.ts`).
  Size: seconds.
- Condition check: D4's validation extension and D7's shared construction —
  the reachable violation is a schema-invalid choice brief (base: persona
  `about_title` produces one) → T4 red at base naturally.

### C5 — prep output byte-identical to base

- Observation: `briefs/*.json` bytes after `prepareBriefsMain` on the
  baseline fixture equal the base-snapshot files. Catches prep drift the
  fingerprint would otherwise hide (design: criterion 5 keeps the
  fingerprint stable so no network re-prepares). Command: T5. Size:
  seconds. Green at base by construction of the snapshot.
- Condition check: D1/D2's delegation is the only decision that can change
  prep bytes → the violation is exercised at implement by any diff the test
  reports; traced reason it is covered: T5 diffs every file the construction
  touches, including the update-carrying and dilutor-choice briefs.

### C6 — a field change reaches prep and repair together

- Observation: with the construction's `dilutors` expression broken to `[]`,
  T1 (repair) and T5 (prep) both fail. Proves the two briefs share the one
  source. Command: T6 recipe. Size: minutes. Rerun trigger: any change to
  the construction or its callers.
- Condition check: the violation is only expressible once `page-brief.ts`
  exists, so the break runs at implement time; recorded beside the criterion
  in `implementation/report.md`.

## Red-run record

All runs `akrogon run-check --name <label> -- bun test --isolate
./.claude/skills/write-satellite-content/test/<file> -t '<case>'` in the
worktree at base `d41fd0ce3f`; logs under `implementation/check-pb-*.log`
and `implementation/capture-pb-*`.

- T1 red at base (`pb-c1`): `brief.dilutors` expected the two assigned
  `{url,title}` entries, received `[]` — the criterion-1 defect verbatim.
- T2 red at base (`pb-c2b`): first saved-brief assertion `p1.title` expected
  `'Page One'` (sitemap), received `'Old Title'` (stale snapshot) — the copy
  branch rides stale records; later assertions hold equally at base.
- T3 green at base (`pb-c3c`): the saved window is enforced at two layers —
  `briefWindow(prep)` in `repairBrief` and the brief's own window registered
  `fixed` inside `rankedInventory` — so the decision violation needs both
  layers removed. Temp-edit red (`pb-c3-red3`): with the window read dropped
  to `windows.get(bucket.unit_id)` only AND `fixedWindow: null` in the
  inventory, the repair drew the fresh planned assignment `{1,2}` and the
  test failed expecting `{2,2}`. Edit reverted. Single-layer edits
  (`pb-c3-red`, `pb-c3-red2`) passed, confirming the dual enforcement.
- T4 red at base (`pb-c4`): `editorial_identity` fails
  `additionalProperties` on `about_title` — the hand-built choice brief
  copies the whole persona identity and validates nothing.
- T5 green at base (`pb-c5`, 40 expects): prep output byte-identical to the
  snapshot the throwaway generator produced from `writeBaselineNetwork`
  under the base code (`/tmp/gen-page-brief-baseline.ts`, prep exit 0).
- U1 red at base (`pb-u1`): `direction` expected the current file's
  projection, received the planted stale `briefDirection('stale-slice')`
  copy — the direction/voice decision's violation shown on the saved-brief
  path.
- U2 red at base (`pb-u2`): verify halted
  `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID` on `bogus_planner_field` — the stale
  field rode the copy into an invalid brief at base instead of being
  dropped.
- U3 green at base (`pb-u3`): the halt guard exists at base; the new plant
  (manifest slug `'bad slug'` → brief slug pattern) exercises the same
  decision.
- Full suite (`pb-suite`): 785 pass, 5 fail — exactly the five planned reds
  (T1, T2, T4, U1, U2). No other test moved, so the test changes cause no
  collateral reds and the guards they replace stay covered.
- C6 deliberate break: runs at implement time (construction absent at
  planning); recipe in T6, outputs to `implementation/report.md`.

## Notes

- Brief/design agreement: none found; brief criteria 5/6 match the design's
  fingerprint rationale.
- Open limitation preserved: what a repair writer does with the fuller
  brief stays unproven here; `finding-remedy-records` owns the one real
  repair run (chrome), per the chart's Fog line.
- Sibling attachment points respected: `repairBrief` keeps `topic_bindings`
  (`finding-remedy-records` attaches remedies in `main` after it returns);
  chrome branch's `label_constraints` left for `chrome-label-owner`.
- Run is serial-solo: one implementation unit, no workers.

## Implementation notes

- 2026-11-11, check.repair: refresh the in-memory dilutor records when verify commits a resolved swap, and derive choice brief fields from the original idea record as prep does. Brief criteria 2 and 3 require current shared values, and the What section permits only the saved window, current records and repair-only fields to differ.
