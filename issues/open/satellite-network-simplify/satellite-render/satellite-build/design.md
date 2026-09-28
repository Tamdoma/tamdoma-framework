# Design: satellite-build

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### process-shape Q2
Q2 (2026-09-25, operator "2a - the renderer will still remove Astro signs?"): satellite-owned script renderer, no anonymizer pass. Answer to the operator's question: the renderer does not use Astro, so it emits no Astro signs; the final-byte audit keeps failing any generator/Astro marker (audit-core.ts:739). The anonymizer evidence contract moves to the renderer's output with no fake summary (B D6: audit-core.ts:488,572, deploy preflight/index.ts:42-44). dev-anonymize-dom is referenced only by satellite-network.md, so it loses its last blueprint caller; retirement timing goes to the next round.

Operator 2026-09-26: "2 - so we're not using astro at all?" Answer: satellites stop using Astro; dev-build-astro stays for local-business, national-brand, ecommerce, technical-seo-fix and advertising-landing-page blueprints. MPA-only lock (route-model.md:19) holds: the renderer emits static multi-page HTML.

### process-shape Q16
Q16 (2026-09-26, operator "16a"): Taken: record the renderer version in each site's build record and rebuild with it unless the operator upgrades, so a later renderer change cannot restyle old sites. The apply-and-rebuild loop is its own chart, satellite-update-loop.

### legacy-retirement Q12
Q12 (2026-09-26, operator "12 yes"): old-contract networks exist. dev-anonymize-dom stays until every resumable old-contract network is deployed; the new route drops it now. #53 stays open for legacy runs: point fix in the legacy satellite Astro build (scopedStyleStrategy 'class', seed 53:75) with a scoped-style fixture verifying styles and audited hashes. Deletion is a later leaf once the operator confirms none remain.

Agreed finding carried with Q12: "Renderer writes an honest versioned build record with the dist hash; audit, approval and deploy bind to it; readers choose legacy anonymizer-summary or build record by the ledger's recorded contract (dev-cf-pages-deploy preflight/index.ts:4,41-52; ledger.ts:13; audit-core.ts:488,572). treeHash moves to its shared owner first. No fake summary."

### design-tokens Q9 and findings
- Q9 (2026-09-26, operator "9a"): the token script also guarantees non-text contrast: accent vs surface 3:1, onAccent vs accent 4.5:1, accentHover vs surface 3:1, border vs surface 3:1. DCC-SAT-001's closed role set widens by these pairs. Rendered checks on final bytes stay.
- "Renderer contract (F, B D6): opaque carriers isolate text from images and gradients; text and ancestor opacity are prohibited separately; unresolved stays failure (contrast-core.ts:225-242)."
- "Carrier classes (F): renderer emits literal carrier classes, decided in the renderer leaf."

### quality-proof finding
"Agreed (all): seeded structural variants in the renderer (header/nav, hero, hierarchy, columns, footer) make variety; a rendered review proves it." Also: "Fixture controls explicit variant assignments; no production renderer flag."

