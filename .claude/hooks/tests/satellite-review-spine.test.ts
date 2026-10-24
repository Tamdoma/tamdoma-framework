/**
 * satellite-review spine test (review-profile-teeth)
 *
 * Owns the profile stage of the rendered-review spine from
 * design.md "Chart spine": the chain that proves the review gate is not a
 * soft check. Per committed rendered-review case, one test runs four stages
 * inside a seeded temp repo root (CLAUDE_PROJECT_DIR + TAMDOMA_TEST_SPEC_ROOT
 * pinned, restored after):
 *
 *   | Stage | Runs as |
 *   |---|---|
 *   | 1. Assignment spreader + render: real ensureNetworkAssignments over all sites (byte-identical variant records), real renderSites on the reviewed site (byte-identical dist) | real |
 *   | 2. Capture: the case's committed capture files seed verbatim | replay |
 *   | 3. Judged review: the case's recorded site-review.json is the reviewed site's review | replay |
 *   | 4. network-review-verify: real rerunComparison payloads, real verifyRenderedReview; profile-bound and measured-defect halts run real on any fail case present | real |
 *
 * Every profiled case gets two stage-4 proofs: the recorded review's
 * verify (empty envelope for the committed pass cases), and a
 * deterministic judged-fail review planted over the staged copy — one
 * assignment repair carrying the profile tuple, the real spreader redraw
 * landing an unheld profile through applyReviewRepair, the second judged
 * fail in the same cycle halting REVIEW_PROFILE_BOUND keeping the failed
 * review, a corrupted design_profile halting RENDERED_PROFILE_DEFECT, and
 * a fresh pass review verifying empty afterward.
 *
 * Run: bun test --timeout=30000 .claude/hooks/tests/satellite-review-spine.test.ts
 */

