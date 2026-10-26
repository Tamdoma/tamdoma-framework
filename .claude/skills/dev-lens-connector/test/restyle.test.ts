// Restyle route tests: deterministic proofs for the gallery-restyle-route
// leaf's done-criteria at the new scripts' boundary in temporary deliverable
// directories. No Lens calls, no model stage.
import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';

const repo: string = resolve(import.meta.dir, '../../../..');
const skillDir: string = join(repo, '.claude/skills/dev-lens-connector');
const GENERATE: string = join(skillDir, 'scripts/generate-gallery.ts');
const PREPARE: string = join(skillDir, 'scripts/restyle-prepare.ts');
const REWRITE: string = join(skillDir, 'scripts/restyle-publish-state.ts');
const VERIFY_SERVED: string = join(skillDir, 'scripts/restyle-verify-served.ts');

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function treeManifest(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out[abs.slice(root.length + 1)] = sha256File(abs);
    }
  };
  walk(root);
  return out;
}

const PRESENTATION = {
  logo_path: 'gallery/keep.png',
  brand_tokens: {
    accent: '#112233',
    on_accent: '#ffffff',
    background: '#fafafa',
    surface: '#eeeeee',
    text: '#111111',
    font_family: 'Georgia, serif'
  }
};

const OLD_INDEX = '<!doctype html><html><head><title>Old Gallery</title><style>:root{--gallery-accent:#000000;}</style></head>'
  + '<body><a href="./variant-1-alpha.html">a</a><a href="./variant-2-beta.html">b</a>'
  + '<a href="./imported/x-abc123/page.html">p</a><img src="./gallery/keep.png"><img src="./gallery/old-asset.png"></body></html>';

interface Fixture {
  dir: string;
  reviewDir: string;
  publishDir: string;
  publishJson: string;
}

function makeFixture(): Fixture {
  const dir: string = mkdtempSync(join(tmpdir(), 'restyle-'));
  const reviewDir: string = join(dir, '_lens-review/round-001');
  const publishDir: string = join(dir, '_lens-publish/round-001');
  const files: Array<[string, string]> = [
    ['variant-1-alpha.html', '<html><head><link rel="stylesheet" href="./shared/style.css"></head>alpha</html>'],
    ['variant-2-beta.html', '<html><head><link rel="stylesheet" href="./shared/style.css"></head>beta</html>'],
    ['shared/style.css', 'body { color: #111; }'],
    ['imported/x-abc123/page.html', '<html><link rel="stylesheet" href="./asset.css">page</html>'],
    ['imported/x-abc123/asset.css', '.page { color: #222; }'],
    ['index.html', OLD_INDEX],
    ['gallery/keep.png', 'keep-bytes'],
    ['gallery/old-asset.png', 'old-bytes']
  ];
  for (const [rel, content] of files) write(join(publishDir, rel), content);
  const published: Array<{ path: string; sha256: string }> = files
    .map(([rel]): { path: string; sha256: string } => ({ path: rel, sha256: createHash('sha256').update(readFileSync(join(publishDir, rel))).digest('hex') }))
    .sort((a, b): number => a.path.localeCompare(b.path));
  const publishJson: string = join(reviewDir, 'publish.json');
  write(publishJson, JSON.stringify({
    round: 1,
    gallery: 'index.html',
    review: 'accepted',
    review_link: 'https://lens.example/review/abc',
    files: published
  }, null, 2));
  write(join(dir, '_lens-review/session.json'), JSON.stringify({
    $schema: 'lens-review-state-v1',
    project_id: 'proj-1',
    client_slug: 'korvat',
    mockup_host: 'mockups.example.com',
    active_round: 1,
    review_link: { id: 'link-1', url: 'https://lens.example/review/abc', start_url: 'https://mockups.example.com/korvat/' },
    rounds: [{ round: 1, status: 'complete', publish_path: '_lens-review/round-001/publish.json' }]
  }, null, 2));
  write(join(dir, '_lens-review/review-link.latest.json'), JSON.stringify({
    id: 'link-1', url: 'https://lens.example/review/abc', start_url: 'https://mockups.example.com/korvat/'
  }, null, 2));
  // A workspace selection that no longer matches the published set must be
  // invisible to restyle: links come from publish.json, never the live set.
  write(join(dir, 'state.md'), '---\nselected_artifact_path: variant-2-beta.html\nselected_artifact_hash: "abc"\n---\n');
  write(join(dir, 'presentation.json'), JSON.stringify(PRESENTATION, null, 2));
  return { dir, reviewDir, publishDir, publishJson };
}

