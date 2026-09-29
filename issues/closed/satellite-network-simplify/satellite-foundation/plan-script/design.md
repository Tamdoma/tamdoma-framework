# Design: plan-script

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Target named in the question: "init (script) -> research (agent once: providers, niche/geography pools, authority citations) -> plan (script loop: persona, sitemap, JSON-LD, link allocation, token-independent image slots) -> content ... -> build ... -> human gate -> domain (existing route) -> deploy ..."

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Machinery fit (process-shape.md findings, operator 2026-09-25)
"Deterministic network phases: one fork Skill call per phase, thin `run` route, the script loops all sites. A fork cannot call sibling skills (skill-shape-contract.md:59-69), so each network phase is one skill owning or importing its scripts (F D3, B). Model and effort stay on the approved policy (opus-effort-tiers effort-table.md:26-30), lowered only after a paired check (B D5)."

### Agreed changes carried (simplify slots, after B rebuttal)
- T2: "One `network-plan` script loops all sites: persona, sitemap, JSON-LD schema (mapper over mapping.json), link allocation, image slots. ... B keeps a small typed step list for input hashing."
- B D4: "separate token-independent slot planning from token-dependent image generation."
- Pitfall (F): "A script phase halting mid-loop must not report completion; per-site ledger state carries resume."

### Bug disposition (CHART.md), lines landing here
- Resolved by the redesign: #46 (plan script, one record per question page), #50.3 (T2 mapper).
- "#50.1 (pin intake field and verify or withdraw the identity-hash promise, process.md:57)". The emitter half lands here, the audit half in satellite-build.

### Core kept (simplify slots K1)
"Operator-supplied identity only; real providers from a frozen file, client first, no Review/Person markup."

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
- The fixture harness, the pool-path module and the vocabulary: fixture-network.
- Token generation: design-tokens.
- Token-dependent image assets, the build record, readers that branch on the ledger version, and the identity-hash re-derivation in the audit: satellite-build.
- The frozen pools and citations this script reads: research-pools. Content: content-batch.
- The purchase route's exact-name rule and the v2 phase rows for `init` and `plan`: blueprint-route. Legacy networks keep their per-site phases, phase-input-map.json, the orchestrator wrapper and the per-site CLIs until they finish.
- (F) A plan step cache, per-step ledger entries and code hashing.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth, no secret and no user-visible flow.
- Tests invoke the real init and plan CLIs on fixture configs, and the fixture network feeds their output to the real consumers.
- The negative cases are criteria 1, 6, 7, 9, 10 and 14.
- Verification is a real invocation of both routes' scripts plus `test:satellite-fixture-network`.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- `.claude/skills/arch-plan-satellite-network/`: SKILL.md with routes `init` and `plan`, scripts `init.ts` and `network-plan.ts`, the schema mapper and link allocator as modules, and tests.
- The token-independent slot planner, split out of design-bootstrap-image-slots load-model.mjs. It reads persona, page schema and geography, never tokens, and writes `<site_root>/06-images/slot-plan.json`. run-bootstrap.mjs keeps its CLI and still generates assets from a slot plan plus tokens (run-bootstrap.mjs:11-15).
- (both) The #46 use of `QuestionRecord.slug` and `QuestionRecord.group` in generate-sitemap.
- The ledger block below in satellite-ledger.ts, the ledger schema's version enum, and the migration of every script writer onto `updateNetworkLedger`.
- (B) `satellite-ledger-cli.ts` beside satellite-ledger.ts, and the mechanical rewrite of every instruction that mutates a ledger so it calls that entry instead of writing the ledger with Write or Edit: dev-cf-domain-purchase prep/adopt-existing-zone.md:40, the ledger advancement to `domain_ready` confirmed in validation/post-purchase.md:7, and admin-satellite-network-decommission finalize/update-ledger.md. blueprint-route owns only the Q33 behaviour changes in those routes.
- (B) `effectiveSiteDomain` below, and the purchase route's step 4 text (per-network.md:36, prep/adopt-existing-zone.md:33) citing it instead of restating the merge.
- The #50.1 preimage and the withdrawal text in arch-discover-page-schema entity-intake.md:38, process.md:57 and kit/quickref.md:43,47.
- The fixture-network step entries for these steps.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` and the ledger schema's `update_cycles` field (0.4.0 only).
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`. plan-script owns it because plan reads it and precedes every other user. blueprint-route is its only publisher.
- `applyDilutorSwaps` in the link allocator module, with the literal signature below.

