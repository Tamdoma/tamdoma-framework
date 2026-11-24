/**
 * image-slot-assignment tests (U1: shared assignment stage)
 *
 * Boundary tests for .claude/skills/_shared/scripts/image-slot-assignment.ts:
 * assign resolves every declared image slot into assignment-manifest.json
 * (reviewed media_path entries verbatim with hashed bytes and
 * pool_revision 'reviewed'; unfilled slots pool-picked with the map revision),
 * normalizes singular image -> images[] in the composition file, and check is
 * the single gap predicate over both the composition and wired-data domains.
 *
 * Fixtures are generated into a temp dir per test: compositions/custom +
 * templates, a writer manifest + secondary list, a photo pool map and real
 * media bytes under .spec/shared/business/media/photos/.
 */

import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import {
  assignImageSlots,
  checkImageSlots,
} from '../../skills/_shared/scripts/image-slot-assignment';
import type {
  AssignmentManifest,
  SlotGap,
} from '../../skills/_shared/scripts/image-slot-assignment';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/image-slot-assignment.ts');

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

const PHOTO_BYTES: Record<string, string> = {
  'hero.jpg': 'hero-bytes',
  'card1.jpg': 'card1-bytes',
  'card2.jpg': 'card2-bytes',
  'card3.jpg': 'card3-bytes',
};

const photoPath = (name: string): string => '/.spec/shared/business/media/photos/' + name;

const homeComposition = {
  $schema: 'composition-v1',
  page: '/',
  pageType: 'CUSTOM',
  title: 'Home',
  sections: [
    {
      order: 1,
      component: 'comp-hero',
      variant: 'image',
      content_source: 'hero',
      image: { slot: 'hero', suggestion: 'warm clinic', media_path: photoPath('hero.jpg') },
    },
    {
      order: 2,
      component: 'comp-feature',
      variant: 'base',
      content_source: 'feature',
      image: { slot: 'inline', suggestion: 'only a suggestion' },
    },
    {
      order: 3,
      component: 'comp-grid',
      variant: 'base',
      content_source: 'grid',
      images: [],
    },
    {
      order: 4,
      component: 'comp-cards',
      variant: 'base',
      content_source: 'cards',
      images: [
        { slot: 'card-1', media_path: photoPath('card1.jpg') },
        { slot: 'card-2', media_path: photoPath('card2.jpg') },
        { slot: 'card-3', media_path: photoPath('card3.jpg') },
        { slot: 'card-4' },
      ],
    },
  ],
};

const serviceTemplate = {
  $schema: 'template-composition-v1',
  templateType: 'SERVICE',
  pageCount: 2,
  pages: ['alpha', 'beta'],
  contentArea: {
    sections: [
      {
        order: 1,
        component: 'comp-hero',
        variant: 'image',
        content_mapping: 'hero',
        image: { slot: 'hero', suggestion: 'service photo' },
      },
    ],
  },
};

interface PoolEntryOpts { kind?: string }
const poolEntry = (name: string, opts: PoolEntryOpts = {}) => ({
  source_path: '.spec/shared/business/media/photos/' + name,
  source_hash: 'sh-' + name,
  output_path: '.spec/shared/business/media/web/photos/' + name + '.webp',
  output_hash: 'oh-' + name,
  width: 10,
  height: 10,
  bytes: 10,
  kind: opts.kind ?? 'photo',
});

interface Fixture {
  root: string;
  compositions: string;
  writerManifest: string;
  secondary: string;
  poolMap: string;
}

const writeJson = (file: string, data: unknown): void => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
};

