// extra_pages loop-round tests: criterion proofs for loop-extra-pages at the
// real script boundary in temporary fixture dirs. No Lens calls, no model
// stage. Fixture page order (zeta before alpha) is deliberately
// non-alphabetical so a sorted output stays observably wrong.
import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import Ajv2020 from 'ajv/dist/2020';

const repo: string = resolve(import.meta.dir, '../../../..');
const skillDir: string = join(repo, '.claude/skills/dev-lens-connector');
const GENERATE: string = join(skillDir, 'scripts/generate-gallery.ts');
const STAGE: string = join(skillDir, 'scripts/stage-publish-set.ts');
const EVIDENCE: string = join(skillDir, 'scripts/check-review-evidence.ts');
const FONT_CHECK: string = join(repo, '.claude/skills/_shared/scripts/check-font-delivery.ts');
const FONT_FIXTURES: string = join(repo, '.claude/skills/_shared/scripts/fixtures/font-delivery');
const HANDOFF_SCHEMA: string = join(skillDir, 'data/lens-connector-handoff.schema.json');

const BRAND_TOKENS = {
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

function withFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'extra-pages-'));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function run(script: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

function stagedTree(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const abs = join(d, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(abs.slice(dir.length + 1));
    }
  };
  walk(dir);
  return out.sort();
}

function cardLinks(indexHtml: string): string[] {
  return [...indexHtml.matchAll(/<a href="\.\/([^"]+)" data-variant-card/g)].map((m) => m[1]);
}

interface LoopFixture {
  variants: string;
  extraRoot: string;
  extraPagesJson: string;
  presentation: string;
  out: string;
}

// Loop-round fixture: variants_dir holds final.html (+ shared.svg); the
// extra root holds zeta.html and alpha.html with a nested layout (zeta refs
// assets/a.css which refs ../brand.svg, all under pages-src). Page order
// zeta-then-alpha differs from sorted order on purpose. fontNote: the
// presentation carries a font_delivery note the generator emits as
// _font-delivery.json — the note never lands as a direct write, since
// generate-gallery deletes it when the presentation lacks font_delivery.
function makeLoopFixture(root: string, opts: { fontNote?: boolean } = {}): LoopFixture {
  const variants: string = join(root, 'variants');
  const extraRoot: string = join(root, 'pages-src');
  mkdirSync(variants, { recursive: true });
  mkdirSync(extraRoot, { recursive: true });
  write(join(variants, 'final.html'), '<!doctype html><html><body><img src="shared/shared.svg">final</body></html>');
  write(join(variants, 'shared', 'shared.svg'), '<svg/>');
  write(join(extraRoot, 'zeta.html'), '<!doctype html><html><head><link href="assets/a.css" rel="stylesheet"></head><body>zeta</body></html>');
  write(join(extraRoot, 'alpha.html'), '<!doctype html><html><body>alpha</body></html>');
  write(join(extraRoot, 'assets', 'a.css'), 'body{background:url(../brand.svg)}');
  write(join(extraRoot, 'brand.svg'), '<svg/>');
  const presentation: string = join(root, 'presentation.json');
  const fontDelivery = { assets_root: 'assets', fonts: [] };
  write(presentation, JSON.stringify({ brand_tokens: BRAND_TOKENS, ...(opts.fontNote ? { font_delivery: fontDelivery } : {}) }));
  // The stager requires a gallery index before page resolution; halt cases
  // that never run the gallery still need one on disk.
  write(join(variants, 'index.html'), '<!doctype html><html><body>gallery</body></html>');
  const extraPagesJson: string = join(root, 'extra-pages.json');
  write(extraPagesJson, JSON.stringify([{ root: extraRoot, served_prefix: 'pages', pages: ['zeta.html', 'alpha.html'] }]));
  return { variants, extraRoot, extraPagesJson, presentation, out: join(root, 'out') };
}

