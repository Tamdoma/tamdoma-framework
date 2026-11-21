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
 * The rendered-review kind seeds from a committed case directory (see
 * lib/rendered-review-case.ts): --case <dir> selects it, defaulting to the
 * committed stub case, and the recorded run lands at
 * <kind>/<case-name>/recording/. A malformed case is refused with a named
 * error before the consumer is built or any session launches.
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
 *   bun .claude/workflow/scripts/run-unit-outcome-proof.ts [--kind <kind>] [--case <dir>] [--dry-run]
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
import { logBasename } from '../../hooks/infrastructure/skill-registry';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';
import { evaluateAttempt, type UnitOutcome } from '../../skills/_shared/scripts/unit-outcomes';
import {
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256 as weaverSha256,
} from '../../skills/write-satellite-content/scripts/content-weaver-contract';
import {
  gitBlobId,
  loadRenderedReviewCase,
  RENDERED_REVIEW_RUBRIC_REL,
  seedRenderedReviewCase,
  RenderedReviewCaseError,
  type RenderedReviewCase,
} from './lib/rendered-review-case';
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

export interface KindSeed {
  // Repo-relative paths (dirs or files) whose post-run contents make up the
  // seeded-file manifest: seeded inputs, worker outputs, the recorded log,
  // and the manifest-dir unit-outcomes store.
  snapshotRoots: string[];
  manifestRel: string;
  assignmentsRel: string;
  outdirRel: string;
  unit: JsonRecord;
}

export interface KindSpec {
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
// The extraction lane's contract location: manifest.yaml beside
// _content-batch-assignments.yaml under context/development, with output_dir
// on the manifest naming the project dir.
const EXTRACT_CTX_REL = '.spec/workspaces/proof/context/development/proof';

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
  const manifestRel = EXTRACT_CTX_REL + '/manifest.yaml';
  const assignmentsRel = EXTRACT_CTX_REL + '/_content-batch-assignments.yaml';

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

