// Site-package save check (site-design-contract, plan D15): validates
// <site_root>/05-design-system/site-design against the sitemap's page kinds,
// the client-link rule, the rendered-reachability rule and the site spec's
// declared header pinning (directions-variety-axes D5).
//
// Usage: bun check-site-design.ts <site_root>
//        bun check-site-design.ts --network <network_root>
// Prints one "rule: detail" line per violation and exits 1; exits 0 silently
// on a clean package. A missing or unreadable sitemap prints
// SITE_PACKAGE_SITEMAP with the path and exits 1.
// --network runs the design round's closing cross-site pass
// (package-text-repeat): it compares package-authored literal sentences
// across every saved package under <network_root>, prints
// SITE_PACKAGE_TEXT_REPEAT violations and writes a design-review-request.json
// per refused site so design-prep routes it to site-design repair.

import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import {
  checkNetworkPackageSentences,
  checkPackagePinning,
  checkPackageRender,
  DESIGN_PLAN_INPUTS_FILE,
  designPlanInputs,
  hasSitePackage,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  SitePackageViolation,
  validateSitePackage,
  type HeaderPinning,
  type SitePackage,
} from '../libraries/site-design';
import {
  checkPackageConstraint,
  drawSiteConstraint,
  resolveNetworkId,
} from '../libraries/site-design-constraint';
import {
  checkPackagePagesRender,
} from '../../dev-render-satellite/scripts/site-package-render';
import {
  PACKAGE_MIN_RENDERER,
  RenderNetworkHalt,
  resolveRendererVersion,
  runFrozenPrepare,
  versionDirFor,
  versionLt,
} from '../../dev-render-satellite/scripts/render-sites';
import { stagePersonasFor } from '../libraries/frozen-bundle-inputs';
import { BuildRecordHalt } from '../libraries/build-record';
import { CONTACT_FIELD_PROFILES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { writeJsonAtomic } from '../libraries/atomic-write';

const args = process.argv.slice(2);

// ---------- network mode ----------

interface ReviewRequest {
  reasons?: unknown;
  pairs?: unknown;
  consumed_at?: unknown;
  [key: string]: unknown;
}

const REVIEW_REQUEST_SCHEMA = {
  type: 'object',
  required: ['reasons', 'pairs', 'source'],
  properties: {
    reasons: { type: 'array' },
    pairs: { type: 'array' },
    source: { type: 'string' },
  },
};

// replan-walk D7: every accepted pass records the plan inputs the
// package was designed under, so design-prep and the plan preview can
// refuse the saved design once the site name or page list moves.
const PLAN_INPUTS_SCHEMA = {
  type: 'object',
  required: ['_schema_version', 'site_name', 'page_paths'],
  properties: {
    _schema_version: { type: 'string' },
    site_name: { type: ['string', 'null'] },
    page_paths: { type: 'array', items: { type: 'string' } },
  },
};

const writePlanInputsRecord = async (siteRoot: string): Promise<void> => {
  // No record when the inputs cannot be computed (--network never requires
  // a sitemap; an absent record already counts as differ at admission).
  const inputs = designPlanInputs(siteRoot);
  if (inputs === null) return;
  await writeJsonAtomic(
    join(siteRoot, SITE_PACKAGE_DIR, DESIGN_PLAN_INPUTS_FILE),
    { _schema_version: '1.0.0', ...inputs },
    PLAN_INPUTS_SCHEMA,
  );
};

// A refusal joins an unconsumed request (its pending reasons survive) but
// replaces a consumed one: design-prep's isConsumed keys on
// design_revisions[siteId] >= revision, so merging into a consumed request
// would eat the new refusal and no repair handoff would ever emit.
const mergeReviewRequest = (existing: ReviewRequest | null, reasons: string[], pairs: string[][]): ReviewRequest => {
  if (existing === null || existing.consumed_at !== undefined) {
    return { reasons, pairs, source: 'package-text-repeat' };
  }
  const mergedReasons = [...(Array.isArray(existing.reasons) ? existing.reasons : []), ...reasons];
  const mergedPairs = [...(Array.isArray(existing.pairs) ? existing.pairs : []), ...pairs];
  return {
    ...existing,
    reasons: [...new Set(mergedReasons)],
    pairs: [...new Set(mergedPairs)],
    source: existing.source ?? 'package-text-repeat',
  };
};

if (args[0] === '--network') {
  const networkRoot = args[1];
  if (networkRoot === undefined || args.length !== 2) {
    console.error('usage: bun check-site-design.ts --network <network_root>');
    process.exit(2);
  }
  interface NetworkEntry {
    siteId: string;
    packageDir: string;
    pkg: ReturnType<typeof parseSitePackage> | null;
    parseError?: string;
  }
  const entries: NetworkEntry[] = readdirSync(networkRoot, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .flatMap((dirent): NetworkEntry[] => {
      const siteRoot = join(networkRoot, dirent.name);
      const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
      if (!hasSitePackage(siteRoot)) return [];
      try {
        return [{ siteId: dirent.name, packageDir, pkg: parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8')) }];
      } catch (error) {
        if (error instanceof SitePackageViolation) {
          return [{ siteId: dirent.name, packageDir, pkg: null, parseError: `${error.rule}: ${error.detail}` }];
        }
        throw error;
      }
    });

  const violations = checkNetworkPackageSentences(
    entries.filter((entry): entry is NetworkEntry & { pkg: NonNullable<NetworkEntry['pkg']> } => entry.pkg !== null)
  );
  const perSite = new Map<string, { reasons: string[]; pairs: string[][] }>();
  const siteRow = (siteId: string): { reasons: string[]; pairs: string[][] } => {
    const row = perSite.get(siteId) ?? { reasons: [], pairs: [] };
    perSite.set(siteId, row);
    return row;
  };
  for (const entry of entries) {
    if (entry.parseError !== undefined) {
      siteRow(entry.siteId).reasons.push(entry.parseError);
    }
  }
  for (const found of violations) {
    // detail: <siteId>/<file>: "<sentence>" also on <siteId>[, <siteId>...]
    const siteId = found.detail.slice(0, found.detail.indexOf('/'));
    const others = (found.detail.split(' also on ')[1] ?? '').split(', ');
    const row = siteRow(siteId);
    row.reasons.push(found.rule + ': ' + found.detail);
    row.pairs.push([siteId, ...others]);
  }
  for (const [siteId, row] of perSite) {
    const requestPath = join(networkRoot, siteId, '05-design-system', 'design-review-request.json');
    const existing: ReviewRequest | null = existsSync(requestPath)
      ? (JSON.parse(readFileSync(requestPath, 'utf8')) as ReviewRequest)
      : null;
    await writeJsonAtomic(requestPath, mergeReviewRequest(existing, row.reasons, row.pairs), REVIEW_REQUEST_SCHEMA);
    for (const reason of row.reasons) console.log(reason);
  }
  for (const entry of entries) {
    if (entry.parseError === undefined && !perSite.has(entry.siteId)) {
      await writePlanInputsRecord(join(networkRoot, entry.siteId));
    }
  }
  process.exit(perSite.size === 0 ? 0 : 1);
}

const [siteRoot] = args;
if (siteRoot === undefined || siteRoot === '') {
  console.error('usage: bun check-site-design.ts <site_root>\n       bun check-site-design.ts --network <network_root>');
  process.exit(2);
}

const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
const sitemapFail = (detail: string): never => {
  console.log('SITE_PACKAGE_SITEMAP: ' + sitemapPath + ': ' + detail);
  process.exit(1);
};

if (!existsSync(sitemapPath)) sitemapFail('missing');
let sitemap: unknown;
try {
  sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8'));
} catch (error) {
  sitemapFail(error instanceof Error ? error.message : String(error));
}
const pages = (sitemap as { pages?: unknown }).pages;
if (!Array.isArray(pages)) sitemapFail('pages is not an array');
const pageKind = (page: unknown): string => {
  if (page === null || typeof page !== 'object') sitemapFail('page is not an object');
  const kind = (page as { page_kind?: unknown }).page_kind;
  if (typeof kind === 'string' && kind !== '') return kind;
  return sitemapFail('page missing page_kind');
};
const kinds = new Set<string>((pages as unknown[]).map(pageKind));

// The contact template is checked against the field profile the site's
// sitemap contact page drew; an absent or unresolvable profile passes
// undefined and the validator emits the rule violation.
// directions-variety-axes D5: the design spec sits beside the site root at
// <artifact_root>/00-network/homepage-design-specs/<site_id>.yaml (the path
// design-prep emits). An absent file or a spec without a pinning key stands
// the pinning check down; a spec carrying any other value is refused.
const specPath = join(dirname(siteRoot), '00-network', 'homepage-design-specs', basename(siteRoot) + '.yaml');
let declaredPinning: HeaderPinning | undefined;
let unknownPinning: string | undefined;
if (existsSync(specPath)) {
  const spec = loadYaml(readFileSync(specPath, 'utf8')) as { pinning?: unknown } | null;
  const value = spec !== null && typeof spec === 'object' ? spec.pinning : undefined;
  if (value === 'sticky' || value === 'static') {
    declaredPinning = value;
  } else if (value !== undefined) {
    unknownPinning = JSON.stringify(value);
  }
}

const contactPage = (pages as unknown[]).find((page) => pageKind(page) === 'contact') as { contact_pair?: { field_profile?: unknown } } | undefined;
const profileId = contactPage?.contact_pair?.field_profile;
const contactProfile = typeof profileId === 'string'
  ? CONTACT_FIELD_PROFILES.find((entry) => entry.id === profileId)
  : undefined;

// pinned-package-check: after the live rules, resolve the site's renderer
// like the build does (00-network/renderer-upgrade.json, then the site's
// build record, then RENDERER_VERSION) and run that version's frozen bundle
// in prepare mode on a byte copy of the site root. Bundle refusals and
// resolution failures print 'rule: detail' violations; the real site root
// is never written.
interface ResolvedPin {
  version: string;
  source: string;
}

const pinLabel = (pin: { version?: string; source?: string }): string =>
  ' (renderer ' + (pin.version ?? 'unresolved') + ' via ' + (pin.source ?? 'unresolved') + ')';

// One mapper for every failure the pinned pass can raise: the error's own
// halt code leads, the flattened message carries the detail, and the
// resolved version plus its deciding source close the line so a pin
// refusal always names what decided it.
const haltToViolation = (error: unknown, pin: { version?: string; source?: string }): SitePackageViolation => {
  const code = (error as { code?: unknown }).code;
  const rule = typeof code === 'string' ? code : 'RENDER_CHECK_FAILED';
  const message = (error instanceof Error ? error.message : String(error)).replace(/\s*\n\s*/g, '; ');
  return new SitePackageViolation(rule, message + pinLabel(pin));
};

const upgradeFilePath = join(dirname(siteRoot), '00-network', 'renderer-upgrade.json');
const buildRecordFile = join(siteRoot, '07-build', 'build-record.json');
const siteId = basename(siteRoot);
const pinViolations: SitePackageViolation[] = [];
let resolved: ResolvedPin | null = null;
let upgrade: { to_version: string; site_ids: string[] } | undefined;
try {
  if (existsSync(upgradeFilePath)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(upgradeFilePath, 'utf8'));
    } catch (error) {
      throw new RenderNetworkHalt(
        'RENDERER_UPGRADE_INVALID',
        siteId,
        upgradeFilePath + ': ' + (error instanceof Error ? error.message : String(error)),
      );
    }
    const shape = parsed as { to_version?: unknown; site_ids?: unknown };
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)
      || typeof shape.to_version !== 'string'
      || !Array.isArray(shape.site_ids)
      || shape.site_ids.some((entry) => typeof entry !== 'string')) {
      throw new RenderNetworkHalt(
        'RENDERER_UPGRADE_INVALID',
        siteId,
        upgradeFilePath + ': expected {to_version: string, site_ids: string[]}',
      );
    }
    upgrade = { to_version: shape.to_version, site_ids: shape.site_ids };
  }
  const listed = upgrade?.site_ids.includes(siteId) === true;
  resolved = {
    version: await resolveRendererVersion({ siteRoot, siteId, upgrade }),
    source: listed ? upgradeFilePath : existsSync(buildRecordFile) ? buildRecordFile : 'RENDERER_VERSION',
  };
} catch (error) {
  pinViolations.push(
    haltToViolation(error, {
      version: upgrade?.site_ids.includes(siteId) === true ? upgrade.to_version : undefined,
      source: error instanceof BuildRecordHalt ? buildRecordFile : existsSync(upgradeFilePath) ? upgradeFilePath : 'RENDERER_VERSION',
    }),
  );
}
if (resolved !== null && versionLt(resolved.version, PACKAGE_MIN_RENDERER)) {
  pinViolations.push(
    new SitePackageViolation(
      'SITE_PACKAGE_VERSION_UNSUPPORTED',
      'site ' + siteId + ' resolved renderer ' + resolved.version + ' below ' + PACKAGE_MIN_RENDERER + pinLabel(resolved),
    ),
  );
  resolved = null;
}
if (resolved !== null) {
  const scratch = mkdtempSync(join(tmpdir(), 'check-site-design-prepare-'));
  try {
    const version = versionDirFor(resolved.version, siteId);
    const copy = join(scratch, siteId);
    mkdirSync(copy, { recursive: true });
    for (const entry of readdirSync(siteRoot, { withFileTypes: true })) {
      if (entry.name === '06-images' || entry.name === '07-build') continue;
      cpSync(join(siteRoot, entry.name), join(copy, entry.name), { recursive: true });
    }
    stagePersonasFor(version.dir, [copy]);
    await runFrozenPrepare(version, siteId, copy);
  } catch (error) {
    pinViolations.push(haltToViolation(error, resolved));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
const violations = validateSitePackage(packageDir, [...kinds], contactProfile);

// network-design-draw: the design constraint recomputes from the site's own
// identity — sitemap.site_id and network.json's network_id (else the
// artifact root's directory name) — never the spec's copied values. It runs
// whenever the manifest parses, beside the other findings, so a package
// failing both sees every refusal in one round.
let parsedPkg: SitePackage | null = null;
{
  const manifestPath = join(packageDir, 'manifest.json');
  if (existsSync(manifestPath)) {
    try {
      parsedPkg = parseSitePackage(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      if (!(error instanceof SitePackageViolation)) throw error;
    }
  }
}
if (parsedPkg !== null) {
  const declaredSiteId = (sitemap as { site_id?: unknown }).site_id;
  // sitemap.site_id is authoritative: a sitemap without it cannot name the
  // site's identity, so the constraint refuses rather than drawing under
  // the directory name (which need not be the site).
  if (typeof declaredSiteId !== 'string' || declaredSiteId === '') {
    violations.push(new SitePackageViolation(
      'SITE_PACKAGE_CONSTRAINT_IDENTITY',
      sitemapPath + ': carries no site_id string',
    ));
  } else {
    const resolved = resolveNetworkId(dirname(siteRoot), declaredSiteId);
    if ('violation' in resolved) {
      violations.push(resolved.violation);
    } else {
      violations.push(...checkPackageConstraint(
        parsedPkg,
        drawSiteConstraint(resolved.networkId, declaredSiteId),
        declaredSiteId,
      ));
    }
  }
}
if (violations.length === 0) {
  // The render rules run beside the validator (renderer-package-cutover
  // criterion 8): a package that cannot emit renderable pages fails the save
  // check with the same SITE_PACKAGE_* rule family the build halts on, and
  // every sitemap page renders through the build's own page emitter plus the
  // audit's carrier check.
  const pkg = parsedPkg ?? parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  violations.push(...checkPackageRender(packageDir, pkg));
  if (unknownPinning !== undefined) {
    violations.push({
      rule: 'SITE_PACKAGE_PINNING',
      detail: specPath + ': pinning ' + unknownPinning + ' is not sticky or static',
    });
  }
  if (declaredPinning !== undefined) {
    violations.push(...checkPackagePinning(packageDir, pkg, declaredPinning));
  }
  if (violations.length === 0) {
    violations.push(...checkPackagePagesRender({
      siteId,
      siteRoot,
      packageDir,
      pkg,
    }));
  }
}
violations.push(...pinViolations);
for (const violation of violations) {
  console.log(violation.rule + ': ' + violation.detail);
}
if (violations.length === 0) {
  await writePlanInputsRecord(siteRoot);
}
process.exit(violations.length === 0 ? 0 : 1);
