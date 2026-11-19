// Fixture helpers for editorial-identity-e2e.test.ts: builds a five-site
// network under the OS temp dir with real init/provider/pool/plan output, then
// freezes sites 4 (persona 1.0.0) and 5 (persona 1.1.0) as read-only peers of
// an update cycle covering sites 1-3. Content-phase pages are session bodies
// plus evidence/manifest records consistent with what assemble-page writes.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { execProviderBuild, type Ctx } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import type { LinkPlanPage } from '../../write-satellite-content/scripts/content-weaver-contract';
import {
  bodyLinks,
  injectClientLink,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  type AnchorJudgment,
} from '../../write-satellite-content/scripts/content-weaver-contract';
import { canChrome } from '../../dev-render-satellite/test/fixture-ctx';

export const NETWORK_ID = 'editorial-identity-e2e-2026-q1';
export const NETWORK_ID_POOL = 'editorial-identity-e2e-pool-2026-q1';
export const WORKTREE = join(import.meta.dir, '..', '..', '..', '..');
export const SCRIPTS = join(WORKTREE, '.claude/skills/write-satellite-content/scripts');
export const PREP = join(SCRIPTS, 'prepare-briefs.ts');
export const VERIFY = join(SCRIPTS, 'verify-network.ts');
export const ASSEMBLE = join(SCRIPTS, 'assemble-page.ts');
export const FROZEN = '2026-05-10T12:00:00.000Z';
export const ONE_PERSON = 'One person.';
export const DISCLAIMER = 'This guide is a general explainer, not professional advice.';
export const AUTHOR = 'Dana Whitfield';
// Review-kind pages (topn_list, comparison) must name the ranking criterion in
// a methodology note; provider_review is exempt. Keep it digit-free: review
// pages reject unsourced numbers.
export const METHODOLOGY = 'our methodology weighs Google rating first.';
export const REVIEW_KINDS = new Set(['topn_list', 'provider_review', 'comparison']);

export const AFFECTED = ['site-1', 'site-2', 'site-3'] as const;
export const PEER_LEGACY = 'site-4';
export const PEER_MODERN = 'site-5';

export interface RunNet {
  root: string;
  networkId: string;
  controlRoot: string;
  artifactRoot: string;
  configPath: string;
}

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

// Config: the fixture network control config, reordered and extended so two
// ledger peers sit read-only after the affected sites. site-4 keeps a 1.0.0
// persona (no editorial_identity) and site-5 a 1.1.0 persona whose identity is
// pre-reserved against every trailing affected draw; an affected site's draw
// blacklist replays only the entries that preceded it at deploy time, so both
// peers must follow the affected sites for personas to reproduce.
export function buildConfig(networkId: string): Record<string, unknown> {
  const base = readJson<Record<string, unknown>>(join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'));
  const sites = base.sites as Record<string, unknown>[];
  const byId = new Map(sites.map((site) => [site.site_id as string, site]));
  const blogSite = byId.get('site-3')!;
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
    cloneSite('site-3', blogSite, 'Albuquerque', 'NM', 'riograndepipenotes.example'),
    // Peers stay record-free (local_qa draws QA pools, not page records) so
    // upstream's all-peers record exclusion cannot drift the affected redraw.
    cloneSite('site-4', qaSite, 'Albuquerque', 'NM', 'abcplumbingdesk.example'),
    // A clone keeps its source's working_title; init refuses two sites sharing one.
    { ...cloneSite('site-5', qaSite, 'Tucson', 'AZ', 'sonorandrainjournal.example'), working_title: 'Sonoran Drain Journal' }
  ];
  (ordered[1] as { supplied_facts: unknown }).supplied_facts = { author_name: AUTHOR };
  const strategy = { ...(base.strategy as Record<string, unknown>), site_type_distribution: { partner_business: 1, review_or_comparison: 1, info_or_blog: 1, local_qa: 2 } };
  return {
    ...base,
    network_id: networkId,
    network_dilutor_ledger_path: '.spec/workspaces/seo/satellite-network/' + networkId + '/ledger.json',
    strategy,
    sites: ordered
  };
}

