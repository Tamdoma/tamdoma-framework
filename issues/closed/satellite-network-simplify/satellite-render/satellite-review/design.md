# Design: satellite-review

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

### quality-proof Q10
Q10 (2026-09-26, operator "10a"): one rendered review session per up to 10 sites; script captures home, one page per emitted kind incl. depth-2 and error pages, desktop and mobile; per-site verdicts in the status report for the human gate; failed sites get targeted repair.

### quality-proof Q11
Q11 (2026-09-26, operator "11a"): add the near-similarity metric beside the unchanged exact check; advisory, feeding the review, until tested on operator-labelled similar/different pairs with error rates reported; blocking is a later decision. Human prerequisite: operator labels ~20-30 site pairs; owner operator; not required before launch.

### quality-proof findings
- "Agreed (all): seeded structural variants in the renderer (header/nav, hero, hierarchy, columns, footer) make variety; a rendered review proves it. Both impeccable audits leave the new route with wiring (satellite-network.md:32-33,47-48,135-140,150-152); the shared skill stays for others; its applicable rules carry into the review."
- "Fact: the kept \"byte-identical check\" is audit-core.ts:642-645,1299-1302, whole-page tag-sequence hash Jaccard; one extra tag defeats a match."
- "Agreed (all): add a near-similarity metric over normalized DOM tag shingles per like page kind, chrome reported separately from main; exact check unchanged. Jaccard vs containment and shingle size are calibration choices (B D2)."

### Bug disposition (CHART.md), lines landing here
- Obsolete by static status styling: #62.
- #63: seeded renderer variants + rendered review (Q10) + advisory near-similarity metric (Q11); closes when rendered outcomes show it.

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
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API. The review runs as a subscription session.

## Excluded here
- The renderer, variant modules, build record and static server: satellite-build.
- `batch-lane.ts` create and repair: batch-lane-module. The envelope's C3 fields and unmapped-kind blocking: gate-repairs. `advance-phase`: phase-advance.
- Blueprint phase rows, removing the two impeccable audit phases and `admin-bootstrap-operator-ds` from the route, and the final STATUS after deploy: blueprint-route. The live network run and the Playwright spec: live-replay.
- Fixture network and fixture variant assignments: fixture-network. Prose: content-batch.
- The operator's labelled pairs and any blocking threshold: a later operator decision (Q11).
- (F) No `slot_variant` repair and no `verdict.json`. A module defect is a renderer change, and the envelope is the gate's only output.
- The existing `default` and `rendered-variants` routes of test-audit-design-impeccable stay unchanged. `admin-bootstrap-operator-ds` is not deleted.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth and no secret. The subscription login is the only need.
- The user-visible flows are the rendered sites and STATUS.html. Their artifacts here are the criterion 14 captures, transcript and site reviews, and the criterion 11 STATUS.html. The Playwright trace is live-replay's.
- Browser proof here is browser-core with isolated Chrome, the same path as review-variants.mjs.
- Model graders need human calibration. The human gate reads every result with its evidence, so a model result never deploys a site alone.
- The negative cases are criteria 1, 3, 7, 10 and 15.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- test-audit-satellite-network routes `rendered-review-prep` (capture and batch creation) and `rendered-review-verify` (the gate), with scripts `prepare-rendered-review.ts <network_id>` and `verify-rendered-review.ts <network_id> <gate_handoff_path>`. Routes `default` and `network-comparison` stay.
- The capture script and `.claude/skills/_shared/libraries/page-measure.mjs`, the measurement code moved out of review-variants.mjs.
- `.claude/skills/test-rendered-satellite-batch/SKILL.md`, and under test-audit-design-impeccable the subroutines `phases/rendered-satellite-review` and `repairs/rendered-satellite-repair`. The rule loader stays `impeccable-design-contract` INDEX with `binds_to_pass == 1`, so rules are carried in, not copied.
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts <network_id> <site_id>`.
- The records module below.
- The renderer branch in admin-satellite-approve resolve-gate.ts.
- The near-similarity metric, its payload fields inside satellite-build's renderer payload version, and the calibration script, in test-audit-satellite-network.
- cast-satellite-status-report: its own stylesheet, the review block and the domain name column, and removal of `operator_ds_root` (scripts/lib/state-types.ts:25, :138), preflight.ts:16-18 and the two halt codes.

**Review manifest.** Prep writes it in config site order, 10 per batch, with no `group`. Prep writes `_batch-assignments.yaml` beside it, grouping the units in config order into batches of 10, because C3 create reads supplied assignments and computes none (batch-lane-module design.md, "CLI and data contract"). Prep captures and emits one unit for each site in `affectedSites` (plan-script design.md, "Update cycle record"), which is every site on a network with no cycle. A unit whose site review file already exists carries `review_only: true`, so create emits it instead of skipping the existing output (make-batch-handoffs.sh:104-105), and a unit with no file omits it. Every prep run reviews each affected site afresh, and a review left from an earlier build never suppresses a worker. Peers are neither captured nor reviewed, and their existing captures are read-only comparison inputs.

```yaml
blueprint: satellite-network-v2
output_dir: /seo/satellite-network/<network_id>
units_per_batch: 10
units:
  - unit_id: site-3
    unit_type: site
    path: site-3/08-review/site-review.json
    spec_path: seo/satellite-network/<network_id>/site-3/08-review/capture/manifest.json
