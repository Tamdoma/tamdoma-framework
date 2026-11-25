/**
 * page-data-annotations-dispatch Test (page-data-build-entry leaf, B F5)
 *
 * Dispatch-level proof for the site_annotations batch repair boundary:
 * the gate handoff of a failing `site-client-review` round binds the repair
 * subroutine's producer inputs (writer census, composition maps, component
 * library, project root). batch-lane.ts repair must copy them onto the
 * emitted unit so the worker can assemble the derive inputs the subroutine
 * contract requires. Today nothing copies them: the unit reaches the worker
 * with only envelope-authored keys, and a worker following the contract
 * cannot derive — the end-to-end loop the leaf design Q4 requires
 * (annotation → applied manifest + rewritten derived files + deploy list +
 * closure-verifiable evidence) never executes.
 *
 * Proven end to end against the real machines:
 * 1. EMIT — the real batch-lane.ts repair emits the handoff from a
 *    production-shaped site_annotations envelope; the unit must carry the
 *    gate-bound inputs. (RED: the keys are absent.)
 * 2. AUTHORITY — buildDeclaredOutputAuthority over the emitted handoff
 *    covers the worker contract's write set: the writer page, the project
 *    tree, the site-review round state.
 * 3. EXECUTE — the worker flow the contract prescribes (bounded writer edit,
 *    one build-entry run with the assembled inputs) rewrites the derived
 *    files; the applied-annotations round and deploy file list validate
 *    against the real closure-proof and schema machinery, including
 *    repo-relative source provenance.
 * 4. BLUEPRINT — local-business-website.md binds the producer inputs on
 *    site-client-review exactly as development-build-verify already does.
 *    (RED: only writer/composition inputs are bound.)
 */

