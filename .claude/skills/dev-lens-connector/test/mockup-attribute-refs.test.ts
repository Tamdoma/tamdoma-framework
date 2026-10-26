import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import {
  mapMockupReferences,
  mockupDependencyFiles,
  readMockupDependencies,
  MockupDependencyError,
} from '../../_shared/scripts/mockup-dependencies';
import { localAssetRefs } from '../scripts/stage-publish-set';

/**
 * File-reference attribute rule: exact names src, href, poster, action,
 * srcset and xlink:href preceded by whitespace inside a tag, plus data-src
 * on <video> only. Every other attribute, all other data-* included, is
 * neither collected nor rewritten. Proves the issue-395 fix
 * (data-action="consent-settings" suffix-matching action=), the byte-
 * identical rewrite exclusion, the video background contract, the kept
 * results for the kept names, and that localAssetRefs shares the rule.
 */

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function withFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'mockup-attribute-refs-'));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('data-* hook attributes are neither collected nor required to exist', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const index: string = join(variants, 'index.html');
    write(index, `<html><body>
      <button data-action="missing/consent-settings">x</button>
      <div data-href="missing/page" data-src="missing/div-src.png" data-poster="missing/poster.png" data-srcset="missing/a.png 1x" formaction="missing/form-target"></div>
    </body></html>`);
    expect(() => mockupDependencyFiles(index, variants)).not.toThrow();
    expect(readMockupDependencies(index, variants).map((dep) => relative(variants, dep.path))).toEqual(['index.html']);
  });
});

test('mapMockupReferences leaves non-video data-* byte-identical while rewriting src and <video data-src>', (): void => {
  const seen: string[] = [];
  const out: string = mapMockupReferences(
    `<html><body>
      <img src="/img/x.png">
      <video data-src="/videos/v.mp4"></video>
      <div data-src="/img/not-video.png" data-href="/x/" data-action="act" data-poster="/p.png" data-srcset="/a.png 1x"></div>
    </body></html>`,
    '.html',
    (ref: string): string => {
      seen.push(ref);
      return 'M(' + ref + ')';
    },
  );
  expect(out).toContain('src="M(/img/x.png)"');
  expect(out).toContain('data-src="M(/videos/v.mp4)"');
  expect(out).toContain('data-src="/img/not-video.png"');
  expect(out).toContain('data-href="/x/"');
  expect(out).toContain('data-action="act"');
  expect(out).toContain('data-poster="/p.png"');
  expect(out).toContain('data-srcset="/a.png 1x"');
  expect(seen).toEqual(['/img/x.png', '/videos/v.mp4']);
});

test('<video data-src> is collected as a dependency and staged by localAssetRefs', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    write(join(variants, 'index.html'), '<video data-src="assets/videos/clip.mp4"></video>');
    write(join(variants, 'assets/videos/clip.mp4'), 'binary');
    const present = readMockupDependencies(join(variants, 'index.html'), variants).find(
      (dep) => dep.path === join(variants, 'assets/videos/clip.mp4'),
    );
    expect(present?.status).toBe('present');
    expect(localAssetRefs(readFileSync(join(variants, 'index.html'), 'utf8'), variants, variants).staged).toEqual([
      'assets/videos/clip.mp4',
    ]);
    const missing: string = join(root, 'missing');
    write(join(missing, 'index.html'), '<video data-src="assets/videos/clip.mp4"></video>');
    const absent = readMockupDependencies(join(missing, 'index.html'), missing).find(
      (dep) => dep.path === join(missing, 'assets/videos/clip.mp4'),
    );
    expect(absent?.status).toBe('missing');
  });
});

test('src, href, poster, action, srcset and xlink:href keep collection, navigation and UNRESOLVED behavior', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const index: string = join(variants, 'index.html');
    write(index, `<html><head>
      <link href="style.css" rel="stylesheet">
      <link href="missing/canonical-target" rel="canonical">
    </head><body>
      <img src="img.png" srcset="img.png 1x, img2.png 2x">
      <video poster="poster.png"></video>
      <svg><use xlink:href="icons.svg#i"/></svg>
      <a href="missing/nav-page">nav</a>
      <form action="missing/submit-target"></form>
    </body></html>`);
    for (const asset of ['style.css', 'img.png', 'img2.png', 'poster.png', 'icons.svg']) write(join(variants, asset), 'x');
    expect(() => mockupDependencyFiles(index, variants)).not.toThrow();
    const collected: string[] = readMockupDependencies(index, variants)
      .map((dep) => relative(variants, dep.path))
      .filter((path) => path !== 'index.html');
    expect(collected).toEqual(['icons.svg', 'img.png', 'img2.png', 'poster.png', 'style.css']);
    const broken: string = join(variants, 'broken.html');
    write(broken, '<img src="missing.png">');
    let code: string | undefined;
    try {
      mockupDependencyFiles(broken, variants);
    } catch (error) {
      code = error instanceof MockupDependencyError ? error.code : 'other';
    }
    expect(code).toBe('UNRESOLVED');
  });
});

test('localAssetRefs returns neither data-href nor data-action in staged or skipped', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const index: string = join(variants, 'index.html');
    write(index, '<div data-href="/x/" data-action="consent-settings"></div>');
    write(join(variants, 'consent-settings'), '');
    const refs: { staged: string[]; skipped: string[] } = localAssetRefs(
      readFileSync(index, 'utf8'),
      variants,
      variants,
    );
    expect(refs.staged).toEqual([]);
    expect(refs.skipped).toEqual([]);
  });
});

test('collection and staging agree on the attribute set', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const index: string = join(variants, 'index.html');
    write(index, `<html><head><link href="r2.css" rel="stylesheet"></head><body>
      <img src="r1.png" srcset="r5.png 1x">
      <video poster="r3.png" data-src="r4.mp4"></video>
      <svg><use xlink:href="r6.svg#x"/></svg>
      <div data-href="r7" data-action="r8" data-src="r9" data-poster="r10" data-srcset="r11 1x" formaction="r12"></div>
    </body></html>`);
    for (const asset of ['r1.png', 'r2.css', 'r3.png', 'r4.mp4', 'r5.png', 'r6.svg', 'r7', 'r8', 'r9', 'r10', 'r11', 'r12'])
      write(join(variants, asset), 'x');
    const collected: string[] = readMockupDependencies(index, variants)
      .map((dep) => relative(variants, dep.path))
      .filter((path) => path !== 'index.html');
    const staged: string[] = localAssetRefs(readFileSync(index, 'utf8'), variants, variants).staged;
    expect(staged).toEqual(collected);
    expect(collected).toEqual(['r1.png', 'r2.css', 'r3.png', 'r4.mp4', 'r5.png', 'r6.svg']);
  });
});
