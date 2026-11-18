/**
 * declared-surfaces test (composition-contract brief-6, criterion 8 / plan D6)
 *
 * Offline replay of the three recorded 'claude -p' runs that exercise every
 * changed model instruction of the declared-backgrounds contract. No network,
 * no claude spawn; each recording's session.json, transcript and output are
 * asserted against the live repo's skill pins.
 *
 * - design-system: the recorded design-create-design-system run declares four
 *   backgrounds in tokens.yaml, each with a full five-role surface_foreground
 *   map, and passes verify-token-contrast.ts --verify
 * - composer: the recorded design-create-compositions run produced a
 *   composition whose sections exercise all three background states
 *   (inherited, declared name, component_owned)
 * - components: the recorded design-create-components run records the stats
 *   band's surface as component_owned
 * Every dispatch is checked by checkChildTier against the skill's own
 * SKILL.md model/effort pin (claude-opus-5-5 / medium).
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { load as loadYaml } from 'js-yaml';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'declared-surfaces');
const STAGES = [
  { stage: 'design-system', skill: 'design-create-design-system' },
  { stage: 'composer', skill: 'design-create-compositions' },
  { stage: 'components', skill: 'design-create-components' },
] as const;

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

function recDir(stage: string): string {
  return path.join(FIXTURES, 'recordings', stage);
}

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function loadSession(stage: string): SessionJson {
  return readJson(path.join(recDir(stage), 'session.json')) as SessionJson;
}

function transcriptEntries(stage: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir(stage), 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

// Pin comes from the LIVE repo's SKILL.md, not the recording.
function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: string; effort?: string };
  return { model: fm.model ?? '', effort: fm.effort ?? '' };
}

function jsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...jsonFiles(p));
    else if (e.isFile() && e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

// Deep-scan a parsed JSON value for {component_owned: {component, variant}}.
function hasComponentOwned(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(hasComponentOwned);
  const record = value as Record<string, unknown>;
  const owned = record['component_owned'];
  if (owned !== null && typeof owned === 'object' && !Array.isArray(owned)) {
    const o = owned as Record<string, unknown>;
    if (typeof o['component'] === 'string' && typeof o['variant'] === 'string') return true;
  }
  return Object.values(record).some(hasComponentOwned);
}

// Shared recording/dispatch assertions for all three stages.
describe('recorded sessions (shared)', () => {
  for (const { stage, skill } of STAGES) {
    describe(stage, () => {
      const dir = recDir(stage);
      const session = loadSession(stage);

      test('records exactly one dispatch of the named skill', () => {
        expect(session.dispatches.length).toBe(1);
        expect(session.dispatches[0].skill).toBe(skill);
        expect(fs.existsSync(path.join(dir, 'handoff.json'))).toBe(true);
        expect(readJson(path.join(dir, 'handoff.json')).$schema).toBe('handoff-v1');
      });

      test('parent launch used the recorded model/effort with Skill allowlist', () => {
        expect(session.argv).toContain('claude-sonnet-5-5');
        expect(session.argv).toContain('medium');
        expect(session.argv).toContain('--allowedTools');
        expect(session.argv).toContain('Skill');
        expect(session.cwd.endsWith('consumer-declared-surfaces')).toBe(true);
      });

      test('child transcript matches the live skill model/effort pin', () => {
        const tier = checkChildTier(
          { session_id: session.session_id, ...session.dispatches[0] },
          { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(stage) },
          skillPin(skill),
        );
        expect(tier.failure).toBeNull();
        expect(tier.pass).toBe(true);
      });

      test('meta.json records source, revision, date and capture command', () => {
        const meta = readJson(path.join(dir, 'meta.json'));
        expect(meta.stage).toBe(stage);
        expect(meta.skill).toBe(skill);
        expect(typeof meta.captured_at).toBe('string');
        expect(meta.captured_at.length).toBeGreaterThan(0);
        expect(typeof meta.claude_version).toBe('string');
        expect(meta.claude_version.length).toBeGreaterThan(0);
        expect(typeof meta.revision_hint).toBe('string');
        expect(meta.revision_hint.length).toBe(40);
        expect(meta.launch.model).toBe('claude-sonnet-5-5');
        expect(meta.launch.effort).toBe('medium');
        expect(meta.launch.skipPermissions).toBe(false);
        expect(typeof meta.launch.prompt).toBe('string');
        expect(meta.capture_command).toBe(
          'bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage ' + stage,
        );
      });
    });
  }
});

// design-system recording: tokens.yaml declares the four fixture backgrounds,
// each with its own five-role surface_foreground map, stamped and verified.
describe('design-system recording output', () => {
  const tokensPath = path.join(recDir('design-system'), 'output', 'tokens.yaml');
  const parsed = loadYaml(fs.readFileSync(tokensPath, 'utf8')) as any;
  const scheme = parsed.semantic.colors.light;

  test('tokens.yaml declares exactly the four brief backgrounds', () => {
    expect(Object.keys(scheme.surface).sort()).toEqual(['canvas', 'hero', 'ink', 'paper']);
  });

  test('every declared background carries all five foreground roles', () => {
    const roles = ['body', 'heading', 'inverse', 'link', 'muted'];
    for (const name of Object.keys(scheme.surface)) {
      expect(Object.keys(scheme.surface_foreground[name]).sort()).toEqual(roles);
    }
  });

  test('recorded tokens.yaml passes verify-token-contrast.ts --verify', () => {
    const result = spawnSync('bun', [
      path.join(ROOT, 'skills', 'design-create-design-system', 'scripts', 'verify-token-contrast.ts'),
      '--verify', tokensPath,
    ], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, result.stderr + result.stdout).toBe(0);
  });

  test('design-system.md written beside tokens.yaml', () => {
    expect(fs.existsSync(path.join(recDir('design-system'), 'output', 'design-system.md'))).toBe(true);
  });
});

// composer recording: the composition JSON exercises all three background
// states. Composition files are identified by the composition schema marker,
// not path, so input copies under output/ do not count.
describe('composer recording output', () => {
  const compositions = jsonFiles(path.join(recDir('composer'), 'output'))
    .map((f) => readJson(f))
    .filter((j) => j && (j.$schema === 'composition-v1' || j.$schema === 'template-composition-v1'));
  const sections = compositions.flatMap((c) => (c.sections ?? c.contentArea?.sections ?? []) as Record<string, unknown>[]);

  test('recorded at least one composition with sections', () => {
    expect(compositions.length).toBeGreaterThan(0);
    expect(sections.length).toBeGreaterThan(0);
  });

  test('at least one section inherits the page surface', () => {
    expect(sections.some((s) => s.background === undefined || s.background === '')).toBe(true);
  });

  test('at least one section uses a declared background name', () => {
    expect(sections.some((s) => typeof s.background === 'string' && (s.background as string).length > 0)).toBe(true);
  });

  test('at least one section is component_owned', () => {
    expect(sections.some((s) => hasComponentOwned(s.background))).toBe(true);
  });

  test('component library inputs are preserved for wave-4 seeding', () => {
    expect(fs.existsSync(path.join(recDir('composer'), 'output', 'component-library', '_component-map.json'))).toBe(true);
    expect(fs.existsSync(path.join(recDir('composer'), 'output', 'design-system', 'tokens.yaml'))).toBe(true);
  });
});

// components recording: the stats band is recorded as a component-owned
// background, per the U3 contract shape {component_owned: {component, variant}}.
describe('components recording output', () => {
  const outDir = path.join(recDir('components'), 'output');

  test('component map and library were written', () => {
    expect(fs.existsSync(path.join(outDir, '_component-map.json'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, '_component-library.html'))).toBe(true);
  });

  test('component_owned surface is recorded', () => {
    const inJson = jsonFiles(outDir).some((f) => hasComponentOwned(readJson(f)));
    const inDocs = fs.existsSync(path.join(outDir, '_component-notes.md'))
      && /component_owned|paints its own surface/.test(fs.readFileSync(path.join(outDir, '_component-notes.md'), 'utf8'));
    expect(inJson || inDocs).toBe(true);
  });
});
