/**
 * buffalo-pages.test.ts — custom (composition-v1), secondary and status page
 * derivation over the Buffalo snapshot (test/buffalo-snapshot/), criteria
 * 1-7 of custom-and-status-page-data:
 *   - custom: each composition-v1 page writes src/data/pages/<slug>.json with
 *     sections[<consumer id>] through the same claim engine, or reports the
 *     locked misfit; CUSTOM N:1 slices resolve or halt N1_SOURCE_UNRESOLVED.
 *   - secondary: privacy/terms write {slug, route, pageType, meta, content}
 *     with content equal to the marker-stripped writer body.
 *   - status: the shared status-kind module maps /thank-you and /form-error;
 *     the fixed binding writes {meta, hero, block?, home, homeHref} and a
 *     missing meta row misfits STATUS_META_MISSING naming the route.
 *   - client-gallery: photos[] merge H3-unit text with folded image fields by
 *     position; count mismatch halts GALLERY_IMAGE_COUNT; custom alt comes
 *     from images[].alt (IMAGE_ALT_MISSING when absent).
 *   - fixture integrity: manifest status units and the 18 images[].alt edits.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, test } from 'bun:test';
import { load as loadYaml, dump as dumpYaml } from 'js-yaml';
import { loadWriterManifest } from '../../_shared/scripts/family-membership.ts';
import { normalizePage, normalizeText } from '../kit/section-content.ts';
import metaSliceMapping from '../../_shared/libraries/meta-slice/meta-mapping.js';

const { parseMetaMapping } = metaSliceMapping as {
  parseMetaMapping: (markdown: string) => Map<string, { route: string; title: string; description: string; h1: string; primary_keyword: string }>;
};

const TEST_DIR = import.meta.dir;
const repoRoot = join(TEST_DIR, '..', '..', '..', '..');
const SCRIPT = join(repoRoot, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');
const GENERATOR = join(repoRoot, '.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs');
const STATUS_KIND = join(repoRoot, '.claude/skills/_shared/scripts/status-kind.js');
const FIXTURE = join(TEST_DIR, 'buffalo-snapshot');
const WRITER = join(FIXTURE, 'writing/pages/buffalo-exterminators');
const COMPOSITIONS = join(FIXTURE, 'compositions');

interface CustomOutcomes {
  custom: {
    derived: string[];
    misfits: { member: string; code: string; file_line: string; section: string }[];
  };
}

const expectedCustom = (loadYaml(readFileSync(join(FIXTURE, 'expected-outcomes.yaml'), 'utf8')) as CustomOutcomes).custom;
const customDerived = new Set(expectedCustom.derived);
const customMisfitPages = new Set(expectedCustom.misfits.map((m) => m.member));
const CUSTOM_PAGES = [...customDerived, ...customMisfitPages].sort();

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

const run = (args: string[]): RunResult => {
  const res = spawnSync('bun', [SCRIPT, ...args], { cwd: repoRoot, encoding: 'utf8' });
  return { status: res.status ?? -1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
};

const tmp = (): string => mkdtempSync(join(tmpdir(), 'buffalo-pages-'));

const tmpMembers = (dir: string, units: string[]): string => {
  const file = join(dir, 'members.json');
  writeFileSync(file, JSON.stringify(units));
  return file;
};

const tmpManifest = (dir: string, units: { unit_id: string; path: string; route: string }[]): string => {
  const manifest = join(dir, 'manifest.yaml');
  writeFileSync(manifest, dumpYaml({ blueprint: 'fixture', units: units.map((u) => ({ ...u, status: 'complete' })) }));
  return manifest;
};

const MISFIT_RE = /^PAGE_DATA_MISFIT\s+([A-Z_]+)\s+(\S+)\s+(\S+?):(\d+)(?:\s+(\S+))?/;
const parseMisfits = (out: string): { code: string; page: string; file: string; line: number; section?: string }[] =>
  out.split('\n').flatMap((l) => {
    const m = l.match(MISFIT_RE);
    return m === null ? [] : [{ code: m[1]!, page: m[2]!, file: m[3]!, line: Number(m[4]), section: m[5] }];
  });

const NON_COPY = new Set([
  'href', 'phoneHref', 'src', 'alt', 'slot', 'width', 'height', 'candidates',
  'treatment', 'source', 'media_path', 'thumbnail', 'ordered',
  'sectionId', 'component', 'parseStatus', 'pageType', 'variant', 'shape',
]);

type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

const copyScalars = (record: { [k: string]: JsonValue }): string[] =>
  Object.entries(record)
    .filter(([k, v]) => !NON_COPY.has(k) && typeof v === 'string' && v.trim() !== '')
    .map(([, v]) => v as string);

const leavesOf = (value: JsonValue): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(leavesOf);
  if (value !== null && typeof value === 'object') {
    const scalars = copyScalars(value as { [k: string]: JsonValue });
    const nested = Object.entries(value as { [k: string]: JsonValue })
      .filter(([k, v]) => !NON_COPY.has(k) && (Array.isArray(v) || (v !== null && typeof v === 'object')))
      .flatMap(([, v]) => leavesOf(v as JsonValue));
    return [[...scalars, ...nested].join(' ')];
  }
  return [];
};

const containsNorm = (haystack: string, needle: string): boolean => {
  const h = ' ' + normalizeText(haystack) + ' ';
  const n = ' ' + normalizeText(needle) + ' ';
  return n.trim() !== '' && h.includes(n);
};

const writerSections = (file: string): Map<string, string[]> => {
  const out = new Map<string, string[]>();
  let current: string | null = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const start = line.match(/^<!-- section: ([a-z0-9-]+) -->$/);
    if (start !== null) { current = start[1]!; out.set(current, []); continue; }
    if (line === '<!-- METADATA -->' || /^<!-- \/section -->$/.test(line)) { current = null; continue; }
    if (current !== null) out.get(current)!.push(line);
  }
  return out;
};

const unitLine = (raw: string): string | null => {
  const t = raw.trim();
  if (t === '' || t.startsWith('<!--')) return null;
  const s = t.replace(/^#{1,6}\s+/, '').replace(/^\d+[.)]\s+|^[-*+]\s+/, '').replace(/^>\s*/, '').trim();
  return s === '' ? null : s;
};