### Bug disposition (CHART.md), lines landing here
- Obsolete under the renderer (process-shape Q2 taken): #42.1, #42.3, #42.3b, #44 residual, #60A, #65.
- Point fixes inside the new phases: #49 (serve dist over HTTP).
- Point fix: contrast large-text units (contrast-core.ts:217-218, px vs pt; found by B 2026-09-25).
- Point fix: #59 (old-token compatibility). From design-tokens.md: "#59 (B D1): legacy only, selected by recorded contract; the reported tint hero must pass parsing, carrier admission and rendered contrast; a superset parse alone (F) does not close it. New tokens stay strict."
- "#50.1 (pin intake field and verify or withdraw the identity-hash promise, process.md:57)". The audit half lands here, the emitter half in plan-script.

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Excluded here
- Capture, rendered review, the review repair script, renderer approval, the near-similarity metric and status styling: satellite-review. The renderer makes variety. It does not prove variety.
- Fixture harness and the page contract: fixture-network. Plan, JSON-LD emitter, slot plan, ledger header and update primitive: plan-script. Token values and the pair table: design-tokens. Pools: research-pools. Page prose: content-batch.
- Blueprint phase rows, the deploy route and PCC-SAT rows: blueprint-route. Live run: live-replay. Legacy #53 fix: legacy-scoped-style.
- (F) No browser-core state capture and no width matrix. Rendered contrast evidence stays page × scheme (audit-core.ts:812-822, :912-920). Q34's static test covers hover, focus and responsive colour.
- Retained fixture expectations per renderer version (section "Frozen renderer versions"). (F) No `build_contract` field.
- dev-build-astro and dev-anonymize-dom stay, apart from importing the shared hash (Q12). The update loop is chart satellite-update-loop.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth and no secret.
- The rendered site is a user-visible flow. Its end-to-end artifact here is the criterion 15 dispatch with its audit over served fixture pages. The Playwright spec with a retained trace is live-replay's.
- The negative cases are criteria 3, 5, 7, 9, 10, 12, 13, 14, 15, 16, 20, 21 and 22.
- Tests run the real renderer, audit and preflight code on fixture site trees, not mocks.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- `.claude/skills/_shared/libraries/tree-hash.ts`, moved from dev-anonymize-dom with its behaviour kept: relative POSIX paths, byte digests and exclusions.
- `.claude/skills/_shared/libraries/build-record.ts` and its JSON schema.
- `.claude/skills/_shared/libraries/static-http.mjs`, extracted from review-variants.mjs:300-331.
- The `dev-render-satellite` skill: one fork with a thin `run` route and one script over all sites (a fork may not call another skill, .claude/workflow/skill-shape-contract.md:59-69). It owns its templates, variant modules and tests.
- In test-audit-satellite-network: the HTTP URL change (audit-core.ts:818, :1041), the contract branch in required inputs (:560-574), payload (:488) and design slug (:647-652), the renderer payload schema version, the parser choice (`readContrastTokenModel`, :867-873), the #50.1 re-derivation, `isLargeText` and `parseLegacyContrastTokens` in contrast-core.ts, and the recorded Lighthouse output for core runs.
- The branch in dev-cf-pages-deploy preflight `assertBuildFresh` (preflight/index.ts:41-55) and `readRecordedOutputHash` (ledger.ts:11-14).
- The #59 legacy carrier repair in the legacy build path and its fixture.
- The fixture-network build step.

**Build record.** Single producer. satellite-review, blueprint-route and live-replay read it and cite this section.

```ts
// .claude/skills/_shared/libraries/build-record.ts
export const BUILD_RECORD_SCHEMA_VERSION = '1.0.0';
export const RENDERER_BUILD_PHASE = 'network-build';   // workflow phase, network-wide
export const SITE_RENDER_PHASE = 'site-render';       // (B) per-site render receipt
export const LEGACY_BUILD_PHASE = 'per-site-dom-anonymize';
export type BuildContract = 'legacy-anonymizer' | 'renderer';
export function ledgerBuildContract(ledger: { _schema_version: LedgerSchemaVersion }): BuildContract;  // 0.3.0 legacy-anonymizer, 0.4.0 renderer
export interface BuildInputHashes {
  persona: string;             // 01-persona/persona.json
  sitemap: string;             // 03-ia/sitemap.json
  page_schema: string;         // treeHash of 02-schema/
  link_plan: string;           // 04-content/link-plan.json
  dilutors: string;            // 04-content/dilutors.json
  content: string;             // treeHash of 04-content/pages/
  weave_manifest: string;      // 04-content/weave-manifest.json
  tokens: string;              // 05-design-system/tokens.yaml
  images: string;              // treeHash of 06-images/ (slot plan, image manifest, assets)
  variant_assignment: string;  // 07-build/variant-assignment.json
}
export interface BuildRecord {
  _schema_version: typeof BUILD_RECORD_SCHEMA_VERSION;
  site_id: string;
  renderer_version: string;
  site_url: string;            // https://<ledger domain name>
  dist_tree_hash: string;      // treeHash of 07-build/dist/, equal to the site's SITE_RENDER_PHASE entry's output_hash (B)
  input_hashes: BuildInputHashes;
  built_at: string;
}
export function buildRecordPath(siteRoot: string): string;                                       // <siteRoot>/07-build/build-record.json
export async function currentBuildInputHashes(siteRoot: string): Promise<BuildInputHashes>;
export async function writeBuildRecord(siteRoot: string, record: BuildRecord): Promise<string>;  // atomic, returns sha256 of the written bytes
export async function parseBuildRecord(siteRoot: string): Promise<BuildRecord>;                  // typed halt BUILD_RECORD_INVALID naming the field
export async function staleBuildInputs(siteRoot: string, record: BuildRecord, siteUrl: string): Promise<string[]>;  // changed keys, plus 'site_url'
```