**Interface:**
- The script imports generate-persona.ts and generate-sitemap.ts as functions. The existing per-site skills keep their CLIs for legacy networks.
- (both) Both producers take `PoolPaths`. `plan` passes `networkPoolPaths(networkRoot, site.geography)` for each site.
- The outputs keep today's paths and schemas under each site root (01-persona, 03-ia, 02-schema, 04-content), plus `06-images/slot-plan.json`, so consumers do not change.

**Ledger header and update primitive.** (both) Single producer. Every other leaf imports these and cites this section.

```ts
// .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
export type LedgerSchemaVersion = '0.3.0' | '0.4.0';  // 0.3.0 = legacy anonymizer contract, 0.4.0 = renderer contract
export function newLedgerHeader(): { _schema_version: '0.4.0' };
export async function createNetworkLedger(networkId: string, ledger: NetworkLedger): Promise<void>;  // validates ledger.schema.json, writes atomically, refuses to overwrite
export async function updateNetworkLedger(ledgerPath: string, mutate: (ledger: NetworkLedger) => NetworkLedger): Promise<NetworkLedger>;
// mkdir lock `${ledgerPath}.lock`, read, mutate, schema-validate, atomic rename, unlock.
// Moved from dev-cf-pages-deploy ledger.ts:84-111 without upgradeLedgerForWrite: the recorded _schema_version is kept.
// A mutate that changes _schema_version throws LEDGER_VERSION_CHANGED.
```

- (B) The lock is the existing deploy lock, moved, not a second mechanism. The satellite-ledger.ts writers (:125-204) become `updateNetworkLedger` calls with their current mutations. The five outside writers (audit-io.ts:43-51, dev-cf-pages-deploy ledger.ts, teardown-core.ts:526-529, run-drip-cadence.ts:694) import it.
- (F) The new route adds no parallel ledger writer: plan, build and deploy each append from one process. The primitive serializes the writers that remain, including operator scripts and legacy parallel phases.
- The write-path test greps script sources under `.claude/skills` and `.claude/workspaces` for writes to a ledger path outside satellite-ledger.ts.
- (B) Instruction-driven writes use one script entry, so the grep's guarantee also covers them:

```ts
// .claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts
// bun satellite-ledger-cli.ts <command> --network <id> [--site <id>] <args>; each command calls the helper named, which calls updateNetworkLedger.
// write-site-domain  --mode --name --status   -> writeSiteDomain   (satellite-ledger.ts:161)
// write-site-state   --state                  -> writeSiteState    (:141)
// write-halt-reason  --reason                 -> writeHaltReason   (:137)
// write-network-state --state                 -> writeNetworkState (:131)
// append-phase-log   --entry <json>           -> appendPhaseLog    (:200)
// write-teardown     --fields <json>          -> the decommission field update, moved from its instruction into a helper here
// Exit 0 with the updated ledger path; exit 1 with the helper's typed error and the arguments.
```

- (B) A second test fails when any SKILL.md or subroutine under `.claude/skills` instructs a Write or Edit to a ledger path instead of calling this entry.

**Update cycle record.** (G2, G9, D1, D3, Q40, Q41) Single producer. cadence-apply, content-batch, satellite-build, satellite-review, blueprint-route and update-discard import it and cite this section.

