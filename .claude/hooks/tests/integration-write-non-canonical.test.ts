
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import rule, { classifyLensWrite } from '../infrastructure/enforcement/rules/integration-write-non-canonical';
import { normalizeInvocation } from '../infrastructure/enforcement/normalize';
import { listRules } from '../infrastructure/enforcement/engine';

import { test, expect } from 'bun:test';
import { LENS_WRITE_COMMANDS, type LensWriteCommand } from '../../../integrations/lens/write-commands';

const fixtureRoot = path.join(process.cwd(), '.temp', 'integration-write-hook-tests');
const bashHookPath = path.join(process.cwd(), '.claude', 'hooks', 'pretool', 'pretool-bash-astro-init.ts');

function repoRelative(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function writeHandoff(name: string, inputs: Record<string, string>, route?: string): string {
  fs.mkdirSync(fixtureRoot, { recursive: true });
  const handoffPath = path.join(fixtureRoot, name);
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    id: `lens-write-fixture-${name.replace(/\.json$/, '')}`,
    skill: 'dev-lens-connector',
    mode: 'direct',
    ...(route === undefined ? {} : { route }),
    inputs,
    outputs: { log_path: '.spec/workspaces/website/logs/lens-connector.md' }
  }), 'utf8');
  return repoRelative(handoffPath);
}

function blocks(command: string): string[] {
  const result = rule.run(normalizeInvocation('Bash', { command }), { phase: 'pre' });
  expect(!(result instanceof Promise) && result !== null, 'rule should return synchronously').toBeTruthy();
  return result.blocks.map((entry) => entry.message);
}

const provisionHandoff = writeHandoff('provision.json', {
  project_name: 'Acme',
  mockup_host: 'mockups.example.com'
}, 'default');
const publishHandoff = writeHandoff('publish.json', {
  variants_dir: '.spec/workspaces/website/deliverables/design/variants',
  deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
}, 'default');
const missingEnvelopePath = path.join(fixtureRoot, 'missing-envelope.json');
fs.writeFileSync(missingEnvelopePath, JSON.stringify({
  inputs: {
    variants_dir: '.spec/workspaces/website/deliverables/design/variants',
    deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
  }
}), 'utf8');
const missingEnvelopeHandoff = repoRelative(missingEnvelopePath);
// Connector handoffs carry their route. publish/provision owners live on 'default';
// resolve and site-review handoffs also declare 'default' here so their owners
// (connectors/resolve, site-review route) stay outside the resolved route.
const siteHandoff = writeHandoff('site-review.json', {
  deliverable_dir: '.spec/workspaces/website/deliverables/development/acme',
  site_host: 'acme.workers.dev',
  built_dist_path: '.spec/workspaces/website/deliverables/development/acme/dist',
  deployment_evidence_path: '.spec/workspaces/website/logs/deploy/review-deploy.latest.json'
}, 'default');
const appliedAnnotationsPath = '.spec/workspaces/website/deliverables/design/mockups/_applied-annotations.json';
const deliverableDirPath = '.spec/workspaces/website/deliverables/design/mockups';
const annotationsSnapshotPath = '.spec/workspaces/website/deliverables/design/mockups/_lens-review/round-002/annotations.json';
const resolveHandoff = writeHandoff('resolve.json', {
  deliverable_dir: deliverableDirPath,
  applied_annotations_path: appliedAnnotationsPath,
  annotations_path: annotationsSnapshotPath
}, 'default');
const resolveProofFlags = ` --applied-annotations "${appliedAnnotationsPath}"`
  + ` --deliverable-dir "${deliverableDirPath}"`
  + ` --annotations-snapshot "${annotationsSnapshotPath}"`;