- `LedgerSchemaVersion` is plan-script's (design.md, "Ledger header and update primitive").
- One branch per reader and no fallback between contracts. A renderer site never reads the anonymizer summary or `chosen-ds.json`. A legacy site never reads the build record.
- (B) The recorded hash under the renderer contract is the site's latest completed `site-render` entry's `output_hash`, which is the dist tree hash. The deploy preflight reads it there. `network-build` is the workflow phase and carries no per-site hash.
- `site_url` comes from the ledger domain name that plan-script fixes at init (Q33). The build never picks a name.
- (F) Determinism is judged on the dist tree hash and on the record without `built_at`.

**Variant assignment.** Single producer. satellite-review's repair script writes `review` assignments through this module and cites this section.

```ts
// .claude/skills/dev-render-satellite/scripts/variant-assignment.ts
export const VARIANT_SLOTS = ['header_nav', 'hero', 'hierarchy', 'columns', 'footer'] as const;
export type VariantSlot = typeof VARIANT_SLOTS[number];
export const VARIANT_MODULES: Record<VariantSlot, readonly string[]>;  // closed module ids per slot for this renderer version
export interface VariantAssignment {
  _schema_version: '1.0.0';
  site_id: string;
  renderer_version: string;
  source: 'seed' | 'fixture' | 'review';
  slots: Record<VariantSlot, string>;  // each value is in VARIANT_MODULES[slot]
}
export function variantAssignmentPath(siteRoot: string): string;  // <siteRoot>/07-build/variant-assignment.json
export function seededAssignment(siteId: string, seed: string, rendererVersion: string): VariantAssignment;
export async function parseVariantAssignment(siteRoot: string): Promise<VariantAssignment>;  // typed halt VARIANT_ASSIGNMENT_INVALID
```

**Renderer entry.** Single producer. satellite-review's repair script calls it and cites this section.

```ts
// .claude/skills/dev-render-satellite/scripts/render-sites.ts
export const RENDERER_VERSION: string;
export interface RendererUpgrade { site_ids: string[]; to_version: string; requested_by: string }
export async function renderSites(networkId: string, siteIds: string[], upgrade: RendererUpgrade | null): Promise<void>;
// renders, records and audits each given site (run-per-site.ts); throws on the first failing site
```

The `run` route passes `affectedSites` (plan-script design.md, "Update cycle record") and the handoff's optional `renderer_upgrade`, then runs `run-network-comparison.ts`. The script is its CLI. `run-network-comparison.ts` still reads every site's dist, and peers are read-only inputs.