// The derived data's sections map, whichever envelope level it sits at.
const dataSections = (data: Record<string, unknown>): Record<string, Record<string, unknown>> =>
  (data.sections ?? {}) as Record<string, Record<string, unknown>>;

const boundPropsOf = (section: Record<string, unknown>): string[] => {
  const binding = section.binding as { props?: Record<string, unknown> } | undefined;
  const props = binding?.props ?? {};
  return Object.entries(props)
    .filter(([, v]) => {
      const ref = (v as { ref?: unknown } | null)?.ref;
      return typeof ref === 'string' || Array.isArray(ref);
    })
    .map(([k]) => k);
};

const customArgs = (page: string, membersFile: string): string[] => [
  '--family', 'pages',
  '--composition', join(COMPOSITIONS, 'custom', page + '.json'),
  '--members', membersFile,
  '--writer-manifest', join(WRITER, 'manifest.yaml'),
  '--writer', WRITER,
];

describe('custom pages: check mode', () => {
  for (const page of CUSTOM_PAGES) {
    test(page, () => {
      const dir = tmp();
      const res = run([...customArgs(page, tmpMembers(dir, [page])), '--check']);
      const out = res.stdout + '\n' + res.stderr;
      const wanted = expectedCustom.misfits.filter((m) => m.member === page);
      if (wanted.length === 0) {
        expect(res.status).toBe(0);
      } else {
        expect(res.status).not.toBe(0);
      }
      const misfits = parseMisfits(out);
      const reported = misfits.map((m) => `${m.page}|${m.code}|${m.file}:${m.line}|${m.section}`).sort();
      const locked = wanted.map((m) => `${m.member}|${m.code}|${m.file_line}|${m.section}`).sort();
      expect(reported).toEqual(locked);
      for (const m of misfits) {
        const path = join(WRITER, m.file);
        expect(existsSync(path)).toBe(true);
        expect(m.line).toBeGreaterThanOrEqual(1);
        expect(m.line).toBeLessThanOrEqual(readFileSync(path, 'utf8').split('\n').length);
      }
    });
  }
});

