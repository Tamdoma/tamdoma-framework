import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { selectedArtifactDeps, readActiveSet } from '../../_shared/scripts/active-set';
import { galleryVariantFiles } from '../scripts/generate-gallery';
import { intendedHtmlFiles } from '../scripts/stage-publish-set';
import { stageImport, type ImportResult } from '../../../workflow/scripts/lib/mockup-import';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';

const repo: string = process.cwd();

const REQUIRED_BRAND_TOKENS = {
  accent: '#2f6fed',
  on_accent: '#ffffff',
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#172033',
  font_family: 'ui-sans-serif, system-ui, sans-serif'
};

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function writePresentation(path: string): string {
  write(path, JSON.stringify({ brand_tokens: REQUIRED_BRAND_TOKENS }));
  return path;
}

function withFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'selection-publish-'));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('round-1 publication inputs equal the declared set, including missing outputs and excluding stray HTML', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const state: string = join(root, 'absent-state.md');
    write(join(variants, '_variant-assignments.yaml'), 'variants:\n  - {id: variant-01, path: variant-01-a.html}\n  - {id: variant-02, path: variant-02-b.html}\n  - {id: variant-03, path: variant-03-c.html}\n');
    write(join(variants, 'variant-01-a.html'), '<html>one</html>');
    write(join(variants, 'variant-03-c.html'), '<html>three</html>');
    write(join(variants, 'variant-99-stray.html'), '<html>stray</html>');
    const expected: string[] = readActiveSet({ variantsDir: variants, statePath: state }).artifacts.map((artifact) => artifact.path);
    expect(galleryVariantFiles(variants, state)).toEqual(expected);
    expect(intendedHtmlFiles(variants, 1, state)).toEqual(expected);
    const presentation: string = writePresentation(join(root, 'presentation.json'));
    const generated: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts'), '--variants-dir', variants, '--title', 'Fixture', '--round', '1', '--state', state, '--presentation', presentation], { encoding: 'utf8' });
    expect(generated.status).toBe(0);
    const html: string = readFileSync(join(variants, 'index.html'), 'utf8');
    expect(html).toContain('variant-02-b.html');
    expect(html).not.toContain('variant-99-stray.html');
  });
});


test('imported CSS and module dependencies are hashed and staged transitively', (): void => {
  withFixture((root: string): void => {
    const source: string = join(root, 'outside');
    const variants: string = join(root, 'mockups');
    mkdirSync(variants);
    write(join(source, 'index.html'), '<link href="css/main.css"><script type="module" src="js/app.js"></script>');
    write(join(source, 'css/main.css'), 'body{background:url(../img/bg.svg?v=1#x)}');
    write(join(source, 'img/bg.svg'), '<svg/>');
    write(join(source, 'js/app.js'), 'import "./dep.js";');
    write(join(source, 'js/dep.js'), 'export const x=1;');
    const imported: ImportResult = stageImport(join(source, 'index.html'), source, variants);
    const artifact: string = relative(variants, imported.artifactAbs);
    const prefix: string = dirname(artifact);
    const dependencies: Array<{ path: string; sha256: string }> = selectedArtifactDeps(variants, artifact);
    expect(dependencies.map((file) => file.path)).toEqual(['css/main.css', 'img/bg.svg', 'js/app.js', 'js/dep.js'].map((file) => join(prefix, file)));
    const hash: string = createHash('sha256').update(readFileSync(imported.artifactAbs)).digest('hex');
    const state: string = join(root, 'state.md');
    write(state, `---\nselected_artifact_path: ${artifact}\nselected_artifact_hash: ${hash}\nselection_log: [{source: operator, words: pick, date: now}]\n---\n`);
    write(join(variants, 'index.html'), '<html>gallery</html>');
    const published: string = join(root, 'published');
    const staged: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts'), '--variants-dir', variants, '--round', '1', '--out', published, '--state', state], { encoding: 'utf8' });
    expect(staged.status).toBe(0);
    for (const file of dependencies) expect(readFileSync(join(published, file.path))).toEqual(readFileSync(join(variants, file.path)));
    const summary: string = join(root, 'summary.json');
    write(summary, JSON.stringify({ accepted: true, variants: [{ files: [{ path: artifact, sha256: hash }, ...dependencies] }] }));
    const args: string[] = [join(repo, '.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts'), '--variants-dir', variants, '--publish-dir', published, '--summary', summary, '--round', '1', '--state', state];
    expect(spawnSync('bun', args, { encoding: 'utf8' }).status).toBe(0);
    write(join(published, prefix, 'js/dep.js'), 'export const x=2;');
    expect(spawnSync('bun', args, { encoding: 'utf8' }).status).toBe(1);
    write(join(published, prefix, 'js/dep.js'), readFileSync(join(variants, prefix, 'js/dep.js'), 'utf8'));
    rmSync(join(variants, prefix, 'img/bg.svg'));
    expect(spawnSync('bun', args, { encoding: 'utf8' }).status).toBe(1);
  });
});