const makeFixture = (poolEntries: unknown[], opts: { writerUnits?: string[] } = {}): Fixture => {
  const root = mkdtempSync(path.join(tmpdir(), 'isa-'));
  const compositions = path.join(root, 'compositions');
  writeJson(path.join(compositions, 'custom', 'home.json'), homeComposition);
  writeJson(path.join(compositions, 'templates', 'service.json'), serviceTemplate);
  for (const [name, bytes] of Object.entries(PHOTO_BYTES)) {
    const file = path.join(root, '.spec/shared/business/media/photos', name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
  const writerManifest = path.join(root, 'writer-manifest.yaml');
  const units = opts.writerUnits ?? ['alpha', 'beta'];
  const yaml = [
    'blueprint: fixture',
    'units:',
    ...units.flatMap((u) => [
      `  - unit_id: ${u}`,
      '    unit_type: service-page',
      `    path: content/${u}.md`,
      `    route: /${u}/`,
      '    status: complete',
    ]),
  ].join('\n') + '\n';
  writeFileSync(writerManifest, yaml);
  for (const u of units) {
    const md = path.join(root, 'content', u + '.md');
    mkdirSync(path.dirname(md), { recursive: true });
    writeFileSync(md, '# ' + u);
  }
  const secondary = path.join(root, 'secondary.txt');
  writeFileSync(secondary, '# none\n');
  const poolMap = path.join(root, 'pool-map.json');
  writeJson(poolMap, { revision: 'poolrev0001', recipe_version: '1', entries: poolEntries, excluded: [] });
  return { root, compositions, writerManifest, secondary, poolMap };
};

const assignAll = (f: Fixture): AssignmentManifest =>
  assignImageSlots({
    compositions_dir: f.compositions,
    pool_map_path: f.poolMap,
    writer_manifest_path: f.writerManifest,
    secondary_path: f.secondary,
  });

const loadManifest = (f: Fixture): AssignmentManifest =>
  JSON.parse(readFileSync(path.join(f.compositions, 'assignment-manifest.json'), 'utf8')) as AssignmentManifest;

const gapOf = (gaps: SlotGap[], page: string, section: string, slot: string): SlotGap | undefined =>
  gaps.find((g) => g.page === page && g.section === section && g.slot === slot);

const cleanup = (f: Fixture): void => rmSync(f.root, { recursive: true, force: true });

// --- assign: manifest shape, reviewed entries, pool picks, normalization ---

test('assign writes manifest covering every declared slot on every instantiated page', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const manifest = assignAll(f);
    expect(manifest).toEqual(loadManifest(f));
    expect(typeof manifest.revision).toBe('string');
    expect(manifest.pool_revision).toBe('poolrev0001');
    const key = (s: { page: string; section: string; slot: string }) => s.page + '|' + s.section + '|' + s.slot;
    const keys = manifest.slots.map(key).sort();
    expect(keys).toEqual([
      'alpha|hero|image',
      'beta|hero|image',
      'home|cards|card-1',
      'home|cards|card-2',
      'home|cards|card-3',
      'home|cards|card-4',
      'home|feature|image',
      'home|hero|image',
    ]);
  } finally {
    cleanup(f);
  }
});

// composer-picks-photos criterion 1: an unfilled slot gets no manifest
// entry — no pool pick, no derived image — and `check` reports it; only
// reviewed media_path / by_page fills write manifest slots.
test('an unfilled slot writes no manifest fill and check reports it', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const manifest = assignAll(f);
    const key = (s: { page: string; section: string; slot: string }) => s.page + '|' + s.section + '|' + s.slot;
    const keys = new Set(manifest.slots.map(key));
    // Unfilled slots: suggestion-only, empty plural and bare-slot decls, on
    // custom pages and template members alike, gain no manifest entry.
    for (const unfilled of [
      'home|feature|image',
      'home|grid|image',
      'home|cards|card-4',
      'alpha|hero|image',
      'beta|hero|image',
    ]) {
      expect(keys.has(unfilled), 'no manifest entry for ' + unfilled).toBe(false);
    }
    // Only reviewed fills exist: every entry carries 'reviewed' + real bytes.
    for (const s of manifest.slots) {
      expect(s.assigned.pool_revision).toBe('reviewed');
      expect(s.assigned.derivative_hash.length).toBe(64);
    }
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('suggestion_only');
    expect(gapOf(gaps, 'home', 'grid', 'image')?.code).toBe('empty_plural');
    expect(gapOf(gaps, 'home', 'cards', 'card-4')?.code).toBe('missing');
    expect(gapOf(gaps, 'alpha', 'hero', 'image')?.code).toBe('suggestion_only');
    expect(gapOf(gaps, 'beta', 'hero', 'image')?.code).toBe('suggestion_only');
    expect(gaps.every((g) => g.code !== 'shared_identity')).toBe(true);
  } finally {
    cleanup(f);
  }
});

test('reviewed media_path entries hash real bytes and carry pool_revision reviewed', () => {
  const f = makeFixture([poolEntry('pool-a.jpg')]);
  try {
    const manifest = assignAll(f);
    const hero = manifest.slots.find((s) => s.page === 'home' && s.section === 'hero');
    expect(hero?.assigned.source_identity).toBe(photoPath('hero.jpg'));
    expect(hero?.assigned.derivative_hash).toBe(sha256('hero-bytes'));
    expect(hero?.assigned.pool_revision).toBe('reviewed');
    const card1 = manifest.slots.find((s) => s.slot === 'card-1');
    expect(card1?.assigned.derivative_hash).toBe(sha256('card1-bytes'));
    expect(card1?.assigned.pool_revision).toBe('reviewed');
  } finally {
    cleanup(f);
  }
});

test('pool picks carry the map revision and never reuse a source_identity per slot across entities', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg'), poolEntry('logo.png', { kind: 'logo' })]);
  try {
    const manifest = assignAll(f);
    const imageSlot = manifest.slots.filter((s) => s.slot === 'image');
    const identities = imageSlot.map((s) => s.assigned.source_identity);
    expect(new Set(identities).size).toBe(identities.length);
    expect(identities).not.toContain('.spec/shared/business/media/photos/logo.png');
    for (const s of manifest.slots.filter((s) => s.assigned.pool_revision !== 'reviewed')) {
      expect(s.assigned.pool_revision).toBe('poolrev0001');
      expect(s.assigned.derivative_hash.startsWith('oh-')).toBe(true);
    }
  } finally {
    cleanup(f);
  }
});