describe('custom pages: write mode', () => {
  for (const page of [...customDerived].sort()) {
    test(page, () => {
      const dir = tmp();
      const res = run([
        ...customArgs(page, tmpMembers(dir, [page])),
        '--out', dir,
        '--site-media-map', join(FIXTURE, 'site-media-map.json'),
        '--component-map', join(FIXTURE, '_component-map.json'),
        '--assignment-manifest', join(COMPOSITIONS, 'assignment-manifest.json'),
        '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
      ]);
      expect(res.status).toBe(0);
      const dataPath = join(dir, 'src/data/pages', page + '.json');
      expect(existsSync(dataPath)).toBe(true);
      const data = JSON.parse(readFileSync(dataPath, 'utf8')) as Record<string, unknown>;
      expect(data.slug).toBe(page);
      expect(typeof data.route).toBe('string');
      expect(data.pageType).toBe('CUSTOM');
      const meta = data.meta as { title?: unknown; description?: unknown } | undefined;
      expect(typeof meta?.title).toBe('string');
      expect(typeof meta?.description).toBe('string');

      const composition = JSON.parse(
        readFileSync(join(COMPOSITIONS, 'custom', page + '.json'), 'utf8')) as {
          sections: Record<string, unknown>[];
        };
      const sections = dataSections(data);
      const manifest = loadWriterManifest(join(WRITER, 'manifest.yaml'));
      const writerPath = manifest.units.find((u) => u.unit_id === page)?.path;
      expect(typeof writerPath).toBe('string');
      const pageSections = writerSections(join(WRITER, writerPath!));

      for (const section of composition.sections) {
        const cid = ((section.binding as { consumer_id?: string } | undefined)?.consumer_id)
          ?? (section.consumer as string | undefined);
        expect(cid, `composition section order=${String(section.order)} carries a consumer id`).not.toBeUndefined();
        const entry = sections[cid!];
        expect(entry, `data.sections[${cid!}] missing`).toBeDefined();
        expect(entry.sectionId).toBe(cid);
        expect(typeof entry.component).toBe('string');

        const bound = boundPropsOf(section);
        if (bound.length === 0) continue;
        const leaves = bound.flatMap((p) => {
          const v = entry[p] as JsonValue | undefined;
          return v === undefined ? [] : leavesOf(v);
        });
        const source = ((section.binding as { sources?: string[] } | undefined)?.sources ?? []);
        for (const writerSource of source) {
          const body = pageSections.get(writerSource);
          if (body === undefined) continue;
          for (const raw of body) {
            const u = unitLine(raw);
            if (u === null) continue;
            const hit = leaves.filter((leaf) => containsNorm(leaf, u)).length;
            expect(hit, `${page}/${writerSource} line "${u.slice(0, 60)}" lands in ${cid}`).toBeGreaterThanOrEqual(1);
          }
        }
      }

      // normalizePage identity: derivation output is already reader-stable.
      const normalized = normalizePage(data) as { sections: Record<string, Record<string, unknown>> };
      const masked = {
        ...normalized,
        sections: Object.fromEntries(
          Object.entries(normalized.sections).map(([key, entry]) => [
            key,
            Object.fromEntries(
              Object.entries(entry).filter(([k, v]) => !(k === 'blocks' && Array.isArray(v) && v.length === 0)),
            ),
          ]),
        ),
      };
      expect(masked).toEqual(data);
    });
  }

  test('about-us client-gallery merges H3 text with folded images by position', () => {
    const dir = tmp();
    const res = run([
      ...customArgs('about-us', tmpMembers(dir, ['about-us'])),
      '--out', dir,
      '--site-media-map', join(FIXTURE, 'site-media-map.json'),
      '--component-map', join(FIXTURE, '_component-map.json'),
      '--assignment-manifest', join(COMPOSITIONS, 'assignment-manifest.json'),
      '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
    ]);
    expect(res.status).toBe(0);
    const data = JSON.parse(readFileSync(join(dir, 'src/data/pages/about-us.json'), 'utf8')) as Record<string, unknown>;
    const gallery = dataSections(data)['client-gallery'];
    expect(gallery).toBeDefined();
    const photos = gallery.photos as Record<string, unknown>[];
    const images = gallery.images as Record<string, unknown>[];
    expect(Array.isArray(photos) && photos.length).toBe(4);
    expect(Array.isArray(images) && images.length).toBe(4);
    const headings = ['On the road', 'Outside the house', 'In the basement', 'Suited up'];
    const captions = [
      'Buffalo Exterminators branded service car',
      'Technician placing a bait station along a house foundation',
      'Technician setting a trap along a basement wall',
      'Technician in a protective suit treating along a baseboard',
    ];
    photos.forEach((photo, i) => {
      expect(photo.heading).toBe(headings[i]);
      expect(photo.caption).toBe(captions[i]);
      expect(photo.src).toBe(images[i].src);
      expect(photo.alt).toBe(images[i].alt);
      expect(photo.width).toBe(images[i].width);
      expect(photo.height).toBe(images[i].height);
      expect(photo.candidates).toEqual(images[i].candidates);
    });
  });
});