import { afterAll, expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import sharp from 'sharp';
import { annotationFingerprint } from '../../../shared/annotation-fingerprint';
import { createScratchRepo } from './harness/scratch-repo';
import {
  buildAuditClosureProofIndex,
  locateEvidencePaths,
  observeFile,
  parseAppliedAnnotationsManifest,
  verifyEditEvidence,
  type EvidenceRoot,
  type ObservedFile,
} from '../../../integrations/lens/closure-proof';

const LANE_ROOT: string = process.cwd();
const scratch = createScratchRepo('annotations-dispatch-');
const SCRATCH: string = scratch.root;

// Spawned lanes must resolve .spec inside the scratch: the test-run preload
// points TAMDOMA_TEST_SPEC_ROOT at its own sandbox, which the subprocess
// would inherit and bind gate receipts against. Mirrors
// repair-skill-admission.test.ts's redirect.
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const restoreSpecRoot = setTestSpecRoot(path.join(SCRATCH, '.spec'));
resetWorkspaceCache();

afterAll(() => {
  scratch.cleanup();
  restoreSpecRoot();
});

const BUILD_ENTRY: string = path.join(LANE_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'build-entry.ts');
const PUBLISHER: string = path.join(LANE_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'site-media-publisher.ts');
const BATCH_LANE: string = path.join(LANE_ROOT, '.claude', 'skills', '_shared', 'scripts', 'batch-lane.ts');
const REPO_NODE_MODULES: string = path.join(LANE_ROOT, 'node_modules');

const sha256 = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');

interface RunResult { code: number; stdout: string; stderr: string }
const run = (args: string[], cwd: string): RunResult => {
  const proc: SpawnSyncReturns<string> = spawnSync('bun', args, { cwd, encoding: 'utf8', timeout: 280000 });
  return { code: proc.status ?? 1, stdout: proc.stdout ?? '', stderr: proc.stderr ?? '' };
};

const writeFile = (root: string, rel: string, content: string | Buffer): void => {
  const abs: string = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeJson = (root: string, rel: string, data: unknown): void => {
  writeFile(root, rel, JSON.stringify(data, null, 2) + '\n');
};

// Leading-slash repo-root-anchored path, the production handoff form.
const anchored = (rel: string): string => '/' + rel.replace(/^\/+/, '');
const resolveAnchored = (anchoredPath: string): string => path.join(SCRATCH, anchoredPath.replace(/^\/+/, ''));

const SOURCE_PHOTOS = '.spec/shared/business/media/photos';
const MANAGED_PHOTOS = '.spec/shared/business/media/web/photos';
const PHOTO_MAP = '.spec/shared/business/media/web/photo-map.json';

// The one annotation the round applies, shaped as the Lens snapshot carries
// it (targetType is part of the fingerprinted identity) and shared between
// the fixture snapshot and the round's recorded fingerprint.
const SNAPSHOT_ANNOTATION = {
  id: 'ann-hero-copy',
  status: 'open',
  comment: 'Sharpen the hero promise.',
  targetType: 'element',
  target: { page: '/services/plumbing' },
} as const;

// Workspace deliverables layout the blueprint binds.
const PROJECT_REL = '.spec/workspaces/website/deliverables/development/ann-proj';
const WRITER_REL = '.spec/workspaces/website/deliverables/writing/pages/ann-proj';
const COMPOSITIONS_REL = '.spec/workspaces/website/deliverables/design/compositions/ann-proj';
const COMPONENT_LIBRARY_REL = '.spec/workspaces/website/deliverables/design/components/ann-proj';

const META_MAPPING_REL = '.spec/workspaces/website/deliverables/testing/seo-planning/ann-proj/meta-mapping.md';
const PAGE_PLAN_REL = '.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml';
const PLAN_H1 = 'Same-Day Drain Clearing, Guaranteed in Harrison';

const OLD_COPY = 'Drain lines cleared the old way.';
const NEW_COPY = 'Drain lines cleared the same day, guaranteed.';

interface Member { unitId: string; heading: string; route: string }
const MEMBER: Member = { unitId: 'plumbing', heading: 'Plumbing Services', route: '/services/plumbing' };
const DERIVED_REL = `src/data/service/${MEMBER.unitId}.json`;

const writerPage = (content: string): string => [
  '---',
  'page_type: service',
  `slug: ${MEMBER.unitId}`,
  `route: ${MEMBER.route}`,
  '---',
  '',
  '<!-- section: hero -->',
  `# ${MEMBER.heading}`,
  '',
  content,
  '',
  '<!-- section: related -->',
  '## Nearby Towns',
  '',
  'We also serve our neighbors.',
  '',
  '<!-- METADATA -->',
  '',
  '## Handoff Notes',
  '',
  '- Completed: all sections',
  '',
].join('\n');

async function seedWorkspaceFixture(): Promise<void> {
  // Media pool: one real raster with its managed derivative recorded exactly
  // as photo-intake leaves it (shape copied from page-data-build-entry.test.ts).
  const heroBytes: Buffer = await sharp({ create: { width: 800, height: 500, channels: 3, background: { r: 140, g: 40, b: 40 } } }).webp().toBuffer();
  writeFile(SCRATCH, `${SOURCE_PHOTOS}/hero.jpg`, 'source-of-hero.jpg');
  writeFile(SCRATCH, `${MANAGED_PHOTOS}/hero-aaaa1111.webp`, heroBytes);
  writeJson(SCRATCH, PHOTO_MAP, {
    revision: 'poolrev01',
    recipe_version: '1',
    entries: [{
      source_path: `${SOURCE_PHOTOS}/hero.jpg`,
      source_hash: sha256('source-of-hero.jpg'),
      output_path: `${MANAGED_PHOTOS}/hero-aaaa1111.webp`,
      output_hash: sha256(heroBytes),
      width: 10,
      height: 10,
      bytes: heroBytes.length,
      kind: 'photo',
    }],
    excluded: [],
  });
  writeJson(SCRATCH, '.spec/shared/business/media/video-uses.json', { uses: [] });

  // Writer census: one service member plus a secondary unit.
  const secondaryUnit = 'privacy-notice';
  writeFile(SCRATCH, `${WRITER_REL}/manifest.yaml`, yaml.dump({
    skill: 'write-content',
    units: [
      { unit_id: MEMBER.unitId, unit_type: 'service-page', path: `${MEMBER.unitId}.md`, route: MEMBER.route, status: 'complete' },
      { unit_id: secondaryUnit, unit_type: 'secondary-page', path: `${secondaryUnit}.md`, route: '/privacy-notice', status: 'complete' },
    ],
  }));
  writeFile(SCRATCH, `${WRITER_REL}/${MEMBER.unitId}.md`, writerPage(OLD_COPY));
  writeFile(SCRATCH, `${WRITER_REL}/${secondaryUnit}.md`, [
    '---',
    'page_type: secondary',
    'slug: privacy-notice',
    'route: /privacy-notice',
    '---',
    '',
    '# Privacy Notice',
    '',
    'We collect nothing.',
    '',
  ].join('\n'));
  writeFile(SCRATCH, `${COMPOSITIONS_REL}/_secondary-units.txt`, `${secondaryUnit}\n`);
  writeFile(SCRATCH, PAGE_PLAN_REL, yaml.dump({
    routes: [
      { route: MEMBER.route, name: MEMBER.heading, page_role: 'geo_service', office: 'harrison', area: 'Harrison' },
      { route: '/locations/harrison/', name: 'Harrison', page_role: 'geo_area', office: 'harrison', area: 'Harrison' },
      { route: '/locations/rye/', name: 'Rye', page_role: 'geo_area', office: 'harrison', area: 'Rye' },
    ],
  }));

  writeJson(SCRATCH, `${COMPOSITIONS_REL}/templates/service.json`, {
    $schema: 'template-composition-v1',
    templateType: 'service',
    pages: [MEMBER.unitId],
    contentArea: {
      sections: [
        {
          order: 1,
          component: 'comp-hero-service',
          shape: 'hero',
          variant: 'image',
          content_mapping: 'hero',
          binding: {
            consumer_id: 'hero',
            sources: ['hero'],
            component: 'comp-hero-service',
            props: { heading: { ref: 'hero' }, content: { ref: 'hero' } },
            shown: ['heading', 'content'],
          },
          images: [
            {
              slot: 'image',
              by_page: {
                [MEMBER.unitId]: { media_path: `${SOURCE_PHOTOS}/hero.jpg`, alt: 'Service hero photograph' },
              },
            },
          ],
        },
        {
          order: 2,
          component: 'comp-section-links',
          shape: 'related-links',
          content_mapping: 'related',
          binding: {
            consumer_id: 'related',
            sources: ['related'],
            component: 'comp-section-links',
            props: { heading: { ref: 'related' }, items: { projection: 'office-towns' } },
            shown: ['heading', 'items'],
          },
        },
      ],
    },
  });
  writeJson(SCRATCH, `${COMPOSITIONS_REL}/assignment-manifest.json`, {
    revision: 'rev-1',
    pool_revision: 'poolrev01',
    slots: [{
      page: MEMBER.unitId,
      section: 'hero',
      slot: 'image',
      assigned: {
        source_identity: `${SOURCE_PHOTOS}/hero.jpg`,
        derivative_hash: sha256(heroBytes),
        pool_revision: 'poolrev01',
      },
    }],
  });

  // Astro project: the service family's rest route reads derived JSON.
  writeFile(SCRATCH, `${PROJECT_REL}/astro.config.mjs`, "import { defineConfig } from 'astro/config';\nexport default defineConfig({ trailingSlash: 'never', build: { format: 'file' } });\n");
  writeJson(SCRATCH, `${PROJECT_REL}/package.json`, {
    name: 'annotations-dispatch-fixture',
    private: true,
    scripts: { build: 'node node_modules/astro/bin/astro.mjs build' },
  });
  fs.mkdirSync(path.join(SCRATCH, PROJECT_REL, 'src', 'pages'), { recursive: true });
  fs.symlinkSync(REPO_NODE_MODULES, path.join(SCRATCH, PROJECT_REL, 'node_modules'));
  writeFile(SCRATCH, `${PROJECT_REL}/src/pages/[...service].astro`, [
    '---',
    'export function getStaticPaths() {',
    '  const files = import.meta.glob("../data/service/*.json", { eager: true });',
    '  return Object.values(files).map((mod) => {',
    '    const data = mod.default ?? mod;',
    '    return { params: { service: data.route.replace(/^\\/+|\\/+$/g, "") }, props: { data } };',
    '  });',
    '}',
    'const { data } = Astro.props;',
    'const hero = data.sections.hero;',
    '---',
    '<html><body>',
    '<h1>{hero.heading}</h1>',
    '<p>{hero.content}</p>',
    '{hero.image && <img src={hero.image.src} alt={hero.image.alt} />}',
    '{data.sections.related.items.map(({ title, href }) => <a href={href}>{title}</a>)}',
    '</body></html>',
    '',
  ].join('\n'));
  writeFile(SCRATCH, `${PROJECT_REL}/src/pages/index.astro`, '<html><body><h1>home</h1></body></html>\n');

  // The SEO plan the site's build binds: hero H1 differs from the writer
  // `#` text so a build missing the mapping cannot fake the assertions, and
  // every derived route carries a row because the write-content census halts
  // without one (leaf h1-from-seo-plan).
  writeFile(SCRATCH, META_MAPPING_REL, [
    '## Quick Reference',
    '',
    '| Page URL | Title Tag | Meta Description | H1 |',
    '| --- | --- | --- | --- |',
    `| ${MEMBER.route} | Plumbing Services | Same-day drain clearing in Harrison | ${PLAN_H1} |`,
    '| /privacy-notice | Privacy Notice | We collect nothing | Privacy Notice |',
    '',
  ].join('\n'));

  writeJson(SCRATCH, `${COMPONENT_LIBRARY_REL}/_component-map.json`, {
    $schema: 'component-map-v1',
    components: {
      'comp-hero-service': { status: 'matched', astroComponent: 'HeroService.astro', source: 'variant', category: 'content' },
      'comp-section-links': { status: 'matched', astroComponent: 'SectionLinks.astro', source: 'variant', category: 'content' },
    },
  });

  // Committed media map at the default destination, generated with the real
  // map command so publish's staleness recompute matches byte-for-byte.
  fs.mkdirSync(path.join(SCRATCH, PROJECT_REL, 'public'), { recursive: true });
  const mapRun: RunResult = run([
    PUBLISHER, 'map',
    '--project-path', path.join(SCRATCH, PROJECT_REL),
    '--spec-root', SCRATCH,
    '--compositions', path.join(SCRATCH, COMPOSITIONS_REL),
  ], LANE_ROOT);
  if (mapRun.code !== 0) throw new Error('fixture map command failed: ' + mapRun.stderr + mapRun.stdout);

  // Review round state: the Lens snapshot connectors/pull copied verbatim.
  writeJson(SCRATCH, `${PROJECT_REL}/site-review/round-001/annotations.json`, {
    annotations: [SNAPSHOT_ANNOTATION],
  });
}

// ---------------------------------------------------------------------------
// Batch-lane repair emission harness (mirrors repair-skill-admission.test.ts)
// ---------------------------------------------------------------------------

const OBJECTIVE_REL = '.temp/annotations-dispatch-test/objective.txt';

function writeGateFixture(gateId: string): { handoffRel: string; logDirRel: string } {
  const logDirRel = '.spec/testing/logs/gate';
  writeFile(SCRATCH, `${logDirRel}/2026-10-21-gate-run.md`, [
    '---',
    'skill: dev-lens-connector',
    'status: success',
    '---',
    '',
    '# gate run',
    '',
    '## Summary',
    '',
    'All units checked.',
    '',
    'Coverage: complete',
    '',
  ].join('\n'));
  writeFile(SCRATCH, `.temp/annotations-dispatch-test/${gateId}-handoff.json`, JSON.stringify({
    id: gateId,
    phase: 'site-client-review',
    inputs: {
      writer_content_path: anchored(WRITER_REL),
      composition_maps_path: anchored(COMPOSITIONS_REL),
      component_library_path: anchored(COMPONENT_LIBRARY_REL),
      meta_mapping_path: anchored(META_MAPPING_REL),
      page_plan_path: anchored(PAGE_PLAN_REL),
      deliverable_dir: anchored(PROJECT_REL),
    },
    outputs: { log_path: `/${logDirRel}/2026-10-21-gate-run.md` },
  }, null, 2) + '\n');
  return { handoffRel: `.temp/annotations-dispatch-test/${gateId}-handoff.json`, logDirRel };
}

function runBatchLaneRepair(
  gateId: string,
  repairsYaml: string,
  opts: { prefix: string; gateHandoffRel: string; logDirRel: string }
): { handoffAbs: string } {
  const receiptDirRel = `${opts.logDirRel}/${gateId}`;
  writeFile(SCRATCH, `${receiptDirRel}/repairs-${opts.prefix}.yaml`, repairsYaml);
  const handoffDirRel = `.temp/annotations-dispatch-test/${opts.prefix}-handoffs`;
  const result = spawnSync('bun', [
    BATCH_LANE, 'repair',
    `${receiptDirRel}/repairs-${opts.prefix}.yaml`,
    handoffDirRel,
    opts.prefix, '1',
    OBJECTIVE_REL,
    `.spec/testing/logs/dev-assemble-batch`,
    'site-client-review',
    'dev-assemble-batch',
    opts.gateHandoffRel,
  ], { cwd: SCRATCH, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: SCRATCH }, timeout: 60000 });
  const emitted = fs.existsSync(path.join(SCRATCH, handoffDirRel))
    ? fs.readdirSync(path.join(SCRATCH, handoffDirRel)).filter((f) => f.endsWith('.json')).sort()
    : [];
  if (result.status !== 0 || emitted.length !== 1) {
    throw new Error(`batch-lane repair failed (${result.status}) emitted=${emitted.join(',')}: ${result.stderr}`);
  }
  return { handoffAbs: path.join(SCRATCH, handoffDirRel, emitted[0]) };
}

// ---------------------------------------------------------------------------
// The dispatch-level proof
// ---------------------------------------------------------------------------

test.serial('the site_annotations repair unit carries the inputs and executes the derived-file round end to end (B F5)', async () => {
  await seedWorkspaceFixture();

  // -- EMIT ---------------------------------------------------------------
  // Lane identity batch-lane repair judges against: the workspace state
  // machine state it reads for phase-admission context.
  writeFile(SCRATCH, '.spec/orchestrator/state.md', '---\nworkspace: website\n---\n');
  writeFile(SCRATCH, '.spec/workspaces/website/orchestrator/state.md', [
    '---',
    'mode: blueprint',
    'blueprint: website/local-business-website',
    'workflow_state: ready',
    'phase: site-client-review',
    'current_phase_index: 0',
    `phase_entered_at: ${Date.now()}`,
    'blueprint_bindings: {}',
    'selected_extension_ids: []',
    '---',
    '# state',
  ].join('\n'));
  writeFile(SCRATCH, OBJECTIVE_REL, 'Apply the client review annotations to the built site.\n');

  const gateId = 'gate-site-review-001';
  const { handoffRel, logDirRel } = writeGateFixture(gateId);
  // The envelope shape the review loop authors. output_dir is the
  // workspace deliverables root in repo-anchored form — the round writes
  // under two sibling roots (the writer pages directory and the project),
  // so the deliverables root is the only write root that covers both, and
  // unit paths join beneath it. path names the artifact the round produces
  // (the applied-annotations manifest, so unit-outcomes hashing sees a
  // file), project_path and annotations_path carry the unit inputs in the
  // same output_dir-relative form as path, and items bound the round to
  // the annotation ids being applied.
  const envelope = [
    'blueprint: website/local-business-website',
    'output_dir: /.spec/workspaces/website/deliverables',
    'units_per_batch: 8',
    `gate_handoff_id: ${gateId}`,
    'repairs:',
    '  - unit_id: ann-proj',
    '    unit_type: site',
    '    path: development/ann-proj/site-review/_applied-annotations.json',
    '    project_path: development/ann-proj',
    '    annotations_path: development/ann-proj/site-review/round-001/annotations.json',
    '    kind: site_annotations',
    '    items:',
    '      - ann-hero-copy',
  ].join('\n') + '\n';
  const { handoffAbs } = runBatchLaneRepair(gateId, envelope, {
    prefix: 'site-annotations',
    gateHandoffRel: handoffRel,
    logDirRel,
  });
  const handoff = JSON.parse(fs.readFileSync(handoffAbs, 'utf8'));
  expect(handoff.skill).toBe('dev-assemble-batch');
  expect(handoff.work.items).toHaveLength(1);
  const item = handoff.work.items[0];

  // The unit must carry the repair inputs the gate handoff binds, so the
  // worker can assemble the derive inputs the subroutine contract requires.
  // RED before the repair: batch-lane.ts copies nothing from the gate handoff.
  expect(item.writer_content_path).toBe(anchored(WRITER_REL));
  expect(item.composition_maps_path).toBe(anchored(COMPOSITIONS_REL));
  expect(item.component_library_path).toBe(anchored(COMPONENT_LIBRARY_REL));
  // The SEO plan must reach the repair unit: on a write-content census the
  // rebuild halts META_MAPPING_REQUIRED without it (leaf h1-from-seo-plan B F1).
  expect(item.meta_mapping_path).toBe(anchored(META_MAPPING_REL));
  expect(item.page_plan_path).toBe(anchored(PAGE_PLAN_REL));
  // The repair payload itself passes through untouched: kind plus the
  // envelope-authored findings.
  expect(item.repair?.kind).toBe('site_annotations');
  expect(item.repair?.items).toEqual(['ann-hero-copy']);
  // The unit artifact path must land inside the batch output root so the
  // write admission window covers it — output_dir joined with the envelope
  // path, the satellite lane's relative-output_path defect (B F4) not
  // recurring here.
  expect(item.output_path).toBe('/.spec/workspaces/website/deliverables/development/ann-proj/site-review/_applied-annotations.json');
  expect(handoff.outputs.deliverable_dir).toBe('/.spec/workspaces/website/deliverables/');
  // The envelope-authored unit inputs pass through verbatim.
  expect(item.project_path).toBe('development/ann-proj');
  expect(item.annotations_path).toBe('development/ann-proj/site-review/round-001/annotations.json');

  // -- AUTHORITY ----------------------------------------------------------
  // The write hook normalizes every side to the repo-relative no-leading-
  // slash form before comparing (normalizeRepoRelative), so coverage is a
  // plain prefix test against the window's directory root. The writer page
  // sits outside the project tree: with output_dir at the deliverables
  // root every write the contract prescribes is covered.
  const deliverablesRoot: string = path.join(SCRATCH, '.spec', 'workspaces', 'website', 'deliverables');
  const windowRoot: string = handoff.outputs.deliverable_dir.replace(/^\/+/, '').replace(/\/+$/, '');
  const insideWindow = (repoAnchored: string): boolean => {
    const normalized: string = repoAnchored.replace(/^\/+/, '');
    return normalized === windowRoot || normalized.startsWith(windowRoot + '/');
  };
  expect(insideWindow(item.output_path)).toBe(true);
  for (const target of [
    anchored(`${WRITER_REL}/${MEMBER.unitId}.md`),
    anchored(PROJECT_REL),
    anchored(`${PROJECT_REL}/site-review/_applied-annotations.json`),
    anchored(`${PROJECT_REL}/${DERIVED_REL}`),
  ]) {
    expect(insideWindow(target)).toBe(true);
  }

  // -- EXECUTE: the worker flow the subroutine contract prescribes ---------
  // Paths resolve as the worker resolves them: repo-anchored inputs strip
  // to the repo root, and the output_dir-relative unit paths root at the
  // batch output directory the handoff inputs carry.
  const resolveInput = (value: string): string => path.join(SCRATCH, value.replace(/^\/+/, ''));
  const writerAbs: string = resolveInput(item.writer_content_path);
  const compositionsAbs: string = resolveInput(item.composition_maps_path);
  const componentLibraryAbs: string = resolveInput(item.component_library_path);
  const outputDirAbs: string = resolveInput(handoff.inputs.output_path);
  const projectAbs: string = path.join(outputDirAbs, item.project_path);
  expect(fs.readFileSync(path.join(outputDirAbs, item.annotations_path), 'utf8')).toContain('ann-hero-copy');

  // 1. The bounded edit: replace the hero copy in the writer page.
  const writerPageAbs: string = path.join(writerAbs, `${MEMBER.unitId}.md`);
  fs.writeFileSync(writerPageAbs, writerPage(NEW_COPY));

  // 2. One build-entry run with the assembled inputs — the exact composition
  //    the contract documents, including the derive flags the batch unit's
  //    inputs make possible.
  const entryRun: RunResult = run([
    BUILD_ENTRY,
    '--project', projectAbs,
    '--spec-root', SCRATCH,
    '--writer-content', writerAbs,
    '--compositions', compositionsAbs,
    '--component-map', path.join(componentLibraryAbs, '_component-map.json'),
    '--meta-mapping', resolveInput(item.meta_mapping_path),
    '--page-plan', resolveInput(item.page_plan_path),
  ], LANE_ROOT);
  expect(entryRun.stderr + entryRun.stdout).not.toContain('DERIVE_FAILED');
  expect(entryRun.code).toBe(0);

  // 3. The derived file carries the new copy; the built page renders it.
  const derivedAbs: string = path.join(projectAbs, DERIVED_REL);
  const derived = JSON.parse(fs.readFileSync(derivedAbs, 'utf8'));
  expect(derived.sections.hero.content).toBe(NEW_COPY);
  expect(derived.sections.hero.heading).toBe(PLAN_H1);
  expect(derived.sections.hero.heading).not.toBe(MEMBER.heading);
  expect(derived.sections.related.items).toEqual([{ title: 'Rye', href: '/locations/rye/' }]);
  const builtHtml: string = fs.readFileSync(path.join(projectAbs, 'dist', 'services', 'plumbing.html'), 'utf8');
  expect(builtHtml).toContain(NEW_COPY);
  expect(builtHtml).not.toContain(OLD_COPY);
  expect(builtHtml).toContain('<a href="/locations/rye/">Rye</a>');

  // 4. The applied-annotations round the contract requires, in the durable
  //    applied-annotations-v1 shape the closure parser enforces: schema id,
  //    round-scoped base_file/page_scope/touched_files, the recomputed
  //    annotation fingerprint, and source provenance in the validator's
  //    repo-relative no-leading-slash form. Every edit_evidence path is a
  //    member of touched_files; source files never are.
  const manifestRel = `${PROJECT_REL}/site-review/_applied-annotations.json`;
  const round = {
    $schema: 'applied-annotations-v1',
    rounds: [{
      round: 1,
      base_file: DERIVED_REL,
      page_scope: MEMBER.route,
      snapshot_pulled_at: new Date().toISOString(),
      touched_files: [DERIVED_REL],
      entries: [{
        id: SNAPSHOT_ANNOTATION.id,
        fingerprint: annotationFingerprint({
          comment: SNAPSHOT_ANNOTATION.comment,
          targetType: SNAPSHOT_ANNOTATION.targetType,
          target: { ...SNAPSHOT_ANNOTATION.target },
        }),
        disposition: 'applied_content',
        applied_text: NEW_COPY,
        edit_evidence: {
          paths: [DERIVED_REL],
          source_files: [`${WRITER_REL}/${MEMBER.unitId}.md`],
          present: [NEW_COPY],
          absent: [OLD_COPY],
        },
      }],
    }],
  };
  writeJson(SCRATCH, manifestRel, round);

  // 5. The deploy file list the handoff outputs carry: project-relative
  //    rewritten artifacts only, never source paths — the exact fields
  //    validateEditEvidenceDeployList cross-checks.
  const outputs = {
    affected_files: [DERIVED_REL],
    applied_annotations_path: 'site-review/_applied-annotations.json',
    edit_evidence: round.rounds[0].entries.map((entry) => ({
      annotation_id: entry.id,
      ...entry.edit_evidence,
    })),
  };
  for (const evidence of outputs.edit_evidence) {
    for (const evidencePath of evidence.paths) {
      expect(outputs.affected_files).toContain(evidencePath);
    }
    for (const sourceFile of evidence.source_files) {
      expect(outputs.affected_files).not.toContain(sourceFile);
    }
  }

  // 6. Closure verification against the real machinery: the manifest parses,
  //    the evidence locates across roots, and the literals verify against the
  //    files the round names — the writer page under the repo (source) root,
  //    the derived artifact under the project (deliverable) root.
  const manifestAbs: string = path.join(SCRATCH, manifestRel);
  const manifest = parseAppliedAnnotationsManifest(fs.readFileSync(manifestAbs, 'utf8'), manifestAbs);
  const proofIndex = buildAuditClosureProofIndex(manifest, manifestAbs);
  const proof = proofIndex.get('ann-hero-copy');
  expect(proof?.editEvidence).toBeDefined();
  const located = locateEvidencePaths('applied_content', proof!.editEvidence!, false);
  expect(located.some((l) => l.root === 'source')).toBe(true);
  const observed = new Map<EvidenceRoot, Map<string, ObservedFile>>();
  for (const location of located) {
    const abs: string = location.root === 'source'
      ? path.join(SCRATCH, location.path.replace(/^\/+/, ''))
      : path.join(projectAbs, location.path);
    if (!observed.has(location.root)) observed.set(location.root, new Map());
    observed.get(location.root)!.set(location.path, observeFile(fs.readFileSync(abs, 'utf8')));
  }
  const verdict = verifyEditEvidence(proof!.editEvidence!, located, observed);
  expect(verdict).toEqual({ ok: true });
}, 300000);

test('local-business-website binds the producer inputs on site-client-review (B F5)', () => {
  const blueprint: string = fs.readFileSync(
    path.join(LANE_ROOT, '.claude', 'workspaces', 'website', 'blueprints', 'local-business-website.md'), 'utf8');
  const phaseIndex: number = blueprint.indexOf('site-client-review');
  expect(phaseIndex).toBeGreaterThan(-1);
  const phaseBlock: string = blueprint.slice(phaseIndex, phaseIndex + 2500);
  for (const key of ['component_library_path', 'bundle_path', 'design_system_path', 'meta_mapping_path']) {
    expect(phaseBlock).toContain(key);
  }
  const config = yaml.load(blueprint.split('---', 3)[1]) as {
    phases: { name: string; inputs?: { page_plan_path?: string } }[];
  };
  const plan = config.phases.find(({ name }) => name === 'site-client-review')?.inputs?.page_plan_path;
  expect(plan?.replace('[workspace]', 'website')).toBe(anchored(PAGE_PLAN_REL));
});