// template-family-key (#744): members join their own template file's key,
// not the shared templateType. Two files of one type give each member only
// that file's slots.
test('two template files sharing one templateType bind members to their own file slots', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'gamma'] });
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), {
      $schema: 'template-composition-v1',
      templateType: 'SERVICE',
      pageCount: 2,
      pages: ['alpha', 'beta'],
      contentArea: {
        sections: [
          { order: 1, component: 'comp-hero', content_mapping: 'hero', images: [{ slot: 'hero-image' }] },
        ],
      },
    });
    writeJson(path.join(f.compositions, 'templates', 'service-north.json'), {
      $schema: 'template-composition-v1',
      templateType: 'SERVICE',
      pageCount: 1,
      pages: ['gamma'],
      contentArea: {
        sections: [
          { order: 1, component: 'comp-banner', content_mapping: 'banner', images: [{ slot: 'banner-image' }] },
        ],
      },
    });
    const manifest = assignAll(f);
    const key = (s: { page: string; section: string; slot: string }) => s.page + '|' + s.section + '|' + s.slot;
    const keys = new Set(manifest.slots.map(key));
    expect(keys.has('alpha|hero|hero-image')).toBe(true);
    expect(keys.has('beta|hero|hero-image')).toBe(true);
    expect(keys.has('gamma|banner|banner-image')).toBe(true);
    expect(keys.has('alpha|banner|banner-image')).toBe(false);
    expect(keys.has('beta|banner|banner-image')).toBe(false);
    expect(keys.has('gamma|hero|hero-image')).toBe(false);
    for (const page of ['alpha', 'beta', 'gamma']) {
      expect(manifest.slots.some((s) => s.page === page), 'an assignment for ' + page).toBe(true);
    }
  } finally {
    cleanup(f);
  }
});

test('assign normalizes singular image with media_path to images[] in place', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    assignAll(f);
    const home = JSON.parse(readFileSync(path.join(f.compositions, 'custom', 'home.json'), 'utf8')) as {
      sections: Record<string, unknown>[];
    };
    const hero = home.sections[0] as Record<string, unknown>;
    expect('image' in hero).toBe(false);
    expect(hero.images).toEqual([{ slot: 'image', media_path: photoPath('hero.jpg') }]);
    const feature = home.sections[1] as Record<string, unknown>;
    expect(feature.image).toEqual({ slot: 'inline', suggestion: 'only a suggestion' });
    expect('images' in feature).toBe(false);
    const grid = home.sections[2] as Record<string, unknown>;
    expect(grid.images).toEqual([]);
  } finally {
    cleanup(f);
  }
});

test('when the pool cannot cover every entity the uncovered slot is a gap, never a shared pick', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg')], {});
  try {
    // 3 pool picks need slot image (home feature, alpha, beta) with 2 photos;
    // the reviewed hero also lands on slot 'image' but consumes no pool entry.
    const manifest = assignAll(f);
    const imageSlots = manifest.slots.filter((s) => s.slot === 'image');
    const picked = imageSlots.filter((s) => s.assigned.pool_revision !== 'reviewed');
    expect(picked).toHaveLength(2);
    expect(new Set(picked.map((s) => s.assigned.source_identity)).size).toBe(2);
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    const uncovered = gaps.filter((g) => g.page === 'beta');
    expect(uncovered).toHaveLength(1);
    expect(uncovered[0]?.slot).toBe('image');
    expect(uncovered[0]?.code).toBe('suggestion_only');
    expect(gaps.some((g) => g.code === 'shared_identity')).toBe(false);
  } finally {
    cleanup(f);
  }
});

// --- check: gap codes on the composition domain ---

test('check reports suggestion_only, empty_plural and missing on a pre-assign composition tree', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('suggestion_only');
    expect(gapOf(gaps, 'home', 'grid', 'image')?.code).toBe('empty_plural');
    expect(gapOf(gaps, 'home', 'cards', 'card-4')?.code).toBe('missing');
    expect(gapOf(gaps, 'alpha', 'hero', 'image')?.code).toBe('suggestion_only');
    expect(gapOf(gaps, 'beta', 'hero', 'image')?.code).toBe('suggestion_only');
    for (const g of gaps) {
      expect(typeof g.page).toBe('string');
      expect(typeof g.section).toBe('string');
      expect(typeof g.slot).toBe('string');
      expect(['missing', 'suggestion_only', 'empty_plural', 'empty_pool', 'shared_identity']).toContain(g.code);
    }
  } finally {
    cleanup(f);
  }
});