describe('custom N:1 slicing', () => {
  const writerBody = `---
page_type: custom
slug: sliced
route: /sliced
---

<!-- section: intro -->

## Welcome

### First Topic
First slice.

### Second Topic
Second slice.

<!-- section: detail -->

### Repairs
Detail paragraph.

<!-- METADATA -->
`;
  const n1Composition = (first: string, second: string): Record<string, unknown> => ({
    $schema: 'composition-v1',
    page: '/sliced',
    pageType: 'CUSTOM',
    sections: [
      {
        order: 1,
        component: 'comp-section-content',
        shape: 'body-prose',
        content_mapping: ['intro', 'detail'],
        props: { eyebrow: first },
        binding: {
          consumer_id: 'service-body',
          sources: ['intro', 'detail'],
          component: 'comp-section-content',
          props: { items: { ref: ['intro#first-topic', 'detail'] } },
        },
      },
      {
        order: 2,
        component: 'comp-section-content',
        shape: 'body-prose',
        content_mapping: 'intro',
        props: { eyebrow: second },
        binding: {
          consumer_id: 'intro-again',
          sources: ['intro'],
          component: 'comp-section-content',
          props: {
            heading: { ref: 'intro#welcome@heading' },
            items: { ref: 'intro#second-topic' },
          },
        },
      },
    ],
  });
  const stage = (composition: Record<string, unknown>): { args: string[]; dir: string } => {
    const dir = tmp();
    mkdirSync(join(dir, 'writer', 'custom-pages'), { recursive: true });
    writeFileSync(join(dir, 'writer', 'custom-pages', 'sliced.md'), writerBody);
    const manifest = tmpManifest(join(dir, 'writer'), [
      { unit_id: 'sliced', path: 'custom-pages/sliced.md', route: '/sliced' },
    ]);
    mkdirSync(join(dir, 'compositions'), { recursive: true });
    writeFileSync(join(dir, 'compositions', 'sliced.json'), JSON.stringify(composition));
    return {
      dir,
      args: [
        '--family', 'pages',
        '--composition', join(dir, 'compositions', 'sliced.json'),
        '--members', tmpMembers(dir, ['sliced']),
        '--writer-manifest', manifest,
        '--writer', join(dir, 'writer'),
      ],
    };
  };

  test('one shared source slices into two consumer sections', () => {
    const { args, dir } = stage(n1Composition('First Topic', 'Second Topic'));
    const res = run([...args, '--out', join(dir, 'project'), '--site-media-map', join(FIXTURE, 'site-media-map.json'), '--component-map', join(FIXTURE, '_component-map.json')]);
    expect(res.status).toBe(0);
    const data = JSON.parse(readFileSync(join(dir, 'project', 'src/data/pages/sliced.json'), 'utf8')) as Record<string, unknown>;
    const sections = dataSections(data);
    expect(sections['service-body']).toBeDefined();
    expect(sections['intro-again']).toBeDefined();
    expect(sections['service-body'].items).toEqual([
      { heading: 'First Topic', content: 'First slice.' },
      { heading: 'Repairs', content: 'Detail paragraph.' },
    ]);
    expect(sections['intro-again'].items).toEqual([
      { heading: 'Second Topic', content: 'Second slice.' },
    ]);
  });

  test('a shared source no heading matches halts N1_SOURCE_UNRESOLVED', () => {
    const { args } = stage(n1Composition('First Topic', 'No Such Heading'));
    const res = run([...args, '--check']);
    expect(res.status).not.toBe(0);
    expect(res.stdout + res.stderr).toContain('N1_SOURCE_UNRESOLVED');
  });
});

