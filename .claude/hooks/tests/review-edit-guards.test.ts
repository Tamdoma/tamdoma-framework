/**
 * review-edit-guards Test
 *
 * review-edit-guards leaf criteria 1b, 2 and 3 against the real
 * check-review-edit.ts CLI in a temp project:
 * - a website page holding a section with only its heading (comments and ---
 *   lines allowed) fails `check website` with `section_blank`; the same page
 *   with body text passes (criterion 1, review half);
 * - a unit spec named by the manifest's spec_path rows, a file under
 *   .spec/shared/business/ or the workspace meta-mapping.md changed by a shell
 *   command between record and check fails with `input_changed <path>`
 *   (criterion 2);
 * - `record` with an unresolvable spec_path exits non-zero naming it, and
 *   `check` on a before record with no input hash map exits non-zero naming
 *   the map (criterion 3).
 * All writes between record and check go through `sh -c`, the channel #808
 * used, so the hash, not a write hook, is what sees them.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const SCRIPT: string = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const WS_REL = '.spec/workspaces/website';
const BUSINESS_REL = '.spec/shared/business';
const META_REL = WS_REL + '/deliverables/testing/seo-planning/run-1/meta-mapping.md';
const SPEC_REL = WS_REL + '/context/writing/hollow-brook/unit-specs';

interface RunResult { code: number; stdout: string; stderr: string }
interface Site { root: string; pages: string; record: string; project: TempProjectRoot }

const projects: TempProjectRoot[] = [];
afterAll(() => {
  for (const project of projects.splice(0)) project.cleanup();
});

function runIn(root: string, args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', SCRIPT, ...args], {
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// A Bash write in the temp project: the review worker's channel in #808.
function sh(root: string, command: string): void {
  const proc = Bun.spawnSync(['sh', '-c', command], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  expect(proc.exitCode, 'sh failed: ' + command + ' -> ' + proc.stderr.toString()).toBe(0);
}

const page = (title: string, sectionBody: string): string => [
  '---',
  'title: ' + title,
  '---',
  '',
  '<!-- section: hero -->',
  '# ' + title,
  sectionBody,
  '<!-- /section -->',
  '',
  '<!-- section: details -->',
  '## Details',
  '',
  'One plain sentence of body copy.',
  '<!-- /section -->',
  '',
  '<!-- METADATA -->',
  '',
].join('\n');

const SPEC = 'unit: homepage\ninputs:\n  sections:\n    - hero\n    - details\n';

// Two-page website target with one real spec, one business file and one
// seo-planning meta-mapping in the workspace layout the lane resolves.
function buildSite(name: string, options: { heroBody?: string; specPath?: string } = {}): Site {
  const project: TempProjectRoot = createTempProjectRoot('review-edit-guards-' + name + '-');
  projects.push(project);
  Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: project.root });
  const root: string = project.root;
  const pages: string = path.join(root, WS_REL, 'deliverables/writing/pages/hollow-brook');
  fs.mkdirSync(pages, { recursive: true });
  fs.writeFileSync(path.join(pages, 'homepage.md'), page('Home', options.heroBody ?? ''));
  fs.writeFileSync(path.join(pages, 'about.md'), page('About', 'A second sentence keeps this section honest.'));
  const specDir: string = path.join(root, SPEC_REL);
  fs.mkdirSync(specDir, { recursive: true });
  fs.writeFileSync(path.join(specDir, 'homepage.yaml'), SPEC);
  fs.mkdirSync(path.join(root, BUSINESS_REL, 'brand'), { recursive: true });
  fs.writeFileSync(path.join(root, BUSINESS_REL, 'brand', 'voice.md'), '# voice\n');
  fs.mkdirSync(path.dirname(path.join(root, META_REL)), { recursive: true });
  fs.writeFileSync(path.join(root, META_REL), '| route | h1 |\n');
  const specPath: string = options.specPath ?? '/' + SPEC_REL + '/homepage.yaml';
  fs.writeFileSync(path.join(pages, 'manifest.yaml'), [
    'units:',
    '  - unit_id: homepage',
    '    path: homepage.md',
    '    spec_path: ' + specPath,
    '    route: /',
    '  - unit_id: about',
    '    path: about.md',
    '    spec_path: ' + '/' + SPEC_REL + '/about.yaml',
    '    route: /about/',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(specDir, 'about.yaml'), SPEC);
  fs.mkdirSync(path.join(root, '.temp'), { recursive: true });
  return { root, pages, record: path.join(root, '.temp', name + '.before.json'), project };
}

const record = (site: Site, ...extra: string[]): RunResult =>
  runIn(site.root, ['record', 'website', site.pages, site.record, ...extra]);
const check = (site: Site, ...extra: string[]): RunResult =>
  runIn(site.root, ['check', 'website', site.pages, site.record, ...extra]);

describe('section_blank: a heading-only section fails check website', () => {
  test('a section emptied to its heading, --- lines and comments reports section_blank', () => {
    const site: Site = buildSite('blank', { heroBody: 'Body copy the review will delete.' });
    expect(record(site).code).toBe(0);
    // The #808 channel: a shell command empties the section to its heading.
    sh(site.root, `cat > '${path.join(site.pages, 'homepage.md')}' <<'EOF'
${page('Home', '')}EOF`);
    const result: RunResult = check(site);
    expect(result.code, 'check must fail: ' + result.stderr).toBe(1);
    expect(result.stdout).toContain('REVIEW_EDIT_FINDING section_blank homepage.md hero');
  });

  test('a section that was heading-only before the review still reports section_blank', () => {
    const site: Site = buildSite('blank-both', { heroBody: '' });
    expect(record(site).code).toBe(0);
    const result: RunResult = check(site);
    expect(result.code).toBe(1);
    expect(result.stdout).toContain('REVIEW_EDIT_FINDING section_blank homepage.md hero');
  });

  test('the same page with body text in the section is clean', () => {
    const site: Site = buildSite('body', { heroBody: 'Body copy the review keeps.' });
    expect(record(site).code).toBe(0);
    const result: RunResult = check(site);
    expect(result, 'check output: ' + result.stdout + result.stderr).toMatchObject({ code: 0, stdout: '' });
  });
});

describe('input_changed: a source file edited by shell between record and check fails', () => {
  const cases: { name: string; mutate: (site: Site) => string }[] = [
    {
      name: 'a unit spec named by a manifest spec_path row',
      mutate: (site) => {
        const spec: string = path.join(site.root, SPEC_REL, 'homepage.yaml');
        sh(site.root, `printf 'note: edited\\n' >> '${spec}'`);
        return SPEC_REL + '/homepage.yaml';
      },
    },
    {
      name: 'a file under .spec/shared/business/',
      mutate: (site) => {
        sh(site.root, `printf '# voice v2\\n' > '${path.join(site.root, BUSINESS_REL, 'brand', 'voice.md')}'`);
        return BUSINESS_REL + '/brand/voice.md';
      },
    },
    {
      name: 'the workspace meta-mapping.md',
      mutate: (site) => {
        sh(site.root, `printf '| route | h1 |\\n| / | New H1 |\\n' > '${path.join(site.root, META_REL)}'`);
        return META_REL;
      },
    },
    {
      name: 'a spec deleted between record and check',
      mutate: (site) => {
        sh(site.root, `rm '${path.join(site.root, SPEC_REL, 'about.yaml')}'`);
        return SPEC_REL + '/about.yaml';
      },
    },
    {
      name: 'a business file added between record and check',
      mutate: (site) => {
        sh(site.root, `printf 'new fact\\n' > '${path.join(site.root, BUSINESS_REL, 'facts.md')}'`);
        return BUSINESS_REL + '/facts.md';
      },
    },
  ];

  for (const c of cases) {
    test(c.name, () => {
      const site: Site = buildSite('input-' + c.name.split(' ')[1], { heroBody: 'Body.' });
      expect(record(site).code).toBe(0);
      const rel: string = c.mutate(site);
      const result: RunResult = check(site);
      expect(result.code, 'check must fail: ' + result.stderr).toBe(1);
      expect(result.stdout, result.stdout).toContain('REVIEW_EDIT_FINDING input_changed ' + rel);
    });
  }

  test('a hidden business file edited between record and check fails', () => {
    const site: Site = buildSite('input-hidden-business', { heroBody: 'Body.' });
    const rel: string = path.join(BUSINESS_REL, 'brand', '.voice.md');
    const file: string = path.join(site.root, rel);
    fs.copyFileSync(path.join(site.root, BUSINESS_REL, 'brand', 'voice.md'), file);
    expect(record(site).code).toBe(0);

    sh(site.root, `printf '# voice v2\\n' > '${file}'`);

    const result: RunResult = check(site);
    expect(result.code, result.stderr).toBe(1);
    expect(result.stdout).toContain(`REVIEW_EDIT_FINDING input_changed ${rel} changed`);
  });

  test('every input unchanged is clean', () => {
    const site: Site = buildSite('input-clean', { heroBody: 'Body.' });
    expect(record(site).code).toBe(0);
    const result: RunResult = check(site);
    expect(result, 'check output: ' + result.stdout + result.stderr).toMatchObject({ code: 0, stdout: '' });
  });
});

describe('record and check input errors', () => {
  test('record given a spec_path that does not resolve exits non-zero naming it and writes no record', () => {
    const dangling: string = '/' + SPEC_REL + '/gone.yaml';
    const site: Site = buildSite('dangling', { heroBody: 'Body.', specPath: dangling });
    const result: RunResult = record(site);
    expect(result.code, 'record must fail').not.toBe(0);
    expect(result.stderr + result.stdout).toContain(dangling);
    expect(fs.existsSync(site.record), 'no record file written').toBe(false);
  });

  test('check given a before record with no input hash map exits non-zero naming it', () => {
    const site: Site = buildSite('no-map', { heroBody: 'Body.' });
    expect(record(site).code).toBe(0);
    const recordText: Record<string, unknown> = JSON.parse(fs.readFileSync(site.record, 'utf8'));
    delete recordText.input_hashes;
    fs.writeFileSync(site.record, JSON.stringify(recordText, null, 2) + '\n');
    const result: RunResult = check(site);
    expect(result.code, 'check must fail').not.toBe(0);
    expect(result.stderr + result.stdout).toContain('input_hashes');
  });
});
