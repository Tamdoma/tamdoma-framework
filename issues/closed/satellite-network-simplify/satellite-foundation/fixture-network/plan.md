# Plan: fixture-network (synthesis, debate off)

Direct synthesis from `brief.md` + `design.md`. No positions or rebuttals exist (`debate: no` in `state.yaml`).

## Brief vs design conflicts

None found. Brief criteria 1-11 sit inside the design's Owned/Excluded lines. Where the brief is silent
(url_path version, anchor-hash writer), the design's Page and manifest contract is authoritative.

## Read-first

1. `issues/open/satellite-network-simplify/satellite-foundation/fixture-network/{brief,design}.md`
2. `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`
3. `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
4. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
5. `.claude/skills/arch-differentiate-satellite-anatomy/data/{page-mix-tables,parent-child-rules}.json`
6. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`pageKindEntries`, `checkLinkPayload`, `slugForHtml`)
7. `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`:39-45` non-integration mode)
8. `.claude/skills/write-satellite-content/scripts/{per-site-dispatch.ts,content-weaver-contract.ts}`
9. `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json`
10. `.claude/workspaces/seo/satellite-network/lib/{network-paths,site-state}.ts`
11. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`:16`, `:472-520`, keep passing)
12. `package.json` (`framework:verify:core`, existing `test:*` wiring)
13. `learnings/LESSONS.md` — applicable: `bun test <path>` needs `./` prefix; no `as unknown` on
    fixtures against contract types; `chmod 0755` on spawned fixture shims; leaf artifacts go to the
    authoritative checkout's `issues/` tree, never the worktree's.

## Decisions

- D1 Fixture identity: niche `plumbing` (non-hvac), cities Tucson AZ + Albuquerque NM (both non-Phoenix,
  distinct geo keys `tucson-az`, `albuquerque-nm`). Four sites, one per site type, split 2+2 across the
  cities. Each site gets a distinct `brand_archetype`, so `by_archetype` route keys differ between sites.
- D2 Step list runs in pipeline order below. Each step declares `reads`, `writes`, `kind`, `run`.
  Real: provider build → persona → sitemap → image bootstrap → anonymizer → per-site audit →
  network-comparison audit → status report → gate approval → deploy preflight. Recorded (`model`/`external`
  kind): research observations+pools → design tokens → JSON-LD schema → link plan+dilutors → page content →
  Astro dist → domain purchase. Domain purchase sits after the gate, before deploy preflight. The report
  prints every step with its kind and run.