```ts
// .claude/workspaces/seo/satellite-network/lib/update-cycle.ts
export type UpdateIdea =
  | { kind: 'new_article'; idea_id: string; title: string; page_kind: 'blog_post' | 'article'; rationale: string }
  | { kind: 'refresh'; idea_id: string; slug: string; source_body_sha256: string; angle: string; rationale: string }
  | { kind: 'internal_link'; idea_id: string; slug: string; source_body_sha256: string; target_slug: string; anchor_text_options: string[] }
  | { kind: 'outbound_authority'; idea_id: string; slug: string; source_body_sha256: string; target_url: string; anchor_text_options: string[] }
  | { kind: 'dilutor_refresh'; idea_id: string; replace_url: string; candidate_urls: string[] };
export type RejectReason = 'SOURCE_MISSING' | 'SOURCE_CHANGED' | 'TITLE_COLLISION' | 'NO_REPLACEMENT_CHOSEN';
export type IdeaOutcome =
  | { status: 'pending' }
  | { status: 'applied'; slugs: string[]; dilutor_url: string | null }   // dilutor_url set only for dilutor_refresh
  | { status: 'rejected'; reason: RejectReason; detail: string };
export interface CycleIdea {
  idea: UpdateIdea;
  outcome: IdeaOutcome;
  planned_slug: string | null;        // set once by plan for new_article, null otherwise
}
export interface CycleSite {
  site_id: string;
  suggestions_sha256: string;         // sha256 of the site's drip-suggestions.json bytes the cycle was opened from
  baseline_revision: string;          // the current snapshot revision (build_record_hash) when the cycle opened
  baseline_dist_tree_hash: string;    // that revision's dist tree hash, equal to the last completed deploy's output_hash
  ideas: CycleIdea[];
  state: 'open' | 'deployed' | 'discarded';
}
export interface GateIntent {       // the operator's partial reject, recorded before any discard
  recorded_at: string;
  reason: string;
  discard_sites: string[];            // named sites with an open entry
  halt_sites: string[];               // named sites without one
  sites: { site_id: string; build_record_hash: string; dist_tree_hash: string }[];  // the open sites left in the run
}
export interface UpdateCycle { cycle_id: string; opened_at: string; sites: CycleSite[]; gate_intent: GateIntent | null }  // cycle_id = the cadence run_id
// stored as the ledger's top-level `update_cycles: UpdateCycle[]`, oldest first

export function affectedSites(ledger: NetworkLedger, config: SatelliteNetworkConfig): string[];
// no cycle: every config site in config order; else the last cycle's `open` sites in config order ([] when none)
export function openCycleSite(ledger: NetworkLedger, siteId: string): { cycle_id: string; site: CycleSite } | null;  // the last cycle's entry for the site when `open`
export function effectiveIdeas(ledger: NetworkLedger, siteId: string): CycleIdea[];
// ideas with outcome `applied` from cycles where the site is `deployed`, then the non-rejected ideas of the site's `open` entry, in cycle order
export function openUpdateCycle(ledger: NetworkLedger, cycle: UpdateCycle): NetworkLedger;   // halts UPDATE_CYCLE_OPEN when any site of the last cycle is `open`
export function setIdeaOutcome(ledger: NetworkLedger, cycleId: string, siteId: string, ideaId: string, outcome: IdeaOutcome): NetworkLedger;
export function setPlannedSlug(ledger: NetworkLedger, cycleId: string, siteId: string, ideaId: string, slug: string): NetworkLedger;
// halts PLANNED_SLUG_CONFLICT when the idea is not new_article or already holds a different slug
export function setGateIntent(ledger: NetworkLedger, cycleId: string, intent: GateIntent | null): NetworkLedger;  // written by update-discard's reject branch
export function closeCycleSite(ledger: NetworkLedger, cycleId: string, siteId: string, state: 'deployed' | 'discarded'): NetworkLedger;
// the mutators are pure and run inside updateNetworkLedger; an unknown cycle, site or idea, or a site entry that is not `open`, halts UPDATE_CYCLE_NOT_FOUND
```

