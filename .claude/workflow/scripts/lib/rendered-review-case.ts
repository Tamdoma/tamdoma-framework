// Rendered-review case directories (review-case-recorder leaf, plan.md D2/D3).
// A committed case is the only seed source for the rendered-review kind of
// run-unit-outcome-proof.ts: one reviewed site plus one to fourteen peers,
// each carrying dist pages, capture PNGs and measured JSON under sites/<id>/,
// the batch's review-manifest.yaml and _batch-assignments.yaml, the network
// config, and the case's expected result. Stored hash fields are never
// trusted or cross-checked: every build/dist/manifest/prior-review binding is
// recomputed from the case bytes at seed time, so a changed capture PNG
// rebinds instead of failing the case.
//
// Case layout:
//   case.yaml            name, network_id, reviewed, expected{result, p2_fail?}
//   review-manifest.yaml units[0].unit_id must equal reviewed
//   _batch-assignments.yaml
//   network-config.json  sites[] verbatim; network_id + ledger path rewritten at seed
//   sites/<id>/07-build/  optional whole dir; dist/ + build-record.json both
//                          or neither, other files copied verbatim
//   sites/<id>/{01-persona,02-schema,03-ia,04-content,05-design-system,06-images}/
//                          optional, copied verbatim
//   sites/<id>/08-review/capture/{manifest.json,*.png,*.json}
//   sites/<id>/08-review/prior-review.json           optional; seeds site-review.json

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { treeHashSync } from '../../../skills/_shared/libraries/tree-hash';
import { PAGE_KINDS } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import {
  parseSiteReviewValue,
  type SiteReview,
} from '../../../skills/_shared/libraries/satellite-review-records';

export const MAX_PEERS = 14;

const EMPTY_SHA256 = crypto.createHash('sha256').update('').digest('hex');
const STATE_MD = ['---', 'workspace: seo', '---', ''].join('\n');
const SEO_STATE_MD = ['---', 'workflow_state: ready', '---', ''].join('\n');
// .spec/config.md must exist before the slot session's first hook call:
// without it ensureSpecExists copies the spec-template over the seeded
// workspace marker, isWorkspaceScoped flips, and the dispatch record the
// log-route gate resolves lands under the wrong .hook-state.json
// (log-facts-context-missing). Same bytes as the workflow template so the
// ensure pass finds its own shape already in place.
const CONFIG_MD = [
  '---',
  '_schema_version: "1.1.0"',
  '_created_with: "tamdoma-framework/1.0.0"',
  'mode: direct',
  'started: null',
  '---',
  '',
].join('\n');

type JsonRecord = Record<string, unknown>;

export interface ExpectedP2Fail {
  peer: string;
  page_kind: string;
  region: string;
}

export interface RenderedReviewCase {
  dir: string;
  name: string;
  network_id: string;
  reviewed: string;
  peers: string[]; // config sites[] order, reviewed excluded
  expected: { result: 'pass' | 'fail'; p2_fail: ExpectedP2Fail | null };
}

export interface RenderedCaseSeed {
  networkRel: string;
  reviewDirRel: string;
  reviewedRel: string;
}

export class RenderedReviewCaseError extends Error {
  readonly field: string;

  constructor(field: string, detail: string) {
    super(`${field}: ${detail}`);
    this.name = 'RenderedReviewCaseError';
    this.field = field;
  }
}

// One committed rendered-review case on disk: the recording replay readers
// enumerate these so every case's recording is checked, not only the first.
export interface RenderedCaseDir {
  name: string;
  caseDir: string;
  recordingDir: string;
}

// Every <kindRoot>/<name>/ that carries a recording/, sorted by name. The
// caseDir may be absent (an orphan recording); readers call
// loadRenderedReviewCase on it, which refuses with the named missing path so
// an orphan can never slip past the expected-result check. Readers pass their
// own fixture root so a copied tree enumerates identically (the replay
// proof's boundary).
export function renderedReviewCaseDirs(kindRoot: string): RenderedCaseDir[] {
  if (!fs.existsSync(kindRoot)) return [];
  return fs.readdirSync(kindRoot, { withFileTypes: true })
    .filter((entry) =>
      entry.isDirectory()
      && fs.existsSync(path.join(kindRoot, entry.name, 'recording')))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => ({
      name: entry.name,
      caseDir: path.join(kindRoot, entry.name, 'case'),
      recordingDir: path.join(kindRoot, entry.name, 'recording'),
    }));
}

