#!/usr/bin/env bun
// Fixture-network runner: executes the satellite-network leaf end to end inside a
// synthesized project root. The ledger is seeded by the real init.ts, then the
// real network-plan.ts producers emit persona, sitemap, schema, link plan,
// dilutors and slot plan. Script-kind steps call real producers or validators;
// model/external steps copy recorded bytes from test/fixture-network/. Report
// shape: kind/run per step plus a D13 determinism compare across two runs.
//
// Usage:
//   bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts
//   bun ... --to-gate              stop at network-human-gate: sets the pending
//                                  checkpoint and keeps the pre-gate STATUS without
//                                  approving or running post-gate steps
//   bun ... --child <absRunRoot>   (internal: executes one run inside root)

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { siteRegion } from '../lib/pool-paths';
import { rebuildSessionBodies } from '../lib/session-bodies';
import { parseSitePackage, sitePackageToTokensYaml } from '../../../../skills/_shared/libraries/site-design';
import { stampTokensFile } from '../../../../skills/design-create-design-system/scripts/verify-token-contrast';
import { RENDERER_VERSION } from '../../../../skills/dev-render-satellite/scripts/render-sites';
import {
  chainEvidenceInputs,
  evidenceKeyForSite,
  installedChromium,
  installedLighthouseVersion,
  type ChainEvidenceContext,
  type ChainEvidenceManifest
} from './chain-evidence';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
export const NETWORK_ID = 'fixture-network-2026-q1';
const FIXTURE_ROOT = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network');
export const RUNS_DIR = mkdtempSync(join(tmpdir(), 'fixture-network-runs-'));
process.once('exit', () => rmSync(RUNS_DIR, { recursive: true, force: true }));
const FROZEN = '2026-05-10T12:00:00.000Z';

interface SiteSpec { site_id: string; site_type: string; city: string; region: string; country: string; domain: string }
const CONTROL_CONFIG = JSON.parse(readFileSync(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'), 'utf8')) as {
  geography: { region: string };
  sites: Array<{ site_id: string; region?: string }>;
};
const controlSite = (siteId: string): { site_id: string; region?: string } => {
  const site = CONTROL_CONFIG.sites.find((s) => s.site_id === siteId);
  if (site === undefined) throw new Error('CONFIG_SITE_MISSING: ' + siteId);
  return site;
};
const SITES: SiteSpec[] = ([
  { site_id: 'site-1', site_type: 'partner_business', city: 'Tucson', country: 'US', domain: 'valleyrouteplumbing.example' },
  { site_id: 'site-2', site_type: 'review_or_comparison', city: 'Tucson', country: 'US', domain: 'tucsonplumbingscout.example' },
  { site_id: 'site-3', site_type: 'info_or_blog', city: 'Albuquerque', country: 'US', domain: 'riograndepipenotes.example' },
  { site_id: 'site-4', site_type: 'local_qa', city: 'Albuquerque', country: 'US', domain: 'abqplumbinganswers.example' }
] as Array<Omit<SiteSpec, 'region'>>).map((s) => ({ ...s, region: siteRegion(controlSite(s.site_id), CONTROL_CONFIG.geography.region) }));

type StepKind = 'script' | 'model' | 'external';
type StepRun = 'real' | 'recorded' | 'fixture';
export interface StepRow { id: string; kind: StepKind; run: StepRun; status: 'pass' | 'fail'; detail: string; duration_ms: number }


const sha256 = (input: string | Uint8Array) => createHash('sha256').update(input).digest('hex');
const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const writeJson = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };

const walk = (root: string, base = ''): string[] =>
  !existsSync(root) ? [] : readdirSync(root, { withFileTypes: true }).flatMap((e) => {
    const p = join(root, e.name);
    return e.isDirectory() ? walk(p, join(base, e.name)) : statSync(p).isFile() ? [join(base, e.name)] : [];
  });

const copyTree = (src: string, dst: string) => {
  for (const rel of walk(src)) {
    mkdirSync(dirname(join(dst, rel)), { recursive: true });
    copyFileSync(join(src, rel), join(dst, rel));
  }
};

// ---------- schema validation ----------

let ajvMod: any = null;
let addFormatsMod: any = null;
const validatorCache = new Map<string, (v: unknown) => boolean>();
const validateSchema = (schemaPath: string, value: unknown, label: string): string => {
  ajvMod = ajvMod ?? new (require('ajv/dist/2020').default)({ allErrors: true, strict: false });
  addFormatsMod = addFormatsMod ?? require('ajv-formats').default;
  if (!validatorCache.has(schemaPath)) {
    const a = new (require('ajv/dist/2020').default)({ allErrors: true, strict: false });
    addFormatsMod(a);
    validatorCache.set(schemaPath, a.compile(readJson<object>(schemaPath)));
  }
  const ok = validatorCache.get(schemaPath)!(value);
  if (!ok) throw new Error('SCHEMA_VALIDATION_FAILED: ' + label + ' vs ' + schemaPath);
  return label;
};

const S = (...segs: string[]) => join(REPO, '.claude', ...segs);
const SKILL_SCHEMAS = {
  persona: S('skills', 'arch-define-entity', 'data', 'persona.schema.json'),
  sitemap: S('skills', 'arch-differentiate-satellite-anatomy', 'data', 'sitemap.schema.json'),
  providers: S('skills', 'arch-discover-providers', 'schemas', 'providers.schema.json'),
  imageManifest: S('skills', 'design-bootstrap-image-slots', 'schemas', 'image-manifest.schema.json'),
  pageSchema: S('skills', 'arch-discover-page-schema', 'schema.schema.json'),
  satelliteTokens: S('workspaces', 'seo', 'satellite-network', 'schemas', 'satellite-tokens.schema.json'),
  networkConfig: S('workspaces', 'seo', 'satellite-network', 'schemas', 'satellite-network-config.schema.json'),
  ledger: S('workspaces', 'seo', 'satellite-network', 'schemas', 'ledger.schema.json'),
  dilutors: S('skills', 'write-network-link-plan', 'dilutors.schema.json'),
  frontmatter: S('skills', 'write-satellite-content', 'data', 'page-frontmatter.schema.json'),
  purchaseLog: S('skills', 'dev-cf-domain-purchase', 'data', 'purchase-log.schema.json')
};

// ---------- run context ----------

export interface Ctx {
  runRoot: string;
  artifactRoot: string;
  controlRoot: string;
  report: StepRow[];
}
type RunCtx = Ctx;

// Exported step contract for the negative suite (plan Implementation notes).
// run.paths lists repo-relative fixture sources a recorded or fixture step
// copies in.
// group/network annotate the homepage-chain steps: group selects the phase
// lane for runPhases, network names the second seeded network they operate on.
export interface FixtureStep {
  name: string;
  kind: 'script' | 'model' | 'external';
  run: { mode: 'real' } | { mode: 'recorded'; paths: string[] } | { mode: 'fixture'; paths: string[] };
  group?: string;
  network?: string;
  reads: string[];
  writes: string[];
}

const siteRoot = (ctx: RunCtx, s: SiteSpec) => join(ctx.artifactRoot, s.site_id);
const siteFixture = (s: SiteSpec) => join(FIXTURE_ROOT, 'sites', s.site_id);
const copyRecorded = (ctx: RunCtx, s: SiteSpec, subdir: string) => {
  copyTree(join(siteFixture(s), subdir), join(siteRoot(ctx, s), subdir));
  return subdir + ' copied for ' + s.site_id;
};

// ---------- recorded tool outputs (audit inputs; generated per run like run-fixtures) ----------

const slugForFile = (dist: string, filePath: string): string => {
  const rel = filePath.slice(dist.length + 1).replace(/\\/g, '/').replace(/\/index\.html$/, '').replace(/\.html$/, '');
  return rel === 'index' || rel.length === 0 ? 'index' : rel;
};

const writeToolEvidence = async (siteDir: string, evidenceDir: string, config: Record<string, unknown>) => {
  const auditCore = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'));
  const sampled = auditCore.sampledPageFiles(siteDir, config);
  const dist = join(siteDir, '07-build', 'dist');
  mkdirSync(evidenceDir, { recursive: true });
  // design-tokens (theme_mode) decides the contrast scheme set: 'both' runs
  // light and dark passes, 'dark' runs dark only, 'light' runs light only.
  const tokens = readFileSync(join(siteDir, '05-design-system', 'tokens.yaml'), 'utf8');
  const themeMode = (tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? 'light');
  const schemes = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
  const lighthouse = {
    pages: sampled.map((f: string) => ({
      path: slugForFile(dist, f),
      scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 }
    }))
  };
  const contrast = {
    pages: sampled.flatMap((f: string) => schemes.map((scheme) => ({
      path: slugForFile(dist, f),
      scheme,
      records: [{
        selector: '.text-role-body',
        excerpt: 'sample text',
        foreground: '#1F2937',
        fontSizePx: 16,
        fontWeight: 400,
        opacity: 1,
        backgrounds: [{ selector: 'body', color: '#FAF6EF', image: 'none', opacity: 1 }]
      }]
    })))
  };
  writeJson(join(evidenceDir, 'lighthouse.json'), lighthouse);
  writeJson(join(evidenceDir, 'contrast.json'), contrast);
  writeJson(join(evidenceDir, 'exiftool.json'), { images: [] });
  return evidenceDir;
};

export const execProviderBuild = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'build-providers.ts'));
  const hashMod = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hash-canonical.ts'));
  const observations = readJson(join(FIXTURE_ROOT, '00-network', 'provider-observations.json'));
  const ranking = readJson(join(FIXTURE_ROOT, '00-network', 'operator-ranking.json'));
  const config = readJson<any>(join(ctx.controlRoot, 'satellite-network-config.json'));
  const file = mod.buildProviders(observations, config, { minProviders: 8, operatorRanking: ranking });
  const out = join(ctx.artifactRoot, '00-network', 'providers.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, hashMod.stableJsonForHash(file), 'utf8');
  validateSchema(SKILL_SCHEMAS.providers, file, '00-network/providers.json');
  return file.geographies.length + ' geography, ' + file.geographies[0].providers.length + ' providers';
};

export const execPoolBuild = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'build-pools.ts'));
  const outputDir = join(ctx.artifactRoot, '00-network');
  const config = join(ctx.controlRoot, 'satellite-network-config.json');
  // research-worker-commands cutover: the script refuses path arguments
  // outside the run root, so every input is the copy seedRun staged inside
  // the run root, never the repo fixture path.
  const observations = join(ctx.artifactRoot, '00-network', 'pool-observations.json');
  const invoke = async (argv: string[], out: string[]): Promise<{ code: number; stderr: string }> => {
    const errs: string[] = [];
    const code = await mod.main(argv, (chunk: string) => out.push(chunk), (chunk: string) => errs.push(chunk));
    return { code, stderr: errs.join('').trim() };
  };
  const wrote: string[] = [];
  const buildArgv = ['--network-config', config, '--observations', observations, '--output-dir', outputDir];
  const build = await invoke(buildArgv, wrote);
  if (build.code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + build.code + ' ' + build.stderr);
  // The hand-written About titles freeze next, as discovery/about-titles does.
  const titles = await invoke(['--about-titles', join(ctx.artifactRoot, '00-network', 'about-titles-research.json'), '--network-config', config, '--output-dir', outputDir], []);
  if (titles.code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + titles.code + ' ' + titles.stderr);
  // The plain build is a stock freeze; the hand-written whole-kind judgments
  // then run the draw gate and freeze pools/topic-ownership.json.
  const owned = await invoke([...buildArgv, '--ownership', join(ctx.artifactRoot, '00-network', 'topic-ownership-judgments.json')], []);
  if (owned.code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + owned.code + ' ' + owned.stderr);
  // execDilutorFit seeds the eligibility artifact after this step, so --check
  // reports MISSING dilutor-eligibility.json (exit 4) here: the pool bytes are
  // the ones execDilutorFitAssert and runPlan later read.
  const check = await invoke(['--network-config', config, '--output-dir', outputDir, '--check', '--pages', 'plan'], []);
  if (check.code !== 0 && check.code !== 4) throw new Error('BUILD_POOLS_FAILED: exit ' + check.code + ' ' + check.stderr);
  return wrote.length + ' pool files + citations.json';
};