export function seedRoot(root: string, networkId: string): RunNet {
  const controlRoot = join(root, '.spec', 'workspaces', 'seo', 'satellite-network', networkId);
  const artifactRoot = join(root, 'seo', 'satellite-network', networkId);
  mkdirSync(controlRoot, { recursive: true });
  mkdirSync(artifactRoot, { recursive: true });
  if (!existsSync(join(root, '.claude'))) symlinkSync(join(WORKTREE, '.claude'), join(root, '.claude'), 'dir');
  // prepare-briefs spawns batch-lane, which resolves the repo root via git.
  if (!existsSync(join(root, '.git'))) Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  const configPath = join(controlRoot, 'satellite-network-config.json');
  writeJson(configPath, buildConfig(networkId));
  return { root, networkId, controlRoot, artifactRoot, configPath };
}

// Real producers: providers + pools from the recorded fixture observations.
// build-pools validates observations.network_id against the config, so the
// observation file is copied to the run root with the network id rebound.
export async function buildNetworkInputs(net: RunNet): Promise<void> {
  const ctx: Ctx = { runRoot: net.root, artifactRoot: net.artifactRoot, controlRoot: net.controlRoot, report: [] };
  await execProviderBuild(ctx);
  const fixtureObs = readJson<Record<string, unknown>>(join(WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json'));
  // The shared observation file predates the page-record pool: its 25 records
  // are too few for this 5-site record draw, so clone each group twice with a
  // unique alpha lead word (record_id is the slug; the pool smell gate keys
  // titles/slugs on their first non-numeric tokens, so a numeric suffix alone
  // would collide; group minimums stay intact because the whole hub/children
  // structure is copied under a suffixed group name).
  const CLONE_WORDS = [
    'Cedar', 'Mesa', 'Sonoran', 'Verde', 'Pinyon', 'Ocotillo', 'Saguaro', 'Agave', 'Cholla', 'Yucca',
    'Basin', 'Arroyo', 'Canyon', 'Ridge', 'Butte', 'Meadow', 'Orchard', 'Willow', 'Juniper', 'Alder',
    'Aspen', 'Birch', 'Cottonwood', 'Elm', 'Fig', 'Holly', 'Ironwood', 'Locust', 'Maple', 'Oak',
    'Pecan', 'Quince', 'Rosewood', 'Spruce', 'Tamarisk', 'Upland', 'Valley', 'Walnut', 'Xeric', 'Yarrow',
    'Zephyr', 'Acacia', 'Broom', 'Creosote', 'Dale', 'Ember', 'Flint', 'Grove', 'Heath', 'Indigo',
    'Jade', 'Kestrel', 'Larch', 'Mulberry', 'Nettle', 'Olive', 'Poplar', 'Quartz', 'Rowan', 'Sage',
    'Thistle', 'Umber', 'Violet', 'Wisteria', 'Yucca-R', 'Zinnia', 'Amaranth', 'Borage', 'Clover', 'Dogwood',
    'Elderberry', 'Fescue', 'Goldenrod', 'Henbane', 'Ivy',
    'Joepye', 'Kinnikinnick', 'Lupine', 'Milkweed', 'Nannyberry', 'Osier', 'Pawpaw', 'Quaking',
    'Redbud', 'Sedge', 'Tupelo', 'Umbel', 'Vervain', 'Waxmyrtle', 'Yerba', 'Zelkova', 'Ajuga', 'Burnet',
    'Cinquefoil', 'Daphne', 'Ephedra', 'Foxglove', 'Gallium', 'Horehound', 'Ipecac', 'Jacobinia', 'Kudzu',
    // The shared pool-observations file grew again (frozen hosting labels
    // reseeded the network); three clone rounds need 3*records + groups words.
    'Lavatera', 'Melilot', 'Nemesia', 'Origanum', 'Phacelia', 'Queen-Anne', 'Rudbeckia', 'Scabiosa',
    'Tagetes', 'Urceolate', 'Veronica', 'Woodruff', 'Xanthisma', 'Yarrow-B', 'Zantedeschia', 'Alcea',
    'Begonia', 'Calluna', 'Delphin', 'Eschscholzia', 'Felicia', 'Gaura', 'Heliotrope', 'Isotoma',
    'Jasione', 'Knautia', 'Linaria', 'Malva', 'Nigella', 'Omphalodes', 'Penstemon', 'Reseda',
    'Scopolia', 'Trifolium', 'Ursinia', 'Verbascum', 'Wahlenberg', 'Xerochrysum', 'Yucca-G', 'Zauschneria',
    'Alyssum-B', 'Baptisia', 'Campanula', 'Draba', 'Erigeron', 'Filipendula', 'Geum', 'Hosta',
    // The QA clone round needs 6 topic words plus one per cloned question (78) beyond the record rounds.
    'Impatiens', 'Jacaranda', 'Keckiella', 'Lambsquarters', 'Monardella', 'Nolina', 'Oxalis', 'Palafox',
    'Quamoclit', 'Ratibida', 'Senna', 'Tithonia', 'Uvularia', 'Viguiera', 'Wyethia', 'Xysmalobium',
    'Yulania', 'Zexmenia', 'Abronia', 'Bahia', 'Calochortus', 'Dimorphotheca', 'Eriogonum', 'Frasera',
    'Grindelia', 'Hymenoxys', 'Ipomopsis', 'Kallstroemia', 'Lesquerella', 'Machaeranthera', 'Nama', 'Nyctaginia',
    'Oenothera', 'Phemeranthus', 'Quincula', 'Ratany', 'Stanleya', 'Talinum', 'Uropappus', 'Venidium',
    'Whitlavia', 'Xeranthemum', 'Yabea', 'Zeltnera', 'Ayenia', 'Brickellia', 'Cucurbita', 'Datura',
    'Epilobium', 'Froelichia', 'Guardiola', 'Heuchera', 'Isocoma', 'Jatropha', 'Krameria', 'Lygodesmia',
    'Mirabilis', 'Notholaena', 'Opuntia', 'Proboscidea', 'Quercus', 'Rhus', 'Simmondsia', 'Tidestromia',
    'Ungnadia', 'Vauquelinia', 'Wislizenia', 'Ximenesia', 'Yermo', 'Zizia', 'Acourtia', 'Berlandiera',
    'Chaenactis', 'Dichelostemma', 'Encelia', 'Ferocactus', 'Gutierrezia', 'Hesperaloe', 'Isomeris', 'Janusia',
    'Koeleria', 'Lycium', 'Mentzelia', 'Nicotiana', 'Oxytheca'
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
  // The QA pools are sized for one site but two local_qa peers draw them
  // under the summed need, so clone each topic once and re-home its questions
  // under the cloned value; group must equal the topic value the joint draw
  // slugifies.
  const baseTopics = [...(fixtureObs.qa_topics as Record<string, unknown>[])];
  const topics = fixtureObs.qa_topics as Record<string, unknown>[];
  const baseQuestions = [...(fixtureObs.qa_questions as Record<string, unknown>[])];
  const questions = fixtureObs.qa_questions as Record<string, unknown>[];
  for (const topic of baseTopics) {
    const word = CLONE_WORDS[nextWord++];
    const value = word + ' ' + String(topic.value);
    topics.push({ ...topic, value });
    for (const q of baseQuestions) {
      if (q.group !== topic.value) continue;
      const qword = CLONE_WORDS[nextWord++];
      questions.push({
        ...q,
        question: qword + ' ' + String(q.question),
        slug: qword.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + String(q.slug),
        group: value
      });
    }
  }
  const obsPath = join(net.root, 'pool-observations.json');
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
  const { writeBoundOwnership } = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/test/ownership-helpers.ts'));
  const { seedDrawnAboutTitles } = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/test/about-titles-helpers.ts'));
  writeBoundOwnership(net.configPath, join(net.artifactRoot, '00-network'));
  await seedDrawnAboutTitles(net.configPath, join(net.artifactRoot, '00-network'));
  await writeAllEligible(net.configPath, join(net.artifactRoot, '00-network'), join(net.controlRoot, 'ledger.json'), FROZEN);
  const mod = await import(join(WORKTREE, '.claude/skills/arch-discover-providers/scripts/build-pools.ts'));
  const errs: string[] = [];
  const code = await mod.main(['--network-config', net.configPath, '--output-dir', join(net.artifactRoot, '00-network'), '--check', '--pages', 'plan'], () => undefined, (chunk: string) => errs.push(chunk));
  if (code !== 0) throw new Error('BUILD_POOLS_FAILED: exit ' + code + ' ' + errs.join('').trim());
}

export function contentDir(net: RunNet, siteId: string): string {
  return join(net.artifactRoot, siteId, '04-content');
}

// Valid 04-content/chrome.json matching the site sitemap's sectionRoots, so
// the verify chrome gate runs green. Call after runInit wrote 03-ia.
export function writeChrome(net: RunNet, siteId: string): void {
  canChrome({ artifactRoot: net.artifactRoot }, [siteId]);
}

// ---------- session body + assembled-consistent artifacts ----------

export interface BriefDoc {
  site_id: string;
  slug: string;
  page_kind: string;
  url_path: string;
  title: string;
  client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body'; qa_client_cta?: boolean };
  planned_topn_slug?: string | null;
  dilutors: { url: string; title: string }[];
  supplied_facts?: { author_name?: string; narrator_headcount?: string; background?: string };
}

export interface Plant {
  onePerson?: boolean;
  disclaimer?: string;
  extra?: string;
}

// Session body like a batch writer's: paragraphs scoped by a per-site word
// (boilerplate identical across sites would itself trip the repeat check, and
// digits would fail the unsourced-number scan on review pages), one sentinel
// when the link plan wants a body link, one dilutor token per planned dilutor.
export function sessionBody(scope: string, brief: BriefDoc, plant: Plant = {}): string {
  const paragraphs = [
    'this page explains the basics for homeowners reading ' + scope + '.',
    'each ' + scope + ' section keeps the advice short and plain.',
    plant.onePerson === true ? ONE_PERSON : null,
    plant.extra ?? null,
    'call a licensed plumber when the ' + scope + ' job touches gas or mains.',
    brief.client_link?.position === 'body' ? 'the full ' + scope + ' write-up lives at [[BODY_LINK_HOST]] for reference.' : null,
    plant.disclaimer ?? null,
    brief.dilutors.map((d) => 'see ' + scope + ' notes at [' + d.title + '](' + d.url + ').').join(' ') || null
  ].filter((line): line is string => line !== null);
  return paragraphs.join('\n\n') + '\n';
}

// What assemble-page computes as the final body before it writes the page:
// client-link injection, then the leading newline. Dilutor links are already
// written as [title](url) in the session body.
export function finalBody(session: string, brief: BriefDoc): string {
  const planPage: LinkPlanPage = {
    slug: brief.slug,
    page_kind: brief.page_kind as LinkPlanPage['page_kind'],
    client_link: brief.client_link,
    qa_client_cta: brief.client_link?.qa_client_cta,
    cross_links: []
  };
  const linked = injectClientLink(session, planPage);
  if (linked.refusal !== null) throw new Error('fixture: client link refused for ' + brief.site_id + '/' + brief.slug);
  return '\n' + linked.body.trimStart();
}

export function judgmentsFor(body: string): AnchorJudgment[] {
  return bodyLinks(body).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Fixture judgment ' + String(index) + ' fits the sentence.',
    session_id: 'e2e-session',
    tool_use_id: 'e2e-tool'
  }));
}

