import * as fs from 'fs';
import * as path from 'path';
import { readArtifactRegistry, recordArtifact } from '../lifecycle';
import type { HerdrIdentitySnapshot } from '../reap';
import { cleanupFailedShadow, type ShadowCleanupOperations } from './drill-cleanup';
import { activeIssueDirectory, createProvenanceFixture } from './drill-provenance-fixture';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function emptyHerdr(): HerdrIdentitySnapshot {
  return {
    readable: true,
    tabs: new Map(),
    panes: new Map(),
    agents: new Map(),
    workingTabIds: new Set(),
    inconclusiveTabIds: new Set()
  };
}

function cleanupShadowFixture(root: string, slug: string): void {
  const issueRoot = activeIssueDirectory(root, slug);
  fs.mkdirSync(path.join(issueRoot, 'implementation'), { recursive: true });
  fs.writeFileSync(path.join(issueRoot, 'state.yaml'), `slug: ${slug}\nphase: C-ready\ndrill: true\n`, 'utf8');
  fs.writeFileSync(path.join(issueRoot, 'implementation', 'plan.md'), '# Plan\n', 'utf8');
}

function runInjectedGitCleanupAuthoritySelfTest(): void {
  const injections: readonly { label: string; operation: keyof ShadowCleanupOperations }[] = [
    { label: 'registered worktree removal', operation: 'removeRegisteredWorktree' },
    { label: 'worktree directory removal', operation: 'removeDirectory' },
    { label: 'branch deletion', operation: 'deleteBranch' }
  ];
  for (const injection of injections) {
    const fixture = createProvenanceFixture();
    const slug = `cleanup-${injection.operation}`;
    const target = { target: 'issue' as const, slug };
    const worktreePath = path.join(fixture.root, 'issues', 'worktrees', slug);
    cleanupShadowFixture(fixture.root, slug);
    recordArtifact({
      execRoot: fixture.root,
      target,
      artifact: { kind: 'worktree', path: worktreePath, branch: `worktree-${slug}` }
    });
    let failing = true;
    const operations: Partial<ShadowCleanupOperations> = {
      [injection.operation]: (): void => {
        if (failing) throw new Error(`injected ${injection.label}`);
      }
    };
    try {
      const first = cleanupFailedShadow({
        controlRoot: fixture.root,
        slug,
        worktreePath,
        branch: `worktree-${slug}`,
        injectedOperations: operations
      });
      assert(
        first.some((error) => error.message.includes(`injected ${injection.label}`)),
        `expected ${injection.label} failure`
      );
      assert(
        fs.existsSync(activeIssueDirectory(fixture.root, slug)),
        `expected ${injection.label} to retain typed state`
      );
      assert(
        readArtifactRegistry(fixture.root, target) !== undefined,
        `expected ${injection.label} to retain registry authority`
      );
      failing = false;
      const retry = cleanupFailedShadow({
        controlRoot: fixture.root,
        slug,
        worktreePath,
        branch: `worktree-${slug}`,
        injectedOperations: operations
      });
      assert(retry.length === 0, `expected ${injection.label} retry to succeed`);
      assert(
        !fs.existsSync(activeIssueDirectory(fixture.root, slug)),
        `expected ${injection.label} state retry cleanup`
      );
      assert(
        readArtifactRegistry(fixture.root, target) === undefined,
        `expected ${injection.label} registry retry cleanup`
      );
    } finally {
      fs.rmSync(fixture.root, { recursive: true, force: true });
    }
  }
}

function runEnrollmentCleanupAuthoritySelfTest(): void {
  const fixture = createProvenanceFixture();
  const slug = 'cleanup-enrollment';
  const target = { target: 'issue' as const, slug };
  cleanupShadowFixture(fixture.root, slug);
  recordArtifact({ execRoot: fixture.root, target, artifact: { kind: 'tab', workspaceId: 'fixture', tabId: 'tab' } });
  recordArtifact({
    execRoot: fixture.root,
    target,
    artifact: { kind: 'pane', workspaceId: 'fixture', tabId: 'tab', paneId: 'pane' }
  });
  recordArtifact({
    execRoot: fixture.root,
    target,
    artifact: { kind: 'agent', workspaceId: 'fixture', tabId: 'tab', paneId: 'pane', agentId: 'agent' }
  });
  let failing = true;
  try {
    const operations: Partial<ShadowCleanupOperations> = {
      closeTab: () => {
        if (failing) throw new Error('injected pair tab cleanup');
      },
      readHerdr: () => emptyHerdr()
    };
    const request = {
      controlRoot: fixture.root,
      slug,
      worktreePath: path.join(fixture.root, 'missing-worktree'),
      branch: 'missing-branch',
      injectedOperations: operations
    };
    const first = cleanupFailedShadow(request);
    assert(
      first.some((error) => error.message.includes('injected pair tab cleanup')),
      'expected pair cleanup failure'
    );
    assert(fs.existsSync(activeIssueDirectory(fixture.root, slug)), 'expected pair failure to retain typed state');
    assert(
      readArtifactRegistry(fixture.root, target) !== undefined,
      'expected pair failure to retain registry authority'
    );
    failing = false;
    const retry = cleanupFailedShadow(request);
    assert(retry.length === 0, 'expected pair cleanup retry to succeed');
    assert(
      readArtifactRegistry(fixture.root, target) === undefined,
      'expected pair cleanup retry to retire all identities'
    );
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

export function runCleanupAuthoritySelfTest(): void {
  runInjectedGitCleanupAuthoritySelfTest();
  runEnrollmentCleanupAuthoritySelfTest();
}