export const execNetworkInit = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'init.ts'));
  const ledgerLib = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'hosting-ledger', 'index.ts'));
  const config = readJson<{ infrastructure?: { cf_hosting_pool?: Array<{ cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }> } }>(join(ctx.controlRoot, 'satellite-network-config.json'));
  const hosting = ledgerLib.memoryHostingLedger();
  await hosting.ensureSchema();
  for (const entry of config.infrastructure?.cf_hosting_pool ?? []) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'fixture', ?)",
      [entry.account_id, entry.cf_hosting_label, entry.account_id_env, entry.api_token_env, FROZEN]
    );
  }
  const ledgerPath = await mod.runInit({
    config: join(ctx.controlRoot, 'satellite-network-config.json'),
    controlRoot: ctx.controlRoot,
    artifactRoot: ctx.artifactRoot,
    now: FROZEN
  }, { hosting, networkKey: 'fixture/repo/' + NETWORK_ID, earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) });
  const ledger = readJson<any>(ledgerPath);
  return 'ledger ' + ledger._schema_version + ', ' + ledger.sites.length + ' sites planned';
};

export const execDilutorFit = async (ctx: RunCtx, pages: 'plan' | 'recorded' = 'plan'): Promise<string> => {
  const net00 = join(ctx.artifactRoot, '00-network');
  const eligibilityPath: string = join(net00, 'dilutor-eligibility.json');
  if (existsSync(eligibilityPath)) return 'recorded eligibility: ' + eligibilityPath;
  const { boundFitInput, writeJsonFile } = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'dilutor-fit.ts'));
  const { buildEligibilityFile } = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'dilutor-contract.ts'));
  const bound = await boundFitInput(join(ctx.controlRoot, 'satellite-network-config.json'), net00, join(ctx.controlRoot, 'ledger.json'), pages);
  const eligible = bound.input.citations.map((citation: { url: string }) => citation.url);
  const file = buildEligibilityFile(
    { pages: bound.input.pages.map((page: { site_id: string; slug: string }) => ({ site_id: page.site_id, slug: page.slug, eligible })) },
    bound.input, FROZEN, bound.networkId
  );
  writeJsonFile(eligibilityPath, file);
  return 'eligible pages: ' + file.pages.length;
};

export const execDilutorFitAssert = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'dilutor-contract.ts'));
  const file = join(ctx.artifactRoot, '00-network', 'dilutor-eligibility.json');
  if (!existsSync(file)) throw new Error('ELIGIBILITY_MISSING: ' + file);
  const doc = mod.loadDilutorEligibility(file);
  const { boundFitInput } = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'dilutor-fit.ts'));
  const bound = await boundFitInput(join(ctx.controlRoot, 'satellite-network-config.json'), join(ctx.artifactRoot, '00-network'), join(ctx.controlRoot, 'ledger.json'), 'recorded');
  mod.assertFitCurrent(doc, {
    configHash: bound.input.binding.config_sha256,
    pagesHash: bound.input.binding.pages_sha256,
    citationsSha256: bound.input.binding.citations_sha256
  });
  const eligible: Map<string, Set<string>> = mod.eligibleBySlug(doc);
  for (const site of SITES) {
    const dilutors = readJson<import('../../../../skills/arch-plan-satellite-network/scripts/link-allocator').DilutorsFile>(join(siteRoot(ctx, site), '04-content', 'dilutors.json'));
    for (const page of dilutors.pages) {
      const key: string = site.site_id + '/' + page.slug;
      for (const entry of page.dilutors) {
        if (!eligible.get(key)?.has(entry.url)) throw new Error('DILUTOR_FIT_INELIGIBLE: ' + key + ': ' + entry.url);
      }
    }
  }
  return 'eligibility ' + doc.pages.length + ' pages, binding ' + doc.binding.config_sha256.slice(0, 12);
};

// The research facts stage: absent topic-facts.json freezes the committed
// fixture captures and judgments through the producer's --freeze, then the real
// --check verdict gates the artifact (topic-facts plan D7). A staged bound
// artifact is reused verbatim.
export const execTopicFacts = async (ctx: RunCtx, pages: 'plan' | 'recorded' = 'plan'): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'topic-facts.ts'));
  const net00 = join(ctx.artifactRoot, '00-network');
  const factsPath = join(net00, 'topic-facts.json');
  const config = join(ctx.controlRoot, 'satellite-network-config.json');
  const invoke = async (argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> => {
    const out: string[] = [];
    const errs: string[] = [];
    const code = await mod.main(argv, (chunk: string) => out.push(chunk), (chunk: string) => errs.push(chunk));
    return { code, stdout: out.join(''), stderr: errs.join('') };
  };
  const verdict = async (): Promise<string> => {
    const check = await invoke(['--check', '--network-config', config, '--output-dir', net00, '--pages', pages]);
    if (check.code !== 0) throw new Error('TOPIC_FACTS_CHECK: ' + (check.stdout + check.stderr).trim());
    return check.stdout.trim();
  };
  if (existsSync(factsPath)) return 'reused ' + await verdict();
  const freeze = await invoke([
    '--freeze', '--network-config', config, '--output-dir', net00,
    '--judgments', join(net00, 'topic-facts-judgments.json'), '--now', FROZEN, '--pages', pages
  ]);
  if (freeze.code !== 0) throw new Error('TOPIC_FACTS_FREEZE: ' + freeze.stderr.trim());
  return 'froze ' + await verdict();
};

export const execNetworkPlan = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'network-plan.ts'));
  await execDilutorFit(ctx, 'plan');
  await execTopicFacts(ctx, 'plan');
  const ledgerPath = await mod.runPlan({
    config: join(ctx.controlRoot, 'satellite-network-config.json'),
    controlRoot: ctx.controlRoot,
    artifactRoot: ctx.artifactRoot,
    now: FROZEN
  });
  const ledger = readJson<any>(ledgerPath);
  const entry = ledger.phase_log[ledger.phase_log.length - 1];
  return entry.status + ', ' + entry.deliverables.length + ' deliverables';
};

// D13: persona files are network-plan output; this step is the downstream
// consumer's schema check on them, not the producer.
export const execPersonas = async (ctx: RunCtx): Promise<string> => {
  const names: string[] = [];
  for (const s of SITES) {
    const persona = readJson<any>(join(siteRoot(ctx, s), '01-persona', 'persona.json'));
    validateSchema(SKILL_SCHEMAS.persona, persona, s.site_id + ' persona');
    names.push(persona.brand_archetype + '/' + persona.temperament);
  }
  return names.join(', ');
};

// D13: sitemaps are network-plan output; this step re-validates persona
// vocabulary and sitemap structure like the downstream sitemap consumer.
export const execSitemaps = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-differentiate-satellite-anatomy', 'scripts', 'generate-sitemap.ts'));
  const personaMod = await import(join(REPO, '.claude', 'skills', 'arch-define-entity', 'scripts', 'generate-persona.ts'));
  const counts: string[] = [];
  for (const s of SITES) {
    const persona = readJson<any>(join(siteRoot(ctx, s), '01-persona', 'persona.json'));
    if (typeof persona.persona_id !== 'string' || persona.persona_id.length === 0) {
      throw new mod.SitemapGenerationError('INVALID_PERSONA', { persona_path: join(siteRoot(ctx, s), '01-persona', 'persona.json'), reason: 'persona_id' });
    }
    if (typeof persona.brand_archetype !== 'string' || persona.brand_archetype.length === 0) {
      throw new mod.SitemapGenerationError('INVALID_PERSONA', { persona_path: join(siteRoot(ctx, s), '01-persona', 'persona.json'), reason: 'brand_archetype' });
    }
    if (!(personaMod.BRAND_ARCHETYPES as readonly string[]).includes(persona.brand_archetype)) {
      throw new mod.SitemapGenerationError('INVALID_PERSONA', { persona_path: join(siteRoot(ctx, s), '01-persona', 'persona.json'), reason: persona.brand_archetype });
    }
    const sitemap = readJson<any>(join(siteRoot(ctx, s), '03-ia', 'sitemap.json'));
    validateSchema(SKILL_SCHEMAS.sitemap, sitemap, s.site_id + ' sitemap');
    counts.push(s.site_id + '=' + sitemap.pages.length);
  }
  return counts.join(' ');
};

export const execImageBootstrap = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'design-bootstrap-image-slots', 'scripts', 'run-bootstrap.mjs'));
  for (const s of SITES) {
    const root = siteRoot(ctx, s);
    // slot-plan.json is network-plan output (D13); runBootstrap consumes it.
    await mod.runBootstrap({
      persona_path: join(root, '01-persona', 'persona.json'),
      page_schema_path: join(root, '02-schema', 'schema.json'),
      design_tokens_path: join(root, '05-design-system', 'tokens.yaml'),
      geography: s.city + ', ' + s.region,
      output_path: root
    });
    const manifest = readJson<any>(join(root, '06-images', 'image-manifest.json'));
    validateSchema(SKILL_SCHEMAS.imageManifest, manifest, s.site_id + ' image-manifest');
  }
  return 'manifests x' + SITES.length;
};

export const execWeaveCopy = async (ctx: RunCtx): Promise<string> => {
  let pages = 0;
  const yamlMod = await import('js-yaml');
  for (const s of SITES) {
    copyRecorded(ctx, s, '04-content');
    const contentDir = join(siteRoot(ctx, s), '04-content');
    rebuildSessionBodies(contentDir);
    for (const rel of walk(join(siteRoot(ctx, s), '04-content', 'pages'))) {
      const raw = readFileSync(join(siteRoot(ctx, s), '04-content', 'pages', rel), 'utf8');
      const fm = raw.split('\n---\n')[0].replace(/^---\n/, '');
      validateSchema(SKILL_SCHEMAS.frontmatter, yamlMod.load(fm), s.site_id + '/' + rel);
      pages += 1;
    }
  }
  return pages + ' pages + manifests';
};

export const execAuditSites = async (ctx: RunCtx): Promise<string> => {
  // dilutor-liveness: manifests cite recorded public dilutor URLs; the fixture
  // config rebases the probe origin onto this loopback stub so the real check
  // runs over controlled answers.
  const { ensureDilutorLivenessStub } = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'test', 'dilutor-liveness-stub.ts'));
  ensureDilutorLivenessStub();
  const mod = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'));
  const buildRecord = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'build-record.ts'));
  const config = readJson<any>(join(ctx.controlRoot, 'satellite-network-config.json'));
  const ledger = readJson<any>(join(ctx.controlRoot, 'ledger.json'));
  const results: string[] = [];
  for (const s of SITES) {
    // The 0.4.0 ledger puts this fixture under the renderer contract: the audit
    // requires 07-build/build-record.json, so the build step writes a real one.
    const site = ledger.sites.find((entry: any) => entry.site_id === s.site_id);
    const siteUrl = 'https://' + site.domain.name;
    await buildRecord.writeBuildRecord(siteRoot(ctx, s), {
      _schema_version: '1.0.0',
      site_id: s.site_id,
      // Recorded dists ship from the current frozen renderer; keep the stub
      // record on the same version or the audit's pin check drifts per bump.
      renderer_version: (await import(join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'render-sites.ts'))).RENDERER_VERSION,
      site_url: siteUrl,
      dist_tree_hash: await (await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'tree-hash.ts'))).treeHash(join(siteRoot(ctx, s), '07-build', 'dist'), []),
      input_hashes: await buildRecord.currentBuildInputHashes(siteRoot(ctx, s)),
    });
    const evidenceDir = await writeToolEvidence(siteRoot(ctx, s), join(ctx.runRoot, '.fixture-evidence', s.site_id), config);
    const readiness = await mod.runPerSite({
      $schema: 'handoff-v1',
      inputs: {
        mode: 'per-site', site_id: s.site_id, network_id: NETWORK_ID,
        site_root: siteRoot(ctx, s),
        network_config_path: join(ctx.controlRoot, 'satellite-network-config.json'),
        ledger_path: join(ctx.controlRoot, 'ledger.json'),
        lighthouse_recorded_output: join(evidenceDir, 'lighthouse.json'),
        contrast_recorded_output: join(evidenceDir, 'contrast.json'),
        exiftool_recorded_output: join(evidenceDir, 'exiftool.json'),
        frozen_time_iso: FROZEN
      },
      outputs: {
        log_path: join(siteRoot(ctx, s), '08-audit', 'audit.log.json'),
        site_audit_dir: join(siteRoot(ctx, s), '08-audit')
      }
    });
    results.push(s.site_id + ':' + readiness.overall_status);
  }
  return results.join(' ');
};

export const execNetworkComparison = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'));
  const result = await mod.runNetworkComparison({
    $schema: 'handoff-v1',
    inputs: {
      mode: 'network-comparison', network_id: NETWORK_ID,
      network_root: ctx.artifactRoot,
      network_config_path: join(ctx.controlRoot, 'satellite-network-config.json'),
      ledger_path: join(ctx.controlRoot, 'ledger.json'),
      payload_paths: SITES.map((s) => join(siteRoot(ctx, s), '08-audit', 'per-site-comparison-payload.json')),
      frozen_time_iso: FROZEN
    },
    outputs: {
      network_dir: join(ctx.artifactRoot, '09-network'),
      log_path: join(ctx.artifactRoot, '09-network', 'network-audit.log.json')
    }
  }) as { overall_status: string };
  return 'network comparison ' + result.overall_status;
};