function runLoopPipeline(f: LoopFixture, extraPages: string | undefined): { gallery: SpawnSyncReturns<string>; staged: SpawnSyncReturns<string>; index: string } {
  const galleryArgs: string[] = ['--variants-dir', f.variants, '--title', 'Loop', '--round', '2', '--presentation', f.presentation];
  if (extraPages !== undefined) galleryArgs.push('--extra-pages', extraPages);
  const gallery: SpawnSyncReturns<string> = run(GENERATE, galleryArgs);
  const stageArgs: string[] = ['--variants-dir', f.variants, '--round', '2', '--out', f.out];
  if (extraPages !== undefined) stageArgs.push('--extra-pages', extraPages);
  const staged: SpawnSyncReturns<string> = run(STAGE, stageArgs);
  const indexPath: string = join(f.variants, 'index.html');
  return { gallery, staged, index: existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '' };
}

function runEvidence(f: LoopFixture): SpawnSyncReturns<string> {
  const summary: string = join(dirname(f.out), 'summary.json');
  write(summary, '{}');
  return run(EVIDENCE, ['--variants-dir', f.variants, '--publish-dir', f.out, '--summary', summary, '--round', '2']);
}

describe('criterion 1+2: loop round with extra_pages', (): void => {
  test('declared HTML dependencies remain staged pages in gallery order', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'zeta.html'), '<html><iframe src="alpha.html"></iframe><link rel="stylesheet" href="assets/a.css"></html>');
      const pipeline: ReturnType<typeof runLoopPipeline> = runLoopPipeline(f, f.extraPagesJson);
      expect(pipeline.gallery.status, pipeline.gallery.stdout + pipeline.gallery.stderr).toBe(0);
      expect(pipeline.staged.status, pipeline.staged.stdout + pipeline.staged.stderr).toBe(0);
      const checked: SpawnSyncReturns<string> = runEvidence(f);
      expect(checked.status, checked.stdout + checked.stderr).toBe(0);
      const result: { files: Array<{ path: string }> } = JSON.parse(checked.stdout) as { files: Array<{ path: string }> };
      expect(result.files.filter((file) => file.path.endsWith('.html') && file.path !== 'index.html').map((file) => file.path))
        .toEqual(['final.html', 'pages/zeta.html', 'pages/alpha.html']);
      expect(readFileSync(join(f.out, 'pages/alpha.html'), 'utf8')).toBe(readFileSync(join(f.extraRoot, 'alpha.html'), 'utf8'));
    });
  });

  test('gallery links final.html then the extra pages in input order', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      const { gallery, index } = runLoopPipeline(f, f.extraPagesJson);
      expect(gallery.status, gallery.stdout + gallery.stderr).toBe(0);
      expect(cardLinks(index)).toEqual(['final.html', 'pages/zeta.html', 'pages/alpha.html']);
    });
  });

  test('staged publish set holds exactly the gallery, final, extra pages at served paths, and layout deps', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root, { fontNote: true });
      const { staged } = runLoopPipeline(f, f.extraPagesJson);
      expect(staged.status, staged.stdout + staged.stderr).toBe(0);
      expect(stagedTree(f.out)).toEqual([
        '_font-delivery.json',
        'index.html',
        'final.html',
        'pages/alpha.html',
        'pages/assets/a.css',
        'pages/brand.svg',
        'pages/zeta.html',
        'shared/shared.svg'
      ].sort());
      expect(readFileSync(join(f.out, 'pages', 'assets', 'a.css'), 'utf8')).toContain('../brand.svg');
    });
  });

  test('evidence files[] lists HTML pages in gallery order, then the rest sorted', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root, { fontNote: true });
      runLoopPipeline(f, f.extraPagesJson);
      const checked: SpawnSyncReturns<string> = runEvidence(f);
      expect(checked.status, checked.stdout + checked.stderr).toBe(0);
      const result = JSON.parse(checked.stdout) as { review: string; files: Array<{ path: string }> };
      expect(result.review).toBe('none (refine round)');
      const htmlOrder: string[] = result.files.filter((file) => file.path.endsWith('.html') && file.path !== 'index.html').map((file) => file.path);
      expect(htmlOrder).toEqual(['final.html', 'pages/zeta.html', 'pages/alpha.html']);
      expect(result.files.map((file) => file.path)).toEqual([
        'final.html',
        'pages/zeta.html',
        'pages/alpha.html',
        '_font-delivery.json',
        'index.html',
        'pages/assets/a.css',
        'pages/brand.svg',
        'shared/shared.svg'
      ]);
    });
  });
});