test('check reports empty_pool when a required pick cannot be made from an empty pool', () => {
  const f = makeFixture([]);
  try {
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gapOf(gaps, 'home', 'cards', 'card-4')?.code).toBe('empty_pool');
    expect(gapOf(gaps, 'alpha', 'hero', 'image')?.code).toBe('empty_pool');
    expect(gapOf(gaps, 'beta', 'hero', 'image')?.code).toBe('empty_pool');
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('empty_pool');
    expect(gapOf(gaps, 'home', 'grid', 'image')?.code).toBe('empty_plural');
    expect(gapOf(gaps, 'home', 'hero', 'image')).toBeUndefined();
  } finally {
    cleanup(f);
  }
});

test('check reports shared_identity when one source_identity binds the same slot on two pages', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    writeJson(path.join(f.compositions, 'assignment-manifest.json'), {
      revision: 'seeded',
      pool_revision: 'poolrev0001',
      slots: [
        { page: 'alpha', section: 'hero', slot: 'image', assigned: { source_identity: 'same-photo', derivative_hash: 'h', pool_revision: 'poolrev0001' } },
        { page: 'beta', section: 'hero', slot: 'image', assigned: { source_identity: 'same-photo', derivative_hash: 'h', pool_revision: 'poolrev0001' } },
      ],
    });
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gapOf(gaps, 'alpha', 'hero', 'image')?.code).toBe('shared_identity');
    expect(gapOf(gaps, 'beta', 'hero', 'image')?.code).toBe('shared_identity');
  } finally {
    cleanup(f);
  }
});

// --- check: wired data domain ---

test('check runs the same predicate on wired src/data entries', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const data = path.join(f.root, 'data');
    writeJson(path.join(data, 'pages', 'about.json'), {
      sections: [{ component: 'comp-hero', images: [{ slot: 'image', src: '/media/shared.webp', alt: 'a', source: 'composition' }] }],
    });
    writeJson(path.join(data, 'pages', 'contact.json'), {
      sections: [{ component: 'comp-hero', images: [{ slot: 'image', src: '/media/shared.webp', alt: 'a', source: 'composition' }] }],
    });
    writeJson(path.join(data, 'pages', 'cards.json'), {
      sections: [{ component: 'comp-cards', images: [] }],
    });
    writeJson(path.join(f.compositions, 'assignment-manifest.json'), {
      revision: 'seeded',
      pool_revision: 'poolrev0001',
      slots: [
        { page: 'orphan', section: 'hero', slot: 'image', assigned: { source_identity: 'p', derivative_hash: 'h', pool_revision: 'poolrev0001' } },
      ],
    });
    const gaps = checkImageSlots({ compositions_dir: f.compositions, data_dir: data });
    expect(gapOf(gaps, '/about/', 'sections-0', 'image')?.code).toBe('shared_identity');
    expect(gapOf(gaps, '/contact/', 'sections-0', 'image')?.code).toBe('shared_identity');
    expect(gapOf(gaps, '/cards/', 'sections-0', 'image')?.code).toBe('empty_plural');
    expect(gapOf(gaps, 'orphan', 'hero', 'image')?.code).toBe('missing');
    const wiredFilled = gaps.filter((g) => g.page === '/about/' || g.page === '/contact/');
    expect(wiredFilled.every((g) => g.code === 'shared_identity')).toBe(true);
  } finally {
    cleanup(f);
  }
});

// --- CLI: template membership is binding (secondary-census-audit) ---

const treeHashes = (dir: string): Map<string, string> => {
  const hashes = new Map<string, string>();
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      const abs = path.join(d, name);
      if (statSync(abs).isDirectory()) walk(abs);
      else hashes.set(abs, sha256(readFileSync(abs, 'utf8')));
    }
  };
  walk(dir);
  return hashes;
};

test('assign expands a template composition to its members with SECONDARY census inputs', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'privacy'] });
  try {
    writeFileSync(f.secondary, 'privacy\n');
    const r = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(r.code === 0, 'assign exited ' + r.code + ': ' + r.stderr).toBe(true);
    const manifest = loadManifest(f);
    const keys = manifest.slots.map((s) => s.page + '|' + s.section + '|' + s.slot);
    expect(keys).toContain('alpha|hero|image');
    expect(keys).toContain('beta|hero|image');
    // The SECONDARY unit is no composition member: it gains no slot.
    expect(keys.some((k) => k.startsWith('privacy|'))).toBe(false);
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gaps.some((g) => g.page === 'privacy')).toBe(false);
  } finally {
    cleanup(f);
  }
});

test('assign refuses UNASSIGNED_PAGE for a written page with no composition or secondary listing', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'privacy'] });
  try {
    // privacy is a written writer page in no composition and not in the
    // SECONDARY list -> the resolver's UNASSIGNED_PAGE, nothing written.
    const before = treeHashes(f.compositions);
    const manifestFile = path.join(f.compositions, 'assignment-manifest.json');
    writeFileSync(manifestFile, '{"revision":"seed","slots":[]}\n');
    before.set(manifestFile, sha256(readFileSync(manifestFile, 'utf8')));
    const r = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('UNASSIGNED_PAGE');
    expect(r.stderr).toContain('privacy');
    const after = treeHashes(f.compositions);
    expect([...after.keys()].sort()).toEqual([...before.keys()].sort());
    for (const [file, hash] of before) {
      expect(after.get(file), file + ' changed across a refused assign').toBe(hash);
    }
  } finally {
    cleanup(f);
  }
});