// The 0.4.0 ledger puts the human gate on the renderer contract: approval
// requires fresh captured reviews plus the envelope, so this step runs the
// review phase for real — stub captures, schema-valid site reviews bound to
// current hashes, the repairs envelope, and the site-render receipt approval
// compares against the live dist.
export const execRenderedReview = async (ctx: RunCtx): Promise<string> => {
  const capture = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'satellite-site-capture.ts'));
  const records = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'satellite-review-records.ts'));
  const treeMod = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'tree-hash.ts'));
  const ledgerMod = await import(join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'scripts', 'satellite-ledger.ts'));
  const REGIONS = ['chrome', 'main'];
  const roots = SITES.map((s) => siteRoot(ctx, s));
  const manifests: Record<string, string> = {};
  for (const [index, s] of SITES.entries()) {
    manifests[s.site_id] = await capture.captureSite(roots[index], null);
  }
  const manifestHash = (siteId: string) => sha256(readFileSync(manifests[siteId]));
  const sitemapKinds: Record<string, string[]> = {};
  for (const [index, s] of SITES.entries()) {
    const pages = await capture.readSitemap(roots[index], s.site_id) as Array<{ page_kind: string }>;
    sitemapKinds[s.site_id] = [...new Set(pages.map((page: { page_kind: string }) => page.page_kind))];
  }
  for (const s of SITES) {
    await ledgerMod.appendPhaseLog(NETWORK_ID, {
      phase: 'site-render',
      site_id: s.site_id,
      started_at: FROZEN,
      completed_at: FROZEN,
      status: 'completed',
      input_hash: 'fixture',
      output_hash: await treeMod.treeHash(join(siteRoot(ctx, s), '07-build', 'dist'), []),
      deliverables: [],
      error: null
    });
  }
  for (const s of SITES) {
    const root = siteRoot(ctx, s);
    const manifest = readJson<any>(manifests[s.site_id]);
    const p1 = manifest.pages.flatMap((page: any) => page.captures.map((entry: any) => ({
      url_path: page.url_path,
      width: entry.width,
      state: entry.state,
      result: 'pass',
      evidence: [{ capture_path: '08-review/capture/' + entry.png, selector: null, note: 'fixture capture' }]
    })));
    await records.writeSiteReview(root, {
      _schema_version: '1.0.0',
      site_id: s.site_id,
      build_record_hash: sha256(readFileSync(join(root, '07-build', 'build-record.json'))),
      dist_tree_hash: await treeMod.treeHash(join(root, '07-build', 'dist'), []),
      capture_manifest_hash: manifestHash(s.site_id),
      review_session_id: 'fixture-' + s.site_id,
      p1,
      result: 'pass',
      findings: []
    });
  }
  const p2Coverage = SITES.flatMap((a, i) => SITES.slice(i + 1).flatMap((b) =>
    sitemapKinds[a.site_id]
      .filter((kind) => sitemapKinds[b.site_id].includes(kind))
      .flatMap((kind) => REGIONS.map((region) => ({
        sites: [a.site_id, b.site_id],
        page_kind: kind,
        region,
        covered_by: a.site_id
      })))));
  writeJson(join(ctx.artifactRoot, '08-review', 'repairs.json'), {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + NETWORK_ID,
    units_per_batch: 10,
    gate_handoff_id: 'network-human-gate',
    repairs: [],
    review_results: SITES.map((s) => {
      const root = siteRoot(ctx, s);
      return {
        site_id: s.site_id,
        result: 'pass',
        evidence_path: s.site_id + '/08-review/site-review.json',
        build_record_hash: sha256(readFileSync(join(root, '07-build', 'build-record.json'))),
        dist_tree_hash: readJson<any>(join(root, '08-review', 'site-review.json')).dist_tree_hash,
        capture_manifest_hash: manifestHash(s.site_id)
      };
    }),
    p2_coverage: p2Coverage
  });
  return 'rendered review x' + SITES.length;
};

const execStatusReport = (outputName: string) => async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'cast-satellite-status-report', 'scripts', 'run-per-network.ts'));
  const result = mod.runPerNetwork({
    $schema: 'handoff-v1',
    inputs: {
      network_id: NETWORK_ID,
      network_root: ctx.artifactRoot,
      network_config_path: join(ctx.controlRoot, 'satellite-network-config.json'),
      ledger_path: join(ctx.controlRoot, 'ledger.json'),
      frozen_time_iso: FROZEN
    },
    outputs: {
      output_path: join(ctx.artifactRoot, outputName),
      log_path: join(ctx.artifactRoot, '09-network', outputName + '.log.json')
    }
  });
  return 'wrote ' + outputName;
};

export const execPreapprovalStatus = execStatusReport('STATUS-preapproval.html');
export const execStatusAndDrip = execStatusReport('STATUS.html');

export const execGate = async (ctx: RunCtx): Promise<string> => {
  const hooks = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hook-state.ts'));
  const hookPaths = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'paths.ts'));
  const phaseActor = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'phase-actor.ts'));
  const gate = await import(join(REPO, '.claude', 'skills', 'admin-satellite-approve', 'scripts', 'resolve-gate.ts'));
  // The renderer approval binds each site's assigned hosting account; the
  // fixture control config carries its own pool from init on, so the gate
  // reads the frozen labels without any config mutation. The v2 approve needs
  // a resolvable effective phase (bound state.md at the gate) and a stamped
  // operator prompt; the real UserPromptSubmit hook stamps the armed gate.
  const phaseIndex = (phaseActor.parseBlueprintPhases('seo/satellite-network-v2') ?? [])
    .findIndex((phase: { name: string }) => phase.name === 'network-human-gate');
  if (phaseIndex < 0) throw new Error('satellite-network-v2 has no network-human-gate phase');
  mkdirSync(join(ctx.runRoot, '.spec', 'orchestrator'), { recursive: true });
  writeFileSync(join(ctx.runRoot, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
  mkdirSync(join(ctx.runRoot, '.spec', 'workspaces', 'seo', 'orchestrator'), { recursive: true });
  writeFileSync(join(ctx.runRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md'), [
    '---',
    'mode: blueprint',
    'blueprint: satellite-network-v2',
    'phase: network-human-gate',
    'current_phase_index: ' + phaseIndex,
    'phase_entered_at: ' + Date.now(),
    'blueprint_bindings:',
    '  network_id: ' + NETWORK_ID,
    '---',
    ''
  ].join('\n'));
  hookPaths.resetWorkspaceCache();
  hooks.setCheckpointGate({ blueprint: 'satellite-network-v2', phase: 'network-human-gate', phaseIndex, skill: 'manual', approvalSkill: 'admin-satellite-approve' });
  const stamped = spawnSync('bun', [join(REPO, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts')], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'fixture-network', prompt: 'approve the network' }),
    cwd: ctx.runRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: ctx.runRoot, TAMDOMA_TEST_SPEC_ROOT: join(ctx.runRoot, '.spec') },
    encoding: 'utf8'
  });
  if (stamped.status !== 0) {
    throw new Error('prompt stamp failed (exit ' + stamped.status + '): ' + stamped.stderr.toString());
  }
  await gate.approveSatelliteGate(NETWORK_ID, FROZEN, { max_network_spend: 500, max_account_spend: 200 },
    { kind: 'stamp', stampedGate: hooks.readHookState(true).checkpoint_gate },
    { earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) });
  return 'gate approved';
};

export const execDomainPurchase = async (ctx: RunCtx): Promise<string> => {
  const ledger = await import(join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'scripts', 'satellite-ledger.ts'));
  for (const s of SITES) {
    const artifact = readJson<any>(join(siteFixture(s), '08-domain', 'domain-purchase.json'));
    validateSchema(SKILL_SCHEMAS.purchaseLog, artifact, s.site_id + ' domain-purchase');
    copyRecorded(ctx, s, '08-domain');
    await ledger.writeSiteDomain(NETWORK_ID, s.site_id, { mode: 'new', name: s.domain, status: 'purchased' }, FROZEN);
  }
  return 'purchased x' + SITES.length;
};

export const execDeployPrep = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'dev-cf-workers-deploy', 'scripts', 'deploy-core.ts'));
  const ledger = readJson<any>(join(ctx.controlRoot, 'ledger.json'));
  // runPrep reads the deploy account registry at the spec root derived from
  // each handoff's project_config_path and requires account_label to exist
  // and workers_dev_url to host-match <worker.name>.<subdomain>.workers.dev.
  const registryPath = join(ctx.runRoot, 'seo', 'satellite-network', 'shared', 'infrastructure', 'deploy-accounts.yaml');
  mkdirSync(dirname(registryPath), { recursive: true });
  writeFileSync(registryPath, [
    '_schema_version: "1.0.0"',
    'accounts:',
    '  - label: cf-fixture-a',
    '    cf_account_id_env: CF_FIXTURE_ACCOUNT_ID',
    '    cf_api_token_env: CF_FIXTURE_API_TOKEN',
    '    github_owner: fixture-org',
    '    github_provider_account_id: "fixture-1"',
    '    workers_dev_subdomain: fixture',
    '',
  ].join('\n'));
  for (const s of SITES) {
    // site_url comes from the ledger's planned domain name (D13), not the config.
    const site = ledger.sites.find((entry: any) => entry.site_id === s.site_id);
    const canonicalHost = ('https://' + site.domain.name).replace(/^https:\/\//, '').replace(/\/$/, '');
    const rel = 'seo/satellite-network/' + NETWORK_ID + '/' + s.site_id;
    const handoffPath = '.handoffs/deploy-prep-' + s.site_id + '.json';
    writeJson(join(ctx.runRoot, handoffPath), {
      $schema: 'handoff-v1',
      id: 'deploy-prep-' + s.site_id,
      inputs: {
        deploy_action: 'prep',
        project_root: rel + '/07-project',
        project_config_path: rel + '/09-deploy/project-config.yaml',
        workspace: 'seo',
        account_label: 'cf-fixture-a',
        repo_owner: 'fixture-org',
        repo_name: 'fx-' + s.site_id,
        repo_id: 'R_fixture_' + s.site_id,
        worker_name: NETWORK_ID + '-' + s.site_id,
        production_branch: 'main',
        compatibility_date: '2026-05-09',
        build_command: 'npm run build',
        output_dir: 'dist',
        workers_dev_url: 'https://' + NETWORK_ID + '-' + s.site_id + '.fixture.workers.dev',
        zone_id: 'zone-fixture',
        custom_domains: [canonicalHost],
        canonical_host: canonicalHost
      },
      outputs: { log_path: rel + '/09-deploy/prep.log' }
    });
    await mod.runPrep(handoffPath);
  }
  return 'prep x' + SITES.length;
};

const TOKENS_CLI = join(REPO, '.claude', 'skills', 'design-create-design-system', 'scripts', 'generate-satellite-tokens.ts');

const execDesignSystem = (ctx: RunCtx): string => {
  const proc = Bun.spawnSync({ cmd: ['bun', TOKENS_CLI, ctx.artifactRoot], stdout: 'pipe', stderr: 'pipe' });
  if (proc.exitCode !== 0) {
    throw new Error('generate-satellite-tokens failed (' + proc.exitCode + '): ' + new TextDecoder().decode(proc.stderr));
  }
  const yaml = require('js-yaml');
  return SITES.map((s) => {
    validateSchema(SKILL_SCHEMAS.satelliteTokens, yaml.load(readFileSync(join(siteRoot(ctx, s), '05-design-system', 'tokens.yaml'), 'utf8')), s.site_id + ' tokens');
    return s.site_id;
  }).join(' ');
};

// The recorded build ships under the ledger's planned domain name; the
// site-address binding proof lives in dev-render-satellite's
// site-address-binding.test.ts (lean-tests satellite-spine-trim D3/R1).
const execBuild = (ctx: RunCtx): string => SITES.map((s) => {
  copyRecorded(ctx, s, '07-build');
  copyRecorded(ctx, s, '07-project');
  return s.site_id;
}).join(' ');

// ---------- homepage chain (plan D9) ----------

