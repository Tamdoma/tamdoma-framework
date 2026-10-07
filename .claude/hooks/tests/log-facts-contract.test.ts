/**
 * log-facts-contract.test.ts
 *
 * The injected ## Log facts section and its committed mirror. (a) buildContext
 * emits the section verbatim for a routed skill and inside a slot render;
 * (b) the committed _shared/log-facts-contract.md equals renderLogFactsContract()
 * byte for byte; (c) the contracts-verify freshness check reports stale on a
 * tampered copy through the exported seam.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { buildContext, buildSlotRender } from '../../skills/_shared/scripts/context-build';
import { renderLogFactsContract } from '../infrastructure/log-facts';
import { checkLogFactsContractFreshness } from '../../workflow/scripts/contracts-verify';

const repoRoot = path.resolve(__dirname, '../../..');
const filesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'log-facts-contract-'));

const CONTRACT_DOC = path.join(repoRoot, '.claude', 'skills', '_shared', 'log-facts-contract.md');
const EXPECTED_SECTION = '## Log facts\n\n' + renderLogFactsContract().trim() + '\n';

const parseFrontmatter = (file: string): Record<string, unknown> => {
  const src = fs.readFileSync(file, 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(src);
  return (m ? (load(m[1]) as Record<string, unknown>) : {}) ?? {};
};

const writeJson = (name: string, body: Record<string, unknown>): string => {
  const file = path.join(filesDir, name);
  fs.writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
  return file;
};

const routedSkill = (): { skill: string; route: string } => {
  const skillsDir = path.join(repoRoot, '.claude', 'skills');
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name === '_template') continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const fm = parseFrontmatter(skillMd);
    if (fm['argument-kind'] === 'handoff' && fm.routes && Object.keys(fm.routes as object).length > 0) {
      return { skill: entry.name, route: Object.keys(fm.routes as object).sort()[0] };
    }
  }
  throw new Error('no routed skill found');
};

test('routed buildContext emits the injected ## Log facts section verbatim', () => {
  const { skill, route } = routedSkill();
  const handoffPath = writeJson('routed.json', {
    $schema: 'handoff-v1', mode: 'direct', blueprint: null, phase: null, skill,
    objective: 'log-facts-contract', inputs: {}, outputs: {},
  });
  const result = buildContext({ skillName: skill, handoffPath, routeArg: route });
  expect(result.status === 'ok', result.status === 'fail' ? result.reason : '').toBe(true);
  if (result.status === 'ok') {
    expect(result.text.includes(EXPECTED_SECTION)).toBe(true);
  }
});

test('slot render carries the injected ## Log facts section verbatim', () => {
  const worker = 'write-batch';
  const fm = parseFrontmatter(path.join(repoRoot, '.claude', 'skills', worker, 'SKILL.md'));
  const batch = fm.batch as { units?: Record<string, string>; reads?: Record<string, string[]> };
  const specFile = path.join(filesDir, 'spec.md');
  fs.writeFileSync(specFile, '# spec\n');
  const item: Record<string, unknown> = { unit_id: 'u1', unit_type: Object.keys(batch.units ?? {})[0], spec_path: specFile };
  for (const key of batch.reads?.create ?? []) {
    if (!(key in item)) item[key] = specFile;
  }
  const handoffPath = writeJson('batch.json', {
    $schema: 'handoff-v1', id: 't', skill: worker, mode: 'direct',
    inputs: {}, outputs: { log_path: '/.spec/x/log.md' },
    work: { items: [item] },
  });
  const render = buildSlotRender('meta-batch-slot-1', handoffPath);
  expect(render.status === 'ok', render.status === 'fail' ? render.reason : '').toBe(true);
  if (render.status === 'ok') {
    expect(render.text.includes(EXPECTED_SECTION)).toBe(true);
  }
});

test('committed log-facts-contract.md equals renderLogFactsContract() output', () => {
  expect(fs.readFileSync(CONTRACT_DOC, 'utf8')).toBe(renderLogFactsContract());
});

test('contracts-verify freshness seam reports stale on a tampered doc', () => {
  const tampered = path.join(filesDir, 'log-facts-contract.md');
  fs.writeFileSync(tampered, renderLogFactsContract() + 'tampered line\n');
  const report = checkLogFactsContractFreshness(tampered);
  expect(report.stale).toBe(true);
  expect(report.firstDiffLine).not.toBeNull();
  const clean = checkLogFactsContractFreshness(CONTRACT_DOC);
  expect(clean.stale).toBe(false);
  expect(clean.firstDiffLine).toBeNull();
});

afterAll(() => {
  fs.rmSync(filesDir, { recursive: true, force: true });
});
