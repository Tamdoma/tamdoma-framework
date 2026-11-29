import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  assertClaimBindings,
  BODY_LINK_SENTINEL,
  bodyLinks,
  CANONICAL_PAGE_KINDS,
  injectClientLink,
  isReviewPageKind,
  loadProvidersDossier,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
  validateAnchorJudgments,
  type AnchorJudgment,
  type Dilutor,
  type DossierGeography,
  type LinkPlanPage,
} from '../scripts/content-weaver-contract';
import { EMPTY_GEOGRAPHY, main as assembleMain, swapContexts } from '../scripts/assemble-page';
import { livePrepRun, readJson } from './live-plan-run';
import { runMain } from './run-in-process';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const ASSEMBLE = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/assemble-page.ts');
// category-total-credit: the recorded apollo-house dossier and the total-only
// excerpt criterion 4 puts through assemble().
const TOTAL_FIXTURE = path.join(import.meta.dir, 'fixtures', 'category-total-credit');
const DATA_DIR = path.join(WORKTREE, '.claude/skills/write-satellite-content/data');
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateFrontmatter = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'page-frontmatter.schema.json'), 'utf8')) as object
);
const validateEvidence = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'page-evidence.schema.json'), 'utf8')) as object
);
const validateManifest = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'weave-manifest.schema.json'), 'utf8')) as object
);
const validateBrief = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'page-brief.schema.json'), 'utf8')) as object
);

const tmpRoots: string[] = [];

// dilutor-page-groups: a repair body is checked only against applied ideas
// whose outcome names the page, never a sibling group's.
describe('swapContexts page scoping', () => {
  test('applied ideas whose outcome slugs omit the page contribute no context', () => {
    const update = {
      cycle_id: 'cycle-1',
      bound_body_sha256: null,
      ideas: [
        {
          idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: 'https://old.example/a', candidate_urls: ['https://new.example/a'], slugs: ['page-a'] },
          outcome: { status: 'applied', slugs: ['page-a'], dilutor_url: 'https://new.example/a' },
          planned_slug: null
        },
        {
          idea: { kind: 'dilutor_refresh', idea_id: 'd2', replace_url: 'https://old.example/a', candidate_urls: ['https://new.example/b'], slugs: ['page-b'] },
          outcome: { status: 'applied', slugs: ['page-b'], dilutor_url: 'https://new.example/b' },
          planned_slug: null
        }
      ]
    };
    const onA = swapContexts(update as never, 'page-a');
    expect(onA.length).toBe(1);
    expect(onA[0].dilutorUrl).toBe('https://new.example/a');
    // page-b sees only its own group's swap; a page in neither group sees none.
    expect(swapContexts(update as never, 'page-b').map((ctx) => ctx.dilutorUrl)).toEqual(['https://new.example/b']);
    expect(swapContexts(update as never, 'page-c')).toEqual([]);
  });
});
afterEach(() => {
  for (const dir of tmpRoots.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const SLUG = 'frozen-pipes';
const SITE = 'site-1';
const CLIENT = { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home' };
const DILUTOR: Dilutor = { url: 'https://gov.example/permits', title: 'Permit Guide' };

interface Fixture {
  root: string;
  contentDir: string;
  briefPath: string;
  bodyPath: string;
  evidencePath: string;
  pagePath: string;
}

function makeSite(): Fixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'assemble-page-')));
  tmpRoots.push(root);
  const contentDir = path.join(root, SITE, '04-content');
  return {
    root,
    contentDir,
    briefPath: path.join(contentDir, 'briefs', SLUG + '.json'),
    bodyPath: path.join(contentDir, 'bodies', SLUG + '.body.md'),
    evidencePath: path.join(contentDir, 'evidence', SLUG + '.json'),
    pagePath: path.join(contentDir, 'pages', SLUG + '.md'),
  };
}

function write(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeJson(file: string, value: unknown): void {
  write(file, JSON.stringify(value, null, 2) + '\n');
}

function baseBrief(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: SITE,
    slug: SLUG,
    page_kind: 'article',
    url_path: '/' + SLUG,
    title: 'Why Pipes Burst',
    schema_payload_path: '02-schema/schema.json',
    dilutors: [DILUTOR],
    proper_noun_allowlist: ['Tucson', 'Pima County'],
    provider_context: null,
    client_url: CLIENT.url,
    editorial_identity: {
      identity_id: 'ed-07',
      site_reason: 'Document how Tucson homeowners compare cooling contractors.',
      topic_focus: 'Residential cooling repair and maintenance',
      research_method: 'Permit records plus published provider pricing',
      voice: 'Measured technician-adjacent explainer',
    },
    direction: {
      reader_purpose: 'A Tucson homeowner comparing plumbing work gets a grounded answer here.',
      required_facts: ['the named Tucson conditions', 'the linked sources behind claims'],
      section_intents: ['open on the reader problem', 'show what the evidence says', 'close on the next step'],
    },
    tone_of_voice: 'The site sounds measured and plain, with grounded explanations for readers.',
    temperament: 'neutral',
    writing_instructions: 'Write as a measured technician-adjacent explainer: favor grounded comparisons, calm confidence and concrete details without sounding salesy.',
    voice_seed: {
      sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
      formality: 3,
      clause_depth_target: 2,
    },
    ...overrides,
  };
}

const CLEAN_BODY = [
  'Cold mornings strain old pipe joints in Tucson homes.',
  '',
  'See [the permit checklist](' + DILUTOR.url + ') before starting.',
  '',
  'Crews photograph each shutoff before work begins.',
  '',
].join('\n');

function planPage(brief: ReturnType<typeof baseBrief>): LinkPlanPage {
  const clientLink = brief.client_link as LinkPlanPage['client_link'] | undefined;
  return {
    slug: brief.slug as string,
    page_kind: brief.page_kind as string,
    ...(clientLink === undefined ? {} : { client_link: { url: clientLink.url, anchor_type: clientLink.anchor_type, anchor_text: clientLink.anchor_text, position: clientLink.position } }),
    cross_links: [],
  };
}

// The final body exactly as assembly produces it: the session body (which
// already carries the writer's dilutor links) through the client-link injector,
// then serialized and re-parsed so hashes match the page file.
function expectedFinalBody(sessionBody: string, brief: ReturnType<typeof baseBrief>): string {
  const linked = injectClientLink(sessionBody, planPage(brief));
  if (linked.refusal !== null) throw new Error('fixture must place the client link');
  return parseMarkdownDocument(serializeMarkdownDocument({ slug: SLUG }, linked.body)).body;
}

function judgmentsFor(finalBody: string): AnchorJudgment[] {
  return bodyLinks(finalBody).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
  }));
}

function writeDraft(fx: Fixture, finalBody: string, overrides: Record<string, unknown> = {}): string {
  const judgedHash = sha256(finalBody);
  const draft = {
    _schema_version: '1.0.0',
    slug: SLUG,
    meta_description: 'Practical notes on frozen pipes for Tucson homes.',
    anchor_judgments_body_sha256: judgedHash,
    anchor_judgments: judgmentsFor(finalBody),
    claim_bindings: [],
    applied_ideas: [],
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
    ...overrides,
  };
  writeJson(fx.evidencePath, draft);
  return judgedHash;
}

async function assemble(root: string, briefPath: string, bodyPath: string): Promise<{ exit: number; stdout: string; stderr: string }> {
  // specRoot binds <root>/.spec because the bunfig preload leaves
  // TAMDOMA_TEST_SPEC_ROOT pointing at a sandbox dir otherwise.
  const res = await runMain(assembleMain, [briefPath, bodyPath], { repoRoot: root, specRoot: path.join(root, '.spec') });
  return { exit: res.code, stdout: res.stdout, stderr: res.stderr };
}

function seedClean(fx: Fixture, body = CLEAN_BODY, brief = baseBrief()): { finalBody: string; judgedHash: string } {
  writeJson(fx.briefPath, brief);
  write(fx.bodyPath, body);
  const finalBody = expectedFinalBody(body, brief);
  const judgedHash = writeDraft(fx, finalBody);
  return { finalBody, judgedHash };
}

// satellite-body-routes: the membership check reads the site's sitemap
// record. Minimal valid sitemap under the fixture site root; extra routes
// extend the route set a body may link to.
function writeSitemap(fx: Fixture, extraRoutes: { url_path: string; slug: string; display_title: string }[] = []): void {
  const routes = [
    { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 },
    { url_path: '/frozen-pipes', slug: 'frozen-pipes', page_kind: 'article', parent_url_path: '/', display_title: 'Frozen Pipes', depth: 1 },
    { url_path: '/contact', slug: 'contact', page_kind: 'contact', parent_url_path: '/', display_title: 'Contact', depth: 1 },
    ...extraRoutes.map((route) => ({
      url_path: route.url_path,
      slug: route.slug,
      page_kind: 'article',
      parent_url_path: '/',
      display_title: route.display_title,
      depth: route.url_path.split('/').length - 1
    }))
  ];
  writeJson(path.join(path.dirname(fx.contentDir), '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: 'tucson-plumbing-co',
    site_type: 'info_or_blog',
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-tucson',
    pages: routes
  });
}