describe('custom image fold', () => {
  const stageContact = (mutate: (c: Record<string, unknown>) => void): { args: string[]; dir: string } => {
    const dir = tmp();
    const composition = JSON.parse(readFileSync(join(COMPOSITIONS, 'custom', 'contact.json'), 'utf8')) as Record<string, unknown>;
    mutate(composition);
    mkdirSync(join(dir, 'compositions'), { recursive: true });
    writeFileSync(join(dir, 'compositions', 'contact.json'), JSON.stringify(composition));
    return {
      dir,
      args: [
        '--family', 'pages',
        '--composition', join(dir, 'compositions', 'contact.json'),
        '--members', tmpMembers(dir, ['contact']),
        '--writer-manifest', join(WRITER, 'manifest.yaml'),
        '--writer', WRITER,
        '--out', join(dir, 'project'),
        '--site-media-map', join(FIXTURE, 'site-media-map.json'),
        '--component-map', join(FIXTURE, '_component-map.json'),
        '--assignment-manifest', join(COMPOSITIONS, 'assignment-manifest.json'),
      ],
    };
  };

  test('a custom image with no alt halts IMAGE_ALT_MISSING naming page, section and slot', () => {
    const { args } = stageContact((c) => {
      const sections = c.sections as { images?: Record<string, unknown>[] }[];
      const hero = sections.find((s) => Array.isArray(s.images) && s.images.length > 0)!;
      delete hero.images![0].alt;
    });
    const res = run(args);
    expect(res.status).not.toBe(0);
    const out = res.stdout + res.stderr;
    expect(out).toContain('IMAGE_ALT_MISSING');
    expect(out).toContain('contact');
    expect(out).toContain('hero-minimal');
  });

  test('singular image rule: image alias iff exactly one folded image', () => {
    const IDENTITIES = [
      '/.spec/shared/business/media/web/photos/company/technician-exterior-treatment-66454bbc.webp',
      '/.spec/shared/business/media/web/photos/company/branded-car-47644815.webp',
    ];
    const stage = (images: Record<string, unknown>[]): { args: string[]; out: string } => {
      const dir = tmp();
      const composition = JSON.parse(readFileSync(join(COMPOSITIONS, 'custom', 'services.json'), 'utf8')) as Record<string, unknown>;
      const hero = (composition.sections as Record<string, unknown>[]).find(
        (s) => s.component === 'comp-section-hero-centered')!;
      hero.images = images;
      const assignments = {
        slots: images.map((image, index) => ({
          page: 'services',
          section: 'hero-centered',
          slot: image.slot,
          assigned: { source_identity: IDENTITIES[index] },
        })),
      };
      mkdirSync(join(dir, 'compositions'), { recursive: true });
      writeFileSync(join(dir, 'compositions', 'services.json'), JSON.stringify(composition));
      writeFileSync(join(dir, 'assignments.json'), JSON.stringify(assignments));
      return {
        out: join(dir, 'project'),
        args: [
          '--family', 'pages',
          '--composition', join(dir, 'compositions', 'services.json'),
          '--members', tmpMembers(dir, ['services']),
          '--writer-manifest', join(WRITER, 'manifest.yaml'),
          '--writer', WRITER,
          '--out', join(dir, 'project'),
          '--site-media-map', join(FIXTURE, 'site-media-map.json'),
          '--component-map', join(FIXTURE, '_component-map.json'),
          '--assignment-manifest', join(dir, 'assignments.json'),
          '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
        ],
      };
    };
    const single = stage([{ slot: 'image', media_path: '/media/hero.webp', alt: 'Tech treating a wall base' }]);
    expect(run(single.args).status).toBe(0);
    const singleData = JSON.parse(readFileSync(join(single.out, 'src/data/pages/services.json'), 'utf8')) as Record<string, unknown>;
    const singleHero = dataSections(singleData)['hero-centered']!;
    expect(typeof (singleHero.image as { src?: unknown } | undefined)?.src).toBe('string');
    expect((singleHero.images as unknown[]).length).toBe(1);

    const twin = stage([
      { slot: 'image', media_path: '/media/hero.webp', alt: 'Tech treating a wall base' },
      { slot: 'image-2', media_path: '/media/client-gallery-truck.webp', alt: 'Branded truck' },
    ]);
    expect(run(twin.args).status).toBe(0);
    const twinData = JSON.parse(readFileSync(join(twin.out, 'src/data/pages/services.json'), 'utf8')) as Record<string, unknown>;
    const twinHero = dataSections(twinData)['hero-centered']!;
    expect('image' in twinHero).toBe(false);
    expect((twinHero.images as unknown[]).length).toBe(2);
  });

  test('a gallery photos/images count mismatch halts GALLERY_IMAGE_COUNT', () => {
    const dir = tmp();
    const composition = JSON.parse(readFileSync(join(COMPOSITIONS, 'custom', 'about-us.json'), 'utf8')) as Record<string, unknown>;
    const gallery = (composition.sections as Record<string, unknown>[]).find(
      (s) => s.component === 'comp-section-client-gallery')!;
    (gallery.images as unknown[]).push({ slot: 'photo-5', media_path: '/x.webp', alt: 'extra' });
    mkdirSync(join(dir, 'compositions'), { recursive: true });
    writeFileSync(join(dir, 'compositions', 'about-us.json'), JSON.stringify(composition));
    const res = run([
      '--family', 'pages',
      '--composition', join(dir, 'compositions', 'about-us.json'),
      '--members', tmpMembers(dir, ['about-us']),
      '--writer-manifest', join(WRITER, 'manifest.yaml'),
      '--writer', WRITER,
      '--out', join(dir, 'project'),
      '--site-media-map', join(FIXTURE, 'site-media-map.json'),
      '--component-map', join(FIXTURE, '_component-map.json'),
      '--assignment-manifest', join(COMPOSITIONS, 'assignment-manifest.json'),
    ]);
    expect(res.status).not.toBe(0);
    expect(res.stdout + res.stderr).toContain('GALLERY_IMAGE_COUNT');
  });
});