const sha256Hex = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

const sha256File = (absPath: string): string =>
  fs.existsSync(absPath) ? sha256Hex(fs.readFileSync(absPath)) : EMPTY_SHA256;

const isRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const requireRecord = (value: unknown, field: string): JsonRecord => {
  if (!isRecord(value)) throw new RenderedReviewCaseError(field, 'expected object');
  return value;
};

const requireString = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value === '') {
    throw new RenderedReviewCaseError(field, `expected non-empty string, got ${JSON.stringify(value)}`);
  }
  return value;
};

const readJsonRecord = (absPath: string, field: string): JsonRecord => {
  if (!fs.existsSync(absPath)) throw new RenderedReviewCaseError(field, `missing ${absPath}`);
  try {
    return requireRecord(JSON.parse(fs.readFileSync(absPath, 'utf8')), field);
  } catch (error) {
    if (error instanceof RenderedReviewCaseError) throw error;
    throw new RenderedReviewCaseError(field, `${absPath}: ${(error as Error).message}`);
  }
};

const writeJson = (absPath: string, value: unknown): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
};

const copyTree = (src: string, dest: string): void => {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
};

const siteCaseDir = (caseDir: string, siteId: string): string =>
  path.join(caseDir, 'sites', siteId);

const captureCaseDir = (caseDir: string, siteId: string): string =>
  path.join(siteCaseDir(caseDir, siteId), '08-review/capture');