- D3 Vocabulary owners. New file `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
  owns `SiteType`, `PageKind`, `pageRoute()`, and the config-`site_id` helpers. Existing owners keep their
  terms: `BRAND_ARCHETYPES` + `VoiceSeed` in `generate-persona.ts`, site states in `site-state.ts`,
  surface/text roles in `semantic-carrier-contract.ts`. Schemas and both arch scripts import the owners;
  nothing re-declares an enum. The implementation report lists each definition's owner.
- D4 Persona-to-sitemap boundary. `generate-sitemap.ts` imports the `Persona` type from the persona
  producer and reads `persona_id` (replacing `persona.id` at `:211`, `:257`, `:478`). A persona missing
  `persona_id` fails with a named error (`INVALID_PERSONA`, names the missing field and path). The sitemap
  `site_id` keeps its derived form but hashes `persona_id`. No adapter, no patching of recorded personas.
- D5 Pool paths. New `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` implements the design
  section verbatim (`PoolPaths`, `NameTopics`, `QuestionPool` 2.0.0, `PoolNeed`, `geoKey`,
  `skillPoolPaths`, `networkPoolPaths`). `name_pool_dir` is the skill's `arch-define-entity/data/name-pools/`
  in both functions. `geoKey` moves out of `generate-sitemap.ts:206-208`. The checked-in hvac
  `qa-questions` file converts to `QuestionPool` 2.0.0 records (`slug` = slugified question, `group` = a
  `qa-topics` entry); `generate-sitemap` reads `question` from each record. `slug`/`group` consumption is
  plan-script's #46 work, not this leaf's.
- D6 Persona/sitemap pure functions. `personaId(inputs, cell)` is the existing formula at
  `generate-persona.ts:316-323`, moved into one exported pure function that `generatePersona` also calls.
  `assignPersonaCell(inputs)` returns `persona_id` from `personaId` plus cell selection, reads no pool.
  `requiredPoolCounts(input, persona)` is exported from `generate-sitemap.ts`. Both scripts take a required
  `PoolPaths` input with no default. A test calls `requiredPoolCounts(input, assignPersonaCell(inputs))`
  with no name pool, persona file, or frozen pool on disk.
- D7 Page and manifest contract. `page-frontmatter.schema.json` becomes 2.0.0 with required `url_path`
  (the sitemap page route from `pageRoute()`). Recorded manifests follow the design contract; each page
  carries `anchor_judgments_body_sha256`, written with the judgments and preserved byte for byte by
  assembly/finalize. The gate recomputes the final body hash and requires both `body_sha256` and
  `anchor_judgments_body_sha256` to equal it. `per-site-dispatch.ts` passes the anchor hash through and
  keeps `site_id` from the handoff; the fixture passes the config's `site_id`.
- D8 Site identity (#61). The config's `site_id` (`site-1`..`site-N`) is the identity. The weave manifest
  and the audit use it. Audit stops deriving identity from `basename(siteRoot)` for these paths. Sitemap
  keeps its derived string (D4); only manifest + audit switch.
- D9 Audit routing (#52). `pageKindEntries` and `checkLinkPayload` key by the sitemap page route through
  `pageRoute()`. No lookup by bare leaf slug remains. `slugForHtml` maps dist files to routes; depth-2
  pages resolve to their built files.
- D10 Voice seed (#64). The persona producer's `VoiceSeed` shape is the owner.
  `voice-seed.schema.json` is rewritten to that shape. The persona schema and the weaver validate one shape.
- D11 Route keys (#40.1). `archetype-route-keys.json` is deleted. Slug-pool route keys use the persona
  archetype list (12 values); `by_archetype` pools are renamed/added to match, stale keys removed.
- D12 Recorded runs. `RecordedRun` holds checked-in output paths; the runner copies them into the run dir.
  Git tracks the files; no sha256 manifest. A `script` step declared `recorded` fails the fixture naming
  the step. Recorded model/external outputs are authored to the consumers' schemas and the D7 contract.
- D13 Determinism. Two runs are byte-identical on persona, sitemap, pools, image manifest + assets.
  Ledger events, audit reports, `STATUS.html` are not compared. No timestamp input is added.
- D14 Negatives. One harness drives the runner with injected faults; each case fails naming step + reason:
  script-declared-recorded, schema violation in one real step's output, sitemap page missing from dist,
  persona archetype outside the vocabulary, weave manifest `site_id` != config's (typed halt naming both
  ids), nonexistent pool path, real persona with `persona_id` renamed (sitemap named error).
- D15 Offline. A network-call trap (fetch/http(s) blocked) fails the run on any outbound request. The
  audit runs in its existing non-integration mode; Lighthouse/browser/exiftool checks are named in the
  report as not run, never as passed.
- D16 Enum check. A new script compares every JSON schema enum against its D3 owner's export and fails on
  drift; it is wired into `framework:verify:core`.
- D17 Fixture README states the swap-in rule once: change the step's `run` to its real implementation, set
  `kind` to what the step now is, delete the step's recorded files, keep every downstream consumer check
  unchanged.

## Needed interfaces

```ts
// runner (beside the fixture tree)
interface FixtureStep {
  name: string;
  kind: 'script' | 'model' | 'external';
  run: { mode: 'real' } | { mode: 'recorded'; paths: string[] };
  reads: string[];
  writes: string[];
}
```

```ts
// lib/pool-paths.ts (design verbatim, plus D5 layout)
// networkPoolPaths(networkRoot, geo): 00-network/pools/name-topics.json,
//   slug-pools/<page_kind>/<route_key>.json, qa-questions.json, qa-topics.json,
//   neighborhoods/<geo_key>.json, qa-geo-scopes/<geo_key>.json
```

```ts
// generate-persona.ts additions
export type PersonaCell = Pick<Persona, 'persona_id' | 'brand_archetype' | 'temperament'>;
export function personaId(inputs: HandoffInputs, cell: Pick<Persona, 'brand_archetype' | 'temperament'>): string;
export function assignPersonaCell(inputs: HandoffInputs): PersonaCell;
// generate-sitemap.ts additions
export function requiredPoolCounts(input: GenerateInput, persona: Pick<Persona, 'persona_id' | 'brand_archetype'>): PoolNeed[];
// both scripts: required PoolPaths input, no default; fixture passes networkPoolPaths, skill routes pass skillPoolPaths
```

```ts
// lib/satellite-vocabulary.ts additions
export type SiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';
export type PageKind = 'home' | 'service' | ... | 'geo_cluster'; // 14 kinds, single list
export function pageRoute(page: { url_path: string }): string;   // route key used by audit + contract
```

Page + manifest contract: exactly the design section (front matter 2.0.0 with `url_path`; manifest pages
with `generation`, `links`, `anchor_judgments_body_sha256`, `anchor_judgments`; body-hash gate rule; writer
owns all links; renderer maps by `url_path` only).

## Acceptance criteria

- A1 `bun run test:satellite-fixture-network` runs the D1 fixture inside `framework:verify:core`, with no
  network and no credentials; the trap fails on any outbound request. (brief 1)
- A2 The report prints each D2 step with kind + run; a script step declared recorded fails. (brief 2)
- A3 At HEAD the D2 real/recorded split holds exactly. (brief 3)
- A4 Every real step's output validates against its consumer's schema and the consumer runs on it; no
  golden-output comparison on real steps; D13 byte-identical set holds across two runs. (brief 4)
- A5 Every sitemap page including depth-2 resolves to its built file; link payload + page-kind entries key
  by route; no bare-leaf-slug lookup. (brief 5)
- A6 One owner per duplicated definition; route-keys file removed; voice shapes unified; manifest + audit
  use config `site_id`; sitemap reads `persona_id` from unmodified real persona output; enum check in core
  fails on drift. (brief 6)
- A7 Required `PoolPaths` on both scripts, no default; `networkPoolPaths` in fixture, `skillPoolPaths` on
  skill routes; `requiredPoolCounts`/`assignPersonaCell`/`personaId` exported and used; pool-free test
  passes. (brief 7)
- A8 `url_path` in front matter 2.0.0; body-hash anchor binding; recorded content conforms; contract test
  validates every recorded page + manifest; negative mutates body bytes, recomputes
  `generation.body_sha256`, keeps the old anchor hash, fails naming the page. (brief 8)
- A9 All seven D14 negatives fail naming step + reason. (brief 9)
- A10 README states the D17 swap rule once. (brief 10)
- A11 `test:satellite-network-blueprint`, `test:audit-satellite-network`, `hooks:typecheck`,
  `framework:verify` pass. (brief 11)

## Concrete scenario (audit route check)

Site `site-4` (`local_qa`, Albuquerque NM) emits a `question_detail` page at route
`/topic/cluster-question` (depth 2). The recorded dist contains `topic/cluster-question/index.html`.
`pageKindEntries` maps the dist file to the route via `pageRoute()` and pairs it with the sitemap page;
`checkLinkPayload` finds the planned client link by route. Deleting that dist file fails A5 naming the
route; renaming the lookup to the bare leaf slug is a regression the D14 missing-page negative catches.

## Ordered checklist

1. `lib/satellite-vocabulary.ts` (new): `SiteType`, `PageKind`, `pageRoute()`, config-`site_id` helpers. (A5, A6)
2. `lib/pool-paths.ts` (new): design interface verbatim + both path resolvers. (A7)
3. `generate-persona.ts`: `personaId`, `assignPersonaCell`, required `PoolPaths`, `generatePersona` uses
   `personaId`, name topics from `PoolPaths`. (A6, A7)
4. `generate-sitemap.ts`: import `Persona`, read `persona_id`, required `PoolPaths`, `geoKey` import,
   `requiredPoolCounts` export, `question` records, pool-missing errors name niche/kind/route/path. (A5, A6, A7)
5. Delete `archetype-route-keys.json`; rename/add `slug-pools/<kind>/<persona-archetype>.json` to the 12
   owner values. (A6)
6. `voice-seed.schema.json`: rewrite to the persona `VoiceSeed` shape; align references. (A6)
7. `audit-core.ts`: `pageKindEntries` + `checkLinkPayload` key by route; config-`site_id` source. (A5, A6)
8. `per-site-dispatch.ts`: anchor-hash passthrough, config `site_id` in manifest + placed urls. (A6, A8)
9. `page-frontmatter.schema.json` 2.0.0: required `url_path`; align `weave-manifest.schema.json` page
   entries with the D7 contract if post-weave validates them. (A8)
10. hvac `qa-questions` → `QuestionPool` 2.0.0 records. (A7)
11. Fixture tree `.claude/workspaces/seo/satellite-network/test/fixture-network/`: config (D1), recorded
    outputs (D12), README with the D17 rule stated once. (A1, A3, A10)
12. `run-fixture-network.ts` (beside the tree): typed step list, kind/run report, schema validation per
    real step, network trap, non-integration audit, tool-dependent checks named not-run, double-run
    determinism compare (D13 set only). (A1-A4, A9)
13. Contract test: every recorded page + manifest vs D7 contract, plus the A8 body-mutation negative. (A8)
14. Persona→sitemap test on unmodified real persona output; pool-free
    `requiredPoolCounts(input, assignPersonaCell(inputs))` test; seven D14 negatives. (A6, A7, A9)
15. Enum-drift check script (new) + `package.json`: `test:satellite-fixture-network` script, fixture +
    enum check wired into `framework:verify:core`. (A1, A6, A11)
16. Skill inputs: required `pool_paths` on both arch skills; sitemap skill text `persona.id` → `persona_id`.
    (A6, A7)
17. Full verification: A11 command set green; implementation report lists each vocabulary owner. (A11)

## Agent and human docs

- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (human): states the D17 swap
  rule once and the real/recorded step table. (A10)
- `.claude/skills/arch-define-entity/SKILL.md` (agent): documents required `pool_paths` input. (A7)
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (agent): documents required `pool_paths`
  input and the `persona_id` boundary. (A6, A7)
- `.claude/skills/write-satellite-content/kit/quickref.md` (agent): one-line `url_path` front-matter note
  only if it enumerates front-matter keys. (A8)
- No other agent or human doc is affected.

## Verification

```sh
bun run test:satellite-fixture-network
bun run test:satellite-network-blueprint
bun run test:audit-satellite-network
bun run hooks:typecheck
bun run framework:verify
```

The fixture run itself asserts: offline trap armed, every real-step output schema-valid, consumer executed
per step, kind/run printed per step, D13 set byte-identical across two runs, seven negatives each failing
with step + reason named, contract test green including the body-mutation negative, enum check green.

## Open limitation

Tool-dependent audit checks (Lighthouse, browser, exiftool) do not run in the fixture; the report names
them as not run. They stay covered by the existing `--integration` audit path, not by this leaf.

## Dependencies and credentials

- Dependencies: none. Execution needs no ordering; later leaves consume this leaf's pool-path module and
  page/manifest contract downstream.
- Credentials: the design names no credential by variable name. The fixture runs with no network access
  and no credentials (A1); no `.env` check applies.

## Implementation notes (2026-09-26)

Constraints discovered at implement time. Each refines a locked decision without changing it.

- Runner testability (refines D2, D14): `run-fixture-network.ts` exports `buildSteps()` and the per-step
  executors so the negative suite can flip one step's `run` to `recorded` and can corrupt one real step's
  output between steps. The default exported step list is the D2 list; negatives compose the same functions.
- Archetype rejection point (refines D4, D14): `loadPersona` in `generate-sitemap.ts` validates
  `brand_archetype` against the persona producer's `BRAND_ARCHETYPES` owner and halts `INVALID_PERSONA`
  naming the value. Pool-miss halts alone cannot catch an outside-vocabulary archetype on default-routed
  kinds (all of `local_qa`).
- Manifest site check (refines D8, D14): the contract test is the checker that halts typed
  `MANIFEST_SITE_MISMATCH` naming manifest vs config ids. No new production checker is added.
- Contract/negative placement (refines D2, checklist 13-14): the contract test and the negative suite are
  modules under the fixture dir, each runnable directly via `bun` and each wired as a runner phase, so one
  package script covers the whole leaf verification.
- `weave-manifest.schema.json` (refines checklist 9): left untouched if no code validates against it (brief-4
  verifies with grep); the schema is already stale at base (requires fields the writer never emits) and the
  D7 contract test is the authoritative checker for recorded manifests.

## Repair round 1 (2026-09-26, check.fix)

Addresses review-A F1-F3 (= review-B F1 for the doc line) without changing locked decisions.

- Contract coverage (refines D7, checklist 13): `assertSiteContract` validates the full D7 manifest shape
  (`_schema_version`, `generation.source/session_id/tool_use_id`, `links[]`, `anchor_judgments[]`,
  `placed_dilutor_urls[]` plus the existing site/hash/url checks), cross-checks dilutor links against
  placed urls, and covers both directions (manifest entries and page files absent from the sitemap fail).
- Owner imports (refines D3, checklist 3-4): `SITE_TYPES`/`PAGE_KINDS` const arrays live in
  `satellite-vocabulary.ts` alongside the types; both arch scripts import them instead of re-declaring.
  The enum check's `SITE_TYPES` owner pointer moves to the vocabulary module.
- Doc line (checklist 16): sitemap `process.md` PRNG template reads `persona_id`.
- Take-alongs (review Nits, zero green-path impact): the runner child prints the failing step id + reason
  to stderr before exiting; the gate step's declared hook-state write names the real
  `.spec/orchestrator/.hook-state.json` path.

## Repair round 2 (2026-09-26, merge-initiated check.fix)

Rebase onto `origin/main` (`275c67105`) pulled in upstream `test:legacy-scoped-style`, whose audit
fixture sitemap uses the pre-contract shape (`{ slug: "index", page_kind: "home" }`, no `url_path`)
while its link plan plans slug `home`. The leaf's D9 route-keyed `checkLinkPayload` halts on the missing
sitemap entry (the old bare-slug `home` -> built `index` resolution is exactly what D9/A5 removes).
Repair (no decision change): the fixture sitemap page becomes
`{ slug: "home", url_path: "/", page_kind: "home" }`, mirroring the leaf's own audit-fixture update.
Verify `test:legacy-scoped-style` and `test:satellite-fixture-network` both green.