test('import maps root-absolute HTML, CSS and module references into the isolated snapshot', (): void => {
  withFixture((root: string): void => {
    const source: string = join(root, 'outside');
    const variants: string = join(root, 'mockups');
    mkdirSync(variants);
    write(join(source, 'pages/index.html'), '<link href="/css/main.css?v=2#theme"><img srcset="/assets/logo.svg?size=1#x 1x, /assets/logo.svg?size=2 2x"><script type="module" src="/js/app.js"></script>');
    write(join(source, 'css/main.css'), 'body{background:url(/assets/logo.svg?v=3#bg)}');
    write(join(source, 'js/app.js'), 'import "/js/dep.js?v=4#module";');
    write(join(source, 'js/dep.js'), 'export const x=1;');
    write(join(source, 'assets/logo.svg'), '<svg/>');
    const imported: ImportResult = stageImport(join(source, 'pages/index.html'), source, variants);
    expect(readFileSync(imported.artifactAbs, 'utf8')).toContain('../css/main.css?v=2#theme');
    expect(readFileSync(imported.artifactAbs, 'utf8')).toContain('../assets/logo.svg?size=1#x 1x, ../assets/logo.svg?size=2 2x');
    expect(readFileSync(join(imported.snapshotDir, 'css/main.css'), 'utf8')).toContain('../assets/logo.svg?v=3#bg');
    expect(readFileSync(join(imported.snapshotDir, 'js/app.js'), 'utf8')).toContain('./dep.js?v=4#module');
    const artifact: string = relative(variants, imported.artifactAbs);
    expect(selectedArtifactDeps(variants, artifact).length).toBe(4);
    const state: string = join(root, 'state.md');
    write(state, `---\nselected_artifact_path: ${artifact}\nselection_log: [{source: operator}]\n---\n`);
    write(join(variants, 'index.html'), '<html>gallery</html>');
    const published: string = join(root, 'published');
    const staged: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts'), '--variants-dir', variants, '--round', '1', '--out', published, '--state', state], { encoding: 'utf8' });
    expect(staged.status).toBe(0);
    expect(readFileSync(join(published, relative(variants, join(imported.snapshotDir, 'assets/logo.svg'))), 'utf8')).toBe('<svg/>');
  });
});

test('loop-round gallery retains final.html as the canonical artifact', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    const state: string = join(root, 'absent-state.md');
    write(join(variants, '_variant-assignments.yaml'), 'variants:\n  - {path: variant-01-a.html}\n');
    write(join(variants, 'variant-01-a.html'), '<html>original</html>');
    write(join(variants, 'final.html'), '<html>refined canon</html>');
    const presentation: string = writePresentation(join(root, 'presentation.json'));
    const generated: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts'), '--variants-dir', variants, '--title', 'Fixture', '--round', '2', '--state', state, '--presentation', presentation], { encoding: 'utf8' });
    expect(generated.status).toBe(0);
    const html: string = readFileSync(join(variants, 'index.html'), 'utf8');
    expect(html).toContain('href="./final.html"');
    expect(html).not.toContain('href="./variant-01-a.html"');
  });
});

test('dependency closure includes a copied module static src assignment', (): void => {
  withFixture((root: string): void => {
    const source: string = join(root, 'outside');
    const variants: string = join(root, 'mockups');
    mkdirSync(variants);
    write(join(source, 'index.html'), '<script type="module" src="js/app.js"></script><img id="hero">');
    write(join(source, 'js/app.js'), 'document.querySelector("#hero").src = "../assets/logo.svg?v=2#hero";');
    write(join(source, 'assets/logo.svg'), '<svg/>');
    const imported: ImportResult = stageImport(join(source, 'index.html'), source, variants);
    const deps: Array<{ path: string; sha256: string }> = selectedArtifactDeps(variants, relative(variants, imported.artifactAbs));
    expect(deps.map((file): string => file.path)).toEqual(['assets/logo.svg', 'js/app.js'].map((file): string => relative(variants, join(imported.snapshotDir, file))));
    expect(readFileSync(join(imported.snapshotDir, 'assets/logo.svg'), 'utf8')).toBe('<svg/>');
  });
});


test('video src, poster, source and track refs under assets/videos land in selectedArtifactDeps', (): void => {
  withFixture((root: string): void => {
    const variants: string = join(root, 'mockups');
    write(join(variants, 'variant.html'), [
      '<html><body>',
      '<video src="assets/videos/hero.mp4" poster="assets/videos/hero.webp?v=2#p"></video>',
      '<video><source src="assets/videos/hero.webm"><track kind="captions" src="assets/videos/hero-en.vtt" srclang="en"></video>',
      '</body></html>'
    ].join('\n'));
    write(join(variants, 'assets/videos/hero.mp4'), 'mp4-bytes');
    write(join(variants, 'assets/videos/hero.webm'), 'webm-bytes');
    write(join(variants, 'assets/videos/hero.webp'), 'webp-bytes');
    write(join(variants, 'assets/videos/hero-en.vtt'), 'WEBVTT\n');
    const deps: Array<{ path: string; sha256: string }> = selectedArtifactDeps(variants, 'variant.html');
    // Query/fragment suffixes resolve; all four video members are admitted
    // as plain files with no images[] machinery.
    expect(deps.map((file): string => file.path).sort()).toEqual([
      'assets/videos/hero-en.vtt',
      'assets/videos/hero.mp4',
      'assets/videos/hero.webm',
      'assets/videos/hero.webp'
    ]);
    expect(deps.find((file): boolean => file.path === 'assets/videos/hero.mp4')!.sha256)
      .toBe(createHash('sha256').update('mp4-bytes').digest('hex'));
  });
});

test('dependency snapshot preserves a supported entry symlink path', (): void => {
  withFixture((root: string): void => {
    const source: string = join(root, 'outside');
    const variants: string = join(root, 'mockups');
    mkdirSync(variants);
    write(join(source, 'design.html'), '<html>operator design</html>');
    symlinkSync('design.html', join(source, 'index.html'));
    const imported: ImportResult = stageImport(join(source, 'index.html'), source, variants);
    expect(readFileSync(imported.artifactAbs, 'utf8')).toBe('<html>operator design</html>');
    const linkedRoot: string = join(root, 'linked-outside');
    symlinkSync(source, linkedRoot);
    const linked: ImportResult = stageImport(join(linkedRoot, 'index.html'), linkedRoot, variants);
    expect(readFileSync(linked.artifactAbs, 'utf8')).toBe('<html>operator design</html>');
  });
});
