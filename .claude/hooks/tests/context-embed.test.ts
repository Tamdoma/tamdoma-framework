import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import rule from '../infrastructure/enforcement/rules/context-embed';
import { repoRelativePath, rootSpecDir } from '../infrastructure/paths';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';
import type { RuleResult } from '../types';

import { afterAll, expect, test } from 'bun:test';

function assertNoBlocks(result: RuleResult): void {
  if (result.blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(result.blocks)}`);
  }
}

function assertHasBlock(result: RuleResult, code: string): void {
  if (!result.blocks.some((block) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(result.blocks)}`);
  }
}

function assertHasNotice(result: RuleResult, code: string): void {
  if (!result.notices.some((notice) => notice.code === code)) {
    throw new Error(`Expected notice ${code}, got ${JSON.stringify(result.notices)}`);
  }
}

const TEST_ROOT = path.join(rootSpecDir(), '_test-context-embed');

const VOICE_POPULATED = `  voice:
    core_theme: "Core tagline"
    tone: ["elevated", "serene"]
    sample_phrases: ["Phrase 1", "Phrase 2"]
    page_guidance: "Expert, reassuring"
    vocabulary:
      use: ["sanctuary", "harmony"]
      avoid: ["premier", "cheap"]
`;

const VOICE_NULL = `  voice: null
`;

function unitSpecYaml(voice: string): string {
  return `unit_id: "service-page"
unit_type: "service-page"
output_relpath: "service-pages/service-page.md"
route: "/services/service-page/"

inputs:
  seo:
    title: "SEO title"
    description: "Meta description"
    keywords:
      primary: "primary keyword"
      secondary: ["kw1", "kw2"]
  business:
    name: "Business Name"
    type: "PLB"
    usps:
      - "USP 1"
${voice}source:
  path: "/.spec/ia.md"
  section: "pages"
  notes: null

status: pending
`;
}

function setupFiles(): { unitSpecPath: string; brandVoicePath: string } {
  fs.mkdirSync(TEST_ROOT, { recursive: true });

  const unitSpecPath = path.join(TEST_ROOT, 'unit-spec.yaml');
  const brandVoicePath = path.join(TEST_ROOT, 'brand-voice.md');

  fs.writeFileSync(unitSpecPath, unitSpecYaml(VOICE_POPULATED), 'utf8');
  fs.writeFileSync(brandVoicePath, '# voice\n', 'utf8');

  return { unitSpecPath, brandVoicePath };
}

function cleanup(): void {
  fs.rmSync(TEST_ROOT, { recursive: true, force: true });
}

function runContextEmbed(unitSpecPath: string, brandVoicePath: string, unitTarget: string): RuleResult {
  return rule.run({
    tool: 'Agent',
    skillName: 'write-content',
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: `Execute write-content handoff for ${unitTarget}`,
    handoffPath: null,
    handoff: {
      id: 'context-embed-test',
      skill: 'write-content',
      inputs: {
        unit_spec_path: unitSpecPath,
        brand_voice_path: brandVoicePath
      },
      outputs: { log_path: path.join(TEST_ROOT, 'handoff.log') }
    },
    skillPath: '.claude/skills/write-content/SKILL.md',
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {}
  }, { phase: 'pre', sessionId: null });
}

console.log('Context Embed Top-Level Subroutine Tests');
console.log('========================================\n');

cleanup();
process.on('exit', cleanup);
afterAll(cleanup);

test('unit target in the task prompt triggers unit execution context checks', () => {
  const { unitSpecPath, brandVoicePath } = setupFiles();

  const result = runContextEmbed(
    repoRelativePath(unitSpecPath),
    repoRelativePath(brandVoicePath),
    'units/service-page'
  );

  assertNoBlocks(result);
  assertHasNotice(result, 'context-embed-validated');
});

test('rooted non-marker unit spec paths retain the repo-root convention', () => {
  // The repo root is a private temp dir so the rooted spec never lands in the checkout.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'context-embed-rooted-'));
  resetRepoRootCache();
  setRepoRootOverride(root);
  try {
    fs.mkdirSync(path.join(root, '.context-embed-test'), { recursive: true });
    fs.writeFileSync(
      path.join(root, '.context-embed-test', 'unit-spec.yaml'),
      unitSpecYaml(VOICE_POPULATED),
      'utf8'
    );

    const result = runContextEmbed(
      '/.context-embed-test/unit-spec.yaml',
      '/.context-embed-test/brand-voice.md',
      'units/service-page'
    );

    assertNoBlocks(result);
    assertHasNotice(result, 'context-embed-validated');
  } finally {
    resetRepoRootCache();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('malformed YAML unit spec blocks as unreadable', () => {
  fs.mkdirSync(TEST_ROOT, { recursive: true });
  const unitSpecPath = path.join(TEST_ROOT, 'unit-spec.yaml');
  const brandVoicePath = path.join(TEST_ROOT, 'brand-voice.md');
  fs.writeFileSync(unitSpecPath, 'unit_id: "service-page"\ninputs: [unclosed\n', 'utf8');
  fs.writeFileSync(brandVoicePath, '# voice\n', 'utf8');

  const result = runContextEmbed(
    repoRelativePath(unitSpecPath),
    repoRelativePath(brandVoicePath),
    'units/service-page'
  );

  assertHasBlock(result, 'context-embed-spec-unreadable');
});

test('missing unit spec file blocks as unreadable', () => {
  fs.mkdirSync(TEST_ROOT, { recursive: true });
  const missingSpecPath = path.join(TEST_ROOT, 'missing-unit-spec.yaml');
  const brandVoicePath = path.join(TEST_ROOT, 'brand-voice.md');
  fs.writeFileSync(brandVoicePath, '# voice\n', 'utf8');

  const result = runContextEmbed(
    repoRelativePath(missingSpecPath),
    repoRelativePath(brandVoicePath),
    'units/service-page'
  );

  assertHasBlock(result, 'context-embed-spec-unreadable');
});

test('null embedded voice still blocks as context-not-embedded', () => {
  fs.mkdirSync(TEST_ROOT, { recursive: true });
  const unitSpecPath = path.join(TEST_ROOT, 'unit-spec.yaml');
  const brandVoicePath = path.join(TEST_ROOT, 'brand-voice.md');
  fs.writeFileSync(unitSpecPath, unitSpecYaml(VOICE_NULL), 'utf8');
  fs.writeFileSync(brandVoicePath, '# voice\n', 'utf8');

  const result = runContextEmbed(
    repoRelativePath(unitSpecPath),
    repoRelativePath(brandVoicePath),
    'units/service-page'
  );

  assertHasBlock(result, 'context-not-embedded');
});
