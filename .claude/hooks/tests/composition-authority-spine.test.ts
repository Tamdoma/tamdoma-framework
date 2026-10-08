/**
 * composition-spine test (section-content-authority brief-4)
 *
 * End-to-end spine replay for consumer-keyed page-data over the 12-stage
 * page-content pipeline. The test owns stages 2 (composition), 3 (authority
 * normalization) and 10 (page assembly); every other stage appears in the
 * committed stages.json table as a labelled stand-in.
 *
 * - stage 3 runs the real dev-build-astro normalizer over the recorded
 *   stage-2 composition sections: authority unions, consumer IDs, per-edge
 *   consumer counts, consumer-required and collision failures
 * - stage 2 replays the committed 'claude -p' recording of a real
 *   design-create-compositions run over the fixture family: dispatch,
 *   child tier pin, session argv
 * - stage 6 stand-in is script-backed: extract-template-family reruns over
 *   the fixture writer markdown + recorded composition and must reproduce
 *   the committed stage-10 page-data inputs byte-for-byte
 * - stage 10 replays the committed 'claude -p' recording of a real
 *   dev-assemble-batch run: output page joins each page-data entry by
 *   consumer ID (data[<consumerId>]) and gates the conditional section
 * - pure replay: no network, no claude spawn, writes only under os.tmpdir
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import contentAuthority from '../../skills/dev-build-astro/scripts/lib/composition/content-authority.js';

const { normalizeContentAuthority, consumerId } = contentAuthority as {
  normalizeContentAuthority: (section: Record<string, unknown>) => { kind: string; sources?: string[] };
  consumerId: (section: Record<string, unknown>, normalized: { kind: string; sources?: string[] }) => string;
};

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'composition-spine');
const STAGE2 = path.join(FIXTURES, 'recordings', 'stage-2');
const STAGE10 = path.join(FIXTURES, 'recordings', 'stage-10');

interface SessionJson {
  argv: string[];
  cwd: string;
  session_id: string;
  dispatches: {
    skill: string;
    handoff_path: string;
    tool_use_id: string;
    agent_id: string;
    child_transcript_path: string;
    dispatched_at: string;
    stopped_at: string;
  }[];
}

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function loadSession(recDir: string): SessionJson {
  return readJson(path.join(recDir, 'session.json')) as SessionJson;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: string; effort?: string };
  return { model: fm.model ?? '', effort: fm.effort ?? '' };
}

function compositionSections(): Record<string, unknown>[] {
  const composition = readJson(path.join(STAGE2, 'output', 'templates', 'service.json'));
  return composition.contentArea.sections as Record<string, unknown>[];
}

// Labelled stand-in coverage for the stages this test does not own (plan
// criterion 5): stages.json names every pipeline stage, its mode and its
// provenance. Stages 2, 3 and 10 are the asserted surfaces.
describe('stage table', () => {
  const stages = readJson(path.join(FIXTURES, 'stages.json')) as {
    pipeline: string;
    stages: { n: number; name: string; mode: string; provenance: string }[];
  };

  test('lists all 12 stages exactly once', () => {
    expect(stages.stages.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  test('owned stages are real, unowned stages are labelled stand-ins', () => {
    for (const s of stages.stages) {
      if ([2, 3, 10].includes(s.n)) {
        expect(['recording', 'real']).toContain(s.mode);
      } else {
        expect(['stand-in', 'script-backed stand-in']).toContain(s.mode);
      }
      expect(typeof s.name).toBe('string');
      expect(s.name.length).toBeGreaterThan(0);
      expect(typeof s.provenance).toBe('string');
      expect(s.provenance.length).toBeGreaterThan(0);
    }
  });
});

// Stage 2 (composition) replay: one real design-create-compositions session
// recorded over the fixture family.
describe('stage 2: design-create-compositions recording', () => {
  const session = loadSession(STAGE2);

  test('records exactly one design-create-compositions dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('design-create-compositions');
    expect(fs.existsSync(path.join(STAGE2, 'handoff.json'))).toBe(true);
    expect(readJson(path.join(STAGE2, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('parent launch used the recorded model/effort with Skill allowlist', () => {
    expect(session.argv).toContain('claude-sonnet-5-5');
    expect(session.argv).toContain('medium');
    expect(session.argv).toContain('--allowedTools');
    expect(session.argv).toContain('Skill');
    expect(session.cwd.endsWith('consumer-spine') || session.cwd.endsWith('consumer')).toBe(true);
  });

  test('child transcript matches the skill model/effort pin', () => {
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(STAGE2) },
      skillPin('design-create-compositions'),
    );
    expect(tier.pass).toBe(true);
  });

  test('produced composition is template-composition-v1 service', () => {
    const composition = readJson(path.join(STAGE2, 'output', 'templates', 'service.json'));
    expect(composition.$schema).toBe('template-composition-v1');
    expect(composition.templateType).toBe('service');
    expect(composition.pages).toEqual(['plumbing', 'drain-cleaning']);
  });

  test('recorded vocabulary manifest is keyed by consumer IDs', () => {
    const manifest = readJson(path.join(STAGE2, 'output', '_vocabulary-manifest.json')) as {
      sections: Record<string, { canonicalDataKey?: string; source?: string }>;
    };
    const sections = compositionSections();
    const expected = sections.map((s) =>
      consumerId(s, normalizeContentAuthority(s) as { kind: string; sources?: string[] }),
    );
    for (const id of expected) {
      expect(manifest.sections[id]?.canonicalDataKey).toBe(id);
    }
    // No row may be keyed by a bare listed source of a multi-source or props-only section.
    const bareSources = new Set(
      sections.flatMap((s) => {
        const n = normalizeContentAuthority(s);
        return n.kind === 'writer' && (n.sources as string[]).length > 1
          ? (n.sources as string[])
          : [];
      }),
    );
    for (const key of Object.keys(manifest.sections)) {
      expect(bareSources.has(key)).toBe(false);
    }
  });
});

// Stage 3 (authority normalization): real normalizer over the recorded
// composition sections.
describe('stage 3: content-authority normalization', () => {
  const sections = compositionSections();
  const normalized = sections.map((s) => normalizeContentAuthority(s));
  const consumers = sections.map((s, i) => consumerId(s, normalized[i]));

  test('authority unions match the four declaration forms', () => {
    expect(normalized).toEqual([
      { kind: 'writer', sources: ['intro', 'detail'] },
      { kind: 'props-only' },
      { kind: 'writer', sources: ['extras', 'promise'] },
      { kind: 'writer', sources: ['cta'] },
    ]);
  });

  test('every section resolves a unique consumer ID', () => {
    expect(consumers).toEqual(['service-body', 'trust-stats', 'service-extras', 'cta']);
    expect(new Set(consumers).size).toBe(consumers.length);
  });

  test('per-edge consumer counts: writer edges 2+0+2+1, props-only edge zero', () => {
    const edgeCounts = sections.map((s, i) => {
      const n = normalized[i];
      return n.kind === 'writer' ? (n.sources as string[]).length : 0;
    });
    expect(edgeCounts).toEqual([2, 0, 2, 1]);
  });

  test('conditional combined section carries conditional: true', () => {
    const conditional = sections.filter((s) => s.conditional === true);
    expect(conditional.length).toBe(1);
    expect(consumerId(conditional[0], normalized[2])).toBe('service-extras');
  });

  test('multi-source and props-only sections require an explicit consumer', () => {
    const codeOf = (fn: () => unknown): string | undefined => {
      try { fn(); } catch (error) { return (error as { code?: string }).code; }
      return undefined;
    };
    const multiSource = { order: 9, content_mapping: ['a', 'b'] };
    const propsOnly = { order: 10, content_mapping: 'props' };
    expect(codeOf(() => consumerId(multiSource, normalizeContentAuthority(multiSource)))).toBe('CONSUMER_ID_REQUIRED');
    expect(codeOf(() => consumerId(propsOnly, normalizeContentAuthority(propsOnly)))).toBe('CONSUMER_ID_REQUIRED');
  });

  test('duplicate consumer across sections is detectable', () => {
    const first = { order: 11, content_mapping: 'x', consumer: 'dup' };
    const second = { order: 12, content_mapping: 'y', consumer: 'dup' };
    const ids = [
      consumerId(first, normalizeContentAuthority(first)),
      consumerId(second, normalizeContentAuthority(second)),
    ];
    expect(new Set(ids).size).toBeLessThan(ids.length);
  });
});

// Stage 6 stand-in (script-backed): the real extractor reproduces the
// committed stage-10 page-data inputs from the fixture writer markdown and
// the recorded stage-2 composition.
describe('stage 6 stand-in: script-backed extraction parity', () => {
  test('extract-template-family reproduces the recorded page-data inputs', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-extract-'));
    try {
      const compositionDir = path.join(tmp, 'compositions');
      fs.mkdirSync(compositionDir, { recursive: true });
      fs.copyFileSync(path.join(STAGE2, 'output', 'templates', 'service.json'), path.join(compositionDir, 'service.json'));
      const writerDir = path.join(tmp, 'writer');
      fs.cpSync(path.join(FIXTURES, 'family', 'content', 'writer'), writerDir, { recursive: true });
      // The extractor resolves members from the composition pages[] list and
      // joins each to a writer unit via manifest.yaml — it no longer scans
      // page_type frontmatter.
      const composition = readJson(path.join(compositionDir, 'service.json'));
      const members = composition.pages as string[];
      fs.writeFileSync(path.join(tmp, 'members.json'), JSON.stringify(members));
      const manifestUnits = members
        .map((slug) => [
          `  - unit_id: ${slug}`,
          `    unit_type: page`,
          `    path: service-pages/${slug}.md`,
          `    route: /services/${slug}/`,
          `    status: approved`,
        ].join('\n'))
        .join('\n');
      fs.writeFileSync(path.join(writerDir, 'manifest.yaml'), `units:\n${manifestUnits}\n`);
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts'),
        '--family', 'services',
        '--composition', path.join(compositionDir, 'service.json'),
        '--members', path.join(tmp, 'members.json'),
        '--writer-manifest', path.join(writerDir, 'manifest.yaml'),
        '--writer', writerDir,
        '--out', path.join(tmp, 'project'),
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(0);
      for (const slug of ['plumbing', 'drain-cleaning']) {
        const produced = fs.readFileSync(path.join(tmp, 'project', 'src', 'data', 'services', slug + '.json'), 'utf8');
        const recorded = fs.readFileSync(path.join(STAGE10, 'inputs', 'page-data', 'services', slug + '.json'), 'utf8');
        expect(JSON.parse(produced)).toEqual(JSON.parse(recorded));
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// Stage 10 (assembly) replay: one real dev-assemble-batch session; the
// produced template route joins page-data entries by consumer ID.
describe('stage 10: dev-assemble-batch recording', () => {
  const session = loadSession(STAGE10);
  const page = fs.readFileSync(path.join(STAGE10, 'output', 'site', 'src', 'pages', 'services', '[...slug].astro'), 'utf8');

  test('records exactly one dev-assemble-batch dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('dev-assemble-batch');
    expect(readJson(path.join(STAGE10, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('child transcript matches the skill model/effort pin', () => {
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(STAGE10) },
      skillPin('dev-assemble-batch'),
    );
    expect(tier.pass).toBe(true);
  });

  test('output page reads every entry by consumer ID', () => {
    for (const id of ['service-body', 'trust-stats', 'service-extras']) {
      const singleQuoted = `data['${id}']`;
      const doubleQuoted = `data["${id}"]`;
      expect(page.includes(singleQuoted) || page.includes(doubleQuoted)).toBe(true);
    }
    expect(page).toContain('data.cta');
  });

  test('conditional service-extras renders behind a presence guard', () => {
    expect(/data\[['"]service-extras['"]\]/.test(page)).toBe(true);
    expect(page).toMatch(/serviceExtras\s*&&/);
  });

  test('no display-label joins remain', () => {
    const joined = [...page.matchAll(/data(?:\.([A-Za-z_$][\w$]*)|\[['"]([^'"]+)['"]\])/g)]
      .map((m) => m[1] ?? m[2]);
    expect(joined.sort()).toEqual(['cta', 'service-body', 'service-extras', 'trust-stats']);
  });

  test('recorded inputs carry consumer-keyed page-data for both pages', () => {
    const plumbing = readJson(path.join(STAGE10, 'inputs', 'page-data', 'services', 'plumbing.json'));
    const drain = readJson(path.join(STAGE10, 'inputs', 'page-data', 'services', 'drain-cleaning.json'));
    expect(Object.keys(plumbing).sort()).toEqual(['cta', 'service-body', 'service-extras', 'trust-stats']);
    expect(Object.keys(drain).sort()).toEqual(['cta', 'service-body', 'trust-stats']);
    expect(plumbing['trust-stats'].stats.length).toBeGreaterThan(0);
  });
});