// The homepage chain replays committed fixtures plus one paid s1 recording
// on a second seeded network under the same run root. Every chain step seeds
// the network from the committed homepage-chain/seed tree; a missing
// recording or fixture fails the step loudly (a missing recording fails,
// never skips), and the review legs replay the committed
// homepage-chain/review/ fixtures through the real verify.
export const CHAIN_NETWORK_ID = 'homepage-chain-2026-q4';
export const CHAIN_SEED = join(FIXTURE_ROOT, 'homepage-chain', 'seed');
const CHAIN_HOME = join(FIXTURE_ROOT, 'homepage-chain');
const CHAIN_RECORDINGS = join(CHAIN_HOME, 'recordings');
export const CHAIN_SITE_PACKAGES = join(CHAIN_HOME, 'site-packages');
const CHAIN_DESIGN_PLAN = join(CHAIN_HOME, 'design-plan');
const CHAIN_REVIEW_FIXTURES = join(CHAIN_HOME, 'review');
export const chainRoot = (ctx: RunCtx): string => join(ctx.runRoot, 'seo', 'satellite-network', CHAIN_NETWORK_ID);
const chainControl = (ctx: RunCtx): string => join(ctx.runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', CHAIN_NETWORK_ID);
const chainStage = (name: string): string => join(CHAIN_RECORDINGS, name);

export const seedChain = (ctx: RunCtx) => {
  mkdirSync(chainControl(ctx), { recursive: true });
  copyTree(join(CHAIN_SEED, 'control'), chainControl(ctx));
  copyTree(join(CHAIN_SEED, '00-network'), join(chainRoot(ctx), '00-network'));
  copyTree(join(CHAIN_SEED, 'sites'), chainRoot(ctx));
};

export const chainConfigSites = (ctx: RunCtx): string[] =>
  readJson<{ sites: Array<{ site_id: string }> }>(join(chainControl(ctx), 'satellite-network-config.json'))
    .sites.map((site) => site.site_id);

const chainRecordingsAbsent = (): string | null =>
  existsSync(CHAIN_RECORDINGS) ? null : 'CHAIN_RECORDING_MISSING: ' + CHAIN_RECORDINGS + ' (a missing recording fails, never skips)';

// A stage's recorded site artifact sits at <stage>/<siteId>/<rel> when the
// stage is laid out per site; the flat <stage>/<siteId>-<rel-slug> spelling
// is also accepted so the replay tolerates the recorder's own layout choice.
const chainRecordedSiteFile = (stage: string, siteId: string, rel: string): string => {
  const direct = join(stage, siteId, rel);
  if (existsSync(direct)) return direct;
  const flat = join(stage, siteId + '-' + rel.replace(/\//g, '-'));
  if (existsSync(flat)) return flat;
  return direct;
};

export const execChainDisplayCopy = async (ctx: RunCtx): Promise<string> => {
  seedChain(ctx);
  for (const siteId of chainConfigSites(ctx)) {
    rebuildSessionBodies(join(chainRoot(ctx), siteId, '04-content'));
  }
  const missing = chainRecordingsAbsent();
  if (missing !== null) throw new Error(missing);
  const stage = chainStage('s1-display-copy');
  if (!existsSync(stage)) throw new Error('CHAIN_RECORDING_MISSING: ' + stage);
  const check = await import(join(REPO, '.claude', 'skills', 'write-satellite-content', 'scripts', 'check-home-display.ts'));
  const providers = join(chainRoot(ctx), '00-network', 'providers.json');
  for (const siteId of chainConfigSites(ctx)) {
    const sidecar = join('04-content', 'home-display.json');
    const src = chainRecordedSiteFile(stage, siteId, sidecar);
    if (!existsSync(src)) throw new Error('CHAIN_RECORDING_MISSING: ' + src);
    mkdirSync(dirname(join(chainRoot(ctx), siteId, sidecar)), { recursive: true });
    copyFileSync(src, join(chainRoot(ctx), siteId, sidecar));
    const code = await check.main([
      join(chainControl(ctx), 'satellite-network-config.json'),
      chainRoot(ctx),
      siteId,
      providers
    ]);
    if (code !== 0) throw new Error('CHAIN_CHECK_FAILED: check-home-display ' + siteId + ' exit ' + code);
  }
  return 'display copy x' + chainConfigSites(ctx).length;
};

// Input validation at spine start (lean-tests satellite-spine-trim T5/D9):
// the two committed chain inputs validated nowhere else in the chain — the
// hand-written design-plan directions and the seed design specs — are gated
// through the same real validators the owning steps use. The staging copies
// the committed seed into an isolated scratch root, never the run root:
// seedChain there would stage the chain control ledger before network-init
// and change the main network's hosting assignment (config hash) — the
// validators are read-only and need only the byte copies. Display sidecar
// inputs are already gated by check-home-display inside execChainDisplayCopy;
// committed inputs with no existing validator are report-listed in the leaf
// implementation report (T5), no validator is built.
export const execValidateInputs = async (ctx: RunCtx): Promise<string> => {
  const directionsSrc = join(CHAIN_DESIGN_PLAN, 'homepage-directions.json');
  if (!existsSync(directionsSrc)) throw new Error('CHAIN_INPUT_MISSING: ' + directionsSrc);
  const scratch = mkdtempSync(join(tmpdir(), 'chain-input-validate-'));
  const net = join(scratch, 'net');
  copyTree(join(CHAIN_SEED, '00-network'), join(net, '00-network'));
  copyTree(join(CHAIN_SEED, 'sites'), net);
  copyFileSync(join(CHAIN_SEED, 'control', 'satellite-network-config.json'), join(scratch, 'control-config.json'));
  copyFileSync(directionsSrc, join(net, '00-network', 'homepage-directions.json'));
  const proc = Bun.spawnSync({
    cmd: ['bun', join(REPO, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-homepage-directions.ts'), join(net, '00-network', 'homepage-directions.json'), join(scratch, 'control-config.json'), net],
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: CHAIN_STEP_LIMIT_MS
  });
  if (proc.exitCode !== 0) {
    throw new Error('CHAIN_INPUT_INVALID: check-homepage-directions exit ' + proc.exitCode + ': ' + new TextDecoder().decode(proc.stderr));
  }
  const specCheck = join(REPO, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-design-instructions.ts');
  const specsDir = join(CHAIN_SEED, '00-network', 'homepage-design-specs');
  const config = readJson<{ sites: Array<{ site_id: string }> }>(join(scratch, 'control-config.json'));
  for (const site of config.sites) {
    const specProc = Bun.spawnSync({ cmd: ['bun', specCheck, '--spec', join(specsDir, site.site_id + '.yaml')], stdout: 'pipe', stderr: 'pipe', timeout: CHAIN_STEP_LIMIT_MS });
    if (specProc.exitCode !== 0) {
      throw new Error('CHAIN_INPUT_INVALID: check-design-instructions ' + site.site_id + ' exit ' + specProc.exitCode + ': ' + new TextDecoder().decode(specProc.stderr));
    }
  }
  rmSync(scratch, { recursive: true, force: true });
  return 'chain inputs validated';
};

// Design-plan stage (site-design-contract): the committed hand-written
// widened directions stand in for the model's plan output. The fixture run
// mode names committed sources instead of recordings, and the real
// directions check gates them against the seeded sitemaps.
export const execChainDesignPlan = async (ctx: RunCtx): Promise<string> => {
  seedChain(ctx);
  const net00 = join(chainRoot(ctx), '00-network');
  const directionsSrc = join(CHAIN_DESIGN_PLAN, 'homepage-directions.json');
  if (!existsSync(directionsSrc)) throw new Error('CHAIN_RECORDING_MISSING: ' + directionsSrc);
  copyFileSync(directionsSrc, join(net00, 'homepage-directions.json'));
  const renderSites = await import(join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'render-sites.ts'));
  writeJson(join(net00, 'renderer-upgrade.json'), { to_version: renderSites.RENDERER_VERSION, site_ids: chainConfigSites(ctx) });
  const proc = Bun.spawnSync({
    cmd: ['bun', join(REPO, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'check-homepage-directions.ts'), join(net00, 'homepage-directions.json'), join(chainControl(ctx), 'satellite-network-config.json'), chainRoot(ctx)],
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: CHAIN_STEP_LIMIT_MS
  });
  if (proc.exitCode !== 0) {
    throw new Error('CHAIN_CHECK_FAILED: check-homepage-directions exit ' + proc.exitCode + ': ' + new TextDecoder().decode(proc.stderr));
  }
  const directions = readJson<Array<{ site_id: string }>>(join(net00, 'homepage-directions.json'));
  return 'directions x' + directions.length;
};

// Site-design stage (site-design-contract D7): the committed hand-written
// packages stand in for the model's site-design output. The fixture run
// mode names committed sources instead of recordings.
export const execChainSiteDesign = (ctx: RunCtx): string => {
  seedChain(ctx);
  const siteIds = chainConfigSites(ctx);
  const designRel = join('05-design-system', 'site-design');
  for (const siteId of siteIds) {
    const pkg = join(CHAIN_SITE_PACKAGES, siteId);
    if (!existsSync(pkg)) throw new Error('CHAIN_RECORDING_MISSING: ' + pkg);
    copyTree(pkg, join(chainRoot(ctx), siteId, designRel));
  }
  return 'site packages x' + siteIds.length;
};

const CHECK_SITE_DESIGN = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts');

export const execChainDesignCheck = (ctx: RunCtx): string => {
  seedChain(ctx);
  const siteIds = chainConfigSites(ctx);
  const checked: string[] = [];
  // The spawned check resolves the staged ledger/config through the
  // run root's own spec dir; bare inheritance would read the repo's.
  const childEnv = {
    ...process.env,
    CLAUDE_PROJECT_DIR: ctx.runRoot,
    TAMDOMA_TEST_SPEC_ROOT: join(ctx.runRoot, '.spec'),
    SATELLITE_REVIEW_CAPTURE_STUB: '1'
  };
  for (const siteId of siteIds) {
    const proc = Bun.spawnSync({ cmd: ['bun', CHECK_SITE_DESIGN, join(chainRoot(ctx), siteId)], env: childEnv, stdout: 'pipe', stderr: 'pipe', timeout: CHAIN_STEP_LIMIT_MS });
    if (proc.exitCode !== 0) {
      const out = (new TextDecoder().decode(proc.stdout) + new TextDecoder().decode(proc.stderr)).trim();
      throw new Error('CHAIN_DESIGN_CHECK_FAILED: ' + siteId + ' exit ' + proc.exitCode + ': ' + out);
    }
    checked.push(siteId);
  }
  // The design round's closing cross-site pass (package-text-repeat): one
  // network run over the saved packages refusing repeated literal sentences.
  const net = Bun.spawnSync({ cmd: ['bun', CHECK_SITE_DESIGN, '--network', chainRoot(ctx)], env: childEnv, stdout: 'pipe', stderr: 'pipe', timeout: CHAIN_STEP_LIMIT_MS });
  if (net.exitCode !== 0) {
    const out = (new TextDecoder().decode(net.stdout) + new TextDecoder().decode(net.stderr)).trim();
    throw new Error('CHAIN_DESIGN_CHECK_FAILED: network exit ' + net.exitCode + ': ' + out);
  }
  return 'design check x' + checked.length;
};

// The env/cwd/reset seating a chain render wave needs. audit 'recorded'
// (default) replays the committed audit-evidence set: the lighthouse pin is
// left for chainRunBuild to seat from the manifest and node_modules/.bin
// stays off PATH so a live lighthouse or blepsis can only resolve through
// the ambient PATH. audit 'live' keeps the capture pass's seating:
// node_modules/.bin prepends so the project's lighthouse entry resolves and
// the inherited pin is deleted so readiness spawns the live tool. Only the
// exiftool version stays pinned — the binary is not installed and no chain
// site carries photo evidence it would read. renderSites resolves the
// network through the repo-root cache keyed to CLAUDE_PROJECT_DIR: callers
// that run steps bare (bun test ctxFor, direct executors) leave the cache
// on a stale root, so the run-root env + cwd + reset are seated here, the
// same binding runOnce/insideRun give their callers.
export const withChainRunRoot = async <T>(ctx: RunCtx, fn: () => Promise<T>, audit: 'live' | 'recorded' = 'recorded'): Promise<T> => {
  const { ensureDilutorLivenessStub } = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'test', 'dilutor-liveness-stub.ts'));
  ensureDilutorLivenessStub();
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
  const { resetRepoRootCache } = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'repo-paths', 'index.ts'));
  const savedEnv = new Map<string, string | undefined>(['CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'PATH', 'AUDIT_SATELLITE_LIGHTHOUSE_VERSION', 'AUDIT_SATELLITE_EXIFTOOL_VERSION'].map((key) => [key, process.env[key]]));
  if (audit === 'live') {
    process.env.PATH = join(REPO, 'node_modules', '.bin') + ':' + (process.env.PATH ?? '');
    // Cleared only after savedEnv captured the caller's pin: the finally
    // restores it for the verify legs while the audited render runs the live
    // tool.
    delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  }
  const savedCwd = process.cwd();
  process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, '.spec');
  resetRepoRootCache();
  try {
    // The renderer reads cwd-relative repo assets (photos schema); seedRun
    // lays this symlink for its own callers, bare ctxFor roots need it here.
    const claudeLink = join(ctx.runRoot, '.claude');
    if (!existsSync(claudeLink)) symlinkSync(join(REPO, '.claude'), claudeLink, 'dir');
    const modulesLink = join(ctx.runRoot, 'node_modules');
    if (!existsSync(modulesLink)) symlinkSync(join(REPO, 'node_modules'), modulesLink, 'dir');
    process.chdir(ctx.runRoot);
    return await fn();
  } finally {
    process.chdir(savedCwd);
    for (const [key, saved] of savedEnv) {
      if (saved === undefined) delete process.env[key];
      else process.env[key] = saved;
    }
    resetRepoRootCache();
  }
};

// run-sites over both chain sites: the dev-source pass writes the dist the
// audit evidence samples, then the audited pass renders each package under
// the recorded renderer-upgrade pin. audit 'recorded' (default) replays the
// committed audit-evidence set: the helper materializes the package's
// tokens.yaml (the one bound input the package render writes itself,
// site-package-render.ts), rebinds every render input through the
// manifest, seats the manifest's lighthouse pin and passes the state
// directory as audit_evidence_dir. A missing set, a version drift or any
// changed input refuses before the audited render naming the capture
// command; 'live' keeps the capture run's real-tool audited pass.
// pass names which recorded dir (<pass>/<siteId>) the replay resolves.
// liveSites narrows a 'live' run to a mixed capture: only those sites spawn
// lighthouse/blepsis; the rest replay their pass dir like 'recorded'.
export const chainRunBuild = async (
  ctx: RunCtx,
  audit: 'live' | 'recorded' = 'recorded',
  pass: 'v1' | 'v2' = 'v1',
  liveSites?: string[]
): Promise<void> =>
  withChainRunRoot(ctx, async () => {
    const renderSites = await import(join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'render-sites.ts'));
    await renderSites.renderSites(CHAIN_NETWORK_ID, undefined, { dev_source: true });
    // The recorded upgrade pin predates package renders (D13): left at its
    // recorded version every package site refuses
    // SITE_PACKAGE_VERSION_UNSUPPORTED, so the audited pass re-pins
    // to_version to RENDERER_VERSION while keeping the recorded site list.
    const upgradePath = join(chainRoot(ctx), '00-network', 'renderer-upgrade.json');
    const recorded = existsSync(upgradePath) ? readJson<{ site_ids?: string[] }>(upgradePath) : {};
    const upgrade = { to_version: renderSites.RENDERER_VERSION, site_ids: recorded.site_ids ?? chainConfigSites(ctx) };
    writeJson(upgradePath, upgrade);
    const siteIds = chainConfigSites(ctx);
    const mixed = liveSites !== undefined && liveSites.length > 0 && liveSites.length < siteIds.length;
    let auditEvidenceDir: string | undefined;
    if (audit === 'recorded' || mixed) {
      // tokens.yaml is stamped from the package by the package render
      // (site-package-render.ts); the bound build_input_hashes.tokens only
      // reaches its manifest value after that write, so the input rebind
      // materializes the same deterministic bytes first.
      for (const siteId of siteIds) {
        const siteRoot = join(chainRoot(ctx), siteId);
        const pkgDir = join(siteRoot, '05-design-system', 'site-design');
        const tokensPath = join(siteRoot, '05-design-system', 'tokens.yaml');
        writeFileSync(tokensPath, sitePackageToTokensYaml(parseSitePackage(readFileSync(join(pkgDir, 'manifest.json'), 'utf8'))));
        stampTokensFile(tokensPath);
      }
      // Mixed capture: live sites are being re-collected, so replayed
      // sites only need their pass files present — the capture's own key
      // plan already decided who is live, and the old manifest is often
      // the stale thing being replaced. A pure 'recorded' run checks all.
      const boundSites = mixed ? siteIds.filter((siteId) => !liveSites!.includes(siteId)) : siteIds;
      if (mixed) {
        for (const siteId of boundSites) {
          for (const file of CHAIN_AUDIT_FILES) {
            const p = join(CHAIN_AUDIT_EVIDENCE, pass, siteId, file);
            if (!existsSync(p)) throw new Error('CHAIN_EVIDENCE_MISSING: ' + p + '; re-capture with: ' + CHAIN_AUDIT_CAPTURE);
          }
        }
      } else {
        await assertChainEvidence(ctx, boundSites, pass);
      }
      auditEvidenceDir = join(CHAIN_AUDIT_EVIDENCE, pass);
      process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = mixed
        ? await installedLighthouseVersion()
        : readJson<ChainEvidenceManifest>(CHAIN_AUDIT_MANIFEST).versions.lighthouse;
    }
    const summary = await renderSites.renderSites(CHAIN_NETWORK_ID, undefined, {
      renderer_upgrade: upgrade,
      frozen_time_iso: FROZEN,
      audit_evidence_dir: auditEvidenceDir,
      audit_evidence_except: mixed ? liveSites : undefined
    });
    if (summary.comparisonStatus !== 'pass') {
      throw new Error('CHAIN_BUILD_FAILED: network comparison ' + summary.comparisonStatus);
    }
  }, audit);

// Render-independent input construction (chain-recording-upkeep plan D4):
// builds the post-build input tree of one chain state without a render —
// seed sites + the named packages + the stamped tokens the package render
// writes + the re-pinned renderer-upgrade — so a capture can key every
// state before it renders, and tests can recompute manifest keys. Returns
// chainEvidenceInputs output keyed by site id.
export const synthesizeChainInputs = async (
  pkgBySiteId: Record<string, string>,
  runRoot: string
): Promise<Record<string, Record<string, string>>> => {
  const artifactRoot = join(runRoot, 'seo/satellite-network', CHAIN_NETWORK_ID);
  const controlRoot = join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', CHAIN_NETWORK_ID);
  copyTree(join(CHAIN_SEED, 'control'), controlRoot);
  copyTree(join(CHAIN_SEED, '00-network'), join(artifactRoot, '00-network'));
  copyTree(join(CHAIN_SEED, 'sites'), artifactRoot);
  const siteIds = chainConfigSites({ runRoot, artifactRoot, controlRoot, report: [] });
  for (const siteId of siteIds) {
    const siteRoot = join(artifactRoot, siteId);
    const pkgSrc = join(CHAIN_SITE_PACKAGES, pkgBySiteId[siteId] as string);
    const pkgDst = join(siteRoot, '05-design-system', 'site-design');
    rmSync(pkgDst, { recursive: true, force: true });
    copyTree(pkgSrc, pkgDst);
    const pkg = parseSitePackage(readFileSync(join(pkgDst, 'manifest.json'), 'utf8'));
    const tokensPath = join(siteRoot, '05-design-system', 'tokens.yaml');
    writeFileSync(tokensPath, sitePackageToTokensYaml(pkg));
    stampTokensFile(tokensPath);
    // chain-per-site-display-copy lands the recorded sidecar before the
    // audited render; build freshness hashes it (review F1), so the synth
    // tree must carry the same bytes to recompute a matching evidence key.
    const sidecarSrc = chainRecordedSiteFile(chainStage('s1-display-copy'), siteId, '04-content/home-display.json');
    if (!existsSync(sidecarSrc)) throw new Error('CHAIN_RECORDING_MISSING: ' + sidecarSrc);
    copyFileSync(sidecarSrc, join(siteRoot, '04-content', 'home-display.json'));
  }
  // chainRunBuild re-pins to_version with site_ids in config order.
  writeJson(join(artifactRoot, '00-network', 'renderer-upgrade.json'), {
    to_version: RENDERER_VERSION,
    site_ids: siteIds
  });
  return chainEvidenceInputs({ chainRoot: artifactRoot, controlRoot, siteIds, frozenTimeIso: FROZEN });
};

// ---------- recorded audit evidence ----------

const CHAIN_AUDIT_EVIDENCE = join(CHAIN_HOME, 'audit-evidence');
const CHAIN_AUDIT_MANIFEST = join(CHAIN_AUDIT_EVIDENCE, 'manifest.json');
const CHAIN_AUDIT_FILES = ['lighthouse.json', 'contrast.json', 'exiftool.json'] as const;
const CHAIN_AUDIT_CAPTURE = 'bun run chain-evidence:capture';
// Three times the measured post-change durations (implementation/report.md):
// the --child run watchdog (~24.7 s per script run under full verify → 75 s) and the
// conservative per-step checker spawn bound; the entry-level watchdog is the
// package.json `timeout` on test:satellite-fixture-network.
const CHAIN_RUN_LIMIT_S = 150;
const CHAIN_STEP_LIMIT_MS = 120_000;

// The audited pass refuses here, before any render output, when the
// committed recording set cannot stand in for this tree: a missing manifest
// or evidence file, a lighthouse/renderer/chromium version drift, or any
// bound input whose recomputed hash differs. Each site's key must match one
// manifest state whose passes serve this render pass; a matching state
// gives the pass's recorded dir <pass>/<siteId>. Returns the pass name.
const assertChainEvidence = async (ctx: RunCtx, siteIds: string[], pass: 'v1' | 'v2'): Promise<'v1' | 'v2'> => {
  const suffix = '; re-capture with: ' + CHAIN_AUDIT_CAPTURE;
  if (!existsSync(CHAIN_AUDIT_MANIFEST)) {
    throw new Error('CHAIN_EVIDENCE_MISSING: ' + CHAIN_AUDIT_MANIFEST + suffix);
  }
  const manifest = readJson<ChainEvidenceManifest>(CHAIN_AUDIT_MANIFEST);
  const lighthouseInstalled = await installedLighthouseVersion();
  if (manifest.versions.lighthouse !== lighthouseInstalled) {
    throw new Error('CHAIN_EVIDENCE_STALE: versions.lighthouse_version manifest ' + manifest.versions.lighthouse + ' != installed ' + lighthouseInstalled + suffix);
  }
  if (manifest.versions.renderer !== RENDERER_VERSION) {
    throw new Error('CHAIN_EVIDENCE_STALE: versions.renderer_version manifest ' + manifest.versions.renderer + ' != installed ' + RENDERER_VERSION + suffix);
  }
  const chromiumInstalled = (await installedChromium()).revision;
  if (manifest.versions.chromium !== chromiumInstalled) {
    throw new Error('CHAIN_EVIDENCE_STALE: versions.chromium manifest ' + manifest.versions.chromium + ' != installed ' + chromiumInstalled + suffix);
  }
  const inputs = await chainEvidenceInputs({
    chainRoot: chainRoot(ctx),
    controlRoot: chainControl(ctx),
    siteIds,
    frozenTimeIso: FROZEN
  } satisfies ChainEvidenceContext);
  const keysBySite: Record<string, string> = {};
  for (const siteId of siteIds) keysBySite[siteId] = await evidenceKeyForSite(inputs, siteId);
  const stateNames = Object.keys(manifest.states);
  for (const siteId of siteIds) {
    const serving = stateNames.filter((name) => manifest.states[name]?.site_id === siteId && manifest.states[name].passes.includes(pass));
    if (serving.some((name) => manifest.states[name].evidence_key === keysBySite[siteId])) continue;
    if (serving.length === 0) throw new Error('CHAIN_EVIDENCE_MISMATCH: ' + siteId + ': no manifest state serves ' + pass + suffix);
    const details = serving.map((name) => {
      const expected = manifest.states[name].inputs;
      const current = inputs[siteId];
      const diffs = Object.keys(current).filter((k) => expected[k] !== current[k]);
      return siteId + ' vs ' + name + ': ' + diffs.sort().join(', ');
    });
    throw new Error('CHAIN_EVIDENCE_MISMATCH: ' + details.join(' | ') + suffix);
  }
  for (const siteId of siteIds) {
    for (const file of CHAIN_AUDIT_FILES) {
      const p = join(CHAIN_AUDIT_EVIDENCE, pass, siteId, file);
      if (!existsSync(p)) throw new Error('CHAIN_EVIDENCE_MISSING: ' + p + suffix);
    }
  }
  return pass;
};

// Summary `tool_checks`: the audited chain replays the committed recording
// set, so each audited tool reports the set, the manifest's last capture
// date and each state's own capture date instead of a live version string.
export const toolChecksSummary = (): Record<'lighthouse' | 'blepsis' | 'exiftool', { status: string; set: string; captured_at: string; command: string; states: Record<string, string> }> => {
  const manifest = readJson<ChainEvidenceManifest>(CHAIN_AUDIT_MANIFEST);
  const entry = {
    status: 'recorded',
    set: 'homepage-chain/audit-evidence',
    captured_at: manifest.captured_at,
    command: manifest.capture_command,
    states: Object.fromEntries(Object.entries(manifest.states).map(([name, state]) => [name, state.captured_at]))
  };
  return { lighthouse: { ...entry }, blepsis: { ...entry }, exiftool: { ...entry } };
};

const chainGateHandoff = (ctx: RunCtx, name: string): string => {
  const path = join(chainRoot(ctx), '08-review', 'handoffs', name);
  writeJson(path, {
    $schema: 'handoff-v1',
    id: 'chain-' + name.replace(/\.json$/, ''),
    phase: 'network-review-verify',
    inputs: { network_id: CHAIN_NETWORK_ID },
    outputs: { log_path: 'seo/satellite-network/' + CHAIN_NETWORK_ID + '/08-review/logs/' + name.replace(/\.json$/, '') + '.log.json' }
  });
  return path;
};

// One verify leg of the variety-review replay: prepare renders fresh stub
// captures and emits the real variety-spec, then the committed P1-only fixture
// reviews and findings are re-bound to the fresh hashes and the real gate
// runs. transform edits the findings before write — the phases negative uses
// it to drop the planted pair.
export const replayChainReviewLeg = async (
  ctx: RunCtx,
  legFixture: string,
  legName: string,
  transform?: (findings: import('../../../../skills/_shared/libraries/satellite-review-records').VarietyFindings) => void
): Promise<void> => {
  const legDir = join(CHAIN_REVIEW_FIXTURES, legFixture);
  if (!existsSync(legDir)) throw new Error('CHAIN_FIXTURE_MISSING: ' + legDir);
  const siteIds = chainConfigSites(ctx);
  const prep = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'prepare-rendered-review.ts'));
  const records = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'satellite-review-records.ts'));
  const verifyMod = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'verify-rendered-review.ts'));
  const treeMod = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'tree-hash.ts'));
  const prevStub = process.env.SATELLITE_REVIEW_CAPTURE_STUB;
  process.env.SATELLITE_REVIEW_CAPTURE_STUB = '1';
  try {
    await prep.prepareRenderedReview(CHAIN_NETWORK_ID);
  } finally {
    if (prevStub === undefined) delete process.env.SATELLITE_REVIEW_CAPTURE_STUB;
    else process.env.SATELLITE_REVIEW_CAPTURE_STUB = prevStub;
  }
  const manifestHashBySite = new Map<string, string>();
  for (const siteId of siteIds) {
    const manifestPath = join(chainRoot(ctx), siteId, '08-review', 'capture', 'manifest.json');
    if (!existsSync(manifestPath)) throw new Error('CHAIN_CAPTURE_MISSING: ' + manifestPath);
    manifestHashBySite.set(siteId, sha256(readFileSync(manifestPath)));
  }
  for (const siteId of siteIds) {
    const src = join(legDir, siteId, 'site-review.json');
    if (!existsSync(src)) throw new Error('CHAIN_FIXTURE_MISSING: ' + src);
    const review = records.parseSiteReviewValue(readJson<unknown>(src));
    review.build_record_hash = sha256(readFileSync(join(chainRoot(ctx), siteId, '07-build', 'build-record.json')));
    review.dist_tree_hash = await treeMod.treeHash(join(chainRoot(ctx), siteId, '07-build', 'dist'), []);
    review.capture_manifest_hash = manifestHashBySite.get(siteId) as string;
    const captured = new Set(
      (readJson<{ pages: Array<{ url_path: string; captures: Array<{ width: number; state: string }> }> }>(join(chainRoot(ctx), siteId, '08-review', 'capture', 'manifest.json'))
        .pages ?? []).flatMap((page) => page.captures.map((entry: { width: number; state: string }) => page.url_path + '|' + entry.width + '|' + entry.state))
    );
    const judged = new Set(review.p1.map((entry: { url_path: string; width: number; state: string }) => entry.url_path + '|' + entry.width + '|' + entry.state));
    for (const tuple of [...captured].filter((tuple) => !judged.has(tuple))) {
      const [urlPath, width, state] = tuple.split('|');
      review.p1.push({ url_path: urlPath, width: Number.parseInt(width, 10) as 360 | 390 | 1024 | 1440, state: state as import('../../../../skills/_shared/libraries/satellite-site-capture').CaptureState, result: 'pass', evidence: [] });
    }
    await records.writeSiteReview(join(chainRoot(ctx), siteId), review);
  }
  const findingsPath = join(legDir, 'variety-findings.json');
  if (!existsSync(findingsPath)) throw new Error('CHAIN_FIXTURE_MISSING: ' + findingsPath);
  const findings = records.parseVarietyFindings(readJson<unknown>(findingsPath));
  for (const siteId of Object.keys(findings.capture_manifest_hashes)) {
    const hash = manifestHashBySite.get(siteId);
    if (hash !== undefined) findings.capture_manifest_hashes[siteId] = hash;
  }
  if (transform !== undefined) transform(findings);
  await records.writeVarietyFindings(chainRoot(ctx), findings);
  // The recorded audit's pin: verify's comparison preflight otherwise spawns
  // `lighthouse --version`, which criterion 1 forbids on this path.
  const prevLighthousePin = process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = readJson<ChainEvidenceManifest>(CHAIN_AUDIT_MANIFEST).versions.lighthouse;
  try {
    await verifyMod.verifyRenderedReview(chainGateHandoff(ctx, legName + '.json'));
  } finally {
    if (prevLighthousePin === undefined) delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
    else process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = prevLighthousePin;
  }
};