**Production sequence.** Per site, in order:
1. `generateSatelliteTokens(persona)` writes `05-design-system/tokens.yaml` (design-tokens design.md, "Token API and pair table").
2. Read `06-images/slot-plan.json` from plan-script.
3. run-bootstrap.mjs builds the logo, background, OG card and `06-images/image-manifest.json` from the slot plan plus tokens (run-bootstrap.mjs:11-15).
4. Resolve the variant assignment, then render every sitemap route by `url_path`, embedding the JSON-LD read from each page's `schema_payload_path`.
5. `treeHash` of `07-build/dist/`, `writeBuildRecord`, then (B) append a `site-render` entry (site_id set, `completed`, `output_hash` = dist tree hash) through `updateNetworkLedger`. It is the render receipt and the audit's baseline, not phase completion.
6. `run-per-site.ts` for the site.

(B) After every affected site the `run` CLI runs `run-network-comparison.ts` over every site's dist. Only when every affected site's audit and the comparison pass does it append the `network-build` entry (site_id null, `completed`). A failing audit or comparison appends a `failed` `network-build` entry naming the site or check, exits non-zero, and leaves the workflow phase pending. A rerun re-renders and re-audits. On a network with no cycle the affected set is every site, so the first build keeps today's all-site audit.

**Colour emission.** (F) Q34. The renderer builds all CSS from one colour map keyed by `SATELLITE_COLOUR_PAIRS` entries. Templates reference colours only by those variables. The generated variable block is the one place literal colours appear. The static test parses CSS with a parser recorded in package.json and checks the colour properties `color`, `background`, `background-color`, `border*-color`, `outline-color`, `text-decoration-color`, `fill`, `stroke` and `box-shadow`.

(B) The renderer's CSS is a closed grammar, so the check is an allowlist, not a property list:
- Every declaration whose value can carry a colour (longhands, shorthands such as `border`, `outline`, `background`, `text-decoration`, `box-shadow`, and SVG `fill` and `stroke`) must use a `var(--x)` of a generated token variable for its colour part. Any colour-bearing syntax the checker does not recognise fails.
- A token custom property is declared only inside the generated variable block. A redefinition anywhere else, including inside `@media`, `:hover` or `:focus` rules, fails.
- SVG presentation colour attributes (`fill`, `stroke`, `stop-color`, `color`) in templates and emitted HTML follow the same rule.
- `inherit`, `currentColor` and `transparent` are allowed only on selectors where the mapping names the resulting pair, meaning an inherited text role inside a carrier named by the opaque-carrier contract. Elsewhere they fail.

**Version pin.** (both) Q16 and B5. `RENDERER_VERSION` is a constant in the skill, and any output change bumps it. When a site's recorded `renderer_version` differs from `RENDERER_VERSION`:
- without an upgrade for that site, the build renders it with `renderers/<recorded version>/` (section "Frozen renderer versions").
- with an upgrade, the build writes an `operator_intents` record with `intent_id: 'renderer_upgrade'` (added to the ledger schema enum) through `updateNetworkLedger`, with `notes` naming the sites and both versions, then rebuilds. The changed dist makes the sites' review results stale, so they need audit, review and the human gate again.

**Frozen renderer versions.** (Q43, D2, G6)
- Every version is frozen when it is released. The commit that sets `RENDERER_VERSION` to a new value also runs `scripts/freeze-renderer.ts`, which writes `.claude/skills/dev-render-satellite/renderers/<new version>/` from that commit's source. The directory is generated and never edited. It holds:
  - `render.js`, one self-contained bundle of production steps 1, 3 and 4 ("Production sequence"). It inlines the renderer templates, the markdown-it parser, `generateSatelliteTokens`, the variant assignment resolver, the design-bootstrap-image-slots scripts and the shared background and logo modules they import.
  - `modules.json`: `{ renderer_version: string; variant_modules: Record<VariantSlot, string[]> }`, that version's closed module table.
  - The binary assets the bundle reads.
  - `closure.json`, which lists every file above with its sha256.
- Bundle interface:

