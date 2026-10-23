/**
 * Criterion tests for the photo emission core: photos.schema.json,
 * listPhotoTargets, readImageDimensions/validatePhotoEntries, renderPage
 * placement emission, and byte-identical no-photo output.
 */

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

import {
  PhotoHalt,
  readImageDimensions,
  validatePhotoEntries,
  type PhotoEntry
} from '../scripts/photo-image';
import { listPhotoTargets } from '../scripts/photo-targets';
import { markdownBodyToHtml, parseBodyBlocks, renderPage } from '../scripts/render-page';
import type { PageContext, PageSource } from '../templates/context';

const HERE = dirname(fileURLToPath(import.meta.url));

const ctx: PageContext = {
  siteId: 'site-photo-test',
  siteUrl: 'https://photo-fixture.example',
  businessName: 'Fixture Plumbing',
  clientLink: { url: 'https://client.example/', text: 'client.example' },
  nav: [{ urlPath: '/', title: 'Home', depth: 0 }],
  chrome: {
    menuLabel: 'Menu',
    footerLine: 'Photo fixture footer.',
    strapline: null,
    notFound: { heading: 'Not found', body: 'Missing page.', returnLink: 'Return home' }
  },
  contactUrlPath: '/contact',
  chromePlan: { headerBehaviour: 'static', mobileMenu: 'drawer' },
  assignment: { header_nav: 'brand-left', hero: 'hero-lede', hierarchy: 'standard', columns: 'single', footer: 'single-line' },
  assets: { stylesheet: '/assets/site.x.css', background: '/assets/bg.x.svg', ogCard: '/assets/og.x.svg', favicon: '/favicon.png' },
  rendererVersion: '1.0.0'
};

const bodyMarkdown = [
  'Intro paragraph about services.',
  '',
  '## Repairs',
  '',
  'We fix leaks fast. See [pricing](https://x.example/pricing).',
  '',
  '- Drain clearing',
  '- Pipe repair',
  '',
  '## Installations',
  '',
  'New fixtures installed same day.',
  '',
  'A closing line.'
].join('\n');

const source: PageSource = {
  urlPath: '/services',
  title: 'Services',
  metaDescription: 'All services we offer.',
  pageKind: 'service',
  depth: 1,
  parentUrlPath: '/',
  bodyMarkdown,
  schemaGraph: [],
  noindex: false
};

// ---------- byte fixtures (headers only; pixel data is never parsed) ----------

/** Minimal JPEG carrying one SOF0 segment with the given dimensions. */
function jpegBytes(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x10, // APP0, length 16
    0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, // JFIF payload (14 bytes)
    0xff, 0xc0, 0x00, 0x11, // SOF0, length 17
    0x08, (height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01
  ]);
}