// Site-render stage (renderer-package-cutover D13): the real build on both
// seeded sites — a dev-source pass builds the current dist, then the audited
// pass replays the tool recordings under the re-pinned renderer-upgrade
// and runs the network comparison. Acceptance stays unwritten; the recorded
// variety-review owns it.
export const execChainSiteRender = async (ctx: RunCtx): Promise<string> => {
  seedChain(ctx);
  const siteIds = chainConfigSites(ctx);
  for (const siteId of siteIds) {
    if (!existsSync(join(chainRoot(ctx), siteId, '05-design-system', 'site-design', 'manifest.json'))) {
      throw new Error('CHAIN_FIXTURE_MISSING: ' + siteId + ' has no site design package (site-design step did not run)');
    }
  }
  await chainRunBuild(ctx, 'recorded', 'v1');
  return 'rendered ' + siteIds.length + ' package sites';
};

export const execChainVarietyReview = async (ctx: RunCtx): Promise<string> => {
  seedChain(ctx);
  const designRel = join('05-design-system', 'site-design');
  const siteIds = chainConfigSites(ctx);
  for (const siteId of siteIds) {
    if (!existsSync(join(chainRoot(ctx), siteId, designRel, 'manifest.json'))) {
      throw new Error('CHAIN_FIXTURE_MISSING: ' + siteId + ' has no site design package (site-design step did not run)');
    }
    if (!existsSync(join(chainRoot(ctx), siteId, '07-build', 'build-record.json'))) {
      throw new Error('CHAIN_FIXTURE_MISSING: ' + siteId + ' has no build record (chain-render step did not run)');
    }
  }
  // build-freshness: seedChain restores the authored tokens.yaml while the
  // record from chain-per-site-site-render binds the package-render bytes;
  // materialize the same stamped tokens the render wrote (the rebind
  // chainRunBuild applies) so record and tree agree.
  for (const siteId of siteIds) {
    const siteRoot = join(chainRoot(ctx), siteId);
    const tokensPath = join(siteRoot, '05-design-system', 'tokens.yaml');
    writeFileSync(tokensPath, sitePackageToTokensYaml(parseSitePackage(readFileSync(join(siteRoot, designRel, 'manifest.json'), 'utf8'))));
    stampTokensFile(tokensPath);
  }
  // Negative leg: the committed findings name the planted pair; verify
  // must emit site-2's design-review-request naming site-1 and site-2.
  await replayChainReviewLeg(ctx, 'negative', 'negative');
  const requestPath = join(chainRoot(ctx), 'site-2', '05-design-system', 'design-review-request.json');
  if (!existsSync(requestPath)) {
    throw new Error('CHAIN_REVIEW_REQUEST_MISSING: verify emitted no ' + requestPath);
  }
  const request = readJson<{ source?: string; pairs?: [string, string][] }>(requestPath);
  if (request.source !== 'network-variety' || !(request.pairs ?? []).some((pair) => [...pair].sort().join(',') === 'site-1,site-2')) {
    throw new Error('CHAIN_REVIEW_REQUEST_INVALID: ' + JSON.stringify(request));
  }
  rmSync(requestPath);
  // Review finding B-F1: the fixture legs precede the review, so no
  // manifest may enter the accept leg pre-accepted, and the negative gate
  // must have kept acceptance null on the named pair.
  for (const siteId of siteIds) {
    const manifest = readJson<{ acceptance?: unknown }>(join(chainRoot(ctx), siteId, designRel, 'manifest.json'));
    if (manifest.acceptance !== null && manifest.acceptance !== undefined) {
      throw new Error('CHAIN_ACCEPTANCE_PRELOADED: ' + siteId + ' carries acceptance before the accept leg');
    }
  }
  // Accept leg: the committed repaired site-2 package lands (D13: the r4
  // recording's homepage-design output is obsolete under the package
  // contract), both sites rebuild and recapture, and the committed accept
  // reviews let verify write acceptance into both manifests.
  const repairPackage = join(CHAIN_SITE_PACKAGES, 'site-2-repair');
  if (!existsSync(join(repairPackage, 'manifest.json'))) throw new Error('CHAIN_FIXTURE_MISSING: ' + repairPackage);
  copyTree(repairPackage, join(chainRoot(ctx), 'site-2', designRel));
  await chainRunBuild(ctx, 'recorded', 'v2');
  await replayChainReviewLeg(ctx, 'accept', 'accept');
  const siteDesign = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'site-design.ts'));
  const reviewRecords2 = await import(join(REPO, '.claude', 'skills', '_shared', 'libraries', 'satellite-review-records.ts'));
  for (const siteId of siteIds) {
    const siteRoot = join(chainRoot(ctx), siteId);
    const manifest = readJson<{ acceptance?: { design_hash?: unknown; build_record_hash?: unknown } | null }>(join(siteRoot, designRel, 'manifest.json'));
    // Verify's acceptance must cite this replay's design and build record,
    // not a preloaded record (review finding B-F1's "acceptance issued for
    // the replay's current design/build" leg).
    if (manifest.acceptance === null || manifest.acceptance === undefined) {
      throw new Error('CHAIN_ACCEPTANCE_MISSING: ' + siteId + ' manifest carries no acceptance');
    }
    const expectedDesignHash = await siteDesign.sitePackageHash(siteRoot);
    if (manifest.acceptance.design_hash !== expectedDesignHash) {
      throw new Error('CHAIN_ACCEPTANCE_STALE: ' + siteId + ' acceptance.design_hash does not match the replayed design');
    }
    const buildHash = await reviewRecords2.hashFileBytes(join(siteRoot, '07-build', 'build-record.json'));
    if (manifest.acceptance.build_record_hash !== buildHash) {
      throw new Error('CHAIN_ACCEPTANCE_STALE: ' + siteId + ' acceptance.build_record_hash does not match the replayed build record');
    }
  }
  return 'variety negative + accept legs x' + siteIds.length;
};