    // The extraction manifest lives beside the assignments file in the
    // context dir and carries output_dir naming the project; unit paths are
    // project-relative, spec/context paths stay repo-rooted.
    writeText(path.join(consumer, manifestRel), [
      'blueprint: website/local-business-website',
      'skill: dev-build-astro',
      'status: in_progress',
      'output_dir: /' + EXTRACT_BASE,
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
    snapshotRoots: [EXTRACT_BASE, EXTRACT_CTX_REL, '.spec/development/logs', '.spec/orchestrator/state.md'],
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
// site-review.json already exists (review_only), against its peer capture
// sets. The seed comes from a committed case directory: --case <dir> selects
// it and the default is the committed stub case. lib/rendered-review-case.ts
// loads, validates and seeds it, recomputing every hash binding from the case
// bytes; seed() runs the load on every call so a malformed case is refused
// before any launch, in dry-run and live paths alike.
// ---------------------------------------------------------------------------

const STUB_CASE_DIR = path.join(ROOT, FIXTURE_ROOT_REL, 'rendered-review', 'stub', 'case');

// --case <dir> resolves at arg-parse; the committed stub case is the default.
let caseDirResolved: string = STUB_CASE_DIR;

const renderedCaseSeed = (consumer: string | null): { seed: KindSeed; kase: RenderedReviewCase } => {
  const kase = loadRenderedReviewCase(caseDirResolved);
  const netRel = 'seo/satellite-network/' + kase.network_id;
  const reviewDirRel = netRel + '/08-review';
  const manifestRel = reviewDirRel + '/review-manifest.yaml';
  const assignmentsRel = reviewDirRel + '/_batch-assignments.yaml';
  const hasPrior = fs.existsSync(path.join(kase.dir, 'sites', kase.reviewed, '08-review/prior-review.json'));
  const hasPhotos = fs.existsSync(path.join(kase.dir, 'sites', kase.reviewed, '06-images/photos.json'));

  if (consumer !== null) {
    seedRenderedReviewCase(consumer, kase);
  }

  const itemPath = '/' + netRel + '/' + kase.reviewed + '/08-review/site-review.json';
  return {
    kase,
    seed: {
      snapshotRoots: [
        netRel,
        '.spec/workspaces/seo/satellite-network/' + kase.network_id,
        '.spec/workspaces/seo/orchestrator/state.md',
        '.spec/orchestrator/state.md',
        '.spec/config.md',
        '.spec/testing/logs',
      ],
      manifestRel,
      assignmentsRel,
      outdirRel: '/' + netRel,
      unit: {
        unit_id: kase.reviewed,
        unit_type: 'site',
        path: itemPath,
        output_path: itemPath,
        spec_path: netRel + '/' + kase.reviewed + '/08-review/capture/manifest.json',
        carry_path: hasPhotos ? netRel + '/' + kase.reviewed + '/08-review/photo-carry.json' : null,
        ...(hasPrior ? { review_only: true } : {}),
      },
    },
  };
};

const seedRendered = (consumer: string | null): KindSeed => renderedCaseSeed(consumer).seed;

// ---------------------------------------------------------------------------
// Handoff + evidence plumbing
// ---------------------------------------------------------------------------

export const KINDS: KindSpec[] = [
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
    objective: 'Judge the assigned site against the injected rendered-satellite-review subroutine: P1 functional verdicts per captured page, then write site-review.json through the records module.\n',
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
  'usage: run-unit-outcome-proof.ts [--kind <kind>] [--case <dir>] [--dry-run]',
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
  '--case <dir> selects the rendered-review case directory (default: the',
  'committed stub case); it is valid only with --kind rendered-review.',
].join('\n');

export interface KindRunResult {
  failures: string[];
  evidenceDir: string;
}

interface KindRow extends KindRunResult {
  kind: string;
  fixtureDir: string;
}

// The fixture destination for one kind's recorded run: flat <kind>/ for the
// code-seeded kinds, <kind>/<case-name>/recording/ for rendered-review.
const fixtureRelFor = (spec: KindSpec): string =>
  spec.kind === 'rendered-review'
    ? FIXTURE_ROOT_REL + '/rendered-review/' + loadRenderedReviewCase(caseDirResolved).name + '/recording'
    : FIXTURE_ROOT_REL + '/' + spec.kind;

// One kind end to end inside the consumer: seed is already written; write the
// handoff, run the slot session, evaluate the log, snapshot the seeded tree.
// Failures are collected into the evidence and returned, never thrown past
// evidence write — a deviating run still lands inspectable bytes. The
// launcher parameter is the test seam for the rubric_blob write (the pin
// check calls runKind over a scratch consumer); copyEvidenceToFixtures stays
// in main so an exported call can never touch committed recordings.
export async function runKind(
  consumerRoot: string,
  revision: string,
  spec: KindSpec,
  seed: KindSeed,
  date: string,
  launcher: (launch: SkillLaunch) => Promise<SessionRecord> = launchSkillSession,
): Promise<KindRunResult> {
  const built = buildHandoff(spec, seed);
  const handoffArg = handoffRel(spec.kind);
  const evidenceDir = path.join(consumerRoot, EVIDENCE_REL, spec.kind);
  writeJson(path.join(consumerRoot, handoffArg), built.handoff);
  writeJson(path.join(evidenceDir, 'handoff.json'), built.handoff);

  const launch = launchFor(spec, handoffArg);
  // rubric-content-pin: the rendered-review evidence binds the rubric the
  // session is dispatched under by content id, computed from the consumer's
  // rubric bytes immediately before launch — the same bytes the seeded
  // session sees — so the pin resolves no commit and holds in depth-1 clones.
  const rubricBlob = spec.kind === 'rendered-review'
    ? gitBlobId(fs.readFileSync(path.join(consumerRoot, RENDERED_REVIEW_RUBRIC_REL)))
    : null;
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
      record = await launcher({ ...launch, consumer: consumerRoot });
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
    capture_command: 'bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind ' + spec.kind
      + (spec.kind === 'rendered-review' ? ' --case ' + caseDirResolved : ''),
    source_revision: revision,
    ...(rubricBlob !== null ? { rubric_blob: rubricBlob } : {}),
  };
  writeJson(path.join(evidenceDir, 'evidence.json'), evidence);

  return { failures, evidenceDir };
}

function copyEvidenceToFixtures(consumerRoot: string, kind: string, fixtureRel: string): string {
  const src = path.join(consumerRoot, EVIDENCE_REL, kind);
  const dest = path.join(ROOT, fixtureRel);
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
  let caseArg: string | null = null;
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
    if (args[i] === '--case' && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) {
      caseArg = args[++i];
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
  if (caseArg !== null) {
    if (kindFilter !== 'rendered-review') {
      process.stderr.write('[run-unit-outcome-proof] --case applies only with --kind rendered-review\n' + USAGE + '\n');
      process.exit(2);
    }
    caseDirResolved = path.resolve(caseArg);
  }

  // Case validation runs before the consumer is built or anything launches:
  // every selected spec's seed runs its load here, and a malformed
  // rendered-review case refuses with the named field.
  try {
    for (const spec of selected) spec.seed(null);
  } catch (error) {
    if (error instanceof RenderedReviewCaseError) {
      process.stderr.write('[run-unit-outcome-proof] case ' + JSON.stringify(caseDirResolved) + ' refused: ' + error.message + '\n');
      process.exit(1);
    }
    throw error;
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
    // Bind the repo root to the consumer before any evaluateAttempt/log-facts
    // read so resolveRepoPathField and subroutine lookups resolve inside it.
    // setRepoRootOverride, not env: the repo-paths guard throws when
    // CLAUDE_PROJECT_DIR and cwd name different checkouts, and this driver
    // always runs from its own checkout (the stub case's second recording
    // hit exactly that, phone-chrome-fit U4).
    resetRepoRootCache();
    setRepoRootOverride(consumer.root);

    const results: KindRow[] = [];
    for (const spec of selected) {
      const seed = spec.seed(consumer.root);
      const result = await runKind(consumer.root, consumer.revision, spec, seed, date);
      const row: KindRow = {
        kind: spec.kind,
        ...result,
        fixtureDir: copyEvidenceToFixtures(consumer.root, spec.kind, fixtureRelFor(spec)),
      };
      results.push(row);
      process.stdout.write(
        '[run-unit-outcome-proof] ' + spec.kind + ': '
        + (row.failures.length === 0 ? 'PASS' : 'FAIL ' + row.failures.join('; '))
        + ' evidence ' + row.evidenceDir + ' fixtures ' + row.fixtureDir + '\n',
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