function runPrepare(dir: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [PREPARE, '--deliverable-dir', dir, '--presentation', join(dir, 'presentation.json')], { encoding: 'utf8' });
}

function runRewrite(dir: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [REWRITE, '--deliverable-dir', dir], { encoding: 'utf8' });
}

describe('restyle preparation', (): void => {
  test('refuses unreferenced disk drift before changing the round', (): void => {
    const f: Fixture = makeFixture();
    try {
      write(join(f.publishDir, '.editor-backup.tmp'), 'unrecorded backup');
      const before: Record<string, string> = treeManifest(f.dir);
      const prepared: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(prepared.status, prepared.stdout + prepared.stderr).not.toBe(0);
      expect(prepared.stderr).toContain('.editor-backup.tmp');
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('refuses with the cause named and changes no file when the active round lacks publish.json', (): void => {
    const f: Fixture = makeFixture();
    try {
      rmSync(f.publishJson);
      const before: Record<string, string> = treeManifest(f.dir);
      const ran: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).not.toBe(0);
      expect(ran.stderr + ran.stdout).toContain('publish.json');
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('refuses when a newer round folder exists, complete or not', (): void => {
    const f: Fixture = makeFixture();
    try {
      write(join(f.dir, '_lens-review/round-002/annotations.json'), '{}');
      write(join(f.dir, '_lens-publish/round-003/index.html'), '<html/>');
      const before: Record<string, string> = treeManifest(f.dir);
      const ran: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).not.toBe(0);
      expect(ran.stderr + ran.stdout).toMatch(/round-00[23]/);
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('refuses naming a missing or changed reviewed path, shared gallery dependency included', (): void => {
    const f: Fixture = makeFixture();
    try {
      write(join(f.publishDir, 'shared/style.css'), 'body { color: red; }');
      const before: Record<string, string> = treeManifest(f.dir);
      const ran: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).not.toBe(0);
      expect(ran.stderr + ran.stdout).toContain('shared/style.css');
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('refuses naming a deleted reviewed path', (): void => {
    const f: Fixture = makeFixture();
    try {
      rmSync(join(f.publishDir, 'variant-2-beta.html'));
      const before: Record<string, string> = treeManifest(f.dir);
      const ran: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).not.toBe(0);
      expect(ran.stderr + ran.stdout).toContain('variant-2-beta.html');
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('writes the new index.html from the published set in publish.json order, leaves reviewed bytes identical, removes unreferenced gallery-only assets', (): void => {
    const f: Fixture = makeFixture();
    try {
      const reviewed: string[] = ['variant-1-alpha.html', 'variant-2-beta.html', 'shared/style.css', 'imported/x-abc123/page.html', 'imported/x-abc123/asset.css'];
      const before: Map<string, string> = new Map(reviewed.map((rel): [string, string] => [rel, sha256File(join(f.publishDir, rel))]));
      const ran: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).toBe(0);
      const index: string = readFileSync(join(f.publishDir, 'index.html'), 'utf8');
      expect(index).toContain('<title>Old Gallery</title>');
      expect(index).toContain('--gallery-accent:#112233;');
      expect(index).toContain('--gallery-font:Georgia, serif;');
      expect(index).toContain('Round 1');
      const order: number[] = ['./imported/x-abc123/page.html', './variant-1-alpha.html', './variant-2-beta.html']
        .map((link): number => index.indexOf(`href="${link}"`));
      expect(order.every((pos): boolean => pos >= 0)).toBe(true);
      expect(order[0]).toBeLessThan(order[1]);
      expect(order[1]).toBeLessThan(order[2]);
      for (const [rel, hash] of before) expect(sha256File(join(f.publishDir, rel)), rel).toBe(hash);
      expect(existsSync(join(f.publishDir, 'gallery/old-asset.png'))).toBe(false);
      expect(existsSync(join(f.publishDir, 'gallery/keep.png'))).toBe(true);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });
});

describe('restyle publish.json rewrite', (): void => {
  test('records newly referenced gallery assets and converges on rerun', (): void => {
    const f: Fixture = makeFixture();
    try {
      const logoPath: string = 'gallery/new-logo.png';
      write(join(f.publishDir, logoPath), 'replacement gallery logo');
      write(join(f.dir, 'presentation.json'), JSON.stringify({ ...PRESENTATION, logo_path: logoPath }));
      const prepared: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(prepared.status, prepared.stdout + prepared.stderr).toBe(0);
      const rewritten: SpawnSyncReturns<string> = runRewrite(f.dir);
      expect(rewritten.status, rewritten.stdout + rewritten.stderr).toBe(0);
      const publish: { files: Array<{ path: string; sha256: string }> } = JSON.parse(readFileSync(f.publishJson, 'utf8')) as { files: Array<{ path: string; sha256: string }> };
      const hashes: Map<string, string> = new Map(publish.files.map((file): [string, string] => [file.path, file.sha256]));
      expect(hashes.get(logoPath)).toBe(sha256File(join(f.publishDir, logoPath)));
      const before: Record<string, string> = treeManifest(f.dir);
      const preparedAgain: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(preparedAgain.status, preparedAgain.stdout + preparedAgain.stderr).toBe(0);
      const rewrittenAgain: SpawnSyncReturns<string> = runRewrite(f.dir);
      expect(rewrittenAgain.status, rewrittenAgain.stdout + rewrittenAgain.stderr).toBe(0);
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('records new gallery hashes, keeps round, reviewed paths and hashes, review record and review link; session files untouched', (): void => {
    const f: Fixture = makeFixture();
    try {
      const sessionBefore: Record<string, string> = treeManifest(join(f.dir, '_lens-review'));
      expect(runPrepare(f.dir).status).toBe(0);
      const ran: SpawnSyncReturns<string> = runRewrite(f.dir);
      expect(ran.status, ran.stdout + ran.stderr).toBe(0);
      const publish: { round: number; review: string; review_link: string; files: Array<{ path: string; sha256: string }> } =
        JSON.parse(readFileSync(f.publishJson, 'utf8')) as { round: number; review: string; review_link: string; files: Array<{ path: string; sha256: string }> };
      expect(publish.round).toBe(1);
      expect(publish.review).toBe('accepted');
      expect(publish.review_link).toBe('https://lens.example/review/abc');
      const byPath: Map<string, string> = new Map(publish.files.map((file): [string, string] => [file.path, file.sha256]));
      for (const rel of ['variant-1-alpha.html', 'variant-2-beta.html', 'shared/style.css', 'imported/x-abc123/page.html', 'imported/x-abc123/asset.css']) {
        expect(byPath.get(rel)).toBe(sha256File(join(f.publishDir, rel)));
      }
      expect(byPath.get('index.html')).toBe(sha256File(join(f.publishDir, 'index.html')));
      expect(byPath.get('gallery/keep.png')).toBe(sha256File(join(f.publishDir, 'gallery/keep.png')));
      expect(byPath.has('gallery/old-asset.png')).toBe(false);
      const after: Record<string, string> = treeManifest(join(f.dir, '_lens-review'));
      for (const [rel, hash] of Object.entries(sessionBefore)) {
        if (!rel.endsWith('round-001/publish.json')) expect(after[rel], rel).toBe(hash);
      }
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });
});

describe('restyle rerun convergence', (): void => {
  test('preserves generator-escaped titles across interrupted reruns', (): void => {
    const f: Fixture = makeFixture();
    try {
      const filesPath: string = join(f.dir, 'published-html.json');
      write(filesPath, JSON.stringify(['imported/x-abc123/page.html', 'variant-1-alpha.html', 'variant-2-beta.html']));
      const generated: SpawnSyncReturns<string> = spawnSync('bun', [GENERATE,
        '--variants-dir', f.publishDir, '--title', 'A & B <C> "D"', '--round', '1',
        '--presentation', join(f.dir, 'presentation.json'), '--files', filesPath
      ], { encoding: 'utf8' });
      expect(generated.status, generated.stdout + generated.stderr).toBe(0);
      const indexPath: string = join(f.publishDir, 'index.html');
      const generatedIndex: string = readFileSync(indexPath, 'utf8');
      const prepared: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(prepared.status, prepared.stdout + prepared.stderr).toBe(0);
      expect(readFileSync(indexPath, 'utf8')).toBe(generatedIndex);
      const rewritten: SpawnSyncReturns<string> = runRewrite(f.dir);
      expect(rewritten.status, rewritten.stdout + rewritten.stderr).toBe(0);
      const before: Record<string, string> = treeManifest(f.dir);
      const preparedAgain: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(preparedAgain.status, preparedAgain.stdout + preparedAgain.stderr).toBe(0);
      const rewrittenAgain: SpawnSyncReturns<string> = runRewrite(f.dir);
      expect(rewrittenAgain.status, rewrittenAgain.stdout + rewrittenAgain.stderr).toBe(0);
      expect(treeManifest(f.dir)).toEqual(before);
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('rerunning from each interruption point reaches the same files and publish.json', (): void => {
    const f: Fixture = makeFixture();
    try {
      expect(runPrepare(f.dir).status).toBe(0);
      expect(runRewrite(f.dir).status).toBe(0);
      const finalManifest: Record<string, string> = treeManifest(f.dir);
      // Interruption after preparation: rerun prepare then rewrite.
      const againPrepare: Fixture = makeFixture();
      try {
        expect(runPrepare(againPrepare.dir).status).toBe(0);
        expect(runPrepare(againPrepare.dir).status).toBe(0);
        expect(runRewrite(againPrepare.dir).status).toBe(0);
        expect(treeManifest(againPrepare.dir)).toEqual(finalManifest);
      } finally {
        rmSync(againPrepare.dir, { recursive: true, force: true });
      }
      // Interruption after the publish.json rewrite: rerun prepare and rewrite.
      const againRewrite: Fixture = makeFixture();
      try {
        expect(runPrepare(againRewrite.dir).status).toBe(0);
        expect(runRewrite(againRewrite.dir).status).toBe(0);
        expect(runPrepare(againRewrite.dir).status).toBe(0);
        expect(runRewrite(againRewrite.dir).status).toBe(0);
        expect(treeManifest(againRewrite.dir)).toEqual(finalManifest);
      } finally {
        rmSync(againRewrite.dir, { recursive: true, force: true });
      }
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });
});

describe('restyle served-style check', (): void => {
  test('rejects served gallery with incorrect card destinations', (): void => {
    const f: Fixture = makeFixture();
    try {
      const prepared: SpawnSyncReturns<string> = runPrepare(f.dir);
      expect(prepared.status, prepared.stdout + prepared.stderr).toBe(0);
      const indexPath: string = join(f.publishDir, 'index.html');
      const servedPath: string = join(f.dir, 'served-wrong-links.html');
      write(servedPath, readFileSync(indexPath, 'utf8').replaceAll('href="./variant-1-alpha.html"', 'href="./wrong-page.html"'));
      const served: SpawnSyncReturns<string> = spawnSync('bun', [VERIFY_SERVED, '--served', servedPath, '--index', indexPath], { encoding: 'utf8' });
      expect(served.status, served.stdout + served.stderr).not.toBe(0);
      expect(served.stderr).toContain('./variant-1-alpha.html');
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });

  test('accepts served gallery carrying the index style declarations, title and links; mismatch refuses', (): void => {
    const f: Fixture = makeFixture();
    try {
      expect(runPrepare(f.dir).status).toBe(0);
      const indexPath: string = join(f.publishDir, 'index.html');
      const served: string = join(f.dir, 'served.html');
      write(served, readFileSync(indexPath, 'utf8') + '<script src="https://lens.tamdoma.ai/widget.js"></script>');
      const ok: SpawnSyncReturns<string> = spawnSync('bun', [VERIFY_SERVED, '--served', served, '--index', indexPath], { encoding: 'utf8' });
      expect(ok.status, ok.stdout + ok.stderr).toBe(0);
      const wrong: string = join(f.dir, 'served-wrong.html');
      write(wrong, readFileSync(indexPath, 'utf8').replace('--gallery-accent:#112233;', '--gallery-accent:#000000;'));
      const bad: SpawnSyncReturns<string> = spawnSync('bun', [VERIFY_SERVED, '--served', wrong, '--index', indexPath], { encoding: 'utf8' });
      expect(bad.status, bad.stdout + bad.stderr).not.toBe(0);
      expect(bad.stderr + bad.stdout).toContain('--gallery-accent');
    } finally {
      rmSync(f.dir, { recursive: true, force: true });
    }
  });
});