// A body h1 is a second title channel: the renderer prints the planned title
// as the hero h1, so assembly reports one `body_h1` finding per h1 the
// detector sees, under the `paragraphs` kind with page scope (paragraph-0).
// The check runs on the session body before link injection, so a page with an
// h1 never reaches hash or link checks.
describe('body h1 findings refuse with the body line and text', () => {
  test('an ATX h1 reports its body line and text, once per heading', async () => {
    const fx = makeSite();
    const body = '# Why Pipes Burst\n\nCold mornings strain old pipe joints in Tucson homes.\n\n# Second Title\n\nSee [the permit checklist](' + DILUTOR.url + ') before starting.\n';
    seedClean(fx, body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING paragraphs ' + SLUG + ' paragraph-0 body_h1: body line 1 Why Pipes Burst');
    expect(res.stdout).toContain('ASSEMBLY_FINDING paragraphs ' + SLUG + ' paragraph-0 body_h1: body line 5 Second Title');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a setext h1 reports its body line and text', async () => {
    const fx = makeSite();
    const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\nFrozen Pipes\n===\n\nSee [the permit checklist](' + DILUTOR.url + ') before starting.\n';
    seedClean(fx, body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING paragraphs ' + SLUG + ' paragraph-0 body_h1: body line 3 Frozen Pipes');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('the same body without the h1 lines assembles clean', async () => {
    const fx = makeSite();
    seedClean(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(res.stdout).not.toContain('body_h1');
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });

  test('h2 headings and an h1 inside a fenced block are not findings', async () => {
    const fx = makeSite();
    const body = CLEAN_BODY + '## a second heading\n\n```\n# not a heading\n```\n';
    seedClean(fx, body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).not.toContain('body_h1');
  });
});

// category-total-credit criterion 4: assemble() reaches the exemption
// through runReviewPageChecks — a recorded excerpt whose only printed figure
// is the admitted category total assembles clean, while a provider's own
// figure equal to the total printed without its source is a claim finding.
describe('category-total-credit through assemble', () => {
  const dossier = loadProvidersDossier(path.join(TOTAL_FIXTURE, '00-network/providers.json'));
  const geo = dossier.geographies.find((g) => g.target_city === 'Greenwich Village') as DossierGeography;
  const bindings = JSON.parse(fs.readFileSync(path.join(TOTAL_FIXTURE, 'bindings', 'testosterone-clinics-new-york-reviewed.json'), 'utf8'));
  const excerptBody = fs.readFileSync(path.join(TOTAL_FIXTURE, 'excerpts', 'testosterone-clinics-new-york-reviewed', '04.md'), 'utf8');

  function totalBrief(): Record<string, unknown> {
    return baseBrief({
      page_kind: 'provider_review',
      provider_context: geo,
      client_url: 'https://apollohousenyc.com/',
      client_name: 'Apollo House',
      dilutors: [],
      proper_noun_allowlist: [],
    });
  }

  test('the recorded total-only excerpt assembles clean', async () => {
    const fx = makeSite();
    const brief = totalBrief();
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, excerptBody);
    // assembly checks claims on the post-injection body; with no client link
    // that is '\n' + the session body (finalBodyFor's canonical form).
    writeDraft(fx, expectedFinalBody(excerptBody, brief), { claim_bindings: bindings });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a provider-owned 15 printed without its source is a claim finding', async () => {
    const fx = makeSite();
    const brief = totalBrief();
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, 'Apollo House offers 15 categories.\n');
    writeDraft(fx, expectedFinalBody('Apollo House offers 15 categories.\n', brief), { claim_bindings: bindings });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING paragraphs ' + SLUG + ' paragraph-1 claim_binding_wrong_provider: 15');
  });
});

// page-noun-builder criteria 1/2/3: assembly rebuilds the page's dilutor
// publisher names (title runs plus the recorded citation publisher for the
// same URLs) and the site/network region names from records beside the
// site ancestor, so a brief baked before those inputs existed still passes.
describe('page-noun-builder allowlist inputs', () => {
  const PUB_URL = 'https://kffhealthnews.org/story-1';
  const PUB_DILUTOR = { url: PUB_URL, title: 'Cleveland Clinic Treatment Guide' };

  function writeNetworkRecords(fx: Fixture): void {
    // 00-network/citations.json sits beside the site directory.
    writeJson(path.join(fx.root, '00-network', 'citations.json'), {
      _schema_version: '1.0.0',
      citations: [
        { url: PUB_URL, title: 'KFF Story', publisher: 'KFF Health News', source_url: PUB_URL, observed_at: '2026-09-01' },
        { url: 'https://nih.gov/other', title: 'NIH Page', publisher: 'Sibling Publisher House', source_url: 'https://nih.gov/other', observed_at: '2026-09-01' }
      ]
    });
    // The config lands under the spec root at <repo>/.spec keyed by the
    // network id, which is the site ancestor's parent directory name.
    const networkId = path.basename(fx.root);
    writeJson(path.join(fx.root, '.spec/workspaces/seo/satellite-network', networkId, 'satellite-network-config.json'), {
      _schema_version: '0.6.0',
      network_id: networkId,
      geography: { country: 'US', region: 'AZ', city: 'Tucson', service_area: ['Tucson', 'Gulf Breeze'] },
      sites: [{ site_id: SITE, site_type: 'info_or_blog', target_city: 'Tucson', domain: { mode: 'new', preferred_name: 'site1.example' } }],
      per_site_overrides: []
    });
  }

  test('a body naming the dilutor title run, citation publisher and service-area entry assembles', async () => {
    const fx = makeSite();
    writeNetworkRecords(fx);
    const brief = baseBrief({
      dilutors: [PUB_DILUTOR],
      // A brief baked before the new inputs existed carries only the old list.
      proper_noun_allowlist: ['Tucson', 'Pima County']
    });
    const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\n' +
      'See [the permit checklist](' + PUB_URL + ') before starting.\n\n' +
      'Cleveland Clinic treated a burst main while KFF Health News reported Gulf Breeze cleanup.\n';
    seedClean(fx, body, brief);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a name absent from every allowed input still fails; a sibling-page citation publisher never admits it', async () => {
    const fx = makeSite();
    writeNetworkRecords(fx);
    const brief = baseBrief({ dilutors: [PUB_DILUTOR] });
    const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\n' +
      'See [the permit checklist](' + PUB_URL + ') before starting.\n\n' +
      'Sibling Publisher House noted the repair.\n';
    seedClean(fx, body, brief);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('unknown_proper_noun');
    expect(res.stdout).toContain('Sibling Publisher House');
  });

  test('a proper noun inside a heading line is not judged', async () => {
    const fx = makeSite();
    const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\n' +
      'See [the permit checklist](' + DILUTOR.url + ') before starting.\n\n' +
      '## Acme Consortium Winter Checklist\n\n' +
      'Crews photograph each shutoff before work begins.\n';
    seedClean(fx, body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).not.toContain('unknown_proper_noun');
  });
});

describe('AC5.1 findings refuse with page and paragraph', () => {
  test('off-allowlist proper noun reports the paragraph', async () => {
    const fx = makeSite();
    const dirty = CLEAN_BODY.replace('Crews photograph', 'The Acme Consortium rates crews and photograph');
    seedClean(fx, dirty);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING paragraphs ' + SLUG + ' paragraph-3');
    expect(res.stdout).toContain('unknown_proper_noun');
    expect(res.stdout).toContain('Acme Consortium');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a missing anchor judgment names the link paragraph', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, CLEAN_BODY);
    const finalBody = expectedFinalBody(CLEAN_BODY, brief);
    const judgments = judgmentsFor(finalBody).filter((j) => j.target_url !== DILUTOR.url);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgments,
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-2');
    expect(res.stdout).toContain(DILUTOR.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

describe('a stored contact brief carrying the retired form fact', () => {
  // form-topic-silence criterion 1: prepare-briefs stopped emitting
  // contact_form_fact, but the schema key stays optional, so a brief
  // written before the removal still validates and assembles.
  test('a contact brief with contact_form_fact validates and assembles', async () => {
    const fx = makeSite();
    const brief = baseBrief({
      page_kind: 'contact',
      contact_form_fact: 'The page renders a contact form whose messages are not delivered.',
    });
    seedClean(fx, CLEAN_BODY, brief);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });
});

describe('AC5.2 clean assembly writes contract output', () => {
  test('exits 0, prints ASSEMBLY_OK, and writes page plus evidence', () => {
    const fx = makeSite();
    const { finalBody, judgedHash } = seedClean(fx);
    const proc = Bun.spawnSync({
      cmd: [process.execPath, ASSEMBLE, fx.briefPath, fx.bodyPath],
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const res = { exit: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
    expect(res.stderr).toBe('');
    expect(res.exit).toBe(0);
    expect(res.stdout.trim()).toBe('ASSEMBLY_OK ' + SLUG + ' ' + sha256(finalBody));

    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).toBe(finalBody);
    expect(validateFrontmatter(page.frontmatter), JSON.stringify(validateFrontmatter.errors)).toBe(true);
    expect(page.frontmatter.title).toBe('Why Pipes Burst');
    expect(page.frontmatter.meta_description).toBe('Practical notes on frozen pipes for Tucson homes.');
    expect(page.frontmatter.kind).toBe('article');
    expect(page.frontmatter.placed_links).toBeUndefined();

    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
    expect(evidence.anchor_judgments_body_sha256).toBe(judgedHash);
    const generation = evidence.generation as Record<string, unknown>;
    expect(generation.body_sha256).toBe(sha256(finalBody));
    expect(generation.source).toBe('session');
    // The generation stamp carries the draft's ids through unchanged, so an
    // already-written draft assembles byte-identically under the loosened
    // schema (optional-evidence-ids D4).
    expect(generation.session_id).toBe('session-1');
    expect(generation.tool_use_id).toBe('toolu-1');

    const manifest = {
      _schema_version: '1.0.0',
      site_id: SITE,
      placed_dilutor_urls: [],
      pages: [
        {
          slug: SLUG,
          kind: 'article',
          generation,
          links: [
            { kind: 'dilutor', anchor_text: DILUTOR.title, anchor_type: 'dilutor', target_url: DILUTOR.url, position: 'dilutor' },
          ],
          anchor_judgments_body_sha256: evidence.anchor_judgments_body_sha256,
          anchor_judgments: evidence.anchor_judgments,
        },
      ],
    };
    expect(validateManifest(manifest), JSON.stringify(validateManifest.errors)).toBe(true);
  });

  test('a draft without session/tool ids assembles, and its stamp and manifest validate without them', async () => {
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    // A writer that never saw harness ids omits them at every level the old
    // schema required them: draft root, each anchor judgment; the assembled
    // generation stamp must then carry none either (optional-evidence-ids).
    const draft = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    delete draft.session_id;
    delete draft.tool_use_id;
    for (const judgment of draft.anchor_judgments as Record<string, unknown>[]) {
      delete judgment.session_id;
      delete judgment.tool_use_id;
    }
    fs.writeFileSync(fx.evidencePath, JSON.stringify(draft, null, 2) + '\n');

    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stderr + res.stdout).toBe(0);
    expect(res.stdout.trim()).toBe('ASSEMBLY_OK ' + SLUG + ' ' + sha256(finalBody));

    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
    const generation = evidence.generation as Record<string, unknown>;
    expect(generation).not.toHaveProperty('session_id');
    expect(generation).not.toHaveProperty('tool_use_id');

    const manifest = JSON.parse(fs.readFileSync(path.join(fx.contentDir, 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; generation: Record<string, unknown>; anchor_judgments: Record<string, unknown>[] }[];
    };
    expect(validateManifest(manifest), JSON.stringify(validateManifest.errors)).toBe(true);
    const row = manifest.pages.find((page) => page.slug === SLUG)!;
    expect(row.generation).not.toHaveProperty('session_id');
    expect(row.generation).not.toHaveProperty('tool_use_id');
    for (const judgment of row.anchor_judgments) {
      expect(judgment).not.toHaveProperty('session_id');
      expect(judgment).not.toHaveProperty('tool_use_id');
    }
  });

  test('a draft carrying no slug assembles, and the written evidence takes the brief slug', async () => {
    // satellite-writer-contract: the script owns the draft slug — a writer
    // draft with the key absent assembles and assembly stamps brief.slug.
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    writeDraft(fx, finalBody, { slug: undefined });

    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stderr + res.stdout).toBe(0);
    expect(res.stdout).not.toContain('evidence_slug_mismatch');
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence.slug).toBe(SLUG);
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test('a draft carrying another page\'s slug assembles and is overwritten with the brief slug', async () => {
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    writeDraft(fx, finalBody, { slug: 'other-page' });

    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stderr + res.stdout).toBe(0);
    expect(res.stdout).not.toContain('evidence_slug_mismatch');
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence.slug).toBe(SLUG);
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test('a draft without _schema_version assembles, and the evidence is stamped 1.0.0', async () => {
    const fx = makeSite();
    seedClean(fx);
    const draft = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    delete draft._schema_version;
    fs.writeFileSync(fx.evidencePath, JSON.stringify(draft, null, 2) + '\n');

    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stderr + res.stdout).toBe(0);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence._schema_version).toBe('1.0.0');
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test('body-position client link replaces the sentinel and stays judged', async () => {
    const fx = makeSite();
    const brief = baseBrief({ client_link: { ...CLIENT, position: 'body' }, dilutors: [] });
    writeJson(fx.briefPath, brief);
    const body = 'Cold mornings strain old pipe joints.\n\nAsk [[BODY_LINK_HOST]] about shutoffs.\n';
    write(fx.bodyPath, body);
    // parity-test-fold (criterion 2): hand-written expected final body — the
    // session body with the sentinel swapped for the emitted anchor/target —
    // so a wrong placement or target lands red instead of moving with the
    // injector under test.
    const finalBody = '\nCold mornings strain old pipe joints.\n\nAsk [' + CLIENT.anchor_text + '](' + CLIENT.url + ') about shutoffs.\n';
    writeDraft(fx, finalBody);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(0);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).toBe(finalBody);
  });

  test('a phrased partial_match anchor from the evidence draft is the emitted text', async () => {
    const fx = makeSite();
    const PHRASED = 'this Tucson plumbing crew';
    const brief = baseBrief({
      client_link: { ...CLIENT, anchor_type: 'partial_match', position: 'body' },
      dilutors: [],
    });
    writeJson(fx.briefPath, brief);
    const body = 'Cold mornings strain old pipe joints.\n\nAsk [[BODY_LINK_HOST]] about shutoffs.\n';
    write(fx.bodyPath, body);
    const finalBody = '\n' + body.replace('[[BODY_LINK_HOST]]', '[' + PHRASED + '](' + CLIENT.url + ')');
    writeDraft(fx, finalBody, { client_anchor_text: PHRASED });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).toContain('[' + PHRASED + '](' + CLIENT.url + ')');
    expect(page.body).not.toContain(CLIENT.anchor_text);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test('a leftover sentinel on a page with no client link is a links finding', async () => {
    const fx = makeSite();
    writeJson(fx.briefPath, baseBrief({ dilutors: [] }));
    const body = 'Cold mornings strain old pipe joints.\n\nAsk [[BODY_LINK_HOST]] about shutoffs.\n';
    write(fx.bodyPath, body);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: 'a'.repeat(64),
      anchor_judgments: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('body_link_sentinel_leftover');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a footer-position client link appends no <footer> block', async () => {
    const fx = makeSite();
    const brief = baseBrief({ client_link: { ...CLIENT, position: 'footer' }, dilutors: [] });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, 'Cold mornings strain old pipe joints.\n');
    const finalBody = parseMarkdownDocument(
      serializeMarkdownDocument({ slug: SLUG }, 'Cold mornings strain old pipe joints.\n')
    ).body;
    writeDraft(fx, finalBody);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).not.toContain('<footer>');
    expect(page.body).not.toContain(CLIENT.url);
  });
});

describe('AC5.3 prose is never rewritten', () => {
  test('every non-link body line is byte-identical in the final page', async () => {
    const fx = makeSite();
    const sessionBody = [
      'Pipe walls thin out after decades of mineral wear.',
      '',
      'See [the permit checklist](' + DILUTOR.url + ') before starting.',
      '',
      'Ask [[BODY_LINK_HOST]] for a pressure reading.',
    ].join('\n');
    const brief = baseBrief({ client_link: { ...CLIENT, position: 'body' }, dilutors: [DILUTOR] });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, sessionBody);
    writeDraft(fx, expectedFinalBody(sessionBody, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(0);
    const pageBody = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body;
    const proseLines = sessionBody
      .split('\n')
      .filter((line) => !line.includes('[[') && !line.includes(']]'));
    for (const line of proseLines) {
      expect(pageBody.split('\n')).toContain(line);
    }
  });
});

describe('AC5.4 stale evidence and retargeted links refuse with a links diagnostic', () => {
  function setup(fx: Fixture, mutateBody: (body: string) => string, mutateEvidence?: (e: Record<string, unknown>) => void) {
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const originalFinal = expectedFinalBody(CLEAN_BODY, brief);
    write(fx.bodyPath, mutateBody(CLEAN_BODY));
    const draft: Record<string, unknown> = {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: sha256(originalFinal),
      anchor_judgments: judgmentsFor(originalFinal),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      ...(mutateEvidence ? mutateEvidence(draftSeed(originalFinal)) : {}),
    };
    writeJson(fx.evidencePath, draft);
    return originalFinal;
  }
  function draftSeed(finalBody: string): Record<string, unknown> {
    return { anchor_judgments: judgmentsFor(finalBody) };
  }

  test('edited judged body with old evidence refuses', async () => {
    const fx = makeSite();
    setup(fx, (body) => body + 'One more sentence on valves.\n');
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('recomputed generation hash with stale judgment hash refuses', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const edited = CLEAN_BODY + 'One more sentence on valves.\n';
    const originalFinal = expectedFinalBody(CLEAN_BODY, brief);
    const editedFinal = expectedFinalBody(edited, brief);
    write(fx.bodyPath, edited);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: sha256(originalFinal),
      anchor_judgments: judgmentsFor(editedFinal),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: sha256(editedFinal) },
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a changed link target refuses', async () => {
    const fx = makeSite();
    const brief = baseBrief({ dilutors: [{ url: 'https://gov.example/permits-v2', title: 'Permit Guide' }] });
    writeJson(fx.briefPath, brief);
    const originalBrief = baseBrief();
    const staleFinal = expectedFinalBody(CLEAN_BODY, originalBrief);
    write(fx.bodyPath, CLEAN_BODY);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: sha256(expectedFinalBody(CLEAN_BODY, brief)),
      anchor_judgments: judgmentsFor(staleFinal),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

describe('AC5.5 SOURCE_CHANGED guard', () => {
  const REFRESH_IDEA = {
    idea: { kind: 'refresh', idea_id: 'idea-1', slug: SLUG, source_body_sha256: 'a'.repeat(64), angle: 'seasonal', rationale: 'stale' },
    outcome: { status: 'pending' },
    planned_slug: null,
  };

  function existingPage(fx: Fixture, body: string): string {
    write(fx.pagePath, serializeMarkdownDocument({
      slug: SLUG,
      kind: 'article',
      _schema_version: '2.0.0',
      title: 'Old Title',
      meta_description: 'Old description.',
      schema_payload_path: '02-schema/schema.json',
      url_path: '/' + SLUG,
      _weaver_seed: 'seedabc',
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-9',
    }, body));
    return sha256(parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body);
  }

  test('bound hash plus a changed on-disk page refuses with no write', async () => {
    const fx = makeSite();
    const oldBody = 'Old page body about pipes.\n';
    existingPage(fx, oldBody);
    const boundHash = sha256('\n' + oldBody);
    const brief = baseBrief({
      update: { cycle_id: 'cycle-1', bound_body_sha256: boundHash, ideas: [{ ...REFRESH_IDEA, idea: { ...REFRESH_IDEA.idea, source_body_sha256: boundHash } }] },
    });
    writeJson(fx.briefPath, brief);
    // On-disk page differs from the bound hash.
    write(fx.pagePath, serializeMarkdownDocument({
      slug: SLUG, kind: 'article', _schema_version: '2.0.0', title: 'Old Title',
      meta_description: 'Old description.', schema_payload_path: '02-schema/schema.json',
      url_path: '/' + SLUG, _weaver_seed: 'seedabc', _weaver_skill_version: '0.1.0', _weave_run_id: 'run-9',
    }, 'Someone else edited this page.\n'));
    write(fx.bodyPath, CLEAN_BODY);
    const { finalBody } = { finalBody: expectedFinalBody(CLEAN_BODY, brief) };
    writeDraft(fx, finalBody);
    const before = fs.readFileSync(fx.pagePath, 'utf8');
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING SOURCE_CHANGED ' + SLUG);
    expect(fs.readFileSync(fx.pagePath, 'utf8')).toBe(before);
  });

  test('a new page with a null bound hash skips the check', async () => {
    const fx = makeSite();
    const brief = baseBrief({
      update: { cycle_id: 'cycle-1', bound_body_sha256: null, ideas: [REFRESH_IDEA] },
    });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, CLEAN_BODY);
    writeDraft(fx, expectedFinalBody(CLEAN_BODY, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(0);
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });

  test('bound hash matching the on-disk page proceeds', async () => {
    const fx = makeSite();
    const oldBody = 'Old page body about pipes.\n';
    const boundHash = existingPage(fx, oldBody);
    const brief = baseBrief({
      update: { cycle_id: 'cycle-1', bound_body_sha256: boundHash, ideas: [{ ...REFRESH_IDEA, idea: { ...REFRESH_IDEA.idea, source_body_sha256: boundHash } }] },
    });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, CLEAN_BODY);
    writeDraft(fx, expectedFinalBody(CLEAN_BODY, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(0);
    const fm = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).frontmatter;
    expect(fm._weave_run_id).toBe('run-9');
    expect(fm._weaver_seed).toBe('seedabc');
  });
});

describe('F2 refusals pipeline', () => {
  const CLIENT_REFUSAL = {
    page_slug: SLUG,
    planned_anchor: CLIENT.anchor_text,
    planned_position: 'body',
    planned_target_url: CLIENT.url,
    reason: 'anchor_text_mismatch',
    candidate_section_excerpt: 'Ask about shutoffs.',
    probe_response: 'NO',
    weaver_recommended_action: 'Re-run link planning with a topically compatible body-link target.',
  };

  test('F2.2 a NO verdict records an anchor_text_mismatch refusal and the page completes', async () => {
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    const judgments = judgmentsFor(finalBody).map((j, i) =>
      i === 0 ? { ...j, verdict: 'NO' as const, rationale: 'Anchor does not fit.' } : j
    );
    writeDraft(fx, finalBody, { anchor_judgments: judgments });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.stderr).toBe('');
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(fs.existsSync(fx.pagePath)).toBe(true);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as {
      refusals: { planned_target_url: string; reason: string }[];
    };
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
    expect(evidence.refusals.length).toBe(1);
    expect(evidence.refusals[0].reason).toBe('anchor_text_mismatch');
    expect(evidence.refusals[0].planned_target_url).toBe(judgments[0].target_url);
  });

  test('F2.3 a draft refusal matching the client-link URL omits the link and completes', async () => {
    const fx = makeSite();
    const brief = baseBrief({ client_link: { ...CLIENT, position: 'body' }, dilutors: [] });
    writeJson(fx.briefPath, brief);
    // No sentinel in the session body: the worker writes prose around the link.
    const body = 'Cold mornings strain old pipe joints.\n\nAsk about shutoff valves early.\n';
    write(fx.bodyPath, body);
    const finalBody = parseMarkdownDocument(serializeMarkdownDocument({ slug: SLUG }, body)).body;
    writeDraft(fx, finalBody, { refusals: [CLIENT_REFUSAL] });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.stderr).toBe('');
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).not.toContain(CLIENT.url);
    expect(page.body).not.toContain('[[BODY_LINK_HOST]]');
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as {
      refusals: { reason: string; planned_target_url: string }[];
    };
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
    expect(evidence.refusals).toEqual([CLIENT_REFUSAL]);
  });

  test('F2.3 without a matching refusal the missing body host stays a blocking links finding', async () => {
    const fx = makeSite();
    writeJson(fx.briefPath, baseBrief({ client_link: { ...CLIENT, position: 'body' }, dilutors: [] }));
    const body = 'Cold mornings strain old pipe joints.\n\nAsk about shutoff valves early.\n';
    write(fx.bodyPath, body);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: 'a'.repeat(64),
      anchor_judgments: [],
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0');
    expect(res.stdout).toContain('no_natural_host');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

describe('F3.1 body links place on question_detail and cluster pages', () => {
  for (const kind of ['question_detail', 'topic_cluster', 'geo_cluster']) {
    test(kind + ' body link replaces the sentinel with no extra marker', async () => {
      const fx = makeSite();
      const brief = baseBrief({
        page_kind: kind,
        dilutors: [],
        client_link: { ...CLIENT, position: 'body' },
      });
      writeJson(fx.briefPath, brief);
      const body = 'Short cycling wears the compressor.\n\nAsk [[BODY_LINK_HOST]] about diagnostics.\n';
      write(fx.bodyPath, body);
      writeDraft(fx, expectedFinalBody(body, brief));
      const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
      expect(res.stderr).toBe('');
      expect(res.exit, res.stdout + res.stderr).toBe(0);
      const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
      expect(page.body).toContain('[' + CLIENT.anchor_text + '](' + CLIENT.url + ')');
    });
  }
});

describe('AC3.1 writer links and claim bindings on the final body', () => {
  test('a planned dilutor missing from the body fails dilutor_link_missing', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY.replace('[the permit checklist](' + DILUTOR.url + ')', 'the permit checklist');
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG);
    expect(res.stdout).toContain('dilutor_link_missing: ' + DILUTOR.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a parenthesized dilutor URL assembles and survives verify-bound checks', async () => {
    const PAREN_URL = 'https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)';
    const parenDilutor = { url: PAREN_URL, title: 'Eastside' };
    const fx = makeSite();
    const brief = baseBrief({ dilutors: [parenDilutor] });
    writeJson(fx.briefPath, brief);
    const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\nSee [the Eastside guide](' + PAREN_URL + ') before starting.\n\nCrews photograph each shutoff before work begins.\n';
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).toContain(PAREN_URL);
    // The verify-network path reruns both readers on the finalized body.
    assertClaimBindings(page.body, [], EMPTY_GEOGRAPHY, { dilutorUrls: [PAREN_URL], clientUrl: CLIENT.url, pageKind: 'article', pageSlug: SLUG, plannedTopnSlug: null });
    validateAnchorJudgments(page.body, sha256(page.body), judgmentsFor(page.body));
  });

  test('a removed or retargeted parenthesized dilutor still fails dilutor_link_missing', async () => {
    const PAREN_URL = 'https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)';
    const OTHER_URL = 'https://en.wikipedia.org/wiki/Madison_(village)';
    const parenDilutor = { url: PAREN_URL, title: 'Eastside' };

    const removed = makeSite();
    const briefRemoved = baseBrief({ dilutors: [parenDilutor] });
    writeJson(removed.briefPath, briefRemoved);
    const bodyRemoved = 'Cold mornings strain old pipe joints in Tucson homes.\n\nCrews photograph each shutoff before work begins.\n';
    write(removed.bodyPath, bodyRemoved);
    writeDraft(removed, expectedFinalBody(bodyRemoved, briefRemoved));
    const resRemoved = await assemble(removed.root, removed.briefPath, removed.bodyPath);
    expect(resRemoved.exit).toBe(1);
    expect(resRemoved.stdout).toContain('dilutor_link_missing: ' + PAREN_URL);

    const swapped = makeSite();
    const briefSwapped = baseBrief({ dilutors: [parenDilutor] });
    writeJson(swapped.briefPath, briefSwapped);
    const bodySwapped = 'Cold mornings strain old pipe joints in Tucson homes.\n\nSee [the Madison guide](' + OTHER_URL + ') before starting.\n';
    write(swapped.bodyPath, bodySwapped);
    writeDraft(swapped, expectedFinalBody(bodySwapped, briefSwapped));
    const resSwapped = await assemble(swapped.root, swapped.briefPath, swapped.bodyPath);
    expect(resSwapped.exit).toBe(1);
    expect(resSwapped.stdout).toContain('dilutor_link_missing: ' + PAREN_URL);
  });

  test('a planned dilutor linked twice fails dilutor_link_duplicate', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY + '\nSee [the checklist again](' + DILUTOR.url + ') too.\n';
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('dilutor_link_duplicate: ' + DILUTOR.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a planned dilutor with an empty anchor fails dilutor_anchor_empty', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY.replace('[the permit checklist](' + DILUTOR.url + ')', '[](' + DILUTOR.url + ')');
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('dilutor_anchor_empty: ' + DILUTOR.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a planned dilutor whose anchor is a URL fails dilutor_anchor_is_url', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY.replace(
      '[the permit checklist](' + DILUTOR.url + ')',
      '[' + DILUTOR.url + '](' + DILUTOR.url + ')'
    );
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('dilutor_anchor_is_url: ' + DILUTOR.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('an unplanned absolute link fails outbound_link_unplanned', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY + '\nRead [another guide](https://other.example/x) here.\n';
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('outbound_link_unplanned: https://other.example/x');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a bare URL in reader text assembles and stays plain text', async () => {
    // satellite-writer-contract: a web address printed as text is advice, not
    // a refusal; it lands on the page unlinked.
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    const body = CLEAN_BODY + '\nRaw source at https://raw.example/doc.\n';
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).not.toContain('raw_url_in_text');
    const pageBody = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body;
    expect(pageBody).toContain('https://raw.example/doc');
    expect(bodyLinks(pageBody).some((link) => link.target_url === 'https://raw.example/doc')).toBe(false);
  });

  test('a binding naming no dossier entry fails claim_binding_unknown_fact', async () => {
    const fx = makeSite();
    const brief = baseBrief();
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, CLEAN_BODY);
    writeDraft(fx, expectedFinalBody(CLEAN_BODY, brief), {
      claim_bindings: [{
        claim: 'Something',
        provider: 'Nobody',
        dossier_ref: { kind: 'fact', key: 'not a dossier claim' },
        source_url: 'https://s.example/x',
        observed_at: '2026-09-01',
      }],
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('claim_binding_unknown_fact');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('planned_topn_slug scopes the item-1 client-link exemption to the planned page', async () => {
    const geography = {
      target_city: 'Tucson',
      providers: [
        {
          name: 'Client Co',
          website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          google_rating: { value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          google_review_count: null,
          google_business_profile: null,
          facts: []
        },
        {
          name: 'Rival Air',
          website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          google_rating: { value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          google_review_count: null,
          google_business_profile: null,
          facts: []
        }
      ],
      ranking: {
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    };
    const topnBrief = (overrides: Record<string, unknown>) => baseBrief({
      page_kind: 'topn_list',
      dilutors: [],
      proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home'],
      provider_context: geography,
      ...overrides
    });
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n1. [Client Co](https://client.example/) leads.\n2. Rival Air follows.\n';

    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief({ planned_topn_slug: SLUG }));
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief({})));
    const planned = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(planned.exit, planned.stdout + planned.stderr).toBe(0);

    for (const overrides of [{ planned_topn_slug: 'other-topn' }, {}]) {
      fs.rmSync(fx.pagePath, { force: true });
      writeJson(fx.briefPath, topnBrief(overrides));
      const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
      expect(res.exit, res.stdout + res.stderr).toBe(1);
      expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 client_link_misplaced');
      expect(fs.existsSync(fx.pagePath)).toBe(false);
    }
  });

  // archetype-copy-rules criterion 6: a top-N body written to the new rules —
  // provider numbers cited inline in methodology, intro or blurb prose and
  // none in rank items, with no page-level Source: line — passes the
  // claim-binding check through assembly, planned client link included.
  test('a top-N body citing provider numbers inline outside rank items assembles clean', async () => {
    const CLIENT_GBP = 'https://www.google.com/maps/place/ChIJclient00';
    const RIVAL_GBP = 'https://www.google.com/maps/place/ChIJrival000';
    const geography = {
      target_city: 'Tucson',
      providers: [
        {
          name: 'Client Co',
          website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          google_rating: { value: 4.9, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
          google_review_count: { value: 512, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
          google_business_profile: { value: CLIENT_GBP, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
          facts: [{ claim: 'Average emergency response time of 3 hours across Tucson service calls', source_url: 'https://client.example/response', observed_at: '2026-09-01' }]
        },
        {
          name: 'Rival Air',
          website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          google_rating: { value: 4.2, source_url: RIVAL_GBP, observed_at: '2026-09-01' },
          google_review_count: null,
          google_business_profile: { value: RIVAL_GBP, source_url: RIVAL_GBP, observed_at: '2026-09-01' },
          facts: []
        }
      ],
      ranking: {
        label: 'Google rating',
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 4.9, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 4.2, source_url: RIVAL_GBP, observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    };
    const topnBrief = () => baseBrief({
      page_kind: 'topn_list',
      dilutors: [],
      client_link: { ...CLIENT, position: 'body' },
      planned_topn_slug: SLUG,
      proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google'],
      provider_context: geography
    });
    const body = [
      'Intro notes for Tucson cooling crews.',
      '',
      'Methodology: ranked by Google rating. Client Co holds a [4.9 rating across 512 reviews](' + CLIENT_GBP + ') and answers in 3 hours on client.example; Rival Air posts a [4.2 rating](' + RIVAL_GBP + ').',
      '',
      '## Our ranked list',
      '',
      '1. [[BODY_LINK_HOST]]',
      '2. Rival Air',
      '',
      '## Entry notes',
      '',
      'Client Co answers fast at [4.9 rating across 512 reviews](' + CLIENT_GBP + ') and posts a 3 hour response on client.example.',
      'Rival Air keeps steady crews with a [4.2 rating](' + RIVAL_GBP + ').',
      '',
      'Pick the crew that fits your call.'
    ].join('\n');
    const bindings = [
      { claim: 'rating', provider: 'Client Co', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
      { claim: 'reviews', provider: 'Client Co', dossier_ref: { kind: 'google_review_count', key: 'google_review_count' }, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
      { claim: 'response', provider: 'Client Co', dossier_ref: { kind: 'fact', key: 'Average emergency response time of 3 hours across Tucson service calls' }, source_url: 'https://client.example/response', observed_at: '2026-09-01' },
      { claim: 'rating', provider: 'Rival Air', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: RIVAL_GBP, observed_at: '2026-09-01' }
    ];

    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief()), { claim_bindings: bindings });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });

  test('a label-less provider_context assembles on the derived label and on the raw criterion', async () => {
    // criterion-label criterion 4: a pre-fix prep brief's ranking has no label.
    // satellite-writer-contract: naming the label stays advice — the raw
    // criterion body assembles the same way the derived-label body does.
    const geography = {
      target_city: 'Tucson',
      providers: [
        {
          name: 'Client Co',
          website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          google_rating: null,
          google_review_count: { value: 500, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          google_business_profile: null,
          facts: []
        },
        {
          name: 'Rival Air',
          website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          google_rating: null,
          google_review_count: { value: 400, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
          google_business_profile: null,
          facts: []
        }
      ],
      ranking: {
        criterion: 'google_review_count',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 500, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 400, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    };
    const topnBrief = () => baseBrief({
      page_kind: 'topn_list',
      dilutors: [],
      proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google'],
      provider_context: geography
    });
    const labeledBody = 'Methodology: ranked by number of Google reviews.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, labeledBody);
    writeDraft(fx, expectedFinalBody(labeledBody, topnBrief()));
    const pass = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(pass.exit, pass.stdout + pass.stderr).toBe(0);
    expect(pass.stdout).toContain('ASSEMBLY_OK ' + SLUG);

    fs.rmSync(fx.pagePath, { force: true });
    const rawBody = 'Methodology: ranked by google_review_count.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    write(fx.bodyPath, rawBody);
    writeDraft(fx, expectedFinalBody(rawBody, topnBrief()));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(res.stdout).not.toContain('methodology_note_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });

  // derived-criterion-label criterion 1: the frozen sun-aesthetic shape — a
  // custom criterion with no label — loads through the real dossier loader
  // and assembles a page naming the derived label; on base the loader halts
  // PROVIDERS_SCHEMA_INVALID requires a label.
  test('the reported label-less custom dossier loads and a derived-label topn assembles', async () => {
    const sourced = (value: string) => ({ value, source_url: 'https://phx.example/client', observed_at: '2026-09-01' });
    const criterion = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    const dossierPath = path.join(makeSite().root, 'providers.json');
    const providers = {
      _schema_version: '1.0.0',
      network_id: 'label-derive',
      active: true,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [{
        target_city: 'Tucson',
        providers: [
          {
            name: 'Client Co',
            website: sourced('https://client.example/'),
            city: sourced('Tucson'),
            google_rating: null,
            google_review_count: null,
            google_business_profile: null,
            facts: []
          },
          {
            name: 'Rival Air',
            website: sourced('https://rival.example/'),
            city: sourced('Tucson'),
            google_rating: null,
            google_review_count: null,
            google_business_profile: null,
            facts: []
          }
        ],
        ranking: {
          criterion,
          direction: 'desc',
          evidence: [
            { provider: 'Client Co', value: 18, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
            { provider: 'Rival Air', value: 14, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
          ],
          order: ['Client Co', 'Rival Air']
        }
      }]
    };
    writeJson(dossierPath, providers);
    const dossier = loadProvidersDossier(dossierPath);
    const geography = dossier.geographies[0];
    expect((geography.ranking as { label: string }).label).toBe('treatment menu breadth');

    const topnBrief = () => baseBrief({
      page_kind: 'topn_list',
      dilutors: [],
      proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google'],
      provider_context: geography
    });
    const body = 'Methodology: ranked by treatment menu breadth.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief()));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  // derived-criterion-label criterion 2: the #528 artifact baked the raw
  // criterion into the brief's label; parseRanking derives instead. Naming the
  // readable label stays advice — the raw-criterion body assembles too.
  test('a byte-equal stored label assembles on the derived label and on the raw criterion', async () => {
    const sourced = (value: string) => ({ value, source_url: 'https://phx.example/client', observed_at: '2026-09-01' });
    const criterion = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    const geography = {
      target_city: 'Tucson',
      providers: [
        {
          name: 'Client Co',
          website: sourced('https://client.example/'),
          city: sourced('Tucson'),
          google_rating: null,
          google_review_count: null,
          google_business_profile: null,
          facts: []
        },
        {
          name: 'Rival Air',
          website: sourced('https://rival.example/'),
          city: sourced('Tucson'),
          google_rating: null,
          google_review_count: null,
          google_business_profile: null,
          facts: []
        }
      ],
      ranking: {
        criterion,
        label: criterion,
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 18, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 14, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    };
    const topnBrief = () => baseBrief({
      page_kind: 'topn_list',
      dilutors: [],
      proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google'],
      provider_context: geography
    });
    const labeledBody = 'Methodology: ranked by treatment menu breadth.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, labeledBody);
    writeDraft(fx, expectedFinalBody(labeledBody, topnBrief()));
    const pass = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(pass.exit, pass.stdout + pass.stderr).toBe(0);
    expect(pass.stdout).toContain('ASSEMBLY_OK ' + SLUG);

    fs.rmSync(fx.pagePath, { force: true });
    const rawBody = 'Methodology: ranked by ' + criterion + '.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    write(fx.bodyPath, rawBody);
    writeDraft(fx, expectedFinalBody(rawBody, topnBrief()));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(res.stdout).not.toContain('methodology_note_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(true);
  });

  test('a stale judgments hash fails before link and binding checks run', async () => {
    const fx = makeSite();
    // The plan changed the dilutor URL after the draft was bound: with the
    // judged-hash check gating link/binding checks, only the mismatch lands.
    const brief = baseBrief({ dilutors: [{ url: 'https://gov.example/permits-v2', title: 'Permit Guide' }] });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, CLEAN_BODY);
    const finalBody = expectedFinalBody(CLEAN_BODY, brief);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: 'a'.repeat(64),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('anchor_judgment_body_mismatch');
    expect(res.stdout).not.toContain('dilutor_link_missing');
    expect(res.stdout).not.toContain('outbound_link_unplanned');
    expect(res.stdout).not.toContain('claim_binding');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

describe('AC5.6 swap-repair assembly', () => {
  const OLD_URL = 'https://old.example/guide';
  const NEW_URL = 'https://new.example/guide';

  const PUBLISHED_BODY = [
    'Hard water shortens heater life.',
    '',
    'See [Old Guide](' + OLD_URL + ') for the checklist.',
    '',
    'Crews document each valve.',
    '',
  ].join('\n');

  function swapBrief(): Record<string, unknown> {
    return baseBrief({
      dilutors: [{ url: OLD_URL, title: 'Old Guide' }],
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        ideas: [
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: OLD_URL, candidate_urls: [NEW_URL] },
            outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW_URL },
            planned_slug: null,
          },
        ],
      },
    });
  }

  function writeSwapPage(fx: Fixture, body: string): void {
    write(fx.pagePath, serializeMarkdownDocument({
      slug: SLUG, kind: 'article', _schema_version: '2.0.0', title: 'Pipes',
      meta_description: 'Notes.', schema_payload_path: '02-schema/schema.json',
      url_path: '/' + SLUG, _weaver_seed: 'seedabc', _weaver_skill_version: '0.1.0', _weave_run_id: 'run-9',
    }, body));
  }

  function swapDraft(fx: Fixture, rawBody: string): void {
    const finalBody = '\n' + rawBody;
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Notes on pipes.',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'd1' }],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
  }

  const REPAIRED_BODY = PUBLISHED_BODY.replace(
    '[Old Guide](' + OLD_URL + ')',
    '[Fresh Guide](' + NEW_URL + ')'
  );

  const OLD2_URL = 'https://old.example/checklist';
  const NEW2_URL = 'https://new.example/checklist';

  const DUAL_BODY = [
    'Hard water shortens heater life.',
    '',
    'See [Old Guide](' + OLD_URL + ') and [Old Checklist](' + OLD2_URL + ') for details.',
    '',
    'Crews document each valve.',
    '',
  ].join('\n');

  const BOTH_FIXED_BODY = DUAL_BODY
    .replace('[Old Guide](' + OLD_URL + ')', '[Fresh Guide](' + NEW_URL + ')')
    .replace('[Old Checklist](' + OLD2_URL + ')', '[Fresh Checklist](' + NEW2_URL + ')');

  const ONE_FIXED_BODY = DUAL_BODY.replace(
    '[Old Guide](' + OLD_URL + ')',
    '[Fresh Guide](' + NEW_URL + ')'
  );

  function dualSwapBrief(): Record<string, unknown> {
    return baseBrief({
      dilutors: [
        { url: OLD_URL, title: 'Old Guide' },
        { url: OLD2_URL, title: 'Old Checklist' },
      ],
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        ideas: [
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: OLD_URL, candidate_urls: [NEW_URL] },
            outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW_URL },
            planned_slug: null,
          },
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'd2', replace_url: OLD2_URL, candidate_urls: [NEW2_URL] },
            outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW2_URL },
            planned_slug: null,
          },
        ],
        sources: [{ slug: SLUG, body_sha256: sha256(DUAL_BODY), body: DUAL_BODY }],
      },
    });
  }

  function dualSwapDraft(fx: Fixture, rawBody: string): void {
    const finalBody = '\n' + rawBody;
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Notes on pipes.',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [
        { cycle_id: 'cycle-1', idea_id: 'd1' },
        { cycle_id: 'cycle-1', idea_id: 'd2' },
      ],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
  }

  test('a clean swap repair writes the retargeted body verbatim', async () => {
    const fx = makeSite();
    writeSwapPage(fx, PUBLISHED_BODY);
    writeJson(fx.briefPath, swapBrief());
    write(fx.bodyPath, REPAIRED_BODY);
    swapDraft(fx, REPAIRED_BODY);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(0);
    const pageBody = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body;
    expect(pageBody).toBe('\n' + REPAIRED_BODY);
    expect(pageBody).not.toContain(OLD_URL);
  });

  test('a body still linking replace_url refuses', async () => {
    const fx = makeSite();
    writeSwapPage(fx, PUBLISHED_BODY);
    writeJson(fx.briefPath, swapBrief());
    write(fx.bodyPath, PUBLISHED_BODY);
    swapDraft(fx, PUBLISHED_BODY);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-');
    expect(res.stdout).toContain(OLD_URL);
  });

  test('a missing dilutor_url link refuses', async () => {
    const fx = makeSite();
    writeSwapPage(fx, PUBLISHED_BODY);
    writeJson(fx.briefPath, swapBrief());
    const noSwap = PUBLISHED_BODY.replace('[Old Guide](' + OLD_URL + ')', 'the permit checklist');
    write(fx.bodyPath, noSwap);
    swapDraft(fx, noSwap);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG);
  });

  test('a two-swap repair body fixing only one swap refuses the residual link', async () => {
    const fx = makeSite();
    writeSwapPage(fx, DUAL_BODY);
    writeJson(fx.briefPath, dualSwapBrief());
    write(fx.bodyPath, ONE_FIXED_BODY);
    dualSwapDraft(fx, ONE_FIXED_BODY);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('dilutor_swap_pending: Old Checklist -> ' + OLD2_URL);
    expect(res.stdout).not.toContain('dilutor_swap_pending: Fresh Guide');
    // Refusal writes nothing: the published pre-repair page stays verbatim.
    expect(parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body).toBe('\n' + DUAL_BODY);
  });

  test('a two-swap repair body fixing both swaps writes the page', async () => {
    const fx = makeSite();
    writeSwapPage(fx, DUAL_BODY);
    writeJson(fx.briefPath, dualSwapBrief());
    write(fx.bodyPath, BOTH_FIXED_BODY);
    dualSwapDraft(fx, BOTH_FIXED_BODY);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const pageBody = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8')).body;
    expect(pageBody).toBe('\n' + BOTH_FIXED_BODY);
    expect(pageBody).not.toContain(OLD_URL);
    expect(pageBody).not.toContain(OLD2_URL);
  });

  // content-length-caps D1: a non-empty meta_description carries no length
  // cap; the check refuses only the absent or empty case.
  test('a meta_description over 180 characters assembles clean', async () => {
    const fx = makeSite();
    const longDescription = 'Practical notes on frozen pipes for Tucson homes written for owners who want the full diagnostic picture before they call a crew and pay for the same visit a second time around the calendar year.';
    expect(longDescription.length).toBeGreaterThan(180);
    const { finalBody } = seedClean(fx);
    writeDraft(fx, finalBody, { meta_description: longDescription });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).not.toContain('meta_description_missing_or_invalid');
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.frontmatter.meta_description).toBe(longDescription);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence.meta_description).toBe(longDescription);
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test.each([
    ['empty', { meta_description: '' }],
    ['missing', { meta_description: null }],
  ])('a %s meta_description refuses with meta_description_missing_or_invalid', async (_label, override) => {
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    const overrides: Record<string, unknown> = override.meta_description === null ? {} : { meta_description: override.meta_description };
    const draftPath = fx.evidencePath;
    writeDraft(fx, finalBody, overrides);
    if (override.meta_description === null) {
      const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8')) as Record<string, unknown>;
      delete draft.meta_description;
      writeJson(draftPath, draft);
    }
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('meta_description_missing_or_invalid: meta_description');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a marked disclaimer sentence verbatim in the session body passes', async () => {
    const fx = makeSite();
    const disclaimer = 'This site is published independently of the companies it covers.';
    const body = CLEAN_BODY + disclaimer + '\n';
    const { finalBody } = seedClean(fx, body);
    writeDraft(fx, finalBody, {
      disclaimer_sentences: [disclaimer],
      disclaimer_body_sha256: sha256(body),
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.stderr).toBe('');
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence.disclaimer_sentences).toEqual([disclaimer]);
    expect(evidence.disclaimer_body_sha256).toBe(sha256(body));
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  // content-length-caps D2: marked disclaimer sentences carry no count cap;
  // the kept rules are verbatim presence and the body hash.
  test('two marked disclaimer sentences verbatim in the body assemble', async () => {
    const fx = makeSite();
    const one = 'This site is published independently of the companies it covers.';
    const two = 'It is run by one person.';
    const body = CLEAN_BODY + one + ' ' + two + '\n';
    const { finalBody } = seedClean(fx, body);
    writeDraft(fx, finalBody, {
      disclaimer_sentences: [one, two],
      disclaimer_body_sha256: sha256(body),
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.stderr).toBe('');
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence.disclaimer_sentences).toEqual([one, two]);
    expect(validateEvidence(evidence), JSON.stringify(validateEvidence.errors)).toBe(true);
  });

  test('a marked disclaimer sentence absent from the session body refuses', async () => {
    const fx = makeSite();
    const { finalBody } = seedClean(fx);
    writeDraft(fx, finalBody, {
      disclaimer_sentences: ['A disclaimer the session body never wrote.'],
      disclaimer_body_sha256: sha256(CLEAN_BODY),
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('disclaimer_sentence_absent');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a disclaimer hash not matching the session body refuses', async () => {
    const fx = makeSite();
    const disclaimer = 'This site is published independently of the companies it covers.';
    const body = CLEAN_BODY + disclaimer + '\n';
    const { finalBody } = seedClean(fx, body);
    writeDraft(fx, finalBody, {
      disclaimer_sentences: [disclaimer],
      disclaimer_body_sha256: sha256('some other body'),
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('disclaimer_body_sha256_mismatch');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('concurrent assemblies leave link-plan and dilutors untouched', async () => {
    const fxA = makeSite();
    const fxB = makeSite();
    fs.cpSync(fxA.root, fxB.root, { recursive: true });
    writeJson(path.join(fxA.contentDir, 'link-plan.json'), { pages: [] });
    writeJson(path.join(fxA.contentDir, 'dilutors.json'), { pages: [] });
    writeJson(path.join(fxB.contentDir, 'link-plan.json'), { pages: [] });
    writeJson(path.join(fxB.contentDir, 'dilutors.json'), { pages: [] });
    const beforeA = fs.readFileSync(path.join(fxA.contentDir, 'link-plan.json'));
    const beforeD = fs.readFileSync(path.join(fxA.contentDir, 'dilutors.json'));
    const { finalBody } = { finalBody: expectedFinalBody(CLEAN_BODY, baseBrief()) };
    writeJson(fxA.briefPath, baseBrief());
    write(fxA.bodyPath, CLEAN_BODY);
    writeDraft(fxA, finalBody);
    writeJson(fxB.briefPath, baseBrief());
    write(fxB.bodyPath, CLEAN_BODY);
    writeDraft(fxB, finalBody);
    const [a, b] = [await assemble(fxA.root, fxA.briefPath, fxA.bodyPath), await assemble(fxB.root, fxB.briefPath, fxB.bodyPath)];
    expect(a.exit).toBe(0);
    expect(b.exit).toBe(0);
    expect(fs.readFileSync(path.join(fxA.contentDir, 'link-plan.json'))).toEqual(beforeA);
    expect(fs.readFileSync(path.join(fxA.contentDir, 'dilutors.json'))).toEqual(beforeD);
  });
});

describe('sourced-name-allowlist assembly', () => {
  // A geography whose provider carries a sourced fact claim naming a person.
  const factGeography = (ranking: Record<string, unknown>): Record<string, unknown> => ({
    target_city: 'Tucson',
    providers: [
      {
        name: 'Client Co',
        website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_rating: { value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: [
          { claim: 'Founded by physician Dr. Vaidehi Patel, MD in 2019', source_url: 'https://phx.example/client-facts', observed_at: '2026-09-01' }
        ]
      },
      {
        name: 'Rival Air',
        website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_rating: { value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        { provider: 'Rival Air', value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
      ],
      order: ['Client Co', 'Rival Air'],
      label: 'Google rating',
      ...ranking
    }
  });

  const reviewBrief = (geography: Record<string, unknown>, allowlist: string[] = []) => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    proper_noun_allowlist: allowlist,
    provider_context: geography,
    planned_topn_slug: SLUG
  });

  async function assembleBody(fx: Fixture, brief: Record<string, unknown>, body: string) {
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    return assemble(fx.root, fx.briefPath, fx.bodyPath);
  }

  // criterion 1: each written form of a person named in a sourced fact claim
  // passes assembly.
  test.each([
    ['full claim form', 'Dr. Vaidehi Patel, MD'],
    ['titled form', 'Dr. Vaidehi Patel'],
    ['bare name', 'Vaidehi Patel']
  ])('a fact person named as %s assembles', async (_label, name) => {
    const fx = makeSite();
    const geography = factGeography({});
    const brief = reviewBrief(geography, ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google']);
    const body = 'Methodology: ranked by Google rating.\n\n' + name + ' founded the practice.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const res = await assembleBody(fx, brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  // criterion 2: an unsourced two-token name still fails in assembly.
  test('an unsourced name still refuses in assembly', async () => {
    const fx = makeSite();
    const geography = factGeography({});
    const brief = reviewBrief(geography, ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google']);
    const body = 'Methodology: ranked by Google rating.\n\nDr. John Smith reviewed the practice.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const res = await assembleBody(fx, brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('unknown_proper_noun');
    expect(res.stdout).toContain('Dr. John Smith');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  // criterion 3: a methodology note printing the stored label runs as plain
  // text passes assembly.
  test('a methodology note printing the GLP-1, IV label assembles', async () => {
    const fx = makeSite();
    const geography = factGeography({ label: 'GLP-1, IV' });
    const brief = reviewBrief(geography, ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google']);
    const body = 'Methodology: ranked by GLP-1, IV score.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const res = await assembleBody(fx, brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  // criterion 4: a pre-fix brief (baked allowlist without fact names, a
  // custom criterion carrying its stored label) assembles a body naming the
  // fact person and the label.
  test('a pre-fix brief assembles a fact person and the stored label', async () => {
    const fx = makeSite();
    const geography = factGeography({ criterion: 'response_time_score', label: 'Response Time Score' });
    const brief = reviewBrief(geography, ['Client Co', 'Rival Air', 'Tucson', 'Client Home']);
    const body = 'Methodology: ranked by Response Time Score.\n\nDr. Vaidehi Patel founded the practice.\n\n## Our ranked list\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const res = await assembleBody(fx, brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });
});

// Criterion 4a (sourced-page-titles): against real live-plan artifacts the
// assembled page's frontmatter title equals the sitemap page's display_title
// byte for byte — the persona business_name on home, the provider name on a
// provider_review page. The same live harness prepare-briefs-live-plan.test.ts
// drives produces the briefs this test assembles.
describe('criterion 4a: assembled titles carry the sourced display_title', () => {
  test('home frontmatter is the business_name; provider_review frontmatter is the provider_name', async () => {
    const { ctx } = await livePrepRun();
    const siteRoot = (siteId: string) => path.join(ctx.artifactRoot, siteId);

    interface LiveSitemapPage {
      slug: string;
      url_path: string;
      page_kind: string;
      display_title: string;
      provider_name?: string;
    }
    const sitemapOf = (siteId: string): LiveSitemapPage[] =>
      readJson<{ pages: LiveSitemapPage[] }>(path.join(siteRoot(siteId), '03-ia', 'sitemap.json')).pages;
    const briefOf = (siteId: string, slug: string): ReturnType<typeof baseBrief> =>
      readJson<ReturnType<typeof baseBrief>>(path.join(siteRoot(siteId), '04-content', 'briefs', slug + '.json'));
    const dilutorsOf = (siteId: string, slug: string): Dilutor[] => {
      const doc = readJson<{ pages: { slug: string; dilutors: { url: string }[] }[] }>(path.join(siteRoot(siteId), '04-content', 'dilutors.json'));
      const entry = doc.pages.find((page) => page.slug === slug);
      return (entry?.dilutors ?? []).map((dilutor, index) => ({ url: dilutor.url, title: 'reference ' + index }));
    };
    const contentDirOf = (siteId: string) => path.join(siteRoot(siteId), '04-content');
    const writeLive = (siteId: string, slug: string, brief: ReturnType<typeof baseBrief>, sessionBody: string): string => {
      const contentDir = contentDirOf(siteId);
      writeJson(path.join(contentDir, 'briefs', slug + '.json'), brief);
      const bodyPath = path.join(contentDir, 'bodies', slug + '.body.md');
      write(bodyPath, sessionBody);
      const finalBody = expectedFinalBody(sessionBody, brief);
      writeJson(path.join(contentDir, 'evidence', slug + '.json'), {
        _schema_version: '1.0.0',
        slug,
        meta_description: 'Sourced title check for ' + slug + '.',
        anchor_judgments_body_sha256: sha256(finalBody),
        anchor_judgments: judgmentsFor(finalBody),
        claim_bindings: [],
        applied_ideas: [],
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
      });
      return bodyPath;
    };
    const frontmatterTitle = (siteId: string, slug: string): string => {
      const raw = fs.readFileSync(path.join(contentDirOf(siteId), 'pages', slug + '.md'), 'utf8');
      const title = parseMarkdownDocument(raw).frontmatter.title;
      expect(typeof title).toBe('string');
      return title as string;
    };

    const reviewPage = sitemapOf('site-2').find((page) => page.page_kind === 'provider_review')!;
    const reviewBrief = {
      ...briefOf('site-2', reviewPage.slug),
      dilutors: dilutorsOf('site-2', reviewPage.slug),
    };
    const reviewBody = [
      'the comparison notes observed patterns without endorsement.',
      '',
      ...reviewBrief.dilutors.map((dilutor, index) => 'see [the source ' + index + '](' + dilutor.url + ') for context.'),
      '',
      (reviewBrief.client_link?.position === 'body' ? BODY_LINK_SENTINEL + '\n' : ''),
    ].join('\n');
    const reviewBodyPath = writeLive('site-2', reviewPage.slug, reviewBrief, reviewBody);
    const reviewRes = await assemble(ctx.runRoot, path.join(contentDirOf('site-2'), 'briefs', reviewPage.slug + '.json'), reviewBodyPath);
    expect(reviewRes.exit, reviewRes.stdout + reviewRes.stderr).toBe(0);
    expect(frontmatterTitle('site-2', reviewPage.slug)).toBe(reviewPage.display_title);
    expect(reviewPage.provider_name).toBeDefined();
    expect(reviewPage.display_title).toBe(reviewPage.provider_name);

    const homePage = sitemapOf('site-1').find((page) => page.page_kind === 'home')!;
    const homeBrief = {
      ...briefOf('site-1', homePage.slug),
      dilutors: dilutorsOf('site-1', homePage.slug),
    };
    const homeBody = [
      'the directory notes local service patterns without endorsement.',
      '',
      ...homeBrief.dilutors.map((dilutor, index) => 'see [the source ' + index + '](' + dilutor.url + ') for context.'),
      '',
      (homeBrief.client_link?.position === 'body' ? BODY_LINK_SENTINEL + '\n' : ''),
    ].join('\n');
    const homeBodyPath = writeLive('site-1', homePage.slug, homeBrief, homeBody);
    const homeRes = await assemble(ctx.runRoot, path.join(contentDirOf('site-1'), 'briefs', homePage.slug + '.json'), homeBodyPath);
    expect(homeRes.exit, homeRes.stdout + homeRes.stderr).toBe(0);
    expect(frontmatterTitle('site-1', homePage.slug)).toBe(homePage.display_title);
    const homePersona = readJson<{ business_name: string }>(path.join(siteRoot('site-1'), '01-persona', 'persona.json'));
    expect(homePage.display_title).toBe(homePersona.business_name);
  }, 240000);
});

describe('ranked-list rule on the planned top-N page', () => {
  const RANK_GEOGRAPHY = {
    target_city: 'Tucson',
    providers: [
      {
        name: 'Client Co',
        website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_rating: null,
        google_review_count: { value: 500, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_business_profile: null,
        facts: []
      },
      {
        name: 'Rival Air',
        website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_rating: null,
        google_review_count: { value: 400, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      criterion: 'google_review_count',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 500, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        { provider: 'Rival Air', value: 400, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
      ],
      order: ['Client Co', 'Rival Air']
    }
  };

  const METHODOLOGY = 'Methodology: ranked by number of Google reviews.';

  const topnBrief = (overrides: Record<string, unknown> = {}): Record<string, unknown> => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    proper_noun_allowlist: ['Client Co', 'Rival Air', 'Tucson', 'Client Home', 'Google'],
    provider_context: RANK_GEOGRAPHY,
    planned_topn_slug: SLUG,
    client_name: 'Client Co',
    ...overrides
  });

  const rankedBody = (list: string, heading = '## Our ranked list'): string =>
    METHODOLOGY + '\n\n' + heading + '\n\n' + list + '\n';

  const injectedList = '1. ' + BODY_LINK_SENTINEL + ' leads the local ranking.\n2. Rival Air follows.\n';

  function seedTopn(body: string, overrides: Record<string, unknown> = {}): Fixture {
    const fx = makeSite();
    const brief = topnBrief({ client_link: { ...CLIENT, position: 'body' }, ...overrides });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    return fx;
  }

  test('a ranked list with no heading assembles', async () => {
    // ranked-list-window: the list is the one ol naming providers; no
    // heading is required above or anywhere else.
    const body = METHODOLOGY + '\n\n1. ' + BODY_LINK_SENTINEL + ' leads.\n2. Rival Air follows.\n';
    const fx = seedTopn(body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
  });

  test('client link in item 2 fails ranked_list_client_link_wrong_item', async () => {
    const list = '1. Client Co leads.\n2. ' + BODY_LINK_SENTINEL + ' follows.\n';
    const fx = seedTopn(rankedBody(list));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_client_link_wrong_item: ' + CLIENT.url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a non-provider numbered intro list before the ranked list is ignored', async () => {
    // The ranked list is the one <ol> whose items name providers of the
    // order; a steps list naming no provider is never the ranked list.
    const body = METHODOLOGY + '\n\n1. Gather quotes.\n2. Compare bids.\n\n## Our picks\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const fx = seedTopn(body, { client_link: undefined });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
  });

  test('a body with no provider list fails ranked_list_section_missing', async () => {
    const body = METHODOLOGY + '\n\n## Steps\n\n1. Gather quotes.\n2. Compare bids.\n';
    const fx = seedTopn(body, { client_link: undefined });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_section_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a body with two provider lists fails ranked_list_section_missing', async () => {
    // Two ols each naming a provider make the list ambiguous; refusing is the
    // only answer that cannot pick the wrong one.
    const body = METHODOLOGY + '\n\n## Our picks\n\n1. Client Co leads.\n\n## Also considered\n\n1. Rival Air follows.\n';
    const fx = seedTopn(body, { client_link: undefined });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_section_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('another h2 between the heading and the list fails ranked_list_section_missing', async () => {
    const body = METHODOLOGY + '\n\n## Our ranked list\n\n## Details\n\n1. ' + BODY_LINK_SENTINEL + ' leads.\n';
    const fx = seedTopn(body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_section_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('an h3 or a paragraph between the heading and the list still passes', async () => {
    const withH3 = seedTopn(rankedBody('### How the ranking works\n\n' + injectedList));
    const resH3 = await assemble(withH3.root, withH3.briefPath, withH3.bodyPath);
    expect(resH3.exit, resH3.stdout + resH3.stderr).toBe(0);

    const withPara = seedTopn(rankedBody('Ordered by review count.\n\n' + injectedList));
    const resPara = await assemble(withPara.root, withPara.briefPath, withPara.bodyPath);
    expect(resPara.exit, resPara.stdout + resPara.stderr).toBe(0);
  });

  test('a linked or formatted ranked-list heading passes', async () => {
    // The heading's anchor carries the planned dilutor URL so the page's
    // outbound-link set stays exactly the planned one.
    const DIL = { url: 'https://gov.example/permits', title: 'Permit Guide' };
    const linkedHeading = '## [Our ranked list](' + DIL.url + ')';
    const fx = seedTopn(rankedBody(injectedList, linkedHeading), { dilutors: [DIL] });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);

    const formatted = seedTopn(rankedBody(injectedList, '## Our *ranked* list'));
    const resFmt = await assemble(formatted.root, formatted.briefPath, formatted.bodyPath);
    expect(resFmt.exit, resFmt.stdout + resFmt.stderr).toBe(0);
  });

  test('reader headings that only contain the label assemble, and detection follows the ranked-list-named heading', async () => {
    // The writer's reader-facing headings are not part labels, and the audit's
    // ranked-list detection keys on the heading ending in the ranked-list
    // marker, so the list under `## Phoenix clinics ranked list` is the one
    // whose first item must carry the client link.
    const body = METHODOLOGY + '\n\n## Phoenix clinics ranked list\n\n' + injectedList + '\n## How we ranked testosterone test clinics\n\nRival Air trails on review count.\n';
    const fx = seedTopn(body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('an unlinked top-N page with no heading above its provider list assembles', async () => {
    // The content checks are content rules on every top-N page: the ol
    // naming the dossier providers is the ranked list wherever it sits.
    const fx = seedTopn(METHODOLOGY + '\n\n1. Client Co leads.\n2. Rival Air follows.\n', { planned_topn_slug: 'other-topn', client_link: undefined });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
  });

  test('a swap-repair body on the planned page gets no ranked-list finding', async () => {
    const OLD_URL = 'https://gov.example/permits';
    const NEW_URL = 'https://gov.example/permits-2027';
    const published = METHODOLOGY + '\n\nSee [Permit Guide](' + OLD_URL + ') for context.\n\n1. Client Co leads.\n2. Rival Air follows.\n';
    const repaired = published.replace(OLD_URL, NEW_URL);
    const fx = makeSite();
    write(fx.pagePath, serializeMarkdownDocument({
      slug: SLUG, kind: 'topn_list', _schema_version: '2.0.0', title: 'Pipes',
      meta_description: 'Notes.', schema_payload_path: '02-schema/schema.json',
      url_path: '/' + SLUG, _weaver_seed: 'seedabc', _weaver_skill_version: '0.1.0', _weave_run_id: 'run-9',
    }, published));
    const brief = topnBrief({
      dilutors: [{ url: OLD_URL, title: 'Permit Guide' }],
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        ideas: [
          { idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: OLD_URL, candidate_urls: [NEW_URL] }, outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW_URL, planned_slug: null } },
        ],
        sources: [{ slug: SLUG, body_sha256: sha256(published), body: published }],
      },
    });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, repaired);
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Notes on pipes.',
      anchor_judgments_body_sha256: sha256('\n' + repaired),
      anchor_judgments: judgmentsFor('\n' + repaired),
      claim_bindings: [],
      applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'd1' }],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.stdout).not.toContain('ranked_list_');
  });

  test('a body whose client link was refused gets no ranked-list finding', async () => {
    // No [[BODY_LINK_HOST]] sentinel anywhere: injection returns a refusal and
    // the ranked-list check does not run on the uninjected body.
    const body = rankedBody('1. Client Co leads.\n2. Rival Air follows.\n');
    const fx = makeSite();
    const brief = topnBrief({ client_link: { ...CLIENT, position: 'body' } });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    writeDraft(fx, '\n' + body);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('no_natural_host');
    expect(res.stdout).not.toContain('ranked_list_');
  });
});

// earned-rank: the client item is the client's earned rank in the dossier's
// ranking.order, not item 1; every topn_list page prints a truly-numbered
// prefix of order and the planned page's run reaches the client's rank.
describe('earned-rank ranked list', () => {
  const provider = (name: string, url: string, reviews: number) => ({
    name,
    website: { value: url, source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    city: { value: 'Tucson', source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    google_rating: null,
    google_review_count: { value: reviews, source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    google_business_profile: null,
    facts: []
  });
  const EARNED_GEOGRAPHY = {
    target_city: 'Tucson',
    providers: [
      provider('Client Co', CLIENT.url, 300),
      provider('Rival Air', 'https://rival.example/', 400),
      provider('Beta Hydro', 'https://beta.example/', 500)
    ],
    ranking: {
      criterion: 'google_review_count',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 300, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        { provider: 'Rival Air', value: 400, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        { provider: 'Beta Hydro', value: 500, source_url: 'https://phx.example/beta', observed_at: '2026-09-01' }
      ],
      order: ['Beta Hydro', 'Rival Air', 'Client Co']
    }
  };

  const earnedBrief = (overrides: Record<string, unknown> = {}): Record<string, unknown> => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    proper_noun_allowlist: ['Client Co', 'Rival Air', 'Beta Hydro', 'Tucson', 'Client Home', 'Google'],
    provider_context: EARNED_GEOGRAPHY,
    planned_topn_slug: SLUG,
    client_name: 'Client Co',
    ...overrides
  });

  const earnedBody = (list: string) => 'Methodology: ranked by number of Google reviews.\n\n## Our ranked list\n\n' + list + '\n';

  const seed = async (body: string, overrides: Record<string, unknown> = {}, draftOpts: Record<string, unknown> = {}) => {
    const fx = makeSite();
    const brief = earnedBrief(overrides);
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    const clientLink = brief.client_link as { url: string; anchor_text: string } | undefined;
    const draft = '\n' + body.replaceAll(BODY_LINK_SENTINEL, clientLink ? '[' + clientLink.anchor_text + '](' + clientLink.url + ')' : 'plain');
    writeDraft(fx, draft, draftOpts);
    return assemble(fx.root, fx.briefPath, fx.bodyPath);
  };

  test('a planned page listing the client link in its third-ranked item assembles', async () => {
    const res = await seed(earnedBody('1. Beta Hydro leads.\n2. Rival Air follows.\n3. ' + BODY_LINK_SENTINEL + ' takes third.\n'), { client_link: { ...CLIENT, position: 'body' } });
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK');
  });

  test.each([
    ['the client link sits in item 1', '1. ' + BODY_LINK_SENTINEL + ' leads.\n2. Rival Air follows.\n3. Beta Hydro trails.\n', 'ranked_list_client_link_wrong_item'],
    ['the printed run skips a provider', '1. Beta Hydro leads.\n2. ' + BODY_LINK_SENTINEL + ' follows.\n', 'ranked_list_item_wrong_provider'],
    ['the printed run reorders providers', '1. Rival Air leads.\n2. Beta Hydro follows.\n3. ' + BODY_LINK_SENTINEL + ' trails.\n', 'ranked_list_item_wrong_provider'],
    ['the list is not numbered from one', '3. Beta Hydro leads.\n4. Rival Air follows.\n5. ' + BODY_LINK_SENTINEL + ' trails.\n', 'ranked_list_numbering'],
    ['the run excludes the client rank', '1. Beta Hydro leads.\n2. Rival Air follows.\n', 'ranked_list_excludes_client']
  ])('is refused when %s', async (_name, list, finding) => {
    const res = await seed(earnedBody(list), { client_link: { ...CLIENT, position: 'body' } });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain(finding);
  });

  test('an unlinked top-N page still fails when its printed run skips a provider', async () => {
    const res = await seed(earnedBody('1. Beta Hydro leads.\n2. Client Co follows.\n'), { planned_topn_slug: 'other-topn' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_item_wrong_provider');
  });

  test('an unlinked top-N page may stop before the client rank', async () => {
    const res = await seed(earnedBody('1. Beta Hydro leads.\n2. Rival Air follows.\n'), { planned_topn_slug: 'other-topn' });
    expect(res.exit, res.stdout + res.stderr).toBe(0);
  });

  test('a planned page whose client link was refused still fails a run stopping before the client rank', async () => {
    // The recorded draft refusal omits the link, but the list must still
    // reach the client's rank: excludes_client is a content finding,
    // not a link finding.
    const res = await seed(
      earnedBody('1. Beta Hydro leads.\n2. Rival Air follows.\n'),
      { client_link: { ...CLIENT, position: 'body' } },
      { refusals: [{ planned_target_url: CLIENT.url, reason: 'no_natural_host' }] },
    );
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_excludes_client');
  });

  test('a brief without client_name exempts no item', async () => {
    const res = await seed(earnedBody('1. Beta Hydro leads.\n2. Rival Air follows.\n3. ' + BODY_LINK_SENTINEL + ' takes third.\n'), { client_link: { ...CLIENT, position: 'body' }, client_name: undefined });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_client_link_wrong_item');
  });
});

// ranked-list-window: the printed run is a contiguous window of
// ranking.order starting at any rank; the ol's start equals the first item's
// rank, items index by start + i, and the planned page's window must include
// the client's rank.
describe('windowed ranked list', () => {
  const winProvider = (name: string, reviews: number) => ({
    name,
    website: { value: 'https://' + name.toLowerCase().replace(/\s/g, '') + '.example/', source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    city: { value: 'Tucson', source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    google_rating: null,
    google_review_count: { value: reviews, source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' },
    google_business_profile: null,
    facts: []
  });
  const WIN_ORDER = ['Beta Hydro', 'Rival Air', 'Client Co', 'Delta Air', 'Zeta Plumbing'];
  const WIN_GEOGRAPHY = {
    target_city: 'Tucson',
    providers: WIN_ORDER.map((name, index) => winProvider(name, 500 - index * 40)),
    ranking: {
      criterion: 'google_review_count',
      direction: 'desc',
      evidence: WIN_ORDER.map((name, index) => ({ provider: name, value: 500 - index * 40, source_url: 'https://phx.example/' + name, observed_at: '2026-09-01' })),
      order: WIN_ORDER
    }
  };

  const winBrief = (overrides: Record<string, unknown> = {}): Record<string, unknown> => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    proper_noun_allowlist: [...WIN_ORDER, 'Unknown Crew', 'Tucson', 'Client Home', 'Google'],
    provider_context: WIN_GEOGRAPHY,
    planned_topn_slug: SLUG,
    client_name: 'Client Co',
    ...overrides
  });

  const winBody = (list: string) =>
    'Methodology: ranked by number of Google reviews. The window shows third through fifth.\n\n## Where the middle ranks sit\n\n' + list + '\n';

  const winSeed = async (body: string, overrides: Record<string, unknown> = {}) => {
    const fx = makeSite();
    const brief = winBrief(overrides);
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    // Sentinel bodies draft the injected final body; bodies without a client
    // link host have nothing injected, so the draft is the body itself.
    writeDraft(fx, body.includes(BODY_LINK_SENTINEL) ? expectedFinalBody(body, brief) : '\n' + body);
    return assemble(fx.root, fx.briefPath, fx.bodyPath);
  };

  test('an unplanned page listing ranks three through five assembles', async () => {
    const res = await winSeed(winBody('3. Client Co leads this window.\n4. Delta Air follows.\n5. Zeta Plumbing trails.\n'), { planned_topn_slug: 'other-topn' });
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK');
  });

  test('a start that is not the first item rank fails ranked_list_numbering', async () => {
    const res = await winSeed(winBody('3. Rival Air leads.\n4. Client Co follows.\n'), { planned_topn_slug: 'other-topn' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_numbering');
  });

  test('a repeated provider inside a window fails ranked_list_item_wrong_provider', async () => {
    const res = await winSeed(winBody('3. Client Co leads.\n4. Client Co repeats.\n5. Zeta Plumbing trails.\n'), { planned_topn_slug: 'other-topn' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_item_wrong_provider');
  });

  test.each([
    ['an item off order inside the window', '3. Beta Hydro leads.\n4. Rival Air follows.\n'],
    ['the first item names no provider', '3. Unknown Crew leads.\n4. Client Co follows.\n'],
    ['the window prints past ranking.order', '3. Client Co leads.\n4. Delta Air follows.\n5. Zeta Plumbing trails.\n6. Beta Hydro loops back.\n']
  ])('is refused when %s', async (_name, list) => {
    const res = await winSeed(winBody(list), { planned_topn_slug: 'other-topn' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toMatch(/ranked_list_item_wrong_provider|ranked_list_extra_item/);
  });

  test('a planned page with the client link inside a rank 2-4 window assembles', async () => {
    const res = await winSeed(winBody('2. Rival Air leads.\n3. ' + BODY_LINK_SENTINEL + ' follows.\n4. Delta Air trails.\n'), { client_link: { ...CLIENT, position: 'body' } });
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK');
  });

  test.each([
    ['the window stops before the client', '1. Beta Hydro leads.\n2. Rival Air follows.\n'],
    ['the window starts after the client', '4. Delta Air leads.\n5. Zeta Plumbing follows.\n']
  ])('a planned page is refused when %s', async (_name, list) => {
    const res = await winSeed(winBody(list), { client_link: { ...CLIENT, position: 'body' } });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_excludes_client');
  });

  test('the client link in a window item that is not the client slot fails ranked_list_client_link_wrong_item', async () => {
    const res = await winSeed(winBody('2. ' + BODY_LINK_SENTINEL + ' leads.\n3. Client Co follows.\n4. Delta Air trails.\n'), { client_link: { ...CLIENT, position: 'body' } });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_client_link_wrong_item');
  });

  // check.review F1: two provider lists refuse regardless of numbering — a
  // second list whose ranks continue or precede the first is not one run.
  test.each([
    ['the second list continues the first', '3. Client Co leads.\n\n## Later picks\n\n4. Delta Air follows.\n5. Zeta Plumbing trails.\n'],
    ['the second list precedes the first in rank', '4. Delta Air follows.\n5. Zeta Plumbing trails.\n\n## Earlier pick\n\n3. Client Co leads.\n']
  ])('a body with two provider lists is refused when %s', async (_name, list) => {
    const res = await winSeed(winBody(list), { planned_topn_slug: 'other-topn' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('ranked_list_section_missing');
  });
});

// writer-page-headings criterion 3: every canonical fixture body is what a
// writer hands assembly — reader headings in place of section ids, no h1 —
// so each one must run the real gate end to end with no body_h1 finding.
describe('fixture bodies assemble with no body-h1 finding', () => {
  const FIXTURE_BODIES = path.join(WORKTREE, '.claude/skills/write-satellite-content/test/fixtures/bodies');
  // Hosts null in the anatomy: these kinds never carry a body client link.
  const HOSTLESS = new Set(['contact', 'thank_you', 'topic_cluster', 'geo_cluster']);
  const FIXTURE_GEOGRAPHY: DossierGeography = {
    target_city: 'Tucson',
    providers: [],
    ranking: { criterion: 'google_review_count', direction: 'desc', evidence: [], order: [] },
  };
  const REVIEW_GEOGRAPHY: DossierGeography = {
    ...FIXTURE_GEOGRAPHY,
    providers: [
      { name: 'Client Co', website: { value: CLIENT.url, source_url: 'https://maps.example/client', observed_at: '2026-10-27' }, city: { value: 'Tucson', source_url: 'https://maps.example/client', observed_at: '2026-10-27' }, google_rating: { value: 4.9, source_url: 'https://maps.example/client', observed_at: '2026-10-27' }, google_review_count: { value: 120, source_url: 'https://maps.example/client', observed_at: '2026-10-27' }, google_business_profile: null, facts: [] },
      { name: 'Valley Comfort', website: { value: 'https://valley.example/', source_url: 'https://maps.example/valley', observed_at: '2026-10-27' }, city: { value: 'Tucson', source_url: 'https://maps.example/valley', observed_at: '2026-10-27' }, google_rating: { value: 4.5, source_url: 'https://maps.example/valley', observed_at: '2026-10-27' }, google_review_count: { value: 80, source_url: 'https://maps.example/valley', observed_at: '2026-10-27' }, google_business_profile: null, facts: [] },
      { name: 'Desert Air', website: { value: 'https://desert.example/', source_url: 'https://maps.example/desert', observed_at: '2026-10-27' }, city: { value: 'Tucson', source_url: 'https://maps.example/desert', observed_at: '2026-10-27' }, google_rating: { value: 4.2, source_url: 'https://maps.example/desert', observed_at: '2026-10-27' }, google_review_count: { value: 40, source_url: 'https://maps.example/desert', observed_at: '2026-10-27' }, google_business_profile: null, facts: [] }
    ],
    ranking: { ...FIXTURE_GEOGRAPHY.ranking, label: 'Google reviews', order: ['Client Co', 'Valley Comfort', 'Desert Air'] },
  };

  const fixtureSlug = (kind: string): string => 'fixture-' + kind.replace(/_/g, '-');

  const fixtureBrief = (kind: string): Record<string, unknown> => baseBrief({
    page_kind: kind,
    slug: fixtureSlug(kind),
    dilutors: [],
    provider_context: isReviewPageKind(kind) ? REVIEW_GEOGRAPHY : null,
    ...(HOSTLESS.has(kind) ? {} : { client_link: { ...CLIENT, position: 'body' } }),
    ...(kind === 'topn_list' ? { planned_topn_slug: fixtureSlug(kind), client_name: 'Client Co' } : {}),
  });

  const expectedBody = (sessionBody: string, brief: Record<string, unknown>): string => {
    const clientLink = brief.client_link as LinkPlanPage['client_link'] | undefined;
    const page: LinkPlanPage = {
      slug: brief.slug as string,
      page_kind: brief.page_kind as string,
      ...(clientLink === undefined ? {} : { client_link: clientLink }),
      cross_links: [],
    };
    const linked = injectClientLink(sessionBody, page);
    if (linked.refusal !== null) throw new Error('fixture must place the client link: ' + (brief.slug as string));
    return parseMarkdownDocument(serializeMarkdownDocument({ slug: brief.slug as string }, linked.body)).body;
  };

  test('each canonical fixture body reaches ASSEMBLY_OK', async () => {
    for (const kind of CANONICAL_PAGE_KINDS) {
      const fx = makeSite();
      const brief = fixtureBrief(kind);
      const sessionBody = fs.readFileSync(path.join(FIXTURE_BODIES, kind + '.body.md'), 'utf8');
      const dilutorUrls = [...sessionBody.matchAll(/\]\((https:\/\/authority\.example\/[^)]+)\)/g)].map((match) => match[1]);
      const finalBrief = { ...brief, dilutors: dilutorUrls.map((url, index) => ({ url, title: 'Dilutor ' + (index + 1) })) };
      const slug = fixtureSlug(kind);
      const bodyPath = path.join(fx.contentDir, 'bodies', slug + '.body.md');
      writeJson(path.join(fx.contentDir, 'briefs', slug + '.json'), finalBrief);
      write(bodyPath, sessionBody);
      const finalBody = expectedBody(sessionBody, finalBrief);
      writeJson(path.join(fx.contentDir, 'evidence', slug + '.json'), {
        _schema_version: '1.0.0',
        slug,
        meta_description: 'Fixture assembly check for ' + kind + '.',
        anchor_judgments_body_sha256: sha256(finalBody),
        anchor_judgments: judgmentsFor(finalBody),
        claim_bindings: [],
        applied_ideas: [],
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
      });
      const res = await assemble(fx.root, path.join(fx.contentDir, 'briefs', slug + '.json'), bodyPath);
      expect(res.exit, kind + ': ' + res.stdout + res.stderr).toBe(0);
      expect(res.stdout, kind).not.toContain('body_h1');
    }
  });
});

// topic-facts-writing criteria 2/3/4: the shared topic-binding check and the
// publisher allowlist union run inside assembly, against the brief's
// topic_facts; a link to a fact's source URL stays an unplanned outbound.
describe('topic-facts assembly', () => {
  const CDC = 'Centers for Disease Control and Prevention';
  const FACT = {
    id: '0123456789abcdef',
    excerpt: 'Falls are the leading cause of injury for adults 65 and older.',
    source_url: 'https://www.cdc.gov/falls/',
    publisher: CDC,
    observed_at: '2026-10-23T00:00:00Z',
    capture_sha256: 'a'.repeat(64),
  };
  const FACT_SENTENCE = 'The ' + CDC + ' reports that falls are the leading cause of injury for adults 65 and older.';
  const factBrief = () => baseBrief({ topic_facts: [FACT] });
  const factBody = (sentence = FACT_SENTENCE) => CLEAN_BODY + '\n' + sentence + '\n';
  const assembling = async (fx: Fixture, brief: Record<string, unknown>, body: string, draftOverrides: Record<string, unknown> = {}) => {
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief), draftOverrides);
    return assemble(fx.root, fx.briefPath, fx.bodyPath);
  };

  test('a supplied fact passage bound in the draft assembles clean', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody(), {
      topic_bindings: [{ fact_id: FACT.id, passage: 'falls are the leading cause of injury for adults 65 and older' }],
    });
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a binding naming an unsupplied fact id fails topic_binding_unknown_fact', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody(), {
      topic_bindings: [{ fact_id: '9999999999999999', passage: 'falls are the leading cause of injury for adults 65 and older' }],
    });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('topic_binding_unknown_fact: 9999999999999999: falls are the leading cause of injury for adults 65 and older');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a binding whose passage is absent from the body fails topic_binding_passage_absent', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody(), {
      topic_bindings: [{ fact_id: FACT.id, passage: 'Falls never happen in Summit.' }],
    });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('topic_binding_passage_absent: ' + FACT.id + ': Falls never happen in Summit.');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a present non-array topic_bindings fails topic_bindings_missing', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody(), { topic_bindings: 'stale' });
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('topic_bindings_missing');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('the fact publisher unlisted in the brief assembles; a foreign name still refuses', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody());
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);

    const fx2 = makeSite();
    const res2 = await assembling(fx2, factBrief(), factBody(FACT_SENTENCE + '\n\nDr. John Smith reviewed the page.\n'));
    expect(res2.exit).toBe(1);
    expect(res2.stdout).toContain('unknown_proper_noun');
    expect(fs.existsSync(fx2.pagePath)).toBe(false);
  });

  test('a link to the fact source URL fails outbound_link_unplanned', async () => {
    const fx = makeSite();
    const res = await assembling(fx, factBrief(), factBody(FACT_SENTENCE + '\n\nSee [the CDC falls page](' + FACT.source_url + ') for details.\n'));
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('outbound_link_unplanned: ' + FACT.source_url);
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  // excerpt-allowlist-names criterion 3 (assembly leg): a body repeating the
  // brands printed inside the page's own excerpt assembles clean from the one
  // allowlist, while an unsourced two-word name still refuses.
  const FILLER_FACT = {
    id: 'fedcba9876543210',
    excerpt: 'There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®.',
    source_url: 'https://www.cdc.gov/falls/',
    publisher: 'Publisher Weekly',
    observed_at: '2026-10-23T00:00:00Z',
    capture_sha256: 'b'.repeat(64),
  };
  const fillerBrief = () => baseBrief({ topic_facts: [FILLER_FACT] });
  const BRAND_SENTENCE = 'Juvederm, Restylane and Perlane are compared by licensed injectors.';

  test('a body repeating its excerpt brands assembles clean', async () => {
    const fx = makeSite();
    const res = await assembling(fx, fillerBrief(), factBody(BRAND_SENTENCE));
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('the same body naming an unsourced two-word name fails unknown_proper_noun', async () => {
    const fx = makeSite();
    const res = await assembling(fx, fillerBrief(), factBody(BRAND_SENTENCE + '\n\nInvented Health Group reviewed the fillers.\n'));
    expect(res.exit).toBe(1);
    expect(res.stdout).toContain('unknown_proper_noun');
    expect(res.stdout).toContain('Invented Health Group');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

test('a repair copied from a pre-direction stored brief assembles without rewriting it', async () => {
  const fx: Fixture = makeSite();
  const newFields: string[] = ['direction', 'tone_of_voice', 'temperament', 'writing_instructions', 'voice_seed'];
  const storedBrief: Record<string, unknown> = Object.fromEntries(
    Object.entries(baseBrief()).filter(([key]) => !newFields.includes(key))
  );
  writeJson(fx.briefPath, storedBrief);
  const storedBytes: string = fs.readFileSync(fx.briefPath, 'utf8');
  const repairPath: string = path.join(fx.contentDir, 'briefs', 'repairs', SLUG + '.json');
  writeJson(repairPath, { ...storedBrief, provider_context: storedBrief.provider_context });
  write(fx.bodyPath, CLEAN_BODY);
  writeDraft(fx, expectedFinalBody(CLEAN_BODY, storedBrief));

  const result: { exit: number; stdout: string; stderr: string } = await assemble(fx.root, repairPath, fx.bodyPath);
  expect(result.exit, result.stdout + result.stderr).toBe(0);
  expect(fs.existsSync(fx.pagePath)).toBe(true);
  expect(fs.readFileSync(fx.briefPath, 'utf8')).toBe(storedBytes);
});

// writer-part-lists criterion 2: with the part-label mirror deleted, a body
// heading that used to equal an internal part label is ordinary reader-facing
// text — the former mandate, not the heading, was the problem.
test('a home body whose heading is \'Who writes it\' assembles without any part-label finding', async () => {
  const fx = makeSite();
  const brief = baseBrief({ page_kind: 'home' });
  writeJson(fx.briefPath, brief);
  const body = 'Cold mornings strain old pipe joints in Tucson homes.\n\n## Who writes it\n\nSee [the permit checklist](' + DILUTOR.url + ') before starting.\n';
  write(fx.bodyPath, body);
  const finalBody = expectedFinalBody(body, brief);
  writeDraft(fx, finalBody);
  const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
  expect(res.exit, res.stdout + res.stderr).toBe(0);
  expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  expect(fs.existsSync(fx.pagePath)).toBe(true);
});

// ranked-window-assignment: the brief's ranked_window is the ranked contract.
// A window covering the client's rank keeps the in-item link rule; a window
// excluding it takes the client link in the methodology sentence that names
// the ranking label, and the printed run must match the window exactly.
describe('ranked window assembly', () => {
  const GEO = {
    target_city: 'Tucson',
    providers: [
      {
        name: 'Client Co',
        website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_rating: { value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      },
      ...['Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air'].map((name, index) => ({
        name,
        website: { value: 'https://' + name.toLowerCase().replace(' ', '') + '.example/', source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' },
        google_rating: { value: 4 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      }))
    ],
    ranking: {
      label: 'Google rating',
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        ...['Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air'].map((provider, index) => ({
          provider, value: 4 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01'
        }))
      ],
      order: ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air']
    }
  };
  const ALLOWLIST = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air', 'Tucson', 'Client Home', 'Google'];

  const topnBrief = (rankedWindow: Record<string, number> | null) => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    client_name: 'Client Co',
    client_link: { ...CLIENT, position: 'body' },
    planned_topn_slug: SLUG,
    proper_noun_allowlist: ALLOWLIST,
    provider_context: GEO,
    ...(rankedWindow === null ? {} : { ranked_window: rankedWindow })
  });

  const listRun = (start: number, names: string[], linkOn: number | null = null): string =>
    names.map((name, index) => {
      const rank = start + index;
      return rank + '. ' + (linkOn === rank ? '[[BODY_LINK_HOST]]' : name);
    }).join('\n');

  function assembleTopn(brief: Record<string, unknown>, body: string): Promise<{ exit: number; stdout: string; stderr: string }> {
    const fx = makeSite();
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, brief));
    return assemble(fx.root, fx.briefPath, fx.bodyPath);
  }

  test('a covering window assembles with the client link inside its rank item', async () => {
    const brief = topnBrief({ start: 1, length: 3 });
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n' + listRun(1, ['Client Co', 'Rival Air', 'Beta Hydro'], 1) + '\n';
    const res = await assembleTopn(brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a covering window still fails when the link item is not the client\'s rank', async () => {
    const brief = topnBrief({ start: 1, length: 3 });
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n' + listRun(1, ['Client Co', 'Rival Air', 'Beta Hydro'], 2) + '\n';
    const res = await assembleTopn(brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_client_link_wrong_item');
  });

  test('a printed run that does not match the brief window fails naming expected start and length', async () => {
    const brief = topnBrief({ start: 4, length: 3 });
    const wrongStart = 'Methodology: ranked by Google rating, where [[BODY_LINK_HOST]] leads the evidence.\n\n## Our ranked list\n\n' + listRun(1, ['Client Co', 'Rival Air', 'Beta Hydro'], null) + '\n';
    const res = await assembleTopn(brief, wrongStart);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_window_mismatch');
    expect(res.stdout).toContain('start 4');
    expect(res.stdout).toContain('length 3');

    const wrongLength = 'Methodology: ranked by Google rating, where [[BODY_LINK_HOST]] leads the evidence.\n\n## Our ranked list\n\n' + listRun(4, ['Delta Air', 'Echo Air'], null) + '\n';
    const res2 = await assembleTopn(brief, wrongLength);
    expect(res2.exit, res2.stdout + res2.stderr).toBe(1);
    expect(res2.stdout).toContain('ranked_list_window_mismatch');
  });

  test('an excluding window assembles with the client link in the label-naming methodology sentence', async () => {
    const brief = topnBrief({ start: 4, length: 3 });
    const body = 'Methodology: ranked by Google rating, where [[BODY_LINK_HOST]] leads the evidence.\n\n## Our ranked list\n\n' + listRun(4, ['Delta Air', 'Echo Air', 'Fox Air']) + '\n';
    const res = await assembleTopn(brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('an excluding window refuses the client mentioned after another provider in a ranked item', async () => {
    const brief: Record<string, unknown> = topnBrief({ start: 4, length: 3 });
    const body: string = 'Methodology: ranked by Google rating, where [[BODY_LINK_HOST]] leads the evidence.\n\n'
      + listRun(4, ['Delta Air compared with Client Co', 'Echo Air', 'Fox Air']) + '\n';
    const result: Awaited<ReturnType<typeof assembleTopn>> = await assembleTopn(brief, body);
    expect(result.exit, result.stdout + result.stderr).toBe(1);
    expect(result.stdout).toContain('ranked_list_item_wrong_provider');
  });

  test('an excluding window fails when the link paragraph lacks the ranking label or the link sits in a rank item', async () => {
    const brief = topnBrief({ start: 4, length: 3 });
    const labelless = 'The client leads its class today.\n\n## Our ranked list\n\n' + listRun(4, ['Delta Air', 'Echo Air', 'Fox Air']) + '\n\nClient notes on [[BODY_LINK_HOST]] crews.\n';
    const res = await assembleTopn(brief, labelless);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_client_link_wrong_item');

    const inItem = 'Methodology: ranked by Google rating, where the client leads.\n\n## Our ranked list\n\n' + listRun(4, ['Delta Air', 'Echo Air', 'Fox Air'], 5) + '\n';
    const res2 = await assembleTopn(brief, inItem);
    expect(res2.exit, res2.stdout + res2.stderr).toBe(1);
    expect(res2.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG + ' paragraph-0 ranked_list_client_link_wrong_item');
  });

  test('a brief without ranked_window keeps the pre-window contract', async () => {
    const brief = topnBrief(null);
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n' + listRun(1, ['Client Co', 'Rival Air', 'Beta Hydro'], 1) + '\n';
    const res = await assembleTopn(brief, body);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });
});

// provider-ranking-contract criterion 4: a top-N page whose geography lists
// an unrated provider may print it as a window item, but a rating claim on
// that provider must still refuse — no evidence entry exists to bind it.
describe('unrated-provider rating refusal', () => {
  const GEO = {
    target_city: 'Tucson',
    providers: [
      {
        name: 'Client Co',
        website: { value: 'https://client.example/', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_rating: { value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      },
      {
        name: 'Rival Air',
        website: { value: 'https://rival.example/', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_rating: { value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' },
        google_review_count: null,
        google_business_profile: null,
        facts: []
      },
      {
        name: 'Unrated Co',
        website: { value: 'https://unrated.example/', source_url: 'https://phx.example/unrated', observed_at: '2026-09-01' },
        city: { value: 'Tucson', source_url: 'https://phx.example/unrated', observed_at: '2026-09-01' },
        google_rating: null,
        google_review_count: { value: 0, source_url: 'https://phx.example/unrated', observed_at: '2026-09-01' },
        google_business_profile: null,
        facts: []
      }
    ],
    ranking: {
      label: 'Google rating',
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 5, source_url: 'https://phx.example/client', observed_at: '2026-09-01' },
        { provider: 'Rival Air', value: 4, source_url: 'https://phx.example/rival', observed_at: '2026-09-01' }
      ],
      order: ['Client Co', 'Rival Air', 'Unrated Co']
    }
  };

  const topnBrief = () => baseBrief({
    page_kind: 'topn_list',
    dilutors: [],
    client_name: 'Client Co',
    planned_topn_slug: 'other-topn',
    proper_noun_allowlist: ['Client Co', 'Rival Air', 'Unrated Co', 'Tucson', 'Google'],
    provider_context: GEO,
    ranked_window: { start: 1, length: 3 }
  });

  test('a window item printing an unrated provider with no rating assembles clean', async () => {
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n1. Client Co\n2. Rival Air\n3. Unrated Co\n';
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief()));
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a rating claim bound to the unrated provider refuses', async () => {
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n1. Client Co\n2. Rival Air\n3. Unrated Co\n\nUnrated Co carries a 4.2 rating.\n';
    const bindings = [
      { claim: 'rating', provider: 'Unrated Co', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: 'https://phx.example/unrated', observed_at: '2026-09-01' }
    ];
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief()), { claim_bindings: bindings });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('claim_binding_unknown_fact');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('a ranking-evidence claim bound to the unrated provider refuses', async () => {
    const body = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n1. Client Co\n2. Rival Air\n3. Unrated Co\n\nUnrated Co scored 4.2 on the list.\n';
    const bindings = [
      { claim: 'score', provider: 'Unrated Co', dossier_ref: { kind: 'ranking_evidence', key: 'ranking_evidence' }, source_url: 'https://phx.example/unrated', observed_at: '2026-09-01' }
    ];
    const fx = makeSite();
    writeJson(fx.briefPath, topnBrief());
    write(fx.bodyPath, body);
    writeDraft(fx, expectedFinalBody(body, topnBrief()), { claim_bindings: bindings });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('claim_binding_unknown_fact');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });
});

// satellite-body-routes criteria 1-3: internal body links belong only when
// the link's path is a sitemap url_path byte-for-byte. The finding names the
// written target and, when the sitemap holds one route that folds to the
// same path (lowercase, trailing slash, /index.html or .html, both sides),
// that route as the suggestion. Query and fragment never affect membership.
describe('internal links must be sitemap routes exactly', () => {
  const PERMIT = '\n\nSee [the permit checklist](' + DILUTOR.url + ') before starting.\n';
  test('a trailing-slash link to a real route refuses and names both forms', async () => {
    const body = 'Frozen pipes flood fast in January.\n\nSee [contact us](/contact/) for help.\n' + PERMIT;
    const fx = makeSite();
    seedClean(fx, body);
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('ASSEMBLY_FINDING links ' + SLUG);
    expect(res.stdout).toContain('link_target_not_route: /contact/ -> /contact');
    expect(fs.existsSync(fx.pagePath)).toBe(false);
  });

  test('the exact route spelling links with no finding', async () => {
    const body = 'Frozen pipes flood fast in January.\n\nSee [contact us](/contact) for help.\n' + PERMIT;
    const fx = makeSite();
    seedClean(fx, body);
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    expect(res.stdout).not.toContain('link_target_not_route');
  });

  test('near-miss spellings refuse with the folded route suggestion', async () => {
    for (const target of ['/Contact', '/contact.html', '/contact/index.html']) {
      const body = 'Frozen pipes flood fast in January.\n\nSee [contact us](' + target + ') for help.\n' + PERMIT;
      const fx = makeSite();
      seedClean(fx, body);
      writeSitemap(fx);
      const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
      expect(res.exit, target + ': ' + res.stdout + res.stderr).toBe(1);
      expect(res.stdout, target).toContain('link_target_not_route: ' + target + ' -> /contact');
    }
  });

  test('an unknown path, /404 and a protocol-relative link refuse', async () => {
    for (const target of ['/pricing', '/404']) {
      const body = 'Frozen pipes flood fast in January.\n\nSee [the page](' + target + ') now.\n' + PERMIT;
      const fx = makeSite();
      seedClean(fx, body);
      writeSitemap(fx);
      const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
      expect(res.exit, target + ': ' + res.stdout + res.stderr).toBe(1);
      expect(res.stdout, target).toContain('link_target_not_route: ' + target);
      expect(res.stdout, target + ' must carry no suggestion').not.toContain('link_target_not_route: ' + target + ' ->');
    }
    const body = 'Frozen pipes flood fast in January.\n\nSee [the page](//other.example/contact) now.\n' + PERMIT;
    const fx = makeSite();
    seedClean(fx, body);
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('link_target_not_route: //other.example/contact -> /contact');
  });

  test('query, fragment, own-route and scheme links still pass', async () => {
    const body = [
      'Frozen pipes flood fast in January.',
      'See [contact form](/contact?x=1#form) now.',
      'Jump to [the section](#section) below.',
      'Mail [the office](mailto:office@example.com) or call [dispatch](tel:+15205551234).',
      'Back to [frozen pipes](/frozen-pipes).',
      'See [the permit checklist](' + DILUTOR.url + ') before starting.',
      ''
    ].join('\n');
    const fx = makeSite();
    seedClean(fx, body);
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a fragment-only link resolves on the page url_path even with a trailing slash', async () => {
    const body = 'Frozen pipes flood fast in January.\n\nJump to [the section](#section) below.\n' + PERMIT;
    const fx = makeSite();
    seedClean(fx, body, { ...baseBrief(), url_path: '/frozen-pipes/' });
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout).toContain('ASSEMBLY_OK ' + SLUG);
  });

  test('a brief without the routes field validates and assembles; a bad link still refuses', async () => {
    expect(validateBrief(baseBrief()), JSON.stringify(validateBrief.errors)).toBe(true);
    const body = 'Frozen pipes flood fast in January.\n\nSee [contact us](/contact/) for help.\n' + PERMIT;
    const fx = makeSite();
    seedClean(fx, body);
    writeSitemap(fx);
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(1);
    expect(res.stdout).toContain('link_target_not_route: /contact/ -> /contact');
  });
});

// render-evidence-contract criterion 3: the committed hash command prints the
// hash assembly accepts in both modes — draft (client link re-injected,
// client_anchor_text honored) and swap repair (published body hashed as is).
// Acceptance is the real assembly run: the draft written with the command's
// printed hash passes the hash gate assemble() enforces.
describe('hash-final-body command prints the hash assembly accepts', () => {
  function hashRun(fx: Fixture): { final_body: string; hash: string } {
    const proc = Bun.spawnSync({
      cmd: [process.execPath, ASSEMBLE, 'hash-final-body', fx.briefPath, fx.bodyPath, fx.evidencePath],
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const out = { exit: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
    expect(out.exit, 'hash command failed: ' + out.stderr).toBe(0);
    return JSON.parse(out.stdout) as { final_body: string; hash: string };
  }

  function draftWithHash(fx: Fixture, finalBody: string, hash: string, overrides: Record<string, unknown> = {}): void {
    writeJson(fx.evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: hash,
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      ...overrides,
    });
  }

  test('draft mode: a rephrased partial_match anchor honors client_anchor_text and assembly accepts', async () => {
    const fx = makeSite();
    const PHRASED = 'this Tucson plumbing crew';
    const brief = baseBrief({ client_link: { ...CLIENT, anchor_type: 'partial_match', position: 'body' }, dilutors: [] });
    writeJson(fx.briefPath, brief);
    const body = 'Cold mornings strain old pipe joints.\n\nAsk [[BODY_LINK_HOST]] about shutoffs.\n';
    write(fx.bodyPath, body);
    writeJson(fx.evidencePath, { client_anchor_text: PHRASED });
    const printed = hashRun(fx);
    expect(printed.final_body).toContain('[' + PHRASED + '](' + CLIENT.url + ')');
    expect(printed.final_body).not.toContain(CLIENT.anchor_text);
    draftWithHash(fx, printed.final_body, printed.hash, { client_anchor_text: PHRASED });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout.trim()).toBe('ASSEMBLY_OK ' + SLUG + ' ' + printed.hash);
    const page = parseMarkdownDocument(fs.readFileSync(fx.pagePath, 'utf8'));
    expect(page.body).toContain('[' + PHRASED + '](' + CLIENT.url + ')');
  });

  test('draft mode: a refusal recorded before hashing omits the body link', async () => {
    const fx = makeSite();
    const body = 'Cold mornings strain old pipe joints.\n';
    write(fx.bodyPath, body);
    writeJson(fx.briefPath, baseBrief({ client_link: { ...CLIENT, position: 'body' }, dilutors: [] }));
    const refusals = [{
      page_slug: SLUG,
      planned_anchor: CLIENT.anchor_text,
      planned_position: 'body',
      planned_target_url: CLIENT.url,
      reason: 'no_natural_host',
      candidate_section_excerpt: '',
      probe_response: null,
      weaver_recommended_action: 'Choose another page.',
    }];
    writeJson(fx.evidencePath, { refusals });
    const printed = hashRun(fx);
    expect(printed.final_body).toBe('\n' + body);
    draftWithHash(fx, printed.final_body, printed.hash, { refusals });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout.trim()).toBe('ASSEMBLY_OK ' + SLUG + ' ' + printed.hash);
  });

  test('swap repair mode: the published body is hashed as is and assembly accepts', async () => {
    const OLD_URL = 'https://old.example/guide';
    const NEW_URL = 'https://new.example/guide';
    const published = [
      'Hard water shortens heater life.',
      '',
      'See [Old Guide](' + OLD_URL + ') for the checklist, or ask [Client Home](' + CLIENT.url + ').',
      '',
      'Crews document each valve.',
      '',
    ].join('\n');
    const repaired = published.replace('[Old Guide](' + OLD_URL + ')', '[Fresh Guide](' + NEW_URL + ')');
    const fx = makeSite();
    write(fx.pagePath, serializeMarkdownDocument({
      slug: SLUG, kind: 'article', _schema_version: '2.0.0', title: 'Pipes',
      meta_description: 'Notes.', schema_payload_path: '02-schema/schema.json',
      url_path: '/' + SLUG, _weaver_seed: 'seedabc', _weaver_skill_version: '0.1.0', _weave_run_id: 'run-9',
    }, published));
    const brief = baseBrief({
      client_link: { ...CLIENT, position: 'body' },
      dilutors: [{ url: OLD_URL, title: 'Old Guide' }],
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        ideas: [
          {
            idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: OLD_URL, candidate_urls: [NEW_URL] },
            outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW_URL },
            planned_slug: null,
          },
        ],
      },
    });
    writeJson(fx.briefPath, brief);
    write(fx.bodyPath, repaired);
    writeJson(fx.evidencePath, {});
    const printed = hashRun(fx);
    // Swap mode: nothing is injected — the published body is the final body
    // verbatim apart from the canonical leading newline.
    expect(printed.final_body).toBe('\n' + repaired);
    expect(printed.final_body).toContain('[Client Home](' + CLIENT.url + ')');
    expect(printed.final_body).toContain('[Fresh Guide](' + NEW_URL + ')');
    draftWithHash(fx, printed.final_body, printed.hash, { applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'd1' }] });
    const res = await assemble(fx.root, fx.briefPath, fx.bodyPath);
    expect(res.exit, res.stdout + res.stderr).toBe(0);
    expect(res.stdout.trim()).toBe('ASSEMBLY_OK ' + SLUG + ' ' + printed.hash);
  });
});