test('assign exits 1 naming the missing census input and writes nothing', () => {
  const f = makeFixture([poolEntry('pool-a.jpg')], { writerUnits: ['alpha', 'beta'] });
  try {
    const beforeHashes = treeHashes(f.compositions);
    // Census flags absent with a template present.
    const rNoFlags = run(['assign', '--compositions', f.compositions, '--pool-map', f.poolMap]);
    expect(rNoFlags.code).toBe(1);
    expect(rNoFlags.stderr).toContain('--writer-manifest');
    expect(existsSync(path.join(f.compositions, 'assignment-manifest.json'))).toBe(false);
    // Flag paths that do not resolve.
    const rBadManifest = run(['assign', '--compositions', f.compositions, '--writer-manifest', path.join(f.root, 'gone.yaml'), '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(rBadManifest.code).toBe(1);
    expect(rBadManifest.stderr).toContain('gone.yaml');
    const rBadSecondary = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', path.join(f.root, 'gone.txt'), '--pool-map', f.poolMap]);
    expect(rBadSecondary.code).toBe(1);
    expect(rBadSecondary.stderr).toContain('gone.txt');
    expect(existsSync(path.join(f.compositions, 'assignment-manifest.json'))).toBe(false);
    expect(treeHashes(f.compositions)).toEqual(beforeHashes);
  } finally {
    cleanup(f);
  }
});

test('assign on a custom-only tree runs with no census inputs', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'isa-custom-'));
  try {
    const compositions = path.join(root, 'compositions');
    writeJson(path.join(compositions, 'custom', 'home.json'), {
      $schema: 'composition-v1',
      slug: 'home',
      sections: [{ order: 1, component: 'comp-hero', variant: 'image', image: { slot: 'image', suggestion: 'photo' } }],
    });
    const poolMap = path.join(root, 'pool-map.json');
    writeJson(poolMap, { revision: 'poolrev0001', recipe_version: '1', entries: [poolEntry('pool-a.jpg')], excluded: [] });
    const r = run(['assign', '--compositions', compositions, '--pool-map', poolMap]);
    expect(r.code === 0, 'assign exited ' + r.code + ': ' + r.stderr).toBe(true);
    expect(existsSync(path.join(compositions, 'assignment-manifest.json'))).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// --- CLI ---

interface RunResult { code: number; stdout: string; stderr: string }
const run = (args: string[]): RunResult => {
  const proc = Bun.spawnSync(['bun', script, ...args], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

test('CLI assign prints manifest_path, assigned and gaps and exits 0 even with gaps', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg')]);
  try {
    const r = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(r.code === 0, 'assign exited ' + r.code + ': ' + r.stderr).toBe(true);
    const out = JSON.parse(r.stdout) as { manifest_path: string; assigned: number; gaps: number };
    expect(out.manifest_path).toBe(path.join(f.compositions, 'assignment-manifest.json'));
    expect(out.assigned).toBe(loadManifest(f).slots.length);
    expect(out.gaps).toBeGreaterThan(0);
  } finally {
    cleanup(f);
  }
});

test('CLI check exits 0 on a clean tree and 1 when gaps exist', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    assignAll(f);
    // Post-assign: custom slots still need a real media_path, so feature and
    // card-4 gap; template slots are satisfied by their manifest entries and
    // the empty images[] stays an empty_plural.
    const rGaps = run(['check', '--compositions', f.compositions, '--pool-map', f.poolMap]);
    expect(rGaps.code).toBe(1);
    const gaps = JSON.parse(rGaps.stdout) as SlotGap[];
    expect(gaps.map((g) => g.code).sort()).toEqual(['empty_plural', 'missing', 'suggestion_only']);
    // clean tree: single fully-filled custom page, no template.
    const clean = mkdtempSync(path.join(tmpdir(), 'isa-clean-'));
    try {
      writeJson(path.join(clean, 'compositions', 'custom', 'home.json'), {
        $schema: 'composition-v1',
        sections: [{ order: 1, component: 'comp-x', variant: 'base', content_source: 'x' }],
      });
      const r = run(['check', '--compositions', path.join(clean, 'compositions')]);
      expect(r.code === 0, 'check exited ' + r.code + ': ' + r.stderr + r.stdout).toBe(true);
      expect(JSON.parse(r.stdout)).toEqual([]);
    } finally {
      rmSync(clean, { recursive: true, force: true });
    }
  } finally {
    cleanup(f);
  }
});

test('CLI usage errors exit 2 and unreadable inputs exit 1 with the path on stderr', () => {
  const f = makeFixture([poolEntry('pool-a.jpg')]);
  try {
    expect(run(['assign', '--compositions', f.compositions]).code).toBe(2);
    expect(run(['check']).code).toBe(2);
    const r = run(['check', '--compositions', f.compositions, '--data', path.join(f.root, 'nope.json')]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('nope.json');
  } finally {
    cleanup(f);
  }
});

test('assign leaves composition media_path values verbatim', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    assignAll(f);
    const home = JSON.parse(readFileSync(path.join(f.compositions, 'custom', 'home.json'), 'utf8')) as {
      sections: { images?: { slot: string; media_path?: string }[] }[];
    };
    const cards = home.sections[3];
    expect(cards.images?.[0]?.media_path).toBe(photoPath('card1.jpg'));
    expect(cards.images?.[3]).toEqual({ slot: 'card-4' });
  } finally {
    cleanup(f);
  }
});

