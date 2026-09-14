/**
 * UNIT TESTS — git-messages.ts
 *
 * Tests commit message templates, branch type resolution, and sanitization.
 */

import { expect, test } from 'bun:test';

const {
  resolveBranchType, buildBranchName,
  buildPhaseCommitMessage, buildTaskCommitMessage, buildMergeCommitMessage,
  extractLogSummary
} = require('../infrastructure/git-messages') as typeof import('../infrastructure/git-messages');

test('resolveBranchType: dev-* => feature/', () => {
  expect(resolveBranchType('dev-create-landing'), 'dev => feature').toBe('feature/');
});

test('resolveBranchType: dev-fix-* => bugfix/', () => {
  expect(resolveBranchType('dev-fix-login-bug'), 'dev-fix => bugfix').toBe('bugfix/');
});

test('resolveBranchType: test-* => test/', () => {
  expect(resolveBranchType('test-audit-seo'), 'test => test').toBe('test/');
});

test('resolveBranchType: admin-* => chore/', () => {
  expect(resolveBranchType('admin-cleanup'), 'admin => chore').toBe('chore/');
});

test('resolveBranchType: meta-* => chore/', () => {
  expect(resolveBranchType('meta-update-framework'), 'meta => chore').toBe('chore/');
});

test('resolveBranchType: write-* => feature/', () => {
  expect(resolveBranchType('write-blog-post'), 'write => feature').toBe('feature/');
});

test('resolveBranchType: arch-* => feature/', () => {
  expect(resolveBranchType('arch-design-api'), 'arch => feature').toBe('feature/');
});

test('resolveBranchType: design-* => feature/', () => {
  expect(resolveBranchType('design-landing-page'), 'design => feature').toBe('feature/');
});

test('resolveBranchType: cast-* => chore/', () => {
  expect(resolveBranchType('cast-broadcast-update'), 'cast => chore').toBe('chore/');
});

test('resolveBranchType: unknown => feature/', () => {
  expect(resolveBranchType('unknown-skill'), 'unknown => feature').toBe('feature/');
});

test('prefix classifier parity: every prefix maps to same branch and commit type', () => {
  const rows: Array<{ skill: string; branch: string; commit: string }> = [
    { skill: 'dev-fix-login-bug', branch: 'bugfix/', commit: 'fix' },
    { skill: 'dev-create-pages', branch: 'feature/', commit: 'feat' },
    { skill: 'arch-design-api', branch: 'feature/', commit: 'feat' },
    { skill: 'design-landing-page', branch: 'feature/', commit: 'feat' },
    { skill: 'write-blog-post', branch: 'feature/', commit: 'docs' },
    { skill: 'test-audit-seo', branch: 'test/', commit: 'test' },
    { skill: 'admin-cleanup', branch: 'chore/', commit: 'chore' },
    { skill: 'meta-update-framework', branch: 'chore/', commit: 'chore' },
    { skill: 'cast-broadcast-update', branch: 'chore/', commit: 'chore' },
    { skill: 'unknown-skill', branch: 'feature/', commit: 'feat' },
  ];
  for (const row of rows) {
    expect(resolveBranchType(row.skill), `${row.skill} => ${row.branch}`).toBe(row.branch);
    const msg = buildTaskCommitMessage({ skill: row.skill });
    expect(msg.startsWith(`${row.commit}:`), `${row.skill} commit should start with ${row.commit}:, got: ${msg}`).toBe(true);
  }
});

test('buildBranchName: Blueprint mode with blueprint', () => {
  const name = buildBranchName({ mode: 'blueprint', blueprint: 'seo-overhaul', skill: 'dev-create-pages' });
  expect(name.startsWith('feature/'), `should start with feature/, got ${name}`).toBe(true);
  expect(name.includes('seo-overhaul'), `should include blueprint, got ${name}`).toBe(true);
});

test('buildBranchName: Direct mode with skill', () => {
  const name = buildBranchName({ mode: 'direct', skill: 'dev-fix-login-bug' });
  expect(name.startsWith('bugfix/'), `should start with bugfix/, got ${name}`).toBe(true);
  expect(name.includes('dev-fix-login-bug'), `should include skill, got ${name}`).toBe(true);
});

test('buildBranchName: fallback', () => {
  const name = buildBranchName({ mode: 'direct' });
  expect(name.includes('auto-branch'), `should use fallback, got ${name}`).toBe(true);
});

test('buildPhaseCommitMessage: basic', () => {
  const msg = buildPhaseCommitMessage({
    phase: 'seo-planning',
    total: 5,
    phaseIndex: 0,
    blueprint: 'seo-overhaul',
    skill: 'dev-create-pages'
  });
  expect(msg.includes('feat(seo-overhaul)'), `should have type(scope), got: ${msg}`).toBe(true);
  expect(msg.includes('1/5'), 'should have index').toBe(true);
});

test('buildPhaseCommitMessage: with deliverables and co-author', () => {
  const msg = buildPhaseCommitMessage({
    phase: 'seo-planning',
    total: 5,
    phaseIndex: 2,
    blueprint: 'seo-overhaul',
    skill: 'test-audit-seo',
    deliverables: ['.spec/seo/report.md'],
    coAuthor: 'Claude <noreply@anthropic.com>'
  });
  expect(msg.includes('- .spec/seo/report.md'), 'should list deliverables').toBe(true);
  expect(msg.includes('Co-Authored-By: Claude'), 'should have co-author').toBe(true);
  expect(msg.includes('test(seo-overhaul)'), 'test prefix -> test type').toBe(true);
});

test('buildMergeCommitMessage: basic', () => {
  const msg = buildMergeCommitMessage({ branch: 'feature/seo-overhaul' });
  expect(msg, `got: ${msg}`).toBe('merge: feature/seo-overhaul');
});

test('buildMergeCommitMessage: with stats', () => {
  const msg = buildMergeCommitMessage({
    branch: 'feature/seo-overhaul',
    phasesCompleted: 5,
    totalCommits: 12
  });
  expect(msg.includes('5 phases'), 'should include phases').toBe(true);
  expect(msg.includes('12 commits'), 'should include commits').toBe(true);
});

test('extractLogSummary: strips frontmatter', () => {
  const content = `---
title: Test
---

# Header

This is the summary paragraph.

More content here.`;
  const result = extractLogSummary(content);
  expect(result, `got: ${result}`).toBe('This is the summary paragraph.');
});

test('extractLogSummary: truncates long text', () => {
  const long = 'a'.repeat(100);
  const content = `---\ntitle: x\n---\n\n${long}`;
  const result = extractLogSummary(content);
  expect(result.length <= 72, `length ${result.length} should be <= 72`).toBe(true);
  expect(result.endsWith('...'), 'should end with ellipsis').toBe(true);
});

test('extractLogSummary: fallback for empty content', () => {
  const result = extractLogSummary('---\ntitle: x\n---\n\n');
  expect(result, `got: ${result}`).toBe('automated commit');
});