- Affected sites. On a network whose ledger holds no update cycle `affectedSites` returns every config site, so the first build is unchanged. With an open cycle it returns that cycle's open sites. With a closed last cycle it returns `[]`.
- Entry and empty sets. A run with no target is never entered. The cadence parent enters `satellite-network-v2` only for a newly opened cycle (cadence-apply). As a guard, init halts `NO_UPDATE_TARGET` (Init, below). Before the human gate the set cannot become empty: a reject naming every open site stops the run, and a direct discard refuses while v2 for that network is before the gate (update-discard). After the gate, purchase and deploy complete through their normal completion and append their run receipts with an empty site list. "No write" covers site artifacts and peer records only, never required workflow evidence. Old completion files cannot close a new run, because every close requires records opened after `phase_entered_at` (phase-advance brief.md criterion 9).
- (D3) An idea is identified by `(cycle_id, idea_id)`. Positional ids such as `site-3-new-1` repeat every quarter (run-drip-cadence.ts:497, :505, :514, :524, :534), and the cycle id separates them.
- (D3) `applied` is the application evidence. Publication is the site entry's `deployed` state, written only by the deploy route (blueprint-route). A failed deploy leaves ideas `applied` and the site `open`, so a rerun resumes.
- The ledger is in the control root and site artifacts are in the artifact root (network-paths.ts:4-25). The cycle record lives in the ledger so a site artifact restore (update-discard) never rewrites it.

**Deployed snapshot.** (D6) Single producer. blueprint-route publishes, and plan, cadence-apply and update-discard read.

```ts
// .claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts
export interface SnapshotMeta {
  revision: string;          // sha256 of the deployed 07-build/build-record.json bytes
  dist_tree_hash: string;
  tree_hash: string;         // treeHash of the revision's tree/
  version_id: string | null; // the Worker version the deploy activated, null for a hash-identical close (blueprint-route)
  deployed_at: string;
}
export function deployedSnapshotRoot(networkId: string, siteId: string): string;  // networkControlRoot(networkId)/deployed/<site_id>
// layout under it: revisions/<revision>/tree/ (the site artifact root except 09-maintenance/ and 09-deploy/deploy_pending.json),
// revisions/<revision>/snapshot.json (SnapshotMeta), current.json { revision }
export async function currentSnapshot(networkId: string, siteId: string): Promise<{ meta: SnapshotMeta; tree_root: string } | null>;
// null when current.json is absent; halts SNAPSHOT_INVALID when the tree hash differs from meta.tree_hash
export async function publishSnapshot(networkId: string, siteId: string, siteRoot: string, meta: Omit<SnapshotMeta, 'tree_hash'>): Promise<SnapshotMeta>;
```

- Publication order. Copy into `revisions/<revision>.tmp-<pid>/`, hash `tree/` and write `snapshot.json`. Rename the temp to `revisions/<revision>`, which is a new name. When that name already exists with a valid meta, the temp is removed instead. Then replace `current.json` through a temp file and a rename, which replaces a file atomically. Only after that are other revisions removed.
- A crash at any point leaves `current.json` naming the previous or the new valid revision. A revision is immutable once renamed into place.
- Snapshot metadata lives beside `tree/`, never inside it, so a restore never copies it into a site.
- The copy skips `09-deploy/deploy_pending.json`. That file is a transient attempt record and stays in the working site until the deploy finishes (blueprint-route).

**Identity binding hash.** (both) Single producer. satellite-build re-derives it by importing this function and cites this section.

```ts
// .claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts
export function identityBindingHash(intake: EntityIntake | null, personaId: string, geography: SiteGeography, seedHex: string): string;
// sha256(canonical_json(intake) + "|" + personaId + "|" + geoKey(geography) + "|" + seedHex); intake null when entity_intake is absent
```

**Effective site domain.** (B) Single producer. init and the purchase route use it, and blueprint-route cites this section.

```ts
// .claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts
export function effectiveSiteDomain(config: SatelliteNetworkConfig, siteId: string): SiteDomainConfig;
// the site's `domain` block merged with per_site_overrides[].overrides.domain for that site (the rule per-network.md:36 states today)
```