test('manifest exists on disk at compositions_dir/assignment-manifest.json', () => {
  const f = makeFixture([poolEntry('pool-a.jpg')]);
  try {
    assignAll(f);
    expect(existsSync(path.join(f.compositions, 'assignment-manifest.json'))).toBe(true);
  } finally {
    cleanup(f);
  }
});

// media-identity leaf, synthetic: a nonempty reviewed CUSTOM fill whose
// bytes resolve nowhere fails by name with page, section, slot and source
// path instead of silently dropping the slot.
test('a nonempty reviewed CUSTOM fill with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const gone = photoPath('gone.jpg');
    writeJson(path.join(f.compositions, 'custom', 'gone.json'), {
      $schema: 'composition-v1',
      slug: 'gone',
      sections: [{ order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: gone }] }],
    });
    expect(() => assignAll(f)).toThrowError('SITE_MEDIA_DERIVATIVE_MISSING:gone:comp-hero:hero:' + gone);
  } finally {
    cleanup(f);
  }
});

// media-identity leaf, synthetic guard: the named failure lives only in the
// CUSTOM-fill branch — a template media_path and unfilled slots keep their
// gap/pool behavior even when the placeholder's bytes resolve nowhere.
test('a template media_path and unfilled slots keep gap behavior when the reviewed bytes are missing', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg')]);
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), {
      ...serviceTemplate,
      pages: ['alpha', 'beta'],
      contentArea: {
        sections: [
          { order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: photoPath('not-there.jpg') }] },
        ],
      },
    });
    const manifest = assignAll(f);
    const templateSlots = manifest.slots.filter((s) => s.page === 'alpha' || s.page === 'beta');
    expect(templateSlots).toHaveLength(2);
    expect(templateSlots.every((s) => s.assigned.pool_revision === 'poolrev0001')).toBe(true);
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gaps.filter((g) => g.page === 'alpha' || g.page === 'beta')).toEqual([]);
    expect(gapOf(gaps, 'home', 'cards', 'card-4')?.code).toBe('missing');
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('suggestion_only');
  } finally {
    cleanup(f);
  }
});

test('a shared template media_path is inert: assign pool-picks per entity, never a reviewed fan-out', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), {
      ...serviceTemplate,
      contentArea: { sections: [{
        component: 'comp-hero', content_mapping: 'hero',
        images: [{ slot: 'hero', media_path: photoPath('hero.jpg') }],
      }] },
    });
    const manifest = assignAll(f);
    const entitySlots = manifest.slots.filter((s) => s.page === 'alpha' || s.page === 'beta');
    // Each entity gets its own pool pick; the shared media_path becomes no
    // reviewed entry and claims no pool identity.
    expect(entitySlots).toHaveLength(2);
    expect(entitySlots.every((s) => s.assigned.pool_revision === 'poolrev0001')).toBe(true);
    expect(new Set(entitySlots.map((s) => s.assigned.source_identity)).size).toBe(2);
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gaps.filter((g) => g.page === 'alpha' || g.page === 'beta')).toEqual([]);
  } finally {
    cleanup(f);
  }
});

test('template composition media_path cannot replace a missing entity assignment', () => {
  const f = makeFixture([]);
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), {
      ...serviceTemplate,
      pages: ['alpha'],
      contentArea: { sections: [{
        component: 'comp-hero', content_mapping: 'hero',
        images: [{ slot: 'hero', media_path: photoPath('hero.jpg') }],
      }] },
    });
    const gaps = checkImageSlots({ compositions_dir: f.compositions });
    expect(gapOf(gaps, 'alpha', 'hero', 'hero')?.code).toBe('missing');
  } finally {
    cleanup(f);
  }
});

test('a manifest pick never satisfies an unfilled custom composition slot (F5)', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    assignAll(f);
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    // Custom slots: the manifest pick is a proposal, not a fill — the slot
    // still needs media_path on the composition itself.
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('suggestion_only');
    expect(gapOf(gaps, 'home', 'cards', 'card-4')?.code).toBe('missing');
    // Template slots bind per entity through the manifest entry itself: no
    // shared media_path exists on the template section, and none is needed.
    expect(gapOf(gaps, 'alpha', 'hero', 'image')).toBeUndefined();
    expect(gapOf(gaps, 'beta', 'hero', 'image')).toBeUndefined();
    // The reviewed fills stay clean.
    expect(gapOf(gaps, 'home', 'hero', 'image')).toBeUndefined();
    expect(gapOf(gaps, 'home', 'cards', 'card-1')).toBeUndefined();
  } finally {
    cleanup(f);
  }
});

