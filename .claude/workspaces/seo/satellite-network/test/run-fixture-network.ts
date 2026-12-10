#!/usr/bin/env bun
// Fixture-network and homepage-chain helper module: the planning executors
// (execNetworkInit/execProviderBuild/execPoolBuild/execNetworkPlan/execPersonas/
// execSitemaps/execWeaveCopy), the chain executors (execChainDisplayCopy/
// execChainDesignPlan/execChainSiteDesign/execChainDesignCheck) and the capture
// machinery (chainRunBuild, withChainRunRoot, synthesizeChainInputs) that the
// product capture scripts capture-chain-evidence.ts and record-fixture-weave.ts
// import. The runner core (steps execution, determinism runs, --to-gate CLI)
// was cut under cut-heavy-satellite criterion 2: no full rebuilds of recorded
// fixture networks in the merge run. The chain step table survives as the
// declarative spine buildSteps() (homepage-chain-spine.test.ts) and the chain
// executors stay importable for the capture scripts.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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
// table, network names the second seeded network they operate on.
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
    {
      pages: bound.input.pages.map((page: { site_id: string; slug: string }) => ({ site_id: page.site_id, slug: page.slug, eligible })),
      ...(bound.input.client_link_sites === undefined ? {} : {
        client_links: bound.input.client_link_sites.map((site: { site_id: string }) => ({
          site_id: site.site_id,
          anchor_text: 'Seeded words for ' + site.site_id,
          reason: 'Seeded fixture client-link words.'
        }))
      })
    },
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


// seedRun is the recorded-context importer's seeding: the control config and
// the committed 00-network inputs copied into a fresh run root. Out-of-area
// tests (topic-facts, recorded-fit-pages, topic-ownership-fixtures) stage the
// fixture network through it; the deleted runner core's runOnce/executeSteps
// no longer exist.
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


// Network trap: blocks outbound calls inside a sandboxed planning run while
// loopback stays open for the dilutor-liveness probe double. Kept for
// appended-page-records-e2e (arch-plan), which plans inside a synthesized run
// root and must prove no producer reaches the network. The deleted runner
// core's other machinery does not return.
export const trap = () => {
  const err = (label: string) => (): never => { throw new Error('NETWORK_TRAP: outbound call blocked inside fixture runner (' + label + ')'); };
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

// ---------- step table ----------

export type StepExecutor = (ctx: RunCtx) => Promise<string> | string;

const FIXTURE = '.claude/workspaces/seo/satellite-network/test/fixture-network';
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
];

export function buildSteps(): FixtureStep[] {
  return steps.map((step) => ({ name: step.name, kind: step.kind, run: step.run, group: step.group, network: step.network, reads: step.reads, writes: step.writes }));
}

