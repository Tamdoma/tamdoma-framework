#!/usr/bin/env bun

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import rule, { classifyLensWrite } from '../infrastructure/enforcement/rules/integration-write-non-canonical';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import { listRules } from '../infrastructure/enforcement/engine';
import { assert, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';
import { LENS_WRITE_COMMANDS, type LensWriteCommand } from '../../../integrations/lens/write-commands';

const fixtureRoot = path.join(process.cwd(), '.temp', 'integration-write-hook-tests');
const bashHookPath = path.join(process.cwd(), '.claude', 'hooks', 'pretool', 'pretool-bash-astro-init.ts');

function repoRelative(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function writeHandoff(name: string, subroutine: string | string[], inputs: Record<string, string>): string {
  fs.mkdirSync(fixtureRoot, { recursive: true });
  const handoffPath = path.join(fixtureRoot, name);
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    id: `lens-write-fixture-${name.replace(/\.json$/, '')}`,
    skill: 'dev-lens-connector',
    mode: 'direct',
    subroutines: Array.isArray(subroutine) ? subroutine : [subroutine],
    inputs,
    outputs: { log_path: '.spec/workspaces/website/logs/lens-connector.md' }
  }), 'utf8');
  return repoRelative(handoffPath);
}

function blocks(command: string): string[] {
  const result = rule.run(normalizeInvocation('Bash', { command }), { phase: 'pre' });
  assert(!(result instanceof Promise) && result !== null, 'rule should return synchronously');
  return result.blocks.map((entry) => entry.message);
}

const provisionHandoff = writeHandoff('provision.json', 'connectors/provision', {
  project_name: 'Acme',
  mockup_host: 'mockups.example.com'
});
const publishHandoff = writeHandoff('publish.json', 'connectors/publish', {
  variants_dir: '.spec/workspaces/website/deliverables/design/variants',
  deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
});
const missingEnvelopePath = path.join(fixtureRoot, 'missing-envelope.json');
fs.writeFileSync(missingEnvelopePath, JSON.stringify({
  subroutines: ['connectors/publish'],
  inputs: {
    variants_dir: '.spec/workspaces/website/deliverables/design/variants',
    deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
  }
}), 'utf8');
const missingEnvelopeHandoff = repoRelative(missingEnvelopePath);
const siteHandoff = writeHandoff('site-review.json', ['connectors/register-site-host', 'connectors/open-site-round'], {
  deliverable_dir: '.spec/workspaces/website/deliverables/development/acme',
  site_host: 'acme.workers.dev',
  built_dist_path: '.spec/workspaces/website/deliverables/development/acme/dist',
  deployment_evidence_path: '.spec/workspaces/website/logs/deploy/review-deploy.latest.json'
});
const appliedAnnotationsPath = '.spec/workspaces/website/deliverables/design/mockups/_applied-annotations.json';
const deliverableDirPath = '.spec/workspaces/website/deliverables/design/mockups';
const annotationsSnapshotPath = '.spec/workspaces/website/deliverables/design/mockups/_lens-review/round-002/annotations.json';
const resolveHandoff = writeHandoff('resolve.json', 'connectors/resolve', {
  deliverable_dir: deliverableDirPath,
  applied_annotations_path: appliedAnnotationsPath,
  annotations_path: annotationsSnapshotPath
});
const resolveProofFlags = ` --applied-annotations "${appliedAnnotationsPath}"`
  + ` --deliverable-dir "${deliverableDirPath}"`
  + ` --annotations-snapshot "${annotationsSnapshotPath}"`;