test('wired template data joins the assignment by writer entity identity', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')]);
  try {
    const manifest = assignAll(f);
    const data = path.join(f.root, 'data');
    for (const page of ['alpha', 'beta']) {
      const entry = manifest.slots.find((slot) => slot.page === page)!;
      writeJson(path.join(data, 'services', page + '.json'), {
        [entry.section]: {
          component: 'comp-hero',
          images: [{ slot: entry.slot, src: '/images/' + page + '.webp' }],
        },
      });
    }
    const gaps = checkImageSlots({ compositions_dir: f.compositions, data_dir: data });
    expect(gaps.filter((g) => g.page === 'alpha' || g.page === 'beta')).toEqual([]);
  } finally {
    cleanup(f);
  }
});

test('a missing photo map is an empty pool for assignment and slot checking', () => {
  const f = makeFixture([]);
  try {
    rmSync(f.poolMap);
    const assigned = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(assigned.code).toBe(0);
    const checked = run(['check', '--compositions', f.compositions, '--pool-map', f.poolMap]);
    expect(checked.code).toBe(1);
    const gaps = JSON.parse(checked.stdout) as SlotGap[];
    expect(gapOf(gaps, 'home', 'feature', 'image')?.code).toBe('empty_pool');
    expect(gapOf(gaps, 'alpha', 'hero', 'image')?.code).toBe('empty_pool');
  } finally {
    cleanup(f);
  }
});

// --- by_page: member-owned template images ---

const byPageTemplate = {
  $schema: 'template-composition-v1',
  templateType: 'SERVICE',
  pageCount: 3,
  pages: ['alpha', 'beta', 'gamma'],
  contentArea: {
    sections: [{
      order: 1,
      component: 'comp-hero',
      variant: 'image',
      content_mapping: 'hero',
      images: [{
        slot: 'shot',
        alt: 'SHARED ALT MUST NOT WIN',
        by_page: {
          alpha: { media_path: photoPath('shot-a.png'), alt: 'alpha shot' },
          beta: { media_path: photoPath('shot-a.png'), alt: 'beta shot' },
          gamma: { media_path: photoPath('shot-b.png'), alt: 'gamma shot' },
        },
      }],
    }],
  },
};

const writeShotBytes = (f: Fixture): void => {
  for (const [name, bytes] of [['shot-a.png', 'shot-a-bytes'], ['shot-b.png', 'shot-b-bytes']] as const) {
    const file = path.join(f.root, '.spec/shared/business/media/photos', name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
};

// brief #1: every member's by_page entry becomes a reviewed assignment with
// the real-byte hash, no pool pick, and no gap for the slot.
test('by_page members get reviewed assignments and never pool picks', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'gamma'] });
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), byPageTemplate);
    writeShotBytes(f);
    const manifest = assignAll(f);
    const shotSlots = manifest.slots.filter((s) => s.slot === 'shot');
    expect(shotSlots).toHaveLength(3);
    for (const s of shotSlots) {
      expect(s.assigned.pool_revision).toBe('reviewed');
    }
    for (const member of ['alpha', 'beta']) {
      const s = shotSlots.find((x) => x.page === member)!;
      expect(s.assigned.source_identity).toBe(photoPath('shot-a.png'));
      expect(s.assigned.derivative_hash).toBe(sha256('shot-a-bytes'));
    }
    const gamma = shotSlots.find((x) => x.page === 'gamma')!;
    expect(gamma.assigned.source_identity).toBe(photoPath('shot-b.png'));
    expect(gamma.assigned.derivative_hash).toBe(sha256('shot-b-bytes'));
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gaps.filter((g) => g.slot === 'shot')).toEqual([]);
    expect(gaps.filter((g) => ['alpha', 'beta', 'gamma'].includes(g.page))).toEqual([]);
  } finally {
    cleanup(f);
  }
});

// brief #2: a member without a by_page entry is a missing gap naming that
// member, and no pool image is assigned to it.
test('a member without a by_page entry reports missing and takes no pool image', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'gamma'] });
  try {
    const t = JSON.parse(JSON.stringify(byPageTemplate)) as typeof byPageTemplate;
    delete (t.contentArea.sections[0].images[0].by_page as Record<string, unknown>).gamma;
    writeJson(path.join(f.compositions, 'templates', 'service.json'), t);
    writeShotBytes(f);
    const manifest = assignAll(f);
    const shot = manifest.slots.filter((s) => s.slot === 'shot');
    expect(shot).toHaveLength(2);
    expect(shot.find((s) => s.page === 'gamma')).toBeUndefined();
    const gaps = checkImageSlots({ compositions_dir: f.compositions, pool_map_path: f.poolMap });
    expect(gapOf(gaps, 'gamma', 'hero', 'shot')?.code).toBe('missing');
    expect(gaps.filter((g) => ['alpha', 'beta'].includes(g.page))).toEqual([]);
  } finally {
    cleanup(f);
  }
});

