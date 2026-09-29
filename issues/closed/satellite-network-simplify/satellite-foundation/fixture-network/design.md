# Design: fixture-network

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Agreed with Q1 (process-shape.md): "fixture network with real producers, every site type, non-hvac geography, depth-2 pages, recorded outputs, plus one labelled live replay before switching (B); build complete before any transform; step-by-step migration, existing networks finish on their recorded contract."

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Agreed changes carried (simplify slots, after B rebuttal)
- T5: "A fixture network in framework:verify:core runs real producers into real consumers: every site type, a non-hvac geography, depth-2 pages, recorded API/agent outputs (all)."
- T7: "Migrate step by step behind the fixture: vocabulary+fixture first, then plan, then content, then build, then deploy loop. Existing networks finish on their recorded contract."
- T1 as corrected by B D3: "consolidate only actual duplicates into their appropriate existing shared owner. Use the config/ledger's concrete site identity."

### Bug disposition (CHART.md), lines landing here
Resolved by the redesign: #40.1, #52, #61, #64 voice seed.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Excluded here
- Init and plan scripts, JSON-LD, link allocation, slot planning, the ledger header and update primitive, and #46: plan-script.
- Token script and pair table: design-tokens.
- Research session, frozen pools and citations (#39, #40.3): research-pools.
- Tree hash, build record, renderer, HTTP audit (#49), audit contract branch, #59 and the large-text fix: satellite-build.
- Capture, rendered review, review gate, near-similarity metric and status styling (#62): satellite-review.
- Satellite batch content (#41, #47) and the session evidence it writes into the page contract: content-batch.
- The v2 manifest and deploy route: blueprint-route. The labelled live replay: live-replay. #53: legacy-scoped-style.
- No change to the 19-phase blueprint test's purpose. It keeps passing beside the new fixture.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth, no secret and no user-visible flow.
- The fixture is the anti-vanity rule applied to the whole pipeline. Real producer outputs feed real consumers, and recorded outputs are allowed only where a model or an external service would run.
- The negative cases are criterion 9.
- Verification is a real invocation of `test:satellite-fixture-network` inside `framework:verify:core`, and its report is the artifact.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- The fixture tree under `.claude/workspaces/seo/satellite-network/test/fixture-network/`: config, recorded outputs and the README.
- The runner `run-fixture-network.ts` beside it, and its package script.
- The vocabulary consolidation.
- The route-function change in audit-core.ts (`checkLinkPayload`, `pageKindEntries`).
- The `site_id` source in write-satellite-content per-site-dispatch.ts (:159, :168).
- (both) The persona-to-sitemap boundary: generate-sitemap imports the persona producer's `Persona` type and reads `persona_id` (today `persona.id` at generate-sitemap.ts:211, :257, :478).
- (both) `pool-paths.ts` and the `PoolPaths` input of generate-persona.ts and generate-sitemap.ts, with their existing SKILL routes passing `skillPoolPaths`. The checked-in hvac `qa-questions` file converts to `QuestionPool` 2.0.0 records (`slug` = slugified question, `group` = a `qa-topics` entry), and generate-sitemap reads `question` from each record. Using `slug` and `group` is plan-script's #46 work.
- (both) The page and manifest contract, the `url_path` addition to `write-satellite-content/data/page-frontmatter.schema.json`, and its contract test.

**Interface:**
- `FixtureStep = { name, kind: 'script' | 'model' | 'external', run: RealRun | RecordedRun, reads: string[], writes: string[] }`, in pipeline order. `RecordedRun` holds the checked-in output paths.
- Later leaves change only their own step entries and recorded files.

**Pool-path module.** (both) Single producer. research-pools, plan-script and content-batch import it and cite this section.

```ts
// .claude/workspaces/seo/satellite-network/lib/pool-paths.ts
export interface SiteGeography { city: string; region: string; country: string }
export type NameTopicSource =
  | { kind: 'archetype_pool' }                      // NamePool.topics of <name_pool_dir>/<brand_archetype>.json
  | { kind: 'network'; name_topics_path: string };  // NameTopics file
export interface PoolPaths {
  name_pool_dir: string;        // <dir>/<brand_archetype>.json NamePool: stems, descriptors, suffixes
  name_topics: NameTopicSource;
  slug_pool_dir: string;        // <dir>/<page_kind>/<route_key>.json, route_key = 'default' | BrandArchetype
  qa_questions_path: string;    // QuestionPool
  qa_topics_path: string;       // { topics: string[] }
  neighborhoods_path: string;   // { neighborhoods: string[] }
  qa_geo_scopes_path: string;   // { scopes: string[] }
}
export interface NameTopics { _schema_version: '1.0.0'; topics: string[] }
export interface QuestionRecord { question: string; slug: string; group: string }
export interface QuestionPool { _schema_version: '2.0.0'; questions: QuestionRecord[] }
export type PoolKind = 'name_topics' | 'slug' | 'qa_questions' | 'qa_topics' | 'neighborhoods' | 'qa_geo_scopes';
export interface PoolNeed { pool: PoolKind; page_kind: PageKind | null; route_key: string | null; count: number }
export function geoKey(geography: SiteGeography): string;                                    // moved from generate-sitemap.ts:206-208
export function skillPoolPaths(niche: string, geography: SiteGeography): PoolPaths;          // today's skill data paths
export function networkPoolPaths(networkRoot: string, geography: SiteGeography): PoolPaths;  // 00-network/pools/

// .claude/skills/arch-define-entity/scripts/generate-persona.ts
export type PersonaCell = Pick<Persona, 'persona_id' | 'brand_archetype' | 'temperament'>;
export function assignPersonaCell(inputs: HandoffInputs): PersonaCell;  // (B) pool-free: cell selection plus personaId
export function personaId(inputs: HandoffInputs, cell: Pick<Persona, 'brand_archetype' | 'temperament'>): string;
// .claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts
export function requiredPoolCounts(input: GenerateInput, persona: Pick<Persona, 'persona_id' | 'brand_archetype'>): PoolNeed[];
```

(B) `personaId` is the existing formula at generate-persona.ts:316-323 (niche, geography, site_type, seed, brand_archetype, temperament, sha256, first 16 hex), moved into one exported pure function that `generatePersona` also calls. It reads no pool. `assignPersonaCell` returns its value, so its output satisfies `requiredPoolCounts` (the sitemap PRNG seed at generate-sitemap.ts:209-212 uses the persona id) before any name pool exists. No caller re-derives the hash.

Network layout returned by `networkPoolPaths`: `00-network/pools/name-topics.json`, `slug-pools/<page_kind>/<route_key>.json`, `qa-questions.json`, `qa-topics.json`, `neighborhoods/<geo_key>.json`, `qa-geo-scopes/<geo_key>.json`. `name_pool_dir` is the skill's `arch-define-entity/data/name-pools/` in both functions, because stems, descriptors and suffixes are archetype data, not niche data. `skillPoolPaths` uses `name_topics: { kind: 'archetype_pool' }` and the niche and geography directories generate-sitemap reads today (:238-241, :357-366).

**Page and manifest contract.** (both) Single producer, recorded from the existing writer fields (per-site-dispatch.ts:125-172). content-batch writes it, satellite-build reads it, and both cite this section.

```text
Page file: <site_root>/04-content/pages/<slug>.md
Front matter (page-frontmatter.schema.json 2.0.0):
  slug: string                 # sitemap page slug, unique within the site
  url_path: string             # the sitemap page route from the shared route function
  kind: PageKind
  title: string
  meta_description: string     # 1-180 chars
  schema_payload_path: string  # site-root-relative, 02-schema/<slug>.json
  _weaver_seed: string
  _weaver_skill_version: string
  _weave_run_id: string
Body: CommonMark. Body links are Markdown links. The one raw HTML form allowed is the trailing
  <footer><a href="URL">ANCHOR</a></footer> block that clientLinkMarkup emits for a
  footer-position client link (content-weaver-contract.ts:158-160). Any other raw HTML is a
  contract violation.
Manifest: <site_root>/04-content/weave-manifest.json
  _schema_version: "1.0.0"
  site_id: string              # the config's site_id
  placed_dilutor_urls: [{ site_id, page_slug, url, iso_timestamp }]
  pages: [{
    slug, kind,
    generation: { source: "session", session_id, tool_use_id, body_sha256 },
    links: [{ kind: "client" | "dilutor", anchor_text, anchor_type, target_url, position }],
    anchor_judgments_body_sha256: string,   # (B) the body hash the session judged, supplied with the judgments
    anchor_judgments: [{ anchor_text, target_url, verdict: "YES" | "NO", rationale, session_id, tool_use_id }]
  }]
Rules: body_sha256 is the sha256 of the final page body, computed by assembly. (B)
  anchor_judgments_body_sha256 is written only by the judging session, alongside its judgments,
  and assembly and finalize preserve it byte for byte. The gate recomputes the final body hash and
  requires body_sha256 and anchor_judgments_body_sha256 both to equal it. Any body change after
  judgment therefore fails the page, even when body_sha256 was recomputed, and the page is judged
  again. No per-paragraph hashes. The writer owns every client and dilutor link. The renderer injects none, and its footer
  chrome carries none. The renderer maps a page to its route by url_path only, never by slug.
  Pages absent from `pages` are not editorial.
```

**Vocabulary owners:**
- An existing owner wins: surface and text roles stay in semantic-carrier-contract.ts, site states in site-state.ts, and brand archetypes in the persona producer.
- Other satellite-only definitions go in one file in `.claude/workspaces/seo/satellite-network/lib/`.
- The implementation report lists each definition's owner.

**Tool-dependent audit checks:** the audit runs in the non-integration mode of its own runner (test-audit-satellite-network test/run-fixtures.ts:39-45). Checks that need Lighthouse, a browser or exiftool are named in the fixture report as not run, never as passed.

**Recorded model outputs:** fixture data the implementer authors to the consumers' schemas and the contracts above. research-pools replaces the research recording with one real session's output.

**Exclusions:**
- No workflow engine.
- No golden outputs for real steps, and no hash manifest over recorded files.
- No ledger or config contract change. The ledger version is plan-script's.

**Dependencies:** none.