```ts
// run as: bun .claude/skills/dev-render-satellite/renderers/<version>/render.js <request_path>
interface RenderRequest { site_root: string; site_id: string; site_url: string; seed: string }
// reads under site_root: 01-persona/persona.json, 02-schema/, 03-ia/sitemap.json, 04-content/, 06-images/slot-plan.json,
//   07-build/variant-assignment.json when present
// writes under site_root: 05-design-system/tokens.yaml, 06-images/ assets and image-manifest.json,
//   07-build/variant-assignment.json when absent (seeded), 07-build/dist/
// stdout on success: one JSON line { renderer_version: string; written: string[] }
// on halt: non-zero exit and one JSON line { code: string; message: string } on stderr
```

- Production always runs a frozen bundle, the current version included. `renderSites` selects per site the build record's `renderer_version` when a record exists, otherwise `RENDERER_VERSION`, and runs `renderers/<version>/render.js`. A selected version with no directory halts `RENDERER_VERSION_UNAVAILABLE` naming the site and version. `renderer_upgrade` keeps its current meaning and records its intent as today.
- `render-sites.ts --dev-source` runs the source tree for development. It writes no build record, ledger entry or audit, so its output can never be deployed.
- `VARIANT_MODULES` ("Variant assignment") becomes the table read from `renderers/<RENDERER_VERSION>/modules.json`. `parseVariantAssignment` and satellite-review's `apply-review-repair.ts` validate slots against `modules.json` of the assignment's own `renderer_version`, so an old site's assignment and repair are judged by its version's table.
- Steps 2, 5 and 6 (slot plan read, tree hash, record, receipt and audit) stay current code, because they produce no dist bytes.
- (G6, D2) Nothing is cached. Every build regenerates tokens and images from the selected version's closure, so an asset cannot be stale against any input, including an explicit upgrade.
- Runtime boundary. `renderers/<version>/runtimes.json` lists the Bun versions on which every expectation of that version reproduced. It sits outside `closure.json`. The freeze writes the running Bun. The expectations test on another Bun appends it only when every expectation of the version reproduces there. A build on a Bun not listed for the selected version halts `RENDERER_RUNTIME_UNTESTED` naming both.

**Static HTTP server.** (B) Single producer. satellite-review and live-replay use it and cite this section.

```ts
// .claude/skills/_shared/libraries/static-http.mjs
export interface StaticServer { origin: string; close(): Promise<void> }
export type HtmlTransform = (html: string) => string;
export function serveStatic(root: string, transform: HtmlTransform | null): Promise<StaticServer>;
// 127.0.0.1:0. Final bytes when transform is null. Directory URL -> index.html.
// Missing route -> <root>/404.html with status 404. Paths outside root -> 403.
```

review-variants.mjs passes its `PROBE_SNIPPET` injection (:317-322) as the transform. The audit always passes null. The server closes when the audit halts.

**Lighthouse.** (F) Core runs read recorded Lighthouse output for the fixture sites. `--integration` (test/run-fixtures.ts:39-45) runs real Lighthouse over the server.

**Audit contract branch.**
- Renderer required inputs are the dist files, persona, sitemap, link plan, dilutors, `tokens.yaml`, the image manifest and the build record.
- The renderer payload schema version replaces `anonymizer_summary_hash` with `build_record_hash`. Every payload consumer validates the version it reads, and a legacy 2.0.0 payload still validates.
- Parsing: renderer sites use `parseContrastTokens` then `checkSatellitePairs`. Legacy sites use `parseLegacyContrastTokens`. Two functions and no mode flag.
- (both) #50.1: for renderer networks, each page payload's `_identity_binding_hash` must equal `identityBindingHash` (plan-script design.md, "Identity binding hash") over the site's intake or null, `persona_id`, geography and seed.

**Legacy #59.** The fixture builds through the legacy Astro path. The carrier repair uses only base, card and elevated (semantic-carrier-contract.ts:7).

**Exclusions:**
- No change to semantic-carrier-contract.ts roles.
- No rewrite pass over assets. The renderer names assets with content hashes.
- No general workflow engine.

**Dependencies:** blocked by plan-script (ledger primitive and header, identity hash, slot plan, fixed domain) and design-tokens (token API and pair table). fixture-network comes in through both.