// ---------- step table ----------

export type StepExecutor = (ctx: RunCtx) => Promise<string> | string;

const FIXTURE = '.claude/workspaces/seo/satellite-network/test/fixture-network';
const NET = 'seo/satellite-network/' + NETWORK_ID;
const CTL = '.spec/workspaces/seo/satellite-network/' + NETWORK_ID;
const siteDirs = (sub: string) => SITES.map((s) => NET + '/' + s.site_id + '/' + sub);
const siteFixtureDirs = (sub: string) => SITES.map((s) => FIXTURE + '/sites/' + s.site_id + '/' + sub);
const CHAIN_NET = 'seo/satellite-network/homepage-chain-2026-q4';
const CHAIN_CTL = '.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4';
const chainSiteDirs = (sub: string) => ['site-1', 'site-2'].map((id) => CHAIN_NET + '/' + id + '/' + sub);

interface StepSpec {
  name: string;
  kind: StepKind;
  run: { mode: 'real' } | { mode: 'recorded'; paths: string[] } | { mode: 'fixture'; paths: string[] };
  group?: string;
  network?: string;
  reads: string[];
  writes: string[];
  exec: StepExecutor;
}

const steps: StepSpec[] = [
  {
    name: 'validate-inputs', kind: 'script', run: { mode: 'real' }, exec: execValidateInputs,
    reads: [FIXTURE + '/homepage-chain/design-plan/', FIXTURE + '/homepage-chain/seed/'],
    writes: []
  },
  {
    name: 'network-init', kind: 'script', run: { mode: 'real' }, exec: execNetworkInit,
    reads: [CTL + '/satellite-network-config.json'],
    writes: [CTL + '/ledger.json', NET + '/00-network/persona-seeds.json']
  },
  {
    name: 'network-provider-discovery', kind: 'script', run: { mode: 'real' }, exec: execProviderBuild,
    reads: [FIXTURE + '/00-network/provider-observations.json', FIXTURE + '/00-network/operator-ranking.json', CTL + '/satellite-network-config.json'],
    writes: [NET + '/00-network/providers.json']
  },
  {
    name: 'network-pool-build', kind: 'script', run: { mode: 'real' }, exec: execPoolBuild,
    reads: [FIXTURE + '/00-network/pool-observations.json', CTL + '/satellite-network-config.json'],
    writes: [NET + '/00-network/pools/', NET + '/00-network/citations.json']
  },
  {
    name: 'network-plan', kind: 'script', run: { mode: 'real' }, exec: execNetworkPlan,
    reads: [NET + '/00-network/providers.json', NET + '/00-network/citations.json', NET + '/00-network/pools/', CTL + '/satellite-network-config.json', CTL + '/ledger.json'],
    writes: [
      ...siteDirs('01-persona/'), ...siteDirs('03-ia/sitemap.json'), ...siteDirs('02-schema/schema.json'),
      ...siteDirs('04-content/link-plan.json'), ...siteDirs('04-content/dilutors.json'), ...siteDirs('06-images/slot-plan.json'),
      NET + '/00-network/dilutor-eligibility.json', NET + '/00-network/topic-facts.json', CTL + '/ledger.json'
    ]
  },
  {
    // recorded-fit-pages: the assert runs after network-plan, whose recorded
    // fit binds the sitemaps it wrote; the plan-stage seed was draw-bound, so
    // the step first re-fits through execDilutorFit's own producer path.
    name: 'dilutor-fit-assert', kind: 'script', run: { mode: 'real' }, exec: async (ctx: RunCtx): Promise<string> => {
      const eligibilityPath = join(ctx.artifactRoot, '00-network', 'dilutor-eligibility.json');
      if (existsSync(eligibilityPath)) rmSync(eligibilityPath);
      // replan-fit-selection: the recorded refit binds the saved sitemaps.
      await execDilutorFit(ctx, 'recorded');
      return execDilutorFitAssert(ctx);
    },
    reads: [NET + '/00-network/dilutor-eligibility.json'],
    writes: [NET + '/00-network/dilutor-eligibility.json']
  },
  {
    name: 'per-site-persona', kind: 'script', run: { mode: 'real' }, exec: execPersonas,
    reads: siteDirs('01-persona/persona.json'),
    writes: []
  },
  {
    name: 'per-site-ia', kind: 'script', run: { mode: 'real' }, exec: execSitemaps,
    reads: [...siteDirs('01-persona/persona.json'), ...siteDirs('03-ia/sitemap.json')],
    writes: []
  },
  {
    name: 'per-site-design-system', kind: 'script', run: { mode: 'real' }, exec: execDesignSystem,
    reads: siteDirs('01-persona/persona.json'),
    writes: siteDirs('05-design-system/')
  },
  {
    name: 'per-site-image-bootstrap', kind: 'script', run: { mode: 'real' }, exec: execImageBootstrap,
    reads: [...siteDirs('01-persona/persona.json'), ...siteDirs('02-schema/schema.json'), ...siteDirs('06-images/slot-plan.json'), ...siteDirs('05-design-system/tokens.yaml')],
    writes: siteDirs('06-images/')
  },
  {
    name: 'per-site-content-weave', kind: 'model', run: { mode: 'recorded', paths: siteFixtureDirs('04-content') }, exec: execWeaveCopy,
    reads: [...siteDirs('04-content/link-plan.json'), ...siteDirs('04-content/dilutors.json')],
    writes: siteDirs('04-content/')
  },
  {
    name: 'recorded-build', kind: 'external', run: { mode: 'recorded', paths: [...siteFixtureDirs('07-build'), ...siteFixtureDirs('07-project')] }, exec: execBuild,
    reads: siteDirs('04-content/pages/'),
    writes: [...siteDirs('07-build/'), ...siteDirs('07-project/')]
  },
  {
    name: 'per-site-audit', kind: 'script', run: { mode: 'real' }, exec: execAuditSites,
    reads: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', ...siteDirs('')],
    writes: siteDirs('08-audit/')
  },
  {
    name: 'network-comparison-audit', kind: 'script', run: { mode: 'real' }, exec: execNetworkComparison,
    reads: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', ...siteDirs('08-audit/per-site-comparison-payload.json')],
    writes: [NET + '/09-network/']
  },
  {
    name: 'network-rendered-review', kind: 'script', run: { mode: 'real' }, exec: execRenderedReview,
    reads: [...siteDirs(''), CTL + '/ledger.json'],
    writes: [...siteDirs('08-review/'), NET + '/08-review/', CTL + '/ledger.json']
  },
  {
    name: 'chain-per-site-display-copy', kind: 'model', run: { mode: 'recorded', paths: [FIXTURE + '/homepage-chain/recordings/s1-display-copy'] }, exec: execChainDisplayCopy,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [FIXTURE + '/homepage-chain/seed/', FIXTURE + '/homepage-chain/recordings/s1-display-copy/', CHAIN_NET + '/00-network/providers.json'],
    writes: chainSiteDirs('04-content/home-display.json')
  },
  {
    name: 'chain-network-design-plan', kind: 'model', run: { mode: 'fixture', paths: [FIXTURE + '/homepage-chain/design-plan'] }, exec: execChainDesignPlan,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [FIXTURE + '/homepage-chain/design-plan/', CHAIN_CTL + '/satellite-network-config.json'],
    writes: [CHAIN_NET + '/00-network/homepage-directions.json', CHAIN_NET + '/00-network/renderer-upgrade.json']
  },
  {
    name: 'chain-per-site-site-design', kind: 'model', run: { mode: 'fixture', paths: [FIXTURE + '/homepage-chain/site-packages/site-1', FIXTURE + '/homepage-chain/site-packages/site-2'] }, exec: execChainSiteDesign,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [FIXTURE + '/homepage-chain/site-packages/site-1/', FIXTURE + '/homepage-chain/site-packages/site-2/'],
    writes: chainSiteDirs('05-design-system/site-design/')
  },
  {
    name: 'chain-per-site-design-check', kind: 'script', run: { mode: 'real' }, exec: execChainDesignCheck,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [...chainSiteDirs('05-design-system/site-design/'), ...chainSiteDirs('03-ia/sitemap.json')],
    writes: chainSiteDirs('05-design-system/design-review-request.json')
  },
  {
    name: 'chain-per-site-site-render', kind: 'script', run: { mode: 'real' }, exec: execChainSiteRender,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [CHAIN_NET + '/00-network/renderer-upgrade.json', ...chainSiteDirs('')],
    writes: [...chainSiteDirs('07-build/'), ...chainSiteDirs('05-design-system/tokens.yaml'), CHAIN_NET + '/09-network/']
  },
  {
    name: 'chain-network-variety-review', kind: 'model', run: { mode: 'fixture', paths: [FIXTURE + '/homepage-chain/review/negative', FIXTURE + '/homepage-chain/review/accept', FIXTURE + '/homepage-chain/site-packages/site-2-repair'] }, exec: execChainVarietyReview,
    group: 'design', network: CHAIN_NETWORK_ID,
    reads: [FIXTURE + '/homepage-chain/review/negative/', FIXTURE + '/homepage-chain/review/accept/', FIXTURE + '/homepage-chain/site-packages/site-2-repair/', ...chainSiteDirs('07-build/build-record.json'), ...chainSiteDirs('08-review/capture/manifest.json')],
    writes: [...chainSiteDirs('08-review/'), CHAIN_NET + '/08-review/', CHAIN_NET + '/09-network/']
  },
  {
    name: 'network-preapproval-status', kind: 'script', run: { mode: 'real' }, exec: execPreapprovalStatus,
    reads: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', NET + '/09-network/'],
    writes: [NET + '/STATUS-preapproval.html', NET + '/09-network/STATUS-preapproval.html.log.json']
  },
  {
    name: 'network-human-gate', kind: 'script', run: { mode: 'real' }, exec: execGate,
    reads: [CTL + '/ledger.json', CTL + '/satellite-network-config.json'],
    writes: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', '.spec/orchestrator/state.md', '.spec/workspaces/seo/orchestrator/state.md', '.spec/workspaces/seo/orchestrator/.hook-state.json']
  },
  {
    name: 'per-site-domain-purchase', kind: 'external', run: { mode: 'recorded', paths: siteFixtureDirs('08-domain') }, exec: execDomainPurchase,
    reads: [CTL + '/ledger.json'],
    writes: [...siteDirs('08-domain/'), CTL + '/ledger.json']
  },
  {
    name: 'per-site-deploy-preflight', kind: 'script', run: { mode: 'real' }, exec: execDeployPrep,
    reads: [...siteDirs('07-project/'), CTL + '/ledger.json'],
    writes: siteDirs('09-deploy/')
  },
  {
    name: 'network-status-and-drip', kind: 'script', run: { mode: 'real' }, exec: execStatusAndDrip,
    reads: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', NET + '/09-network/'],
    writes: [NET + '/STATUS.html', NET + '/09-network/STATUS.html.log.json']
  }
];

