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
//   case.yaml            name, network_id, reviewed, expected{result}
//   review-manifest.yaml units[0].unit_id must equal reviewed
//   _batch-assignments.yaml
//   network-config.json  sites[] verbatim; network_id + ledger path rewritten at seed
//   sites/<id>/07-build/  optional whole dir; dist/ + build-record.json both
//                          or neither, other files copied verbatim
//   sites/<id>/{01-persona,02-schema,03-ia,04-content,05-design-system,06-images}/
//                          optional, copied verbatim
//   sites/<id>/08-review/capture/{manifest.json,*.png,*.json}
//   sites/<id>/08-review/prior-review.json           optional; seeds site-review.json,
//                          photo verdict input_keys rebound to the seeded site

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { treeHashSync } from '../../../skills/_shared/libraries/tree-hash';
import { currentBuildInputHashesSync } from '../../../skills/_shared/libraries/build-record';
import {
  buildPhotoCarry,
  parseSiteReviewValue,
  parsePhotoCarry,
  photoCarryPath,
  photoInputKey,
  type SiteReview,
} from '../../../skills/_shared/libraries/satellite-review-records';

export const MAX_PEERS = 14;

// The rubric the rendered-review worker is dispatched under, repo-relative.
// Recordings bind it by content id, not by commit (rubric-content-pin): the
// driver writes rubric_blob into evidence.json and the pin test compares it
// with the current file's id, so the binding holds in fresh and shallow
// clones where bound revisions dangle.
export const RENDERED_REVIEW_RUBRIC_REL =
  '.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md';

// The git blob id of bytes: sha1 of "blob <len>\0" + bytes, the same id
// `git hash-object --no-filters` computes for a file with those bytes.
export function gitBlobId(bytes: Uint8Array): string {
  const hash = crypto.createHash('sha1');
  hash.update(`blob ${bytes.length}\0`);
  hash.update(bytes);
  return hash.digest('hex');
}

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

export interface RenderedReviewCase {
  dir: string;
  name: string;
  network_id: string;
  reviewed: string;
  peers: string[]; // config sites[] order, reviewed excluded
  expected: { result: 'pass' | 'fail' };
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

  // Every site's prior-review.json parses as a record carrying its own
  // site_id; the seeded copy's schema check runs in seedPriorReview.
  for (const siteId of siteIds) {
    const priorRel = `sites/${siteId}/08-review/prior-review.json`;
    const priorPath = path.join(siteCaseDir(absDir, siteId), '08-review/prior-review.json');
    if (!fs.existsSync(priorPath)) continue;
    const prior = readJsonRecord(priorPath, priorRel);
    if (prior.site_id !== siteId) {
      throw new RenderedReviewCaseError(priorRel + '.site_id', `expected ${JSON.stringify(siteId)}, got ${JSON.stringify(prior.site_id)}`);
    }
  }

  return {
    dir: absDir,
    name,
    network_id: networkId,
    reviewed,
    peers,
    expected: { result },
  };
}

// Input directories a case may carry beside 07-build and 08-review; each is
// copied verbatim when present.
const SITE_INPUT_DIRS = ['01-persona', '02-schema', '03-ia', '04-content', '05-design-system', '06-images'];

// Seeds one site's input dirs, 07-build and 08-review/capture tree inside
// consumerRoot and returns its seeded capture-manifest sha256 for
// prior-review binding. site_url is rewritten to the URL siteUrlFor
// resolves for the seeded config (https:// + preferred_name, no trailing
// slash) so the held-site freshness read stays clean; a case config without
// a preferred_name keeps the recorded URL.
const seedSite = (consumerRoot: string, siteRel: string, siteId: string, caseDir: string, siteUrl: string | null): string => {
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
    if (siteUrl !== null) record.site_url = siteUrl;
    record.dist_tree_hash = treeHashSync(distRel, []);
    // build-freshness: the record binds to the seeded tree, so its input
    // hashes are recomputed from case bytes like every other seeded hash.
    record.input_hashes = currentBuildInputHashesSync(path.join(consumerRoot, siteRel));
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
// every stored hash and photo verdict input_key rebound to the seeded values;
// absent prior stays absent.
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
  const siteRoot = path.join(consumerRoot, siteRel);
  if (Array.isArray(prior.photos)) {
    prior.photos = (prior.photos as JsonRecord[]).map((verdict) => ({
      ...verdict,
      input_key: photoInputKey(siteRoot, siteId, verdict.entry_index as number),
    }));
  }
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

  fs.mkdirSync(path.join(consumerRoot, '.spec/orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(consumerRoot, '.spec/config.md'), CONFIG_MD);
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

  const preferredBySite = new Map(
    (config.sites as JsonRecord[] | undefined ?? []).map((site) => [
      site.site_id as string,
      (site.domain as JsonRecord | null | undefined)?.preferred_name as string | undefined,
    ]),
  );
  const peerHashes = new Map<string, string>();
  for (const siteId of [kase.reviewed, ...kase.peers]) {
    const preferred = preferredBySite.get(siteId);
    peerHashes.set(siteId, seedSite(consumerRoot, `${networkRel}/${siteId}`, siteId, kase.dir, preferred === undefined ? null : 'https://' + preferred));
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

  const reviewedRoot = path.join(consumerRoot, networkRel, kase.reviewed);
  if (fs.existsSync(path.join(reviewedRoot, '06-images/photos.json'))) {
    writeJson(photoCarryPath(reviewedRoot), buildPhotoCarry(reviewedRoot, kase.reviewed));
    // The records module's own parser is the carry schema check.
    parsePhotoCarry(reviewedRoot);
  }

  return { networkRel, reviewDirRel, reviewedRel: `${networkRel}/${kase.reviewed}` };
}

// Checks the recorded review against the case's expected result.
export function assertCaseResult(kase: RenderedReviewCase, review: SiteReview): void {
  if (review.result !== kase.expected.result) {
    throw new RenderedReviewCaseError(
      'expected',
      `case ${kase.name}: expected result=${kase.expected.result} recorded result=${review.result}`,
    );
  }
}
