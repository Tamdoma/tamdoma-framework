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
import { fileURLToPath, pathToFileURL } from 'node:url';
import { siteRegion } from '../lib/pool-paths';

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
type StepRun = 'real' | 'recorded';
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
// run.paths lists repo-relative fixture sources a recorded step copies in.
export interface FixtureStep {
  name: string;
  kind: 'script' | 'model' | 'external';
  run: { mode: 'real' } | { mode: 'recorded'; paths: string[] };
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

const writeToolEvidence = async (ctx: RunCtx, s: SiteSpec, config: Record<string, unknown>) => {
  const auditCore = await import(join(REPO, '.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'));
  const sampled = auditCore.sampledPageFiles(siteRoot(ctx, s), config);
  const dist = join(siteRoot(ctx, s), '07-build', 'dist');
  const evidenceDir = join(ctx.runRoot, '.fixture-evidence', s.site_id);
  mkdirSync(evidenceDir, { recursive: true });
  // design-tokens (theme_mode) decides the contrast scheme set: 'both' runs
  // light and dark passes, 'dark' runs dark only, 'light' runs light only.
  const tokens = readFileSync(join(siteRoot(ctx, s), '05-design-system', 'tokens.yaml'), 'utf8');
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
  const observations = join(FIXTURE_ROOT, '00-network', 'pool-observations.json');
  const invoke = async (argv: string[], out: string[]): Promise<{ code: number; stderr: string }> => {
    const errs: string[] = [];
    const code = await mod.main(argv, (chunk) => out.push(chunk), (chunk) => errs.push(chunk));
    return { code, stderr: errs.join('').trim() };
  };
  const wrote: string[] = [];
  const build = await invoke(['--network-config', config, '--observations', observations, '--output-dir', outputDir], wrote);
  if (build.code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + build.code + ' ' + build.stderr);
  // execDilutorFit seeds the eligibility artifact after this step, so --check
  // reports MISSING dilutor-eligibility.json (exit 4) here: the pool bytes are
  // the ones execDilutorFitAssert and runPlan later read.
  const check = await invoke(['--network-config', config, '--output-dir', outputDir, '--check'], []);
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
  }, { hosting, networkKey: 'fixture/repo/' + NETWORK_ID });
  const ledger = readJson<any>(ledgerPath);
  return 'ledger ' + ledger._schema_version + ', ' + ledger.sites.length + ' sites planned';
};

export const execDilutorFit = async (ctx: RunCtx): Promise<string> => {
  const net00 = join(ctx.artifactRoot, '00-network');
  const eligibilityPath: string = join(net00, 'dilutor-eligibility.json');
  if (existsSync(eligibilityPath)) return 'recorded eligibility: ' + eligibilityPath;
  const { boundFitInput, writeJsonFile } = await import(join(REPO, '.claude', 'skills', 'arch-discover-providers', 'scripts', 'dilutor-fit.ts'));
  const { buildEligibilityFile } = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'dilutor-contract.ts'));
  const bound = await boundFitInput(join(ctx.controlRoot, 'satellite-network-config.json'), net00, join(ctx.controlRoot, 'ledger.json'));
  const eligible = bound.input.citations.map((citation) => citation.url);
  const file = buildEligibilityFile(
    { pages: bound.input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible })) },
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
  const bound = await boundFitInput(join(ctx.controlRoot, 'satellite-network-config.json'), join(ctx.artifactRoot, '00-network'), join(ctx.controlRoot, 'ledger.json'));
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
export const execTopicFacts = async (ctx: RunCtx): Promise<string> => {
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
    const check = await invoke(['--check', '--network-config', config, '--output-dir', net00]);
    if (check.code !== 0) throw new Error('TOPIC_FACTS_CHECK: ' + (check.stdout + check.stderr).trim());
    return check.stdout.trim();
  };
  if (existsSync(factsPath)) return 'reused ' + await verdict();
  const freeze = await invoke([
    '--freeze', '--network-config', config, '--output-dir', net00,
    '--judgments', join(net00, 'topic-facts-judgments.json'), '--now', FROZEN
  ]);
  if (freeze.code !== 0) throw new Error('TOPIC_FACTS_FREEZE: ' + freeze.stderr.trim());
  return 'froze ' + await verdict();
};