**Init.** `init` appends a `phase_log` entry `network-init` (site_id null) whose `input_hash` is the config hash. A rerun with a matching hash exits with no write. A rerun with a different config halts with both hashes. (F) Each site's `domain` is `{ mode, name: preferred_name, status: 'planned' }` from `effectiveSiteDomain` (B). Every later reader takes `site_url` from that name. (B) On a 0.4.0 network, a site whose effective mode is `deferred` or whose effective `preferred_name` is empty halts init with `PLANNED_DOMAIN_UNBUILDABLE` naming the site, because the build needs a fixed site URL. Legacy networks keep deferred sites.
- On a 0.4.0 network whose every config site is `live` or `handed_off`, init with no open cycle halts `NO_UPDATE_TARGET`. With an open cycle it is the existing matching-hash no-op. A network with some site not yet `live` or `handed_off` and no cycle is an unfinished first build, and init is the existing no-op.
- init halts `NETWORK_BINDING_MISMATCH` when the handoff's `network_id` (the blueprint binding, phase-advance) differs from the config's `network_id`.

**Plan.** (F) One entry per run: `phase: 'network-plan'`, `site_id: null`, `status: 'completed'`, `input_hash` = sha256 of canonical JSON `{ config, pools: {path: sha256}, citations, providers }`, `output_hash` = sha256 of canonical JSON `{ site_id: { path: sha256 } }` over every written file, `deliverables` = the written paths. Outputs are written to temp files and renamed. A site halt appends one `failed` entry naming the site and exits non-zero.
- Plan writes only `affectedSites`. An affected site whose ledger state is `handed_off` halts `UPDATE_SITE_HANDED_OFF` naming it (G9, D1). Peers are neither read for writing nor rewritten.
- The input hash adds `ideas: { site_id: effectiveIdeas }` for the planned sites.
- (G2) Append-only pages. The seeded draw runs as today (generate-sitemap.ts:225-233, :474). Each `new_article` in `effectiveIdeas` is appended after the drawn pages, in cycle order, with `page_kind` from the idea, `display_title` = title, and url_path and parent from the shared route function. Link allocation and slot planning run for the drawn pages first and the appended pages after, so drawn entries do not move.
- Slug rule for an appended page:
  - An idea with `planned_slug` set is emitted with that slug at its position, whatever files exist. Its outcome is not changed. A retry before or after content assembly and a later cycle re-appending a deployed page all take this path.
  - Otherwise plan derives the slug from the title (lowercase, non-alphanumerics to `-`, pattern of sitemap.schema.json `slug`). When the slug is a drawn page, a page of the current snapshot, or another idea's `planned_slug`, plan rejects the idea `TITLE_COLLISION` through `setIdeaOutcome`. Otherwise it records the slug through `setPlannedSlug` before any file is written.
  - Rejected ideas are not in `effectiveIdeas`, so plan never emits them.
- (D7) Plan applies every `applied` dilutor outcome in `effectiveIdeas` through `applyDilutorSwaps` to the link plan and dilutors it builds in memory, before writing them. content-batch's finalize is the only other caller.

```ts
// .claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts
export interface DilutorSwap { page_slugs: string[]; replace_url: string; dilutor_url: string }
export function applyDilutorSwaps(linkPlan: LinkPlanFile, dilutors: DilutorsFile, swaps: DilutorSwap[]): { linkPlan: LinkPlanFile; dilutors: DilutorsFile };
// pure; LinkPlanFile and DilutorsFile are the allocator's parsed types of 04-content/link-plan.json and 04-content/dilutors.json;
// for each named page, replaces its dilutor entry whose url is replace_url with dilutor_url; an entry already at dilutor_url is left as is;
// a named page holding neither url halts DILUTOR_SWAP_SOURCE_MISSING naming the page
```

- (G2) Drift halt. When `currentSnapshot` returns a revision, every file plan writes is compared with its copy in the revision's `tree/`. For each page present there, its sitemap entry, schema payload, link-plan entry, dilutor entry and slot-plan entries must be unchanged, apart from swaps in `effectiveIdeas`. Any other difference halts `PLAN_DRIFT` naming the file and the page, before any file is renamed into place.

**Exclusions:**
- No network-wide mega JSON.
- No new site identity. The config's `site_id` is used.
- No change to model pins.
- No `build_contract` field. The version number is the contract.

**Dependencies:** blocked by fixture-network (pool-path module, persona and sitemap producers, fixture steps).
