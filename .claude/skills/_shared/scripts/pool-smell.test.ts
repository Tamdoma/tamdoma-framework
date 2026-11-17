import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { poolCopyGroupsFromData, scanPools } from './pool-smell';
import type { PoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

const tmpRoots: string[] = [];

function tmpRoot(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pool-smell-'));
  tmpRoots.push(dir);
  return dir;
}

afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

function writeJson(filePath: string, value: object): string {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value));
  return filePath;
}

function cleanPools(root: string): PoolPaths {
  fs.mkdirSync(path.join(root, 'name-pools'), { recursive: true });
  writeJson(path.join(root, 'name-pools', 'clinical.json'), {
    _schema_version: '1.0.0',
    topics: ['Quiet Harbor', 'Steady Field', 'Copper Line', 'Open Ledger', 'North Beacon']
  });
  fs.mkdirSync(path.join(root, 'slug-pools', 'service'), { recursive: true });
  writeJson(path.join(root, 'slug-pools', 'service', 'default.json'), {
    slugs: ['drain-cleaning', 'leak-repair', 'water-heater-install', 'fixture-replacement', 'pipe-inspection']
  });
  return {
    name_pool_dir: path.join(root, 'name-pools'),
    slug_pool_dir: path.join(root, 'slug-pools'),
    name_topics: { kind: 'archetype_pool' },
    qa_questions_path: writeJson(path.join(root, 'qa-questions.json'), {
      questions: [
        { question: 'Why is my sink draining slowly?', slug: 'why-is-my-sink-draining-slowly', group: 'Drains' },
        { question: 'What causes low water pressure?', slug: 'what-causes-low-water-pressure', group: 'Pressure' }
      ]
    }),
    qa_topics_path: writeJson(path.join(root, 'qa-topics.json'), { topics: ['Drain Maintenance', 'Bathroom Fixtures', 'Water Heaters'] }),
    neighborhoods_path: writeJson(path.join(root, 'neighborhoods.json'), { neighborhoods: ['Starr Pass', 'Dunbar Spring', 'Sam Hughes'] }),
    qa_geo_scopes_path: writeJson(path.join(root, 'qa-geo-scopes.json'), { scopes: ['Flowing Wells', 'Midtown', 'Foothills'] }),
    page_records_path: writeJson(path.join(root, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: ['https://example.com/seed'] })
  };
}

function cleanProviders(root: string): string {
  return writeJson(path.join(root, 'providers.json'), {
    active: true,
    client: { name: 'Copper State Air', website: 'https://example.com' },
    geographies: [{
      target_city: 'Phoenix',
      providers: [
        { name: 'Copper State Air', website: { value: 'https://a.example', source_url: 'https://delve.example.com/a' } },
        { name: 'Desert Breeze HVAC', website: { value: 'https://b.example', source_url: 'https://delve.example.com/b' } }
      ],
      ranking: {
        criterion: 'rating',
        direction: 'desc',
        order: ['Copper State Air', 'Desert Breeze HVAC'],
        evidence: [
          { provider: 'Copper State Air', value: 4.9, source_url: 'https://delve.example.com/src', observed_at: '2026-01-01' },
          { provider: 'Desert Breeze HVAC', value: 4.4, source_url: 'https://delve.example.com/src2', observed_at: '2026-01-01' }
        ]
      }
    }]
  });
}