describe('criterion 2: restyle keeps extra pages and card order', (): void => {
  function makeRestyleFixture(root: string): { dir: string; publishDir: string; publishJson: string } {
    const dir: string = join(root, 'deliverable');
    const publishDir: string = join(dir, '_lens-publish/round-002');
    const reviewed: Array<[string, string]> = [
      ['final.html', '<html><link rel="stylesheet" href="./shared/style.css">final</html>'],
      ['pages/zeta.html', '<html><link rel="stylesheet" href="./assets/a.css">zeta</html>'],
      ['pages/alpha.html', '<html>alpha</html>'],
      ['shared/style.css', 'body{}'],
      ['pages/assets/a.css', '.a{}']
    ];
    const galleryOnly: Array<[string, string]> = [
      ['index.html', '<!doctype html><html><head><title>Old Gallery</title></head><body>'
        + '<a href="./final.html" data-variant-card>f</a>'
        + '<a href="./pages/zeta.html" data-variant-card>z</a>'
        + '<a href="./pages/alpha.html" data-variant-card>a</a></body></html>']
    ];
    for (const [rel, content] of [...reviewed, ...galleryOnly]) write(join(publishDir, rel), content);
    const sha = (rel: string): string => require('node:crypto').createHash('sha256').update(readFileSync(join(publishDir, rel))).digest('hex') as string;
    const files: Array<{ path: string; sha256: string }> = [
      'final.html', 'pages/zeta.html', 'pages/alpha.html', 'index.html', 'pages/assets/a.css', 'shared/style.css'
    ].map((rel) => ({ path: rel, sha256: sha(rel) }));
    const publishJson: string = join(dir, '_lens-review/round-002/publish.json');
    write(publishJson, JSON.stringify({ round: 2, gallery: 'index.html', review: 'none (refine round)', review_link: 'https://lens.example/r/1', files }, null, 2));
    write(join(dir, '_lens-review/session.json'), JSON.stringify({
      $schema: 'lens-review-state-v1',
      project_id: 'proj-1',
      client_slug: 'korvat',
      mockup_host: 'mockups.example.com',
      active_round: 2,
      review_link: { id: 'l1', url: 'https://lens.example/r/1', start_url: 'https://mockups.example.com/korvat/' },
      rounds: [{ round: 2, status: 'complete', publish_path: '_lens-review/round-002/publish.json' }]
    }));
    write(join(dir, 'presentation.json'), JSON.stringify({ brand_tokens: BRAND_TOKENS }));
    return { dir, publishDir, publishJson };
  }

  test('restyle replays the same pages in the same card order and files[] order', (): void => {
    withFixture((root: string): void => {
      const { dir, publishDir, publishJson } = makeRestyleFixture(root);
      const prepare: SpawnSyncReturns<string> = run(join(skillDir, 'scripts/restyle-prepare.ts'), ['--deliverable-dir', dir, '--presentation', join(dir, 'presentation.json')]);
      expect(prepare.status, prepare.stdout + prepare.stderr).toBe(0);
      const rewrite: SpawnSyncReturns<string> = run(join(skillDir, 'scripts/restyle-publish-state.ts'), ['--deliverable-dir', dir]);
      expect(rewrite.status, rewrite.stdout + rewrite.stderr).toBe(0);
      const index: string = readFileSync(join(publishDir, 'index.html'), 'utf8');
      expect(cardLinks(index)).toEqual(['final.html', 'pages/zeta.html', 'pages/alpha.html']);
      const publish = JSON.parse(readFileSync(publishJson, 'utf8')) as { files: Array<{ path: string }> };
      expect(publish.files.filter((file) => file.path.endsWith('.html') && file.path !== 'index.html').map((file) => file.path))
        .toEqual(['final.html', 'pages/zeta.html', 'pages/alpha.html']);
      for (const rel of ['pages/zeta.html', 'pages/alpha.html', 'pages/assets/a.css']) {
        expect(existsSync(join(publishDir, rel)), rel).toBe(true);
      }
    });
  });
});