const executorsByStep = new Map<string, StepExecutor>(steps.map((step) => [step.name, step.exec]));

export function buildSteps(): FixtureStep[] {
  return steps.map((step) => ({ name: step.name, kind: step.kind, run: step.run, group: step.group, network: step.network, reads: step.reads, writes: step.writes }));
}

// Phase-lane selector over the step table: every step whose group names the
// lane, in buildSteps order. 'design' holds the six homepage-chain steps.
export function runPhases(group: string): FixtureStep[] {
  return buildSteps().filter((step) => step.group === group);
}

const stepFailuresError = (rows: StepRow[], errors?: Array<Error & { code?: string; details?: unknown }>): Error =>
  Object.assign(
    new Error('STEP_FAIL ' + rows.map((row) => row.id + ': ' + row.detail).join(' | ')),
    // The first failure's fields survive on the aggregate so callers that read
    // code/details (negative suite) see the injected fault unchanged.
    errors?.[0] === undefined ? {} : { code: errors[0].code, details: errors[0].details, errors }
  ) as Error;

// Every step runs and records a report row, failure included; the run throws
// once at the end naming every failed step. Executors are injectable so the
// aggregation seam is testable without the real producers.
export async function executeSteps(stepList: FixtureStep[], ctx: Ctx, afterStep?: (step: FixtureStep, ctx: Ctx) => Promise<void> | void, executors: ReadonlyMap<string, StepExecutor> = executorsByStep): Promise<void> {
  const reportStart = ctx.report.length;
  const rawErrors: Error[] = [];
  for (const step of stepList) {
    const started = Date.now();
    let failure: string | null = null;
    if (step.kind === 'script' && step.run.mode !== 'real') {
      failure = 'D12_VIOLATION: ' + step.name + ' is kind=script but run=' + step.run.mode;
    } else {
      const exec = executors.get(step.name);
      if (exec === undefined) {
        failure = 'UNKNOWN_STEP: ' + step.name;
      } else {
        try {
          const detail = await exec(ctx);
          ctx.report.push({ id: step.name, kind: step.kind, run: step.run.mode, status: 'pass', detail, duration_ms: Date.now() - started });
          if (afterStep !== undefined) await afterStep(step, ctx);
          continue;
        } catch (error) {
          failure = (error as Error).message;
          rawErrors.push(error as Error);
        }
      }
    }
    ctx.report.push({ id: step.name, kind: step.kind, run: step.run.mode, status: 'fail', detail: failure, duration_ms: Date.now() - started });
  }
  const failures = ctx.report.slice(reportStart).filter((row) => row.status === 'fail');
  if (failures.length > 0) throw stepFailuresError(failures, rawErrors);
}

// ---------- network trap ----------