```

**Worker.** (F) G4: a batch worker in the shape of design-variant-batch. inject-context maps `unit_type` to `batch.units` and `kind` to `batch.repairs` (inject-context.ts:132-157).

```yaml
batch:
  parent: test-audit-design-impeccable
  libraries: []
  units:
    site: phases/rendered-satellite-review
  repairs:
    assignment: repairs/rendered-satellite-repair
  reads:
    create: [spec_path]
    review: [path, spec_path]   # (B) existing review, rejudged and overwritten
    repair: [path, spec_path]
```

- (B) Create and review units run the same phase subroutine, and a review unit never reuses the old result.
- `phases/rendered-satellite-review` loads the unit's capture manifest and the peers' capture manifests beside it, judges P1 and P2, and writes the site review through the records module. It never edits an assignment, page or dist.
- `repairs/rendered-satellite-repair` runs `apply-review-repair.ts`, then judges the site again as above. A repair unit's completion is the re-reviewed outcome.
- `apply-review-repair.ts` reads the repair entry's `assignment` items (B: every assignment finding for the site, merged into one slot map), writes the assignment with `source: 'review'` through satellite-build's variant-assignment module, calls `renderSites(networkId, [siteId], null)`, and recaptures the site. A failing audit exits non-zero.

**Site review and envelope.** (both) Single producer. blueprint-route and live-replay read these and cite this section.

```ts
// .claude/skills/_shared/libraries/satellite-review-records.ts
export const REVIEW_RECORD_SCHEMA_VERSION = '1.0.0';
export interface Evidence { capture_path: string; selector: string | null; note: string }
export interface P1Result { url_path: string; width: 360 | 1440; result: 'pass' | 'fail'; evidence: Evidence[] }  // a fail has one or more entries
export type ReviewRegion = 'chrome' | 'main';
export interface P2Comparison { site_id: string; capture_manifest_hash: string }
export interface P2Result { page_kind: PageKind; region: ReviewRegion; result: 'pass' | 'fail'; compared_with: P2Comparison[]; evidence: Evidence[] }
export interface PairCoverage {
  sites: [string, string];      // site ids in config order
  page_kind: PageKind;
  region: ReviewRegion;
  covered_by: string;           // the site whose fresh review holds the covering P2 result
}
export type ReviewFinding =
  | { kind: 'assignment'; slots: Partial<Record<VariantSlot, string>>; failure: string }  // P2, proposed module ids
  | { kind: 'module_defect'; slot: VariantSlot; module: string; url_path: string; failure: string }
  | { kind: 'page_content'; url_path: string; failure: string };