describe('criterion 4: stager halts naming the path, before copying', (): void => {
  test('canonical page paths agree with evidence and reject aliased collisions before copying', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(f.extraPagesJson, JSON.stringify([{ root: f.extraRoot, served_prefix: 'pages/.', pages: ['./zeta.html'] }]));
      const first: ReturnType<typeof runLoopPipeline> = runLoopPipeline(f, f.extraPagesJson);
      const checked: SpawnSyncReturns<string> = runEvidence(f);
      write(join(f.out, 'sentinel.txt'), 'unchanged');
      const secondRoot: string = join(root, 'second-pages');
      write(join(secondRoot, 'zeta.html'), '<html>different zeta</html>');
      write(f.extraPagesJson, JSON.stringify([
        { root: f.extraRoot, served_prefix: 'pages', pages: ['zeta.html'] },
        { root: secondRoot, served_prefix: 'pages/.', pages: ['./zeta.html'] }
      ]));
      const collided: ReturnType<typeof runLoopPipeline> = runLoopPipeline(f, f.extraPagesJson);
      expect(collided.staged.status, collided.staged.stdout + collided.staged.stderr).toBe(1);
      expect(collided.staged.stderr).toContain('pages/zeta.html');
      expect(readFileSync(join(f.out, 'sentinel.txt'), 'utf8')).toBe('unchanged');
      expect(readFileSync(join(f.out, 'pages/zeta.html'), 'utf8')).toBe(readFileSync(join(f.extraRoot, 'zeta.html'), 'utf8'));
      expect(first.gallery.status, first.gallery.stdout + first.gallery.stderr).toBe(0);
      expect(first.staged.status, first.staged.stdout + first.staged.stderr).toBe(0);
      expect(cardLinks(first.index)).toEqual(['final.html', 'pages/zeta.html']);
      expect(checked.status, checked.stdout + checked.stderr).toBe(0);
    });
  });

  function expectHalt(f: LoopFixture, extraPages: unknown[] | string, round: string, named: string): void {
    const extraPath: string = join(root_of(f), 'halt-extra.json');
    write(extraPath, JSON.stringify(extraPages));
    const args: string[] = ['--variants-dir', f.variants, '--round', round, '--out', f.out, '--extra-pages', extraPath];
    const staged: SpawnSyncReturns<string> = run(STAGE, args);
    expect(staged.status, staged.stdout + staged.stderr).not.toBe(0);
    expect(staged.stdout + staged.stderr).toContain(named);
    expect(existsSync(f.out)).toBe(false);
  }
  function root_of(f: LoopFixture): string { return dirname(f.out); }

  test('missing extra page', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['zeta.html', 'gone.html'] }], '2', 'gone.html');
    });
  });

  test('reference escaping the page root', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'esc.html'), '<html><link href="../escape.css" rel="stylesheet"></html>');
      write(join(root, 'escape.css'), 'body{}');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['esc.html'] }], '2', 'escape.css');
    });
  });

  test('missing referenced file', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'broken.html'), '<html><link href="missing.css" rel="stylesheet"></html>');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['broken.html'] }], '2', 'missing.css');
    });
  });

  test('html file entering only through a page closure', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'embed.html'), '<html>embed</html>');
      write(join(f.extraRoot, 'host.html'), '<html><iframe src="embed.html"></iframe></html>');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['host.html'] }], '2', 'embed.html');
    });
  });

  test('served path colliding with final.html', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'final.html'), '<html>extra final</html>');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: '.', pages: ['final.html'] }], '2', 'final.html');
    });
  });

  test('served path colliding with the gallery', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.extraRoot, 'index.html'), '<html>extra index</html>');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: '.', pages: ['index.html'] }], '2', 'index.html');
    });
  });

  test('served path colliding with a variants_dir file', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.variants, 'pages', 'zeta.html'), '<html>variants-dir zeta</html>');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['zeta.html'] }], '2', 'pages/zeta.html');
    });
  });

  test('same served path from two entries', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      const secondRoot: string = join(root_of(f), 'pages-src-2');
      mkdirSync(secondRoot, { recursive: true });
      write(join(secondRoot, 'copy.html'), '<html>copy</html>');
      expectHalt(f, [
        { root: f.extraRoot, served_prefix: 'pages', pages: ['zeta.html'] },
        { root: secondRoot, served_prefix: 'pages', pages: ['zeta.html'] }
      ], '2', 'pages/zeta.html');
    });
  });

  test('extra_pages given in round 1', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      write(join(f.variants, '_variant-assignments.yaml'), 'variants:\n  - {path: final.html}\n');
      expectHalt(f, [{ root: f.extraRoot, served_prefix: 'pages', pages: ['zeta.html'] }], '1', 'extra');
    });
  });
});