// Parses and validates the whole case. Every refusal is a named
// RenderedReviewCaseError thrown before the driver launches anything.
export function loadRenderedReviewCase(dir: string): RenderedReviewCase {
  const absDir = path.resolve(dir);
  if (!fs.existsSync(path.join(absDir, 'case.yaml'))) {
    throw new RenderedReviewCaseError('case.yaml', `missing under ${absDir}`);
  }
  let spec: JsonRecord;
  try {
    spec = requireRecord(loadYaml(fs.readFileSync(path.join(absDir, 'case.yaml'), 'utf8')), 'case.yaml');
  } catch (error) {
    if (error instanceof RenderedReviewCaseError) throw error;
    throw new RenderedReviewCaseError('case.yaml', (error as Error).message);
  }
  const name = requireString(spec.name, 'case.yaml.name');
  const networkId = requireString(spec.network_id, 'case.yaml.network_id');
  const reviewed = requireString(spec.reviewed, 'case.yaml.reviewed');

  const expectedRaw = requireRecord(spec.expected, 'case.yaml.expected');
  const result = expectedRaw.result;
  if (result !== 'pass' && result !== 'fail') {
    throw new RenderedReviewCaseError('case.yaml.expected.result', `expected pass|fail, got ${JSON.stringify(result)}`);
  }
  let p2Fail: ExpectedP2Fail | null = null;
  if (expectedRaw.p2_fail !== undefined && expectedRaw.p2_fail !== null) {
    const raw = requireRecord(expectedRaw.p2_fail, 'case.yaml.expected.p2_fail');
    const entry: ExpectedP2Fail = {
      peer: requireString(raw.peer, 'case.yaml.expected.p2_fail.peer'),
      page_kind: requireString(raw.page_kind, 'case.yaml.expected.p2_fail.page_kind'),
      region: requireString(raw.region, 'case.yaml.expected.p2_fail.region'),
    };
    if (entry.region !== 'chrome' && entry.region !== 'main') {
      throw new RenderedReviewCaseError('case.yaml.expected.p2_fail.region', `expected chrome|main, got ${JSON.stringify(entry.region)}`);
    }
    if (!(PAGE_KINDS as readonly string[]).includes(entry.page_kind)) {
      throw new RenderedReviewCaseError('case.yaml.expected.p2_fail.page_kind', `unknown kind ${JSON.stringify(entry.page_kind)}`);
    }
    p2Fail = entry;
  }
  if (result === 'fail' && p2Fail === null) {
    throw new RenderedReviewCaseError('case.yaml.expected', 'result fail requires p2_fail {peer, page_kind, region}');
  }

  const config = readJsonRecord(path.join(absDir, 'network-config.json'), 'network-config.json');
  const sitesRaw = config.sites;
  if (!Array.isArray(sitesRaw) || sitesRaw.length === 0) {
    throw new RenderedReviewCaseError('network-config.json.sites', 'expected non-empty array');
  }
  const siteIds = sitesRaw.map((entry, index): string =>
    requireString(requireRecord(entry, `network-config.json.sites[${index}]`).site_id, `network-config.json.sites[${index}].site_id`));
  if (new Set(siteIds).size !== siteIds.length) {
    throw new RenderedReviewCaseError('network-config.json.sites', 'duplicate site_id');
  }
  if (!siteIds.includes(reviewed)) {
    throw new RenderedReviewCaseError('case.yaml.reviewed', `${JSON.stringify(reviewed)} absent from network-config.json sites[]`);
  }
  const peers = siteIds.filter((id) => id !== reviewed);
  if (peers.length === 0 || peers.length > MAX_PEERS) {
    throw new RenderedReviewCaseError(
      'peers',
      `${peers.length} peers exceeds the 1..${MAX_PEERS} bound (reviewed ${reviewed} excluded)`);
  }
  if (p2Fail !== null && !peers.includes(p2Fail.peer)) {
    throw new RenderedReviewCaseError('case.yaml.expected.p2_fail.peer', `${JSON.stringify(p2Fail.peer)} is not a case peer`);
  }

  const sitesDir = path.join(absDir, 'sites');
  if (!fs.existsSync(sitesDir) || !fs.statSync(sitesDir).isDirectory()) {
    throw new RenderedReviewCaseError('sites', `missing directory under ${absDir}`);
  }
  for (const siteId of siteIds) {
    const siteDir = siteCaseDir(absDir, siteId);
    if (!fs.existsSync(siteDir) || !fs.statSync(siteDir).isDirectory()) {
      throw new RenderedReviewCaseError(`sites/${siteId}`, `missing directory under ${absDir}`);
    }
  }
  for (const entry of fs.readdirSync(sitesDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !siteIds.includes(entry.name)) {
      throw new RenderedReviewCaseError('sites', `sites/${entry.name}/ not in network-config.json sites[]`);
    }
  }

  const manifestPath = path.join(absDir, 'review-manifest.yaml');
  if (!fs.existsSync(manifestPath)) {
    throw new RenderedReviewCaseError('review-manifest.yaml', `missing under ${absDir}`);
  }
  const manifest = loadYaml(fs.readFileSync(manifestPath, 'utf8'));
  const units = requireRecord(manifest, 'review-manifest.yaml').units;
  if (!Array.isArray(units) || units.length !== 1) {
    throw new RenderedReviewCaseError('review-manifest.yaml.units', 'expected exactly one unit');
  }
  const unit = requireRecord(units[0], 'review-manifest.yaml.units[0]');
  if (unit.unit_id !== reviewed) {
    throw new RenderedReviewCaseError('review-manifest.yaml.units[0].unit_id', `expected ${JSON.stringify(reviewed)}, got ${JSON.stringify(unit.unit_id)}`);
  }
  if (!fs.existsSync(path.join(absDir, '_batch-assignments.yaml'))) {
    throw new RenderedReviewCaseError('_batch-assignments.yaml', `missing under ${absDir}`);
  }

  const reviewedCapture = captureCaseDir(absDir, reviewed);
  if (!fs.existsSync(reviewedCapture) || !fs.statSync(reviewedCapture).isDirectory()) {
    throw new RenderedReviewCaseError('sites', `${reviewed}: missing 08-review/capture/`);
  }
  const reviewedBuild = path.join(siteCaseDir(absDir, reviewed), '07-build');
  if (!fs.existsSync(path.join(reviewedBuild, 'build-record.json')) || !fs.existsSync(path.join(reviewedBuild, 'dist'))) {
    throw new RenderedReviewCaseError('sites', `${reviewed}: missing 07-build/build-record.json or 07-build/dist/`);
  }

  for (const siteId of siteIds) {
    const captureDir = captureCaseDir(absDir, siteId);
    if (!fs.existsSync(captureDir)) {
      throw new RenderedReviewCaseError('sites', `${siteId}: missing 08-review/capture/`);
    }
    const manifestJson = readJsonRecord(path.join(captureDir, 'manifest.json'), `sites/${siteId}/08-review/capture/manifest.json`);
    const pages = manifestJson.pages;
    if (!Array.isArray(pages) || pages.length === 0) {
      throw new RenderedReviewCaseError(`sites/${siteId}/08-review/capture/manifest.json.pages`, 'expected non-empty array');
    }
    for (const [pIndex, pageRaw] of pages.entries()) {
      const page = requireRecord(pageRaw, `sites/${siteId} manifest pages[${pIndex}]`);
      requireString(page.url_path, `sites/${siteId} manifest pages[${pIndex}].url_path`);
      requireString(page.page_kind, `sites/${siteId} manifest pages[${pIndex}].page_kind`);
      const captures = page.captures;
      if (!Array.isArray(captures) || captures.length === 0) {
        throw new RenderedReviewCaseError(`sites/${siteId} manifest pages[${pIndex}].captures`, 'expected non-empty array');
      }
      for (const [cIndex, captureRaw] of captures.entries()) {
        const capture = requireRecord(captureRaw, `sites/${siteId} manifest pages[${pIndex}].captures[${cIndex}]`);
        for (const key of ['png', 'measured_json']) {
          const file = requireString(capture[key], `sites/${siteId} manifest pages[${pIndex}].captures[${cIndex}].${key}`);
          if (!fs.existsSync(path.join(captureDir, file))) {
            throw new RenderedReviewCaseError(`sites/${siteId} manifest`, `${file} referenced but missing under sites/${siteId}/08-review/capture/`);
          }
        }
      }
    }
    const buildDir = path.join(siteCaseDir(absDir, siteId), '07-build');
    const hasRecord = fs.existsSync(path.join(buildDir, 'build-record.json'));
    const hasDist = fs.existsSync(path.join(buildDir, 'dist'));
    if (hasRecord !== hasDist) {
      throw new RenderedReviewCaseError('sites', `${siteId}: 07-build needs both build-record.json and dist/ or neither`);
    }
  }

  // Every site's prior-review.json gets the same checks: parsed record,
  // site_id match, and compared_with restricted to the case's other sites.
  for (const siteId of siteIds) {
    const priorRel = `sites/${siteId}/08-review/prior-review.json`;
    const priorPath = path.join(siteCaseDir(absDir, siteId), '08-review/prior-review.json');
    if (!fs.existsSync(priorPath)) continue;
    const prior = readJsonRecord(priorPath, priorRel);
    if (prior.site_id !== siteId) {
      throw new RenderedReviewCaseError(priorRel + '.site_id', `expected ${JSON.stringify(siteId)}, got ${JSON.stringify(prior.site_id)}`);
    }
    const p2 = prior.p2;
    if (!Array.isArray(p2)) {
      throw new RenderedReviewCaseError(priorRel + '.p2', 'expected array');
    }
    for (const [index, entryRaw] of p2.entries()) {
      const entry = requireRecord(entryRaw, `${priorRel}.p2[${index}]`);
      if (!Array.isArray(entry.compared_with)) {
        throw new RenderedReviewCaseError(`${priorRel}.p2[${index}].compared_with`, 'expected array');
      }
      for (const [cIndex, comparedRaw] of entry.compared_with.entries()) {
        const compared = requireRecord(comparedRaw, `${priorRel}.p2[${index}].compared_with[${cIndex}]`);
        const peerId = requireString(compared.site_id, `${priorRel}.p2[${index}].compared_with[${cIndex}].site_id`);
        if (peerId === siteId || !siteIds.includes(peerId)) {
          throw new RenderedReviewCaseError(`${priorRel}.p2[${index}].compared_with`, `${JSON.stringify(peerId)} is not another case site`);
        }
      }
    }
  }

  return {
    dir: absDir,
    name,
    network_id: networkId,
    reviewed,
    peers,
    expected: { result, p2_fail: p2Fail },
  };
}