import { afterAll, describe, expect, test } from 'bun:test';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot, resetWorkspaceCache } from '../infrastructure/paths';
import { hashCanonicalContent } from '../infrastructure/hash-canonical';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { treeHash } from '../../skills/_shared/libraries/tree-hash';
import { parseSiteReview } from '../../skills/_shared/libraries/satellite-review-records';
import { loadRenderedReviewCase, seedRenderedReviewCase, type RenderedReviewCase } from '../../workflow/scripts/lib/rendered-review-case';
import { verifyRenderedReview } from '../../skills/test-audit-satellite-network/scripts/verify-rendered-review';
import { ensureDilutorLivenessStub } from '../../skills/test-audit-satellite-network/test/dilutor-liveness-stub';
import { sampledPageFiles } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { applyReviewRepair } from '../../skills/dev-render-satellite/scripts/apply-review-repair';
import { renderSites } from '../../skills/dev-render-satellite/scripts/render-sites';
import { ensureNetworkAssignments, occupiedProfilesForSite } from '../../skills/dev-render-satellite/scripts/variant-assignment';
import { buildPayload } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { captureSite } from '../../skills/_shared/libraries/satellite-site-capture';
import { readSatelliteConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { networkArtifactRoot, networkControlRoot, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';

const KIND_ROOT = path.resolve(import.meta.dir, 'fixtures', 'unit-outcome', 'rendered-review');
const FROZEN = '2026-09-30T00:00:00.000Z';

// The real per-site audit runs inside renderSites; its external probes are
// staged the same way run-fixtures stages them: tool versions come from envs
// and dilutor liveness from the loopback fetch stub (no live binaries).
ensureDilutorLivenessStub();

const sha256Hex = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');
const sha256File = (absPath: string): string =>
  fs.existsSync(absPath) ? sha256Hex(fs.readFileSync(absPath)) : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const loadJson = (filePath: string): Record<string, unknown> =>
  JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;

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
// The profile stage applies to cases whose reviewed site carries a real
// variant-assignment and render inputs. The stub case has neither (u7 ids,
// no assignment file) and stays covered by unit-outcome-spine's replay of
// its recording.
const specCases: SpecCase[] = caseDirs()
  .map((dir) => ({ dir, kase: loadRenderedReviewCase(dir) }))
  .filter(({ dir, kase }) =>
    fs.existsSync(path.join(dir, 'sites', kase.reviewed, '07-build', 'variant-assignment.json')))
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
// opens the reviewed site so verify treats it as affected (run-fixtures
// shape: readNetworkLedger does no schema pass). config_hash records the
// case's plan-time seed hash: build-review-cases derived every committed
// schema _identity_binding_hash from sha256(stableJsonForHash(config)) over
// the committed network-config.json, so the synthetic ledger must carry that
// hash or the audit's ledger-seeded re-derivation halts
// IDENTITY_BINDING_MISMATCH.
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
      domain: { mode: 'new', name: site.site_id + '-' + index + '.spine.test', status: 'planned' },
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
// control root, outputs.report_dir at the network's 08-review dir.
const gateHandoff = (networkId: string): string => {
  const handoffPath = path.join(networkControlRoot(networkId), '08-review-gate.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    id: 'gate-spine',
    mode: 'blueprint',
    skill: 'test-rendered-satellite-batch',
    blueprint: 'satellite-network-v2',
    phase: 'network-review-verify',
    objective: 'verify the rendered review',
    inputs: {},
    outputs: {
      log_path: '/.spec/orchestrator/handoffs/gate-spine.log.md',
      report_dir: '/seo/satellite-network/' + networkId + '/08-review',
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

interface Bound { rounds: Array<{ cycle_key: string | null; peer: string; page_kind: string; region: string }> }
const boundPath = (siteRoot: string): string => path.join(siteRoot, '08-review', 'judged-repairs.json');

const haltMessage = async (fn: () => Promise<unknown>): Promise<string> => {
  try {
    await fn();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('expected a halt');
};

test('profiled rendered-review cases exist for the spine', () => {
  expect(specCases.map((spec) => spec.kase.name), 'no case dir with sites/<reviewed>/07-build/variant-assignment.json under ' + KIND_ROOT).not.toEqual([]);
});

for (const spec of specCases) {
  describe('satellite-review spine: ' + spec.kase.name, () => {
    const kase = spec.kase;
    const allSiteIds = [kase.reviewed, ...kase.peers];
    const failCase = kase.expected.result === 'fail';

    const seeded = async (): Promise<string> => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-review-spine-'));
      roots.push(root);
      return root;
    };

    const assignmentVersion = (siteRoot: string): string =>
      (loadJson(path.join(siteRoot, '07-build', 'variant-assignment.json')) as { renderer_version: string }).renderer_version;

    // Stages 1-3 shared setup: seed, render the reviewed site real, plant the
    // recorded review, ledger and payloads, then stage 4 verify. Paths are
    // captured inside the pinned window and returned for the caller's own
    // pinned block.
    const staged = async (): Promise<{ root: string; networkRoot: string; reviewedRoot: string }> => {
      const root = await seeded();
      let networkRoot = '';
      let reviewedRoot = '';
      await withPinnedRoot(root, async () => {
        seedRenderedReviewCase(root, kase);
        networkRoot = networkArtifactRoot(kase.network_id);
        reviewedRoot = siteArtifactRoot(kase.network_id, kase.reviewed);
        const config = await readSatelliteConfig(kase.network_id);
        const siteRootFor = (siteId: string): string => siteArtifactRoot(kase.network_id, siteId);

        // renderSites reads and appends to the ledger, so it lands first.
        await writeLedger(kase, [kase.reviewed]);

        // Stage 1 real: the spreader sees committed records and no-ops.
        const recordsBefore = new Map(allSiteIds.map((siteId) => [
          siteId,
          sha256File(path.join(siteRootFor(siteId), '07-build', 'variant-assignment.json')),
        ]));
        await ensureNetworkAssignments({
          networkId: kase.network_id,
          configSiteIds: config.sites.map((site) => site.site_id).sort(),
          siteRootFor,
          targets: allSiteIds.map((siteId) => ({
            siteId,
            siteRoot: siteRootFor(siteId),
            rendererVersion: assignmentVersion(siteRootFor(siteId)),
          })),
        });
        for (const [siteId, hash] of recordsBefore) {
          expect(sha256File(path.join(siteRootFor(siteId), '07-build', 'variant-assignment.json')), siteId + ' assignment drifted').toBe(hash);
        }

        // Payload order fix: renderSites' own network-comparison gate reads
        // a payload per held site, so every site's payload must exist before
        // the reviewed site's render, not after it. verify's rerunComparison
        // reuses these same payload files.
        await writePayloads(kase);

        // The real audit inside renderSites consumes recorded lighthouse and
        // contrast output per site, keyed to the sampled page set.
        const evidenceDir = path.join(root, 'audit-evidence');
        for (const siteId of allSiteIds) {
          const siteRoot = siteRootFor(siteId);
          const slugs = sampledPageFiles(siteRoot, config).map((filePath) => {
            const relative = filePath.slice(path.join(siteRoot, '07-build', 'dist').length + 1).replace(/\\/g, '/');
            const slug = relative.replace(/\/index\.html$/, '').replace(/\.html$/, '');
            return slug === '' ? 'index' : slug;
          });
          const dir = path.join(evidenceDir, siteId);
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, 'lighthouse.json'), JSON.stringify({
            pages: slugs.map((slug) => ({ path: slug, scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 } })),
          }, null, 2));
          fs.writeFileSync(path.join(dir, 'contrast.json'), JSON.stringify({
            pages: slugs.map((slug) => ({
              path: slug,
              scheme: 'light',
              records: [{ selector: '.text-role-body', excerpt: 'sample text', foreground: '#1F2937', fontSizePx: 16, fontWeight: 400, opacity: 1, backgrounds: [{ selector: 'body', color: '#FAF6EF', image: 'none', opacity: 1 }] }],
            })),
          }, null, 2));
          fs.writeFileSync(path.join(dir, 'exiftool.json'), '[]');
        }

        // Real render of the reviewed site must reproduce the committed dist.
        const committedDistHash = (loadJson(path.join(reviewedRoot, '07-build', 'build-record.json')) as { dist_tree_hash: string }).dist_tree_hash;
        await renderSites(kase.network_id, [kase.reviewed], { frozen_time_iso: FROZEN, audit_evidence_dir: evidenceDir });
        expect(await treeHash(path.join(reviewedRoot, '07-build', 'dist'), []), 'renderSites must reproduce the committed dist').toBe(committedDistHash);

        // Stage 3 replay: the recorded review is the reviewed site's review,
        // rebound to the post-render record + manifest hashes like the
        // seeder's prior-review rebind.
        const recordedPath = path.join(spec.recordingReview, 'seo/satellite-network', kase.network_id, kase.reviewed, '08-review', 'site-review.json');
        if (!fs.existsSync(recordedPath)) {
          throw new Error(kase.name + ': recording missing at ' + recordedPath);
        }
        rebindReview(JSON.parse(fs.readFileSync(recordedPath, 'utf8')) as Record<string, unknown>, root, kase);
      });
      return { root, networkRoot, reviewedRoot };
    };

    const rebindReview = (review: Record<string, unknown>, root: string, k: RenderedReviewCase): void => {
      const reviewedRel = 'seo/satellite-network/' + k.network_id + '/' + k.reviewed;
      review.build_record_hash = sha256File(path.join(root, reviewedRel, '07-build', 'build-record.json'));
      review.dist_tree_hash = (loadJson(path.join(root, reviewedRel, '08-review', 'capture', 'manifest.json')) as { dist_tree_hash: string }).dist_tree_hash;
      review.capture_manifest_hash = sha256File(path.join(root, reviewedRel, '08-review', 'capture', 'manifest.json'));
      review.p2 = (review.p2 as Array<Record<string, unknown>>).map((entry) => ({
        ...entry,
        compared_with: ((entry.compared_with as Array<Record<string, unknown>>) ?? []).map((compared) => ({
          ...compared,
          capture_manifest_hash: sha256File(path.join(root, 'seo/satellite-network', k.network_id, compared.site_id as string, '08-review', 'capture', 'manifest.json')),
        })),
      }));
      fs.writeFileSync(
        path.join(root, reviewedRel, '08-review', 'site-review.json'),
        JSON.stringify(review, null, 2) + '\n',
      );
    };

    test('stage 4: verify passes the distinct case with an empty envelope', async () => {
      if (failCase) return;
      const { root, networkRoot } = await staged();
      await withPinnedRoot(root, async () => {
        await verifyRenderedReview(kase.network_id, gateHandoff(kase.network_id));
        const envelope = loadJson(path.join(networkRoot, '08-review', 'repairs.json')) as { repairs?: unknown[] };
        expect(envelope.repairs ?? []).toEqual([]);
      });
    });

    // Judged fail planted deterministically: the recorded case proves the
    // pass path; this review proves the profile repair/apply/bound path
    // without depending on any committed fail case.
    const plantJudgedFail = (root: string): { peer: string; page_kind: string; region: string } => {
      const reviewedRel = 'seo/satellite-network/' + kase.network_id + '/' + kase.reviewed;
      const reviewPath = path.join(root, reviewedRel, '08-review', 'site-review.json');
      const review = loadJson(reviewPath);
      const expected = { peer: kase.peers[0]!, page_kind: 'home', region: 'main' };
      review.result = 'fail';
      review.p2 = (review.p2 as Array<Record<string, unknown>>).map((entry) =>
        entry.page_kind === expected.page_kind && entry.region === expected.region
          ? {
              ...entry,
              result: 'fail',
              evidence: [{ capture_path: kase.reviewed + '/08-review/capture/home-1440.png', selector: null, note: 'identical main vs ' + expected.peer }],
            }
          : entry);
      review.findings = [{
        kind: 'assignment',
        slots: {},
        failure: 'home main identical to ' + expected.peer,
        profile: {
          peer: expected.peer,
          page_kind: expected.page_kind,
          region: expected.region,
          capture_path: kase.reviewed + '/08-review/capture/home-1440.png',
          peer_capture_path: expected.peer + '/08-review/capture/home-1440.png',
        },
      }];
      fs.writeFileSync(reviewPath, JSON.stringify(review, null, 2) + '\n');
      return expected;
    };

    test('stage 4: verify emits the profile repair, real apply redraws, bound and defect halt', async () => {
      const { root, networkRoot, reviewedRoot } = await staged();
      await withPinnedRoot(root, async () => {
        const expected = plantJudgedFail(root);
        await verifyRenderedReview(kase.network_id, gateHandoff(kase.network_id));
        const envelope = loadJson(path.join(networkRoot, '08-review', 'repairs.json')) as {
          repairs?: Array<{ unit_id: string; kind: string; items: Array<Record<string, unknown>> }>;
        };
        const entry = (envelope.repairs ?? []).find((repair) => repair.unit_id === kase.reviewed);
        expect(entry, 'repair entry for ' + kase.reviewed).toBeDefined();
        expect(entry!.kind).toBe('assignment');
        const profiles = entry!.items.map((item) => item.profile as Record<string, unknown> | undefined).filter((p) => p !== undefined);
        expect(profiles.length, 'at least one profile repair item').toBeGreaterThan(0);
        const profile = profiles.find(
          (p) => p.peer === expected.peer && p.page_kind === expected.page_kind && p.region === expected.region,
        );
        expect(profile, 'a profile repair item naming the expected tuple').toBeDefined();

        // Real spreader through apply: the new profile is pool-valid, unheld
        // by every peer, and not the site's current one.
        const priorRecord = loadJson(path.join(reviewedRoot, '07-build', 'variant-assignment.json')) as { profile: string | null; renderer_version: string };
        const priorProfile = priorRecord.profile;
        const occupied = occupiedProfilesForSite(reviewedRoot, priorRecord.renderer_version);
        // applyReviewRepair re-renders through renderSites({}) — the audit
        // env fallbacks feed it the same recorded evidence the staged render
        // consumed (only the reviewed site audits, so single files suffice).
        const siteEvidence = path.join(root, 'audit-evidence', kase.reviewed);
        const prevLhOut = process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT;
        const prevContrastOut = process.env.CONTRAST_TEST_RECORDED_OUTPUT;
        process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
        process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT = path.join(siteEvidence, 'lighthouse.json');
        process.env.CONTRAST_TEST_RECORDED_OUTPUT = path.join(siteEvidence, 'contrast.json');
        try {
          await applyReviewRepair(kase.network_id, kase.reviewed);
        } finally {
          if (prevLhOut === undefined) delete process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT;
          else process.env.LIGHTHOUSE_TEST_RECORDED_OUTPUT = prevLhOut;
          if (prevContrastOut === undefined) delete process.env.CONTRAST_TEST_RECORDED_OUTPUT;
          else process.env.CONTRAST_TEST_RECORDED_OUTPUT = prevContrastOut;
        }
        const written = loadJson(path.join(reviewedRoot, '07-build', 'variant-assignment.json')) as { profile: string | null; _schema_version: string };
        expect(written._schema_version).toBe('1.1.0');
        expect(written.profile).not.toBeNull();
        expect(written.profile).not.toBe(priorProfile);
        expect(occupied.has(written.profile as string)).toBe(false);

        // Bound state exists after round one, keyed to the open cycle.
        const bound = loadJson(boundPath(reviewedRoot)) as Bound;
        expect(bound.rounds.length).toBe(1);
        expect(bound.rounds[0].cycle_key).toBe('spine-1');

        // Second judged profile fail in the same cycle: stub recapture so the
        // measured check reflects the redrawn profile, then a fresh failing
        // review must halt REVIEW_PROFILE_BOUND keeping the failed review.
        process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
        await captureSite(reviewedRoot, null);
        const second = await parseSiteReview(reviewedRoot);
        second.result = 'fail';
        second.findings = [{
          kind: 'assignment',
          slots: {},
          failure: 'home still identical to ' + expected.peer,
          profile: {
            peer: expected.peer,
            page_kind: expected.page_kind,
            region: expected.region,
            capture_path: '08-review/capture/home-1440.png',
            peer_capture_path: 'site-peer/08-review/capture/home-1440.png',
          },
        }] as never;
        fs.writeFileSync(path.join(reviewedRoot, '08-review', 'site-review.json'), JSON.stringify(second, null, 2) + '\n');
        // Bound-review rebind fix: the repair's stub recapture rewrote the
        // capture manifest and build record, so the second review's stored
        // hashes are stale; rebind before verify reads them. The same
        // recapture invalidates every peer's compared_with entry naming the
        // reviewed site's manifest, so peer reviews rebind too.
        rebindReview(JSON.parse(fs.readFileSync(path.join(reviewedRoot, '08-review', 'site-review.json'), 'utf8')) as Record<string, unknown>, root, kase);
        const freshManifestHash = sha256File(path.join(reviewedRoot, '08-review', 'capture', 'manifest.json'));
        for (const peerId of kase.peers) {
          const peerReviewPath = path.join(siteArtifactRoot(kase.network_id, peerId), '08-review', 'site-review.json');
          if (!fs.existsSync(peerReviewPath)) continue;
          const peerReview = JSON.parse(fs.readFileSync(peerReviewPath, 'utf8')) as Record<string, unknown>;
          peerReview.p2 = (peerReview.p2 as Array<Record<string, unknown>>).map((entry) => ({
            ...entry,
            compared_with: ((entry.compared_with as Array<Record<string, unknown>>) ?? []).map((compared) =>
              compared.site_id === kase.reviewed ? { ...compared, capture_manifest_hash: freshManifestHash } : compared),
          }));
          fs.writeFileSync(peerReviewPath, JSON.stringify(peerReview, null, 2) + '\n');
        }
        const message = await haltMessage(() => verifyRenderedReview(kase.network_id, gateHandoff(kase.network_id)));
        for (const detail of ['REVIEW_PROFILE_BOUND', kase.reviewed, expected.peer, expected.page_kind, expected.region]) {
          expect(message).toContain(detail);
        }
        expect((await parseSiteReview(reviewedRoot)).result).toBe('fail');
        const stillBound = loadJson(boundPath(reviewedRoot)) as Bound;
        expect(stillBound.rounds.length).toBe(1);

        // Measured defect: a corrupted design_profile field halts before any
        // envelope, naming site, url_path and field.
        const measuredPath = path.join(reviewedRoot, '08-review', 'capture', 'home-1440.json');
        const measured = loadJson(measuredPath);
        (measured.design_profile as Record<string, unknown>).heading_family = 'corrupted';
        fs.writeFileSync(measuredPath, JSON.stringify(measured, null, 2));
        const defect = await haltMessage(() => verifyRenderedReview(kase.network_id, gateHandoff(kase.network_id)));
        for (const detail of ['RENDERED_PROFILE_DEFECT', kase.reviewed, 'url_path=/', 'heading_family']) {
          expect(defect).toContain(detail);
        }

        // Planned subsequent verification after a completed apply: stub
        // recapture rewrites the (corrupted) measured block to match the
        // redrawn profile, a fresh pass review is planted, and verify
        // accepts it with an empty envelope.
        process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
        const clean = await parseSiteReview(reviewedRoot);
        clean.result = 'pass';
        clean.findings = [];
        clean.p2 = clean.p2.map((entry) => ({ ...entry, result: 'pass' }));
        fs.writeFileSync(path.join(reviewedRoot, '08-review', 'site-review.json'), JSON.stringify(clean, null, 2) + '\n');
        await captureSite(reviewedRoot, null);
        rebindReview(JSON.parse(fs.readFileSync(path.join(reviewedRoot, '08-review', 'site-review.json'), 'utf8')) as Record<string, unknown>, root, kase);
        const manifestHashAfter = sha256File(path.join(reviewedRoot, '08-review', 'capture', 'manifest.json'));
        for (const peerId of kase.peers) {
          const peerReviewPath = path.join(siteArtifactRoot(kase.network_id, peerId), '08-review', 'site-review.json');
          if (!fs.existsSync(peerReviewPath)) continue;
          const peerReview = JSON.parse(fs.readFileSync(peerReviewPath, 'utf8')) as Record<string, unknown>;
          peerReview.p2 = (peerReview.p2 as Array<Record<string, unknown>>).map((entry) => ({
            ...entry,
            compared_with: ((entry.compared_with as Array<Record<string, unknown>>) ?? []).map((compared) =>
              compared.site_id === kase.reviewed ? { ...compared, capture_manifest_hash: manifestHashAfter } : compared),
          }));
          fs.writeFileSync(peerReviewPath, JSON.stringify(peerReview, null, 2) + '\n');
        }
        await verifyRenderedReview(kase.network_id, gateHandoff(kase.network_id));
        const finalEnvelope = loadJson(path.join(networkRoot, '08-review', 'repairs.json')) as { repairs?: unknown[] };
        expect(finalEnvelope.repairs ?? []).toEqual([]);
      });
    });
  });
}