describe('scanPools', () => {
  test('numbered why-aesthetic-care-answer slug pool fails', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    writeJson(path.join(root, 'slug-pools', 'service', 'default.json'), {
      slugs: Array.from({ length: 60 }, (_, index) => 'why-aesthetic-care-answer-' + String(index + 1).padStart(2, '0'))
    });
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'slug-pools/service/default.json' && failure.reason.includes('phrase repetition'))).toBe(true);
  });

  test('numbered qa-questions pool fails', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    writeJson(pools.qa_questions_path, {
      questions: Array.from({ length: 60 }, (_, index) => ({
        question: 'What should homeowners check before service number ' + (index + 1) + '?',
        slug: 'what-should-homeowners-check-' + String(index + 1).padStart(2, '0'),
        group: 'Topic ' + (index + 1)
      }))
    });
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'qa-questions' && failure.reason.includes('phrase repetition'))).toBe(true);
  });

  test('numbered network name-topics pool fails', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    pools.name_topics = {
      kind: 'network',
      name_topics_path: writeJson(path.join(root, 'name-topics.json'), {
        topics: Array.from({ length: 60 }, (_, index) => 'Comfort Topic ' + String(index + 1).padStart(2, '0'))
      })
    };
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'name-topics' && failure.reason.includes('phrase repetition'))).toBe(true);
  });

  test('clean pools pass and source URLs are never keyed', () => {
    const root = tmpRoot();
    const failures = scanPools(cleanPools(root), cleanProviders(root));
    expect(failures).toEqual([]);
  });

  test('formulaic patterns fail', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    writeJson(pools.qa_topics_path, { topics: ['Top 7 fixes', 'Why every home should flush', 'Coil Cleaning'] });
    const failures = scanPools(pools, cleanProviders(root));
    const reasons = failures.filter((failure) => failure.pool === 'qa-topics').map((failure) => failure.reason);
    expect(reasons.filter((reason) => reason.includes('formulaic pattern'))).toHaveLength(2);
  });

  test('duplicate pool phrases fail case-insensitively', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    writeJson(pools.qa_topics_path, { topics: ['Drain Maintenance', 'drain maintenance', 'Water Heaters'] });
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'qa-topics' && failure.reason.includes('duplicate pool phrase'))).toBe(true);
  });

  test('page-records titles and slugs are scanned under the same bans', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    writeJson(pools.page_records_path, {
      _schema_version: '1.0.0',
      records: [
        { record_id: 'amber-service-notes', subject: 'amber service notes', title: 'Amber Service Notes', slug: 'amber-service-notes', group: 'Service', page_kind: 'article', route_key: 'default' },
        { record_id: 'top-7-repair-notes', subject: 'top 7 repair notes', title: 'Top 7 Repair Notes', slug: 'top-7-repair-notes', group: 'Service', page_kind: 'article', route_key: 'default' }
      ],
      sources: ['https://example.com/seed']
    });
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'page-records' && failure.reason.includes('title'))).toBe(true);
    expect(failures.some((failure) => failure.pool === 'page-records' && failure.reason.includes('slug'))).toBe(true);
  });

  test('poolCopyGroupsFromData emits title and slug groups from records', () => {
    const groups = poolCopyGroupsFromData({
      records: [{ title: 'Amber Service Notes', slug: 'amber-service-notes' }, { title: 'Copper Drain Guide', slug: 'copper-drain-guide' }]
    });
    expect(groups).toEqual([
      { field: 'title', values: ['Amber Service Notes', 'Copper Drain Guide'] },
      { field: 'slug', values: ['amber-service-notes', 'copper-drain-guide'] }
    ]);
  });

  test('missing pool file is reported', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    fs.rmSync(pools.qa_geo_scopes_path);
    const failures = scanPools(pools, cleanProviders(root));
    expect(failures.some((failure) => failure.pool === 'qa-geo-scopes' && failure.reason.includes('missing'))).toBe(true);
  });
});

describe('pool-smell CLI', () => {
  function runCli(poolPathsJson: string, providersPath: string): { exitCode: number; output: string } {
    const result = Bun.spawnSync({
      cmd: [process.execPath, path.join(import.meta.dir, 'pool-smell.ts'), poolPathsJson, providersPath],
      stdout: 'pipe',
      stderr: 'pipe'
    });
    return { exitCode: result.exitCode, output: result.stdout.toString() + result.stderr.toString() };
  }

  test('exit 0 on clean pools', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    const providers = cleanProviders(root);
    const poolPathsJson = writeJson(path.join(root, 'pool-paths.json'), pools);
    const clean = runCli(poolPathsJson, providers);
    expect(clean.exitCode).toBe(0);
  });

  // satellite-research-counts: phrase patterns and repetition shares are
  // evidence for the research session; only an exact duplicate is blocking.
  test('pattern and repetition findings print POOL_SMELL_EVIDENCE and exit 0', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    const providers = cleanProviders(root);
    const poolPathsJson = writeJson(path.join(root, 'pool-paths.json'), pools);
    writeJson(pools.qa_topics_path, { topics: Array.from({ length: 60 }, (_, index) => 'Comfort Topic ' + (index + 1)) });
    const dirty = runCli(poolPathsJson, providers);
    expect(dirty.exitCode).toBe(0);
    expect(dirty.output).toContain('POOL_SMELL_EVIDENCE qa-topics:');
    expect(dirty.output).not.toContain('POOL_SMELL_FAILED');
  });

  test('an exact duplicate pool phrase prints POOL_SMELL_FAILED and exits 1', () => {
    const root = tmpRoot();
    const pools = cleanPools(root);
    const providers = cleanProviders(root);
    const poolPathsJson = writeJson(path.join(root, 'pool-paths.json'), pools);
    writeJson(pools.qa_topics_path, { topics: ['Drain Maintenance', 'drain maintenance', 'Water Heaters'] });
    const dirty = runCli(poolPathsJson, providers);
    expect(dirty.exitCode).toBe(1);
    expect(dirty.output).toContain('POOL_SMELL_FAILED qa-topics:');
    expect(dirty.output).toContain('duplicate pool phrase');
  });
});