// Input directories a case may carry beside 07-build and 08-review; each is
// copied verbatim when present.
const SITE_INPUT_DIRS = ['01-persona', '02-schema', '03-ia', '04-content', '05-design-system', '06-images'];

// Seeds one site's input dirs, 07-build and 08-review/capture tree inside
// consumerRoot and returns its seeded capture-manifest sha256 for
// prior-review binding.
const seedSite = (consumerRoot: string, siteRel: string, siteId: string, caseDir: string): string => {
  const siteCase = siteCaseDir(caseDir, siteId);
  for (const dir of SITE_INPUT_DIRS) {
    const src = path.join(siteCase, dir);
    if (fs.existsSync(src)) copyTree(src, path.join(consumerRoot, siteRel, dir));
  }
  const buildCase = path.join(siteCase, '07-build');
  const buildRel = siteRel + '/07-build';
  if (fs.existsSync(buildCase)) {
    copyTree(buildCase, path.join(consumerRoot, buildRel));
    const distRel = path.join(consumerRoot, buildRel, 'dist');
    const record = readJsonRecord(path.join(buildCase, 'build-record.json'), `sites/${siteId}/07-build/build-record.json`);
    record.site_id = siteId;
    record.dist_tree_hash = treeHashSync(distRel, []);
    writeJson(path.join(consumerRoot, buildRel, 'build-record.json'), record);
  }
  const buildRecordHash = sha256File(path.join(consumerRoot, buildRel, 'build-record.json'));
  const distTreeHash = fs.existsSync(path.join(consumerRoot, buildRel, 'dist'))
    ? treeHashSync(path.join(consumerRoot, buildRel, 'dist'), [])
    : EMPTY_SHA256;

  const captureCase = captureCaseDir(caseDir, siteId);
  const captureRel = path.join(consumerRoot, siteRel, '08-review/capture');
  fs.mkdirSync(captureRel, { recursive: true });
  for (const entry of fs.readdirSync(captureCase, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isFile() && entry.name !== 'manifest.json') {
      fs.copyFileSync(path.join(captureCase, entry.name), path.join(captureRel, entry.name));
    }
  }
  const stored = readJsonRecord(path.join(captureCase, 'manifest.json'), `sites/${siteId}/08-review/capture/manifest.json`);
  const manifest = {
    ...stored,
    site_id: siteId,
    build_record_hash: buildRecordHash,
    dist_tree_hash: distTreeHash,
    pages: (stored.pages as JsonRecord[]).map((page) => ({
      ...page,
      captures: (page.captures as JsonRecord[]).map((capture) => ({
        ...capture,
        png_sha256: sha256File(path.join(captureRel, capture.png as string)),
      })),
    })),
  };
  const manifestAbs = path.join(captureRel, 'manifest.json');
  writeJson(manifestAbs, manifest);
  return sha256File(manifestAbs);
};