export const trap = () => {
  const err = (label: string) => (): never => { throw new Error('NETWORK_TRAP: outbound call blocked inside fixture runner (' + label + ')'); };
  // dilutor-liveness: the per-site audit probes dilutor URLs over direct HTTP;
  // fixture configs rebase the probe origin onto loopback, which stays allowed
  // while every non-loopback call is still blocked.
  const loopback = (input: unknown): boolean => {
    try {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
      return ['127.0.0.1', 'localhost'].includes(new URL(raw).hostname);
    } catch {
      return false;
    }
  };
  const originals: { fetch: typeof fetch; httpRequest?: unknown; httpsRequest?: unknown } = {
    fetch: globalThis.fetch
  };
  (globalThis as any).fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
    loopback(input) ? originals.fetch.call(globalThis, input, init) : err('fetch')()) as typeof fetch;
  try {
    const http = require('node:http') as typeof import('node:http');
    const https = require('node:https') as typeof import('node:https');
    originals.httpRequest = http.request;
    originals.httpsRequest = https.request;
    http.request = err('http.request') as unknown as typeof http.request;
    https.request = err('https.request') as unknown as typeof https.request;
    http.get = err('http.get') as unknown as typeof http.get;
    https.get = err('https.get') as unknown as typeof https.get;
    return () => {
      (globalThis as any).fetch = originals.fetch;
      http.request = originals.httpRequest as typeof http.request;
      https.request = originals.httpsRequest as typeof https.request;
    };
  } catch {
    return () => { (globalThis as any).fetch = originals.fetch; };
  }
};

// ---------- seeding ----------

export const seedRun = (ctx: RunCtx) => {
  rmSync(ctx.runRoot, { recursive: true, force: true });
  mkdirSync(ctx.runRoot, { recursive: true });
  symlinkSync(join(REPO, '.claude'), join(ctx.runRoot, '.claude'), 'dir');
  symlinkSync(join(REPO, 'node_modules'), join(ctx.runRoot, 'node_modules'), 'dir');
  mkdirSync(ctx.controlRoot, { recursive: true });
  mkdirSync(ctx.artifactRoot, { recursive: true });
  copyFileSync(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'), join(ctx.controlRoot, 'satellite-network-config.json'));
  copyTree(join(FIXTURE_ROOT, '00-network'), join(ctx.artifactRoot, '00-network'));
};

// ---------- one run ----------

const GATE_STEP = 'network-human-gate';
const TO_GATE = process.argv.includes('--to-gate');

// The v2 gate is a manual checkpoint: --to-gate runs the step list up to it,
// leaves the pending checkpoint plus the pre-gate STATUS as evidence, and never
// approves or runs post-gate steps (purchase, deploy-prep, final STATUS).
const stepsForRun = (): FixtureStep[] => {
  const all = buildSteps();
  if (!TO_GATE) return all;
  return all.slice(0, all.findIndex((step) => step.name === GATE_STEP));
};

const runOnce = async (ctx: RunCtx): Promise<StepRow[]> => {
  seedRun(ctx);
  process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, '.spec');
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = '12.4.0';
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
  const restore = trap();
  const prevCwd = process.cwd();
  try {
    process.chdir(ctx.runRoot);
    await executeSteps(stepsForRun(), ctx);
    if (TO_GATE) {
      const started = Date.now();
      const hooks = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hook-state.ts'));
      const hookStateCore = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hook-state-core.ts'));
      const hookPaths = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'paths.ts'));
      const phaseActor = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'phase-actor.ts'));
      const sessionLease = await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'session-lease.ts'));
      // Production advance path: the root sentinel selects workspace seo so the
      // real blueprint resolves, then workspace state.md is seated on
      // network-review-verify and the lease + progression writer advances it to
      // the manual checkpoint phase, arming its gate and folding the pending
      // block into the same state.md write.
      const sentinelPath = hookPaths.rootSpecPath('orchestrator', 'state.md');
      mkdirSync(dirname(sentinelPath), { recursive: true });
      writeFileSync(sentinelPath, '---\nmode: direct\nworkspace: seo\n---\n\n# Root State\n');
      hookPaths.resetWorkspaceCache();
      const stateMdPath = hookStateCore.getStateMdPath();
      mkdirSync(dirname(stateMdPath), { recursive: true });
      writeFileSync(stateMdPath, [
        '---',
        'mode: blueprint',
        'blueprint: satellite-network-v2',
        'phase: network-review-verify',
        'current_phase_index: 10',
        'phase_entered_at: ' + Date.now(),
        'blueprint_bindings:',
        '  network_id: ' + NETWORK_ID,
        'selected_extension_ids: []',
        '---',
        '',
        '# Fixture State',
        ''
      ].join('\n'));
      sessionLease.withLeaseLock(null, () => hooks.withProgression((state: unknown, snapshot: unknown, content: string) => {
        const resolution = phaseActor.parseEffectivePhases(snapshot);
        if (resolution.status !== 'resolved') {
          throw new Error('GATE_ADVANCE_REFUSED: effective phases ' + resolution.status);
        }
        const advancement = hooks.advanceFromChecked('network-review-verify', resolution.phases, snapshot, content);
        if (advancement.status !== 'advanced' || advancement.write === undefined) {
          throw new Error('GATE_ADVANCE_REFUSED: ' + advancement.status + ' from network-review-verify');
        }
        const enteredIndex = resolution.phases.findIndex((phase: { name: string }) => phase.name === advancement.to);
        const armed = hooks.armManualCheckpointGate(state, resolution.blueprint, resolution.phases, enteredIndex, advancement.enteredAt);
        if (armed === null) {
          throw new Error('GATE_NOT_ARMED: entered index ' + enteredIndex + ' (' + advancement.to + ') is not the manual checkpoint');
        }
        return {
          result: advancement,
          write: (c: string) => {
            const next = advancement.write!(c);
            return next === null ? null : hooks.applyPendingCheckpointToStateContent(next, armed);
          }
        };
      }));
      const gate = hooks.getCheckpointGate();
      const expected: Record<string, string | number> = {
        blueprint: 'satellite-network-v2',
        phase: 'network-human-gate',
        phaseIndex: 11,
        skill: 'manual',
        status: 'awaiting_user'
      };
      const mismatched = Object.entries(expected).filter(([key, value]) => gate === null || gate[key as keyof typeof gate] !== value);
      if (gate === null || mismatched.length > 0) {
        throw new Error('GATE_MISMATCH: ' + (gate === null ? 'no checkpoint_gate' : mismatched.map(([key]) => key).join(', ') + ' in ' + JSON.stringify(gate)));
      }
      const statusPath = join(ctx.artifactRoot, 'STATUS-preapproval.html');
      if (!existsSync(statusPath)) throw new Error('PRE_GATE_STATUS_MISSING: ' + statusPath);
      ctx.report.push({ id: GATE_STEP, kind: 'script', run: 'real', status: 'pass', detail: 'gate armed awaiting_user; pre-gate STATUS at ' + statusPath, duration_ms: Date.now() - started });
    }
  } finally {
    process.chdir(prevCwd);
    restore();
  }
  return ctx.report;
};

// ---------- determinism compare ----------

const D13_PREFIXES = [
  'seo/satellite-network/' + NETWORK_ID + '/00-network/pools/',
  'seo/satellite-network/' + NETWORK_ID + '/00-network/providers.json'
];
const D13_SITE_PATHS = ['01-persona/persona.json', '03-ia/sitemap.json', '02-schema/schema.json', '04-content/link-plan.json', '04-content/dilutors.json', '05-design-system/tokens.yaml', '06-images/', '07-build/dist/']; // persona-log.json embeds run-root paths; excluded

const hashDir = (root: string): Map<string, string> => {
  const map = new Map<string, string>();
  for (const rel of walk(root)) map.set(rel, sha256(readFileSync(join(root, rel))));
  return map;
};

// The byte-compare set: only paths under seo/satellite-network/<NETWORK_ID>
// so the second chain network's outputs never enter the D13 compare (D9).
const mainRelSet = (root: string): Set<string> => {
  const set = new Set<string>();
  for (const rel of walk(join(root, 'seo', 'satellite-network', NETWORK_ID))) {
    const full = join('seo/satellite-network/' + NETWORK_ID, rel);
    if (D13_PREFIXES.some((p) => full === p || full.startsWith(p))) set.add(full);
    const m = full.match(/seo\/satellite-network\/[^/]+\/(site-\d+)\/(.+)$/);
    if (m && D13_SITE_PATHS.some((p) => m[2].startsWith(p))) set.add(full);
  }
  return set;
};

const compareRuns = (run1: string, run2: string, relSet: (root: string) => Set<string> = mainRelSet) => {
  const h1 = hashDir(run1);
  const h2 = hashDir(run2);
  const paths1 = relSet(run1);
  const paths2 = relSet(run2);
  const mismatches: string[] = [];
  for (const rel of paths1) {
    if (!paths2.has(rel)) { mismatches.push('missing-in-run2:' + rel); continue; }
    if (h1.get(rel) !== h2.get(rel)) mismatches.push('differs:' + rel);
  }
  for (const rel of paths2) if (!paths1.has(rel)) mismatches.push('missing-in-run1:' + rel);
  return { files_compared: paths1.size, mismatches };
};

// ---------- entry ----------

if (!import.meta.main) {
  // imported as a module: exports only, no run
} else if (process.argv.includes('--child')) {
  const childRoot = resolve(process.argv[process.argv.indexOf('--child') + 1]);
  const ctx: RunCtx = {
    runRoot: childRoot,
    artifactRoot: join(childRoot, 'seo', 'satellite-network', NETWORK_ID),
    controlRoot: join(childRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID),
    report: []
  };
  try {
    await runOnce(ctx);
    writeJson(join(childRoot, 'report.json'), { steps: ctx.report, status: 'ok' });
  } catch (error) {
    writeJson(join(childRoot, 'report.json'), { steps: ctx.report, status: 'fail', error: (error as Error).message });
    const failed = ctx.report.filter((row) => row.status === 'fail');
    console.error(failed.length === 0 ? 'STEP_FAIL ' + (error as Error).message : stepFailuresError(failed).message);
    process.exit(1);
  }
} else {
  const reports: any[] = [];
  for (const n of [1, 2]) {
    const root = join(RUNS_DIR, 'run-' + n);
    // The run limit kills the whole child tree on expiry (criterion 5):
    // coreutils timeout signal-kills the child's process group, where a
    // spawnSync timeout option would leave the child's spawned steps alive.
    const proc = Bun.spawnSync({ cmd: ['timeout', '--signal=KILL', CHAIN_RUN_LIMIT_S + 's', 'bun', fileURLToPath(import.meta.url), '--child', root, ...(TO_GATE ? ['--to-gate'] : [])], stdout: 'pipe', stderr: 'pipe', env: process.env });
    const reportPath = join(root, 'report.json');
    if (existsSync(reportPath)) reports.push(readJson<any>(reportPath));
    if (proc.exitCode !== 0) {
      const err = new TextDecoder().decode(proc.stderr);
      if (proc.exitCode === 124 || proc.exitCode === 137 || proc.exitCode === null) {
        console.log('RUN ' + n + ' TIMED OUT after ' + CHAIN_RUN_LIMIT_S + 's\n' + err.slice(0, 4000));
      } else {
        console.log('RUN ' + n + ' FAILED\n' + err.slice(0, 4000));
      }
      process.exit(1);
    }
  }
  const det = compareRuns(join(RUNS_DIR, 'run-1'), join(RUNS_DIR, 'run-2'));
  const summary = {
    network_id: NETWORK_ID,
    ...(TO_GATE ? { stopped_at: GATE_STEP + ' (awaiting approval)' } : {}),
    tool_checks: toolChecksSummary(),
    steps: reports[0].steps,
    run2_status: reports[1].status,
    determinism: det
  };
  writeJson(join(RUNS_DIR, 'report.json'), summary);
  console.log(JSON.stringify(summary, null, 2));
  if (det.mismatches.length > 0) process.exit(1);
  const phasesDir = join(FIXTURE_ROOT, 'phases');
  const { PHASES } = await import(join(phasesDir, 'phases.ts'));
  const phaseRows: Array<{ id: string; status: 'pass' | 'fail'; detail: string; duration_ms: number }> = [];
  for (const rel of PHASES as string[]) {
    const phase = await import(join(phasesDir, rel));
    const started = Date.now();
    try {
      await phase.runPhase();
      phaseRows.push({ id: rel, status: 'pass', detail: '', duration_ms: Date.now() - started });
    } catch (error) {
      phaseRows.push({ id: rel, status: 'fail', detail: (error as Error).message, duration_ms: Date.now() - started });
    }
  }
  for (const row of phaseRows) {
    if (row.status === 'fail') console.error('PHASE_FAIL ' + row.id + ': ' + row.detail);
  }
  const phaseFailures = phaseRows.filter((row) => row.status === 'fail');
  if (phaseFailures.length > 0) {
    console.error('PHASE_FAIL ' + phaseFailures.map((row) => row.id).join(', '));
    process.exit(1);
  }
}