describe('criterion 5: evidence fails when cards and staged pages disagree', (): void => {
  test('a gallery card linking a page that is not staged fails', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      runLoopPipeline(f, f.extraPagesJson);
      rmSync(join(f.out, 'pages', 'alpha.html'));
      const checked: SpawnSyncReturns<string> = runEvidence(f);
      expect(checked.status).toBe(1);
    });
  });

  test('a staged page with no gallery card fails', (): void => {
    withFixture((root: string): void => {
      const f: LoopFixture = makeLoopFixture(root);
      runLoopPipeline(f, undefined);
      // Stage the extra pages by hand: the gallery links only final.html.
      mkdirSync(join(f.out, 'pages'), { recursive: true });
      cpSync(join(f.extraRoot, 'alpha.html'), join(f.out, 'pages', 'alpha.html'));
      const checked: SpawnSyncReturns<string> = runEvidence(f);
      expect(checked.status).toBe(1);
    });
  });
});

describe('criterion 6: publish-dir font gate', (): void => {
  test('a nested extra page with a stale or missing note fails; a correct one passes', (): void => {
    const stale: SpawnSyncReturns<string> = run(FONT_CHECK, ['--publish-dir', join(FONT_FIXTURES, 'publish-nested-stale')]);
    expect(stale.status).toBe(1);
    expect(stale.stdout).toContain('FONT_NOTE_STALE');
    expect(stale.stdout).toContain('pages/nested.html');
    const missingFiles: SpawnSyncReturns<string> = run(FONT_CHECK, ['--publish-dir', join(FONT_FIXTURES, 'publish-nested-missing-files')]);
    expect(missingFiles.status).toBe(1);
    expect(missingFiles.stdout).toContain('FONT_INPUT_MISSING');
    expect(missingFiles.stdout).toContain('files');
    const pass: SpawnSyncReturns<string> = run(FONT_CHECK, ['--publish-dir', join(FONT_FIXTURES, 'publish-nested-pass')]);
    expect(pass.status, pass.stdout + pass.stderr).toBe(0);
  });

  test('a nested index.html is a normal page, not the gallery', (): void => {
    const result: SpawnSyncReturns<string> = run(FONT_CHECK, ['--publish-dir', join(FONT_FIXTURES, 'publish-nested-index')]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('pages/index.html');
  });
});

describe('criterion 6: extra_pages declared in the handoff schema', (): void => {
  test('a handoff carrying extra_pages validates against the connector schema', (): void => {
    const schema = JSON.parse(readFileSync(HANDOFF_SCHEMA, 'utf8')) as object;
    const validate = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false }).compile(schema);
    const handoff = {
      inputs: {
        variants_dir: 'mockups',
        deliverable_dir: 'deliverable',
        gallery_presentation: { brand_tokens: BRAND_TOKENS },
        extra_pages: [{ root: 'pages-src', served_prefix: 'pages', pages: ['zeta.html'] }]
      }
    };
    expect(validate(handoff), JSON.stringify(validate.errors)).toBe(true);
  });
});