// Seeds one site's prior-review.json as its 08-review/site-review.json with
// every stored hash rebound to the seeded values; absent prior stays absent.
const seedPriorReview = (
  consumerRoot: string,
  siteRel: string,
  siteId: string,
  priorPath: string,
  peerHashes: Map<string, string>,
): void => {
  const prior = readJsonRecord(priorPath, `sites/${siteId}/08-review/prior-review.json`);
  const buildRecordPath = path.join(consumerRoot, siteRel, '07-build/build-record.json');
  const distPath = path.join(consumerRoot, siteRel, '07-build/dist');
  prior.build_record_hash = sha256File(buildRecordPath);
  prior.dist_tree_hash = fs.existsSync(distPath) ? treeHashSync(distPath, []) : EMPTY_SHA256;
  prior.capture_manifest_hash = peerHashes.get(siteId) as string;
  prior.p2 = (prior.p2 as JsonRecord[]).map((entry) => ({
    ...entry,
    compared_with: (entry.compared_with as JsonRecord[]).map((compared) => ({
      ...compared,
      capture_manifest_hash: peerHashes.get(compared.site_id as string) as string,
    })),
  }));
  // The records module's own parser is the schema check; it throws on a
  // seeded review the writer would refuse.
  const parsed: SiteReview = parseSiteReviewValue(JSON.parse(JSON.stringify(prior)));
  writeJson(path.join(consumerRoot, siteRel, '08-review/site-review.json'), parsed);
};