/** Minimal lossy WebP (VP8) with the given dimensions. */
function webpVp8Bytes(width: number, height: number): Uint8Array {
  const frame = new Uint8Array(20);
  // frame tag (3), start code (3), width+scale (2), height+scale (2)
  frame[3] = 0x9d; frame[4] = 0x01; frame[5] = 0x2a;
  frame[6] = width & 0xff; frame[7] = (width >> 8) & 0xff;
  frame[8] = height & 0xff; frame[9] = (height >> 8) & 0xff;
  const riffSize = 4 + 8 + frame.length;
  const out = new Uint8Array(12 + 8 + frame.length);
  out.set([0x52, 0x49, 0x46, 0x46, riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
  out.set([0x56, 0x50, 0x38, 0x20, frame.length & 0xff, (frame.length >> 8) & 0xff, 0, 0], 12);
  out.set(frame, 20);
  return out;
}

/** Minimal lossless WebP (VP8L) with the given dimensions. */
function webpVp8lBytes(width: number, height: number): Uint8Array {
  const w = width - 1, h = height - 1;
  const payload = new Uint8Array([
    0x2f,
    w & 0xff,
    ((w >> 8) & 0x3f) | ((h & 0x03) << 6),
    (h >> 2) & 0xff,
    ((h >> 10) & 0x0f) << 4
  ]);
  const riffSize = 4 + 8 + payload.length;
  const out = new Uint8Array(12 + 8 + payload.length);
  out.set([0x52, 0x49, 0x46, 0x46, riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
  out.set([0x56, 0x50, 0x38, 0x4c, payload.length & 0xff, (payload.length >> 8) & 0xff, 0, 0], 12);
  out.set(payload, 20);
  return out;
}

/** Minimal extended WebP (VP8X) with the given dimensions. */
function webpVp8xBytes(width: number, height: number): Uint8Array {
  const w = width - 1, h = height - 1;
  const payload = new Uint8Array(10);
  payload[4] = w & 0xff; payload[5] = (w >> 8) & 0xff; payload[6] = (w >> 16) & 0xff;
  payload[7] = h & 0xff; payload[8] = (h >> 8) & 0xff; payload[9] = (h >> 16) & 0xff;
  const riffSize = 4 + 8 + payload.length;
  const out = new Uint8Array(12 + 8 + payload.length);
  out.set([0x52, 0x49, 0x46, 0x46, riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
  out.set([0x56, 0x50, 0x38, 0x58, 10, 0, 0, 0], 12);
  out.set(payload, 20);
  return out;
}

// ---------- criterion 1: photos.schema.json ----------

describe('photos.schema.json', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(
    JSON.parse(readFileSync(join(HERE, '..', 'schemas', 'photos.schema.json'), 'utf8'))
  );

  const entry: PhotoEntry = {
    file: 'kitchen.jpg',
    page: 'services',
    placement: 'inline',
    target: '1:after',
    decorative: false,
    alt: 'A repaired kitchen drain.'
  };

  test('accepts a valid photos.json', () => {
    const doc = {
      _schema_version: '1.0.0',
      entries: [entry, { ...entry, file: 'van.webp', placement: 'hero-image', target: 'hero', decorative: true, alt: '' }],
      _content_hashes: { services: 'a'.repeat(64) }
    };
    expect(validate(doc)).toBe(true);
  });

  test('rejects an unknown placement', () => {
    const doc = {
      _schema_version: '1.0.0',
      entries: [{ ...entry, placement: 'sidebar' }],
      _content_hashes: { services: 'a'.repeat(64) }
    };
    expect(validate(doc)).toBe(false);
  });

  test('rejects a missing alt on a non-decorative entry', () => {
    const { alt: _alt, ...noAlt } = entry;
    const doc = {
      _schema_version: '1.0.0',
      entries: [noAlt],
      _content_hashes: { services: 'a'.repeat(64) }
    };
    expect(validate(doc)).toBe(false);
  });

  test('rejects an extra entry key', () => {
    const doc = {
      _schema_version: '1.0.0',
      entries: [{ ...entry, caption: 'extra' }],
      _content_hashes: { services: 'a'.repeat(64) }
    };
    expect(validate(doc)).toBe(false);
  });
});

// ---------- criterion 2: listPhotoTargets ----------

function makeSiteRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'photo-targets-'));
  const pagesDir = join(root, '04-content', 'pages');
  mkdirSync(pagesDir, { recursive: true });
  writeFileSync(
    join(pagesDir, 'services.md'),
    [
      '---',
      'slug: services',
      'kind: service',
      'url_path: /services',
      'title: Services',
      'meta_description: All services.',
      '---',
      '',
      bodyMarkdown
    ].join('\n')
  );
  return root;
}

describe('listPhotoTargets', () => {
  test('returns hero, data-section ids and block indexes from the render-page parse', () => {
    const root = makeSiteRoot();
    try {
      const catalog = listPhotoTargets(root, 'services');
      expect(catalog.hero).toBe(true);
      expect(catalog.sections).toEqual([
        { id: 'repairs', hasText: true },
        { id: 'installations', hasText: true }
      ]);
      expect(catalog.blocks.length).toBe(7);
      for (const [index, block] of catalog.blocks.entries()) {
        expect(block.index).toBe(index);
        expect(block.excerptHash).toMatch(/^[0-9a-f]{64}$/);
      }
      expect(new Set(catalog.blocks.map((block) => block.excerptHash)).size).toBe(7);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('halts PHOTO_TARGET_UNRESOLVED for an unknown slug', () => {
    const root = makeSiteRoot();
    try {
      expect(() => listPhotoTargets(root, 'nope')).toThrow(PhotoHalt);
      try {
        listPhotoTargets(root, 'nope');
      } catch (error) {
        expect((error as PhotoHalt).code).toBe('PHOTO_TARGET_UNRESOLVED');
        expect((error as PhotoHalt).message).toContain('nope');
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------- criterion 3: readImageDimensions + validatePhotoEntries ----------

describe('readImageDimensions', () => {
  test('reads JPEG SOF dimensions', () => {
    expect(readImageDimensions(jpegBytes(800, 600), 'jpg')).toEqual({ width: 800, height: 600 });
    expect(readImageDimensions(jpegBytes(1600, 1), '.jpeg')).toEqual({ width: 1600, height: 1 });
  });

  test('reads WebP VP8, VP8L and VP8X dimensions', () => {
    expect(readImageDimensions(webpVp8Bytes(640, 480), 'webp')).toEqual({ width: 640, height: 480 });
    expect(readImageDimensions(webpVp8lBytes(300, 200), '.webp')).toEqual({ width: 300, height: 200 });
    expect(readImageDimensions(webpVp8xBytes(1024, 768), 'webp')).toEqual({ width: 1024, height: 768 });
  });

  test('halts PHOTO_ENTRY_INVALID on truncated or foreign bytes', () => {
    for (const [bytes, ext] of [
      [new Uint8Array([0xff, 0xd8, 0xff]), 'jpg'],
      [new Uint8Array(40).fill(0x42), 'webp'],
      [jpegBytes(10, 10), 'webp']
    ] as const) {
      try {
        readImageDimensions(bytes, ext);
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(PhotoHalt);
        expect((error as PhotoHalt).code).toBe('PHOTO_ENTRY_INVALID');
      }
    }
  });
});

describe('validatePhotoEntries', () => {
  const catalog = {
    hero: true,
    sections: [{ id: 'repairs', hasText: true }],
    blocks: [{ index: 0, excerptHash: 'a'.repeat(64) }, { index: 1, excerptHash: 'b'.repeat(64) }]
  };
  const files = new Map<string, Uint8Array>([['kitchen.jpg', jpegBytes(800, 600)]]);
  const file = (name: string): Uint8Array | null => files.get(name) ?? null;
  const opts = { siteId: 'site-photo-test', page: '/services', file };

  const entryOf = (over: Partial<PhotoEntry>): PhotoEntry => ({
    file: 'kitchen.jpg',
    page: 'services',
    placement: 'inline',
    target: '0:after',
    decorative: false,
    alt: 'A repaired kitchen drain.',
    ...over
  });

  function haltOf(entries: PhotoEntry[]): { code: string; message: string } {
    try {
      validatePhotoEntries(entries, catalog, opts);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PhotoHalt);
      return { code: (error as PhotoHalt).code, message: (error as Error).message };
    }
    throw new Error('unreachable');
  }

  test('accepts valid entries for every placement', () => {
    validatePhotoEntries(
      [
        entryOf({ placement: 'hero-background', target: 'hero' }),
        entryOf({ placement: 'hero-image', target: 'hero' }),
        entryOf({ placement: 'section-background', target: 'repairs' }),
        entryOf({ placement: 'inline', target: '1:before' }),
        entryOf({ decorative: true, alt: '' })
      ],
      catalog,
      opts
    );
  });

  test('halts PHOTO_TARGET_UNRESOLVED naming site, page and file on bad targets', () => {
    for (const entry of [
      entryOf({ placement: 'section-background', target: 'no-such-section' }),
      entryOf({ placement: 'inline', target: '9:after' }),
      entryOf({ placement: 'inline', target: '0:middle' }),
      entryOf({ placement: 'hero-image', target: 'repairs' })
    ]) {
      const halt = haltOf([entry]);
      expect(halt.code).toBe('PHOTO_TARGET_UNRESOLVED');
      expect(halt.message).toContain('site-photo-test');
      expect(halt.message).toContain('/services');
      expect(halt.message).toContain('kitchen.jpg');
    }
  });

  test('halts PHOTO_ENTRY_INVALID on bad format, oversize and empty alt', () => {
    const png = entryOf({ file: 'chart.png' });
    expect(haltOf([png]).code).toBe('PHOTO_ENTRY_INVALID');

    files.set('big.jpg', jpegBytes(1601, 10));
    const big = haltOf([entryOf({ file: 'big.jpg' })]);
    expect(big.code).toBe('PHOTO_ENTRY_INVALID');
    expect(big.message).toContain('1600');

    const noAlt = haltOf([entryOf({ alt: '   ' })]);
    expect(noAlt.code).toBe('PHOTO_ENTRY_INVALID');

    const missing = haltOf([entryOf({ file: 'absent.jpg' })]);
    expect(missing.code).toBe('PHOTO_ENTRY_INVALID');
    expect(missing.message).toContain('absent.jpg');
  });
});

// ---------- criterion 4: placement emission ----------

describe('photo emission', () => {
  const photo = (over: Record<string, unknown>) => ({
    page: '/services',
    placement: 'inline' as const,
    target: '0:after',
    href: '/assets/p.abc.jpg',
    width: 800,
    height: 600,
    loading: 'lazy' as const,
    alt: 'A photo.',
    decorative: false,
    ...over
  });

  test('hero-background emits a prioritized hero-bg img and wraps hero text in hero-scrim', () => {
    const html = renderPage(
      { ...ctx, photos: [photo({ placement: 'hero-background', target: 'hero', loading: 'eager' })] },
      source,
      new Map()
    ).page.html;
    const heroMatch = html.match(/<section class="hero[^"]*"[^>]*>([\s\S]*?)<\/section>/);
    expect(heroMatch).not.toBeNull();
    expect(heroMatch?.[0]).toContain('hero-has-photo');
    expect(heroMatch?.[0]).toContain('<img class="hero-bg" src="/assets/p.abc.jpg"');
    expect(heroMatch?.[0]).toContain('fetchpriority="high"');
    expect(heroMatch?.[0]).not.toContain('background-image');
    expect(heroMatch?.[0]).not.toContain('bg-surface-card');
    expect(heroMatch?.[0]).toContain('hero-scrim');
    expect(heroMatch?.[0]).toContain('<h1 class="text-role-heading">Services</h1>');
  });

  test('hero-image emits an eager img inside the hero', () => {
    const html = renderPage(
      { ...ctx, photos: [photo({ placement: 'hero-image', target: 'hero', loading: 'eager' })] },
      source,
      new Map()
    ).page.html;
    const heroMatch = html.match(/<section class="hero[^"]*"[^>]*>([\s\S]*?)<\/section>/);
    expect(heroMatch?.[0]).toContain('<img class="hero-photo" src="/assets/p.abc.jpg"');
    expect(heroMatch?.[0]).toContain('width="800"');
    expect(heroMatch?.[0]).toContain('height="600"');
    expect(heroMatch?.[0]).toContain('loading="eager"');
    expect(heroMatch?.[0]).toContain('alt="A photo."');
  });

  test('section-background wraps the named section in a data-section element with the image', () => {
    const html = renderPage(
      { ...ctx, photos: [photo({ placement: 'section-background', target: 'repairs', href: '/assets/sec.abc.webp' })] },
      source,
      new Map()
    ).page.html;
    const sectionMatch = html.match(/<section data-section="repairs"[^>]*>([\s\S]*?)<\/section>/);
    expect(sectionMatch).not.toBeNull();
    expect(sectionMatch?.[0]).toContain("url('/assets/sec.abc.webp')");
    expect(sectionMatch?.[0]).toContain('bg-surface-card');
    expect(sectionMatch?.[0]).toContain('We fix leaks fast.');
    // untargeted sections get no wrapper
    expect(html).not.toContain('data-section="installations"');
  });

  test('cards preserves section-background photos and inline figures', () => {
    const html = renderPage(
      {
        ...ctx,
        assignment: { ...ctx.assignment, columns: 'cards' },
        photos: [
          photo({ placement: 'section-background', target: 'repairs', href: '/assets/sec.abc.webp' }),
          photo({ target: '2:before' })
        ]
      },
      source,
      new Map()
    ).page.html;
    expect(html).toContain("background-image: url('/assets/sec.abc.webp')");
    expect(html).toContain('data-section="repairs"');
    expect(html).toContain('body-card bg-surface-card');
    expect(html).toContain('<figure class="photo-inline">');
    expect(html).toContain('src="/assets/p.abc.jpg"');
    expect(html).toContain('We fix leaks fast.');
  });

  test('inline places a lazy figure before or after the named block', () => {
    const after = renderPage(
      { ...ctx, photos: [photo({ target: '0:after', alt: 'Intro photo.' })] },
      source,
      new Map()
    ).page.html;
    const afterIdx = after.indexOf('<figure');
    expect(afterIdx).toBeGreaterThan(-1);
    expect(after.indexOf('Intro paragraph about services.')).toBeLessThan(afterIdx);
    expect(after).toContain('loading="lazy"');
    expect(after).toContain('alt="Intro photo."');
    const beforeNext = after.indexOf('<h2 class="text-role-heading" id="repairs">Repairs</h2>');
    expect(afterIdx).toBeLessThan(beforeNext);

    const before = renderPage(
      { ...ctx, photos: [photo({ target: '4:before' })] },
      source,
      new Map()
    ).page.html;
    const figureIdx = before.indexOf('<figure');
    const headingIdx = before.indexOf('<h2 class="text-role-heading" id="installations">Installations</h2>');
    expect(figureIdx).toBeGreaterThan(-1);
    expect(figureIdx).toBeLessThan(headingIdx);
  });

  test('decorative entries render alt=""', () => {
    const html = renderPage(
      { ...ctx, photos: [photo({ placement: 'hero-image', target: 'hero', loading: 'eager', decorative: true, alt: '' })] },
      source,
      new Map()
    ).page.html;
    expect(html).toContain('alt=""');
  });
});

// ---------- criterion 5: byte-identical no-photo output ----------

describe('no-photo output', () => {
  test('a page with no photos matches the committed pre-change render', () => {
    const expected = readFileSync(join(HERE, 'fixtures', 'no-photos-page.html'), 'utf8');
    const html = renderPage(ctx, source, new Map()).page.html;
    expect(html).toBe(expected);
    const htmlEmpty = renderPage({ ...ctx, photos: [] }, source, new Map()).page.html;
    expect(htmlEmpty).toBe(expected);
  });

  test('block splitting is byte-identical to single-pass markdown render', () => {
    const joined = parseBodyBlocks(bodyMarkdown)
      .map((block) => block.html)
      .join('');
    expect(joined).toBe(markdownBodyToHtml(bodyMarkdown));
  });
});
