// Fixture helpers for contact-page-e2e.test.ts: a five-site fixture network
// under the OS temp dir with real provider/pool/plan output (sites 1-4 cover
// one site of each type; site-5 is a second local_qa ordered last so its
// contact slug and pair reserve against the affected draws once an update
// cycle marks it deployed). Page bodies are session-shaped text assembled by
// the real assemble-page CLI; audit evidence is fabricated like
// render-fixture-run.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { execProviderBuild, type Ctx } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import {
  finalBody,
  METHODOLOGY,
  REVIEW_KINDS,
  writeEvidence,
  writeManifest,
  writePageFile,
  type BriefDoc,
  type RunNet,
} from '../../arch-define-entity/test/editorial-identity-e2e.fixtures';

export {
  finalBody,
  METHODOLOGY,
  REVIEW_KINDS,
  writeEvidence,
  writeManifest,
  writePageFile,
  type BriefDoc,
  type RunNet,
};

// Session body like a batch writer's: paragraphs scoped by a per-site word
// (boilerplate identical across sites would trip the repeat check, digits
// would hit the dossier binding scan), one sentinel when the link plan wants
// a body link, one digit-free dilutor anchor per planned dilutor.
export function sessionBody(scope: string, brief: BriefDoc, opts: { methodology?: boolean } = {}): string {
  const dilutorAnchor = (title: string): string => {
    const cleaned = title.replace(/\d+(?:\.\d+)?/g, '').replace(/\s+/g, ' ').trim();
    return cleaned.length === 0 ? 'local guidance notes' : cleaned;
  };
  const paragraphs = [
    'this page explains the basics for homeowners reading ' + scope + '.',
    'each ' + scope + ' section keeps the advice short and plain.',
    opts.methodology === true ? METHODOLOGY : null,
    'call a licensed plumber when the ' + scope + ' job touches gas or mains.',
    brief.client_link?.position === 'body'
      ? (brief.slug === brief.planned_topn_slug
          ? '## ranked-list\n\n1. [[BODY_LINK_HOST]]'
          : 'the full ' + scope + ' write-up lives at [[BODY_LINK_HOST]] for reference.')
      : null,
    brief.dilutors.map((d) => 'see ' + scope + ' notes at [' + dilutorAnchor(d.title) + '](' + d.url + ').').join(' ') || null
  ].filter((line): line is string => line !== null);
  return paragraphs.join('\n\n') + '\n';
}

export const NETWORK_ID = 'contact-page-e2e-2026-q1';
export const NETWORK_ID_MISS = 'contact-page-e2e-miss-2026-q1';
export const NETWORK_ID_SHORT = 'contact-page-e2e-short-2026-q1';
export const NETWORK_ID_PAIRS = 'contact-page-e2e-pairs-2026-q1';
export const WORKTREE = join(import.meta.dir, '..', '..', '..', '..');
export const CONTENT_SCRIPTS = join(WORKTREE, '.claude/skills/write-satellite-content/scripts');
export const PREP = join(CONTENT_SCRIPTS, 'prepare-briefs.ts');
export const ASSEMBLE = join(CONTENT_SCRIPTS, 'assemble-page.ts');
export const FROZEN = '2026-05-10T12:00:00.000Z';
export const AFFECTED = ['site-1', 'site-2', 'site-3', 'site-4'] as const;
export const PEER = 'site-5';

export const CONTACT_POOL_REL = join('00-network', 'pools', 'slug-pools', 'contact', 'default.json');

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export function runScript(root: string, script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync({
    cmd: [process.execPath, script, ...args],
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: join(root, '.spec') },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

export function writeJson(file: string, value: unknown): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

export function writeFile(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, 'utf8')) as T;
}

export function treeBytes(root: string): Map<string, Buffer> {
  const map = new Map<string, Buffer>();
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) map.set(relative(root, full).split(sep).join('/'), readFileSync(full));
    }
  };
  walk(root);
  return map;
}

export function assertByteIdentical(label: string, before: Map<string, Buffer>, after: Map<string, Buffer>): void {
  const beforeKeys = [...before.keys()].sort();
  const afterKeys = [...after.keys()].sort();
  if (JSON.stringify(beforeKeys) !== JSON.stringify(afterKeys)) {
    throw new Error(label + ': file set drifted (' + afterKeys.length + ' vs ' + beforeKeys.length + ')');
  }
  for (const [rel, bytes] of before) {
    if (after.get(rel)?.equals(bytes) !== true) {
      throw new Error(label + ': ' + rel + ' is not byte-identical');
    }
  }
}