// Writes the network config, both state files, every site tree, the batch
// manifest files and every site's prior review (rebound to the seeded
// hashes) inside consumerRoot. Validation already ran in load.
export function seedRenderedReviewCase(consumerRoot: string, kase: RenderedReviewCase): RenderedCaseSeed {
  const networkRel = 'seo/satellite-network/' + kase.network_id;
  const reviewDirRel = networkRel + '/08-review';

  fs.writeFileSync(path.join(consumerRoot, '.spec/config.md'), CONFIG_MD);
  fs.mkdirSync(path.join(consumerRoot, '.spec/orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(consumerRoot, '.spec/orchestrator/state.md'), STATE_MD);
  fs.mkdirSync(path.join(consumerRoot, '.spec/workspaces/seo/orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(consumerRoot, '.spec/workspaces/seo/orchestrator/state.md'), SEO_STATE_MD);

  const config = readJsonRecord(path.join(kase.dir, 'network-config.json'), 'network-config.json');
  config.network_id = kase.network_id;
  config.network_dilutor_ledger_path = '.spec/workspaces/seo/satellite-network/' + kase.network_id + '/ledger.json';
  writeJson(
    path.join(consumerRoot, '.spec/workspaces/seo/satellite-network', kase.network_id, 'satellite-network-config.json'),
    config,
  );

  const peerHashes = new Map<string, string>();
  for (const siteId of [kase.reviewed, ...kase.peers]) {
    peerHashes.set(siteId, seedSite(consumerRoot, `${networkRel}/${siteId}`, siteId, kase.dir));
  }

  fs.mkdirSync(path.join(consumerRoot, reviewDirRel), { recursive: true });
  fs.copyFileSync(path.join(kase.dir, 'review-manifest.yaml'), path.join(consumerRoot, reviewDirRel, 'review-manifest.yaml'));
  fs.copyFileSync(path.join(kase.dir, '_batch-assignments.yaml'), path.join(consumerRoot, reviewDirRel, '_batch-assignments.yaml'));

  for (const siteId of [kase.reviewed, ...kase.peers]) {
    const priorPath = path.join(siteCaseDir(kase.dir, siteId), '08-review/prior-review.json');
    if (fs.existsSync(priorPath)) {
      seedPriorReview(consumerRoot, `${networkRel}/${siteId}`, siteId, priorPath, peerHashes);
    }
  }

  return { networkRel, reviewDirRel, reviewedRel: `${networkRel}/${kase.reviewed}` };
}

// Checks the recorded review against the case's expected result: result pass
// locks only review.result; a fail expectation also locks the named
// (peer, page_kind, region) — a fail p2 entry at that kind/region whose
// compared_with contains the peer and whose evidence or findings name it.
export function assertCaseResult(kase: RenderedReviewCase, review: SiteReview): void {
  const label = `case ${kase.name}`;
  const recorded = `recorded result=${review.result}`;
  const named = (expect: ExpectedP2Fail): string =>
    `p2[${expect.peer},${expect.page_kind},${expect.region}]`;
  if (kase.expected.result === 'pass') {
    if (review.result !== 'pass') {
      throw new RenderedReviewCaseError('expected', `${label}: expected result=pass ${recorded}`);
    }
    return;
  }
  const expect = kase.expected.p2_fail as ExpectedP2Fail;
  if (review.result !== 'fail') {
    throw new RenderedReviewCaseError('expected', `${label}: expected fail ${named(expect)} ${recorded}`);
  }
  const entry = review.p2.find((p2) => p2.page_kind === expect.page_kind && p2.region === expect.region);
  if (entry === undefined) {
    throw new RenderedReviewCaseError(
      'expected',
      `${label}: expected fail ${named(expect)}; no recorded p2 entry at (${expect.page_kind}, ${expect.region})`,
    );
  }
  if (entry.result !== 'fail') {
    throw new RenderedReviewCaseError('expected', `${label}: expected fail ${named(expect)} recorded result=pass at that entry`);
  }
  const compared = entry.compared_with.some((peer) => peer.site_id === expect.peer);
  const named_peer = entry.evidence.some((item) => typeof item.note === 'string' && item.note.includes(expect.peer))
    || review.findings.some((finding) => typeof finding.failure === 'string' && finding.failure.includes(expect.peer));
  if (!compared || !named_peer) {
    throw new RenderedReviewCaseError(
      'expected',
      `${label}: expected fail ${named(expect)} recorded ${compared ? 'peer absent from evidence/findings' : 'peer absent from compared_with'}`,
    );
  }
  const profileFound = review.findings.some(
    (finding) =>
      finding.kind === 'assignment'
      && finding.profile !== undefined
      && finding.profile.peer === expect.peer
      && finding.profile.page_kind === expect.page_kind
      && finding.profile.region === expect.region,
  );
  if (!profileFound) {
    throw new RenderedReviewCaseError(
      'expected',
      `${label}: expected profile finding [${expect.peer},${expect.page_kind},${expect.region}]`,
    );
  }
  if (!review.p1.every((p1) => p1.result === 'pass')) {
    throw new RenderedReviewCaseError('expected', `${label}: expected all p1 pass`);
  }
}