export function writePageFile(net: RunNet, siteId: string, slug: string, kind: string, urlPath: string, title: string, body: string): void {
  writeFile(join(contentDir(net, siteId), 'pages', slug + '.md'), serializeMarkdownDocument({
    slug,
    kind,
    _schema_version: '2.0.0',
    title,
    meta_description: 'Notes on ' + slug + ' for local readers.',
    schema_payload_path: '02-schema/schema.json',
    url_path: urlPath,
    _weaver_seed: sha256(siteId + ':' + slug).slice(0, 16),
    _weaver_skill_version: '1.0.0',
    _weave_run_id: 'content-' + siteId
  }, body));
}

export interface EvidenceOpts {
  // The assemble-page draft path hashes the injected body before the page
  // file exists; pass that body here. Otherwise the written page is hashed.
  body?: string;
  disclaimerSentence?: string;
  sessionHashForDisclaimer?: string;
}

export function writeEvidence(net: RunNet, siteId: string, slug: string, opts: EvidenceOpts = {}): void {
  const body = opts.body ?? parseMarkdownDocument(readFileSync(join(contentDir(net, siteId), 'pages', slug + '.md'), 'utf8')).body;
  const bodyHash = sha256(body);
  writeJson(join(contentDir(net, siteId), 'evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Notes on ' + slug + ' for local readers.',
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: judgmentsFor(body),
    applied_ideas: [],
    session_id: 'e2e-session',
    tool_use_id: 'e2e-tool',
    generation: { source: 'session', session_id: 'e2e-session', tool_use_id: 'e2e-tool', body_sha256: bodyHash },
    refusals: [],
    ...(opts.disclaimerSentence === undefined ? {} : {
      disclaimer_sentences: [opts.disclaimerSentence],
      disclaimer_body_sha256: opts.sessionHashForDisclaimer ?? bodyHash
    })
  });
}