export interface SiteReview {
  _schema_version: typeof REVIEW_RECORD_SCHEMA_VERSION;
  site_id: string;
  build_record_hash: string;       // sha256 of 07-build/build-record.json bytes
  dist_tree_hash: string;
  capture_manifest_hash: string;
  review_session_id: string;
  p1: P1Result[];
  p2: P2Result[];
  result: 'pass' | 'fail';
  findings: ReviewFinding[];
}
export interface ReviewResult {
  site_id: string;
  result: 'pass' | 'fail';
  evidence_path: string;           // the site review
  build_record_hash: string;
  dist_tree_hash: string;
  capture_manifest_hash: string;
}
export interface RenderedReviewEnvelope {  // <network_root>/08-review/repairs.json
  blueprint: 'satellite-network-v2';
  output_dir: string;
  units_per_batch: 10;
  gate_handoff_id: string;
  repairs: { unit_id: string; path: string; kind: 'assignment'; items: Extract<ReviewFinding, { kind: 'assignment' }>[]; spec_path: string }[];  // (B) one entry per site
  review_results: ReviewResult[];   // one entry per site, peers included
  p2_coverage: PairCoverage[];      // top-level, one entry per covered pair, kind and region
}
export type ReviewFreshness = 'fresh' | 'missing' | 'stale' | 'failed';
export function siteReviewPath(siteRoot: string): string;  // <siteRoot>/08-review/site-review.json
export async function writeSiteReview(siteRoot: string, review: SiteReview): Promise<void>;
export async function parseSiteReview(siteRoot: string): Promise<SiteReview>;              // typed halt SITE_REVIEW_INVALID, including an unknown kind
export async function parseReviewEnvelope(networkRoot: string): Promise<RenderedReviewEnvelope>;
export async function reviewFreshness(siteRoot: string, result: ReviewResult | null): Promise<ReviewFreshness>;  // against the current record, dist and capture
```

- `VariantSlot` is satellite-build's (design.md, "Variant assignment"). `PageKind` is fixture-network's vocabulary.
- The C3 fields keep gate-repairs' meaning. `review_results` is one added top-level key.
- (B) Extension rule: the C3 envelope boundary validates only its required fields and passes domain-owned top-level keys through unchanged, and C2 phase-advance reads through that same boundary (gate-repairs design.md, "Envelope boundary"). `parseReviewEnvelope` in this leaf is the only validator of `review_results`. C3 carries no satellite parser.
- `parseReviewEnvelope` validates `p2_coverage` with `review_results`. It stays the only validator of both keys, and the C3 boundary passes both through unchanged.

**Gate.** `verify-rendered-review.ts`:
1. Reruns `run-network-comparison.ts` over current dists. A failure blocks.
2. Parses every site review and checks it against the current record, dist and capture hashes.
   - (D4) Pair coverage. Take every pair of sites sharing a page kind, for each region. The pair is covered when a fresh review of either site holds a P2 result for that kind and region whose `compared_with` names the other site at its current capture manifest hash, and the reviewed site's own capture is current.
   - An affected site's P2 compares against every peer sharing the kind, so a changed site's review covers every pair it belongs to. Pairs between unchanged peers stay covered by their earlier reviews.
   - An uncovered pair halts `P2_COVERAGE_MISSING` naming both sites, the kind and the region, with no file.
   - A peer whose own review is not `fresh` halts `PEER_REVIEW_STALE` naming it, because the loop does not review peers.
3. Writes the envelope atomically: (B) one repair entry per site with any `assignment` finding, whose `items` holds all of that site's assignment findings and whose merged slot map proposes one module per slot. Two findings proposing different module ids for the same slot halt `ASSIGNMENT_CONFLICT` naming the site and slot, with no file. One `review_results` entry per site. `p2_coverage` holds one entry per covered pair. `repairs: []` only when every site is fresh and passing. A `module_defect` halts `RENDERED_MODULE_DEFECT`. A `page_content` finding, a stale review with no repair and any HALT write no file.
4. Renders the pre-gate STATUS.html through `runPerNetwork`, which reads the envelope's `review_results` and each site's ledger domain name.

The gate phase closes through phase-advance's `repairs_with` branch with its gate handoff. The review phase closes through its `parallelizable` branch with the review manifest. Prep closes from completion.

**Metric.** The per-site payload adds normalized tag shingles per page, with page kind and region (chrome = header, nav and footer, main = the rest). The network comparison writes advisory results in their own list, outside the pass/fail pairwise set. The calibration script lives beside the metric.

**Dependencies:** blocked by satellite-build (renderer entry, variant assignment, build record, static server), gate-repairs (envelope, repair command, unmapped-kind block) and (B) phase-advance (the gate close tested in brief criterion 8). batch-lane-module comes in through gate-repairs. plan-script, design-tokens and fixture-network come in through satellite-build.