describe('secondary units', () => {
  for (const unit of ['privacy', 'terms']) {
    test(unit + ' yields {meta, content} with every writer line once', () => {
      const dir = tmp();
      const res = run([
        '--family', 'pages',
        '--kind', 'secondary',
        '--members', tmpMembers(dir, [unit]),
        '--writer-manifest', join(WRITER, 'manifest.yaml'),
        '--writer', WRITER,
        '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
        '--out', dir,
      ]);
      expect(res.status).toBe(0);
      const dataPath = join(dir, 'src/data/pages', unit + '.json');
      expect(existsSync(dataPath)).toBe(true);
      const data = JSON.parse(readFileSync(dataPath, 'utf8')) as Record<string, unknown>;
      expect(data.slug).toBe(unit);
      expect(data.route).toBe('/' + unit);
      expect(data.pageType).toBe('CUSTOM');
      const meta = data.meta as { title?: unknown; description?: unknown } | undefined;
      expect(typeof meta?.title).toBe('string');
      expect(typeof meta?.description).toBe('string');
      const manifest = loadWriterManifest(join(WRITER, 'manifest.yaml'));
      const writerPath = manifest.units.find((u) => u.unit_id === unit)?.path;
      const body: string = readFileSync(join(WRITER, writerPath!), 'utf8')
        .replace(/^---\n[\s\S]*?\n---\n/, '')
        .split('<!-- METADATA -->', 1)[0]!;
      const expected: string = body
        .replace(/^<!-- (?:section: [a-z0-9-]+|\/section) -->\n?/gm, '')
        .replace(/^\n+/, '')
        .trimEnd();
      expect(data.content).toBe(expected);
    });
  }
});

