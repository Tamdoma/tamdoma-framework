/**
 * satellite-review spine test (all-kind-design-review, plan D11)
 *
 * Owns the rendered-review spine: the chain that proves the review gate is
 * not a soft check. Per committed rendered-review case, one test runs four
 * stages inside a seeded temp repo root (CLAUDE_PROJECT_DIR +
 * TAMDOMA_TEST_SPEC_ROOT pinned, restored after):
 *
 *   | Stage | Runs as |
 *   |---|---|
 *   | 1. Prep emit: real prepareRenderedReview under the capture stub — captures site-1, binds site_package_hash on packaged sites, writes variety-spec.json and emits every affected site plus the network-variety unit through real batch-lane fit/create | real |
 *   | 2. Capture: the case's committed capture files seed verbatim; site-1's recapture is the deterministic stub | stub/replay |
 *   | 3. Judged reviews: the case's recorded site-review.json files replay rebound to current hashes; variety-findings.json synthesized from the emitted spec's kind/state lattice | replay |
 *   | 4. network-review-verify: real rerunComparison payloads, real verifyRenderedReview | real |
 *
 * Stage 4 proves the landed contract twice per case: the all-distinct pass
 * (empty repairs, p2_coverage synthesized from judged pairs, package
 * acceptance written), and the design-request merge (a same_design pair on
 * the packaged reviewed site lands an operator-produced 'design' entry plus
 * the site's design-review-request.json), then site_package_hash drift
 * halts SITE_REVIEW_STALE.
 *
 * Run: bun test --timeout=60000 ./.claude/hooks/tests/satellite-review-spine.test.ts
 */

import { afterAll, describe, expect, test } from 'bun:test';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot, resetWorkspaceCache } from '../infrastructure/paths';
import { hashCanonicalContent } from '../infrastructure/hash-canonical';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import {
  parseSiteReviewValue,
  writeSiteReview,
  writeVarietyFindings,
  type PairCoverage,
  type SiteReview,
  type VarietyPair,
} from '../../skills/_shared/libraries/satellite-review-records';
import type { CaptureState } from '../../skills/_shared/libraries/satellite-site-capture';
import { SITE_PACKAGE_DIR, sitePackageHash } from '../../skills/_shared/libraries/site-design';
import { loadRenderedReviewCase, seedRenderedReviewCase, type RenderedReviewCase } from '../../workflow/scripts/lib/rendered-review-case';
import { currentBuildInputHashesSync } from '../../skills/_shared/libraries/build-record';
import { prepareRenderedReview } from '../../skills/test-audit-satellite-network/scripts/prepare-rendered-review';
import { verifyRenderedReview } from '../../skills/test-audit-satellite-network/scripts/verify-rendered-review';
import { buildPayload } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { readSatelliteConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkArtifactRoot, networkControlRoot, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import type { PageKind } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const KIND_ROOT = path.resolve(import.meta.dir, 'fixtures', 'unit-outcome', 'rendered-review');
const FROZEN = '2026-09-30T00:00:00.000Z';
// The real worktree the seeded root links: batch-lane spawns repo-relative
// scripts and reads .claude skills + node_modules through these symlinks
// (run-fixture-network's seedRun pattern).
const REPO_CLAUDE = path.resolve(import.meta.dir, '..', '..');
const REPO_ROOT = path.dirname(REPO_CLAUDE);
// The packaged-site seam: the committed chain fixture's site-1 package,
// planted byte-for-byte on the reviewed site so verify's designed-site legs
// (request merge, acceptance, package-drift staleness) have a real package.
const PLANTED_PACKAGE = path.join(
  REPO_CLAUDE,
  'workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1',
);

const sha256Hex = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');
const sha256File = (absPath: string): string =>
  fs.existsSync(absPath) ? sha256Hex(fs.readFileSync(absPath)) : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const loadJson = (filePath: string): Record<string, unknown> =>
  JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
const writeJson = (filePath: string, value: Record<string, unknown>): void =>
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n');

const copyTree = (src: string, dest: string): void => {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
};

// Every committed case dir (recording not required: the seed must exist
// before its recording lands, and this file then fails naming it).
const caseDirs = (): string[] =>
  fs.readdirSync(KIND_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(KIND_ROOT, entry.name, 'case')))
    .map((entry) => path.join(KIND_ROOT, entry.name, 'case'))
    .sort();