process.on('exit', () => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

test('rule is registered in the critical band before browser policy', () => {
  const rules = listRules();
  const index = rules.findIndex((entry) => entry.id === 'integration-write-non-canonical');
  const browserIndex = rules.findIndex((entry) => entry.id === 'browser-path-policy');
  assert(index >= 0, 'integration write rule should be loaded');
  assert(index < browserIndex, 'integration write rule should precede browser policy');
  assertEqual(rules[index]!.priority, 17, 'integration write priority');
});

test('compliant owner handoffs pass exhaustively for every Lens write command', () => {
  const handoffs: Record<LensWriteCommand, string> = {
    'resolve': resolveHandoff,
    'rotate-key': provisionHandoff,
    'ensure-project': provisionHandoff,
    'ensure-domain': provisionHandoff,
    'ensure-mockup-host': provisionHandoff,
    'ensure-review-link': siteHandoff,
    'ensure-site-domain': siteHandoff,
    'upload': publishHandoff,
    'refresh-mockup-host': provisionHandoff
  };
  for (const command of LENS_WRITE_COMMANDS) {
    const proofFlags = command === 'resolve' ? resolveProofFlags : '';
    const invocation = `bun run integration lens ${command}${proofFlags} --connector-handoff "${handoffs[command]}"`;
    assertEqual(blocks(invocation).length, 0, invocation);
  }
});

test('ensure-review-link accepts both mockup publish and built-site round owners', () => {
  for (const handoff of [publishHandoff, siteHandoff]) {
    const command = `bun run integration lens ensure-review-link --start-url https://acme.workers.dev/ --connector-handoff "${handoff}"`;
    assertEqual(blocks(command).length, 0, command);
  }
});

test('multi-owner diagnostics name every accepted ensure-review-link owner', () => {
  const messages = blocks(`bun run integration lens ensure-review-link --connector-handoff "${provisionHandoff}"`);
  assertEqual(messages.length, 1, 'wrong review-link owner block');
  assert(messages[0]!.includes('connectors/publish'), 'diagnostic should name mockup publish owner');
  assert(messages[0]!.includes('connectors/open-site-round'), 'diagnostic should name built-site round owner');
});

test('valid Lens owner inputs cannot bypass the canonical handoff envelope', () => {
  const messages = blocks(`bun run integration lens upload --dir site --connector-handoff "${missingEnvelopeHandoff}"`);
  assertEqual(messages.length, 1, 'missing canonical envelope block');
  assert(messages[0]!.includes('canonical handoff-v1 envelope'), 'diagnostic should name the canonical envelope');
});

test('bare writes, unreadable JSON, schema failures, wrong owners, and unsafe paths all block without throwing', () => {
  const malformedPath = path.join(fixtureRoot, 'malformed.json');
  fs.writeFileSync(malformedPath, '{', 'utf8');
  const wrongOwner = writeHandoff('wrong-owner.json', 'connectors/publish', {
    variants_dir: '.spec/workspaces/website/deliverables/design/variants',
    deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
  });
  const invalidSchemaPath = path.join(fixtureRoot, 'invalid-schema.json');
  fs.writeFileSync(invalidSchemaPath, JSON.stringify({
    $schema: 'wrong',
    id: 'lens-write-invalid-schema',
    skill: 'dev-lens-connector',
    mode: 'direct',
    subroutines: ['connectors/publish'],
    inputs: {
      variants_dir: '.spec/workspaces/website/deliverables/design/variants',
      deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
    },
    outputs: { log_path: '.spec/workspaces/website/logs/lens-connector.md' }
  }), 'utf8');
  const commands = [
    'bun run integration lens upload --dir site',
    'bun run integration lens upload --dir site --connector-handoff .temp/missing.json',
    `bun run integration lens upload --dir site --connector-handoff ${repoRelative(malformedPath)}`,
    `bun run integration lens upload --dir site --connector-handoff ${repoRelative(invalidSchemaPath)}`,
    `bun run integration lens ensure-project --connector-handoff ${wrongOwner}`,
    'bun run integration lens upload --connector-handoff ../secret.json'
  ];
  for (const command of commands) assertEqual(blocks(command).length, 1, command);
});

test('resolve blocks missing or mismatched manifest proof paths and prints both mismatched originals', () => {
  const missing = blocks(`bun run integration lens resolve --id ann_1 --connector-handoff ${resolveHandoff}`);
  assertEqual(missing.length, 1, 'missing manifest block');
  const otherPath = '.spec/workspaces/website/deliverables/design/mockups/other.json';
  const mismatch = blocks(
    `bun run integration lens resolve --id ann_1 --applied-annotations=${otherPath} --connector-handoff=${resolveHandoff}`
  );
  assertEqual(mismatch.length, 1, 'mismatched manifest block');
  assert(mismatch[0]!.includes(otherPath), 'block should print CLI manifest path');
  assert(mismatch[0]!.includes(appliedAnnotationsPath), 'block should print handoff manifest path');
});

test('resolve blocks a deliverable directory the handoff did not authorize', () => {
  const otherDir = '.spec/workspaces/website/deliverables/design/other-mockups';
  const mismatch = blocks(
    `bun run integration lens resolve --id ann_1 --applied-annotations "${appliedAnnotationsPath}"`
    + ` --deliverable-dir "${otherDir}" --annotations-snapshot "${annotationsSnapshotPath}"`
    + ` --connector-handoff "${resolveHandoff}"`
  );
  assertEqual(mismatch.length, 1, 'mismatched deliverable block');
  assert(mismatch[0]!.includes(otherDir), 'block should print CLI deliverable path');
  assert(mismatch[0]!.includes(deliverableDirPath), 'block should print handoff deliverable path');
});

test('resolve blocks an annotations snapshot the handoff did not authorize', () => {
  const otherSnapshot = '.temp/integrations/lens/proj_123/annotations.latest.json';
  const mismatch = blocks(
    `bun run integration lens resolve --id ann_1 --applied-annotations "${appliedAnnotationsPath}"`
    + ` --deliverable-dir "${deliverableDirPath}" --annotations-snapshot "${otherSnapshot}"`
    + ` --connector-handoff "${resolveHandoff}"`
  );
  assertEqual(mismatch.length, 1, 'mismatched snapshot block');
  assert(mismatch[0]!.includes(otherSnapshot), 'block should print CLI snapshot path');
  assert(mismatch[0]!.includes(annotationsSnapshotPath), 'block should print handoff snapshot path');
});

test('compound segments and direct runner spelling are classified independently', () => {
  assertEqual(blocks('bun run integration lens pull; bun run integration lens upload --dir site').length, 1, 'compound write');
  assertEqual(blocks('bun integrations\\_runner.ts lens upload --dir site').length, 1, 'bare direct runner write');
  assertEqual(
    blocks(`bun integrations\\_runner.ts lens upload --dir site --connector-handoff "${publishHandoff}"`).length,
    0,
    'direct runner spelling'
  );
});

test('quoted Windows paths preserve backslash separators', () => {
  const windowsHandoff = publishHandoff.replace(/\//g, '\\');
  const invocation = classifyLensWrite(`bun run integration lens upload --dir site --connector-handoff "${windowsHandoff}"`);
  assert(invocation !== null, 'quoted Windows command should classify');
  assertEqual(
    invocation.flags['connector-handoff'],
    windowsHandoff,
    'quoted Windows handoff path'
  );
});

test('Lens reads and SEO Spider writes remain outside the Lens connector write rule', () => {
  for (const command of [
    'bun run integration lens pull',
    'bun run integration lens verify-closures --applied-annotations proof.json',
    'bun run integration seo-spider resolve --agent-acknowledged-write true'
  ]) assertEqual(blocks(command).length, 0, command);
});

test('spawned Bash hook blocks raw and noncanonical writes and permits a compliant connector write', () => {
  const run = (command: string) => spawnSync('bun', [bashHookPath], {
    cwd: process.cwd(),
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
    encoding: 'utf8',
    timeout: 8000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd(), TAMDOMA_TEST_MODE: 'true' }
  });
  const blocked = run('bun run integration lens upload --dir site');
  assertEqual(blocked.status, 2, 'raw write hook status');
  assert(blocked.stderr.includes('[integration-write-non-canonical]'), 'raw write hook diagnostic');
  const noncanonical = run(`bun run integration lens upload --dir site --connector-handoff "${missingEnvelopeHandoff}"`);
  assertEqual(noncanonical.status, 2, 'noncanonical handoff hook status');
  assert(noncanonical.stderr.includes('canonical handoff-v1 envelope'), 'noncanonical handoff hook diagnostic');
  const allowed = run(`bun run integration lens upload --dir site --connector-handoff "${publishHandoff}"`);
  assertEqual(allowed.status, 0, `compliant hook status: ${allowed.stderr}`);
});

finish();
