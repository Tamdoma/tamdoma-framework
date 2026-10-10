#!/usr/bin/env bun
/**
 * RUN UNIT OUTCOME PROOF - live-proof driver for the unit outcome evaluator
 * (brief U7, plan.md D5 + brief criterion 9). Rebuilds the trusted consumer
 * from the committed lane HEAD via createAcceptanceConsumer (throws on a dirty
 * source tree; deleted when the run ends), seeds one batch handoff per
 * existing-file kind inside the
 * consumer, and dispatches each through the pooled slot matching the worker's
 * frontmatter pin via launchSkillSession with skipPermissions: false:
 *
 *   extraction-review  dev-extract-batch               meta-batch-slot-6 (sonnet/high)
 *   satellite-update   write-satellite-batch           meta-batch-slot-6 (sonnet/high)
 *   rendered-review    test-rendered-satellite-batch   meta-batch-slot-1 (opus/medium)
 *
 * After each session the driver runs evaluateAttempt(handoff, log) from
 * .claude/skills/_shared/scripts/unit-outcomes.ts in this process with
 * CLAUDE_PROJECT_DIR pinned to the consumer, then records evidence under
 * <consumer>/.temp/unit-outcome-proof/evidence/<kind>/ (evidence.json +
 * handoff.json + log.md + child transcript copy + seeded-files.json plus a
 * files/ mirror of every file the evaluator reads). Each evidence dir is
 * copied to .claude/hooks/tests/fixtures/unit-outcome/<kind>/ where
 * check-unit-outcome-proof.test.ts replays it without rerunning claude.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-unit-outcome-proof.ts [--kind <kind>] [--dry-run]
 *   bun .claude/workflow/scripts/run-unit-outcome-proof.ts --help
 *
 * --dry-run prints every selected kind's handoff JSON and launch argv, then
 * exits 0 without building the consumer or launching claude. Every other
 * path runs live 'claude -p' sessions at the trusted consumer; the operator
 * lane runs this, workers never do. Exit 1 when a session, tier check, or
 * the recorded disposition deviates from the expected shape.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import {
  buildArgv,
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
  type SkillLaunch,
  type TranscriptEntry,
} from './lib/session-trace';
import { createAcceptanceConsumer, CONSUMER_ROOT } from './lib/context-acceptance-consumer';
import { readJsonl } from './run-context-acceptance';
import { contextFromHandoff, parseLogFacts, type LogFacts } from '../../hooks/infrastructure/log-facts';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { evaluateAttempt, type UnitOutcome } from '../../skills/_shared/scripts/unit-outcomes';
import {
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256 as weaverSha256,
} from '../../skills/write-satellite-content/scripts/content-weaver-contract';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';
import { parseSiteReviewValue, type SiteReview } from '../../skills/_shared/libraries/satellite-review-records';
import type { ParsedHandoff } from '../../hooks/types';

const ROOT = path.resolve(__dirname, '../../..');
const PROOF_REL = '.temp/unit-outcome-proof';
const EVIDENCE_REL = PROOF_REL + '/evidence';
const FIXTURE_ROOT_REL = '.claude/hooks/tests/fixtures/unit-outcome';
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'low' };
const FIXTURE_NETWORK_REL = '.claude/workspaces/seo/satellite-network/test/fixture-network';
const POOL_CAPACITY = 5; // batch-slot-pool.json group capacity (both groups)
const STATE_MD = ['---', 'workspace: seo', '---', ''].join('\n');
const SEO_STATE_MD = ['---', 'workflow_state: ready', '---', ''].join('\n');
const SEED_DATE = '2026-10-07';

// Deterministic 1x1 PNG bytes; the peer site's captures get a byte-appended
// twin so the two capture sets are never identical blobs.
const STUB_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const PEER_PNG = Buffer.concat([STUB_PNG, Buffer.from('u7-peer')]);

type JsonRecord = Record<string, unknown>;

const sha256Hex = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

const writeJson = (absPath: string, value: unknown): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
};

const writeText = (absPath: string, content: string): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
};

const writeBytes = (absPath: string, content: Buffer): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
};

const sha256File = (absPath: string): string =>
  fs.existsSync(absPath) ? sha256Hex(fs.readFileSync(absPath)) : sha256Hex('');

// batch-size-fit.ts logBasename + localToday replicated verbatim.
const localToday = (): string => {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
const logBasename = (id: string): string =>
  localToday() + '-' + id.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';

function releaseLease(consumerRoot: string): void {
  Bun.spawnSync(['bun', '.claude/workflow/scripts/release-session-lease.ts'], {
    cwd: consumerRoot,
    stdout: 'pipe',
    stderr: 'pipe',
  });
}

function childVersion(entries: TranscriptEntry[]): string {
  for (const entry of entries) {
    if (typeof entry.version === 'string' && entry.version !== '') return entry.version;
  }
  throw new Error('child transcript carries no version field');
}

interface SeededFile { path: string; sha256: string; bytes: number }

interface KindSeed {
  // Repo-relative paths (dirs or files) whose post-run contents make up the
  // seeded-file manifest: seeded inputs, worker outputs, the recorded log,
  // and the manifest-dir unit-outcomes store.
  snapshotRoots: string[];
  manifestRel: string;
  assignmentsRel: string;
  outdirRel: string;
  unit: JsonRecord;
}

interface KindSpec {
  kind: string;
  worker: string;
  slot: string;
  pin: { model: string; effort: string };
  phase: string;
  logDirRel: string;
  blueprint: string;
  objective: string;
  // consumer === null describes without writing (the dry-run path); the
  // returned KindSeed values are identical either way.
  seed: (consumer: string | null) => KindSeed;
}

// ---------------------------------------------------------------------------
// extraction-review: dev-extract-batch reviews a script-extracted data file.
// The unit's path already exists (the point of the kind); spec_path is the
// writer markdown the family script consumed, context_paths the composition
// template and meta-lookup.
// ---------------------------------------------------------------------------

const EXTRACT_BASE = PROOF_REL + '/extraction';
const EXTRACT_SITE = EXTRACT_BASE + '/site';

function extractWriterPage(slug: string): string {
  const noun = slug === 'services-plumbing' ? 'Plumbing' : 'Electrical';
  return [
    '---',
    'created: ' + SEED_DATE,
    'skill: write-content',
    'status: approved',
    'business: Proofline Services',
    'page_type: services',
    'slug: ' + slug,
    'route: /services/' + slug.replace(/^services-/, '') + '/',
    '---',
    '',
    '# ' + noun + ' | Proofline Services in Riverton',
    '',
    '<!-- section: hero -->',
    '',
    'Proofline Services keeps Riverton ' + noun.toLowerCase() + ' moving with same-week service.',
    '',
    '<!-- section: service-intro -->',
    '',
    '## What We Cover',
    '',
    '### Leak Repair',
    'Tracked-down leaks fixed on the first visit.',
    '',
    '### Drain Clearing',
    'Slow drains cleared with same-week scheduling.',
    '',
    '<!-- METADATA -->',
    '',
    '## Handoff Notes',
    '',
    '- Completed: all sections',
    '',
  ].join('\n');
}

function seedExtraction(consumer: string | null): KindSeed {
  const siteRel = EXTRACT_SITE;
  const targetRel = siteRel + '/src/data/services/services-plumbing.json';
  const siblingRel = siteRel + '/src/data/services/services-electrical.json';
  const specRel = EXTRACT_BASE + '/writer-content/service-pages/services-plumbing.md';
  const templateRel = EXTRACT_BASE + '/composition_maps/templates/services.json';
  const metaRel = siteRel + '/src/data/shared/meta-lookup.json';
  const manifestRel = EXTRACT_BASE + '/manifest.yaml';
  const assignmentsRel = EXTRACT_BASE + '/_content-batch-assignments.yaml';

  if (consumer !== null) {
    writeText(path.join(consumer, specRel), extractWriterPage('services-plumbing'));
    writeText(
      path.join(consumer, EXTRACT_BASE + '/writer-content/service-pages/services-electrical.md'),
      extractWriterPage('services-electrical'),
    );
    writeJson(path.join(consumer, templateRel), {
      '$schema': 'template-composition-v1',
      templateType: 'services',
      contentArea: {
        sections: [
          { order: 1, component: 'comp-hero-service', shape: 'hero', content_mapping: 'hero' },
          { order: 2, component: 'comp-section-intro', content_mapping: 'service-intro' },
        ],
      },
    });
    writeJson(path.join(consumer, metaRel), {
      '/services/plumbing/': { title: 'Plumbing | Proofline Services', description: 'Proofline Services plumbing page meta description.' },
      '/services/electrical/': { title: 'Electrical | Proofline Services', description: 'Proofline Services electrical page meta description.' },
    });

    const pageData = (slug: string): JsonRecord => ({
      meta: {
        title: slug === 'services-plumbing' ? 'Plumbing | Proofline Services' : 'Electrical | Proofline Services',
      },
      sections: {
        hero: { component: 'comp-hero-service' },
        'service-intro': { component: 'comp-section-intro' },
      },
    });
    writeJson(path.join(consumer, targetRel), pageData('services-plumbing'));
    writeJson(path.join(consumer, siblingRel), pageData('services-electrical'));

    // Extraction manifests keep output_dir implicit (the manifest dir) and
    // unit paths manifest-dir-relative; spec/context paths stay repo-rooted.
    writeText(path.join(consumer, manifestRel), [
      'blueprint: website/local-business-website',
      'skill: dev-build-astro',
      'status: in_progress',
      'units:',
      '  - unit_id: services-plumbing',
      '    unit_type: page',
      '    page_type: services',
      '    path: site/src/data/services/services-plumbing.json',
      '    spec_path: ' + specRel,
      '    context_paths:',
      '      - ' + templateRel,
      '      - ' + metaRel,
      '    review_only: true',
      '    review_for: services',
      '    status: pending',
      '',
    ].join('\n'));

    writeText(path.join(consumer, assignmentsRel), [
      'config:',
      '  parallel_max: 5',
      '  units_per_agent_per_round: 8',
      '  total_batches: 1',
      'script_families:',
      '  services: [services-plumbing, services-electrical]',
      'batches:',
      '  - batch_id: 1',
      '    unit_ids: [services-plumbing]',
      '    page_ids: [services-plumbing]',
      '    page_count: 1',
      '',
    ].join('\n'));
  }

  const itemPath = '/' + EXTRACT_BASE + '/site/src/data/services/services-plumbing.json';
  return {
    snapshotRoots: [EXTRACT_BASE, '.spec/development/logs', '.spec/orchestrator/state.md'],
    manifestRel,
    assignmentsRel,
    outdirRel: '/' + EXTRACT_BASE,
    unit: {
      unit_id: 'services-plumbing',
      unit_type: 'page',
      page_type: 'services',
      path: itemPath,
      output_path: itemPath,
      spec_path: specRel,
      context_paths: [templateRel, metaRel],
      review_only: true,
      review_for: 'services',
    },
  };
}

// ---------------------------------------------------------------------------
// satellite-update: write-satellite-batch applies a cycle update to an
// existing page (review_only: the page already sits in 04-content/pages).
// assemble-page reads only the brief, the session body + evidence draft, and
// the existing page; the seeded brief carries a schema-valid update block
// bound to the seeded page body.
// ---------------------------------------------------------------------------

const SAT_NETWORK = 'u7-update-net';
const SAT_SITE = 'u7-update';
const SAT_SLUG = 'drain-service';
const SAT_NET_REL = 'seo/satellite-network/' + SAT_NETWORK;
const SAT_SITE_REL = SAT_NET_REL + '/' + SAT_SITE;
const SAT_CONTENT_REL = SAT_SITE_REL + '/04-content';
const SAT_PAGE_REL = SAT_CONTENT_REL + '/pages/' + SAT_SLUG + '.md';
const SAT_BRIEF_REL = SAT_CONTENT_REL + '/briefs/' + SAT_SLUG + '.json';
const SAT_EVIDENCE_REL = SAT_CONTENT_REL + '/evidence/' + SAT_SLUG + '.json';

function satPageContent(): string {
  return serializeMarkdownDocument(
    {
      slug: SAT_SLUG,
      kind: 'service',
      _schema_version: '2.0.0',
      title: 'Drain Service in Tucson',
      meta_description: 'Drain clearing and repair for Tucson homes.',
      schema_payload_path: '02-schema/schema.json',
      url_path: '/drain-service',
      _weaver_seed: 'u7seed0000000001',
      _weaver_skill_version: '1.0.0',
      _weave_run_id: 'content-batch-' + SAT_SITE,
    },
    [
      'Cottonwood Plumbing & Drain clears blocked drains in Tucson homes.',
      'Same-week scheduling covers the metro area.',
      '',
    ].join('\n'),
  );
}

function satBrief(): JsonRecord {
  // bound_body_sha256 binds the update to the seeded page's body bytes.
  const bodyHash = weaverSha256(parseMarkdownDocument(satPageContent()).body);
  return {
    _schema_version: '1.0.0',
    site_id: SAT_SITE,
    slug: SAT_SLUG,
    page_kind: 'service',
    url_path: '/drain-service',
    title: 'Drain Service in Tucson',
    schema_payload_path: '02-schema/schema.json',
    dilutors: [],
    proper_noun_allowlist: ['Cottonwood Plumbing & Drain', 'Tucson'],
    banned_tokens: ['guaranteed'],
    provider_context: null,
    client_url: 'https://cottonwood-plumbing.example/',
    planned_topn_slug: null,
    editorial_identity: {
      identity_id: 'ed-01',
      site_reason: 'Local drain service page for the fixture client.',
      topic_focus: 'Drain clearing and repair.',
      research_method: 'Fixture dossier.',
      voice: 'Plain-spoken service copy.',
    },
    update: {
      cycle_id: 'cycle-u7-01',
      ideas: [
        {
          idea: {
            kind: 'refresh',
            idea_id: 'idea-u7-refresh-1',
            slug: SAT_SLUG,
            source_body_sha256: bodyHash,
            angle: 'Refresh the drain service page for the new quarter.',
            rationale: 'Cycle u7 refresh idea for the recorded update application.',
          },
          outcome: { status: 'pending' },
          planned_slug: null,
        },
      ],
      bound_body_sha256: bodyHash,
    },
  };
}

function seedSatellite(consumer: string | null): KindSeed {
  const manifestRel = SAT_NET_REL + '/_content-manifest.yaml';
  const assignmentsRel = SAT_NET_REL + '/_batch-assignments.yaml';
  const configRel = '.spec/workspaces/seo/satellite-network/' + SAT_NETWORK + '/satellite-network-config.json';

  if (consumer !== null) {
    // Active named workspace so the /seo/ artifact root passes the output
    // path policy; the seo runtime root carries the network config.
    writeText(path.join(consumer, '.spec/orchestrator/state.md'), STATE_MD);
    writeText(path.join(consumer, '.spec/workspaces/seo/orchestrator/state.md'), SEO_STATE_MD);
    const configSource = path.join(ROOT, FIXTURE_NETWORK_REL, 'control', 'satellite-network-config.json');
    const config = JSON.parse(fs.readFileSync(configSource, 'utf8')) as JsonRecord;
    config.network_id = SAT_NETWORK;
    config.network_dilutor_ledger_path = '.spec/workspaces/seo/satellite-network/' + SAT_NETWORK + '/ledger.json';
    config.sites = [
      {
        site_id: SAT_SITE,
        site_type: 'partner_business',
        target_city: 'Tucson',
        domain: { mode: 'new', preferred_name: SAT_SITE + '.example' },
      },
    ];
    writeJson(path.join(consumer, configRel), config);

    writeText(path.join(consumer, SAT_PAGE_REL), satPageContent());
    writeJson(path.join(consumer, SAT_BRIEF_REL), satBrief());
    writeJson(path.join(consumer, SAT_CONTENT_REL + '/weave-manifest.json'), {
      pages: [{ slug: SAT_SLUG, kind: 'service' }],
    });

    writeText(path.join(consumer, manifestRel), [
      'blueprint: satellite-network-v2',
      'output_dir: /' + SAT_NET_REL,
      'units_per_batch: 8',
      'units:',
      '- unit_id: ' + SAT_SITE + '/' + SAT_SLUG,
      '  unit_type: service',
      '  group: ' + SAT_SITE,
      '  path: ' + SAT_SITE + '/04-content/pages/' + SAT_SLUG + '.md',
      '  spec_path: ' + SAT_BRIEF_REL,
      '  evidence_path: ' + SAT_EVIDENCE_REL,
      '  review_only: true',
      '  status: pending',
      '',
    ].join('\n'));

    writeText(path.join(consumer, assignmentsRel), [
      'batches:',
      '  - batch_id: 1',
      '    unit_ids:',
      '      - ' + SAT_SITE + '/' + SAT_SLUG,
      '',
    ].join('\n'));
  }

  const itemPath = '/' + SAT_NET_REL + '/' + SAT_SITE + '/04-content/pages/' + SAT_SLUG + '.md';
  return {
    snapshotRoots: [
      SAT_NET_REL,
      '.spec/workspaces/seo/satellite-network/' + SAT_NETWORK,
      '.spec/workspaces/seo/orchestrator/state.md',
      '.spec/orchestrator/state.md',
      '.spec/writing/logs',
    ],
    manifestRel,
    assignmentsRel,
    outdirRel: '/' + SAT_NET_REL,
    unit: {
      unit_id: SAT_SITE + '/' + SAT_SLUG,
      unit_type: 'service',
      group: SAT_SITE,
      path: itemPath,
      output_path: itemPath,
      spec_path: SAT_BRIEF_REL,
      evidence_path: SAT_EVIDENCE_REL,
      review_only: true,
    },
  };
}

// ---------------------------------------------------------------------------
// rendered-review: test-rendered-satellite-batch re-judges a site whose prior
// site-review.json already exists (review_only), against one peer capture set.
// Seeds synthesize the capture manifest shape satellite-site-capture writes:
// default captures at 360/1440 per page plus the menu-open/scrolled/header
// states, with an existing dist and build record behind them.
// ---------------------------------------------------------------------------

const REV_NETWORK = 'u7-review-net';
const REV_SITE = 'u7-judge';
const REV_PEER = 'u7-peer';
const REV_NET_REL = 'seo/satellite-network/' + REV_NETWORK;
const REV_SITE_REL = REV_NET_REL + '/' + REV_SITE;
const REV_PEER_REL = REV_NET_REL + '/' + REV_PEER;
const REVIEW_DIR_REL = REV_NET_REL + '/08-review';
const REV_SITE_REVIEW_REL = REV_SITE_REL + '/08-review/site-review.json';

interface RevPage { url_path: string; page_kind: string }
interface RevJob { url_path: string; page_kind: string; width: number; height: number; state: string }

const REV_PAGES: RevPage[] = [
  { url_path: '/', page_kind: 'home' },
  { url_path: '/service', page_kind: 'service' },
  { url_path: '/404', page_kind: 'not_found' },
];

const urlPathSlug = (urlPath: string): string =>
  urlPath === '/404' ? '404' : urlPath.slice(1).replace(/\//g, '-');
const captureSlug = (urlPath: string): string =>
  urlPath === '/' ? 'home' : urlPathSlug(urlPath);
const captureStem = (slug: string, width: number, state: string): string =>
  state === 'default' ? slug + '-' + String(width) : slug + '-' + String(width) + '-' + state;

const defaultMeasure = (urlPath: string, width: number): JsonRecord => ({
  url_path: urlPath,
  width,
  overflow_x_px: 0,
  console_errors: [],
  request_hosts: ['127.0.0.1'],
  failed_requests: [],
  fonts_rendered: { status: 'loaded', fonts: [] },
  focus_order: ['main'],
  contrast_pairs: [],
  reduced_motion_visibility: { hidden_count: 0, newly_hidden: [] },
  js_off_visibility: { text_chars: 0, text_chars_delta: 0 },
  motion_observed: [],
  root_absolute_refs: [],
  structure_signature: { section_order: [], sections: [] },
  stub: true,
});

const stateMeasure = (job: RevJob): JsonRecord => {
  const field = ({ 'menu-open': 'menu_open', scrolled: 'scrolled', header: 'header_fit' } as Record<string, string>)[job.state];
  const value = job.state === 'menu-open'
    ? { open: true, controls: 1, last_link_visible: true }
    : job.state === 'scrolled'
      ? { scroll_y: 0, pinned_visible: false }
      : { rows: 1, overflow_px: 0 };
  return {
    url_path: job.url_path,
    width: job.width,
    height: job.height,
    state: job.state,
    [field]: value,
    failed_requests: [],
    stub: true,
  };
};

// The capture set satellite-site-capture emits for this sitemap: a default
// capture per page at each CAPTURE_WIDTHS width, home menu-open at 390x844,
// the longest page scrolled at 1440, home header-fit at 1024 and 1440. The
// seeded service dist page carries no h2 id, so no anchor capture exists.
function revJobs(): RevJob[] {
  const jobs: RevJob[] = [];
  for (const page of REV_PAGES) {
    for (const width of [360, 1440]) {
      jobs.push({ url_path: page.url_path, page_kind: page.page_kind, width, height: 800, state: 'default' });
    }
  }
  jobs.push({ url_path: '/', page_kind: 'home', width: 390, height: 844, state: 'menu-open' });
  jobs.push({ url_path: '/service', page_kind: 'service', width: 1440, height: 800, state: 'scrolled' });
  for (const width of [1024, 1440]) {
    jobs.push({ url_path: '/', page_kind: 'home', width, height: 800, state: 'header' });
  }
  return jobs;
}

function seedDistAndBuild(consumer: string, siteRel: string, siteId: string): void {
  const html = (title: string): string =>
    '<!doctype html><html><head><title>' + title + '</title></head><body><main><p>' + title + ' fixture page.</p></main></body></html>\n';
  writeText(path.join(consumer, siteRel, '07-build/dist/index.html'), html(siteId + ' home'));
  writeText(path.join(consumer, siteRel, '07-build/dist/service/index.html'), html(siteId + ' service'));
  writeText(path.join(consumer, siteRel, '07-build/dist/404.html'), html(siteId + ' not found'));

  const distHash = treeHashSync(path.join(consumer, siteRel, '07-build/dist'), []);
  const inputHashes: Record<string, string> = {};
  for (const key of [
    'persona', 'sitemap', 'page_schema', 'link_plan', 'dilutors', 'content',
    'weave_manifest', 'tokens', 'images', 'variant_assignment', 'chrome', 'chrome_plan',
  ]) {
    inputHashes[key] = sha256Hex('');
  }
  writeJson(path.join(consumer, siteRel, '07-build/build-record.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '0.4.0',
    site_url: 'https://' + siteId + '.example/',
    dist_tree_hash: distHash,
    input_hashes: inputHashes,
    built_at: SEED_DATE + 'T00:00:00.000Z',
  });
}

// Writes the capture manifest + png/json entries exactly where the subroutine
// looks for them; returns the manifest bytes' sha256 (the review binding).
function seedCaptureTree(consumer: string, siteRel: string, siteId: string, png: Buffer): string {
  const captureRel = siteRel + '/08-review/capture';
  const byPath = new Map<string, RevJob[]>();
  for (const job of revJobs()) {
    const list = byPath.get(job.url_path) ?? [];
    list.push(job);
    byPath.set(job.url_path, list);
  }
  const pages = REV_PAGES.map((page) => {
    const jobs = byPath.get(page.url_path) ?? [];
    const slug = captureSlug(page.url_path);
    const captures = jobs.map((job) => {
      const stem = captureStem(slug, job.width, job.state);
      const measured = job.state === 'default' ? defaultMeasure(job.url_path, job.width) : stateMeasure(job);
      writeBytes(path.join(consumer, captureRel, stem + '.png'), png);
      writeJson(path.join(consumer, captureRel, stem + '.json'), measured);
      return {
        width: job.width,
        height: job.height,
        state: job.state,
        png: stem + '.png',
        measured_json: stem + '.json',
        png_sha256: sha256Hex(png),
      };
    });
    return { url_path: page.url_path, page_kind: page.page_kind, captures };
  });

  const manifestAbs = path.join(consumer, captureRel, 'manifest.json');
  writeJson(manifestAbs, {
    _schema_version: '1.0.0',
    site_id: siteId,
    build_record_hash: sha256File(path.join(consumer, siteRel, '07-build/build-record.json')),
    dist_tree_hash: fs.existsSync(path.join(consumer, siteRel, '07-build/dist'))
      ? treeHashSync(path.join(consumer, siteRel, '07-build/dist'), [])
      : sha256Hex(''),
    pages,
  });
  return sha256File(manifestAbs);
}

// A prior review bound to the seeded capture set: capture_manifest_hash is
// the manifest bytes sha and compared_with names the peer manifest. The
// records module's own parser is the schema check; it throws before write.
function seedPriorReview(consumer: string, peerManifestHash: string): void {
  const review = {
    _schema_version: '1.0.0',
    site_id: REV_SITE,
    build_record_hash: sha256File(path.join(consumer, REV_SITE_REL, '07-build/build-record.json')),
    dist_tree_hash: treeHashSync(path.join(consumer, REV_SITE_REL, '07-build/dist'), []),
    capture_manifest_hash: sha256File(path.join(consumer, REV_SITE_REL, '08-review/capture/manifest.json')),
    review_session_id: 'unit-outcome-seed/' + REV_SITE,
    p1: revJobs().map((job) => ({
      url_path: job.url_path,
      width: job.width,
      state: job.state,
      result: 'pass',
      evidence: [],
    })),
    p2: ['home', 'service'].flatMap((kind) =>
      ['chrome', 'main'].map((region) => ({
        page_kind: kind,
        region,
        result: 'pass',
        compared_with: [{ site_id: REV_PEER, capture_manifest_hash: peerManifestHash }],
        evidence: [],
      }))),
    result: 'pass',
    findings: [],
  };
  const parsed: SiteReview = parseSiteReviewValue(JSON.parse(JSON.stringify(review)));
  writeJson(path.join(consumer, REV_SITE_REVIEW_REL), parsed);
}

function seedRendered(consumer: string | null): KindSeed {
  const manifestRel = REVIEW_DIR_REL + '/review-manifest.yaml';
  const assignmentsRel = REVIEW_DIR_REL + '/_batch-assignments.yaml';
  const configRel = '.spec/workspaces/seo/satellite-network/' + REV_NETWORK + '/satellite-network-config.json';

  if (consumer !== null) {
    writeText(path.join(consumer, '.spec/orchestrator/state.md'), STATE_MD);
    writeText(path.join(consumer, '.spec/workspaces/seo/orchestrator/state.md'), SEO_STATE_MD);
    const configSource = path.join(ROOT, FIXTURE_NETWORK_REL, 'control', 'satellite-network-config.json');
    const config = JSON.parse(fs.readFileSync(configSource, 'utf8')) as JsonRecord;
    config.network_id = REV_NETWORK;
    config.network_dilutor_ledger_path = '.spec/workspaces/seo/satellite-network/' + REV_NETWORK + '/ledger.json';
    config.sites = [REV_SITE, REV_PEER].map((siteId) => ({
      site_id: siteId,
      site_type: 'partner_business',
      target_city: 'Tucson',
      domain: { mode: 'new', preferred_name: siteId + '.example' },
    }));
    writeJson(path.join(consumer, configRel), config);

    // Unit site: dist + build record first so the capture manifest binds them.
    seedDistAndBuild(consumer, REV_SITE_REL, REV_SITE);
    seedCaptureTree(consumer, REV_SITE_REL, REV_SITE, STUB_PNG);
    const peerManifestHash = seedCaptureTree(consumer, REV_PEER_REL, REV_PEER, PEER_PNG);
    seedPriorReview(consumer, peerManifestHash);

    writeText(path.join(consumer, manifestRel), [
      'blueprint: satellite-network-v2',
      'output_dir: /' + REV_NET_REL,
      'units_per_batch: 10',
      'units:',
      '  - unit_id: ' + REV_SITE,
      '    unit_type: site',
      '    path: ' + REV_SITE + '/08-review/site-review.json',
      '    spec_path: ' + REV_NET_REL + '/' + REV_SITE + '/08-review/capture/manifest.json',
      '    review_only: true',
      '',
    ].join('\n'));

    writeText(path.join(consumer, assignmentsRel), [
      'batches:',
      '  - batch_id: 1',
      '    unit_ids:',
      '      - ' + REV_SITE,
      '',
    ].join('\n'));
  }

  const itemPath = '/' + REV_NET_REL + '/' + REV_SITE + '/08-review/site-review.json';
  return {
    snapshotRoots: [
      REV_NET_REL,
      '.spec/workspaces/seo/satellite-network/' + REV_NETWORK,
      '.spec/workspaces/seo/orchestrator/state.md',
      '.spec/orchestrator/state.md',
      '.spec/testing/logs',
    ],
    manifestRel,
    assignmentsRel,
    outdirRel: '/' + REV_NET_REL,
    unit: {
      unit_id: REV_SITE,
      unit_type: 'site',
      path: itemPath,
      output_path: itemPath,
      spec_path: REV_NET_REL + '/' + REV_SITE + '/08-review/capture/manifest.json',
      review_only: true,
    },
  };
}

// ---------------------------------------------------------------------------
// Handoff + evidence plumbing
// ---------------------------------------------------------------------------

const KINDS: KindSpec[] = [
  {
    kind: 'extraction-review',
    worker: 'dev-extract-batch',
    slot: 'meta-batch-slot-6',
    pin: { model: 'claude-sonnet-5-5', effort: 'high' },
    phase: 'development-data-extraction',
    logDirRel: '/.spec/development/logs/dev-extract-batch',
    blueprint: 'website/local-business-website',
    objective: 'Review the script-extracted data file for the unit the batch handoff carries.\n',
    seed: seedExtraction,
  },
  {
    kind: 'satellite-update',
    worker: 'write-satellite-batch',
    slot: 'meta-batch-slot-6',
    pin: { model: 'claude-sonnet-5-5', effort: 'high' },
    phase: 'content-writing',
    logDirRel: '/.spec/writing/logs/write-satellite-batch',
    blueprint: 'satellite-network-v2',
    objective: 'Write the unit body and evidence draft per its spec_path brief, then run assemble-page.ts for the page unit.\n',
    seed: seedSatellite,
  },
  {
    kind: 'rendered-review',
    worker: 'test-rendered-satellite-batch',
    slot: 'meta-batch-slot-1',
    pin: { model: 'claude-opus-5-5', effort: 'medium' },
    phase: 'network-rendered-review',
    logDirRel: '/.spec/testing/logs/test-rendered-satellite-batch',
    blueprint: 'satellite-network-v2',
    objective: 'Judge the assigned site against the injected rendered-satellite-review subroutine: P1 functional verdicts per captured page and P2 distinctness per shared page kind against the peer sites, then write site-review.json through the records module.\n',
    seed: seedRendered,
  },
];

const KIND_ORDER = KINDS.map((k) => k.kind);

// batchHandoffJson's emitted shape with mode 'direct' so the dispatch skips
// the blueprint-state gate while keeping the create-era inputs/work/outputs
// surface.
function buildHandoff(spec: KindSpec, seeded: KindSeed): { handoff: ParsedHandoff; id: string; logRel: string } {
  const id = 'unit-outcome-' + spec.kind + '-r1-b1';
  const logRel = spec.logDirRel + '/' + logBasename(id);
  const handoff = {
    $schema: 'handoff-v1',
    id,
    mode: 'direct',
    skill: spec.worker,
    objective: spec.objective,
    blueprint: spec.blueprint,
    phase: spec.phase,
    inputs: {
      batch_id: 1,
      manifest_path: seeded.manifestRel,
      batch_assignments_path: seeded.assignmentsRel,
      output_path: seeded.outdirRel + '/',
    },
    verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
    outputs: {
      deliverable_dir: seeded.outdirRel + '/',
      log_path: logRel,
    },
    work: {
      batchId: 'b1',
      parallel_max: POOL_CAPACITY,
      items: [seeded.unit],
    },
  } as unknown as ParsedHandoff;
  return { handoff, id, logRel };
}

const handoffRel = (kind: string): string => PROOF_REL + '/handoffs/' + kind + '.json';

function launchFor(spec: KindSpec, handoffArg: string): SkillLaunch {
  return {
    consumer: CONSUMER_ROOT,
    prompt: 'Invoke the Skill tool with skill "' + spec.slot + '" and args "' + handoffArg + '". Then stop.',
    model: LAUNCH_PIN.model,
    effort: LAUNCH_PIN.effort,
    skipPermissions: false,
  };
}

// Post-run snapshot of every file the evaluator (or a replaying reader)
// resolves inside the consumer: seeded inputs, worker outputs, the recorded
// log, and the manifest-dir unit-outcomes store.
function snapshotManifest(consumer: string, roots: string[]): SeededFile[] {
  const files: SeededFile[] = [];
  const seen = new Set<string>();
  const visit = (absPath: string, rel: string): void => {
    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(absPath).sort()) visit(path.join(absPath, entry), rel + '/' + entry);
      return;
    }
    if (!stat.isFile() || seen.has(rel)) return;
    seen.add(rel);
    files.push({ path: rel, sha256: sha256Hex(fs.readFileSync(absPath)), bytes: stat.size });
  };
  for (const root of roots) {
    const abs = path.join(consumer, root);
    if (!fs.existsSync(abs)) continue;
    visit(abs, root);
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

function mirrorSnapshot(consumer: string, files: SeededFile[], filesDir: string): void {
  for (const file of files) {
    const dest = path.join(filesDir, file.path);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(consumer, file.path), dest);
  }
}

const USAGE = [
  'usage: run-unit-outcome-proof.ts [--kind <kind>] [--dry-run]',
  '       run-unit-outcome-proof.ts --help',
  '',
  'Live driver for the unit outcome evaluator proof (brief U7): rebuilds the',
  'trusted consumer at ' + CONSUMER_ROOT + ' from the committed HEAD, seeds',
  'one batch handoff per kind (' + KIND_ORDER.join(', ') + '), dispatches each',
  'through its pooled slot, runs evaluateAttempt, and writes evidence to',
  '<consumer>/' + EVIDENCE_REL + '/<kind>/ plus the committed fixture dirs',
  'under ' + FIXTURE_ROOT_REL + '/.',
  '',
  '--dry-run prints the handoff JSONs and launch argvs without launching.',
].join('\n');

interface KindRunResult {
  failures: string[];
  evidenceDir: string;
  fixtureDir: string;
}

// One kind end to end inside the consumer: seed is already written; write the
// handoff, run the slot session, evaluate the log, snapshot the seeded tree.
// Failures are collected into the evidence and returned, never thrown past
// evidence write — a deviating run still lands inspectable bytes.
async function runKind(consumerRoot: string, revision: string, spec: KindSpec, seed: KindSeed, date: string): Promise<KindRunResult> {
  const built = buildHandoff(spec, seed);
  const handoffArg = handoffRel(spec.kind);
  const evidenceDir = path.join(consumerRoot, EVIDENCE_REL, spec.kind);
  writeJson(path.join(consumerRoot, handoffArg), built.handoff);
  writeJson(path.join(evidenceDir, 'handoff.json'), built.handoff);

  const launch = launchFor(spec, handoffArg);
  const startedAt = Date.now();
  const started_at = new Date(startedAt).toISOString();
  const failures: string[] = [];
  let record: SessionRecord | null = null;
  let dispatch: SkillDispatchRecord | null = null;
  let entries: TranscriptEntry[] = [];
  let logBytes: Buffer | null = null;
  let facts: LogFacts | null = null;
  let factsError: string | null = null;
  let dispositions: UnitOutcome[] | null = null;
  let evalError: string | null = null;

  try {
    try {
      record = await launchSkillSession({ ...launch, consumer: consumerRoot });
    } catch (error) {
      failures.push('launchSkillSession threw: ' + (error as Error).message);
    }
    dispatch = record !== null ? (record.dispatches[0] ?? null) : null;
    if (dispatch === null) {
      failures.push('no Skill dispatch recorded' + (record !== null ? ' for session ' + record.session_id : ' (session failed to launch)'));
    } else if (dispatch.skill !== spec.slot) {
      failures.push('dispatched skill recorded as ' + dispatch.skill + ' (expected ' + spec.slot + ')');
    }

    if (dispatch !== null) {
      const transcriptPath = dispatch.child_transcript_path;
      if (!fs.existsSync(transcriptPath)) {
        failures.push('child transcript missing at ' + transcriptPath);
      } else {
        entries = readJsonl(transcriptPath) as TranscriptEntry[];
        fs.copyFileSync(transcriptPath, path.join(evidenceDir, path.basename(transcriptPath)));
      }
    }

    const logAbs = path.join(consumerRoot, built.logRel.replace(/^\/+/, ''));
    logBytes = fs.existsSync(logAbs) ? fs.readFileSync(logAbs) : null;
    if (logBytes !== null) {
      fs.writeFileSync(path.join(evidenceDir, 'log.md'), logBytes);
    } else {
      failures.push('worker log missing at ' + built.logRel);
    }

    // The evaluator runs in-process pinned at the consumer root; a thrown
    // evaluateAttempt is recorded, not fatal, so the evidence stays complete.
    try {
      dispositions = evaluateAttempt(handoffArg, built.logRel);
    } catch (error) {
      evalError = (error as Error).message;
      failures.push('evaluateAttempt threw: ' + evalError);
    }

    if (logBytes !== null) {
      try {
        facts = parseLogFacts(logBytes.toString('utf8'), contextFromHandoff(built.handoff, spec.worker));
      } catch (error) {
        factsError = (error as Error).message;
      }
    }
  } finally {
    releaseLease(consumerRoot);
  }

  const tier = dispatch !== null && entries.length > 0
    ? checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, spec.pin)
    : { pass: false, failure: 'no-dispatch' };
  if (!tier.pass) failures.push('child tier check recorded ' + String(tier.failure));
  for (const outcome of dispositions ?? []) {
    if (outcome.disposition !== 'complete') {
      failures.push('unit ' + outcome.unit_id + ' disposition recorded as ' + outcome.disposition);
    }
  }

  const snapshot = snapshotManifest(consumerRoot, seed.snapshotRoots);
  mirrorSnapshot(consumerRoot, snapshot, path.join(evidenceDir, 'files'));
  writeJson(path.join(evidenceDir, 'seeded-files.json'), {
    snapshot_of: 'post-run consumer tree (worker outputs and unit-outcomes.json included)',
    files: snapshot,
  });

  const evidence: JsonRecord = {
    kind: spec.kind,
    worker: spec.worker,
    slot: spec.slot,
    argv: record !== null ? record.argv : buildArgv(launch),
    cwd: record !== null ? record.cwd : consumerRoot,
    claude_version: (() => { try { return childVersion(entries); } catch { return 'unknown'; } })(),
    session_id: record !== null ? record.session_id : '',
    started_at,
    finished_at: new Date().toISOString(),
    wall_seconds: Math.round((Date.now() - startedAt) / 10) / 100,
    dispatch,
    log_path: built.logRel,
    log_sha256: logBytes === null ? null : sha256Hex(logBytes),
    facts,
    facts_error: factsError,
    dispositions,
    eval_error: evalError,
    model: spec.pin.model,
    effort: spec.pin.effort,
    date,
    capture_command: 'bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind ' + spec.kind,
    source_revision: revision,
  };
  writeJson(path.join(evidenceDir, 'evidence.json'), evidence);

  return { failures, evidenceDir, fixtureDir: copyEvidenceToFixtures(consumerRoot, spec.kind) };
}

function copyEvidenceToFixtures(consumerRoot: string, kind: string): string {
  const src = path.join(consumerRoot, EVIDENCE_REL, kind);
  const dest = path.join(ROOT, FIXTURE_ROOT_REL, kind);
  fs.mkdirSync(dest, { recursive: true });
  // Drop prior evidence first (README.md persists) so a re-record never
  // leaves stale transcript copies or snapshot files behind.
  for (const entry of fs.readdirSync(dest)) {
    if (entry === 'README.md') continue;
    fs.rmSync(path.join(dest, entry), { recursive: true, force: true });
  }
  for (const entry of fs.readdirSync(src)) {
    if (entry === 'README.md') continue;
    const from = path.join(src, entry);
    const to = path.join(dest, entry);
    if (fs.statSync(from).isDirectory()) {
      fs.cpSync(from, to, { recursive: true });
    } else {
      fs.copyFileSync(from, to);
    }
  }
  return dest;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  let kindFilter: string | null = null;
  let dryRun = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dry-run') {
      dryRun = true;
      continue;
    }
    if (args[i] === '--kind' && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) {
      kindFilter = args[++i];
      continue;
    }
    process.stderr.write('[run-unit-outcome-proof] unknown arg(s): ' + args[i] + '\n' + USAGE + '\n');
    process.exit(2);
  }
  const selected = KINDS.filter((k) => kindFilter === null || k.kind === kindFilter);
  if (selected.length === 0) {
    process.stderr.write('[run-unit-outcome-proof] unknown --kind ' + String(kindFilter) + ' (expected one of ' + KIND_ORDER.join(', ') + ')\n');
    process.exit(2);
  }

  // Scrub launcher-affecting vars so every spawned child inherits a clean env
  // (same as run-extract-worker-reads-proof); repo-root pinning for the
  // in-process evaluator happens after the consumer exists.
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;

  const date = new Date().toISOString().slice(0, 10);

  if (dryRun) {
    for (const spec of selected) {
      const seed = spec.seed(null);
      const built = buildHandoff(spec, seed);
      const arg = handoffRel(spec.kind);
      process.stdout.write('=== ' + spec.kind + ' ===\n');
      process.stdout.write('handoff ' + arg + ':\n' + JSON.stringify(built.handoff, null, 2) + '\n');
      process.stdout.write('argv: ' + buildArgv(launchFor(spec, arg)).join(' ') + '\n');
    }
    return;
  }

  const consumer = await createAcceptanceConsumer();
  try {
    // Pin the repo root to the consumer before any evaluateAttempt/log-facts
    // read so resolveRepoPathField and subroutine lookups resolve inside it.
    process.env.CLAUDE_PROJECT_DIR = consumer.root;
    resetRepoRootCache();

    const results: { kind: string; failures: string[]; evidenceDir: string; fixtureDir: string }[] = [];
    for (const spec of selected) {
      const seed = spec.seed(consumer.root);
      const result = await runKind(consumer.root, consumer.revision, spec, seed, date);
      results.push({ kind: spec.kind, ...result });
      process.stdout.write(
        '[run-unit-outcome-proof] ' + spec.kind + ': '
        + (result.failures.length === 0 ? 'PASS' : 'FAIL ' + result.failures.join('; '))
        + ' evidence ' + result.evidenceDir + ' fixtures ' + result.fixtureDir + '\n',
      );
    }

    const failed = results.filter((r) => r.failures.length > 0);
    if (failed.length > 0) {
      process.stderr.write('[run-unit-outcome-proof] FAILED kinds: ' + failed.map((f) => f.kind).join(', ') + '\n');
      process.exitCode = 1;
      return;
    }
    process.stdout.write('[run-unit-outcome-proof] all kinds passed\n');
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write('[run-unit-outcome-proof] FAILED: ' + ((error as Error).stack ?? String(error)) + '\n');
    process.exit(1);
  });
}