interface SpecCase {
  dir: string;
  kase: RenderedReviewCase;
  recordingReview: string;
}
// The spine applies to cases whose whole site set can feed the real
// payload/held-set legs: every config site carries a build record, dist and
// favicon record, plus peers to judge against. The stub case lacks them
// (u7-judge has no favicon record, an off-schema network id) and stays
// covered by unit-outcome-spine's replay of its recording.
const specCases: SpecCase[] = caseDirs()
  .map((dir) => ({ dir, kase: loadRenderedReviewCase(dir) }))
  .filter(({ dir, kase }) =>
    kase.peers.length > 0
    && [kase.reviewed, ...kase.peers].every((siteId) =>
      fs.existsSync(path.join(dir, 'sites', siteId, '07-build', 'build-record.json'))
      && fs.existsSync(path.join(dir, 'sites', siteId, '07-build', 'dist'))
      && fs.existsSync(path.join(dir, 'sites', siteId, '07-build', 'favicon-assignment.json'))))
  .map(({ dir, kase }) => ({
    dir,
    kase,
    recordingReview: path.join(path.dirname(dir), 'recording', 'files'),
  }));

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
});

// Pins repo-root resolution at the seeded temp root and restores env +
// caches afterward (unit-outcome-spine pattern).
const withPinnedRoot = async <T>(root: string, fn: () => Promise<T>): Promise<T> => {
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  const prevStub = process.env.SATELLITE_REVIEW_CAPTURE_STUB;
  const prevLh = process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  const prevExif = process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
  process.env.CLAUDE_PROJECT_DIR = root;
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = '12.4.0';
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
  const restoreSpec = setTestSpecRoot(path.join(root, '.spec'));
  resetRepoRootCache();
  resetWorkspaceCache();
  try {
    return await fn();
  } finally {
    restoreSpec();
    if (prevProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    if (prevSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    if (prevStub === undefined) delete process.env.SATELLITE_REVIEW_CAPTURE_STUB;
    else process.env.SATELLITE_REVIEW_CAPTURE_STUB = prevStub;
    if (prevLh === undefined) delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
    else process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = prevLh;
    if (prevExif === undefined) delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
    else process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = prevExif;
    resetRepoRootCache();
    resetWorkspaceCache();
  }
};

// The ledger mirrors the seeder's config rows one-to-one; update_cycles
// opens the reviewed site so prep and verify treat it as affected
// (run-fixtures shape: readNetworkLedger does no schema pass). config_hash
// records the case's plan-time seed hash: build-review-cases derived every
// committed schema _identity_binding_hash from
// sha256(stableJsonForHash(config)) over the committed network-config.json,
// so the synthetic ledger must carry that hash or the audit's ledger-seeded
// re-derivation halts IDENTITY_BINDING_MISMATCH.
const writeLedger = async (kase: RenderedReviewCase, affected: string[]): Promise<void> => {
  const config = await readSatelliteConfig(kase.network_id);
  const planConfigHash = hashCanonicalContent(fs.readFileSync(path.join(kase.dir, 'network-config.json')), '.json');
  const now = FROZEN;
  const ledger = {
    _schema_version: '0.4.0',
    network_id: kase.network_id,
    config_hash: planConfigHash,
    current_state: 'audited',
    created_at: now,
    updated_at: now,
    sites: config.sites.map((site, index) => ({
      site_id: site.site_id,
      site_type: site.site_type,
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + kase.network_id + '/' + site.site_id,
      domain: { mode: 'new', name: site.domain?.preferred_name ?? site.site_id + '-' + index + '.spine.test', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: now,
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: affected.length === 0 ? [] : [{
      cycle_id: 'spine-1',
      opened_at: now,
      sites: affected.map((siteId) => ({
        site_id: siteId,
        suggestions_sha256: '0'.repeat(64),
        baseline_revision: '1'.repeat(64),
        baseline_dist_tree_hash: '2'.repeat(64),
        ideas: [],
        state: 'open',
      })),
      gate_intent: null,
    }],
  };
  const ledgerPath = path.join(networkControlRoot(kase.network_id), 'ledger.json');
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
};

// Gate-handoff record in the shape verify consumes: handoffPath under the
// control root, inputs.network_id bound and no outputs.report_dir.
const gateHandoff = (networkId: string): string => {
  const handoffPath = path.join(networkControlRoot(networkId), '08-review-gate.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    id: 'gate-spine',
    mode: 'blueprint',
    skill: 'test-audit-satellite-network',
    blueprint: 'satellite-network-v2',
    phase: 'network-review-verify',
    objective: 'verify the rendered review',
    inputs: { network_id: networkId },
    outputs: {
      log_path: '/.spec/orchestrator/handoffs/gate-spine.log.md',
    },
  }));
  return handoffPath;
};

interface FaviconRecord { mark_id: string; png_href: string }
const payloadFavicon = async (siteRoot: string): Promise<Record<string, unknown>> => {
  const record = loadJson(path.join(siteRoot, '07-build', 'favicon-assignment.json')) as unknown as FaviconRecord;
  const png = fs.readFileSync(path.join(siteRoot, '07-build', 'dist', record.png_href.slice(1)));
  return { mark_id: record.mark_id, linked_href: record.png_href, linked_sha256: crypto.createHash('sha256').update(png).digest('hex') };
};

// verify's rerunComparison reads a schema-3.2.0 payload per held site: build
// each one real and hang the favicon triple off it like the fixture seam.
const writePayloads = async (kase: RenderedReviewCase): Promise<void> => {
  const config = await readSatelliteConfig(kase.network_id);
  for (const site of config.sites) {
    const siteRoot = siteArtifactRoot(kase.network_id, site.site_id);
    const payload = await buildPayload(siteRoot, site.site_id, sha256Hex('spine|' + kase.network_id + '|' + site.site_id));
    const out = path.join(siteRoot, '08-audit', 'per-site-comparison-payload.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify({ ...(payload as object), favicon: await payloadFavicon(siteRoot) }, null, 2));
  }
};

const haltMessage = async (fn: () => Promise<unknown>): Promise<string> => {
  try {
    await fn();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('expected a halt');
};

interface CaptureManifestShape {
  site_package_hash?: string;
  pages?: Array<{
    url_path: string;
    captures?: Array<{ width: number; state: string }>;
  }>;
}

// The p2_coverage rows verify must synthesize from one planted lattice:
// region main per judged default pair, region chrome when the pair also
// judged desktop-chrome.
const expectedCoverage = (pairs: VarietyPair[]): PairCoverage[] => {
  const coverage: PairCoverage[] = [];
  const seen = new Set<string>();
  for (const pair of pairs) {
    const pairKey = [...pair.sites].sort().join('\0');
    const chromeRow = pairs.find(
      (other) => other.state === 'desktop-chrome' && [...other.sites].sort().join('\0') === pairKey,
    );
    if (pair.state !== 'default' || seen.has(pairKey + '\0' + pair.page_kind)) continue;
    seen.add(pairKey + '\0' + pair.page_kind);
    coverage.push({
      sites: [pair.sites[0], pair.sites[1]],
      page_kind: pair.page_kind,
      region: 'main',
      covered_by: pair.sites[0],
    });
    if (chromeRow !== undefined) {
      coverage.push({
        sites: [pair.sites[0], pair.sites[1]],
        page_kind: pair.page_kind,
        region: 'chrome',
        covered_by: chromeRow.sites[0],
      });
    }
  }
  return coverage;
};

test('spine-capable rendered-review cases exist', () => {
  expect(specCases.map((spec) => spec.kase.name), 'no case dir with peers plus full 07-build under ' + KIND_ROOT).not.toEqual([]);
});

for (const spec of specCases) {
  describe('satellite-review spine: ' + spec.kase.name, () => {
    const kase = spec.kase;
    const allSiteIds = [kase.reviewed, ...kase.peers];

    const seeded = (): string => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-review-spine-'));
      roots.push(root);
      // batch-lane + the real repo files resolve under the pinned root via
      // these links (fixture-network seedRun shape).
      fs.symlinkSync(REPO_CLAUDE, path.join(root, '.claude'), 'dir');
      fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(root, 'node_modules'), 'dir');
      return root;
    };

    // Stages 1-3 shared setup: seed, plant the reviewed site's design
    // package, ledger, real prep emit under the capture stub, payloads, then
    // replay every site's recorded review + the synthesized variety findings.
    // Returns the planted pair rows so each test can flip same_design.
    const staged = async (): Promise<{ root: string; networkRoot: string; reviewedRoot: string; pairs: VarietyPair[] }> => {
      const root = seeded();
      let networkRoot = '';
      let reviewedRoot = '';
      let pairs: VarietyPair[] = [];
      await withPinnedRoot(root, async () => {
        seedRenderedReviewCase(root, kase);
        networkRoot = networkArtifactRoot(kase.network_id);
        reviewedRoot = siteArtifactRoot(kase.network_id, kase.reviewed);

        // The reviewed site is the designed member: the committed package
        // lands before prep so capture binds its hash (all-kind-design-review
        // D8 shape — the package is bytes, not a render input here).
        copyTree(PLANTED_PACKAGE, path.join(reviewedRoot, SITE_PACKAGE_DIR));
        // build-freshness: the planted package is not a render input; the
        // record re-pins over the planted tree like a rebuild would so the
        // package-transition keys (variant_assignment, chrome_plan, design)
        // stay fresh for prep.
        const plantedRecord = loadJson(path.join(reviewedRoot, '07-build', 'build-record.json')) as Record<string, unknown>;
        plantedRecord.input_hashes = currentBuildInputHashesSync(reviewedRoot);
        writeJson(path.join(reviewedRoot, '07-build', 'build-record.json'), plantedRecord);

        // renderSites is gone from the review path; the ledger seeds the
        // affected set and config_hash like the recorded network.
        await writeLedger(kase, [kase.reviewed]);

        // Stage 1+2 real/stub: prep captures the affected site through the
        // deterministic stub, reuses the seeded peer captures, writes
        // variety-spec.json and emits both unit kinds through real
        // batch-lane fit/create.
        process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
        const prep = await prepareRenderedReview(kase.network_id);
        expect(prep.units, 'prep emits the reviewed site plus network-variety').toBe(2);
        expect(prep.handoffs.length).toBeGreaterThan(0);

        const requestRecord = loadJson(path.join(networkRoot, '08-review', 'request.json')) as { request_id: string };
        expect(requestRecord.request_id.length).toBeGreaterThan(0);
        const emitted = fs.readFileSync(path.join(networkRoot, '08-review', 'review-manifest.yaml'), 'utf8');
        expect(emitted).toContain('unit_id: network-variety');
        expect(emitted).toContain('unit_id: ' + kase.reviewed);

        // The emitted spec is the judged lattice's source of truth; its
        // capture manifest binds the planted package hash.
        const specPath = path.join(networkRoot, '08-review', 'variety-spec.json');
        const varietySpec = loadJson(specPath) as { sites: Array<{ site_id: string; capture_manifest_path: string; page_kinds: string[] }> };
        expect(varietySpec.sites.map((site) => site.site_id)).toEqual(allSiteIds);
        const reviewedManifest = loadJson(path.join(reviewedRoot, '08-review', 'capture', 'manifest.json')) as CaptureManifestShape;
        expect(reviewedManifest.site_package_hash, 'capture binds the planted package').toBe(await sitePackageHash(reviewedRoot));

        // Stage 4 input: the real payloads rerunComparison re-reads.
        await writePayloads(kase);

        // Stage 3 replay: each site's recorded review is rebound to the
        // hashes now on disk; a captured tuple the recording predates gains
        // a passing P1 entry (chain replay shape).
        const capturedTuples = (siteRoot: string): Set<string> =>
          new Set(
            (loadJson(path.join(siteRoot, '08-review', 'capture', 'manifest.json')) as CaptureManifestShape)
              .pages?.flatMap((page) => (page.captures ?? []).map((capture) => page.url_path + '|' + capture.width + '|' + capture.state)) ?? [],
          );
        for (const siteId of allSiteIds) {
          const siteRoot = siteArtifactRoot(kase.network_id, siteId);
          const recordedPath = path.join(spec.recordingReview, 'seo/satellite-network', kase.network_id, siteId, '08-review', 'site-review.json');
          const reviewPath = path.join(siteRoot, '08-review', 'site-review.json');
          const sourcePath = fs.existsSync(recordedPath) ? recordedPath : reviewPath;
          if (!fs.existsSync(sourcePath)) {
            throw new Error(kase.name + ': no recorded review for ' + siteId);
          }
          const review: SiteReview = parseSiteReviewValue(JSON.parse(fs.readFileSync(sourcePath, 'utf8')));
          review.build_record_hash = sha256File(path.join(siteRoot, '07-build', 'build-record.json'));
          review.dist_tree_hash = (loadJson(path.join(siteRoot, '08-review', 'capture', 'manifest.json')) as { dist_tree_hash: string }).dist_tree_hash;
          review.capture_manifest_hash = sha256File(path.join(siteRoot, '08-review', 'capture', 'manifest.json'));
          const judged = new Set(review.p1.map((entry) => entry.url_path + '|' + entry.width + '|' + entry.state));
          for (const tuple of [...capturedTuples(siteRoot)].filter((entry) => !judged.has(entry))) {
            const [urlPath, width, state] = tuple.split('|');
            review.p1.push({
              url_path: urlPath,
              width: Number.parseInt(width, 10) as 360 | 390 | 1024 | 1440,
              state: state as CaptureState,
              result: 'pass',
              evidence: [],
            });
          }
          await writeSiteReview(siteRoot, review);
        }

        // Replayed variety review: one entry per unordered pair per shared
        // page kind at state default plus both chrome states — the landed
        // kind/state pair shape, hashed to the capture set prep wrote.
        const kindsBySite = new Map(varietySpec.sites.map((site) => [site.site_id, new Set(site.page_kinds)]));
        const reason = (aspect: string): string => aspect + ' differs between the two sites';
        pairs = allSiteIds.flatMap((left, index) =>
          allSiteIds.slice(index + 1).flatMap((right) => {
            const shared = [...(kindsBySite.get(left) ?? [])].filter((kind) => kindsBySite.get(right)?.has(kind)) as PageKind[];
            const reasons = {
              composition: reason('composition'),
              type: reason('type'),
              colour: reason('colour'),
              imagery: reason('imagery'),
            };
            return [
              ...shared.map((kind): VarietyPair => ({
                sites: [left, right],
                state: 'default',
                page_kind: kind,
                same_design: false,
                reasons,
              })),
              { sites: [left, right] as [string, string], state: 'desktop-chrome' as const, same_design: false, reasons },
              { sites: [left, right] as [string, string], state: 'phone-menu-open' as const, same_design: false, reasons },
            ];
          }));
      });
      return { root, networkRoot, reviewedRoot, pairs };
    };

    const writeFindings = async (networkRoot: string, pairs: VarietyPair[]): Promise<void> => {
      const manifestHash = (siteId: string): string =>
        sha256File(path.join(siteArtifactRoot(kase.network_id, siteId), '08-review', 'capture', 'manifest.json'));
      await writeVarietyFindings(networkRoot, {
        _schema_version: '1.1.0',
        review_session_id: 'spine/network-variety',
        sites: allSiteIds,
        capture_manifest_hashes: Object.fromEntries(allSiteIds.map((siteId) => [siteId, manifestHash(siteId)])),
        pairs,
        homepage_photos: {
          sites: allSiteIds.map((site) => ({ site, photos: [] })),
          call: 'not_converged',
          reason: 'spine fixture: no two home pages show the same photo subject',
          groups: [],
        },
      });
    };

    const envelopePath = (networkRoot: string): string => path.join(networkRoot, '08-review', 'repairs.json');

    test('stage 4: verify passes the distinct case with an empty envelope and synthesized coverage', async () => {
      const { root, networkRoot, reviewedRoot, pairs } = await staged();
      await withPinnedRoot(root, async () => {
        await writeFindings(networkRoot, pairs);
        const envelope = await verifyRenderedReview(gateHandoff(kase.network_id));
        expect(envelope.repairs).toEqual([]);
        expect(envelope.review_results.length).toBe(allSiteIds.length);
        // p2_coverage is synthesized from the judged lattice, not recorded:
        // one main + one chrome row per shared kind per unordered pair.
        const fileEnvelope = loadJson(envelopePath(networkRoot)) as { p2_coverage: PairCoverage[] };
        const sortRows = (rows: PairCoverage[]): PairCoverage[] =>
          [...rows].sort((a, b) => JSON.stringify([a.sites, a.page_kind, a.region]).localeCompare(JSON.stringify([b.sites, b.page_kind, b.region])));
        expect(sortRows(fileEnvelope.p2_coverage)).toEqual(sortRows(expectedCoverage(pairs)));
        // Acceptance lands on the designed reviewed site: the manifest gains
        // the review record binding on a pass.
        const manifest = loadJson(path.join(reviewedRoot, SITE_PACKAGE_DIR, 'manifest.json')) as { acceptance?: { design_hash?: string; review_record?: string } };
        expect(manifest.acceptance?.review_record).toBe('08-review/repairs.json');
        expect(fs.existsSync(path.join(networkRoot, '00-network', 'homepage-design-blocked.json'))).toBe(false);
      });
    });

    test('stage 4: a same-look pair lands the operator design entry and package drift halts stale', async () => {
      const { root, networkRoot, reviewedRoot, pairs } = await staged();
      await withPinnedRoot(root, async () => {
        const peer = kase.peers[0];
        // The judged fail lives in the kind/state lattice: the reviewed
        // site's default-state rows against its first peer judge same
        // design; the merge routes to the designed member.
        const judged = pairs.map((pair) =>
          pair.sites.includes(kase.reviewed) && pair.sites.includes(peer) && pair.state === 'default'
            ? { ...pair, same_design: true }
            : pair);
        await writeFindings(networkRoot, judged);
        const envelope = await verifyRenderedReview(gateHandoff(kase.network_id));
        const design = envelope.repairs.filter((repair) => repair.kind === 'design');
        expect(design.length).toBe(1);
        const entry = design[0];
        expect(entry.unit_id).toBe(kase.reviewed);
        expect(entry.producer).toBe('operator');
        expect(entry.judgment).toBe('design-repair');
        expect(entry.items[0]?.pairs).toContainEqual([kase.reviewed, peer]);
        // The request merge wrote the site's design-review-request.json.
        const request = loadJson(path.join(reviewedRoot, '05-design-system', 'design-review-request.json')) as { source: string; pairs: [string, string][]; reasons: string[] };
        expect(request.source).toBe('network-variety');
        expect(request.pairs).toContainEqual([kase.reviewed, peer]);
        expect(request.reasons.length).toBeGreaterThan(0);
        // Named by a same-look pair, the designed site keeps no acceptance.
        const manifest = loadJson(path.join(reviewedRoot, SITE_PACKAGE_DIR, 'manifest.json')) as { acceptance?: unknown };
        expect(manifest.acceptance ?? null).toBeNull();

        // Package drift: the capture was bound to the package's hash, so
        // editing package bytes makes the judged evidence untrusted —
        // reviewFreshness reads stale and verify halts SITE_REVIEW_STALE
        // before any envelope.
        fs.appendFileSync(path.join(reviewedRoot, SITE_PACKAGE_DIR, 'site.css'), '\n/* drift */\n');
        // build-freshness: the drift is against the review's captured package
        // hash, so the record re-pins over drifted bytes like a rebuild would;
        // SITE_REVIEW_STALE still sees review-vs-package mismatch. The payload
        // and review's build_record_hash re-pin with it (payload reuses the
        // staged audit_run_id; review keeps its judged lattice).
        const driftedRecord = loadJson(path.join(reviewedRoot, '07-build', 'build-record.json')) as Record<string, unknown>;
        driftedRecord.input_hashes = currentBuildInputHashesSync(reviewedRoot);
        writeJson(path.join(reviewedRoot, '07-build', 'build-record.json'), driftedRecord);
        const payloadPath = path.join(reviewedRoot, '08-audit', 'per-site-comparison-payload.json');
        const payload = loadJson(payloadPath) as { site_id: string; audit_run_id: string };
        const rebuilt = await buildPayload(reviewedRoot, payload.site_id, payload.audit_run_id);
        writeJson(payloadPath, { ...payload, source_artifact_hashes: rebuilt.source_artifact_hashes });
        const reviewPath = path.join(reviewedRoot, '08-review', 'site-review.json');
        const review = loadJson(reviewPath) as Record<string, unknown>;
        review.build_record_hash = sha256File(path.join(reviewedRoot, '07-build', 'build-record.json'));
        writeJson(reviewPath, review);
        const message = await haltMessage(() => verifyRenderedReview(gateHandoff(kase.network_id)));
        for (const detail of ['SITE_REVIEW_STALE', kase.reviewed]) {
          expect(message).toContain(detail);
        }
      });
    });
  });
}
