/**
 * client-voice spine test (plan D10, satellite-writing-brief U4)
 *
 * Six-stage spine from the design's stage table. A stage whose owner leaves
 * have not merged is a test.todo naming those owners: reported blocked, never
 * passed. Stage 4 has real landing, pitch and satellite cases.
 *
 * Stage 4 satellite lane: replays one real write-satellite-batch run recorded
 * under fixtures/client-voice-spine/satellite-write/recording/ (claude-sonnet-5-5,
 * high) on the invented Summit network seed, with the real prepare-briefs.ts,
 * assemble-page.ts, finalize-network.ts and verify-network.ts run locally.
 * A missing recording file fails the case; nothing here is skipped.
 *
 * Stage 4 pitch lane: replays the committed 'claude -p' recordings written by
 * fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts. A missing
 * recording directory or file fails the case; it never skips.
 *
 * Pure replay: no network and no claude spawn. Recapture steps are in the
 * fixture README.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { caseDir, childEntries, PROJECT_REL, readText, recordedSession, tierOf } from './fixtures/client-voice-spine/replay';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';
import { checkChildTier } from '../../workflow/scripts/lib/session-trace';
import type { SessionRecord, SkillDispatchRecord, TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import {
  CONSUMER_PLACEHOLDER,
  NETWORK_ID,
  RECORDING_ROOT,
  SEED_ROOT,
  SITE_ID,
  placeSeed,
  rewriteConsumerPaths,
} from '../../workflow/scripts/record-satellite-write-stage';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const SKILLS = '.claude/skills';
const PREP_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/prepare-briefs.ts');
const ASSEMBLE_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/assemble-page.ts');
const FINALIZE_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/finalize-network.ts');
const VERIFY_SCRIPT: string = path.join(repoRoot, SKILLS, 'write-satellite-content/scripts/verify-network.ts');
const COPIED_FROM_REPO: string[] = [
  SKILLS + '/_shared/constants/batch-slot-pool.json',
  SKILLS + '/write-satellite-batch/SKILL.md',
];
const EXPECTED_TIER: { model: string; effort: string } = { model: 'claude-sonnet-5-5', effort: 'high' };
const EXPECTED_SLOT = 'meta-batch-slot-6';

// Built by concatenation so this file never contains the literals it forbids.
const FORBIDDEN_WRITER_TEXT: string[] = [
  'banned_' + 'tokens',
  'banned_word_' + 'prompt_fragment',
  'BANNED_WORD_' + 'REROLL',
  'WEAVER_' + 'REROLL',
];

interface Brief {
  slug: string;
  editorial_identity: Record<string, string>;
  proper_noun_allowlist: string[];
  dilutors: { url: string; title: string }[];
  client_link?: { url: string; anchor_text: string };
}

interface RecordingMeta {
  launch: { slot: string; model: string; effort: string };
  child: { model: string; effort: string };
  tier_checks: { pass: boolean }[];
}

interface StoredSession {
  dispatch: SkillDispatchRecord;
}

interface RunResult { code: number; stdout: string; stderr: string }

const tmpRoots: string[] = [];

afterAll(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop() as string, { recursive: true, force: true });
});

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

function writeText(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function recorded(...rel: string[]): string {
  const file: string = path.join(RECORDING_ROOT, ...rel);
  expect(fs.existsSync(file), 'missing recording file: ' + path.relative(repoRoot, file)).toBe(true);
  return file;
}

function recordedNames(...rel: string[]): string[] {
  const names: string[] = fs.readdirSync(recorded(...rel)).sort();
  expect(names.length, 'empty recording dir: ' + rel.join('/')).toBeGreaterThan(0);
  return names;
}

function dispatchDirs(): string[] {
  const names: string[] = fs.readdirSync(recorded()).filter((name) => /^dispatch-\d+$/.test(name)).sort();
  expect(names.length, 'recording holds no dispatch-N directory').toBeGreaterThan(0);
  return names;
}

function makeRepo(): string {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'client-voice-spine-')));
  tmpRoots.push(root);
  Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
  for (const rel of COPIED_FROM_REPO) {
    writeText(path.join(root, rel), fs.readFileSync(path.join(repoRoot, rel), 'utf8'));
  }
  placeSeed(root);
  return root;
}

function runScript(root: string, script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync({
    cmd: [process.execPath, script, ...args],
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function expectOk(result: RunResult, label: string): void {
  expect(result.code, label + ' exit ' + result.code + ': ' + result.stderr + result.stdout).toBe(0);
}

function prepare(root: string): void {
  expectOk(runScript(root, PREP_SCRIPT, [NETWORK_ID]), 'prepare-briefs');
}

function contentDir(root: string): string {
  return path.join(root, 'seo', 'satellite-network', NETWORK_ID, SITE_ID, '04-content');
}

function preparedBriefs(root: string): Map<string, string> {
  const dir: string = path.join(contentDir(root), 'briefs');
  return new Map(fs.readdirSync(dir).sort().map((name): [string, string] => [name, fs.readFileSync(path.join(dir, name), 'utf8')]));
}

function recordedBriefs(): Map<string, Brief> {
  return new Map(recordedNames('briefs').map((name): [string, Brief] => [name, readJson<Brief>(recorded('briefs', name))]));
}

function readTranscript(file: string): TranscriptEntry[] {
  return fs.readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

const ed07: Record<string, string> = (() => {
  const { _fixture: _marker, ...identity } = readJson<Record<string, string>>(path.join(SEED_ROOT, 'editorial-identity-ed-07.json'));
  return identity;
})();

describe('stage 1: research write gate', () => {
  const sourceRoot = path.resolve(__dirname, '../../..');
  const project = createTempProjectRoot('client-voice-spine-');
  const tempRoot = project.root;
  for (const subtree of [
    ['workspaces', 'website'],
    ['workspaces', 'landing-pages'],
    ['extensions'],
    ['schemas'],
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }

  const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
  const { closeDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
  const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

  const SPEC_ROOT = path.join(tempRoot, '.spec');
  const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
  const WORKSPACE_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');

  const RESEARCH_SKILL = 'test-business-research';
  const RESEARCH_HANDOFF_PATH = '/.spec/orchestrator/handoffs/business-research.json';
  const RESEARCH_LOG_PATH = '/.spec/testing/logs/test-business-research/2026-10-08-research.md';
  const VOC_PATH = '/.spec/shared/business/voc/research.md';
  const FACTS_PATH = '/.spec/shared/business/facts/local.md';
  const VOICE_PATH = '/.spec/shared/business/brand/voice.md';

  type HookResult = { exitCode: number | null; stdout: string; stderr: string };

  function writeTempFile(rel: string, content: string): void {
    const abs = path.join(tempRoot, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }

  function hookEnv(): Record<string, string> {
    return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: '1', TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
  }

  function activateInformationArchitecture(): void {
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
    fs.writeFileSync(path.join(SPEC_ROOT, 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
    fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: website\n---\n', 'utf8');
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
    fs.writeFileSync(
      WORKSPACE_STATE_PATH,
      '---\nmode: blueprint\nblueprint: local-business-website\ncurrent_phase_index: 2\nphase: information-architecture\n---\n',
      'utf8'
    );
    resetWorkspaceCache();
  }

  function dispatchResearch(businessPaths: string[]): HookResult {
    writeTempFile(RESEARCH_HANDOFF_PATH.slice(1), JSON.stringify({
      $schema: 'handoff-v1',
      id: 'business-research',
      mode: 'direct',
      skill: RESEARCH_SKILL,
      objective: 'Research client voice',
      inputs: {},
      verified_inputs: [],
      outputs: { log_path: RESEARCH_LOG_PATH, business_paths: businessPaths },
      user_confirmation: { proceed: true },
    }, null, 2) + '\n');
    return runCliHook(
      'pretool/pretool-skill.ts',
      { tool_name: 'Skill', tool_input: { skill: RESEARCH_SKILL, args: RESEARCH_HANDOFF_PATH } },
      { cwd: tempRoot, env: hookEnv() }
    );
  }

  function writeAsForkedAgent(repoPath: string): HookResult {
    return runCliHook(
      'index.ts',
      { tool_name: 'Write', tool_input: { file_path: repoPath.slice(1), content: '# research' }, cwd: tempRoot, agent_id: 'spine-agent-1' },
      { cwd: tempRoot, env: hookEnv() }
    );
  }

  writeTempFile(
    '.claude/skills/' + RESEARCH_SKILL + '/SKILL.md',
    '---\nname: ' + RESEARCH_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
      + [['voc_research', VOC_PATH], ['local_facts', FACTS_PATH]]
        .map(([key, pattern]) => '  - key: ' + key + '\n    output_path_pattern: "' + pattern + '"\n    format: markdown\n').join('')
      + '---\n# Fixture\n'
  );
  activateInformationArchitecture();

  test('stage 1 research: declared business_paths opens exact-file authority and nothing else', () => {
    const dispatch = dispatchResearch([VOC_PATH]);
    expect(dispatch.exitCode, 'declared dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
    try {
      const declared = writeAsForkedAgent(VOC_PATH);
      expect(declared.exitCode, 'declared Write exit ' + declared.stderr.slice(0, 400)).toBe(0);

      const sibling = writeAsForkedAgent(VOICE_PATH);
      expect(sibling.exitCode, 'undeclared sibling exit').toBe(2);
      expect((sibling.stdout + '\n' + sibling.stderr).includes('[tamdoma][BLOCK][user-phase-write]'), 'sibling block code').toBe(true);
    } finally {
      closeDeclaredOutputWindow(normalizeRepoRelative(RESEARCH_HANDOFF_PATH));
    }
  }, { timeout: 60000 });

  test('stage 1 research: dispatch listing a path outside produces is refused', () => {
    const dispatch = dispatchResearch([VOICE_PATH]);
    expect(dispatch.exitCode, 'undeclared dispatch exit').toBe(2);
    expect((dispatch.stdout + '\n' + dispatch.stderr).includes('handoff-business-path-undeclared'), 'undeclared code').toBe(true);
  }, { timeout: 60000 });

  afterAll(() => {
    resetWorkspaceCache();
    project.cleanup();
  });
});

describe('stage 2: research', () => {
  test.todo('stage 2 research: blocked until voc-research-step, local-area-facts merge');
});

describe('stage 3: prep', () => {
  test.todo('stage 3 prep: blocked until website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite merge');
});

describe('stage 4: write', () => {
  test.todo('stage 4 write, website lane: blocked until website-writing-brief merge');

  describe('satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed)', () => {
    test('(a) real prepare-briefs on the seed reproduces the recorded briefs', () => {
      const root: string = makeRepo();
      prepare(root);
      const fresh: Map<string, string> = preparedBriefs(root);
      const expected: Map<string, Brief> = recordedBriefs();
      expect([...fresh.keys()]).toEqual([...expected.keys()]);
      for (const [name, text] of fresh) {
        expect(JSON.parse(rewriteConsumerPaths(text, root)), name).toEqual(expected.get(name) as Brief);
      }
    });

    test('(b) no brief carries a ban list and every brief carries ed-07', () => {
      const root: string = makeRepo();
      prepare(root);
      const briefs: Brief[] = [
        ...[...preparedBriefs(root).values()].map((text) => JSON.parse(text) as Brief),
        ...recordedBriefs().values(),
      ];
      expect(briefs.length).toBeGreaterThan(0);
      for (const brief of briefs) {
        expect(JSON.stringify(brief).includes(FORBIDDEN_WRITER_TEXT[0]), brief.slug + ' ban key').toBe(false);
        expect(brief.editorial_identity, brief.slug + ' editorial_identity').toEqual(ed07);
      }
    });

    test('(c) recorded child transcript and handoffs carry no ban list or reroll text', () => {
      const files: string[] = [
        ...dispatchDirs().map((dir) => recorded(dir, 'transcript.jsonl')),
        ...recordedNames('handoffs', 'round-1').map((name) => recorded('handoffs', 'round-1', name)),
      ];
      for (const file of files) {
        const text: string = fs.readFileSync(file, 'utf8');
        for (const forbidden of FORBIDDEN_WRITER_TEXT) {
          expect(text.includes(forbidden), path.relative(repoRoot, file) + ' contains ' + forbidden).toBe(false);
        }
      }
    });

    test('(d) recorded child ran claude-sonnet-5-5 at high effort (checkChildTier)', () => {
      const meta: RecordingMeta = readJson<RecordingMeta>(recorded('meta.json'));
      expect(meta.launch.slot).toBe(EXPECTED_SLOT);
      expect(meta.child).toEqual(EXPECTED_TIER);
      expect(meta.tier_checks.length).toBe(dispatchDirs().length);
      for (const dir of dispatchDirs()) {
        const stored: StoredSession = readJson<StoredSession>(recorded(dir, 'session.json'));
        expect(stored.dispatch.skill, dir + ' dispatched skill').toBe(EXPECTED_SLOT);
        const transcriptPath: string = recorded(dir, 'transcript.jsonl');
        const verdict = checkChildTier(
          { ...stored.dispatch, child_transcript_path: transcriptPath },
          { path: transcriptPath, entries: readTranscript(transcriptPath) },
          EXPECTED_TIER,
        );
        expect(verdict, dir + ' tier check').toEqual({ pass: true, failure: null });
      }
    });

    test('(e) recorded bodies and evidence assemble, finalize and verify with links and allowlist intact', () => {
      const root: string = makeRepo();
      prepare(root);
      const dir: string = contentDir(root);
      const place = (from: string[], to: string): void => {
        writeText(path.join(dir, to), fs.readFileSync(recorded(...from), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
      };
      place(['chrome.json'], 'chrome.json');
      const briefs: Map<string, string> = preparedBriefs(root);
      for (const briefName of briefs.keys()) {
        const slug: string = briefName.slice(0, -'.json'.length);
        place(['bodies', slug + '.body.md'], path.join('bodies', slug + '.body.md'));
        place(['evidence', slug + '.json'], path.join('evidence', slug + '.json'));
        const result: RunResult = runScript(root, ASSEMBLE_SCRIPT, [path.join(dir, 'briefs', briefName), path.join(dir, 'bodies', slug + '.body.md')]);
        expectOk(result, 'assemble-page ' + slug);
        expect(result.stdout, 'assemble-page ' + slug).toContain('ASSEMBLY_OK');
      }
      expectOk(runScript(root, FINALIZE_SCRIPT, [NETWORK_ID]), 'finalize-network');

      const gateHandoff: string = path.join(root, '.spec', 'workspaces', 'seo', 'orchestrator', 'handoffs', 'content-verify-gate-1.json');
      writeText(gateHandoff, fs.readFileSync(recorded('verify', 'gate-handoff.json'), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
      expectOk(runScript(root, VERIFY_SCRIPT, [NETWORK_ID, gateHandoff]), 'verify-network');
      const repairs: { repairs: unknown[] } = readJson<{ repairs: unknown[] }>(
        path.join(root, 'seo', 'satellite-network', NETWORK_ID, '08-review', 'repairs.json'),
      );
      expect(repairs.repairs, 'verify repairs').toEqual([]);

      for (const [briefName, text] of briefs) {
        const brief: Brief = JSON.parse(text) as Brief;
        const page: string = fs.readFileSync(path.join(dir, 'pages', brief.slug + '.md'), 'utf8');
        if (brief.client_link !== undefined) {
          expect(page, brief.slug + ' client link').toContain('](' + brief.client_link.url + ')');
          expect(brief.proper_noun_allowlist, brief.slug + ' allowlist').toContain(brief.client_link.anchor_text);
        }
        for (const dilutor of brief.dilutors) {
          expect(page, briefName + ' dilutor link').toContain('](' + dilutor.url + ')');
        }
      }
    });
  });
});

describe('stage 5: review', () => {
  test.todo('stage 5 review: blocked until copy-review-step merge');
});

describe('stage 6: verify', () => {
  test.todo('stage 6 verify: blocked until copy-gates-cleanup merge');
});

const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const VERIFY_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;

// Same token list as landing-writer-context.test.ts, applied to the recorded child transcript.
const escapeRegExp = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const pathTokens: string[] = ['joanna-wiebe-methodology', 'framework/rule-of-one', 'validation/rule-of-one', 'validation/seven-sweeps'];
const wordTokens: string[] = [
  'SPO', 'Trojan Horse', 'Russian Doll', 'Citation Nugget', 'Entity Anchoring', 'Bursty',
  'Token Proximity', 'Simulated Specificity', 'Double Duty', 'vectorized', '12 principles',
  'Rule of One', 'Sweep', 'PAS', 'Even If', 'I Want To', 'twist the knife', 'best friend',
];
const forbidden: { label: string; pattern: RegExp }[] = [
  ...pathTokens.map((t) => ({ label: t, pattern: new RegExp(escapeRegExp(t), 'i') })),
  ...wordTokens.map((t) => ({ label: t, pattern: new RegExp(`\\b${escapeRegExp(t)}\\b`, 'i') })),
  { label: 'word cap', pattern: /\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i },
];

const happy: string = caseDir('happy');
const projectDir: string = path.join(happy, PROJECT_REL);
const prep = recordedSession('happy', '01-copy-prep');
const execution = recordedSession('happy', '02-copy-execution');
const verify = recordedSession('happy', '03-copy-verify');

// Level-2 sections of landing-page.md as [heading, body].
function pageSections(page: string): [string, string][] {
  return page
    .split(/^## /m)
    .slice(1)
    .map((chunk): [string, string] => {
      const [heading, ...body] = chunk.split('\n');
      return [heading.trim(), body.join('\n').trim()];
    });
}

describe('stage 4 write, landing (replayed)', () => {
  test('checkChildTier passes on every recorded dispatch at its declared pin', () => {
    expect(prep.expectedChild).toEqual(WRITER_PIN);
    expect(execution.expectedChild).toEqual(WRITER_PIN);
    expect(verify.expectedChild).toEqual(VERIFY_PIN);
    for (const rec of [prep, execution, verify]) {
      expect(rec.session.dispatches.length).toBe(1);
      expect(tierOf(rec, rec.expectedChild), rec.dir).toEqual({ pass: true, failure: null });
    }
  });

  test('copy-execution child transcript carries no formula stock', () => {
    // Attachment entries are harness context (global CLAUDE.md, the skill list, tool schemas), not the writer's own context.
    const text: string = childEntries(execution)
      .filter((entry) => entry.type !== 'attachment')
      .map((entry) => JSON.stringify(entry))
      .join('\n');
    const leaks: string[] = forbidden.flatMap(({ label, pattern }) => {
      const match = pattern.exec(text);
      return match ? [`"${label}" in copy-execution transcript: "${match[0]}"`] : [];
    });
    expect(childEntries(execution).length).toBeGreaterThan(0);
    expect(leaks).toEqual([]);
  });

  const sequence: string = readText(projectDir, 'prep/section-sequence.md');
  const sequenceNames: string[] = [...sequence.matchAll(/^\d+\.\s+\*\*([^*]+)\*\*/gm)].map((m) => m[1].trim());
  const sections = pageSections(readText(projectDir, 'landing-page.md'));

  test('every section in section-sequence.md has real copy in landing-page.md', () => {
    expect(sequenceNames.length).toBeGreaterThan(0);
    // The page opens with the sequence in order. Extra sections after it (final CTA, footer) are allowed.
    expect(sections.length).toBeGreaterThanOrEqual(sequenceNames.length);
    for (const [i, name] of sequenceNames.entries()) {
      const [heading, body] = sections[i];
      expect(body.length, `section ${name} (page heading "${heading}") is blank`).toBeGreaterThan(40);
      // A bracketed prompt such as [Insert benefit]. Markdown links are followed by "(".
      expect(body, `section ${name} has placeholder text`).not.toMatch(/\[[^\]]*\](?!\()/);
    }
  });

  test('hero Page Title differs from the Headline', () => {
    const hero: string = sections[0][1];
    const field = (label: string): string => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.+)$`, 'm').exec(hero)?.[1].trim() ?? '';
    expect(field('Page Title')).not.toBe('');
    expect(field('Headline')).not.toBe('');
    expect(field('Page Title')).not.toBe(field('Headline'));
  });

  test('copy-verify log reports PASS', () => {
    const log: string = readText(happy, 'artifacts/workspaces/landing-pages/logs/testing/test-verify/2026-10-08-month-end-close-review-copy-verify.md');
    expect(log).toMatch(/Verdict:?\s*PASS/);
    expect(verify.returnText.trimStart()).toMatch(/^PASS/);
  });
});

const FIXTURES = path.resolve(import.meta.dir, 'fixtures', 'client-voice-spine');
const PITCH_RECORDINGS = path.join(FIXTURES, 'recordings', 'stage-4-pitch');

// ---------------------------------------------------------------------------
// Recorded-file types and checkers
// ---------------------------------------------------------------------------

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

interface AllowlistEntry {
  name: string;
  owner: string;
  source: string;
}

interface ManifestEntry {
  id: string;
  path: string;
}

interface SourceManifest {
  entries: ManifestEntry[];
}

interface ContentBlock {
  type?: string;
  text?: string;
}

interface ChildLine extends TranscriptEntry {
  message?: { model?: string; content?: string | ContentBlock[] };
  attachment?: { type?: string; content?: string };
}

interface HandoffFile {
  inputs: { [key: string]: Json };
}

// Case-sensitive, word-bounded: short all-caps names that would otherwise match inside words.
const RETIRED_ACRONYMS: readonly string[] = ['SPO', 'PAS'];

// Case-insensitive substring names. The library filename is joined from parts so cleanup greps stay clean.
const RETIRED_PHRASES: readonly string[] = [
  ['joanna', 'wiebe', 'methodology'].join('-'),
  'Trojan Horse',
  'Russian Doll',
  'Citation Nugget',
  'Entity Anchoring',
  'Bursty',
  'Token Proximity',
  'Simulated Specificity',
  'Double Duty',
  '45 words',
  '21+ words',
  'vectorized',
  '12 principles',
  'Rule of One',
  'Seven Sweeps',
];

function retiredNameHits(text: string): string[] {
  const lower = text.toLowerCase();
  const phraseHits = RETIRED_PHRASES.filter((name) => lower.includes(name.toLowerCase()));
  const acronymHits = RETIRED_ACRONYMS.filter((name) => new RegExp(`\\b${name}\\b`).test(text));
  return [...acronymHits, ...phraseHits];
}

const AGENCY_SOURCE_ROOT = '.spec/shared/business/';

function agencySourceFile(source: string): string {
  return source.replace(/^\//, '').replace(/[#:].*$/, '');
}

function ownershipErrors(
  allowlist: readonly AllowlistEntry[],
  agencyFiles: readonly string[],
  manifest: SourceManifest,
): string[] {
  return allowlist.flatMap((entry): string[] => {
    if (entry.owner === 'agency') {
      const file = agencySourceFile(entry.source);
      if (!file.startsWith(AGENCY_SOURCE_ROOT)) {
        return [`${entry.name}: agency source ${entry.source} is not under ${AGENCY_SOURCE_ROOT}`];
      }
      return agencyFiles.includes(file.slice(AGENCY_SOURCE_ROOT.length))
        ? []
        : [`${entry.name}: agency source ${entry.source} names no file in the recorded business snapshot`];
    }
    if (entry.owner === 'prospect') {
      return manifest.entries.some((m) => entry.source.includes(m.id) || entry.source.includes(m.path))
        ? []
        : [`${entry.name}: prospect source ${entry.source} matches no manifest entry id or path`];
    }
    return [`${entry.name}: owner ${entry.owner} is neither agency nor prospect`];
  });
}

function normalizeDir(p: string): string {
  return p.replace(/^\.?\//, '').replace(/\/*$/, '/');
}

// ---------------------------------------------------------------------------
// Recording readers (JSON is parsed once, here, into declared types)
// ---------------------------------------------------------------------------

function recordingDir(caseName: string): string {
  const dir = path.join(PITCH_RECORDINGS, caseName);
  if (!fs.existsSync(dir)) {
    throw new Error(`stage 4 pitch recording missing: ${dir} (blocking: run scripts/capture-stage-4-pitch.ts --case ${caseName})`);
  }
  return dir;
}

function readRecordedText(caseName: string, rel: string): string {
  const file = path.join(recordingDir(caseName), rel);
  if (!fs.existsSync(file)) throw new Error(`stage 4 pitch recording file missing: ${file}`);
  return fs.readFileSync(file, 'utf8');
}

function readRecordedJson<T>(caseName: string, rel: string): T {
  return JSON.parse(readRecordedText(caseName, rel)) as T;
}

function childLines(caseName: string): ChildLine[] {
  return readRecordedText(caseName, 'transcript-child.jsonl')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as ChildLine);
}

// The harness skill listing carries every installed skill's description, and each
// owning leaf retires names from its own skill. Only this skill's entry is scanned.
function pitchDispatchContext(lines: readonly ChildLine[]): string {
  return lines
    .map((line): string => {
      if (line.type !== 'attachment' || line.attachment?.type !== 'skill_listing') return JSON.stringify(line);
      const listing = line.attachment.content ?? '';
      const start = listing.indexOf('- write-draft-pitch-copy:');
      if (start === -1) throw new Error('skill listing has no write-draft-pitch-copy entry');
      const end = listing.indexOf('\n- ', start + 1);
      return listing.slice(start, end === -1 ? undefined : end);
    })
    .join('\n');
}

function assistantText(lines: readonly ChildLine[]): string {
  return lines
    .filter((line) => line.type === 'assistant')
    .flatMap((line): string[] => {
      const content = line.message?.content;
      if (typeof content === 'string') return [content];
      return (content ?? []).flatMap((block) => (block.type === 'text' && block.text !== undefined ? [block.text] : []));
    })
    .join('\n');
}

function filesUnder(root: string): string[] {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)));
}

function singleDispatch(caseName: string): SkillDispatchRecord {
  const session = readRecordedJson<SessionRecord>(caseName, 'session.json');
  expect(session.dispatches.length).toBe(1);
  return session.dispatches[0];
}

function parseAllowlist(artifact: { [key: string]: Json }): AllowlistEntry[] {
  const raw = artifact.proper_noun_allowlist;
  if (!Array.isArray(raw)) throw new Error('proper_noun_allowlist is not an array');
  return raw.map((item): AllowlistEntry => {
    if (
      typeof item !== 'object' || item === null || Array.isArray(item)
      || typeof item.name !== 'string' || typeof item.owner !== 'string' || typeof item.source !== 'string'
    ) {
      throw new Error(`malformed proper_noun_allowlist entry: ${JSON.stringify(item)}`);
    }
    return { name: item.name, owner: item.owner, source: item.source };
  });
}

function isNonEmpty(value: Json): boolean {
  if (value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

// ---------------------------------------------------------------------------
// Fail-first: the checkers must flag bad input
// ---------------------------------------------------------------------------

describe('spine checkers', () => {
  test('retiredNameHits flags a retired name in synthetic text', () => {
    expect(retiredNameHits('Run the Seven Sweeps pass over the draft.')).toContain('Seven Sweeps');
  });

  test('retiredNameHits matches acronyms case-sensitively on word boundaries only', () => {
    expect(retiredNameHits('Use the PAS frame.')).toEqual(['PAS']);
    expect(retiredNameHits('a spot of paste and a passage')).toEqual([]);
  });

  test('retiredNameHits flags the retired library filename', () => {
    expect(retiredNameHits(`read ${['joanna', 'wiebe', 'methodology'].join('-')}.md`).length).toBe(1);
  });

  test('pitchDispatchContext scans the pitch skill listing entry and drops other skills', () => {
    const listing: ChildLine = {
      type: 'attachment',
      attachment: {
        type: 'skill_listing',
        content: '- write-draft-landing-copy: Applies the Rule of One.\n- write-draft-pitch-copy: Run the Seven Sweeps.\n- write-network-link-plan',
      },
    };
    expect(retiredNameHits(pitchDispatchContext([listing]))).toEqual(['Seven Sweeps']);
  });

  test('ownershipErrors rejects a prospect entry sourced from the agency business folder', () => {
    const errors = ownershipErrors(
      [{ name: 'Dana Kessler', owner: 'prospect', source: '.spec/shared/business/business/info.md' }],
      ['business/info.md'],
      { entries: [{ id: 'record-business-info', path: '.spec/workspaces/pitch/hollow-brook/prospect/business/business/info.md' }] },
    );
    expect(errors.length).toBe(1);
  });

  test('ownershipErrors accepts well-sourced agency and prospect entries', () => {
    const manifest: SourceManifest = { entries: [{ id: 'discovery-notes', path: '.spec/workspaces/pitch/hollow-brook/prospect/notes.md' }] };
    expect(ownershipErrors(
      [
        { name: 'Ellis Grant', owner: 'agency', source: '/.spec/shared/business/business/info.md#Founded' },
        { name: 'Dana', owner: 'prospect', source: 'discovery-notes' },
      ],
      ['business/info.md'],
      manifest,
    )).toEqual([]);
  });

  test('ownershipErrors rejects an unknown owner and an agency source outside the business folder', () => {
    const errors = ownershipErrors(
      [
        { name: 'A', owner: 'client', source: 'x' },
        { name: 'B', owner: 'agency', source: '.spec/workspaces/pitch/hollow-brook/prospect/notes.md' },
      ],
      [],
      { entries: [] },
    );
    expect(errors.length).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Stage 4 write (pitch-writing-brief): blocking replay, never skips
// ---------------------------------------------------------------------------

describe('stage 4 write (pitch-writing-brief): accept recording', () => {
  const CASE = 'accept';

  test('session.json has exactly one write-draft-pitch-copy dispatch', () => {
    expect(singleDispatch(CASE).skill).toBe('write-draft-pitch-copy');
  });

  test('the child ran at claude-sonnet-5-5 / high', () => {
    const transcriptPath = path.join(recordingDir(CASE), 'transcript-child.jsonl');
    const tier = checkChildTier(
      { ...singleDispatch(CASE), child_transcript_path: transcriptPath },
      { path: transcriptPath, entries: childLines(CASE) },
      { model: 'claude-sonnet-5-5', effort: 'high' },
    );
    expect(tier).toEqual({ pass: true, failure: null });
  });

  test('the child dispatch context names no retired method', () => {
    expect(retiredNameHits(pitchDispatchContext(childLines(CASE)))).toEqual([]);
  });

  test('handoff binds the agency business folder and carries no brand_voice', () => {
    const { inputs } = readRecordedJson<HandoffFile>(CASE, 'handoff.json');
    expect(normalizeDir(String(inputs.business_data_path))).toBe(AGENCY_SOURCE_ROOT);
    expect(Object.keys(inputs)).not.toContain('brand_voice');
  });

  test('output/pitch-copy.json carries markdownFields, copy and a non-empty allowlist', () => {
    const artifact = readRecordedJson<{ [key: string]: Json }>(CASE, 'output/pitch-copy.json');
    expect(Array.isArray(artifact.markdownFields)).toBe(true);
    const copyFields = Object.keys(artifact).filter(
      (key) => key !== 'markdownFields' && key !== 'proper_noun_allowlist' && isNonEmpty(artifact[key]),
    );
    expect(copyFields.length).toBeGreaterThan(0);
    expect(parseAllowlist(artifact).length).toBeGreaterThan(0);
  });

  test('allowlist owners and sources resolve against the recorded inputs', () => {
    const allowlist = parseAllowlist(readRecordedJson<{ [key: string]: Json }>(CASE, 'output/pitch-copy.json'));
    const agencyFiles = filesUnder(path.join(recordingDir(CASE), 'inputs', 'business'));
    const manifest = readRecordedJson<SourceManifest>(CASE, 'inputs/source-manifest.json');
    expect(ownershipErrors(allowlist, agencyFiles, manifest)).toEqual([]);
    expect(allowlist.some((entry) => entry.owner === 'agency')).toBe(true);
  });
});

describe('stage 4 write (pitch-writing-brief): missing-prospect-noun recording', () => {
  const CASE = 'missing-prospect-noun';

  test('no pitch-copy.json was written', () => {
    expect(fs.existsSync(path.join(recordingDir(CASE), 'output', 'pitch-copy.json'))).toBe(false);
  });

  test('the halt MISSING_PITCH_SOURCE_EVIDENCE is reported', () => {
    const logPath = path.join(recordingDir(CASE), 'log.md');
    const reported = fs.existsSync(logPath)
      ? fs.readFileSync(logPath, 'utf8')
      : assistantText(childLines(CASE));
    expect(reported).toContain('MISSING_PITCH_SOURCE_EVIDENCE');
  });
});