describe('status units', () => {
  const metaMappingPath: string = join(FIXTURE, 'meta-mapping.md');
  const statusArgs = (dir: string, members: string[], metaMapping?: string, writerDir: string = WRITER): string[] => [
    '--family', 'pages',
    '--kind', 'status',
    '--members', tmpMembers(dir, members),
    '--writer-manifest', join(writerDir, 'manifest.yaml'),
    '--writer', writerDir,
    ...(metaMapping !== undefined ? ['--meta-mapping', metaMapping] : []),
    '--out', dir,
  ];

  test('thank-you and form-error write the fixed binding', () => {
    const dir = tmp();
    const lookup: Record<string, { title: string; description: string }> = {};
    for (const [route, row] of parseMetaMapping(readFileSync(metaMappingPath, 'utf8'))) {
      lookup[route] = { title: row.title, description: row.description };
    }
    const res = run(statusArgs(dir, ['thank-you', 'form-error'], metaMappingPath));
    expect(res.status).toBe(0);
    const thankYou = JSON.parse(readFileSync(join(dir, 'src/data/pages/thank-you.json'), 'utf8')) as Record<string, unknown>;
    expect(Object.keys(thankYou).sort()).toEqual(['block', 'derived', 'hero', 'home', 'homeHref', 'meta']);
    expect(thankYou.meta).toEqual(lookup['/thank-you']);
    const hero = thankYou.hero as { title?: unknown; lead?: unknown };
    expect(hero.title).toBe('Thank You, We Received Your Request');
    expect(String(hero.lead)).toContain('within 15 minutes');
    const block = thankYou.block as { heading?: unknown; body?: unknown };
    expect(block.heading).toBe('Call Us');
    expect(String(block.body)).toContain('716-800-2847');
    expect(thankYou.home).toBe('Back to the homepage');
    expect(thankYou.homeHref).toBe('/');

    const formError = JSON.parse(readFileSync(join(dir, 'src/data/pages/form-error.json'), 'utf8')) as Record<string, unknown>;
    expect(formError.meta).toEqual(lookup['/form-error']);
    expect(formError.home).toBe('Try the form again');
    expect(formError.homeHref).toBe('/contact');
    expect(typeof (formError.block as { heading?: unknown }).heading).toBe('string');
  });

  test('a status writer page with one section omits block', () => {
    const dir: string = tmp();
    const writerDir: string = join(dir, 'writer');
    const writerPath: string = 'custom-pages/thank-you.md';
    mkdirSync(join(writerDir, 'custom-pages'), { recursive: true });
    const heroOnly: string = readFileSync(join(WRITER, writerPath), 'utf8')
      .split('<!-- section: location-details -->', 1)[0]!;
    writeFileSync(join(writerDir, writerPath), heroOnly);
    tmpManifest(writerDir, [{ unit_id: 'thank-you', path: writerPath, route: '/thank-you' }]);

    const res: RunResult = run(statusArgs(dir, ['thank-you'], metaMappingPath, writerDir));
    expect(res.status).toBe(0);
    const data: Record<string, JsonValue> = JSON.parse(readFileSync(join(dir, 'src/data/pages/thank-you.json'), 'utf8'));
    expect(Object.keys(data).sort()).toEqual(['derived', 'hero', 'home', 'homeHref', 'meta']);
  });

  test('a status writer page change appears in the next run', () => {
    const dir = tmp();
    const writerDir = join(dir, 'writer');
    mkdirSync(join(writerDir, 'custom-pages'), { recursive: true });
    cpSync(join(WRITER, 'custom-pages', 'thank-you.md'), join(writerDir, 'custom-pages', 'thank-you.md'));
    const manifest = tmpManifest(writerDir, [
      { unit_id: 'thank-you', path: 'custom-pages/thank-you.md', route: '/thank-you' },
    ]);
    const members = tmpMembers(dir, ['thank-you']);
    const args = [
      '--family', 'pages',
      '--kind', 'status',
      '--members', members,
      '--writer-manifest', manifest,
      '--writer', writerDir,
      '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
      '--out', join(dir, 'one'),
    ];
    const first = run(args);
    expect(first.status).toBe(0);
    const page = join(writerDir, 'custom-pages', 'thank-you.md');
    writeFileSync(page, readFileSync(page, 'utf8').replace('## Call Us', '## Reach Us'));
    const second = run(args.map((a) => (a === join(dir, 'one') ? join(dir, 'two') : a)));
    expect(second.status).toBe(0);
    const data = JSON.parse(readFileSync(join(dir, 'two', 'src/data/pages/thank-you.json'), 'utf8')) as Record<string, unknown>;
    expect((data.block as { heading?: unknown }).heading).toBe('Reach Us');
  });

  test('a status unit with no meta row misfits STATUS_META_MISSING naming the route', () => {
    const dir = tmp();
    writeFileSync(join(dir, 'meta-mapping.md'), [
      '## Quick Reference',
      '',
      '| Page URL | Title Tag | Meta Description | H1 |',
      '| --- | --- | --- | --- |',
      '| /form-error | t | d | Your Form Did Not Send |',
      '',
    ].join('\n'));
    const res = run(statusArgs(dir, ['thank-you', 'form-error'], join(dir, 'meta-mapping.md')));
    expect(res.status).not.toBe(0);
    const misfits = parseMisfits(res.stdout + res.stderr);
    expect(misfits.some((m) => m.code === 'STATUS_META_MISSING' && m.page === 'thank-you')).toBe(true);
    expect(res.stdout + res.stderr).toContain('/thank-you');
  });

  test('a member whose route the kind map does not cover halts STATUS_ROUTE_UNMAPPED', () => {
    const dir = tmp();
    const writerDir = join(dir, 'writer');
    mkdirSync(join(writerDir, 'custom-pages'), { recursive: true });
    writeFileSync(join(writerDir, 'custom-pages', 'x.md'), readFileSync(join(WRITER, 'custom-pages', 'thank-you.md'), 'utf8'));
    const manifest = tmpManifest(writerDir, [
      { unit_id: 'x', path: 'custom-pages/x.md', route: '/x' },
    ]);
    const res = run([
      '--family', 'pages',
      '--kind', 'status',
      '--members', tmpMembers(dir, ['x']),
      '--writer-manifest', manifest,
      '--writer', writerDir,
      '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
      '--out', join(dir, 'project'),
    ]);
    expect(res.status).not.toBe(0);
    expect(res.stdout + res.stderr).toContain('STATUS_ROUTE_UNMAPPED');
  });

  test('flag validation: --kind status requires --meta-mapping; --kind + --composition refused', () => {
    const dir = tmp();
    const noMeta = run(statusArgs(dir, ['thank-you']));
    expect(noMeta.status).not.toBe(0);
    expect(noMeta.stderr).toContain('--kind status requires --meta-mapping');
    const both = run([
      '--family', 'pages',
      '--kind', 'status',
      '--composition', join(COMPOSITIONS, 'custom', 'contact.json'),
      '--members', tmpMembers(dir, ['thank-you']),
      '--writer-manifest', join(WRITER, 'manifest.yaml'),
      '--writer', WRITER,
      '--out', dir,
    ]);
    expect(both.status).not.toBe(0);
    expect(both.stderr).toContain('INVALID_INPUT');
  });
});

