/**
 * writer-proof test (agent-content-extraction B/F6: locked real-writer proof).
 *
 * The leaf changed writer guidance, so the design requires one real writer
 * call plus its flow through extraction and checks. This test replays two
 * committed 'claude -p' recordings (write-batch, then dev-extract-batch
 * over the writer output), runs the real post-extraction check over the
 * recorded pair, and builds + covers a thin deterministic render of the
 * recorded entries with the pinned repo Astro.
 *
 * - writer output carries price tables, feature H3 rows, spec tables and
 *   captioned galleries under the new free-structure guidance
 * - extraction preserves them as structured items/rows/images entries
 * - check-extracted-entries.js passes with zero findings (dir mode)
 * - typed render coverage passes over the real build through dist_root
 * - pure replay: no network, no claude spawn, writes only under os.tmpdir
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';
import distDir from '../../skills/dev-build-astro/scripts/lib/dist-dir.js';
import { runCoverage } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core';

const { buildInventory } = candidateBinding as {
  buildInventory: (normalizedSources: { id: string; markdown: string }[]) => {
    sources: string[];
    units: Array<{ id: string; kind: string; source_ref: string }>;
    relations: Array<{ kind: string; from: string; to: string }>;
  };
};

const ROOT = path.resolve(import.meta.dir, '..', '..');
const PROOF = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'writer-proof');
const WREC = path.join(PROOF, 'recordings', 'writer');
const EREC = path.join(PROOF, 'recordings', 'extract');
const INPUTS = path.join(PROOF, 'inputs');
const RENDER_SCAFFOLD = path.join(PROOF, 'render', 'site');
const SPINE_FAMILY = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'composition-spine', 'family');
const REPO_NODE_MODULES = path.resolve(ROOT, '..', 'node_modules');
const ASTRO_MJS = path.join(REPO_NODE_MODULES, 'astro', 'bin', 'astro.mjs');
const PAGE_MAP_WRITER = path.join(ROOT, 'skills', 'dev-build-astro', 'kit', 'pattern-page-map-writer.cjs');

const UNITS = ['water-heater-repair', 'water-heater-plans'];
const WRITER_SECTIONS: Record<string, string[]> = {
  'water-heater-repair': ['hero', 'service-intro', 'process-steps', 'benefits', 'faq', 'gallery'],
  'water-heater-plans': ['hero', 'pricing-tiers', 'feature-matrix', 'faq', 'enterprise'],
};

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function loadSession(recDir: string): {
  argv: string[];
  cwd: string;
  dispatches: Array<{ skill: string; child_transcript_path: string }>;
} {
  return readJson(path.join(recDir, 'session.json'));
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: string; effort?: string };
  return { model: fm.model ?? '', effort: fm.effort ?? '' };
}

function writerInventory(slug: string): {
  sections: string[];
  kinds: Record<string, number>;
  relations: Record<string, number>;
} {
  const source = fs.readFileSync(path.join(WREC, 'output', slug + '.md'), 'utf8')
    .replace(/\r\n/g, '\n');
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').split('<!-- METADATA -->')[0];
  const sections: Array<{ id: string; markdown: string }> = [];
  let current: string | null = null;
  let buffer: string[] = [];
  for (const line of body.split('\n')) {
    const start = line.trim().match(/^<!-- section: ([a-z0-9-]+) -->$/);
    if (start) {
      if (current !== null) sections.push({ id: current, markdown: buffer.join('\n') });
      current = start[1] as string;
      buffer = [];
      continue;
    }
    if (/^<!-- \/section -->$/.test(line.trim())) {
      if (current !== null) sections.push({ id: current, markdown: buffer.join('\n') });
      current = null;
      buffer = [];
      continue;
    }
    if (current !== null) buffer.push(line);
  }
  if (current !== null) sections.push({ id: current, markdown: buffer.join('\n') });
  const inventory = buildInventory(sections);
  const kinds: Record<string, number> = {};
  for (const unit of inventory.units) kinds[unit.kind] = (kinds[unit.kind] ?? 0) + 1;
  const relations: Record<string, number> = {};
  for (const relation of inventory.relations) relations[relation.kind] = (relations[relation.kind] ?? 0) + 1;
  return { sections: sections.map((s) => s.id), kinds, relations };
}

describe('writer recording', () => {
  const session = loadSession(WREC);
  const handoff = readJson(path.join(WREC, 'handoff.json'));
  const entries = transcriptEntries(WREC);
  const pin = skillPin('write-batch');
  const meta = readJson(path.join(WREC, 'meta.json'));

  test('records exactly one write-batch dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('write-batch');
    expect(handoff.$schema).toBe('handoff-v1');
  });

  test('parent launch used the recorded model/effort with Skill allowlist', () => {
    expect(session.argv).toContain('claude-sonnet-5-5');
    expect(session.argv).toContain('medium');
    expect(session.argv).toContain('--allowedTools');
    expect(session.argv).toContain('Skill');
    expect(/consumer(-spine|-u4)?$/.test(session.cwd)).toBe(true);
  });

  test('child transcript matches the skill model/effort pin', () => {
    const tier = checkChildTier(
      session.dispatches[0] as never,
      { path: session.dispatches[0].child_transcript_path, entries },
      pin,
    );
    expect(tier.pass).toBe(true);
  });

  test('recording carries source, revision, date and capture command', () => {
    expect(meta.skill).toBe('write-batch');
    expect(typeof meta.captured_at).toBe('string');
    expect(meta.revision_hint).toMatch(/^[0-9a-f]{40}$/);
    expect(meta.launch.model).toBe('claude-sonnet-5-5');
    expect(meta.launch.skipPermissions).toBe(false);
    expect(meta.launch.prompt).toContain('write-batch');
  });

  test('worker log reports both units done', () => {
    const log = fs.readFileSync(path.join(WREC, 'output', 'log.md'), 'utf8');
    const fm = extractFrontmatter(log) as { units?: Array<{ unit_id?: string; result?: string }> };
    const units = fm.units ?? [];
    for (const slug of UNITS) {
      expect(units.some((u) => u.unit_id === slug && u.result === 'done')).toBe(true);
    }
  });
});

describe('writer output structures', () => {
  test('repair page carries price, spec, feature, gallery and link structures', () => {
    const inventory = writerInventory('water-heater-repair');
    expect(inventory.sections).toEqual(WRITER_SECTIONS['water-heater-repair']);
    expect(inventory.relations['price-of'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['table-row'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['image-ref'] ?? 0).toBe(2);
    expect(inventory.relations['caption-of'] ?? 0).toBe(2);
    expect(inventory.kinds['link'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['paragraph'] ?? 0).toBeGreaterThanOrEqual(10);
  });

  test('plans page carries tiers, matrix, lists and links', () => {
    const inventory = writerInventory('water-heater-plans');
    expect(inventory.sections).toEqual(WRITER_SECTIONS['water-heater-plans']);
    expect(inventory.kinds['table-row'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['list'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['link'] ?? 0).toBeGreaterThan(0);
    expect(inventory.kinds['paragraph'] ?? 0).toBeGreaterThanOrEqual(10);
  });

  test('deliverable contract holds: frontmatter, markers, metadata boundary', () => {
    for (const slug of UNITS) {
      const source = fs.readFileSync(path.join(WREC, 'output', slug + '.md'), 'utf8');
      expect(source.startsWith('---\n')).toBe(true);
      expect(source).toContain('<!-- METADATA -->');
      for (const section of WRITER_SECTIONS[slug]) {
        expect(source.includes(`<!-- section: ${section} -->`)).toBe(true);
      }
    }
  });
});

describe('extract recording', () => {
  const session = loadSession(EREC);
  const handoff = readJson(path.join(EREC, 'handoff.json'));
  const entries = transcriptEntries(EREC);
  const pin = skillPin('dev-extract-batch');
  const pageData = Object.fromEntries(UNITS.map((slug) => [slug, readJson(path.join(EREC, 'output', 'page-data', slug + '.json'))]));

  test('records exactly one dev-extract-batch dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('dev-extract-batch');
    expect(handoff.$schema).toBe('handoff-v1');
  });

  test('child transcript matches the skill model/effort pin', () => {
    const tier = checkChildTier(
      session.dispatches[0] as never,
      { path: session.dispatches[0].child_transcript_path, entries },
      pin,
    );
    expect(tier.pass).toBe(true);
  });

  test('entries use the CUSTOM envelope keyed by consumer ID', () => {
    for (const slug of UNITS) {
      const data = pageData[slug];
      expect(Object.keys(data.sections).sort()).toEqual([...WRITER_SECTIONS[slug]].sort());
      for (const entry of Object.values(data.sections) as Record<string, unknown>[]) {
        expect(typeof entry.sectionId).toBe('string');
        expect(entry.parseStatus).toBe('structured');
        expect(typeof entry.component).toBe('string');
        expect(Array.isArray(entry.blocks)).toBe(true);
      }
    }
  });

  test('writer structures reach page data as structured entries', () => {
    const repair = pageData['water-heater-repair'].sections;
    expect((repair.benefits.items as unknown[]).length).toBeGreaterThan(0);
    expect((repair['service-intro'].rows as unknown[]).length).toBeGreaterThan(0);
    expect((repair.gallery.images as unknown[]).length).toBe(2);
    const plans = pageData['water-heater-plans'].sections;
    expect((plans['feature-matrix'].rows as unknown[]).length).toBeGreaterThan(0);
  });
});

describe('proof extraction check', () => {
  test('recorded pair passes with zero findings', () => {
    const writerManifest = path.join(INPUTS, 'writer-manifest.yaml');
    const writerOut = path.join(WREC, 'output');
    const writerById = { manifest: writerManifest, dir: writerOut };
    expect(fs.existsSync(writerById.manifest)).toBe(true);
    const result = spawnSync('bun', [
      path.join(ROOT, 'skills', 'dev-build-astro', 'scripts', 'check-extracted-entries.js'),
      '--data', path.join(EREC, 'output', 'page-data'),
      '--writer', writerById.dir,
      '--writer-manifest', writerById.manifest,
      '--composition', path.join(INPUTS, 'compositions'),
      '--component-map', path.join(SPINE_FAMILY, 'component-library', '_component-map.json'),
      '--component-root', path.join(SPINE_FAMILY, 'component-library'),
      '--manifest', path.join(EREC, 'inputs', 'manifest.json'),
      '--log', path.join(EREC, 'output', 'log.md'),
      '--ia', path.join(SPINE_FAMILY, 'ia', 'architecture.md'),
    ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
    expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);
    expect((result.stdout ?? '').trim()).toBe('');
  });
});

interface ProofBuild {
  project: string;
  dist: string;
}

let proofBuildCache: ProofBuild | null = null;

function proofBuild(): ProofBuild {
  if (proofBuildCache !== null) return proofBuildCache;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-proof-render-'));
  fs.cpSync(RENDER_SCAFFOLD, tmp, { recursive: true });
  fs.mkdirSync(path.join(tmp, 'src', 'data', '_approved', 'proof'), { recursive: true });
  fs.copyFileSync(
    path.join(EREC, 'output', 'page-data', 'water-heater-repair.json'),
    path.join(tmp, 'src', 'data', '_approved', 'proof', 'water-heater-repair.json'),
  );
  fs.copyFileSync(
    path.join(EREC, 'output', 'page-data', 'water-heater-plans.json'),
    path.join(tmp, 'src', 'data', '_approved', 'proof', 'water-heater-plans.json'),
  );
  // Render coverage resolves entries through composition maps; the recorded
  // page compositions are its custom maps (data stems match the map names).
  fs.mkdirSync(path.join(tmp, 'composition-maps', 'custom'), { recursive: true });
  for (const slug of ['water-heater-repair', 'water-heater-plans']) {
    fs.copyFileSync(
      path.join(PROOF, 'inputs', 'compositions', slug + '.json'),
      path.join(tmp, 'composition-maps', 'custom', slug + '.json'),
    );
  }
  fs.symlinkSync(REPO_NODE_MODULES, path.join(tmp, 'node_modules'));
  const writer = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, tmp]);
  if (writer.exitCode !== 0) {
    throw new Error('page-map-writer failed: ' + writer.stderr.toString().trim());
  }
  const build = spawnSync('bun', [ASTRO_MJS, 'build', '--root', tmp], { cwd: tmp, encoding: 'utf8' });
  if (build.status !== 0) {
    throw new Error('astro build failed: ' + (build.stderr ?? '') + (build.stdout ?? ''));
  }
  const buildRecord = {
    site: 'https://example.com',
    base: '/',
    format: 'file',
    trailing_slash: 'never',
    built_root: 'dist',
    build_id: 'writer-proof-stage-11',
    built_at: new Date().toISOString(),
    routes: ['/proof/repair/', '/proof/plans/'],
  };
  fs.writeFileSync(path.join(tmp, '.build-published.json'), JSON.stringify(buildRecord, null, 2) + '\n');
  fs.writeFileSync(path.join(tmp, 'dist', '.build-origin.json'), JSON.stringify(buildRecord, null, 2) + '\n');
  proofBuildCache = { project: tmp, dist: path.join(tmp, 'dist') };
  return proofBuildCache;
}

function proofCoverage(build: ProofBuild): {
  status: string;
  checked_routes: string[];
  failed_routes: string[];
  skipped: Array<{ text: string; status: string }>;
  reports: Array<{
    route: string;
    status: string;
    missing_count: number;
    paragraphs: Array<{ text: string; status: string }>;
  }>;
} {
  const producerHandoffPath = path.join(build.project, '.tmp', 'producer-handoff.json');
  const testVerifyHandoffPath = path.join(build.project, '.tmp', 'test-verify-handoff.json');
  const logPath = path.join(build.project, '.tmp', 'coverage-report.json');
  fs.mkdirSync(path.join(build.project, '.tmp'), { recursive: true });
  fs.writeFileSync(producerHandoffPath, JSON.stringify({
    inputs: { project_path: build.project, dist_root: build.dist },
    outputs: {},
  }));
  fs.writeFileSync(testVerifyHandoffPath, JSON.stringify({
    inputs: {
      phase_handoff_path: producerHandoffPath,
      dist_root: build.dist,
      composition_maps_path: path.join(build.project, 'composition-maps'),
    },
    outputs: { log_path: logPath },
  }));
  return runCoverage(testVerifyHandoffPath) as unknown as {
    status: string;
    checked_routes: string[];
    failed_routes: string[];
    skipped: Array<{ text: string; status: string }>;
    reports: Array<{
      route: string;
      status: string;
      missing_count: number;
      paragraphs: Array<{ text: string; status: string }>;
    }>;
  };
}

describe('page-map writer unit_id contract', () => {
  // Criterion 3: a binding without unit_id is refused with
  // PAGE_MAP_BINDINGS_INVALID; a binding carrying unit_id is copied through.
  test('writer refuses a binding missing unit_id and copies a present one', () => {
    const base = {
      route: '/proof/repair/',
      data_file: 'src/data/_approved/proof/water-heater-repair.json',
      template: 'src/pages/proof/repair.astro',
      sources: [
        'src/data/_approved/proof/water-heater-repair.json',
        'src/pages/proof/repair.astro',
      ],
    };

    const missingDir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-map-missing-unit-id-'));
    fs.writeFileSync(path.join(missingDir, '.page-bindings.json'), JSON.stringify([base]));
    const refused = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, missingDir]);
    expect(refused.exitCode, 'writer accepted a binding without unit_id').toBe(1);
    expect(refused.stderr.toString()).toContain('PAGE_MAP_BINDINGS_INVALID');

    const presentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-map-present-unit-id-'));
    fs.writeFileSync(path.join(presentDir, '.page-bindings.json'), JSON.stringify([{ ...base, unit_id: 'water-heater-repair' }]));
    const accepted = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, presentDir]);
    expect(accepted.exitCode, 'writer refused a binding with unit_id: ' + accepted.stderr.toString()).toBe(0);
    const map = readJson(path.join(presentDir, '.page-map.json'));
    expect(map[0].unit_id).toBe('water-heater-repair');
  });
});

describe('proof render', () => {
  test('real astro build emits both proof pages through the record contract', () => {
    const build = proofBuild();
    for (const slug of ['repair', 'plans']) {
      const html = path.join(build.dist, 'proof', slug, 'index.html');
      expect(fs.existsSync(html), 'missing built page: ' + html).toBe(true);
    }
    const published = readJson(path.join(build.project, '.build-published.json'));
    const origin = readJson(path.join(build.dist, '.build-origin.json'));
    expect(origin.build_id).toBe(published.build_id);
    const { assertDistRoot } = distDir as {
      assertDistRoot: (projectPath: string, distRoot: string) => { distRoot?: string; error?: { code: string; message: string } };
    };
    const result = assertDistRoot(build.project, build.dist);
    expect(result.error, JSON.stringify(result.error)).toBeUndefined();
    expect(result.distRoot).toBe(build.dist);
  }, 300000);

  test('writer-generated typed payloads verify from built HTML', () => {
    const report = proofCoverage(proofBuild());
    expect(report.status).toBe('pass');
    expect([...report.checked_routes].sort()).toEqual(['/proof/plans/', '/proof/repair/']);
    expect(report.failed_routes).toEqual([]);
    expect(report.skipped).toEqual([]);
    const matched = report.reports.flatMap((route) =>
      route.paragraphs.filter((paragraph) => paragraph.status === 'MATCHED').map((paragraph) => paragraph.text));
    for (const text of [
      '$185',
      '$165',
      '$225',
      'Heating element replacement on an electric tank water heater in Harrison.',
      'Spine Plumbing Co quotes a flat rate for each repair, so the figure you approve is the figure you pay.',
    ]) {
      expect(matched, 'typed value missing from built HTML: ' + text).toContain(text);
    }
  }, 300000);
});