// brief #3: a by_page media_path whose bytes resolve nowhere exits 1 with
// the named derivative-missing code.
test('a by_page entry with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg')], { writerUnits: ['alpha', 'beta', 'gamma'] });
  try {
    const t = JSON.parse(JSON.stringify(byPageTemplate)) as typeof byPageTemplate;
    (t.contentArea.sections[0].images[0].by_page.gamma as { media_path: string }).media_path = photoPath('gone.png');
    writeJson(path.join(f.compositions, 'templates', 'service.json'), t);
    writeShotBytes(f);
    const r = run(['assign', '--compositions', f.compositions, '--writer-manifest', f.writerManifest, '--secondary', f.secondary, '--pool-map', f.poolMap]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('SITE_MEDIA_DERIVATIVE_MISSING:gamma:hero:shot:' + photoPath('gone.png'));
  } finally {
    cleanup(f);
  }
});

// brief #4+#5: a reviewed identity shared by two members is exempt in both
// the composition and wired domains; pool picks keep the shared rule.
test('reviewed template members may reuse an image while pool picks keep shared_identity', () => {
  const f = makeFixture([poolEntry('pool-a.jpg'), poolEntry('pool-b.jpg'), poolEntry('pool-c.jpg')], { writerUnits: ['alpha', 'beta', 'gamma'] });
  try {
    writeJson(path.join(f.compositions, 'templates', 'service.json'), byPageTemplate);
    writeShotBytes(f);
    assignAll(f);
    const data = path.join(f.root, 'data');
    for (const member of ['alpha', 'beta']) {
      writeJson(path.join(data, 'services', member + '.json'), {
        hero: { component: 'comp-hero', images: [{ slot: 'shot', src: '/media/shared-shot.webp', alt: member }] },
      });
    }
    writeJson(path.join(data, 'services', 'gamma.json'), {
      hero: { component: 'comp-hero', images: [{ slot: 'shot', src: '/media/gamma-shot.webp', alt: 'gamma' }] },
    });
    const gaps = checkImageSlots({ compositions_dir: f.compositions, data_dir: data, pool_map_path: f.poolMap });
    expect(gaps.filter((g) => ['alpha', 'beta', 'gamma', '/alpha/', '/beta/', '/gamma/'].includes(g.page))).toEqual([]);
    // The pool rule is untouched: reseed the same slot with one pool identity
    // on two pages and both domains report shared_identity.
    writeJson(path.join(f.compositions, 'assignment-manifest.json'), {
      revision: 'seeded',
      pool_revision: 'poolrev0001',
      slots: [
        { page: 'alpha', section: 'hero', slot: 'shot', assigned: { source_identity: 'same-pool', derivative_hash: 'h', pool_revision: 'poolrev0001' } },
        { page: 'beta', section: 'hero', slot: 'shot', assigned: { source_identity: 'same-pool', derivative_hash: 'h', pool_revision: 'poolrev0001' } },
      ],
    });
    const reseeded = checkImageSlots({ compositions_dir: f.compositions, data_dir: data, pool_map_path: f.poolMap });
    expect(gapOf(reseeded, 'alpha', 'hero', 'shot')?.code).toBe('shared_identity');
    expect(gapOf(reseeded, 'beta', 'hero', 'shot')?.code).toBe('shared_identity');
    expect(gapOf(reseeded, '/alpha/', 'hero', 'shot')?.code).toBe('shared_identity');
    expect(gapOf(reseeded, '/beta/', 'hero', 'shot')?.code).toBe('shared_identity');
  } finally {
    cleanup(f);
  }
});

test('reviewed custom pages may reuse a photo in compositions and wired data', () => {
  const f = makeFixture([]);
  try {
    const data = path.join(f.root, 'data');
    for (const page of ['about', 'contact']) {
      writeJson(path.join(f.compositions, 'custom', page + '.json'), {
        page: '/' + page + '/',
        sections: [{ content_source: 'hero', images: [{ slot: 'hero', media_path: photoPath('hero.jpg') }] }],
      });
      writeJson(path.join(data, 'pages', page + '.json'), {
        sections: { hero: { component: 'comp-hero', images: [{ slot: 'hero', src: '/images/shared.webp' }] } },
      });
    }
    const gaps = checkImageSlots({ compositions_dir: f.compositions, data_dir: data });
    expect(gaps.filter((g) => g.page === 'about' || g.page === 'contact' || g.page === '/about/' || g.page === '/contact/')).toEqual([]);
  } finally {
    cleanup(f);
  }
});