describe('status-kind module', () => {
  test('maps /thank-you and /form-error only, with no side effects', async () => {
    const mod = await import(STATUS_KIND) as { statusKindForRoute: (route: string) => string | null };
    expect(mod.statusKindForRoute('/thank-you')).toBe('thank-you');
    expect(mod.statusKindForRoute('/thank-you/')).toBe('thank-you');
    expect(mod.statusKindForRoute('/form-error')).toBe('form-error');
    for (const route of ['/404', '/privacy', '/offers/x/thanks', '/contact', '/', 'thank-you']) {
      expect(mod.statusKindForRoute(route), route).toBeNull();
    }
    const source = readFileSync(STATUS_KIND, 'utf8');
    expect(/\bimport\b|\brequire\s*\(|node:fs|process\.env|process\.argv/.test(source)).toBe(false);
    // importers: the generator and the derivation read the one map.
    expect(readFileSync(GENERATOR, 'utf8')).toContain('status-kind');
    expect(readFileSync(SCRIPT, 'utf8')).toContain('status-kind');
  });
});

describe('snapshot fixture integrity', () => {
  test('manifest units[] holds the two status rows and all 18 custom image slots carry alt', () => {
    const manifest = loadWriterManifest(join(WRITER, 'manifest.yaml'));
    const byId = new Map(manifest.units.map((u) => [u.unit_id, u]));
    for (const unit of ['thank-you', 'form-error']) {
      const row = byId.get(unit);
      expect(row, unit).toBeDefined();
      expect(row!.unit_type).toBe('status');
      expect(row!.path).toBe('custom-pages/' + unit + '.md');
      expect(row!.route).toBe('/' + unit);
    }
    let slots = 0;
    for (const name of ['homepage', 'about-us', 'contact', 'locations', 'services', 'commercial-pest-control']) {
      const composition = JSON.parse(readFileSync(join(COMPOSITIONS, 'custom', name + '.json'), 'utf8')) as {
        sections: { images?: Record<string, unknown>[] }[];
      };
      for (const section of composition.sections) {
        for (const image of section.images ?? []) {
          slots += 1;
          expect(typeof image.alt, `${name} image ${String(image.slot)}`).toBe('string');
          expect(String(image.alt).length).toBeGreaterThan(0);
        }
      }
    }
    expect(slots).toBe(18);
  });
});
