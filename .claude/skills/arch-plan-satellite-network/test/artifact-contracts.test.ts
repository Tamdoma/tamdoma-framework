// Criteria 6 (loaders), 7 (one link-plan schema) and 8 (stop message).
// Each loader is imported per test so a missing module fails only its own case.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILLS = path.join(WORKTREE, '.claude/skills');
const WRITER_FIXTURE = path.join(SKILLS, 'write-satellite-content/test/fixtures/writer-handoff-no-layout-key');
const SPINE_SITE = path.join(WORKTREE, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1');

interface StopShape {
  name: string;
  message: string;
  code: string;
  file: string;
  field: string;
}

interface LoaderCase {
  prefix: 'SITEMAP' | 'PERSONA' | 'LINK_PLAN' | 'DILUTORS';
  module: string;
  load: string;
  parse: string;
  fixture: string;
  breakField: string;
  breakValue: (value: Record<string, unknown>) => Record<string, unknown>;
}

const CASES: LoaderCase[] = [
  {
    prefix: 'SITEMAP',
    module: '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract',
    load: 'loadSitemap',
    parse: 'parseSitemap',
    fixture: path.join(WRITER_FIXTURE, 'sitemap.json'),
    breakField: 'site_type',
    breakValue: ({ site_type: _drop, ...rest }) => rest
  },
  {
    prefix: 'PERSONA',
    module: '../../arch-define-entity/scripts/persona-contract',
    load: 'loadPersona',
    parse: 'parsePersona',
    fixture: path.join(SPINE_SITE, '01-persona/persona.json'),
    breakField: 'editorial_identity',
    breakValue: ({ editorial_identity: _drop, ...rest }) => rest
  },
  {
    prefix: 'LINK_PLAN',
    module: '../scripts/link-plan-contract',
    load: 'loadLinkPlan',
    parse: 'parseLinkPlan',
    fixture: path.join(SPINE_SITE, '04-content/link-plan.json'),
    breakField: 'rank_topn_slug',
    breakValue: (value) => {
      const { rank_topn_slug: _drop, ...rest } = value;
      return { ...rest, site_placement: 'rank' };
    }
  },
  {
    prefix: 'DILUTORS',
    module: '../scripts/link-plan-contract',
    load: 'loadDilutors',
    parse: 'parseDilutors',
    fixture: path.join(SPINE_SITE, '04-content/dilutors.json'),
    breakField: 'dilutors',
    breakValue: (value) => {
      const pages = value.pages as Record<string, unknown>[];
      // withdrawn-dilutor-drop relaxed per-page minItems to 0 (a drop leaves
      // a row empty), so the empty-row break is now a legal document; the
      // surviving per-page bound is maxItems 10.
      const entry = (pages[0].dilutors as Record<string, unknown>[])[0];
      return { ...value, pages: [{ ...pages[0], dilutors: Array.from({ length: 11 }, () => entry) }, ...pages.slice(1)] };
    }
  }
];

const tmpRoots: string[] = [];
afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

function tmpFile(name: string, text: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-contracts-'));
  tmpRoots.push(dir);
  const file = path.join(dir, name);
  fs.writeFileSync(file, text);
  return file;
}

function readFixture(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function catchStop(run: () => unknown): StopShape {
  let thrown: unknown = null;
  try {
    run();
  } catch (err) {
    thrown = err;
  }
  expect(thrown).toBeInstanceOf(Error);
  return thrown as StopShape;
}

function expectStopMessage(stop: StopShape, code: string, file: string): void {
  expect(stop.name).toBe('ArtifactLoadStop');
  expect(stop.code).toBe(code);
  expect(stop.file).toBe(file);
  expect(stop.message.startsWith(code + ': file=' + file + ' field=')).toBe(true);
  expect(stop.message).not.toContain('HALT:');
  expect(stop.message).not.toContain('MISSING_INPUT');
}

type Fn = (...args: unknown[]) => unknown;

async function loaderFns(c: LoaderCase): Promise<{ load: Fn; parse: Fn }> {
  const mod = (await import(c.module)) as Record<string, Fn>;
  expect(typeof mod[c.load]).toBe('function');
  expect(typeof mod[c.parse]).toBe('function');
  return { load: mod[c.load], parse: mod[c.parse] };
}

describe('artifact loaders', () => {
  for (const c of CASES) {
    test(c.load + ' returns the valid fixture and parse accepts the same value', async () => {
      const { load, parse } = await loaderFns(c);
      const value = readFixture(c.fixture);
      expect(load(c.fixture)).toEqual(value);
      expect(parse(value, c.fixture)).toEqual(value);
    });

    test(c.load + ' stops ' + c.prefix + '_MISSING on an absent file', async () => {
      const { load } = await loaderFns(c);
      const file = path.join(path.dirname(tmpFile('anchor', '')), 'absent.json');
      const stop = catchStop(() => load(file));
      expectStopMessage(stop, c.prefix + '_MISSING', file);
    });

    test(c.load + ' stops ' + c.prefix + '_UNREADABLE on bad JSON', async () => {
      const { load } = await loaderFns(c);
      const file = tmpFile('bad.json', '{ not json');
      const stop = catchStop(() => load(file));
      expectStopMessage(stop, c.prefix + '_UNREADABLE', file);
    });

    test(c.load + ' stops ' + c.prefix + '_INVALID naming the bad field', async () => {
      const { load, parse } = await loaderFns(c);
      const broken = c.breakValue(readFixture(c.fixture));
      const file = tmpFile('broken.json', JSON.stringify(broken));
      const stop = catchStop(() => load(file));
      expectStopMessage(stop, c.prefix + '_INVALID', file);
      expect(stop.field).toContain(c.breakField);
      expect(stop.message).toContain('field=' + stop.field);
      const parseStop = catchStop(() => parse(broken, file));
      expect(parseStop.code).toBe(c.prefix + '_INVALID');
    });
  }
});

describe('one link-plan schema', () => {
  // History records under issues/ may name the retired path; the check
  // excludes them. The needle is concatenated so the grep never matches
  // this file itself.
  const RETIRED_LINK_PLAN_NEEDLE = 'write-network-link-plan/' + 'link-plan' + '.schema.json';
  const RETIRED_LINK_PLAN_GREP_ARGV = ['git', 'grep', '-n', '--fixed-strings', RETIRED_LINK_PLAN_NEEDLE, '--', ':!issues'];

  test('the write-network-link-plan copy is gone and no file references its path', () => {
    const oldRel = '.claude/skills/write-network-link-plan/' + 'link-plan' + '.schema.json';
    expect(fs.existsSync(path.join(WORKTREE, oldRel))).toBe(false);
    expect(fs.existsSync(path.join(SKILLS, 'arch-plan-satellite-network/schemas/link-plan.schema.json'))).toBe(true);
    const grep = Bun.spawnSync(RETIRED_LINK_PLAN_GREP_ARGV, {
      cwd: WORKTREE,
      stdout: 'pipe',
      stderr: 'pipe'
    });
    expect(grep.stdout.toString()).toBe('');
    expect(grep.exitCode).toBe(1);
  });

  test('the grep still catches a tracked file outside issues/ and ignores one under issues/', () => {
    // Lifecycle worktrees sparse-hide issues/, so the live-tree test above
    // cannot observe the exclusion there. This scratch repo proves both
    // directions: the needle under issues/ is skipped, outside it is caught.
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'link-plan-grep-'));
    try {
      const outside = path.join(scratch, 'docs', 'notes.md');
      const inside = path.join(scratch, 'issues', 'history', 'note.md');
      fs.mkdirSync(path.dirname(outside), { recursive: true });
      fs.mkdirSync(path.dirname(inside), { recursive: true });
      fs.writeFileSync(outside, 'retired: ' + RETIRED_LINK_PLAN_NEEDLE + '\n');
      fs.writeFileSync(inside, 'retired: ' + RETIRED_LINK_PLAN_NEEDLE + '\n');
      for (const argv of [['init', '--quiet', scratch], ['-C', scratch, 'add', '-A']]) {
        const run = Bun.spawnSync(['git', ...argv], { stdout: 'pipe', stderr: 'pipe' });
        expect(run.exitCode).toBe(0);
      }
      const grep = Bun.spawnSync(RETIRED_LINK_PLAN_GREP_ARGV, { cwd: scratch, stdout: 'pipe', stderr: 'pipe' });
      const out = grep.stdout.toString();
      expect(grep.exitCode).toBe(0);
      expect(out).toContain('docs/notes.md');
      expect(out).not.toContain('issues/');
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  });
});