process.on('exit', () => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

test('rule is registered in the critical band before browser policy', () => {
  const rules = listRules();
  const index = rules.findIndex((entry) => entry.id === 'integration-write-non-canonical');
  const browserIndex = rules.findIndex((entry) => entry.id === 'browser-path-policy');
  expect(index >= 0, 'integration write rule should be loaded').toBeTruthy();
  expect(index < browserIndex, 'integration write rule should precede browser policy').toBeTruthy();
  expect(rules[index]!.priority, 'integration write priority').toBe(17);
});

test('compliant owner handoffs pass for default-route Lens write commands', () => {
  const handoffs: Partial<Record<LensWriteCommand, string>> = {
    'rotate-key': provisionHandoff,
    'ensure-project': provisionHandoff,
    'ensure-domain': provisionHandoff,
    'ensure-mockup-host': provisionHandoff,
    'upload': publishHandoff,
    'refresh-mockup-host': provisionHandoff
  };
  for (const command of Object.keys(handoffs) as LensWriteCommand[]) {
    const invocation = `bun run integration lens ${command} --connector-handoff "${handoffs[command]}"`;
    expect(blocks(invocation).length, invocation).toBe(0);
  }
});

test('commands block when the handoff route does not carry their owner', () => {
  for (const [command, handoff] of [
    ['resolve', resolveHandoff],
    ['ensure-site-domain', siteHandoff]
  ] as const) {
    const proofFlags = command === 'resolve' ? resolveProofFlags : '';
    const messages = blocks(`bun run integration lens ${command}${proofFlags} --connector-handoff "${handoff}"`);
    expect(messages.length, `${command} non-default owner block`).toBe(1);
    expect(messages[0]!.includes('does not resolve an accepted owning subroutine'), `${command} should name the owner check`).toBeTruthy();
  }
});

test('ensure-review-link accepts any valid connector handoff because publish resolves on the default route', () => {
  for (const handoff of [publishHandoff, siteHandoff]) {
    const command = `bun run integration lens ensure-review-link --start-url https://acme.workers.dev/ --connector-handoff "${handoff}"`;
    expect(blocks(command).length, command).toBe(0);
  }
});

test('multi-owner diagnostics name every accepted ensure-review-link owner', () => {
  const messages = blocks('bun run integration lens ensure-review-link --connector-handoff .temp/missing.json');
  expect(messages.length, 'unreadable review-link handoff block').toBe(1);
  expect(messages[0]!.includes('connectors/publish'), 'diagnostic should name mockup publish owner').toBeTruthy();
  expect(messages[0]!.includes('connectors/open-site-round'), 'diagnostic should name built-site round owner').toBeTruthy();
});

test('valid Lens owner inputs cannot bypass the canonical handoff envelope', () => {
  const messages = blocks(`bun run integration lens upload --dir site --connector-handoff "${missingEnvelopeHandoff}"`);
  expect(messages.length, 'missing canonical envelope block').toBe(1);
  expect(messages[0]!.includes('canonical handoff-v1 envelope'), 'diagnostic should name the canonical envelope').toBeTruthy();
});

test('bare writes, unreadable JSON, schema failures, wrong owners, and unsafe paths all block without throwing', () => {
  const malformedPath = path.join(fixtureRoot, 'malformed.json');
  fs.writeFileSync(malformedPath, '{', 'utf8');
  const wrongOwner = writeHandoff('wrong-owner.json', {
    variants_dir: '.spec/workspaces/website/deliverables/design/variants',
    deliverable_dir: '.spec/workspaces/website/deliverables/design/mockups'
  }, 'default');
  const invalidSchemaPath = path.join(fixtureRoot, 'invalid-schema.json');
  fs.writeFileSync(invalidSchemaPath, JSON.stringify({
    $schema: 'wrong',
    id: 'lens-write-invalid-schema',
    skill: 'dev-lens-connector',
    mode: 'direct',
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
    `bun run integration lens ensure-site-domain --connector-handoff ${wrongOwner}`,
    'bun run integration lens upload --connector-handoff ../secret.json'
  ];
  for (const command of commands) expect(blocks(command).length, command).toBe(1);
});

test('resolve blocks in direct mode before manifest proof checks', () => {
  const missing = blocks(`bun run integration lens resolve --id ann_1 --connector-handoff ${resolveHandoff}`);
  expect(missing.length, 'missing manifest block').toBe(1);
  const otherPath = '.spec/workspaces/website/deliverables/design/mockups/other.json';
  const mismatch = blocks(
    `bun run integration lens resolve --id ann_1 --applied-annotations=${otherPath} --connector-handoff=${resolveHandoff}`
  );
  expect(mismatch.length, 'mismatched manifest block').toBe(1);
  expect(mismatch[0]!.includes('does not resolve an accepted owning subroutine'), 'direct-mode resolve hits the owner check first').toBeTruthy();
});

test('compound segments and direct runner spelling are classified independently', () => {
  expect(blocks('bun run integration lens pull; bun run integration lens upload --dir site').length, 'compound write').toBe(1);
  expect(blocks('bun integrations\\_runner.ts lens upload --dir site').length, 'bare direct runner write').toBe(1);
  expect(blocks(`bun integrations\\_runner.ts lens upload --dir site --connector-handoff "${publishHandoff}"`).length,
    'direct runner spelling').toBe(0);
});

test('quoted Windows paths preserve backslash separators', () => {
  const windowsHandoff = publishHandoff.replace(/\//g, '\\');
  const invocation = classifyLensWrite(`bun run integration lens upload --dir site --connector-handoff "${windowsHandoff}"`);
  expect(invocation !== null, 'quoted Windows command should classify').toBeTruthy();
  expect(invocation.flags['connector-handoff'], 'quoted Windows handoff path').toBe(windowsHandoff);
});

test('Lens reads and SEO Spider writes remain outside the Lens connector write rule', () => {
  for (const command of [
    'bun run integration lens pull',
    'bun run integration lens verify-closures --applied-annotations proof.json',
    'bun run integration seo-spider resolve --agent-acknowledged-write true'
  ]) expect(blocks(command).length, command).toBe(0);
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
  expect(blocked.status, 'raw write hook status').toBe(2);
  expect(blocked.stderr.includes('[integration-write-non-canonical]'), 'raw write hook diagnostic').toBeTruthy();
  const noncanonical = run(`bun run integration lens upload --dir site --connector-handoff "${missingEnvelopeHandoff}"`);
  expect(noncanonical.status, 'noncanonical handoff hook status').toBe(2);
  expect(noncanonical.stderr.includes('canonical handoff-v1 envelope'), 'noncanonical handoff hook diagnostic').toBeTruthy();
  const allowed = run(`bun run integration lens upload --dir site --connector-handoff "${publishHandoff}"`);
  expect(allowed.status, `compliant hook status: ${allowed.stderr}`).toBe(0);
});

