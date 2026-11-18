import { afterAll, describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync, spawn } from 'child_process';

const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const ENTRY = path.join(REPO_ROOT, '.claude/skills/admin-client-handover/scripts/run-client-handover.ts');

const cleanupPaths: string[] = [];
const servers: { stop(): void }[] = [];

afterAll(() => {
  for (const server of servers) server.stop();
  for (const dir of cleanupPaths) fs.rmSync(dir, { recursive: true, force: true });
});

function tempDir(label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `handover-${label}-`));
  cleanupPaths.push(dir);
  return dir;
}

function write(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function git(repo: string, args: string[]): void {
  execFileSync('git', args, { cwd: repo, stdio: 'pipe' });
}

// Async spawn, not spawnSync: a synchronous spawn blocks the bun test event
// loop and starves the in-process media server the child must reach.
function runScript(args: string[], env: Record<string, string> = {}): Promise<{ status: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn('bun', [ENTRY, ...args], {
      cwd: REPO_ROOT,
      env: { ...process.env, ...env },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('exit', (code) => resolve({ status: code ?? 1, stdout, stderr }));
    setTimeout(() => {
      child.kill();
      resolve({ status: 124, stdout, stderr });
    }, 55000).unref();
  });
}

function unzipList(zip: string): string[] {
  const out = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' });
  return out.split('\n').map((line) => line.trim()).filter(Boolean).sort();
}

function unzipFile(zip: string, entry: string): Buffer {
  return execFileSync('unzip', ['-p', zip, entry], { maxBuffer: 128 * 1024 * 1024 });
}

const MEDIA_FILES: Record<string, { bytes: number; type: string }> = {
  '/images/about-hero.jpg': { bytes: 1024, type: 'image/jpeg' },
  '/images/team.jpg': { bytes: 2048, type: 'image/jpeg' },
  '/images/astro-hero.jpg': { bytes: 640, type: 'image/jpeg' },
  '/library/a.jpg': { bytes: 512, type: 'image/jpeg' },
  '/library/b.jpg': { bytes: 768, type: 'image/jpeg' },
  '/photos/logo.svg': { bytes: 300, type: 'image/svg+xml' },
  '/video/big.mp4': { bytes: 26 * 1024 * 1024, type: 'video/mp4' },
};

function mediaBytes(route: string): Buffer {
  return Buffer.alloc(MEDIA_FILES[route]?.bytes ?? 0, route);
}

function startMediaServer(): { origin: string; hits: string[] } {
  const hits: string[] = [];
  const server = Bun.serve({
    port: 0,
    fetch(request: Request): Response {
      const url = new URL(request.url);
      hits.push(url.pathname);
      if (url.pathname === '/images/redirect-hero.jpg') {
        return Response.redirect(url.origin + '/images/about-hero.jpg', 302);
      }
      const meta = MEDIA_FILES[url.pathname];
      if (meta === undefined) return new Response('not found', { status: 404 });
      return new Response(new Uint8Array(mediaBytes(url.pathname)), { headers: { 'content-type': meta.type, 'content-length': String(meta.bytes) } });
    },
  });
  servers.push(server);
  return { origin: `http://127.0.0.1:${server.port}`, hits };
}

const SITE_FILES: Record<string, string> = {
  'site/package.json': `{
  "name": "fixture-client-site",
  "private": true,
  "type": "module",
  "scripts": { "build": "bun scripts/build.mjs" },
  "dependencies": { "tiny": "file:vendor/tiny" }
}
`,
  'site/vendor/tiny/package.json': '{"name":"tiny","version":"1.0.0","main":"index.js"}',
  'site/vendor/tiny/index.js': 'export {}',
  'site/scripts/build.mjs': `import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(new URL('.', import.meta.url)));
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
const copy = (from, to) => {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) { copy(src, dst); }
    else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
  }
};
copy(path.join(root, 'public'), dist);
// Emulate a static Astro build: src/pages html lands at its path and each
// .astro page renders to dist/<name>/index.html.
const pages = path.join(root, 'src', 'pages');
const emit = (from, route) => {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const name = route === '' ? entry.name : route + '/' + entry.name;
    if (entry.isDirectory()) { emit(src, name); continue; }
    if (entry.name.endsWith('.html')) {
      const dest = path.join(dist, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    } else if (entry.name.endsWith('.astro')) {
      const dest = path.join(dist, name.replace(/\.astro$/, ''), 'index.html');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  }
};
emit(pages, '');
fs.writeFileSync(path.join(dist, '.build-origin.json'), JSON.stringify({ site: process.env.SITE ?? '', base: '/' }));
fs.writeFileSync(path.join(dist, '.page-map.json'), JSON.stringify({ routes: [] }));
`,
  'site/astro.config.mjs': `import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');
const writePageMap = require('./page-map-writer.cjs');
const resolveSiteUrl = require('./site-url.cjs');
export default {};
`,
  'site/build-origin.cjs': `module.exports = { name: 'build-origin' };
`,
  'site/page-map-writer.cjs': `module.exports = function writePageMap() { throw new Error('needs .page-bindings.json'); };
`,
  'site/sitemap-finalizer.cjs': `module.exports = function finalizeSitemapOutput() {};
`,
  'site/site-url.cjs': `module.exports = function resolveSiteUrl() { return 'https://fixture-site.test'; };
`,
  'site/media-worker.mjs': `export default { fetch() { return new Response('ok'); } };
`,
  'site/lens-review-worker.mjs': `export default { fetch() { return new Response('lens'); } };
`,
  'site/review-csp-contract.ts': `export const REVIEW_SCRIPT_ORIGIN = 'https://lens.tamdoma.ai';
export const REVIEW_STYLESHEET_ORIGIN = 'https://lens-widget-production.withered-silence-050f.workers.dev';
export const REVIEW_API_ORIGIN = 'https://lens-api-production.withered-silence-050f.workers.dev';
`,
  'site/tsconfig.json': '{"compilerOptions":{}}',
  'site/wrangler.jsonc': `{
  "name": "fixture-site",
  "main": "media-worker.mjs",
  "compatibility_date": "2026-11-01"
}
`,
  'site/manifest.yaml': `blueprint: local-business-website
skill: dev-build-astro
status: complete
units: []
`,
  'site/font-delivery.json': '{"assets_root":"public/fonts","fonts":[]}',
  'site/csp-policy.json': '{"directives":[]}',
  'site/.indexability-intent.json': '{"schemaVersion":1,"routes":[]}',
  'site/.page-bindings.json': '[]',
  'site/.page-map.json': '{"routes":[]}',
  'site/.render-coverage-report.json': '{}',
  'site/.env.development': 'SITE_TOKEN=fixture-secret-value-9f3',
  'site/public/robots.txt': 'User-agent: *\n',
  'site/src/pages/index.html': `<html><head>
  <script src="https://unpkg.com/@botpoison/browser/index.umd.js"></script>
  <script src="https://cdn.client-widgets.example/widget.js"></script>
</head><body>
  <form action="https://submit-form.com/FORMID-AAAA" method="post" data-botpoison-public-key="pk_fixture">
    <input name="email" type="email">
  </form>
  <img src="https://MEDIA_ORIGIN/images/about-hero.jpg" alt="hero">
  <img src="https://MEDIA_ORIGIN/images/redirect-hero.jpg" alt="redirect">
  <video src="https://MEDIA_ORIGIN/video/big.mp4"></video>
  <p>Reference: libraries/view-transitions-guide.md</p>
</body></html>
`,
  'site/src/pages/about.html': `<html><body><img data-src="https://MEDIA_ORIGIN/images/team.jpg" alt="team"></body></html>
`,
  'site/src/pages/kontakt/index.html': `<html><body>
  <form action="https://submit-form.com/FORMID-BBBB" method="post">
    <input name="name" type="text">
  </form>
</body></html>
`,
  // Requests reachable only through the build: a real Astro page whose remote
  // script and image appear in emitted HTML but nowhere in scanned sources.
  'site/src/pages/widget.astro': `<html><head>
  <script src="https://cdn.client-only.example/widget.js"></script>
</head><body>
  <img src="https://MEDIA_ORIGIN/images/astro-hero.jpg" alt="astro hero">
</body></html>
`,
  'site/src/data/media.json': `{
  "baseUrl": "https://MEDIA_ORIGIN/library/",
  "files": ["a.jpg", "b.jpg"],
  "logo": "https://MEDIA_ORIGIN/photos/logo.svg",
  "visitorUpload": "https://fixture-subdomain.workers.dev/uploads/visitor-1.jpg",
  "mapLink": "https://maps.example/place/x"
}
`,
  'site/src/data/footer.json': '{"credit":"Built by the agency"}',
};

const REPO_FILES: Record<string, string> = {
  '.spec/workspaces/site/deliverables/development/forms/forms.yaml': `$schema: forms-config-v1
generated: "2026-11-01"
forms:
  - provider: formspark
    form_id: "FORMID-AAAA"
    name: "Main inquiry"
    owner: "fixture-client"
    action: "https://submit-form.com/FORMID-AAAA"
    source: "/"
    source_ref: "/.spec/shared/business/integrations/formspark.yaml"
    spam_protection: botpoison
  - provider: formspark
    form_id: "FORMID-BBBB"
    name: "Secondary inquiry"
    owner: "fixture-client"
    action: "https://submit-form.com/FORMID-BBBB"
    source: "/kontakt/"
    source_ref: "/.spec/shared/business/integrations/formspark.yaml"
`,
  '.spec/workspaces/site/infrastructure/deploy.yaml': `_schema_version: 4.0.0
account_label: tamdoma
worker:
  name: fixture-site
  production_branch: main
  compatibility_date: "2026-11-01"
  build_command: bun run build
  output_dir: site/dist
  repo_subdirectory: site
  uploads:
    bucket_name: fixture-uploads
  uploads_public_base_url: https://fixture-subdomain.workers.dev/uploads/
  workers_dev_url: https://fixture-site.fixture-subdomain.workers.dev
  custom_domains: [fixture-site.test]
  canonical_host: fixture-site.test
`,
  '.spec/shared/business/integrations/lens.yaml': `provider: lens
origin: https://lens.tamdoma.ai
`,
  '.spec/shared/business/integrations/formspark.yaml': `provider: formspark
action_base: https://submit-form.com
`,
  'integrations/lens/review-csp-contract.ts': `export const REVIEW_SCRIPT_ORIGIN = 'https://lens.tamdoma.ai';
export const REVIEW_STYLESHEET_ORIGIN = 'https://lens-widget-production.withered-silence-050f.workers.dev';
export const REVIEW_API_ORIGIN = 'https://lens-api-production.withered-silence-050f.workers.dev';
`,
};

function headersText(origin: string): string {
  return `/*
  Content-Security-Policy: script-src 'self' https://lens.tamdoma.ai https://unpkg.com/@botpoison/ https://cdn.client-widgets.example https://cdn.client-only.example; connect-src 'self' https://lens-api-production.withered-silence-050f.workers.dev *.workers.dev *.pages.dev https://api.botpoison.com; img-src 'self' https://lens-widget-production.withered-silence-050f.workers.dev ${origin}; form-action 'self' https://submit-form.com; base-uri 'self'; object-src 'none';
  X-Content-Type-Options: nosniff
/kontakt/*
  Content-Security-Policy: form-action 'self' https://submit-form.com;
`;
}

interface Fixture {
  repo: string;
  commit: string;
  mediaOrigin: string;
  hits: string[];
}

function buildFixture(): Fixture {
  const media = startMediaServer();
  const repo = tempDir('repo');
  git(repo, ['init', '-q']);
  git(repo, ['config', 'user.email', 'fixture@example.test']);
  git(repo, ['config', 'user.name', 'Fixture']);
  for (const [rel, content] of Object.entries({ ...SITE_FILES, ...REPO_FILES })) {
    write(path.join(repo, rel), content.replaceAll('https://MEDIA_ORIGIN', media.origin));
  }
  write(path.join(repo, 'site/public/_headers'), headersText(media.origin));
  write(path.join(repo, 'site/dist/stale.html'), 'stale tracked dist output');
  write(path.join(repo, 'site/.astro/types.d.ts'), '');
  fs.symlinkSync('index-placeholder.txt', path.join(repo, 'site/public/footer-link.astro'));
  write(path.join(repo, 'site/public/index-placeholder.txt'), 'placeholder\n');
  write(path.join(repo, '.gitignore'), '.temp/\n');
  write(path.join(repo, 'site/.gitignore'), 'node_modules\ndist\n.astro\n.env*\n');
  execFileSync('bun', ['install', '--backend=copyfile'], { cwd: path.join(repo, 'site'), stdio: 'pipe' });
  git(repo, ['add', '-A']);
  git(repo, ['add', '-f', 'site/.env.development', 'site/dist/stale.html', 'site/.astro/types.d.ts']);
  git(repo, ['commit', '-qm', 'fixture site']);
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim();
  // Working-tree states the archive must never carry.
  write(path.join(repo, 'site/untracked-note.txt'), 'untracked');
  fs.appendFileSync(path.join(repo, 'site/src/data/footer.json'), '\n// dirty edit\n');
  return { repo, commit, mediaOrigin: media.origin, hits: media.hits };
}

function answersFile(f: Fixture): string {
  const file = path.join(f.repo, '.temp', 'answers.json');
  write(file, JSON.stringify({
    site: 'https://fixture-site.test',
    includeDist: false,
    footerCredit: 'remove',
    rows: {
      'form:https://submit-form.com/FORMID-AAAA': 'disconnect',
      'form:https://submit-form.com/FORMID-BBBB': 'disconnect',
      'service:https://unpkg.com': 'disconnect',
      'service:https://api.botpoison.com': 'disconnect',
      'service:https://cdn.client-widgets.example': 'disconnect',
      'service:https://cdn.client-only.example': 'disconnect',
    },
    media: {
      copy: true,
      include: [
        `${f.mediaOrigin}/images/about-hero.jpg`,
        `${f.mediaOrigin}/images/redirect-hero.jpg`,
        `${f.mediaOrigin}/images/team.jpg`,
        `${f.mediaOrigin}/images/astro-hero.jpg`,
        `${f.mediaOrigin}/photos/logo.svg`,
        `${f.mediaOrigin}/video/big.mp4`,
      ],
      prefixes: { [`${f.mediaOrigin}/library/`]: '/library/' },
    },
  }, null, 2));
  return file;
}

function workDir(f: Fixture): string {
  return path.join(f.repo, '.temp', 'client-handover', 'run', 'work');
}

function agentRepairs(f: Fixture): void {
  const work = workDir(f);
  const configPath = path.join(work, 'astro.config.mjs');
  fs.writeFileSync(configPath, fs.readFileSync(configPath, 'utf8')
    .replace(/^const buildOrigin.*\n/m, '')
    .replace(/^const writePageMap.*\n/m, ''));
  const indexPath = path.join(work, 'src', 'pages', 'index.html');
  fs.writeFileSync(indexPath, fs.readFileSync(indexPath, 'utf8')
    .replace(/^\s*<script src="https:\/\/unpkg\.com\/@botpoison[^<]*<\/script>\n/m, '')
    .replace(/^\s*<script src="https:\/\/cdn\.client-widgets\.example[^<]*<\/script>\n/m, '')
    .replace(/ data-botpoison-public-key="[^"]*"/, '')
    .replace(/\s*<p>Reference: libraries\/[^<]*<\/p>\n/, '\n'));
  const widgetPath = path.join(work, 'src', 'pages', 'widget.astro');
  fs.writeFileSync(widgetPath, fs.readFileSync(widgetPath, 'utf8')
    .replace(/^\s*<script src="https:\/\/cdn\.client-only\.example[^<]*<\/script>\n/m, ''));
  write(path.join(work, 'src', 'data', 'footer.json'), '{}\n');
}

function preview(f: Fixture) {
  return runScript(['preview', f.repo, '--project', 'site', '--commit', f.commit]);
}

function applyRun(f: Fixture) {
  return runScript(['apply', f.repo, '--answers', answersFile(f)]);
}

function writeRun(f: Fixture, env: Record<string, string> = {}) {
  return runScript(['write', f.repo], env);
}

function packageDirs(f: Fixture): string[] {
  const base = path.join(f.repo, '.temp', 'client-handover');
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter((name) => name.startsWith(f.commit))
    .map((name) => path.join(base, name))
    .filter((dir) => fs.existsSync(path.join(dir, 'export-report.md')) || fs.existsSync(path.join(dir, 'source.zip')));
}

function sourceZip(f: Fixture): { dir: string; zip: string } {
  const dir = packageDirs(f).find((candidate) => fs.existsSync(path.join(candidate, 'source.zip')));
  if (dir === undefined) throw new Error('no package with source.zip');
  return { dir, zip: path.join(dir, 'source.zip') };
}

describe('client handover export', () => {
  test('footer removal without a known literal stays unresolved in review', async () => {
    const f: Fixture = buildFixture();
    git(f.repo, ['rm', '-f', 'site/src/data/footer.json']);
    write(path.join(f.repo, 'site', 'src', 'data', 'shared', 'site-chrome.json'), '{"footer":{"credit":"Built by the agency"}}');
    git(f.repo, ['add', 'site/src/data/shared/site-chrome.json']);
    git(f.repo, ['commit', '-qm', 'move fixture footer data']);
    const commit: string = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: f.repo, encoding: 'utf8' }).trim();
    const moved: Fixture = { ...f, commit };
    expect((await preview(moved)).status).toBe(0);
    agentRepairs(moved);
    fs.rmSync(path.join(workDir(moved), 'src', 'data', 'footer.json'));
    const applied: Awaited<ReturnType<typeof applyRun>> = await applyRun(moved);
    expect(applied.status).toBe(0);
    expect(applied.stdout).toContain('footer credit unresolved');
    expect((await writeRun(moved)).status).toBe(0);
    const report: string = fs.readFileSync(path.join(sourceZip(moved).dir, 'export-report.md'), 'utf8');
    expect(report).toContain('footer credit unresolved');
  });

  test('inventory preserves the gate ownership and action', async () => {
    const f: Fixture = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    const answers: string = path.join(f.repo, '.temp', 'ownership.json');
    write(answers, JSON.stringify({
      site: 'https://fixture-site.test', includeDist: false, footerCredit: 'remove',
      rows: { 'storage:fixture-uploads': 'transfer' },
      owners: { 'storage:fixture-uploads': 'agency' },
      media: { copy: false, include: [], prefixes: {} }, extraTerms: [],
    }));
    const applied: Awaited<ReturnType<typeof runScript>> = await runScript(['apply', f.repo, '--answers', answers]);
    expect(applied.status).toBe(0);
    const reviewRow: string | undefined = applied.stdout.split('\n').find((line: string): boolean => line.includes('row storage:fixture-uploads'));
    expect(reviewRow?.split(' | ').slice(-2)).toEqual(['agency', 'transfer']);
    expect((await writeRun(f)).status).toBe(0);
    const inventory: string = unzipFile(sourceZip(f).zip, 'INVENTORY.md').toString('utf8');
    const inventoryRow: string | undefined = inventory.split('\n').find((line: string): boolean => line.includes('storage:fixture-uploads'));
    expect(inventoryRow?.split(' | ').slice(-2)).toEqual(['agency', 'transfer']);
  });

  test('preview retains archived CSP contribution provenance', async () => {
    const f: Fixture = buildFixture();
    write(path.join(f.repo, 'site', 'csp-policy.json'), JSON.stringify({ contributions: [{
      producer: 'embed:fixture-widget', origin: 'embed', directive: 'script-src',
      source: 'https://receipt-only.example', request_kind: 'script', applicability: 'production',
    }] }));
    git(f.repo, ['add', 'site/csp-policy.json']);
    git(f.repo, ['commit', '-qm', 'record fixture contribution']);
    const commit: string = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: f.repo, encoding: 'utf8' }).trim();
    const result: Awaited<ReturnType<typeof preview>> = await preview({ ...f, commit });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('row service:https://receipt-only.example | csp-policy.json contribution | csp-policy.json');
    expect(fs.existsSync(path.join(workDir(f), 'csp-policy.json'))).toBe(false);
  });

  test('agent review includes removed source lines', async () => {
    const f: Fixture = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    const applied: Awaited<ReturnType<typeof applyRun>> = await applyRun(f);
    expect(applied.status).toBe(0);
    expect(applied.stdout).toContain("-const buildOrigin = require('./build-origin.cjs');");
    expect(applied.stdout).toContain("-const writePageMap = require('./page-map-writer.cjs');");
  });

  test('deploy instructions use the answered SITE in the build command', async () => {
    const f: Fixture = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    expect((await applyRun(f)).status).toBe(0);
    const guide: string = fs.readFileSync(path.join(workDir(f), 'DEPLOY.md'), 'utf8');
    const command: string | undefined = guide.split('\n').find((line: string): boolean => line.startsWith('SITE='));
    expect(command).toBe('SITE=https://fixture-site.test bun run build');
  });

  test('preview reports inventory, media and scan hits and writes only under .temp', async () => {
    const f = buildFixture();
    const statusBefore = execFileSync('git', ['status', '--porcelain'], { cwd: f.repo, encoding: 'utf8' });
    const result = await preview(f);
    expect(result.status).toBe(0);
    const out = result.stdout;
    expect(out).toContain('submit-form.com/FORMID-AAAA');
    expect(out).toContain('formspark.yaml');
    expect(out).toContain('fixture-uploads');
    expect(out).toContain('deploy.yaml');
    expect(out).toContain(`${f.mediaOrigin}/images/about-hero.jpg`);
    expect(out).toContain(`${f.mediaOrigin}/video/big.mp4`);
    expect(out).toContain(`${f.mediaOrigin}/library/`);
    expect(out).toContain('1024');
    expect(out).toContain('.spec/');
    expect(out).toContain('page-map-writer.cjs');
    expect(out).toContain('lens.tamdoma.ai');
    const statusAfter = execFileSync('git', ['status', '--porcelain'], { cwd: f.repo, encoding: 'utf8' });
    const outsideTemp = (status: string) => status.split('\n').filter((line) => line.trim() !== '' && !line.includes('.temp/')).sort();
    expect(outsideTemp(statusAfter)).toEqual(outsideTemp(statusBefore));
  });

  test('apply and write produce a clean package', async () => {
    const f = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    const apply = await applyRun(f);
    expect(apply.status).toBe(0);
    expect(apply.stdout).toContain('residue: none');
    expect(apply.stdout).toContain('unlisted differences: none');
    expect(apply.stdout).toContain('new CSP findings: none');
    expect(apply.stdout).toContain('@@');
    const writeResult = await writeRun(f);
    expect(writeResult.status).toBe(0);
    const { zip } = sourceZip(f);
    const entries = unzipList(zip);
    for (const need of [
      'astro.config.mjs', 'package.json', 'bun.lock', 'tsconfig.json', 'wrangler.jsonc',
      'site-url.cjs', 'sitemap-finalizer.cjs', 'media-worker.mjs',
      'scripts/build.mjs', 'vendor/tiny/package.json',
      'src/pages/index.html', 'src/pages/kontakt/index.html', 'src/pages/widget.astro',
      'src/data/media.json', 'public/_headers', 'public/robots.txt',
      'public/images/about-hero.jpg', 'public/images/redirect-hero.jpg', 'public/images/team.jpg',
      'public/images/astro-hero.jpg',
      'public/library/a.jpg', 'public/library/b.jpg',
      'public/photos/logo.svg', 'public/video/big.mp4',
      'DEPLOY.md', 'INVENTORY.md',
    ]) {
      expect(entries).toContain(need);
    }
    for (const banned of [
      'build-origin.cjs', 'page-map-writer.cjs', 'lens-review-worker.mjs', 'review-csp-contract.ts',
      'font-delivery.json', 'csp-policy.json', 'manifest.yaml',
      '.indexability-intent.json', '.page-bindings.json', '.page-map.json', '.render-coverage-report.json',
      '.env.development', '.env', 'untracked-note.txt', 'footer-link.astro',
    ]) {
      expect(entries).not.toContain(banned);
    }
    expect(entries.every((entry) => !entry.startsWith('dist/') && !entry.startsWith('.astro/') && !entry.includes('/.git') && !entry.startsWith('.env'))).toBe(true);
    const indexHtml = unzipFile(zip, 'src/pages/index.html').toString('utf8');
    expect(indexHtml.match(/REPLACE-WITH-YOUR-FORM-ID/g)?.length).toBe(1);
    const kontaktHtml = unzipFile(zip, 'src/pages/kontakt/index.html').toString('utf8');
    expect(kontaktHtml.match(/REPLACE-WITH-YOUR-FORM-ID/g)?.length).toBe(1);
    expect(indexHtml).not.toContain('FORMID-AAAA');
    expect(indexHtml).not.toContain('FORMID-BBBB');
    expect(kontaktHtml).not.toContain('FORMID-BBBB');
    expect(indexHtml).toContain('/images/about-hero.jpg');
    expect(indexHtml).not.toContain(f.mediaOrigin);
    expect(unzipFile(zip, 'public/images/about-hero.jpg')).toEqual(mediaBytes('/images/about-hero.jpg'));
    expect(unzipFile(zip, 'public/images/redirect-hero.jpg')).toEqual(mediaBytes('/images/about-hero.jpg'));
    expect(unzipFile(zip, 'public/video/big.mp4').length).toBe(26 * 1024 * 1024);
    const mediaJson = unzipFile(zip, 'src/data/media.json').toString('utf8');
    expect(mediaJson).toContain('"baseUrl": "/library/"');
    expect(mediaJson).toContain('/photos/logo.svg');
    expect(mediaJson).toContain('https://fixture-subdomain.workers.dev/uploads/visitor-1.jpg');
    expect(mediaJson).not.toContain(f.mediaOrigin);
    expect(f.hits).not.toContain('/uploads/visitor-1.jpg');
    const headers = unzipFile(zip, 'public/_headers').toString('utf8');
    const originalLine = headersText(f.mediaOrigin).split('\n').find((line) => line.includes('Content-Security-Policy')) as string;
    const cleanedLine = headers.split('\n').find((line) => line.includes('Content-Security-Policy')) as string;
    const tokens = (line: string) => line.replace(/.*Content-Security-Policy:\s*/, '').split(';')
      .flatMap((directive) => directive.trim().split(/\s+/)).filter(Boolean);
    const removed = ['https://lens.tamdoma.ai', 'https://unpkg.com/@botpoison/', 'https://cdn.client-widgets.example',
      'https://cdn.client-only.example',
      'https://lens-widget-production.withered-silence-050f.workers.dev', 'https://lens-api-production.withered-silence-050f.workers.dev',
      '*.workers.dev', '*.pages.dev', 'https://api.botpoison.com', f.mediaOrigin];
    expect(tokens(cleanedLine).filter((token) => !tokens(originalLine).includes(token))).toEqual([]);
    expect(tokens(originalLine).filter((token) => !tokens(cleanedLine).includes(token)).sort()).toEqual([...removed].sort());
    const otherLines = (text: string) => text.split('\n').filter((line) => !line.includes('Content-Security-Policy'));
    expect(otherLines(headers)).toEqual(otherLines(headersText(f.mediaOrigin)));
    const deploy = unzipFile(zip, 'DEPLOY.md').toString('utf8');
    const inventory = unzipFile(zip, 'INVENTORY.md').toString('utf8');
    for (const text of [deploy, inventory]) {
      expect(text).not.toContain('fixture-secret-value-9f3');
      expect(text).not.toContain('SITE_TOKEN');
    }
    expect(deploy).toContain('bun run build');
    expect(deploy).toContain('https://fixture-site.test');
    expect(deploy).toContain(f.commit);
    expect(deploy).toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(deploy.indexOf('REPLACE-WITH-YOUR-FORM-ID')).toBeGreaterThan(-1);
    expect(deploy.indexOf('src/pages/index.html')).toBeGreaterThan(-1);
    expect(deploy.indexOf('REPLACE-WITH-YOUR-FORM-ID')).toBeLessThan(deploy.indexOf('bun install'));
    expect(deploy).toContain('public/video/big.mp4');
    expect(inventory).toContain('submit-form.com/FORMID-AAAA');
    expect(inventory).toContain('fixture-uploads');
  });

  test('preview discovers media and services that only the build emits', async () => {
    const f = buildFixture();
    const result = await preview(f);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`${f.mediaOrigin}/images/astro-hero.jpg`);
    expect(result.stdout).toContain('640');
    expect(result.stdout).toContain('row service:https://cdn.client-only.example');
  });

  test('a removed origin at a route-scoped policy shows the CSP finding', async () => {
    const f = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    const headersPath = path.join(workDir(f), 'public', '_headers');
    const text = fs.readFileSync(headersPath, 'utf8');
    const [first, ...rest] = text.split('/kontakt/*');
    fs.writeFileSync(headersPath, [first, rest.join('/kontakt/*').replace(' https://submit-form.com', '')].join('/kontakt/*'));
    const apply = await applyRun(f);
    expect(apply.stdout).toMatch(/new CSP findings: [1-9]/);
    expect(apply.stdout).toContain('request https://submit-form.com');
  });

  test('a removed origin a remaining request needs shows the CSP finding', async () => {
    const f = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    const headersPath = path.join(workDir(f), 'public', '_headers');
    fs.writeFileSync(headersPath, fs.readFileSync(headersPath, 'utf8').replace(' https://submit-form.com', ''));
    const apply = await applyRun(f);
    expect(apply.stdout).toMatch(/new CSP findings: [1-9]/);
    expect(apply.stdout).toContain('request https://submit-form.com');
  });

  test('residue and unlisted edits are named and written into export-report.md', async () => {
    const f = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    write(path.join(workDir(f), 'src', 'data', 'extra.json'), '{"see":".spec/workspaces/site/x.yaml"}');
    const robots = path.join(workDir(f), 'public', 'robots.txt');
    fs.appendFileSync(robots, 'x');
    const apply = await applyRun(f);
    expect(apply.stdout).toContain('extra.json');
    expect(apply.stdout).toMatch(/unlisted difference/i);
    expect(apply.stdout).toContain('robots.txt');
    expect(packageDirs(f).filter((dir) => fs.existsSync(path.join(dir, 'source.zip')))).toEqual([]);
    const writeResult = await writeRun(f);
    expect(writeResult.status).toBe(0);
    const dir = packageDirs(f).find((candidate) => fs.existsSync(path.join(candidate, 'export-report.md')));
    expect(dir).toBeDefined();
    const report = fs.readFileSync(path.join(dir as string, 'export-report.md'), 'utf8');
    expect(report).toContain('extra.json');
    expect(report).toContain('.spec/');
    expect(report).toContain('robots.txt');
  });

  test('a second write on the same commit creates a new folder and keeps the first byte-identical', async () => {
    const f = buildFixture();
    expect((await preview(f)).status).toBe(0);
    agentRepairs(f);
    expect((await applyRun(f)).status).toBe(0);
    const stamp = '2026-11-12T01-02-03Z';
    const env = { HANDOVER_NOW: stamp };
    expect((await writeRun(f, env)).status).toBe(0);
    const base = path.join(f.repo, '.temp', 'client-handover');
    const first = path.join(base, `${f.commit}-${stamp}`);
    expect(fs.existsSync(path.join(first, 'source.zip'))).toBe(true);
    const firstZip = fs.readFileSync(path.join(first, 'source.zip'));
    const firstReport = fs.readFileSync(path.join(first, 'export-report.md'));
    expect((await writeRun(f, env)).status).toBe(0);
    const second = path.join(base, `${f.commit}-${stamp}-2`);
    expect(fs.existsSync(path.join(second, 'source.zip'))).toBe(true);
    expect(fs.readFileSync(path.join(first, 'source.zip'))).toEqual(firstZip);
    expect(fs.readFileSync(path.join(first, 'export-report.md'))).toEqual(firstReport);
  });
});
