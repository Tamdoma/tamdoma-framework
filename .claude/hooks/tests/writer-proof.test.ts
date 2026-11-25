/** Replay the committed writer dispatch and verify the assembly page-map input contract. */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect, describe } from 'bun:test';
import { checkChildTier, type SessionRecord, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';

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
// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const PAGE_MAP_WRITER = path.join(ROOT, 'skills', 'dev-build-astro', 'kit', 'pattern-page-map-writer.cjs');

const UNITS = ['water-heater-repair', 'water-heater-plans'];
const WRITER_SECTIONS: Record<string, string[]> = {
  'water-heater-repair': ['hero', 'service-intro', 'process-steps', 'benefits', 'faq', 'gallery'],
  'water-heater-plans': ['hero', 'pricing-tiers', 'feature-matrix', 'faq', 'enterprise'],
};

interface WriterCapture {
  skill: string;
  captured_at: string;
  revision_hint: string;
  launch: { model: string; skipPermissions: boolean; prompt: string };
}

function readJson<T>(abs: string): T {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as T;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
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
  const session = readJson<SessionRecord>(path.join(WREC, 'session.json'));
  const handoff = readJson<{ $schema: string }>(path.join(WREC, 'handoff.json'));
  const entries = transcriptEntries(WREC);
  const pin = WRITER_PIN;
  const meta = readJson<WriterCapture>(path.join(WREC, 'meta.json'));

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

  test('child transcript matches the pin it was recorded at', () => {
    const tier = checkChildTier(
      session.dispatches[0],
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

const tempProjects: string[] = [];
afterAll(() => {
  for (const dir of tempProjects) fs.rmSync(dir, { recursive: true, force: true });
});

function tempProject(): string {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-proof-page-map-'));
  tempProjects.push(dir);
  return dir;
}

describe('page-map writer unit_id contract', () => {
  // Criterion 3: a binding without unit_id is refused with
  // PAGE_MAP_BINDINGS_INVALID; a binding carrying unit_id is copied through.
  test('writer refuses a binding missing unit_id and copies a present one', () => {
    const base = {
      route: '/proof/repair/',
      data_file: 'src/data/pages/water-heater-repair.json',
      template: 'src/pages/proof/repair.astro',
      sources: [
        'src/data/pages/water-heater-repair.json',
        'src/pages/proof/repair.astro',
      ],
    };

    const missingDir = tempProject();
    fs.writeFileSync(path.join(missingDir, '.page-bindings.json'), JSON.stringify([base]));
    const refused = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, missingDir]);
    expect(refused.exitCode, 'writer accepted a binding without unit_id').toBe(1);
    expect(refused.stderr.toString()).toContain('PAGE_MAP_BINDINGS_INVALID');

    const presentDir = tempProject();
    fs.writeFileSync(path.join(presentDir, '.page-bindings.json'), JSON.stringify([{ ...base, unit_id: 'water-heater-repair' }]));
    const accepted = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, presentDir]);
    expect(accepted.exitCode, 'writer refused a binding with unit_id: ' + accepted.stderr.toString()).toBe(0);
    const map = readJson<{ unit_id: string }[]>(path.join(presentDir, '.page-map.json'));
    expect(map[0].unit_id).toBe('water-heater-repair');
  });
});