export const execNetworkPlan = async (ctx: RunCtx): Promise<string> => {
  const mod = await import(join(REPO, '.claude', 'skills', 'arch-plan-satellite-network', 'scripts', 'network-plan.ts'));
  await execDilutorFit(ctx);
  await execTopicFacts(ctx);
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
    // The recorded weave never carried the writer's bodies/ staging; rebuild
    // each bound session body so the binding check sees a bound network. A
    // client link the weave emitted re-enters the body file as the sentinel,
    // matching the transform a real writer body took.
    const manifest = readJson<{ pages?: Array<{ slug: string; links?: Array<{ kind: string; anchor_text?: string; target_url: string; position?: string }> }> }>(join(contentDir, 'weave-manifest.json'));
    for (const entry of manifest.pages ?? []) {
      const pagePath = join(contentDir, 'pages', entry.slug + '.md');
      if (!existsSync(pagePath)) continue;
      const raw = readFileSync(pagePath, 'utf8');
      const bodyStart = raw.indexOf('\n---\n');
      if (bodyStart < 0) continue;
      let sessionBody = raw.slice(bodyStart + 5);
      const clientLink = (entry.links ?? []).find((link) => link.kind === 'client');
      if (clientLink !== undefined) {
        sessionBody = sessionBody.replace(`[${clientLink.anchor_text}](${clientLink.target_url})`, '[[BODY_LINK_HOST]]');
      }
      mkdirSync(join(contentDir, 'bodies'), { recursive: true });
      writeFileSync(join(contentDir, 'bodies', entry.slug + '.body.md'), sessionBody);
    }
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
      built_at: FROZEN
    });
    const evidenceDir = await writeToolEvidence(ctx, s, config);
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
    const pages = await capture.readSitemap(roots[index], s.site_id);
    sitemapKinds[s.site_id] = [...new Set(pages.map((page) => page.page_kind))];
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
    const peers = SITES.filter((peer) => peer.site_id !== s.site_id);
    const manifest = readJson<any>(manifests[s.site_id]);
    const p1 = manifest.pages.flatMap((page: any) => page.captures.map((entry: any) => ({
      url_path: page.url_path,
      width: entry.width,
      result: 'pass',
      evidence: [{ capture_path: '08-review/capture/' + entry.png, selector: null, note: 'fixture capture' }]
    })));
    const p2 = peers.flatMap((peer) => sitemapKinds[s.site_id]
      .filter((kind) => sitemapKinds[peer.site_id].includes(kind))
      .flatMap((kind) => REGIONS.map((region) => ({
        page_kind: kind,
        region,
        result: 'pass',
        compared_with: [{ site_id: peer.site_id, capture_manifest_hash: manifestHash(peer.site_id) }],
        evidence: [{
          capture_path: '08-review/capture/' + manifest.pages[0].captures[0].png,
          selector: null,
          note: 'shared kind ' + kind
        }]
      }))));
    await records.writeSiteReview(root, {
      _schema_version: '1.0.0',
      site_id: s.site_id,
      build_record_hash: sha256(readFileSync(join(root, '07-build', 'build-record.json'))),
      dist_tree_hash: await treeMod.treeHash(join(root, '07-build', 'dist'), []),
      capture_manifest_hash: manifestHash(s.site_id),
      review_session_id: 'fixture-' + s.site_id,
      p1,
      p2,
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
  const gate = await import(join(REPO, '.claude', 'skills', 'admin-satellite-approve', 'scripts', 'resolve-gate.ts'));
  // The renderer approval binds each site's assigned hosting account; the
  // fixture control config carries its own pool from init on, so the gate
  // reads the frozen labels without any config mutation.
  hooks.setCheckpointGate({ blueprint: 'satellite-network', phase: 'network-human-gate', phaseIndex: 15, skill: 'manual' });
  await gate.approveSatelliteGate(NETWORK_ID, FROZEN, { max_network_spend: 500, max_account_spend: 200 });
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

// The recorded build ships under the ledger's planned domain name; verify
// sitemap.xml and robots.txt carry that site_url.
const execBuild = (ctx: RunCtx): string => SITES.map((s) => {
  copyRecorded(ctx, s, '07-build');
  copyRecorded(ctx, s, '07-project');
  const ledger = readJson<any>(join(ctx.controlRoot, 'ledger.json'));
  const site = ledger.sites.find((entry: any) => entry.site_id === s.site_id);
  const siteUrl = 'https://' + site.domain.name;
  const dist = join(siteRoot(ctx, s), '07-build', 'dist');
  for (const file of ['sitemap.xml', 'robots.txt']) {
    if (!readFileSync(join(dist, file), 'utf8').includes(siteUrl)) {
      throw new Error('SITE_URL_MISMATCH: ' + s.site_id + '/' + file + ' does not carry ' + siteUrl);
    }
  }
  return s.site_id;
}).join(' ');

// ---------- step table ----------

export type StepExecutor = (ctx: RunCtx) => Promise<string> | string;

const FIXTURE = '.claude/workspaces/seo/satellite-network/test/fixture-network';
const NET = 'seo/satellite-network/' + NETWORK_ID;
const CTL = '.spec/workspaces/seo/satellite-network/' + NETWORK_ID;
const siteDirs = (sub: string) => SITES.map((s) => NET + '/' + s.site_id + '/' + sub);
const siteFixtureDirs = (sub: string) => SITES.map((s) => FIXTURE + '/sites/' + s.site_id + '/' + sub);

interface StepSpec {
  name: string;
  kind: StepKind;
  run: { mode: 'real' } | { mode: 'recorded'; paths: string[] };
  reads: string[];
  writes: string[];
  exec: StepExecutor;
}

const steps: StepSpec[] = [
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
    name: 'dilutor-fit-assert', kind: 'script', run: { mode: 'real' }, exec: execDilutorFitAssert,
    reads: [NET + '/00-network/dilutor-eligibility.json'],
    writes: []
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
    name: 'network-preapproval-status', kind: 'script', run: { mode: 'real' }, exec: execPreapprovalStatus,
    reads: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', NET + '/09-network/'],
    writes: [NET + '/STATUS-preapproval.html', NET + '/09-network/STATUS-preapproval.html.log.json']
  },
  {
    name: 'network-human-gate', kind: 'script', run: { mode: 'real' }, exec: execGate,
    reads: [CTL + '/ledger.json', CTL + '/satellite-network-config.json'],
    writes: [CTL + '/satellite-network-config.json', CTL + '/ledger.json', '.spec/orchestrator/.hook-state.json']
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
  return steps.map((step) => ({ name: step.name, kind: step.kind, run: step.run, reads: step.reads, writes: step.writes }));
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
  const err = (label: string) => () => { throw new Error('NETWORK_TRAP: outbound call blocked inside fixture runner (' + label + ')'); };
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
  const originals = {
    fetch: globalThis.fetch
  };
  (globalThis as any).fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    loopback(input) ? originals.fetch.call(globalThis, input, init) : err('fetch')(input, init)) as typeof fetch;
  try {
    const http = require('node:http');
    const https = require('node:https');
    originals['http.request'] = http.request;
    originals['https.request'] = https.request;
    http.request = err('http.request');
    https.request = err('https.request');
    http.get = err('http.get');
    https.get = err('https.get');
    return () => {
      (globalThis as any).fetch = originals.fetch;
      http.request = originals['http.request'];
      https.request = originals['https.request'];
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
      sessionLease.withLeaseLock(null, () => hooks.withProgression((state, snapshot, content) => {
        const resolution = phaseActor.parseEffectivePhases(snapshot);
        if (resolution.status !== 'resolved') {
          throw new Error('GATE_ADVANCE_REFUSED: effective phases ' + resolution.status);
        }
        const advancement = hooks.advanceFromChecked('network-review-verify', resolution.phases, snapshot, content);
        if (advancement.status !== 'advanced' || advancement.write === undefined) {
          throw new Error('GATE_ADVANCE_REFUSED: ' + advancement.status + ' from network-review-verify');
        }
        const enteredIndex = resolution.phases.findIndex((phase) => phase.name === advancement.to);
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

const compareRuns = (run1: string, run2: string) => {
  const relSet = (root: string): Set<string> => {
    const set = new Set<string>();
    for (const rel of walk(join(root, 'seo', 'satellite-network', NETWORK_ID))) {
      const full = join('seo/satellite-network/' + NETWORK_ID, rel);
      if (D13_PREFIXES.some((p) => full === p || full.startsWith(p))) set.add(full);
      const m = full.match(/seo\/satellite-network\/[^/]+\/(site-\d+)\/(.+)$/);
      if (m && D13_SITE_PATHS.some((p) => m[2].startsWith(p))) set.add(full);
    }
    return set;
  };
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
    const proc = Bun.spawnSync({ cmd: ['bun', fileURLToPath(import.meta.url), '--child', root, ...(TO_GATE ? ['--to-gate'] : [])], stdout: 'pipe', stderr: 'pipe', env: process.env });
    const reportPath = join(root, 'report.json');
    if (existsSync(reportPath)) reports.push(readJson<any>(reportPath));
    if (proc.exitCode !== 0) {
      const err = new TextDecoder().decode(proc.stderr);
      console.log('RUN ' + n + ' FAILED\n' + err.slice(0, 4000));
      process.exit(1);
    }
  }
  const det = compareRuns(join(RUNS_DIR, 'run-1'), join(RUNS_DIR, 'run-2'));
  const summary = {
    network_id: NETWORK_ID,
    ...(TO_GATE ? { stopped_at: GATE_STEP + ' (awaiting approval)' } : {}),
    tool_checks: { lighthouse: 'not run', blepsis: 'not run', exiftool: 'not run' },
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