// Config: fixture sites 1-4 (one per type) plus extra local_qa clones ordered
// last. extraPeers widens the network for the pair-exhaustion halt.
export function buildConfig(networkId: string, extraPeers = 0): Record<string, unknown> {
  const base = readJson<Record<string, unknown>>(join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'));
  const sites = base.sites as Record<string, unknown>[];
  const byId = new Map(sites.map((site) => [site.site_id as string, site]));
  const qaSite = byId.get('site-4')!;
  const cloneSite = (siteId: string, source: Record<string, unknown>, city: string, region: string, domain: string): Record<string, unknown> => ({
    ...source,
    site_id: siteId,
    target_city: city,
    region,
    domain: { mode: 'new', preferred_name: domain }
  });
  const ordered = [
    byId.get('site-1')!,
    cloneSite('site-2', byId.get('site-2')!, 'Tucson', 'AZ', 'desertpipereview.example'),
    cloneSite('site-3', byId.get('site-3')!, 'Albuquerque', 'NM', 'riograndepipenotes.example'),
    byId.get('site-4')!,
    // The read-only peer follows the affected sites so its reserved contact
    // slug and pair are already drawn before the update plan replays picks.
    // Peer cities stay inside the recorded Tucson/Albuquerque geographies:
    // pools build per city-region, so a new city would starve qa pools.
    cloneSite('site-5', qaSite, 'Albuquerque', 'NM', 'desertdrainanswers.example')
  ];
  const peerCities = [
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM'],
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM'],
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM'],
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM'],
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM'],
    ['Tucson', 'AZ'],
    ['Albuquerque', 'NM']
  ] as const;
  for (let index = 0; index < extraPeers; index += 1) {
    const [city, region] = peerCities[index]!;
    ordered.push(cloneSite('site-' + String(index + 6), qaSite, city, region, 'qasite' + String(index + 6) + '.example'));
  }
  const localQa = ordered.filter((site) => site.site_type === 'local_qa').length;
  const strategy = { ...(base.strategy as Record<string, unknown>), site_type_distribution: { partner_business: 1, review_or_comparison: 1, info_or_blog: 1, local_qa: localQa } };
  // package.size is a {5,10,15} enum; stamp the nearest supported size so
  // widened networks stay schema-valid (5 sites -> 5, 9 -> 10, 15/17 -> 15).
  const packageSize = ordered.length <= 5 ? 5 : ordered.length <= 10 ? 10 : 15;
  return {
    ...base,
    network_id: networkId,
    network_dilutor_ledger_path: '.spec/workspaces/seo/satellite-network/' + networkId + '/ledger.json',
    package: { ...(base.package as Record<string, unknown>), size: packageSize },
    strategy,
    sites: ordered
  };
}

export function seedRoot(root: string, networkId: string, extraPeers = 0): RunNet {
  const controlRoot = join(root, '.spec', 'workspaces', 'seo', 'satellite-network', networkId);
  const artifactRoot = join(root, 'seo', 'satellite-network', networkId);
  mkdirSync(controlRoot, { recursive: true });
  mkdirSync(artifactRoot, { recursive: true });
  if (!existsSync(join(root, '.claude'))) symlinkSync(join(WORKTREE, '.claude'), join(root, '.claude'), 'dir');
  if (!existsSync(join(root, 'node_modules'))) symlinkSync(join(WORKTREE, 'node_modules'), join(root, 'node_modules'), 'dir');
  // prepare-briefs spawns batch-lane, which resolves the repo root via git.
  if (!existsSync(join(root, '.git'))) Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  const configPath = join(controlRoot, 'satellite-network-config.json');
  writeJson(configPath, buildConfig(networkId, extraPeers));
  return { root, networkId, controlRoot, artifactRoot, configPath };
}

// Real producers: providers + pools from the recorded fixture observations.
// build-pools validates observations.network_id against the config, so the
// observation file is copied to the run root with the network id rebound; the
// recorded page-records are cloned with unique lead words for the wider draw.
export async function buildNetworkInputs(net: RunNet): Promise<void> {
  const ctx: Ctx = { runRoot: net.root, artifactRoot: net.artifactRoot, controlRoot: net.controlRoot, report: [] };
  await execProviderBuild(ctx);
  const fixtureObs = readJson<Record<string, unknown>>(join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json'));
  const CLONE_WORDS = [
    'Cedar', 'Mesa', 'Sonoran', 'Verde', 'Pinyon', 'Ocotillo', 'Saguaro', 'Agave', 'Cholla', 'Yucca',
    'Basin', 'Arroyo', 'Canyon', 'Ridge', 'Butte', 'Meadow', 'Orchard', 'Willow', 'Juniper', 'Alder',
    'Aspen', 'Birch', 'Cottonwood', 'Elm', 'Fig', 'Holly', 'Ironwood', 'Locust', 'Maple', 'Oak',
    'Pecan', 'Quince', 'Rosewood', 'Spruce', 'Tamarisk', 'Upland', 'Valley', 'Walnut', 'Xeric', 'Yarrow',
    'Zephyr', 'Acacia', 'Broom', 'Creosote', 'Dale', 'Ember', 'Flint', 'Grove', 'Heath', 'Indigo',
    'Jade', 'Kestrel', 'Larch', 'Mulberry', 'Nettle', 'Olive', 'Poplar', 'Quartz', 'Rowan', 'Sage',
    'Thistle', 'Umber', 'Violet', 'Wisteria', 'Zinnia', 'Amaranth', 'Borage', 'Clover', 'Dogwood',
    'Elderberry', 'Fescue', 'Goldenrod', 'Henbane', 'Ivy',
    'Joepye', 'Kinnikinnick', 'Lupine', 'Milkweed', 'Nannyberry', 'Osier', 'Pawpaw', 'Quaking',
    'Redbud', 'Sedge', 'Tupelo', 'Umbel', 'Vervain', 'Waxmyrtle', 'Yerba', 'Zelkova', 'Ajuga', 'Burnet',
    'Cinquefoil', 'Daphne', 'Ephedra', 'Foxglove', 'Gallium', 'Horehound', 'Ipecac', 'Jacobinia', 'Kudzu',
    'Lavatera', 'Mallow', 'Nerine', 'Oxeye', 'Pimpernel', 'Quamash', 'Rampion', 'Sainfoin', 'Teasel',
    'Unicorn', 'Viscaria', 'Wallflower', 'Xeranthemum', 'Yarrow', 'Zauschneria', 'Achillea', 'Baptisia',
    'Coreopsis', 'Digitalis', 'Echinacea', 'Forsythia', 'Geranium', 'Hydrangea', 'Impatiens', 'Jasmine',
    'Kalmia', 'Lilac', 'Magnolia', 'Nasturtium', 'Oleander', 'Petunia', 'Quince', 'Rhodora', 'Spiraea',
    'Trumpet', 'Umbelwort', 'Verbena', 'Windflower', 'Yucca', 'Zephyranthes', 'Aster', 'Bergamot'
  ];
  const baseRecords = [...(fixtureObs.page_records as Record<string, unknown>[])];
  const records = fixtureObs.page_records as Record<string, unknown>[];
  let nextWord = 0;
  const groupWord = new Map<string, string>();
  for (const round of [1, 2, 3]) {
    for (const record of baseRecords) {
      const word = CLONE_WORDS[nextWord++];
      const group = String(record.group);
      if (!groupWord.has(group)) groupWord.set(group, CLONE_WORDS[nextWord++]);
      records.push({
        ...record,
        subject: String(record.subject) + ' ' + word,
        title: word + ' ' + String(record.title),
        slug: word.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + String(record.slug),
        group: group + ' ' + groupWord.get(group)
      });
    }
  }
  const obsPath = join(net.root, 'pool-observations-' + net.networkId + '.json');
  writeJson(obsPath, { ...fixtureObs, network_id: net.networkId });
  const mod = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/scripts/build-pools.ts'));
  const invoke = async (argv: string[], out: string[]): Promise<void> => {
    const errs: string[] = [];
    const code = await mod.main(argv, (chunk: string) => out.push(chunk), (chunk: string) => errs.push(chunk));
    if (code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + code + ' ' + errs.join('').trim());
  };
  await invoke(['--network-config', net.configPath, '--observations', obsPath, '--output-dir', join(net.artifactRoot, '00-network')], []);
}

// Fresh plans run fitted: seed the eligibility artifact through the producer
// helper after runInit. Init freezes the hosting labels and changes the config
// hash, so the binding must come from the final initialized inputs.
export async function seedEligible(net: RunNet): Promise<void> {
  const { writeAllEligible } = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/test/fit-helpers.ts'));
  await writeAllEligible(net.configPath, join(net.artifactRoot, '00-network'), join(net.controlRoot, 'ledger.json'), FROZEN);
  const mod = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/scripts/build-pools.ts'));
  const errs: string[] = [];
  const code = await mod.main(['--network-config', net.configPath, '--output-dir', join(net.artifactRoot, '00-network'), '--check'], () => undefined, (chunk: string) => errs.push(chunk));
  if (code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + code + ' ' + errs.join('').trim());
}

// The persona cell space caps local_qa at 4 archetypes x 3 temperaments = 12
// sites, so a 17-site config cannot be provisioned by build-pools at all.
// CONTACT_PAIRS_EXHAUSTED precedes pool consumption inside runPlan, so the
// inputs it reads before the halt are real here: providers from the real
// build-providers run and the recorded fixture citations.
export async function buildPreHaltInputs(net: RunNet): Promise<void> {
  const ctx: Ctx = { runRoot: net.root, artifactRoot: net.artifactRoot, controlRoot: net.controlRoot, report: [] };
  await execProviderBuild(ctx);
  copyFileSync(join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/citations.json'), join(net.artifactRoot, '00-network', 'citations.json'));
}

export function contentDir(net: RunNet, siteId: string): string {
  return join(net.artifactRoot, siteId, '04-content');
}

export function distFile(net: RunNet, siteId: string, urlPath: string): string {
  const rel = urlPath === '/' ? 'index.html' : urlPath.slice(1) + '/index.html';
  return join(net.artifactRoot, siteId, '07-build', 'dist', rel);
}

// Audit-internal sampling, replicated so evidence files line up with what
// runPerSite expects (same copy render-fixture-run carries).
function predictedSampleFiles(siteRoot: string, sampleSize: number): string[] {
  const dist = join(siteRoot, '07-build', 'dist');
  const sitemap = readJson<{ pages: Array<{ slug: string; url_path?: string; page_kind?: string }> }>(join(siteRoot, '03-ia', 'sitemap.json'));
  const entries = (sitemap.pages || [])
    .filter((page) => page.url_path !== undefined)
    .map((page) => {
      const route = page.url_path as string;
      const rel = route === '/' ? 'index.html' : route.slice(1) + '/index.html';
      return { slug: page.slug, page_kind: page.page_kind ?? page.slug, route, file_path: join(dist, rel) };
    });
  const byKind = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
  }
  const home = entries.find((entry) => entry.route === '/' || entry.slug === 'index' || entry.page_kind === 'home');
  const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
    .filter((entry): entry is (typeof entries)[number] => entry !== undefined);
  const remaining = entries
    .filter((entry) => !required.some((requiredEntry) => requiredEntry.file_path === entry.file_path))
    .sort((left, right) => sha256(left.file_path).localeCompare(sha256(right.file_path)));
  return [...required, ...remaining].slice(0, sampleSize).map((entry) => entry.file_path);
}

const slugForFile = (dist: string, filePath: string): string => {
  const rel = filePath
    .slice(dist.length + 1)
    .replace(/\\/g, '/')
    .replace(/\/index\.html$/, '')
    .replace(/\.html$/, '');
  return rel === 'index' || rel.length === 0 ? 'index' : rel;
};

// Fabricated lighthouse/contrast/exiftool evidence so the real per-site audit
// inside renderSites runs unmodified (same shape render-fixture-run writes).
export async function writeToolEvidence(net: RunNet, siteId: string, config: Record<string, unknown>): Promise<void> {
  const siteRoot = join(net.artifactRoot, siteId);
  const dist = join(siteRoot, '07-build', 'dist');
  const sampled = predictedSampleFiles(siteRoot, Number(config.lighthouse_sample_size_per_site ?? 6));
  const tokens = readFileSync(join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8');
  const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? 'light';
  const schemes = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
  const evidenceDir = join(net.root, '.fixture-evidence', siteId);
  mkdirSync(evidenceDir, { recursive: true });
  writeJson(join(evidenceDir, 'lighthouse.json'), {
    pages: sampled.map((f) => ({
      path: slugForFile(dist, f),
      scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 }
    }))
  });
  writeJson(join(evidenceDir, 'contrast.json'), {
    pages: sampled.flatMap((f) =>
      schemes.map((scheme) => ({
        path: slugForFile(dist, f),
        scheme,
        records: [
          {
            selector: '.text-role-body',
            excerpt: 'sample text',
            foreground: '#1F2937',
            fontSizePx: 16,
            fontWeight: 400,
            opacity: 1,
            backgrounds: [{ selector: 'body', color: '#FAF6EF', image: 'none', opacity: 1 }]
          }
        ]
      }))
    )
  });
  writeJson(join(evidenceDir, 'exiftool.json'), { images: [] });
}