export function writeManifest(net: RunNet, siteId: string, pages: { slug: string; kind: string; clientLink: BriefDoc['client_link']; dilutors: BriefDoc['dilutors'] }[]): void {
  writeJson(join(contentDir(net, siteId), 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: pages.map((page) => {
      const body = parseMarkdownDocument(readFileSync(join(contentDir(net, siteId), 'pages', page.slug + '.md'), 'utf8')).body;
      return {
        slug: page.slug,
        kind: page.kind,
        generation: { source: 'session', session_id: 'e2e-session', tool_use_id: 'e2e-tool', body_sha256: sha256(body) },
        links: [
          ...(page.clientLink === undefined ? [] : [{ kind: 'client', anchor_text: page.clientLink.anchor_text, anchor_type: page.clientLink.anchor_type, target_url: page.clientLink.url, position: page.clientLink.position }]),
          ...page.dilutors.map((dilutor) => ({ kind: 'dilutor', anchor_text: dilutor.title, anchor_type: 'dilutor', target_url: dilutor.url, position: 'dilutor' }))
        ],
        anchor_judgments_body_sha256: sha256(body),
        anchor_judgments: judgmentsFor(body)
      };
    })
  });
}

// A read-only peer's content root: one About page plus the manifest the repeat
// pass reads; no briefs, no evidence.
export function writePeerContent(net: RunNet, siteId: string, aboutSentence: string): void {
  writePageFile(net, siteId, 'about', 'about', '/about', 'About', 'plain notes from the ' + siteId + ' editor desk.\n\n' + aboutSentence + '\n');
  const body = parseMarkdownDocument(readFileSync(join(contentDir(net, siteId), 'pages', 'about.md'), 'utf8')).body;
  writeJson(join(contentDir(net, siteId), 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: [{
      slug: 'about',
      kind: 'about',
      generation: { source: 'session', session_id: 'e2e-session', tool_use_id: 'e2e-tool', body_sha256: sha256(body) },
      links: [],
      anchor_judgments_body_sha256: sha256(body),
      anchor_judgments: []
    }]
  });
}
